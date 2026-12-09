// Engine tests for the Sector Omicron mechanics. Run: npx esbuild test/mechanics.test.ts --bundle --platform=node --outfile=/tmp/t.js && node /tmp/t.js
import { SHIPS_BY_ID as byId } from "../src/data/ships";
import type { ArrivalPlan, GameEvent, Scenario } from "../src/engine/scenarioTypes";
import type { FleetShip, GameState } from "../src/engine/state";
import { advanceClock, applyEffects, conditionsMet, makeAvailable, makeUnavailable, migrate, moveShips, newGame } from "../src/engine/state";
import { applyLosses, contactsNow, factLines, firstWaveSize, holdBack, pickVariant, playedEvent, scheduleArrivals, variantFlag } from "../src/engine/mechanics";

let fails = 0;
const ok = (cond: unknown, label: string) => { console.log(`${cond ? "PASS" : "FAIL"}  ${label}`); if (!cond) fails++; };

const S = {
  id: "test", title: "Test", version: "0", complexity: "low", era: "TNG", year: 2379,
  playerRole: { rank: "", title: "", briefing: "" }, setting: { overview: "", assumptions: [] }, factions: [],
  locations: [
    { id: "home", name: "D'Noth", kind: "planet", coords: { x: 9, y: 8.8 } },
    { id: "mw", name: "Miriam's World", kind: "planet", coords: { x: 13.5, y: 9 } },
    { id: "south", name: "Southern crossing", kind: "border", coords: { x: 10.5, y: 0 } },
    { id: "hr", name: "Hrattoria", kind: "planet", coords: { x: 15.1, y: 9.4 } },
    { id: "neb", name: "Azul Nebula", kind: "nebula", coords: { x: 14.4, y: 11.8 } },
  ],
  resources: {}, stages: [], gm: { tone: "", improvisation: "" },
  contacts: [{ id: "hf", name: "Hrattorian task force", description: "2 Hrotai, 4 Hrellis", legs: [{ from: "hr", to: "mw", departAt: 1080, arriveAt: 1147 }], visibleFrom: 1080 }],
} as unknown as Scenario;

const ship = (name: string, classId: string, extra: Partial<FleetShip> = {}): FleetShip => ({ uid: name, classId, name, assignment: "Patrol", mission: "x", justification: "", addedIn: "q1-fleet", ...extra });
let st: GameState = { ...newGame(S), starbase: { locationId: "home", orbit: "planet-orbit", reasoning: "" },
  fleet: [ship("Venture", "galaxy"), ship("Thunder", "akira"), ship("Kestrel", "saber"), ship("Budapest", "norway"), ship("Hope", "olympic"), ship("Curie", "nova"), ship("Ajax", "miranda")] };

// 1. Staggered arrival
const plan: ArrivalPlan = { from: "Starbase 14", prompt: "", waves: [{ size: 3, arriveAt: 168, label: "First wave" }, { arriveAt: 504, label: "Second wave" }],
  holdBack: [{ pick: "most-capable", reason: "refit", arriveAt: 1092, at: "south" }, { pick: "non-combat", reason: "cargo transfer", arriveAt: 1584 }] };
