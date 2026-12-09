/**
 * Mechanics added for Sector Omicron: staggered arrivals, branching scene variants,
 * facts worked out from the board, battle losses, and tracked foreign contacts.
 */
import type { ArrivalPlan, Contact, EventVariant, Fact, GameEvent, Scenario } from "./scenarioTypes";
import type { ShipClass } from "./shipTypes";
import { isCombatVessel, isHeavyModern, totalRating } from "./shipTypes";
import type { FleetShip, GameState } from "./state";
import { TRANSIT, conditionsMet, locationName, shipCoords, shipsAt } from "./state";
import type { Coords } from "./travel";
import { cruiseWarp, distanceLy, formatClock, formatDuration, locationCoords, maxWarp, travelHours } from "./travel";

type ById = Record<string, ShipClass>;

// ── Staggered arrival ──────────────────────────────────

/**
 * Starfleet holds ships back, once, when the fleet is assigned: each held ship is marked unavailable
 * until its arrival time, coming into play at its own place. "most-capable": a weighted pick among
 * the candidate slots (see capableSlots); "non-combat": a random non-combat ship.
 */
/**
 * The candidate slots for "most-capable" hold-backs: the first n + 2 ships (n = how many such ships
 * are held back) in this order: Experimental ships, then warships, each strongest first regardless
 * of size; then the other larger ships by size (capital ships and cruisers together, then light
 * cruisers, then scouts), then status, then total rating; then frigates (whatever their status or
 * role), by total rating; then science ships and transports, by total rating.
 * Odds by slot: 50 / 30 / 20.
 */
export const HOLD_ODDS = [50, 30, 20];
const SIZE_GROUP: Record<string, number> = { capital: 0, cruiser: 0, "light-cruiser": 1, scout: 2 };
const STATUS_RANK: Record<string, number> = { Experimental: 0, Frontline: 1, "Second-line": 2, Obsolescent: 3, Reserve: 4 };
export function capableSlots(fleet: FleetShip[], n: number, byId: ById): FleetShip[] {
  const c = (f: FleetShip) => byId[f.classId];
  // Frigates skip the Experimental and warship tiers and come after every larger ship.
  const cat = (f: FleetShip) => c(f)?.category ?? "";
  const tier = (f: FleetShip) => cat(f) === "frigate" ? 3 : cat(f) === "science" || cat(f) === "transport" ? 4
    : c(f)?.status === "Experimental" ? 0 : c(f)?.combatRole === "warship" ? 1 : 2;
  const score = (f: FleetShip) => totalRating(c(f));
  return [...fleet].sort((a, b) =>
    tier(a) - tier(b)
    || (tier(a) === 2 ? (SIZE_GROUP[c(a)?.category ?? ""] ?? 5) - (SIZE_GROUP[c(b)?.category ?? ""] ?? 5) || (STATUS_RANK[c(a)?.status ?? ""] ?? 5) - (STATUS_RANK[c(b)?.status ?? ""] ?? 5) : 0)
    || score(b) - score(a),
  ).slice(0, n + 2);
}

export function holdBack(plan: ArrivalPlan, state: GameState, byId: ById, rand: () => number = Math.random): FleetShip[] {
  const held = new Map<string, NonNullable<ArrivalPlan["holdBack"]>[number]>();
  const n = (plan.holdBack ?? []).filter((r) => r.pick === "most-capable").length;
  const slots = capableSlots(state.fleet, n, byId);
  for (const rule of plan.holdBack ?? []) {
    const pool = state.fleet.filter((f) => !held.has(f.uid));
    let pick: FleetShip | undefined;
    if (rule.pick === "most-capable") {
      // Weighted by slot (50 / 30 / 20, then 10 for any further slot), among slots not yet taken.
      const open = slots.map((f, i) => ({ f, w: HOLD_ODDS[i] ?? 10 })).filter((x) => !held.has(x.f.uid));
      let r = rand() * open.reduce((t, x) => t + x.w, 0);
      pick = (open.find((x) => (r -= x.w) < 0) ?? open[0])?.f;
    } else {
      const cands = pool.filter((f) => !isCombatVessel(byId[f.classId]));
      pick = cands[Math.floor(rand() * cands.length)];
    }
    if (pick) held.set(pick.uid, rule);
  }
  const now = state.clock ?? 0;
  return state.fleet.map((f) => {
    const rule = held.get(f.uid);
    return rule ? { ...f, unavailable: { reason: rule.reason, since: now, until: rule.arriveAt, returnTo: rule.at ?? state.starbase.locationId }, location: undefined, task: rule.task, ...(rule.tag ? { tags: [...new Set([...(f.tags ?? []), rule.tag])] } : {}) } : f;
  });
}

