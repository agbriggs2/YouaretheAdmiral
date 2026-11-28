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

type HoldRule = NonNullable<ArrivalPlan["holdBack"]>[number];

/**
 * Pick the ships Starfleet holds back, once, when the fleet is assigned. Returns ship uids with
 * the index of the rule that took each. Store the result: it is random.
 */
export function pickHeldBack(plan: ArrivalPlan, fleet: FleetShip[], byId: ById, rand: () => number = Math.random): { uid: string; rule: number }[] {
  const out: { uid: string; rule: number }[] = [];
  const taken = new Set<string>();
  (plan.holdBack ?? []).forEach((rule, ri) => {
    const pool = fleet.filter((f) => !taken.has(f.uid));
    let pick: FleetShip | undefined;
    if (rule.pick === "most-capable") {
      const score = (f: FleetShip) => totalRating(byId[f.classId]);
      const best = Math.max(0, ...pool.map(score));
      // The fleet's strongest ships (within 80% of the best), the stronger ones likelier.
      const cands = pool.filter((f) => score(f) >= best * 0.8);
      const w = (f: FleetShip) => score(f) ** 2;
      let r = rand() * cands.reduce((n, f) => n + w(f), 0);
      pick = cands.find((f) => (r -= w(f)) < 0) ?? cands[0];
    } else {
      const cands = pool.filter((f) => !isCombatVessel(byId[f.classId]));
      pick = cands[Math.floor(rand() * cands.length)];
    }
    if (pick) { taken.add(pick.uid); out.push({ uid: pick.uid, rule: ri }); }
  });
  return out;
}

/** The held-back ships, as stored when the fleet was assigned. */
export function heldBack(plan: ArrivalPlan, fleet: FleetShip[], stored: { uid: string; rule: number }[]): { ship: FleetShip; rule: HoldRule }[] {
  return stored.flatMap((h) => {
    const ship = fleet.find((f) => f.uid === h.uid);
    const rule = plan.holdBack?.[h.rule];
    return ship && rule ? [{ ship, rule }] : [];
  });
}

/** Size of the first wave the player picks, given how many ships are held back. */
export function firstWaveSize(plan: ArrivalPlan, fleet: FleetShip[], heldCount: number): number {
  const free = fleet.length - heldCount;
  return Math.min(free, plan.waves[0]?.size ?? free);
}

/**
 * Send every ship on its way: held-back ships to their own place and time, the player's
 * first-wave picks first, the rest in later waves. All arrive from outside the sector.
 */
export function scheduleArrivals(state: GameState, plan: ArrivalPlan, firstWave: string[], stored: { uid: string; rule: number }[]): FleetShip[] {
  const held = heldBack(plan, state.fleet, stored);
  const heldIds = new Map(held.map((h) => [h.ship.uid, h.rule]));
  const now = state.clock ?? 0;
  const rest = state.fleet.filter((f) => !heldIds.has(f.uid));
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
    const rule = heldIds.get(f.uid);
    if (rule) {
      const to = rule.at ?? sb;
      return { ...f, location: TRANSIT, destination: to, task: rule.task ?? `Held back: ${rule.reason}`, route: { to, departAt: now, arriveAt: rule.arriveAt, fromOutside: true } };
    }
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
  return (facts ?? []).map((f) => {
    const where = locationName(s, f.at);
    if (f.kind === "forces") {
      const here = shipsAt(state, f.at);
      const combat = here.filter((x) => isCombatVessel(byId[x.classId]));
      const heavy = here.filter((x) => isHeavyModern(byId[x.classId]));
      const others = state.fleet.filter((x) => x.location === f.at && !x.route && x.commandedBy);
      return `Starfleet ships at ${where}: ${here.length ? here.map((x) => `${x.name} (${byId[x.classId]?.name})`).join(", ") : "none"}. Combat vessels: ${combat.length}${heavy.length ? `, including ${heavy.map((x) => x.name).join(" and ")}` : ""}.${others.length ? ` Also there, not under your command: ${others.map((x) => `${x.name} (${x.commandedBy})`).join(", ")}.` : ""}`;
    }
    if (f.kind === "evacuation") {
      const here = state.fleet.filter((x) => x.location === f.at && !x.route && !x.hostileControl);
      const cap = here.reduce((n, x) => n + (byId[x.classId]?.evacuation ?? 0), 0);
      return `Evacuation capacity at ${where}: ${cap.toLocaleString("en-US")} people (${f.need.toLocaleString("en-US")} need lifting)${here.length ? `, from ${here.map((x) => `${x.name} ${byId[x.classId]?.evacuation?.toLocaleString("en-US")}`).join(", ")}` : ""}.`;
    }
    const to = locationCoords(s, f.at);
    const rows = state.fleet.filter((x) => !x.hostileControl).map((x) => {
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
  }).concat((facts ?? []).length ? [`(As of ${formatClock(now)}.)`] : []);
}

// ── Battle losses ──────────────────────────────────────

export interface Loss { ship: string; fate: "destroyed" | "damaged" }

/**
 * Apply the GM's losses from a battle: only ships actually at the place count, and no more
 * than `maxDestroyed` are destroyed (any beyond that are damaged instead).
 */
export function applyLosses(state: GameState, at: string, maxDestroyed: number, losses: Loss[], reason: string, sourceKey: string, stageId: string, byId: ById): GameState {
  const present = state.fleet.filter((f) => f.location === at && !f.route && !f.hostileControl);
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
  return `OTHER FORCES THE ADMIRAL IS TRACKING (positions and arrival times are exact and kept by the game)\n${cs.map((c) => `- ${c.contact.name}: ${c.contact.description}. ${c.status}.`).join("\n")}`;
}