// Hold-backs are random: count picks over many tries
const tally: Record<string, number> = {};
for (let i = 0; i < 4000; i++) for (const f of holdBack(plan, st, byId).filter((x) => x.unavailable)) tally[`${f.unavailable!.reason}:${f.name}`] = (tally[`${f.unavailable!.reason}:${f.name}`] ?? 0) + 1;
console.log("      hold-back picks /4000:", JSON.stringify(tally));
ok(tally["refit:Thunder"] > 1800 && tally["refit:Venture"] > 1000 && tally["refit:Budapest"] > 600, "most-capable: Akira (warship) first, then Galaxy, then Norway (light cruiser)");
ok(tally["cargo transfer:Hope"] > 1500 && tally["cargo transfer:Curie"] > 1500, "non-combat: either non-combat ship, about evenly");
const seq = [0.6, 0]; let si = 0;
st = { ...st, fleet: holdBack(plan, st, byId, () => seq[si++] ?? 0) };   // deterministic: slot 2 (the Galaxy), first non-combat (Hope)
const heldNames = st.fleet.filter((f) => f.unavailable).map((f) => f.name);
ok(heldNames.join() === "Venture,Hope" && st.fleet.find((f) => f.name === "Venture")!.unavailable!.until === 1092, `held ships are unavailable until they arrive: ${heldNames.join(", ")}`);
ok(firstWaveSize(plan, st.fleet) === 3, "first wave size excludes held ships");
const firstPick = ["Thunder", "Kestrel", "Budapest"];
st = { ...st, fleet: scheduleArrivals(st, plan, firstPick) };
const r = (n: string) => st.fleet.find((f) => f.name === n)!.route!;
ok(r(firstPick[0]).arriveAt === 168 && r("Ajax").arriveAt === 504 && !st.fleet.find((f) => f.name === "Venture")!.route, "routes: first wave day 7, second day 21; held ships have no route, just a return time");
st = advanceClock(S, st, 192);
ok(st.fleet.filter((f) => f.location === "home").map((f) => f.name).sort().join() === [...firstPick].sort().join(), "day 8: only the first wave is at the starbase");
ok(st.fleet.find((f) => f.name === "Venture")!.unavailable && !conditionsMet(st, [{ fleetHasTag: "saucer-separation" }], byId), "an unavailable ship doesn't count (the Galaxy's tags don't)");
// Arriving ships can't be redirected by orders before they arrive
const blocked = moveShips(S, st, [{ ship: "Ajax", destination: "mw", task: "go" }], byId);
ok(blocked.find((f) => f.name === "Ajax")!.route!.to === "home", "a ship still arriving from outside ignores orders");

// Unavailable ships return on schedule, at their return point
const back = advanceClock(S, st, 1100);
const v1 = back.fleet.find((f) => f.name === "Venture")!;
ok(!v1.unavailable && v1.location === "south" && /Back in action at Southern crossing/.test(v1.task ?? ""), `back in action on time: ${v1.location}, "${v1.task}"`);
// The GM can take a ship out of action and bring it back
let gm = { ...st, fleet: makeUnavailable(st, new Set(["Budapest"]), "Deep in the nebula, out of contact", 48) };
ok(gm.fleet.find((f) => f.name === "Budapest")!.unavailable?.until === (st.clock ?? 0) + 48, "GM: out of action for 48 hours");
gm = { ...gm, fleet: makeAvailable(S, gm, new Set(["Budapest"])) };
ok(!gm.fleet.find((f) => f.name === "Budapest")!.unavailable, "GM: brought back early");
ok(moveShips(S, { ...st, fleet: makeUnavailable(st, new Set(["Thunder"]), "x") }, [{ ship: "Thunder", destination: "mw", task: "go" }], byId).find((f) => f.name === "Thunder")!.route?.to !== "mw", "orders can't move an unavailable ship");
// Reassignment keeps the ship on the board, out of action
const re = applyEffects(st, [{ type: "remove-ships", selector: "strongest", count: 1, reason: "Reassigned by Starfleet Command" }], "q2", byId);
const reShip = re.fleet.find((f) => f.unavailable?.reason === "Reassigned by Starfleet Command");
ok(re.fleet.length === st.fleet.length && re.departed.length === 0 && reShip?.name === "Thunder", `reassigned: ${reShip?.name} stays in the fleet as unavailable (the strongest available ship, not the held Galaxy)`);
// Older saves: reassigned departures come back as unavailable ships
const old = migrate(S, { ...st, departed: [{ ...ship("Old", "excelsior"), reason: "Reassigned by Starfleet Command at the last minute", fate: "reassigned" }, { ...ship("Gone", "miranda"), reason: "Destroyed in the crossfire", fate: "destroyed" }] }, byId);
ok(old.fleet.some((f) => f.name === "Old" && f.unavailable) && old.departed.map((d) => d.name).join() === "Gone", "migration: reassigned → unavailable; destroyed stays destroyed");