/** Size of the first wave the player picks: ships held back don't travel in the waves. */
export function firstWaveSize(plan: ArrivalPlan, fleet: FleetShip[]): number {
  const free = fleet.filter((f) => !f.unavailable).length;
  return Math.min(free, plan.waves[0]?.size ?? free);
}

/**
 * Send the available ships on their way: the player's first-wave picks first, the rest in later
 * waves, all arriving from outside the sector. Held-back ships keep their own return time.
 */
export function scheduleArrivals(state: GameState, plan: ArrivalPlan, firstWave: string[]): FleetShip[] {
  const now = state.clock ?? 0;
  const rest = state.fleet.filter((f) => !f.unavailable);
  const ordered = [...rest.filter((f) => firstWave.includes(f.uid)), ...rest.filter((f) => !firstWave.includes(f.uid))];
  let i = 0;
  const waveOf = new Map<string, number>();
  plan.waves.forEach((w, wi) => {
    const n = wi === plan.waves.length - 1 ? ordered.length - i : (w.size ?? ordered.length - i);
    for (const f of ordered.slice(i, i + n)) waveOf.set(f.uid, wi);
    i += n;
  });
  const sb = state.starbase.locationId;
  return state.fleet.map((f) => {
    if (f.unavailable) return f;
    const w = plan.waves[waveOf.get(f.uid) ?? plan.waves.length - 1];
    return { ...f, location: TRANSIT, destination: sb, task: `${w.label}: en route from ${plan.from}`, route: { to: sb, departAt: now, arriveAt: w.arriveAt, fromOutside: true } };
  });
}

// ── Branching scenes ───────────────────────────────────

/** The flag that records which variant a scene took when it opened. */
export const variantFlag = (key: string) => `variant:${key}`;

/** The first variant whose conditions hold now, or undefined for the scene as written. */
export function pickVariant(ev: GameEvent, state: GameState, byId: ById): EventVariant | undefined {
  return ev.variants?.find((v) => conditionsMet(state, v.conditions, byId));
}

/** The scene as it plays: the variant chosen when it opened (kept in a flag), else as written. */
export function playedEvent(ev: GameEvent, key: string, state: GameState, byId: ById): GameEvent & { variantId?: string } {
  if (!ev.variants?.length) return ev;
  const chosen = state.flags[variantFlag(key)];
  const v = chosen !== undefined ? ev.variants.find((x) => x.id === chosen) : pickVariant(ev, state, byId);
  if (!v) return ev;
  return {
    ...ev, variantId: v.id,
    title: v.title ?? ev.title, from: v.from ?? ev.from, text: v.text ?? ev.text,
    prompts: v.prompts ?? ev.prompts, outcomes: v.outcomes ?? ev.outcomes, defaultOutcomeId: v.defaultOutcomeId ?? ev.defaultOutcomeId,
    gmNotes: [ev.gmNotes, v.gmNotes].filter(Boolean).join("\n- ") || undefined,
    facts: v.facts ?? ev.facts, onEnter: [...(ev.onEnter ?? []), ...(v.onEnter ?? [])],
  };
}

// ── Facts from the board ───────────────────────────────

