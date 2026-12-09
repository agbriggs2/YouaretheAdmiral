import { pickShipName } from "../data/shipNames";
import type { Coords } from "./travel";
import { distanceLy, formatDuration, locationCoords, maxWarp, speedToWarp, travelHours } from "./travel";
import type { Availability, Condition, Effect, FleetRules, Scenario, ShipSelector } from "./scenarioTypes";
import type { ShipClass } from "./shipTypes";
import { totalRating, isSingleOnly, isCombatVessel, isHeavyModern } from "./shipTypes";

export interface FleetShip {
  uid: string;
  classId: string;
  name: string;
  assignment: string;
  mission: string;
  justification: string;
  addedIn: string;               // prompt id that added it
  requested?: string;            // what the player asked for, e.g. "Frigate (New Orleans preferred)"
  substituted?: boolean;         // true if Starfleet sent something other than the preference
  substituteReason?: string;     // why, when a rule (not luck) decided it
  captain?: string;              // assigned with the ship; cosmetic for now
  registry?: string;             // "NCC-62497"
  location?: string;             // a scenario location id, or "transit"
  destination?: string;          // where a ship in transit is headed
  transitSince?: number;         // (older saves) replies sent when it set off
  route?: Route;                 // timed journey, when in transit
  condition?: "operational" | "damaged";  // shown on the ship board
  task?: string;                 // what the ship is doing right now
  /** Someone other than the admiral commands it (an ambassador; hijackers). Absent: the admiral. */
  commandedBy?: string;
  /** Seized: neither the admiral nor the GM's ship orders can move it; only the scenario can. */
  hostileControl?: boolean;
  tags?: string[];               // set by the scenario (tag-ship)
  /**
   * Out of action: still the admiral's ship, but it can't act, take orders or count toward any force.
   * until: the clock hour it comes back by itself (absent: only an effect or the GM brings it back);
   * returnTo: where it is when it comes back.
   */
  /** outOfContact: away by choice (e.g. scouting inside a nebula), checking in every checkInEvery hours. */
  unavailable?: { reason: string; since: number; until?: number; returnTo?: string; outOfContact?: boolean; checkInEvery?: number };
  /** When a finite or timed task (not open-ended patrol or station-keeping) is expected to be done, in hours since the posting began. */
  taskUntil?: number;
  /** What the ship does when taskUntil comes (a timed hold, then a move): carried out by the engine. */
  thenOrder?: { destination?: string; warp?: number; task: string; taskHours?: number; arriveBy?: number };
}

/** A ship that can act: not out of action. */
export const isAvailable = (f: FleetShip) => !f.unavailable;

/** A timed journey: from a point (or from outside the sector) to a location. */
export interface Route { from?: Coords; to: string; departAt: number; arriveAt: number; warp?: number; fromOutside?: boolean }

/** A named person or place in the story, so the GM keeps names consistent. */
export interface CastMember { name: string; role: string; source: "scenario" | "gm" }

export interface RequestLine {
  id: string;
  category: string;
  count: number;
  preferredClassId: string;      // "" = any
  purpose: string;
}

export interface FleetRequest {
  disposition: string;
  lines: RequestLine[];
}

export interface Transmission {
  stageId: string;
  eventId?: string;              // absent for a stage's own review
  outcomeId: string;
  outcomeLabel: string;
  from: string;
  subject: string;
  body: string;
  offline?: boolean;
  changes?: { factionId: string; from: number; to: number }[];
  shipsLost?: string[];
}

export interface LogEntry { stageId: string; text: string }

export interface GameState {
  scenarioId: string;
  stageIndex: number;
  answers: Record<string, string>;
  starbase: { locationId: string; orbit: string; reasoning: string };
  fleetRequest: FleetRequest;
  fleet: FleetShip[];
  departed: (FleetShip & { reason: string; lostIn?: string; fate?: "destroyed" | "reassigned" })[];
  standings: Record<string, number>;
  flags: Record<string, string | number | boolean>;
  revealed: string[];
  transmissions: Transmission[];
  log: LogEntry[];
  submitted: Record<string, boolean>;
  cast: CastMember[];            // people the GM has introduced (authored cast lives in the scenario)
  review?: Transmission;         // end-of-sector review
  clock?: number;                // hours since the posting began
  /** The clock when the last question ended, set as the next one opens; the gap gets a catch-up pass. */
  intervalFrom?: number;
}

export function newGame(s: Scenario): GameState {
  return {
    scenarioId: s.id,
    stageIndex: 0,
    answers: {},
    starbase: { locationId: "", orbit: "", reasoning: "" },
    fleetRequest: { disposition: "", lines: [] },
    fleet: [],
    departed: [],
    standings: Object.fromEntries(s.factions.map((f) => [f.id, f.startingStanding])),
    flags: { ...(s.initialState?.flags ?? {}) },
    revealed: [],
    transmissions: [],
    log: [],
    submitted: {},
    cast: [],
    clock: 0,
  };
}

// ── Captains, positions and cast ───────────────────────

const FIRST = ["Maren", "Rhael", "Tomas", "Aiko", "Elena", "Kofi", "Imani", "Dmitri", "Priya", "Sean", "Lucia", "Haruto", "Nadia", "Oren", "Yusuf", "Ingrid", "Mateo", "Leila", "Jonah", "Saoirse", "Ravi", "Thea", "Kwame", "Marisol", "Anders", "Mei", "Callum", "Zara", "Teodor", "Amara", "Viktor", "Noor", "Gabriel", "Hana", "Desmond", "Ines", "Bram", "Keiko", "Felix", "Adaeze"];
const LAST = ["Okonjo", "Varga", "Castellanos", "Lindgren", "Tanaka", "Abernathy", "Moreau", "Rasmussen", "Chandra", "O'Hare", "Petrov", "Nakamura", "Adeyemi", "Halvorsen", "Quintero", "Sato", "Mbeki", "Delacroix", "Kowalski", "Reyes", "Aziz", "Fenwick", "Ibarra", "Thorne", "Kaur", "Bjornsson", "Achebe", "Marchetti", "Haddad", "Novak", "Shin", "Mwangi", "Calloway", "Duarte", "Yilmaz", "Brandt", "Harlan", "Ferreira", "Volkov"];