// 2. Command: tag the courier from a ship-choice, hand it to the ambassador
st = { ...st, answers: { ...st.answers, "q2-courier": "Kestrel" } };
st = applyEffects(st, [{ type: "tag-ship", selector: { choice: "q2-courier" }, tag: "courier" }, { type: "set-command", selector: { tagged: "courier" }, commandedBy: "Ambassador Suuvek" }], "q2", byId, undefined, S);
ok(st.fleet.find((f) => f.name === "Kestrel")!.commandedBy === "Ambassador Suuvek", "courier under Ambassador Suuvek");
// 3. Scenario move at maximum warp
st = advanceClock(S, st, 1080);
st = applyEffects(st, [{ type: "move-ship", selector: { tagged: "courier" }, to: "mw", speed: "maximum", task: "Suuvek to Miriam's World" }], "q3", byId, undefined, S);
const kr = st.fleet.find((f) => f.name === "Kestrel")!.route!;
ok(kr.to === "mw" && Math.abs(kr.arriveAt - 1080 - 18.1) < 1.5, `scenario move: Kestrel to Miriam's World at maximum, ${(kr.arriveAt - 1080).toFixed(1)} h`);
// GM orders move Thunder, Budapest (wave 2, now arrived) to MW at maximum
st = { ...st, fleet: moveShips(S, st, [{ ship: "Thunder", destination: "mw", speed: "maximum", task: "To Miriam's World" }, { ship: "Budapest", destination: "mw", speed: "maximum", task: "To Miriam's World" }, { ship: "Ajax", destination: "mw", speed: "maximum", task: "x" }], byId) };
// 4. Contacts
const c1 = contactsNow(S, { ...st, clock: 1100 }, byId)[0];
ok(c1?.status.startsWith("In transit → Miriam's World") && /arrives in 2.0 days/.test(c1.status), `contact in transit: ${c1?.status}`);
ok(contactsNow(S, { ...st, clock: 1000 }, byId).length === 0, "contact hidden before it's visible");
// 5. At zero hour: counts exclude the ambassador's ship
st = advanceClock(S, st, 1147);
const n = (cs: unknown[]) => conditionsMet(st, cs as never, byId);
ok(n([{ combatVesselsAt: "mw", atLeast: 3 }]) && !n([{ combatVesselsAt: "mw", atLeast: 4 }]), `combat vessels at Miriam's World: 3 (Kestrel not counted while Suuvek commands it)`);
ok(n([{ heavyModernAt: "mw", present: true }]), "heavy modern present (Akira)");
st = applyEffects(st, [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: null }], "q4", byId, undefined, S);
ok(n([{ combatVesselsAt: "mw", atLeast: 4 }]), "retaken courier now counts: 4");
ok(n([{ flag: "offer", notEquals: "accept" }]), "notEquals on an unset flag");

// 6. Variants: first match wins, and the choice is kept once made
const ev = { id: "zero", title: "Zero hour", text: "as written", prompts: [], outcomes: [], defaultOutcomeId: "",
  variants: [
    { id: "a", conditions: [{ flag: "annex", equals: "oppose" }, { flag: "offer", equals: "accept" }, { combatVesselsAt: "mw", atLeast: 5 }], text: "a" },
    { id: "b", conditions: [{ flag: "annex", equals: "oppose" }, { flag: "offer", equals: "accept" }], text: "b" },
    { id: "c", conditions: [{ flag: "annex", equals: "oppose" }, { flag: "offer", equals: "reject" }, { heavyModernAt: "mw", present: true }], text: "c" },
    { id: "d", conditions: [{ flag: "annex", equals: "allow" }, { flag: "offer", equals: "accept" }], text: "d" },
    { id: "e", conditions: [], text: "e" },
  ] } as unknown as GameEvent;
const v = (annex: string, offer: string, s = st) => pickVariant(ev, { ...s, flags: { ...s.flags, annex, offer } }, byId)?.id;
ok(v("oppose", "accept") === "b", "oppose + accept + 4 combat vessels → b");
const five = { ...st, fleet: [...st.fleet, ship("Extra", "excelsior", { location: "mw" })] };
ok(v("oppose", "accept", five) === "a", "oppose + accept + 5 → a");
ok(v("oppose", "reject") === "c", "oppose + reject + Akira present → c");
const light = { ...st, fleet: st.fleet.filter((f) => !["Thunder", "Budapest"].includes(f.name)).concat(ship("Small", "saber", { location: "mw" })) };
ok(v("oppose", "reject", light) === "e", "oppose + reject + only light ships → e");
ok(v("allow", "accept") === "d" && v("allow", "reject") === "e", "allow + accept → d; allow + reject → e");
const kept = { ...st, flags: { ...st.flags, annex: "oppose", offer: "accept", [variantFlag("q4:zero")]: "a" } };
ok(playedEvent(ev, "q4:zero", kept, byId).text === "a", "a variant chosen on entry is kept, even when the board changes");