/** One line per fact, worked out from where the ships are now. Shown to the admiral and the GM. */
export function factLines(s: Scenario, state: GameState, facts: Fact[] | undefined, byId: ById): string[] {
  const now = state.clock ?? 0;
  const shown = (facts ?? []).filter((f) => f.kind !== "note" || conditionsMet(state, f.conditions, byId));
  return shown.map((raw) => {
    if (raw.kind === "note") return raw.text;
    // "starbase" stands for wherever the admiral put the starbase.
    const f = raw.at === "starbase" ? { ...raw, at: state.starbase.locationId ?? raw.at } : raw;
    const where = locationName(s, f.at);
    if (f.kind === "forces") {
      const here = shipsAt(state, f.at);
      const combat = here.filter((x) => isCombatVessel(byId[x.classId]));
      const heavy = here.filter((x) => isHeavyModern(byId[x.classId]));
      const others = state.fleet.filter((x) => x.location === f.at && !x.route && x.commandedBy);
      return `Starfleet ships at ${where}: ${here.length ? here.map((x) => `${x.name} (${byId[x.classId]?.name})`).join(", ") : "none"}. Combat vessels: ${combat.length}${heavy.length ? `, including ${heavy.map((x) => x.name).join(" and ")}` : ""}.${others.length ? ` Also there, not under your command: ${others.map((x) => `${x.name} (${x.commandedBy})`).join(", ")}.` : ""}`;
    }
    if (f.kind === "evacuation") {
      // Only ships under the admiral's command count; a ship someone else commands is noted, not counted.
      const here = shipsAt(state, f.at);
      const cap = here.reduce((n, x) => n + (byId[x.classId]?.evacuation ?? 0), 0);
      const others = state.fleet.filter((x) => x.location === f.at && !x.route && x.commandedBy && !x.hostileControl);
      return `Evacuation capacity at ${where}: ${cap.toLocaleString("en-US")} people (${f.need.toLocaleString("en-US")} need lifting)${here.length ? `, from ${here.map((x) => `${x.name} ${byId[x.classId]?.evacuation?.toLocaleString("en-US")}`).join(", ")}` : ""}.${others.length ? ` Not counted, not under your command: ${others.map((x) => `${x.name} (${x.commandedBy})`).join(", ")}.` : ""}`;
    }
    const to = locationCoords(s, f.at);
    const rows = state.fleet.filter((x) => !x.hostileControl).map((x) => {
      if (x.unavailable) return `${x.name}: unavailable (${x.unavailable.reason})${x.unavailable.until !== undefined ? `, back ${formatClock(x.unavailable.until)}` : ""}`;
      if (x.location === f.at && !x.route) return `${x.name}: already there`;
      const from = shipCoords(s, state, x);
      if (!from || !to) return `${x.name}: arriving from outside the sector (${x.route ? formatClock(x.route.arriveAt) : "unknown"})`;
      const c = byId[x.classId];
      const ly = distanceLy(from, to);
      const cruise = travelHours(ly, cruiseWarp(c)), max = travelHours(ly, maxWarp(c));
      const ok = max <= f.withinHours;
      return `${x.name}: ${formatDuration(cruise)} at cruise, ${formatDuration(max)} at maximum${ok ? (cruise <= f.withinHours ? "" : " (in time only at maximum)") : " (cannot arrive in time)"}`;
    });
    return `Time to ${where}, with ${formatDuration(f.withinHours)} available: ${rows.join("; ")}.`;
  }).concat(shown.length ? [`(As of ${formatClock(now)}.)`] : []);
}

// ── Battle losses ──────────────────────────────────────

export interface Loss { ship: string; fate: "destroyed" | "damaged" }

/**
 * Apply the GM's losses from a battle: only ships actually at the place count, and no more
 * than `maxDestroyed` are destroyed (any beyond that are damaged instead).
 */