/** A captain's name not already used by anyone in the story. */
export function newCaptain(taken: Iterable<string>, rand: () => number = Math.random): string {
  const names = [...taken];
  const usedLast = new Set(names.map((n) => n.split(" ").pop()));
  const usedFirst = new Set(names.map((n) => n.split(" ").slice(-2, -1)[0]));
  const firsts = FIRST.filter((f) => !usedFirst.has(f));
  const lasts = LAST.filter((l) => !usedLast.has(l));
  const pick = <T,>(xs: T[], all: T[]) => (xs.length ? xs : all)[Math.floor(rand() * (xs.length || all.length))];
  return `${pick(firsts, FIRST)} ${pick(lasts, LAST)}`;
}

/** An unused registry from the class's range. */
export function newRegistry(c: ShipClass | undefined, taken: Set<string>, rand: () => number = Math.random): string | undefined {
  if (!c?.registryRange) return undefined;
  const [lo, hi] = c.registryRange;
  for (let i = 0; i < 500; i++) {
    const r = `NCC-${lo + Math.floor(rand() * (hi - lo + 1))}`;
    if (!taken.has(r)) return r;
  }
  return undefined;
}

/** Every name already in the story: authored cast, GM-introduced people and captains. */
export function takenNames(s: Scenario, state: GameState): string[] {
  return [...(s.cast ?? []).map((c) => c.name), ...state.cast.map((c) => c.name), ...[...state.fleet, ...state.departed].map((f) => f.captain ?? "").filter(Boolean)];
}

/** Give newly assigned ships a captain and put them at the starbase awaiting orders. */
export function crewShips(s: Scenario, state: GameState, ships: FleetShip[], byId?: Record<string, ShipClass>): FleetShip[] {
  const taken = takenNames(s, state);
  const regs = new Set([...state.fleet, ...state.departed, ...ships].map((f) => f.registry ?? "").filter(Boolean));
  return ships.map((f) => {
    const captain = f.captain ?? newCaptain(taken);
    taken.push(captain);
    const registry = f.registry ?? newRegistry(byId?.[f.classId], regs);
    if (registry) regs.add(registry);
    return { ...f, captain, registry, location: f.location ?? (state.starbase.locationId || undefined), task: f.task ?? "Arriving; awaiting orders" };
  });
}

/** For saves made before the clock existed: the time of the latest scene reached. */
function savedClock(s: Scenario, state: GameState): number {
  let t = 0;
  s.stages.forEach((st, i) => {
    if (i > state.stageIndex) return;
    t = Math.max(t, (st.atDay ?? 0) * 24);
    for (const e of st.events ?? []) if (state.submitted[`${st.id}:${e.id}`] || state.submitted[`${st.id}:${e.id}:seen`]) t = Math.max(t, (st.atDay ?? 0) * 24 + (e.atHours ?? 0));
  });
  return t;
}