// 7. Facts
const lines = factLines(S, st, [{ kind: "forces", at: "mw" }, { kind: "evacuation", at: "mw", need: 1000 }, { kind: "reach", at: "mw", withinHours: 40 }], byId);
console.log(lines.map((l) => "      " + l).join("\n"));
ok(/Combat vessels: 4/.test(lines[0]) && /Evacuation capacity at Miriam's World/.test(lines[1]), "facts: forces and evacuation");

// 8. Losses: capped, only ships present
let hit = applyLosses(st, "mw", 1, [{ ship: "Thunder", fate: "destroyed" }, { ship: "USS Budapest", fate: "destroyed" }, { ship: "Hope", fate: "destroyed" }], "Lost in action", "q4:zero", "q4", byId);
ok(hit.departed.map((d) => d.name).join() === "Thunder" && hit.fleet.find((f) => f.name === "Budapest")!.condition === "damaged", "losses capped at 1 destroyed; the rest damaged");
ok(hit.fleet.find((f) => f.name === "Hope")!.condition !== "damaged" && !hit.departed.some((d) => d.name === "Hope"), "a ship not at the battle is untouched");

// 9. Seizure: hostile control, scenario route, GM orders ignored
st = applyEffects(st, [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: "the Kindred", hostile: true }, { type: "move-ship", selector: { tagged: "courier" }, to: "neb", speed: 8, task: "Seized; heading into the Azul Nebula" }], "q5", byId, undefined, S);
const k = st.fleet.find((f) => f.name === "Kestrel")!;
ok(k.hostileControl && k.route?.to === "neb", "seized courier on a scripted route to the nebula");
ok(moveShips(S, st, [{ ship: "Kestrel", destination: "home", task: "x" }], byId).find((f) => f.name === "Kestrel")!.route?.to === "neb", "orders can't move a seized ship");
hit = applyEffects(st, [{ type: "remove-ships", selector: { tagged: "courier" }, count: 1, reason: "destroyed by its hijackers", fate: "destroyed" }], "q5", byId);
ok(hit.departed.some((d) => d.name === "Kestrel" && d.fate === "destroyed"), "the tagged ship can be destroyed wherever it is");


// Hold-back slots: 90% band, n + 2 cap, Experimental → Frontline → Second-line, odds 50/30/20
{
  const { capableSlots, holdBack: hb2 } = await import("../src/engine/mechanics");
  const mk = (ids: string[]) => ids.map((c, i) => ship(`S${i}-${c}`, c));
  const slotNames = (ids: string[], n = 1) => capableSlots(mk(ids), n, byId).map((f) => f.classId).join(",");
  // Experimental, then warships (regardless of power), then the rest by size, status, rating
  ok(slotNames(["galaxy", "defiant", "miranda", "achilles"]) === "achilles,galaxy,defiant", "Achilles (Experimental), then Galaxy; the Defiant is a frigate, so it comes after larger ships");
  ok(slotNames(["defiant", "saber", "steamrunner", "excelsior"]) === "excelsior,steamrunner,defiant", "frigates last, by rating (Defiant 46 before Saber 36), below any larger ship");
  ok(slotNames(["excelsior", "nebula", "steamrunner", "galaxy", "ambassador"]) === "galaxy,nebula,ambassador", "no warships: capital and cruiser together, Frontline (Galaxy, Nebula) before Second-line (Ambassador, Excelsior); light cruiser after");
  ok(slotNames(["galaxy", "nebula", "akira", "sovereign"], 2) === "sovereign,akira,galaxy,nebula", "n = 2 gives four slots");
  const fl = mk(["ambassador", "prometheus", "intrepid", "akira", "nebula"]);   // slots: Prometheus, Akira, Nebula
  const t: Record<string, number> = {};
  const plan1 = { from: "", prompt: "", waves: [], holdBack: [{ pick: "most-capable" as const, reason: "refit", arriveAt: 1 }] };
  for (let i = 0; i < 10000; i++) { const f = hb2(plan1, { ...st, fleet: fl }, byId).find((x) => x.unavailable)!; t[f.classId] = (t[f.classId] ?? 0) + 1; }
  console.log("      odds /10000:", JSON.stringify(t));
  ok(Math.abs(t.prometheus - 5000) < 300 && Math.abs(t.akira - 3000) < 300 && Math.abs(t.nebula - 2000) < 300, "odds 50 / 30 / 20 by slot");
}