export function applyLosses(state: GameState, at: string, maxDestroyed: number, losses: Loss[], reason: string, sourceKey: string, stageId: string, byId: ById): GameState {
  // A ship someone else commands (Suuvek's courier) stands clear of the fighting.
  const present = state.fleet.filter((f) => f.location === at && !f.route && !f.hostileControl && !f.unavailable && !f.commandedBy);
  const byName = (n: string) => present.find((f) => f.name.toLowerCase() === n.replace(/^USS /i, "").toLowerCase() || f.name.toLowerCase() === n.toLowerCase());
  let destroyed = 0;
  const lost = new Set<string>(), hurt = new Set<string>();
  for (const l of losses) {
    const f = byName(l.ship);
    if (!f || lost.has(f.uid)) continue;
    if (l.fate === "destroyed" && destroyed < maxDestroyed) { lost.add(f.uid); destroyed++; } else hurt.add(f.uid);
  }
  const gone = state.fleet.filter((f) => lost.has(f.uid));
  return {
    ...state,
    fleet: state.fleet.filter((f) => !lost.has(f.uid)).map((f) => hurt.has(f.uid) ? { ...f, condition: "damaged" as const } : f),
    departed: [...state.departed, ...gone.map((g) => ({ ...g, reason, lostIn: sourceKey, fate: "destroyed" as const }))],
    log: [...state.log,
      ...gone.map((g) => ({ stageId, text: `${g.name} (${byId[g.classId]?.name ?? g.classId} class): ${reason}.` })),
      ...state.fleet.filter((f) => hurt.has(f.uid)).map((f) => ({ stageId, text: `${f.name} damaged.` }))],
  };
}

// ── Tracked contacts ───────────────────────────────────

export interface ContactNow { contact: Contact; status: string; coords?: Coords; at?: string; etaTo?: { to: string; hours: number } }

/** Contacts visible now, where each one is and where it is going. */
export function contactsNow(s: Scenario, state: GameState, byId: ById): ContactNow[] {
  const now = state.clock ?? 0;
  return (s.contacts ?? []).filter((c) => now >= c.visibleFrom && (c.visibleUntil === undefined || now < c.visibleUntil) && conditionsMet(state, c.conditions, byId)).map((c) => {
    const leg = c.legs.find((l) => now >= l.departAt && now < l.arriveAt);
    if (leg) {
      const a = locationCoords(s, leg.from), b = locationCoords(s, leg.to);
      const t = (now - leg.departAt) / Math.max(1, leg.arriveAt - leg.departAt);
      const coords = a && b ? { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: (a.z ?? 10) + ((b.z ?? 10) - (a.z ?? 10)) * t } : undefined;
      return { contact: c, coords, status: `In transit → ${locationName(s, leg.to)} · arrives in ${formatDuration(leg.arriveAt - now)}`, etaTo: { to: leg.to, hours: leg.arriveAt - now } };
    }
    const done = [...c.legs].reverse().find((l) => now >= l.arriveAt);
    const at = done?.to ?? c.legs[0]?.from;
    return { contact: c, at, coords: locationCoords(s, at), status: `At ${locationName(s, at)}` };
  });
}

export function contactsText(s: Scenario, state: GameState, byId: ById): string {
  const cs = contactsNow(s, state, byId);
  if (!cs.length) return "";
  const shipText = (c: Contact) => (c.ships ?? []).map((sh) => {
    const k = byId[sh.classId];
    if (!k) return "";
    const r = k.ratings;
    return ` ${sh.count && sh.count > 1 ? `${sh.count}× ` : ""}${sh.name ? `${sh.name}, ` : ""}${k.faction} ${k.name}-class ${k.type.toLowerCase()} (${k.lengthM} m, crew ${k.crew}; firepower ${r.firepower}, defense ${r.defense}, speed ${r.speed}, sensors ${r.sensors}; max warp ${k.maxWarp}): ${k.summary}`;
  }).join("");
  return `OTHER FORCES THE ADMIRAL IS TRACKING (positions and arrival times are exact and kept by the game)\n${cs.map((c) => `- ${c.contact.name} [id ${c.contact.id}]: ${c.contact.description}.${shipText(c.contact)} ${c.status}.`).join("\n")}`;
}