/** Bring an older save up to date: cast list, captains and positions. */
export function migrate(s: Scenario, state: GameState, byId?: Record<string, ShipClass>): GameState {
  const st: GameState = { ...state, cast: state.cast ?? [], clock: state.clock ?? savedClock(s, state) };
  // Reuse captains the GM already named in replies ("Captain Maren Doyle, USS Zephyr").
  const named: Record<string, string> = {};
  for (const t of st.transmissions) {
    for (const m of t.body.matchAll(/Captain ([A-Z][a-z]+ [A-Z][a-z'-]+)(?:,| of the| of) (USS [A-Z][A-Za-z]+(?: [A-Z][a-z]+)?)/g)) named[m[2]] ??= m[1];
  }
  // Ships held back before hold-back rules carried a tag get it now (matched by the rule's reason or task).
  const holdTag = (f: FleetShip) => (s.resources?.fleet?.arrival?.holdBack ?? []).find((r) => r.tag && !f.tags?.includes(r.tag) && (f.unavailable?.reason === r.reason || (!!r.task && f.task === r.task)))?.tag;
  // Ships shadowing a tracked force before shadowing was kept in step: arrive with the force, not a little after it.
  const shadowed = (f: FleetShip): FleetShip => {
    if (!f.route || !/shadow|trail|follow/i.test(f.task ?? "")) return f;
    const leg = (s.contacts ?? []).flatMap((c) => c.legs).find((l) => l.to === f.route!.to && f.route!.arriveAt > l.arriveAt && f.route!.arriveAt - l.arriveAt <= 3 && l.departAt <= f.route!.departAt + 1);
    return leg ? { ...f, route: { ...f.route, arriveAt: leg.arriveAt } } : f;
  };
  const fleet: FleetShip[] = st.fleet.map((f) => { const t = holdTag(f); return shadowed({ ...f, captain: f.captain ?? named[f.name], task: f.task ?? (f.assignment || undefined), ...(t ? { tags: [...(f.tags ?? []), t] } : {}) }); });
  const departedAll = st.departed.map((d) => ({ ...d, fate: d.fate ?? (/destroyed|lost with all hands/i.test(d.reason) ? "destroyed" as const : "reassigned" as const) }));
  // Reassigned ships are now kept on the board as unavailable, not removed.
  const departed = departedAll.filter((d) => d.fate === "destroyed");
  const reassigned: FleetShip[] = departedAll.filter((d) => d.fate !== "destroyed").map(({ reason, lostIn: _l, fate: _f, ...f }) => ({ ...f, unavailable: { reason, since: st.clock ?? 0 }, route: undefined, destination: undefined, task: undefined }));
  fleet.push(...reassigned);
  const regs = new Set([...fleet, ...departed].map((f) => f.registry ?? "").filter(Boolean));
  const departedReg = departed.map((d) => { const r = d.registry ?? newRegistry(byId?.[d.classId], regs); if (r) regs.add(r); return { ...d, registry: r }; });
  return { ...st, departed: departedReg, fleet: crewShips(s, { ...st, fleet, departed: departedReg }, fleet, byId) };
}

/** A finite task's remaining time, for the board: "done in 3 days". */
export function taskDueText(state: GameState, f: FleetShip): string {
  if (f.taskUntil === undefined || f.unavailable) return "";
  const left = formatDuration(Math.max(0, f.taskUntil - (state.clock ?? 0)));
  return f.thenOrder ? `${left} left, then: ${f.thenOrder.task}` : `done in ${left}`;
}

/** Put ships where the GM's between-questions catch-up says they ended up (no journey: the time has passed). */
export function placeShips(s: Scenario, state: GameState, placements: { ship: string; at: string; task: string; taskHours?: number; arriveBy?: number; from?: Coords }[]): FleetShip[] {
  const now = state.clock ?? 0;
  return state.fleet.map((f) => {
    const p = placements.find((x) => x.ship.toLowerCase() === f.name.toLowerCase());
    if (!p || f.unavailable || f.hostileControl || !s.locations.some((l) => l.id === p.at)) return f;
    // Shadowing a tracked force: alongside it now, arriving with it.
    if (p.arriveBy !== undefined && p.from && p.arriveBy > now) return { ...f, location: TRANSIT, destination: p.at, transitSince: undefined, task: p.task || f.task, taskUntil: undefined, thenOrder: undefined, route: { from: p.from, to: p.at, departAt: now, arriveAt: p.arriveBy } };
    // A ship the game still has on a timed journey stays on it: the game, not the GM, says when it arrives.
    if (f.route && f.route.arriveAt > now) return { ...f, task: p.task || f.task };
    return { ...f, location: p.at, route: undefined, destination: undefined, transitSince: undefined, task: p.task || f.task, taskUntil: p.taskHours ? now + p.taskHours : undefined };
  });
}

/** Fill a scene's {ship:tag} placeholders with the tagged ship's name and class. */
export function fillShipNames(text: string, state: GameState, byId: Record<string, ShipClass>): string {
  return text.replace(/\{ship:([a-z0-9-]+)\}/g, (_m, tag: string) => {
    const f = state.fleet.find((x) => x.tags?.includes(tag)) ?? state.departed.find((x) => x.tags?.includes(tag));
    return f ? `the ${f.name} (${byId[f.classId]?.name ?? f.classId} class)` : "one of your ships";
  });
}

/** Authored cast whose scene has opened, plus everyone the GM has introduced. */
export function castSeen(s: Scenario, state: GameState): { name: string; role: string; group: string }[] {
  const seen = (key: string) => {
    if (!key.includes(":")) return s.stages.findIndex((st) => st.id === key) <= state.stageIndex;
    return !!(state.submitted[key] || state.submitted[`${key}:seen`] || state.submitted[`${key}:entered`]);
  };
  const authored = (s.cast ?? []).filter((c) => seen(c.introducedIn)).map((c) => ({ name: c.name, role: c.role, group: c.group ?? "People" }));
  const names = new Set(authored.map((c) => c.name));
  return [...authored, ...state.cast.filter((c) => !names.has(c.name)).map((c) => ({ name: c.name, role: c.role, group: "People" }))];
}

/** Factions still relevant: one can drop out once a secret about it is revealed. */
export function activeFactions(s: Scenario, state: GameState) {
  return s.factions.filter((f) => !(f.retiredBy && state.revealed.includes(f.retiredBy)));
}

/** Ships for the board: strongest first, then destroyed ships, greyed out. */
export function boardShips(state: GameState, byId: Record<string, ShipClass>) {
  const power = (f: FleetShip) => (byId[f.classId] ? totalRating(byId[f.classId]) : 0);
  const order = (a: FleetShip, b: FleetShip) => power(b) - power(a) || a.name.localeCompare(b.name);
  return [
    ...state.fleet.filter(isAvailable).sort(order).map((f) => ({ ship: f, destroyed: false, reason: "" })),
    ...state.fleet.filter((f) => f.unavailable).sort(order).map((f) => ({ ship: f, destroyed: false, reason: "" })),
    ...state.departed.filter((d) => d.fate === "destroyed").sort(order).map((d) => ({ ship: d as FleetShip, destroyed: true, reason: d.reason })),
  ];
}

/** Where a ship is right now: at its location, or part-way along its route. */
export function shipCoords(s: Scenario, state: GameState, f: FleetShip): Coords | undefined {
  if (f.route) {
    const to = locationCoords(s, f.route.to);
    if (!to || !f.route.from) return f.route.fromOutside ? undefined : to;
    const span = Math.max(1, f.route.arriveAt - f.route.departAt);
    const t = Math.min(1, Math.max(0, ((state.clock ?? 0) - f.route.departAt) / span));
    const fz = f.route.from.z ?? 10, tz = to.z ?? 10;
    return { x: f.route.from.x + (to.x - f.route.from.x) * t, y: f.route.from.y + (to.y - f.route.from.y) * t, z: fz + (tz - fz) * t };
  }
  return locationCoords(s, f.location === TRANSIT ? undefined : f.location);
}

export interface ShipOrder { ship: string; destination?: string; speed?: unknown; task: string; /** Hours a finite or timed task takes once the ship is there; absent for open-ended duties. */ taskHours?: number; /** Shadowing a tracked contact: arrive with it (this sector hour), or as soon after as the ship can. */ arriveBy?: number; /** What to do when that time is up. */ then?: { destination?: string; speed?: unknown; task: string; taskHours?: number; arriveBy?: number } }

/** A follow-on order, kept only when the first task has a time limit. */
function thenOf(o: ShipOrder, c?: ShipClass): FleetShip["thenOrder"] {
  if (!o.taskHours || !o.then?.task) return undefined;
  // A shadowing ship keeps pace with what it follows, so it may need its full speed.
  return { destination: o.then.destination, warp: o.then.destination ? (o.then.arriveBy !== undefined ? maxWarp(c) : speedToWarp(o.then.speed, c)) : undefined, task: o.then.task, taskHours: o.then.taskHours, arriveBy: o.then.arriveBy };
}

/** Apply the GM's ship orders: a new destination starts a timed journey; arrival is the engine's job. */
export function moveShips(s: Scenario, state: GameState, orders: ShipOrder[], byId: Record<string, ShipClass>, byScenario = false): FleetShip[] {
  const now = state.clock ?? 0;
  return state.fleet.map((f) => {
    const o = orders.find((x) => x.ship.toLowerCase() === f.name.toLowerCase());
    if (!o) return f;
    // Seized ships, and ships still on their way into the sector, go where the scenario says, not where orders say.
    if (!byScenario && (f.hostileControl || f.unavailable || (f.route?.fromOutside && f.route.arriveAt > now))) return f;
    const task = o.task || f.task;
    const heading = f.route?.to ?? (f.location === TRANSIT ? f.destination : f.location);
    const travelling = /^en route|^returning|^heading|^under way|^moving|^on the way|^diverted|^proceeding|^setting course|^to [A-Z]/i;
    if (!o.destination || o.destination === heading) {
      // Already there: don't let travel wording stick to a ship that isn't moving.
      const here = f.location !== TRANSIT && travelling.test(task ?? "");
      return { ...f, task: here ? `On station at ${s.locations.find((l) => l.id === f.location)?.name ?? f.location}` : task, taskUntil: o.task ? (o.taskHours ? (f.route && f.route.arriveAt > now ? f.route.arriveAt : now) + o.taskHours : undefined) : f.taskUntil, thenOrder: o.task ? thenOf(o, byId[f.classId]) : f.thenOrder };
    }
    const from = shipCoords(s, state, f) ?? locationCoords(s, state.starbase.locationId);
    const to = locationCoords(s, o.destination);
    const warp = speedToWarp(o.speed, byId[f.classId]);
    const ly = from && to ? distanceLy(from, to) : 0;
    if (ly < 0.05) return { ...f, location: o.destination, destination: undefined, route: undefined, transitSince: undefined, task, taskUntil: o.taskHours ? now + o.taskHours : undefined, thenOrder: thenOf(o, byId[f.classId]) };
    // Shadowing: arrive with the contact followed, or as soon after as the ship can make it.
    const fastest = travelHours(ly, o.arriveBy !== undefined ? maxWarp(byId[f.classId]) : warp);
    const hours = o.arriveBy !== undefined ? Math.max(fastest, o.arriveBy - now) : fastest;
    return { ...f, location: TRANSIT, destination: o.destination, transitSince: undefined, task, taskUntil: o.taskHours ? now + hours + o.taskHours : undefined, thenOrder: thenOf(o, byId[f.classId]), route: { from, to: o.destination, departAt: now, arriveAt: now + hours, warp } };
  });
}

/** Take ships out of action. forHours: back by itself after that long, at returnTo if given. */
export function makeUnavailable(state: GameState, ids: Set<string>, reason: string, forHours?: number, returnTo?: string, contact?: { outOfContact?: boolean; checkInEvery?: number }): FleetShip[] {
  const now = state.clock ?? 0;
  return state.fleet.map((f) => ids.has(f.uid) ? { ...f, unavailable: { reason, since: now, until: forHours !== undefined ? now + forHours : undefined, returnTo, ...(contact?.outOfContact ? { outOfContact: true, checkInEvery: contact.checkInEvery ?? 168 } : {}) } } : f);
}

/**
 * A ship the GM sends inside a nebula without marking it out of contact: mark it, checking in weekly
 * from when it gets there. Only for clear wording ("into/inside/within the nebula"), never the edge.
 */
export function nebulaContact(s: Scenario, state: GameState, orders: ShipOrder[], skip: Set<string>): FleetShip[] {
  const inside = /\b(inside|into|within|deep in|enter(s|ing)?)\b[^.;]*\bnebula\b/i;
  return state.fleet.map((f) => {
    const o = orders.find((x) => x.ship.toLowerCase() === f.name.toLowerCase());
    if (!o || skip.has(f.name.toLowerCase()) || f.unavailable || !inside.test(o.task) || /\bedge|border|outside\b/i.test(o.task)) return f;
    const where = f.route?.to ?? f.location;
    if (s.locations.find((l) => l.id === where)?.kind !== "nebula") return f;
    const since = f.route ? f.route.arriveAt : (state.clock ?? 0);
    return { ...f, unavailable: { reason: o.task, since, outOfContact: true, checkInEvery: 168 } };
  });
}

/** For a ship out of contact by choice: the next scheduled check-in after now. */
export function nextCheckIn(f: FleetShip, now: number): number | undefined {
  const u = f.unavailable;
  if (!u?.outOfContact || !u.checkInEvery) return undefined;
  const next = u.since + Math.max(1, Math.floor((now - u.since) / u.checkInEvery) + 1) * u.checkInEvery;
  return u.until !== undefined && next >= u.until ? undefined : next;
}

/** Bring ships back into action, where they were or at their return point. */
export function makeAvailable(s: Scenario | undefined, state: GameState, ids: Set<string>, task?: string): FleetShip[] {
  return state.fleet.map((f) => {
    if (!ids.has(f.uid) || !f.unavailable) return f;
    const at = f.unavailable.returnTo ?? (f.location && f.location !== TRANSIT ? f.location : f.route?.to) ?? state.starbase.locationId;
    const where = s ? locationName(s, at) : at;
    const travelling = !!f.route && f.route.arriveAt > (state.clock ?? 0) && !f.unavailable.returnTo;
    return travelling
      ? { ...f, unavailable: undefined, task: task ?? f.task }
      : { ...f, unavailable: undefined, location: at, route: undefined, destination: undefined, task: task ?? `Back in action at ${where}; awaiting orders` };
  });
}

/** Move the clock forward; ships whose journeys are done arrive, and ships whose time out of action is up come back. The clock never runs backwards. */
export function advanceClock(s: Scenario, state: GameState, to: number): GameState {
  const clock = Math.max(state.clock ?? 0, to);
  const back = new Set(state.fleet.filter((f) => f.unavailable?.until !== undefined && f.unavailable.until <= clock).map((f) => f.uid));
  const restored = back.size ? makeAvailable(s, { ...state, clock }, back) : state.fleet;
  const fleet = restored.map((f0) => {
    // A timed task whose time is up: its follow-on order starts, or it's done and the ship awaits orders.
    const f = f0.taskUntil !== undefined && f0.taskUntil <= clock && !f0.unavailable ? finishTask(s, f0) : f0;
    if (!f.route || f.route.arriveAt > clock) return f;
    const where = s.locations.find((l) => l.id === f.route!.to)?.name ?? f.route.to;
    const task = f.route.fromOutside ? `Arrived at ${where}; awaiting orders`
      : !f.task || /^en route|^returning|^heading|^under way|^arriving|^moving|^on the way|^diverted|^proceeding|^setting course|^to [A-Z]/i.test(f.task) ? `On station at ${where}` : f.task;
    return { ...f, location: f.route.to, destination: undefined, route: undefined, task };
  });
  return { ...state, clock, fleet };
}

function finishTask(s: Scenario, f: FleetShip): FleetShip {
  const at = f.taskUntil!;
  const t = f.thenOrder;
  if (!t) return { ...f, taskUntil: undefined, task: f.task ? `Completed: ${f.task.replace(/^Completed: /, "")}; awaiting orders` : "Awaiting orders" };
  const here = f.route ? undefined : locationCoords(s, f.location);
  const to = t.destination ? locationCoords(s, t.destination) : undefined;
  if (t.destination && here && to && t.destination !== f.location) {
    const fastest = travelHours(distanceLy(here, to), t.warp ?? 6);
    const hours = t.arriveBy !== undefined ? Math.max(fastest, t.arriveBy - at) : fastest;
    return { ...f, location: TRANSIT, destination: t.destination, task: t.task, thenOrder: undefined, taskUntil: t.taskHours ? at + hours + t.taskHours : undefined, route: { from: here, to: t.destination, departAt: at, arriveAt: at + hours, warp: t.warp } };
  }
  return { ...f, task: t.task, thenOrder: undefined, taskUntil: t.taskHours ? at + t.taskHours : undefined };
}

/** Ships from older saves that were in transit with no timed route: put them where they were going. */
export function arriveAll(s: Scenario, state: GameState): FleetShip[] {
  return state.fleet.map((f) => {
    if (f.location !== TRANSIT || f.route || !f.destination) return f;
    const where = s.locations.find((l) => l.id === f.destination)?.name ?? f.destination;
    const task = !f.task || /^en route|^returning|^heading|^under way/i.test(f.task) ? `On station at ${where}` : f.task;
    return { ...f, location: f.destination, destination: undefined, transitSince: undefined, task };
  });
}

/** For the ship board: "In transit → Lysara · arrives in 31 hours". */
export function whereText(s: Scenario, state: GameState, f: FleetShip): string {
  const now = state.clock ?? 0;
  if (f.unavailable) {
    const u = f.unavailable;
    if (u.outOfContact) {
      if (f.route && f.route.arriveAt > now) return `In transit → ${locationName(s, f.route.to)}${f.route.warp ? ` at warp ${Math.round(f.route.warp * 10) / 10}` : ""} · arrives in ${formatDuration(f.route.arriveAt - now)}, then out of contact (weekly check-ins)`;
      const ci = nextCheckIn(f, now);
      const at = f.location && f.location !== TRANSIT ? ` at ${locationName(s, f.location)}` : "";
      return `Out of contact${at}${ci !== undefined ? ` · next check-in in ${formatDuration(ci - now)}` : ""}${u.until !== undefined ? ` · back in contact in ${formatDuration(Math.max(0, u.until - now))}` : ""}`;
    }
    return `Unavailable${u.until !== undefined ? ` · back in ${formatDuration(Math.max(0, u.until - now))}${u.returnTo ? ` at ${locationName(s, u.returnTo)}` : ""}` : ""}`;
  }
  if (f.location !== TRANSIT) return locationName(s, f.location);
  const dest = f.route?.to ?? f.destination;
  const speed = f.route?.warp ? ` at warp ${Math.round(f.route.warp * 10) / 10}` : "";
  const eta = f.route ? ` · arrives in ${formatDuration(Math.max(0, f.route.arriveAt - now))}` : "";
  return `In transit${dest ? ` → ${locationName(s, dest)}` : ""}${speed}${eta}`;
}

export const TRANSIT = "transit";
export function locationName(s: Scenario, id?: string): string {
  if (!id) return "Unknown";
  if (id === TRANSIT) return "In transit";
  return s.locations.find((l) => l.id === id)?.name ?? id;
}

// ── Fleet rules ────────────────────────────────────────

export interface RuleCheck { label: string; ok: boolean; detail: string }

/**
 * The classes a fleet category offers: its explicit class list, or every class of that ShipClass
 * category not claimed by another category's list; banned tags are never offered.
 */
export function classesIn(rules: FleetRules, catId: string, catalogue: ShipClass[]): ShipClass[] {
  const banned = (c: ShipClass) => (rules.bannedTags ?? []).some((t) => c.tags.includes(t));
  const cat = rules.categories.find((x) => x.id === catId);
  if (cat?.classes) return cat.classes.map((id) => catalogue.find((c) => c.id === id)).filter((c): c is ShipClass => !!c && !banned(c));
  const claimed = new Set(rules.categories.flatMap((x) => x.classes ?? []));
  return catalogue.filter((c) => c.category === catId && !claimed.has(c.id) && !banned(c));
}

export function checkFleet(rules: FleetRules, fleet: FleetShip[], byId: Record<string, ShipClass>): RuleCheck[] {
  const classes = fleet.map((f) => byId[f.classId]).filter(Boolean);
  const checks: RuleCheck[] = [];
  checks.push({
    label: `Up to ${rules.maxShips} ships`,
    ok: fleet.length > 0 && fleet.length <= rules.maxShips,
    detail: `${fleet.length} of ${rules.maxShips}`,
  });
  for (const t of rules.tagLimits ?? []) {
    const n = classes.filter((c) => c.tags.includes(t.tag)).length;
    checks.push({ label: t.label, ok: n <= t.max, detail: `${n} of at most ${t.max}` });
  }
  for (const r of rules.roleMinimums ?? []) {
    const n = classes.filter((c) => c.combatRole === r.combatRole).length;
    checks.push({ label: r.label, ok: n >= r.min, detail: `${n} of at least ${r.min}` });
  }
  const missing = fleet.filter((f) => !f.assignment || !f.mission.trim());
  checks.push({
    label: "Every ship has a duty and a primary mission",
    ok: fleet.length > 0 && missing.length === 0,
    detail: missing.length ? `${missing.length} incomplete` : "Complete",
  });
  const req = rules.justificationRequired ?? [];
  const needs = fleet.filter((f) => {
    const c = byId[f.classId];
    if (!c) return false;
    return req.includes("all") || (req.includes("capital") && c.tags.includes("capital")) || (req.includes("non-combat") && c.combatRole === "non-combat");
  });
  const unjustified = needs.filter((f) => !f.justification.trim());
  if (needs.length) {
    checks.push({
      label: "Capital and non-combat ships are justified",
      ok: unjustified.length === 0,
      detail: unjustified.length ? `${unjustified.length} need a justification` : "Complete",
    });
  }
  return checks;
}

export function needsJustification(rules: FleetRules, c: ShipClass): boolean {
  const req = rules.justificationRequired ?? [];
  return req.includes("all") || (req.includes("capital") && c.tags.includes("capital")) || (req.includes("non-combat") && c.combatRole === "non-combat");
}

// ── Fleet requests and allocation ──────────────────────

export const DEFAULT_CHANCE: Record<Availability, number> = {
  Ubiquitous: 0.95, Common: 0.8, Uncommon: 0.5, Rare: 0.3, "Ultra-rare": 0.05, Unique: 0.1,
};
/** Each extra ship of the same class is multiplied by this, once per copy already assigned. */
export const DEFAULT_REPEAT: Record<Availability, number> = {
  Ubiquitous: 1, Common: 0.85, Uncommon: 0.5, Rare: 0.15, "Ultra-rare": 0, Unique: 0.02,
};
function repeatFactor(rules: FleetRules, c: ShipClass, copies: number): number {
  if (!copies) return 1;
  const f = { ...DEFAULT_REPEAT, ...(rules.allocation?.repeatFactor ?? {}) }[c.availability as Availability] ?? 0.5;
  return f ** copies;
}
const TIERS: Availability[] = ["Unique", "Ultra-rare", "Rare", "Uncommon", "Common", "Ubiquitous"];
const WEIGHT: Record<string, number> = { Ubiquitous: 5, Common: 4, Uncommon: 2, Rare: 1, "Ultra-rare": 0.1, Unique: 0.25 };
function sectorFactor(rules: FleetRules, c: ShipClass): number {
  const a = rules.allocation;
  // An experimental ship is half as easy to get as a frontline one.
  const status = a?.statusFactor?.[c.status] ?? (c.status === "Experimental" ? (a?.statusFactor?.Frontline ?? 1) * 0.5 : undefined) ?? 1;
  return status * (a?.roleFactor?.[c.combatRole] ?? 1);
}

/**
 * Chance Starfleet grants a preferred class, after availability, sector factors
 * and any grade shift; `copies` already assigned reduce it for scarce classes.
 */
export function grantChance(rules: FleetRules, c: ShipClass, tierShift = 0, copies = 0): number {
  const chance = { ...DEFAULT_CHANCE, ...(rules.availabilityChance ?? {}) };
  // Ultra-rare: no floor and never a second one. A grade shift doubles or halves the chance (an
  // experimental ship gets none), rather than moving it a whole tier.
  if (c.availability === "Ultra-rare") {
    if (copies) return 0;
    const shift = c.status === "Experimental" ? 1 : 2 ** tierShift;
    return Math.min(chance["Ultra-rare"] * 2, chance["Ultra-rare"] * shift * sectorFactor(rules, c));
  }
  if (c.status === "Experimental") tierShift = 0; // good answers never improve the odds of an experimental ship
  const i = TIERS.indexOf(c.availability as Availability);
  const tier = TIERS[Math.max(0, Math.min(TIERS.length - 1, (i < 0 ? 2 : i) + tierShift))];
  const base = Math.max(0.05, Math.min(0.95, chance[tier] * sectorFactor(rules, c)));
  return base * repeatFactor(rules, c, copies);
}

/** True if the fleet carries more front-line warships than the sector tolerates. */
export function postureTriggered(rules: FleetRules, fleet: FleetShip[], byId: Record<string, ShipClass>): boolean {
  if (!rules.posture) return false;
  return fleet.filter((f) => byId[f.classId]?.combatRole === "warship").length > rules.posture.maxWarships;
}

export function checkRequest(rules: FleetRules, req: FleetRequest, byId: Record<string, ShipClass> = {}): RuleCheck[] {
  const total = req.lines.reduce((n, l) => n + l.count, 0);
  const cat = (id: string) => rules.categories.find((c) => c.id === id);
  const capital = req.lines.filter((l) => cat(l.category)?.capital).reduce((n, l) => n + l.count, 0);
  const nonCombat = req.lines.filter((l) => cat(l.category)?.nonCombat).reduce((n, l) => n + l.count, 0);
  const checks: RuleCheck[] = [
    { label: `Up to ${rules.maxShips} ships`, ok: total > 0 && total <= rules.maxShips, detail: `${total} of ${rules.maxShips}` },
  ];
  for (const t of rules.tagLimits ?? []) checks.push({ label: t.label, ok: capital <= t.max, detail: `${capital} of at most ${t.max}` });
  for (const r of rules.roleMinimums ?? []) {
    const exact = rules.nonCombatMax === r.min;
    checks.push({ label: r.label, ok: nonCombat >= r.min && (rules.nonCombatMax === undefined || nonCombat <= rules.nonCombatMax), detail: `${nonCombat} of ${exact ? "exactly" : "at least"} ${r.min}` });
  }
  for (const c of rules.categories.filter((x) => x.max !== undefined && !x.capital)) {
    const n = req.lines.filter((l) => l.category === c.id).reduce((t, l) => t + l.count, 0);
    const noun = c.label.toLowerCase();
    const plural = c.max === 1 ? noun : /ship$/.test(noun) ? `${noun}s` : `${noun} ships`;
    checks.push({ label: `At most ${c.max} ${plural}`, ok: n <= c.max!, detail: `${n} of at most ${c.max}` });
  }
  const unexplained = req.lines.filter((l) => !l.purpose.trim());
  checks.push({ label: "Every request says what the ships are for", ok: req.lines.length > 0 && unexplained.length === 0, detail: unexplained.length ? `${unexplained.length} missing` : "Complete" });
  // Shown only when broken (e.g. a request saved before these rules): no class preferred twice, one ultra-rare or experimental ship per request.
  const prefs = req.lines.map((l) => l.preferredClassId).filter(Boolean);
  const dupes = [...new Set(prefs.filter((p, i) => prefs.indexOf(p) !== i))];
  if (dupes.length) checks.push({ label: "Each class preferred in only one request", ok: false, detail: dupes.map((d) => byId[d]?.name ?? d).join(", ") });
  const multi = req.lines.filter((l) => l.count > 1 && isSingleOnly(byId[l.preferredClassId]));
  if (multi.length) checks.push({ label: "Ultra-rare and experimental classes: one ship per request", ok: false, detail: multi.map((l) => byId[l.preferredClassId].name).join(", ") });
  checks.push({ label: "Overall fleet disposition described", ok: req.disposition.trim().length > 0, detail: req.disposition.trim() ? "Complete" : "Missing" });
  return checks;
}

export function checkAssignments(fleet: FleetShip[]): RuleCheck {
  const missing = fleet.filter((f) => !f.assignment || !f.mission.trim());
  return { label: "Every ship has a duty and a primary mission", ok: fleet.length > 0 && missing.length === 0, detail: missing.length ? `${missing.length} incomplete` : "Complete" };
}


/**
 * Starfleet fills each requested slot. A preferred class is granted with a
 * chance set by its availability, the sector's status and combat-role factors,
 * and the plan's grade; otherwise Starfleet sends another class from the same
 * category, weighted the same way. Every slot is filled.
 */
export function allocateFleet(rules: FleetRules, req: FleetRequest, catalogue: ShipClass[], promptId: string, tierShift = 0, rand: () => number = Math.random, existing: { name: string; classId: string }[] = []): FleetShip[] {
  const out: FleetShip[] = [];
  const taken = new Set(existing.map((e) => e.name.replace(/^USS /, "")));
  // Ships already in the sector count toward the repeat penalty.
  const copies: Record<string, number> = {};
  for (const e of existing) copies[e.classId] = (copies[e.classId] ?? 0) + 1;
  const prefsSeen = new Set<string>();
  const byCat = Object.fromEntries(catalogue.map((c) => [c.id, c]));
  const maxW = rules.allocation?.maxWarships;
  let warships = existing.filter((e) => byCat[e.classId]?.combatRole === "warship").length;
  const capped = () => maxW !== undefined && warships >= maxW;
  // Once the warship cap is reached, leave warships out of a list (unless nothing else is left).
  const noWar = (list: ShipClass[]) => { if (!capped()) return list; const l = list.filter((c) => c.combatRole !== "warship"); return l.length ? l : list; };
  for (const line of req.lines) {
    const all = classesIn(rules, line.category, catalogue);
    if (!all.length) continue;
    // A class can be the preference of only one request (the UI enforces this; older saves may not).
    const pref = line.preferredClassId && !prefsSeen.has(line.preferredClassId) ? all.find((c) => c.id === line.preferredClassId) : undefined;
    if (pref) prefsSeen.add(pref.id);
    // Experimental ships are never sent as replacements: only a request by name can bring one.
    const pool = all.filter((c) => c.status !== "Experimental");
    const label = rules.categories.find((c) => c.id === line.category)?.label ?? line.category;
    for (let i = 0; i < line.count; i++) {
      let pick: ShipClass | undefined;
      // An ultra-rare or experimental preference covers only the first ship of a request.
      const prefHere = pref && (i === 0 || !isSingleOnly(pref)) ? pref : undefined;
      const refused = !!prefHere && prefHere.combatRole === "warship" && capped();
      if (prefHere && !refused && rand() < grantChance(rules, prefHere, tierShift, copies[prefHere.id] ?? 0)) pick = prefHere;
      const cat = rules.categories.find((c) => c.id === line.category);
      const weighted = (list: ShipClass[], extra: (c: ShipClass) => number = () => 1) => {
        const w = (c: ShipClass) => (WEIGHT[c.availability] ?? 1) * sectorFactor(rules, c) * repeatFactor(rules, c, copies[c.id] ?? 0) * extra(c);
        const total = list.reduce((n, c) => n + w(c), 0);
        let r = rand() * total;
        return list.find((c) => (r -= w(c)) < 0) ?? list.filter((c) => w(c) > 0).pop() ?? list[list.length - 1];
      };
      if (!pick && cat?.fallbackCategory) {
        // Scarce category: other classes must win their own roll, else a fallback-category ship.
        const others = noWar(pool.filter((c) => c.id !== pref?.id)).sort(() => rand() - 0.5);
        pick = others.find((c) => rand() < grantChance(rules, c, tierShift, copies[c.id] ?? 0));
        if (!pick) {
          const fb = noWar(classesIn(rules, cat.fallbackCategory, catalogue).filter((c) => c.status !== "Experimental"));
          const boost = (c: ShipClass) => cat.fallbackStatusFactor?.[c.status] ?? (c.status === "Experimental" ? cat.fallbackStatusFactor?.Frontline : undefined) ?? 1;
          if (fb.length) pick = weighted(fb, boost);
        }
      }
      if (!pick) {
        const others = pref && pool.length > 1 ? pool.filter((c) => c.id !== pref.id) : pool;
        pick = weighted(noWar(others));
      }
      if (pick.combatRole === "warship") warships++;
      copies[pick.id] = (copies[pick.id] ?? 0) + 1;
      const named = pickShipName(pick.id, pick.category, taken, rand);
      taken.add(named.name);
      out.push({
        uid: uid(),
        classId: pick.id,
        name: `USS ${named.name}`,
        registry: named.registry,
        assignment: "",
        mission: line.purpose,
        justification: line.purpose,
        addedIn: promptId,
        requested: `${label}${pref ? ` (${pref.name} preferred)` : ""}`,
        substituted: pref ? pick.id !== pref.id : pick.category !== line.category,
        ...(refused ? { substituteReason: rules.allocation?.warshipRefusal ?? `Operations will release no more than ${maxW} warships to this command.` } : {}),
      });
    }
  }
  return out;
}

// ── Effects ────────────────────────────────────────────

function selectShips(state: GameState, sel: ShipSelector, count: number, byId: Record<string, ShipClass>): FleetShip[] {
  // Ships out of action are only found by name: by tag or by choice.
  const fleet = typeof sel === "object" && ("tagged" in sel || "choice" in sel) ? [...state.fleet] : state.fleet.filter(isAvailable);
  const score = (f: FleetShip) => {
    const c = byId[f.classId];
    return c ? totalRating(c) * 10000 + (c.lengthM ?? 0) : 0;
  };
  if (sel === "strongest") return fleet.sort((a, b) => score(b) - score(a)).slice(0, count);
  if (sel === "largest-mixed") {
    return fleet.filter((f) => byId[f.classId]?.combatRole === "combat-capable" && !f.commandedBy).sort((a, b) => (byId[b.classId]?.lengthM ?? 0) - (byId[a.classId]?.lengthM ?? 0)).slice(0, Math.min(count, 1));
  }
  if (sel === "weakest-combat") {
    return fleet.filter((f) => byId[f.classId]?.combatRole !== "non-combat").sort((a, b) => score(a) - score(b)).slice(0, count);
  }
  if ("assignment" in sel) {
    const pick = fleet.filter((f) => f.assignment === sel.assignment).sort((a, b) => score(a) - score(b));
    return (pick.length ? pick : selectShips(state, "weakest-combat", count, byId)).slice(0, count);
  }
  if ("tagged" in sel) return fleet.filter((f) => (f.tags ?? []).includes(sel.tagged)).slice(0, count);
  if ("choice" in sel) {
    const name = (state.answers[sel.choice] ?? "").toLowerCase();
    return fleet.filter((f) => f.name.toLowerCase() === name).slice(0, count);
  }
  return fleet.filter((f) => f.addedIn === sel.addedIn).slice(0, count);
}

export function applyEffects(state: GameState, effects: Effect[] | undefined, stageId: string, byId: Record<string, ShipClass>, sourceKey?: string, scn?: Scenario): GameState {
  let s = state;
  for (const e of effects ?? []) {
    switch (e.type) {
      case "set-unavailable": {
        const ids = new Set(selectShips(s, e.selector, 99, byId).map((g) => g.uid));
        s = { ...s, fleet: makeUnavailable(s, ids, e.reason, e.forHours, e.returnTo) };
        break;
      }
      case "set-available": {
        const ids = new Set(selectShips(s, e.selector, 99, byId).map((g) => g.uid));
        s = { ...s, fleet: makeAvailable(scn, s, ids, e.task) };
        break;
      }
      case "tag-ship": {
        const ids = new Set(selectShips(s, e.selector, 99, byId).map((g) => g.uid));
        s = { ...s, fleet: s.fleet.map((f) => ids.has(f.uid) && !(f.tags ?? []).includes(e.tag) ? { ...f, tags: [...(f.tags ?? []), e.tag] } : f) };
        break;
      }
      case "set-command": {
        const ids = new Set(selectShips(s, e.selector, 99, byId).map((g) => g.uid));
        s = { ...s, fleet: s.fleet.map((f) => ids.has(f.uid) ? { ...f, commandedBy: e.commandedBy ?? undefined, hostileControl: e.commandedBy ? !!e.hostile || undefined : undefined, ...(e.task ? { task: e.task } : {}) } : f) };
        break;
      }
      case "move-ship": {
        if (!scn) break;
        const names = selectShips(s, e.selector, 99, byId).map((g) => g.name);
        s = { ...s, fleet: moveShips(scn, s, names.map((ship) => ({ ship, destination: e.to, speed: e.speed, task: e.task })), byId, true) };
        break;
      }
      case "set-flag":
        s = { ...s, flags: { ...s.flags, [e.flag]: e.value } };
        break;
      case "adjust-standing": {
        const cur = s.standings[e.factionId] ?? 0;
        s = { ...s, standings: { ...s.standings, [e.factionId]: Math.max(-3, Math.min(3, cur + e.delta)) } };
        break;
      }
      case "remove-ships": {
        const gone = selectShips(s, e.selector, e.count, byId);
        if ((e.fate ?? "reassigned") === "reassigned") {
          // Reassigned: still on the board, out of action until something brings it back.
          const ids = new Set(gone.map((g) => g.uid));
          s = {
            ...s,
            fleet: s.fleet.map((f) => ids.has(f.uid) ? { ...f, unavailable: { reason: e.reason, since: s.clock ?? 0 }, route: undefined, destination: undefined, task: undefined } : f),
            log: [...s.log, ...gone.map((g) => ({ stageId, text: `${g.name} (${byId[g.classId]?.name ?? g.classId} class): ${e.reason}.` }))],
          };
          break;
        }
        const ids = new Set(gone.map((g) => g.uid));
        s = {
          ...s,
          fleet: s.fleet.filter((f) => !ids.has(f.uid)),
          departed: [...s.departed, ...gone.map((g) => ({ ...g, reason: e.reason, lostIn: sourceKey, fate: e.fate ?? "reassigned" }))],
          log: [...s.log, ...gone.map((g) => ({ stageId, text: `${g.name} (${byId[g.classId]?.name ?? g.classId} class): ${e.reason}.` }))],
        };
        break;
      }
      case "reveal":
        if (!s.revealed.includes(e.secretId)) s = { ...s, revealed: [...s.revealed, e.secretId] };
        break;
      case "log":
        s = { ...s, log: [...s.log, { stageId, text: e.text }] };
        break;
    }
  }
  return s;
}

// ── Conditions ─────────────────────────────────────────

/** Ships under the admiral's own command that have arrived at a place (not in transit). */
export function shipsAt(state: GameState, at: string): FleetShip[] {
  // A ship out of contact by choice (searching inside a nebula) is still physically there.
  return state.fleet.filter((f) => f.location === at && !f.route && !f.commandedBy && (!f.unavailable || f.unavailable.outOfContact));
}

export function conditionsMet(state: GameState, conds: Condition[] | undefined, byId: Record<string, ShipClass>): boolean {
  return (conds ?? []).every((c) => {
    if ("flag" in c) return "notEquals" in c ? state.flags[c.flag] !== c.notEquals : state.flags[c.flag] === c.equals;
    if ("combatVesselsAt" in c) {
      const n = shipsAt(state, c.combatVesselsAt).filter((f) => isCombatVessel(byId[f.classId])).length;
      return (c.atLeast === undefined || n >= c.atLeast) && (c.atMost === undefined || n <= c.atMost);
    }
    if ("evacuationAt" in c) {
      const n = shipsAt(state, c.evacuationAt).reduce((t, f) => t + (byId[f.classId]?.evacuation ?? 0), 0);
      return (c.atLeast === undefined || n >= c.atLeast) && (c.atMost === undefined || n <= c.atMost);
    }
    if ("heavyModernAt" in c) return shipsAt(state, c.heavyModernAt).some((f) => isHeavyModern(byId[f.classId])) === c.present;
    if ("standing" in c) {
      const v = state.standings[c.standing] ?? 0;
      return (c.atLeast === undefined || v >= c.atLeast) && (c.atMost === undefined || v <= c.atMost);
    }
    if ("shipTagged" in c) return state.fleet.some((f) => (f.tags ?? []).includes(c.shipTagged));
    return state.fleet.some((f) => !f.unavailable && byId[f.classId]?.tags.includes(c.fleetHasTag));
  });
}

/** Standing changes between two states, for display. */
export function standingChanges(before: GameState, after: GameState): { factionId: string; from: number; to: number }[] {
  return Object.keys(after.standings)
    .filter((k) => (before.standings[k] ?? 0) !== after.standings[k])
    .map((k) => ({ factionId: k, from: before.standings[k] ?? 0, to: after.standings[k] }));
}

export function standingLabel(n: number): string {
  return ["Hostile", "Unfriendly", "Wary", "Neutral", "Cordial", "Friendly", "Close ally"][n + 3] ?? "Neutral";
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

/** Reinforcement answers are stored as JSON request lines in answers[promptId]. */
export function readLines(state: GameState, promptId: string): RequestLine[] {
  try { return JSON.parse(state.answers[promptId] || "[]") as RequestLine[]; } catch { return []; }
}