// ── Warship cap: requests in ordinary categories, refused past the cap ──
{
  const { allocateFleet } = await import("../src/engine/state");
  const { sectorOmicron } = await import("../src/scenarios/sectorOmicron");
  const { SHIPS: SHIP_CLASSES } = await import("../src/data/ships");
  const rules = sectorOmicron.resources!.fleet!;
  const cat = SHIP_CLASSES.filter((c: any) => c.faction === "Federation" && (c.serviceEntry ?? 0) <= 2380);
  const req = { disposition: "x", lines: [
    { category: "cruiser", preferredClassId: "akira", count: 1, purpose: "a" },
    { category: "frigate", preferredClassId: "defiant", count: 1, purpose: "b" },
    { category: "light-cruiser", preferredClassId: "achilles", count: 1, purpose: "c" },
    { category: "cruiser", preferredClassId: "nebula", count: 1, purpose: "d" },
  ] };
  const always = () => 0; // every grant roll succeeds
  const out = allocateFleet(rules, req as any, cat, "q1", 0, always);
  const ids = out.map((f) => f.classId);
  ok(ids[0] === "akira" && ids[1] === "defiant", "akira and defiant granted");
  ok(cat.find((c: any) => c.id === ids[2])!.combatRole !== "warship" && !!out[2].substituteReason, "third warship refused, non-warship sent");
  ok(ids[3] === "nebula", "nebula offered as a cruiser");
  ok(!rules.categories.some((c) => c.id === "explorer" || c.id === "combat"), "no explorer/combat categories");
}


// ── Rosters: status and rarity per scenario ──
{
  const { catalogueFor } = await import("../src/data/ships");
  const { sectorAlpha } = await import("../src/scenarios/sectorAlpha");
  const { sectorOmicron } = await import("../src/scenarios/sectorOmicron");
  const a = Object.fromEntries(catalogueFor(sectorAlpha).map((c) => [c.id, c]));
  const o = Object.fromEntries(catalogueFor(sectorOmicron).map((c) => [c.id, c]));
  ok(a.nebula.status === "Frontline" && a.nebula.availability === "Uncommon", "Alpha: Nebula frontline, uncommon");
  ok(o.nebula.status === "Frontline" && o.nebula.availability === "Common", "Omicron: Nebula frontline, common");
  
  ok(!a.prometheus && o.prometheus.status === "Experimental", "Prometheus absent in 2372, offered in 2380");
  ok(a.nova.availability === "Rare" && o.nova.availability === "Common", "Nova rarity by scenario");
  ok(a.cheyenne.category === "cruiser" && !catalogueFor(sectorAlpha).some((c) => c.category === "scout"), "no scout category left");
  ok(a.galaxy.ratings.firepower === o.galaxy.ratings.firepower, "ratings shared");
  ok(!a.luna && !a.bradbury && o.luna?.availability === "Rare" && o.bradbury?.category === "cruiser", "Luna and Bradbury in 2380 only");
  ok(!o.hokulea && !o.constellation && !o.merced && !!a.hokulea, "retired classes not offered in 2380");
}


// ── Hold-back tag: saved ships get it on load ──
{
  const { migrate, newGame, fillShipNames } = await import("../src/engine/state");
  const { sectorOmicron } = await import("../src/scenarios/sectorOmicron");
  const { shipsByIdFor } = await import("../src/data/ships");
  const byId = shipsByIdFor(sectorOmicron.shipRoster);
  const rule = sectorOmicron.resources!.fleet!.arrival!.holdBack![0];
  const g = { ...newGame(sectorOmicron), fleet: [{ uid: "a", classId: "nebula", name: "USS Test", assignment: "", mission: "", justification: "", addedIn: "q1-fleet", unavailable: { reason: rule.reason, since: 0, until: rule.arriveAt, returnTo: "south" } }] };
  const m = migrate(sectorOmicron, g as any, byId);
  ok(!!m.fleet[0].tags?.includes("late-arrival"), "old save's held ship gets the late-arrival tag");
  ok(fillShipNames("{ship:late-arrival} arrives", m, byId) === "the USS Test (Nebula class) arrives", "scene names the tagged ship");
}


// ── Task deadlines, transit speed, out-of-contact check-ins ──
{
  const { moveShips, advanceClock, makeUnavailable, nextCheckIn, whereText, taskDueText, newGame } = await import("../src/engine/state");
  const { sectorOmicron } = await import("../src/scenarios/sectorOmicron");
  const { shipsByIdFor } = await import("../src/data/ships");
  const byId = shipsByIdFor(sectorOmicron.shipRoster);
  const base = { ...newGame(sectorOmicron), clock: 100, starbase: { locationId: "dnoth" } as any, fleet: [{ uid: "a", classId: "nebula", name: "USS A", assignment: "", mission: "", justification: "", addedIn: "q1-fleet", location: "dnoth" }, { uid: "b", classId: "saber", name: "USS B", assignment: "", mission: "", justification: "", addedIn: "q1-fleet", location: "azul" }] } as any;
  const moved = { ...base, fleet: moveShips(sectorOmicron, base, [{ ship: "USS A", destination: "azul", speed: "cruise", task: "Survey the nebula's edge", taskHours: 96 }], byId) };
  const a = moved.fleet[0];
  ok(/at warp 6/.test(whereText(sectorOmicron, moved, a)) && /arrives in/.test(whereText(sectorOmicron, moved, a)), "transit shows speed and ETA");
  ok(a.taskUntil === a.route.arriveAt + 96, "finite task ends 96h after arrival");
  const later = advanceClock(sectorOmicron, moved, a.taskUntil + 1);
  ok(/^Completed: Survey/.test(later.fleet[0].task ?? "") && later.fleet[0].taskUntil === undefined, "task marked complete when its time is up");
  const away = { ...base, fleet: makeUnavailable(base, new Set(["b"]), "scouting inside the nebula", 400, undefined, { outOfContact: true }) };
  ok(nextCheckIn(away.fleet[1], 100) === 268 && nextCheckIn(away.fleet[1], 300) === 436, "weekly check-ins by default");
  ok(/Out of contact at The Azul Nebula · next check-in in 7(\.0)? days · back in contact in 1[67]/.test(whereText(sectorOmicron, away, away.fleet[1])), "board shows check-in and return");
  ok(taskDueText(moved, a).startsWith("done in"), "board shows task time left");
}


// ── Timed holds with a follow-on order; ships sent inside a nebula go out of contact ──
{
  const { moveShips, advanceClock, nebulaContact, taskDueText, whereText, newGame } = await import("../src/engine/state");
  const { sectorOmicron } = await import("../src/scenarios/sectorOmicron");
  const { shipsByIdFor } = await import("../src/data/ships");
  const byId = shipsByIdFor(sectorOmicron.shipRoster);
  const base = { ...newGame(sectorOmicron), clock: 100, starbase: { locationId: "dnoth" } as any, fleet: [{ uid: "c", classId: "nebula", name: "USS C", assignment: "", mission: "", justification: "", addedIn: "q1-fleet", location: "azul" }] } as any;
  const held = { ...base, fleet: moveShips(sectorOmicron, base, [{ ship: "USS C", task: "Holding the nebula edge", taskHours: 18, then: { task: "Shadowing the Torvethi squadron", destination: "miriam", speed: "maximum" } }], byId) };
  ok(held.fleet[0].taskUntil === 118 && /18 hours left, then: Shadowing/.test(taskDueText(held, held.fleet[0])), "hold shows countdown and what follows");
  const after = advanceClock(sectorOmicron, held, 120);
  ok(after.fleet[0].location === "transit" && after.fleet[0].route?.departAt === 118 && after.fleet[0].task === "Shadowing the Torvethi squadron", "follow-on order starts on time");
  const into = { ...base, fleet: moveShips(sectorOmicron, { ...base, fleet: [{ ...base.fleet[0], location: "dnoth" }] }, [{ ship: "USS C", destination: "azul", task: "Survey inside the nebula" }], byId) };
  const marked = nebulaContact(sectorOmicron, into, [{ ship: "USS C", destination: "azul", task: "Survey inside the nebula" }], new Set());
  ok(!!marked[0].unavailable?.outOfContact && marked[0].unavailable.since === marked[0].route!.arriveAt, "sent inside the nebula: out of contact from arrival");
  ok(/then out of contact/.test(whereText(sectorOmicron, { ...into, fleet: marked }, marked[0])), "board shows the journey first");
  const edge = nebulaContact(sectorOmicron, into, [{ ship: "USS C", destination: "azul", task: "Survey the nebula's edge from outside" }], new Set());
  ok(!edge[0].unavailable, "edge work stays in contact");
}

// Question Four: evacuation conditions, note facts, shadowing, placement guard, courier stands clear, zero-hour branches.
{
  const { moveShips, advanceClock, placeShips, conditionsMet, newGame, applyEffects } = await import("../src/engine/state");
  const { factLines, applyLosses, pickVariant } = await import("../src/engine/mechanics");
  const { sectorOmicron: O } = await import("../src/scenarios/sectorOmicron");
  const { shipsByIdFor } = await import("../src/data/ships");
  const byId = shipsByIdFor(O.shipRoster);
  const mk = (name: string, classId: string, extra: any = {}) => ({ uid: name, classId, name, assignment: "", mission: "", justification: "", addedIn: "q1-fleet", location: "miriam", ...extra });
  const q4 = O.stages.find((x) => x.id === "q4")!;
  const ev = (id: string) => q4.events!.find((e) => e.id === id)!;
  const base = { ...newGame(O), clock: 1143, starbase: { locationId: "dnoth" } as any,
    fleet: [mk("Fearless", "excelsior"), mk("Bergen", "sydney"), mk("Garibaldi", "defiant"), mk("Ride", "saber"), mk("Benedick", "saber"), mk("Freya", "intrepid", { commandedBy: "Ambassador Suuvek", tags: ["courier"] })] } as any;
  const cap = base.fleet.filter((f: any) => !f.commandedBy).reduce((t: number, f: any) => t + (byId[f.classId].evacuation ?? 0), 0);
  ok(conditionsMet(base, [{ evacuationAt: "miriam", atLeast: 850 }], byId), `evacuation condition counts ships present (${cap})`);
  ok(pickVariant(ev("q4-rescue"), base, byId)?.id === "full", "rescue: full capacity variant");
  const onlyFreya = { ...base, fleet: base.fleet.filter((f: any) => f.name === "Freya") };
  ok(pickVariant(ev("q4-rescue"), onlyFreya, byId) === undefined, "rescue: Suuvek's courier alone doesn't count, so impossible");
  ok(!factLines(O, onlyFreya, [{ kind: "evacuation", at: "miriam", need: 850 }], byId)[0].includes("Freya 1") && factLines(O, onlyFreya, [{ kind: "evacuation", at: "miriam", need: 850 }], byId)[0].includes("Not counted"), "evacuation fact notes but doesn't count the courier");
  const notes = (flags: any) => factLines(O, { ...base, flags }, ev("q4-zero").facts, byId).join(" | ");
  ok(/7 Royal Warrant/.test(notes({ offer: "reject", nebula: "tracked" })) && !/turned for home/.test(notes({ offer: "reject", nebula: "tracked" })), "zero hour: tracked nebula squadron joins if rejected");
  ok(/turned for home/.test(notes({ offer: "accept", nebula: "tracked" })), "zero hour: accepted, Torveth gone");
  ok(/unannounced/.test(notes({ offer: "reject", nebula: "unknown" })), "zero hour: untracked squadron is a surprise");
  ok(/4 Royal Warrant-class carriers, 48/.test(notes({ offer: "reject", nebula: "withdrawn" })), "zero hour: withdrawn squadron stays away");
  // Branches
  const z = (flags: any, s: any = base) => pickVariant(ev("q4-zero"), { ...s, flags: { ...s.flags, ...flags } }, byId)?.id ?? "e-opposed";
  ok(z({ ultimatum: "oppose", offer: "accept" }) === "b-battle", "4 combat vessels (courier not counted): branch b");
  const retaken = applyEffects(base, [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: null }], "q4", byId);
  ok(z({ ultimatum: "oppose", offer: "accept" }, retaken) === "a-withdraw", "courier retaken makes 5: branch a");
  ok(z({ ultimatum: "oppose", offer: "reject" }) === "c-rout", "Defiant present, rejected: branch c");
  const light = { ...base, fleet: base.fleet.filter((f: any) => f.name !== "Garibaldi") };
  ok(z({ ultimatum: "oppose", offer: "reject" }, light) === "e-opposed", "no heavy modern ship, rejected: branch e");
  ok(z({ ultimatum: "allow", offer: "accept" }) === "d-annexed" && z({ ultimatum: "allow", offer: "reject" }) === "e-allowed", "allow: d or e");
  const after = applyEffects(retaken, ev("q4-zero").afterEffects, "q4", byId);
  ok(after.fleet.find((f: any) => f.name === "Freya").commandedBy === "Ambassador Suuvek", "Suuvek has the courier back after zero hour");
  // Losses never touch a ship someone else commands
  const hit = applyLosses(base, "miriam", 2, [{ ship: "Freya", fate: "destroyed" }, { ship: "Ride", fate: "destroyed" }], "Lost", "k", "q4", byId);
  ok(hit.fleet.some((f: any) => f.name === "Freya") && !hit.fleet.some((f: any) => f.name === "Ride"), "courier under Suuvek stands clear of losses");
  // Shadowing: arrive with the contact
  const at = { ...base, clock: 1104, fleet: [mk("Atlas", "steamrunner", { location: "hrattoria" })] };
  const sh = moveShips(O, at, [{ ship: "Atlas", destination: "miriam", task: "Shadowing", arriveBy: 1147 }], byId);
  ok(Math.abs(sh[0].route!.arriveAt - 1147) < 0.01, "shadowing ship arrives with the force it follows");
  const fast = moveShips(O, { ...at, fleet: [mk("Atlas", "steamrunner", { location: "dnoth" })] }, [{ ship: "Atlas", destination: "miriam", task: "Shadowing", arriveBy: 1105 }], byId);
  ok(fast[0].route!.arriveAt > 1105, "but no sooner than her top speed allows");
  // Placement can't teleport a ship still on a timed journey
  const tr = { ...at, fleet: [mk("Atlas", "steamrunner", { location: "transit", route: { to: "miriam", departAt: 1100, arriveAt: 1147 } })] };
  const pl = placeShips(O, tr, [{ ship: "Atlas", at: "miriam", task: "Arrived" }]);
  ok(pl[0].location === "transit" && pl[0].task === "Arrived", "status report placement leaves an in-transit ship on its journey");
  ok(advanceClock(O, tr, 1147).fleet[0].location === "miriam", "and she arrives at zero hour");
}

// Question Five: handover selector, ships inside the nebula count as there, the seizure.
{
  const { applyEffects, newGame, shipsAt, advanceClock } = await import("../src/engine/state");
  const { sectorOmicron: O } = await import("../src/scenarios/sectorOmicron");
  const { shipsByIdFor } = await import("../src/data/ships");
  const byId = shipsByIdFor(O.shipRoster);
  const mk = (name: string, classId: string, extra: any = {}) => ({ uid: name, classId, name, assignment: "", mission: "", justification: "", addedIn: "q1-fleet", location: "miriam", ...extra });
  const base = { ...newGame(O), clock: 1584, starbase: { locationId: "dnoth" } as any,
    fleet: [mk("Fearless", "excelsior"), mk("Courageous", "nebula"), mk("Garibaldi", "defiant"), mk("Bergen", "sydney"), mk("Freya", "intrepid", { commandedBy: "Ambassador Suuvek", tags: ["courier"] }),
      mk("Rhode Island", "nova", { location: "azul", unavailable: { reason: "Searching the nebula", since: 1590, outOfContact: true, checkInEvery: 168 } })] } as any;
  const q5 = O.stages.find((x) => x.id === "q5")!;
  const ev = (id: string) => q5.events!.find((e) => e.id === id)!;
  const h = applyEffects(base, ev("q5-handover").onEnter, "q5", byId, undefined, O);
  const fear = h.fleet.find((f: any) => f.name === "Fearless");
  ok(fear.tags?.includes("wider-patrol") && !!fear.unavailable && h.fleet.filter((f: any) => f.tags?.includes("wider-patrol")).length === 1, "handover reassigns the largest combat-capable non-warship (Excelsior, 467 m), only one");
  ok(shipsAt(base, "azul").some((f: any) => f.name === "Rhode Island"), "a ship searching inside the nebula counts as there");
  const sz = applyEffects(base, ev("q5-seizure").onEnter, "q5", byId, undefined, O);
  const fr = sz.fleet.find((f: any) => f.name === "Freya");
  ok(fr.hostileControl && fr.commandedBy === "the Kindred" && fr.route?.to === "azul", "seizure: courier held by the Kindred, running for the nebula");
  ok(advanceClock(O, sz, 1600).fleet.find((f: any) => f.name === "Freya").location === "azul", "and she reaches it");
  const lost = applyEffects(sz, ev("q5-deadline").outcomes.find((o: any) => o.id === "lost")!.effects, "q5", byId, undefined, O);
  ok(!lost.fleet.some((f: any) => f.name === "Freya") && lost.flags["suuvek-dead"] === true, "lost: courier destroyed, Suuvek dead");
  const rec = applyEffects(sz, ev("q5-deadline").outcomes.find((o: any) => o.id === "recovered")!.effects, "q5", byId, undefined, O);
  const fr2 = rec.fleet.find((f: any) => f.name === "Freya");
  ok(fr2.commandedBy === "Ambassador Suuvek" && !fr2.hostileControl, "recovered: back with Suuvek");
}

console.log(fails ? `\n${fails} FAILED` : "\nAll passed");
process.exit(fails ? 1 : 0);
