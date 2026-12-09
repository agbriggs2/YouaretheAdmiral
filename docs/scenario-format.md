# Scenario Format — v1.0

## Principles
- **Scenarios are authored, not improvised.** During play the AI GM reads the player's orders, picks one of the authored **outcomes** for each event, applies that outcome's **effects**, and writes in-character replies.
- **The GM may add flavor, never plot.** Names of minor characters, dialogue, the tone of a report: fine. A new threat, a betrayal, a lost ship that isn't in the scenario: not allowed.
- **Complexity is a property of the scenario.** The same format covers low-complexity scripts (Sector Alpha) and branching ones (Sector Beta). A future scenario engine will generate new scenarios in this format before play.
- **Branches rejoin at checkpoints**, so storylines don't multiply out of control.

## Structure
- **Scenario**: id, title, complexity, era and in-universe year (the year limits which ship classes exist), the player's role, the setting, factions, locations, player resources and GM guidance.
- **Stage**: one of the original "Questions". Has a briefing, prompts and events.
- **Prompt**: something the player answers. Kinds: free text, fleet request, reinforcement request, fleet builder (adding specific ships), starbase placement, multiple choice, ship choice.
- **Event**: a crisis or development. Optional **conditions** decide whether it happens. Has prompts for the player's orders, a list of outcomes, a default outcome and private GM notes.
- **Outcome**: a label, criteria telling the GM which responses fall here, effects, and direction on how characters react.
- **Effect**: set a flag, adjust a faction's standing (−3 to +3), remove ships (by a defined selector), reveal a secret, or add a log line.
- **Secret**: hidden truth the GM knows but must not reveal until a reveal effect fires (e.g. Sector Alpha's "probe" is really a distress buoy).
- **Checkpoint**: a fixed state that every branch is normalised to before a given stage.

## How complexity shows up
| | Low (Sector Alpha) | Higher (Sector Beta) |
|---|---|---|
| Event conditions | None: every event always happens | Events depend on flags, standings and fleet |
| Outcomes | Mostly change standings and how characters react | Change which events follow |
| Hidden information | One or two secrets on a fixed reveal schedule | Secrets revealed by player actions |
| Time and space | Abstract | Day-by-day operations on a map grid |
| Checkpoints | Not needed | Required to rejoin branches |

## Fleet requests
The player doesn't pick exact ships. They describe what the fleet must do and request ships by **category** (capital, cruiser, frigate, scout, science, transport), with a count, an optional preferred class and a purpose for each line. Request rules (ship limit, capital limit, non-combat minimum, a purpose for every line) are checked before the request can be sent.

### Order of play
1. **Grade.** The AI GM grades the whole plan (priorities, starbase, fleet request) by picking one of the stage's authored review outcomes.
2. **Allocate.** The engine, not the AI, fills every slot, using the grade.
3. **Posture.** If the assigned fleet breaks the sector's posture rule, its effects apply.
4. **Reply.** The AI GM writes Starfleet Command's reply: the assessment, the ships exactly as assigned, and a reason for each substitution.
5. **Duties.** The player names the ships and gives each a duty and primary mission.

### How a slot is filled
- A **preferred class** is granted with a chance built from three things:
  - **Availability:** Ubiquitous 95%, Common 80%, Uncommon 50%, Rare 30%, Ultra-rare 5%, Unique 10% (a scenario can override). Ultra-rare and Experimental classes have their own rules: see the ship schema.
  - **The grade:** the scenario maps each review outcome to a shift in availability tiers. In Sector Alpha, a commended plan treats classes one tier more available (Uncommon odds become Common odds); a plan approved with concerns, one tier less.
  - **Sector factors:** multipliers by the class's **status** (Experimental, Frontline, Second-line, Obsolescent, Reserve) and **combat role** (warship, combat-capable, non-combat).
  The result is capped between 5% and 95%.
  - **Repeats:** each ship of the same class already assigned multiplies the chance again: Ubiquitous ×1, Common ×0.85, Uncommon ×0.5, Rare ×0.15, Unique ×0.02 per copy (a scenario can override, e.g. a high-stakes scenario where two Galaxies are plausible).
- Otherwise Starfleet sends another class from the same category, chosen at random, weighted by availability (Ubiquitous 5, Common 4, Uncommon 2, Rare 1, Unique 0.25) times the same sector and repeat factors, so substitutes tend to vary.
- Every requested slot is filled.

### Posture rule
A scenario can set a limit on warships (ships with combat role "warship"). If the assigned fleet exceeds it, the rule's effects apply (e.g. standing changes) and the GM is told how characters react. The player is given a plain-language hint up front, not the number.

### Sector Alpha settings
| Setting | Value |
|---|---|
| Status factors | Frontline ×0.6, Second-line ×1, Obsolescent ×1.25, Reserve ×1 |
| Combat-role factors | Warship ×0.8, Combat-capable ×1, Non-combat ×1.1 |
| Grade shift | Commended +1 tier, Approved 0, Approved with concerns −1 tier |
| Posture | Two or more warships: Tekanan −1, Kestu −1 |

Repeat example (approved plan): Istanbul 33% → 16.5% → 8%; Galaxy 14% → 2% → 0.3%; Miranda 95% → 81% → 69%; Oberth stays at 95%.

These odds were worked out before the v0.7 ship schema recast the combat roles, so they may have shifted since.

The grading criteria also count balance: a warship-heavy request is graded down in Sector Alpha.

## Scenes and continuity (v0.4)
- A free-text prompt can be marked `short`: the player sees a smaller box with a "A few sentences" hint, and the GM replies in under 140 words as a live exchange, without jumping ahead.
- For each answer the GM also sees the earlier scenes of the same stage (the admiral's answers and the replies), so a run of scenes reads as one continuous story.
- Secrets are only shown to the GM from the stage that introduces them, and only as their cover story until revealed. A secret can name the scene that introduces it (`introducedIn`); until that scene opens, the GM isn't told at all, so it can't anticipate the event. Scenario-wide GM notes about later events carry `fromStage` for the same reason. A secret with no cover story is never sent; its scene's text and GM notes carry what the GM needs.

## Reinforcements, losses and departures (v0.5)
- A `reinforcement` prompt lists slots (for example "One combat ship" from cruiser, light cruiser or frigate, and "Two transports"). The player picks a type, an optional preferred class and a purpose for each. The engine allocates with the sector's usual factors; ships already in the sector count toward the repeat penalty, and new ships never reuse a name. The GM announces exactly what was sent, then the player gives each new ship a duty before moving on.
- A scene's text may contain `{lost}`; it is replaced with the names of ships removed by that scene's `onEnter`.
- A `ship-choice` prompt asks the player to pick one ship from the current fleet.
- An event can `recall` earlier answers by prompt id. The GM sees them for continuity only (e.g. Sector Alpha's petition scene recalls what the admiral told the Council in Question Three).
- An event can carry `conditionalNotes`: GM notes that apply only when their conditions hold. The scene and its outcomes stay the same; only the GM's reading changes (e.g. whether the Caldrean and Imrathi merchant ships count as Federation clients depends on what the admiral told their envoys).
- After the last scene of the last stage, a closing screen shows final standings.

## Ship board, cast and review (v0.6)
- **Ships** carry a captain (assigned with the ship), a location (a scenario location id, or `transit`) and a current task. New ships start at the starbase, awaiting orders. A ship in transit also records its destination and when it set off.
- **Orders are carried out over time** on timed routes; see Time and travel below. The engine, not the GM, decides when a ship arrives.
- **The GM's reply** names its `speaker`, and may include `shipUpdates` (ship, destination, speed, task) for ships its orders send somewhere or give a new task, and `newCharacters` (name, role) for named people it introduces. The engine keeps only updates naming real ships and real locations, and only new names.
- **Cast:** `cast` lists authored people, places and nations, each with the scene (or stage) that introduces it. The GM is sent everyone introduced so far, plus GM-introduced people and the captains, and told to reuse names and roles.
- **Debrief:** `debrief` names who writes the end-of-sector review and what to weigh.
- **Retired factions:** a faction with `retiredBy` drops out of the standings and the GM's picture once that secret is revealed.

## Time and travel (v0.7)
- **The sector has a clock**, in hours since the posting began. Every stage has `atDay` (days since the posting began) and every scene `atHours` (hours after its stage opens). Opening a scene moves the clock to its time; the clock never runs backwards. The player isn't necessarily told the time; the scene text can carry it ("A week passes…") or not.
- **A sector is a cube 20 light-years on a side**, as in canon. Locations have coordinates in light-years (`coords`: x, y and optional z, each 0–20; z defaults to 10, the mid-plane), and the game warns if any location falls outside the cube. Distances, and so travel times, are worked out from them.
- **Speed is a warp factor**, converted to multiples of light speed with the TNG scale (warp 6 ≈ 392c, warp 9 ≈ 1,516c). Each class has a cruising speed (`cruiseWarp`, default warp 6, lower for slow classes) and a maximum (`maxWarp`).
- **Ships travel on timed routes.** When the GM sends a ship somewhere, it names the destination and the speed (cruise, maximum or a warp factor); the engine works out the departure and arrival times. A ship diverted mid-journey sets off from wherever it has got to. When the clock passes a ship's arrival time, it arrives ("On station at Lysara").
- **The GM is told** the sector time, how long since the previous scene, where every ship is or is heading and when it arrives, and the travel time from each ship's position to every location at cruise and maximum. It uses those times when characters talk about arrivals, and describes only what has happened by now.
- **Reinforcements** can arrive from outside the sector after a delay (`arrivesInHours` on a reinforcement prompt; Sector Alpha uses 48 hours).
- **Authoring:** place every stage and scene on the timeline, and set scene times with travel in mind: whether a ship ordered in one scene can be somewhere by the next is decided by these times. Branching scenarios can then test exactly which ships are where at a given moment.

### Sector Alpha timeline
| Stage | Opens | Scenes |
|---|---|---|
| Question One | day 0 | |
| Question Two | day 30 | piracy +14 days, Kestu mobilization +21 days, probe +23 days |
| Question Three | day 120 | alert 0347, morning after 0900, Kestu note same day, a week later +7 days, then envoys, merchants, hotline, intel, report and Tekanan's navy over the following week |
| Question Four | day 165 | war, reinforcements (arrive 48 hours later), mutual destruction +3 days, accusation, refugees, strike +10 days, new Kestu government +12 days, buoy +18 days, exploration, petition +40 days, handover +60 days |

Map scale: the map spans the full 20 light-years across, with every location on the mid-plane. Tekanan III to Lysara is 6.9 light-years (6.5 days at warp 6, 1.7 days at warp 9); Tekanan III to Kestu IX 5.8; Lysara to Kestu IX 5.5; Tekanan III to the Class-L world 8.0; Lysara to the Class-L world 10.6.

The timeline was checked against these distances: a ship sent from Tekanan III to Lysara at cruise during the Question Three alert arrives just before the "week later" scene; the Kestu fleet, leaving home two days before the Queen's death, reaches Lysaran orbit about three days after it; and in Question Four, ships at Tekanan III can reach Lysara before the battle only at high warp.

## Branching, command and battles (v0.8)
Added for Sector Omicron. The test scenario "Engine test" (shown in the menu only while testing tools are on) uses each of these.

- **Unavailable ships.** A ship can be out of action: still the admiral's and still on the board (greyed, with a reason and any return time), but it can't act, take orders, be picked in a ship-choice, or count toward any force or condition. `set-unavailable` takes ships out of action, for a number of hours (then back automatically, at `returnTo` if given) or until something brings them back; `set-available` brings them back. The GM can do the same in its reply (`statusUpdates`), sparingly: for example, a ship deep in a nebula and out of contact. A `remove-ships` with the default fate "reassigned" now makes ships unavailable instead of removing them; only "destroyed" removes a ship. Older saves are converted.
- **Staggered arrival** (`fleet.arrival`). Starfleet can hold ships back, picked once at random when the fleet is assigned: one of the fleet's most capable ships, or any non-combat ship. The refit pick has n + 2 candidate slots (n = how many such ships are held back), filled in this order: Experimental ships, then warships, each strongest first regardless of size; then the other larger ships by size (capital ships and cruisers together, then light cruisers, then scouts), then status, then total rating; then frigates, whatever their status or role, by total rating; then science ships and transports. The odds by slot are 50 / 30 / 20 (scaled up when there are fewer slots). Starfleet's reply says which. Each held ship is unavailable until its arrival time, then comes into action at its own place. The player then picks the first wave from the rest, as part of Question One, and the others follow in later waves. Every ship arrives from outside the sector on a timed route, can't be redirected until it arrives, and can't be picked in a ship-choice prompt until then.
- **Ships under someone else's command.**
  - `set-command` hands ships to another commander (an ambassador) or back to the admiral (`null`). The GM moves such a ship as its commander would, giving notice in character; the admiral can only ask.
  - With `hostile: true` the ship is seized: no one's orders move it, only the scenario's.
  - A ship under someone else's command never counts toward the admiral's forces.
- **New effects:**
  - `tag-ship` marks ships so later effects can find them; ship-choice answers can be selected with `{ choice: promptId }`, and tagged ships with `{ tagged: tag }`.
  - `move-ship` sends ships on a timed journey (destination, speed, task), the same as a GM order.
- **New conditions:**
  - `{ flag, notEquals }`.
  - `{ combatVesselsAt, atLeast?, atMost? }`: warships and combat-capable ships under the admiral's command that have arrived at a place (not in transit).
  - `{ heavyModernAt, present }`: whether a heavy modern ship is at a place (see the ship schema for the definition).
- **Choices drive branches.** A choice prompt with a `flag` stores the chosen option's id in that flag when sent, for later conditions.
- **Branching scenes** (`variants`).
  - When the scene opens, after the clock has moved to its time, the first variant whose conditions hold is chosen and kept. Later changes, such as ships moving after the reply, don't switch it.
  - A variant can replace the scene's title, sender, text, prompts, outcomes, facts and GM notes, and add entry effects.
  - Order variants from most to least specific: the first match wins, so the last can be a catch-all with no conditions.
  - Branches that run across several scenes use ordinary event `conditions` on flags set by outcomes.
- **After-effects** (`afterEffects`) apply after the reply, whichever outcome is chosen. For example: hand the chosen ship to the ambassador.
- **Facts** (`facts`) are worked out from the board when a scene opens. They are shown to the admiral in a Status panel and to the GM as exact:
  - `forces`: the admiral's ships at a place, how many are combat vessels, any heavy modern ships, and ships there under someone else's command;
  - `evacuation`: evacuation capacity at a place, against the number to be lifted;
  - `reach`: each ship's time to a place at cruise and at maximum, and whether it can arrive in time.
- **Battles.** An outcome with `losses: { at, maxDestroyed }` is a battle. The GM judges the fight against the authored outcomes and names the Starfleet ships destroyed or damaged. The engine applies losses only to ships actually at that place, and caps them: any destroyed beyond the cap become damaged. Losses are applied before the GM's ship moves.
- **Tracked contacts** (`contacts`). Foreign forces with timed legs between locations. While visible (from a time onward, and while their conditions hold), they show on the board and the map with their arrival times, and the GM gets them as exact.
- **Map art** (`setting.map`). The schematic map is drawn from each location's coordinates (34 px per light-year), plus the scenario's own scenery: shaded regions and border edges, nebulae, trade lanes, labels and extra stars.

## Between questions (v0.9)
- **Catch-up pass.** When the clock jumps three days or more into the third question or later, the GM makes one call before the first scene opens. It sees the gap, every ship's position and task, and the admiral's orders and replies from the last question.
- **What it may do:** settle what those standing orders led to in the gap. That means reliefs and hand-overs once ships meet, "once X, then Y" orders, returns after a task, and requests to a ship commanded by someone else (decided as that commander would). A ship out of contact gets orders only when a ship or message could reach it.
- **What it may not do:** add plot (no events, discoveries, contacts, moves by other powers, losses or standing changes).
- **Result:** ships are placed where they ended up (no journey, the time has passed), out-of-contact ships can stay unavailable, and a short note from the chief of staff appears under the briefing as "Status Report". It is kept with the record and exported with the campaign.
- **Timing:** the game records when the last question ended (`intervalFrom`); timed journeys and held ships due back are settled by the engine before the GM call.
- **Task times.** The GM can give a finite task a duration (`taskHours` in a ship update: hours once the ship is there). The board shows "done in …"; when the time is up the task becomes "Completed: …; awaiting orders". Ongoing duties (patrol, station-keeping) carry none.
- **Timed holds and follow-ons.** `taskHours` also covers a hold with a time limit, and a ship update can carry `then` (task, optional destination and speed, optional `taskHours`): when the time is up the engine carries it out, so "hold 18 hours, then shadow the squadron" happens on time. The board shows "18 hours left, then: …".
- **Transit.** A ship in transit shows its warp speed and arrival time.
- **Out of contact.** The GM must mark a ship it sends inside a nebula as out of contact; if it doesn't, the engine does so for clear wording ("into/inside/within the nebula", not "edge" or "outside"), from the ship's arrival. A ship away by choice (scouting inside a nebula) is marked out of contact (`outOfContact`, with `checkInHours`, default 168: weekly unless the admiral ordered otherwise). The board shows its next check-in and when it's back in contact. Orders reach it only at a check-in; checking in more often can lengthen its task.
- **Other v0.9 additions:** hold-back rules can tag the held ship (`tag`), and scene text can name a tagged ship with `{ship:tag}`; a fact's `at` can be `"starbase"`; a ship choice can be limited to combat vessels (`combatOnly`) and exclude the flagship (`notFlagship`); a scenario built question by question is marked `incomplete`, so its last built stage does not end with the posting review; status and rarity come from the scenario's ship roster (`shipRoster`).

## Zero hour and the ending (v1.0)
Added for Sector Omicron's Questions Four and Five.

- **New conditions:**
  - `{ evacuationAt, atLeast?, atMost? }`: the evacuation capacity of ships under the admiral's command at a place.
  - `{ shipTagged }`: a ship in the fleet carries this ship tag, in any state, unless destroyed. Use it, for example, to run scenes only while the ambassador's courier exists. This differs from `fleetHasTag`, which tests class tags.
- **Conditional fact lines.** A fact of kind `note` is a line of authored text, shown only while its conditions hold, e.g. which foreign ships are present at zero hour.
- **Ships under someone else's command:**
  - `evacuation` facts note such a ship but don't count it.
  - Battle losses never touch it; it stands clear.
- **Out of contact counts as there.** A ship out of contact by choice (searching inside a nebula) now counts toward `forces` and conditions at the place it is.
- **Shadowing.**
  - A GM ship update can carry `shadow` (a tracked contact's id), in the update itself or in `then`. The ship goes where that force is going and arrives with it, or as soon after as its top speed allows.
  - The GM sees contacts' ids in OTHER FORCES.
  - Older saves bring an already-shadowing ship's arrival into line with the force it follows.
- **Status Report:**
  - A stage with `statusReport: true` always opens with one, however short the gap. `statusReportNotes` gives it extra direction, such as what to leave to the scenes.
  - It can put a ship on a shadowing journey (placement `shadow`).
  - It never moves a ship that is still on a timed journey.
- **Handover pieces:**
  - The selector `"largest-mixed"` finds the largest combat-capable ship that isn't a warship (by hull length), under the admiral's command.
  - `set-command` can set the ship's `task`.
  - A reinforcement prompt with `forSuccessor: true` allocates ships that show as arriving but need no duties from the admiral.

## Schema (TypeScript)
The authoritative schema is `src/engine/scenarioTypes.ts` in the repo. The snapshot below is as of v0.8; the sections above list what v0.9 and v1.0 add.

```ts
import type { CombatRole } from "./shipTypes";
/**
 * Scenario format, v0.1
 *
 * A scenario is authored content. During play the AI GM never invents plot:
 * it reads the player's orders, picks one of the authored outcomes for each
 * event, applies that outcome's effects, and writes in-character replies.
 * It may add flavor (names, dialogue, colour) but not plot facts.
 */

import type { BalanceEra } from "./shipTypes";

export type Complexity = "low" | "medium" | "high";

export interface Scenario {
  id: string;                    // "sector-alpha"
  title: string;                 // "Sector Alpha"
  version: string;
  complexity: Complexity;
  source?: { name: string; url?: string; author?: string };
  era: BalanceEra;
  year: number;                  // in-universe year; limits which ship classes exist
  playerRole: { rank: string; title: string; briefing: string };
  setting: Setting;
  factions: Faction[];
  locations: Location[];
  resources: Resources;
  initialState?: StateSeed;
  stages: Stage[];
  checkpoints?: Checkpoint[];
  gm: GmGuidance;
  /** Named people and places, each listed in Who's who once its scene opens. */
  cast?: CastEntry[];
  /** Who writes the end-of-sector review, and what to weigh. */
  debrief?: { from: string; gmNotes?: string };
  /** Other powers' fleets the admiral can track: shown on the board and given to the GM while visible. */
  contacts?: Contact[];
}

/**
 * A foreign force on the move. Its position is worked out from its legs and the clock;
 * it shows on the board from `visibleFrom` (hours since the posting began) while its conditions hold.
 */
export interface Contact {
  id: string;
  name: string;                  // "Hrattorian task force"
  factionId?: string;
  description: string;           // "2 Hrotai, 4 Hrellis and troop transports"
  legs: { from: string; to: string; departAt: number; arriveAt: number }[];  // location ids; hours since the posting began
  visibleFrom: number;
  visibleUntil?: number;
  conditions?: Condition[];
}

export interface CastEntry {
  name: string;
  role: string;
  group?: string;                // "People" (default), "Lysaran nations"…
  introducedIn: string;          // a stage id, or a scene key "q3:q3-alert"
}

// ── Setting ────────────────────────────────────────────

export interface Setting {
  overview: string;
  assumptions: string[];         // facts the player is told up front
  map?: MapArt;
}

/**
 * How the schematic map is drawn. Locations are placed from their coords (34 px per light-year,
 * x to the right, y downward on screen); this adds the scenery. Path strings are in those pixels.
 */
export interface MapArt {
  imageUrl?: string;
  caption?: string;
  /** Shaded areas and their edges, e.g. space beyond a border. */
  regions?: { fill?: string; edge?: string; label?: string; labelAt?: [number, number] }[];
  /** Nebula clouds: centre and radii in light-years. */
  nebulae?: { x: number; y: number; rx: number; ry: number }[];
  /** Trade lanes: chains of location ids. */
  lanes?: string[][];
  /** Label text and placement per location id. */
  labels?: Record<string, { short?: string; position?: "above" | "below" | "right" | "left" }>;
  /** Extra stars (e.g. a binary companion): centre in light-years, radius in pixels. */
  stars?: { x: number; y: number; r: number; opacity?: number }[];
}

export interface Faction {
  id: string;                    // "tekanan"
  name: string;                  // "Tekanan III"
  status: "member" | "aligned" | "applicant" | "neutral" | "unknown" | "hostile";
  population?: string;
  government?: string;
  technology?: string;
  military?: ForceEntry[];
  resources?: string;
  traits?: string[];             // what the GM should know about how they behave
  startingStanding: number;      // -3 (hostile) … +3 (close ally)
  /** Drops out of standings once this secret is revealed (e.g. a power found to be extinct). */
  retiredBy?: string;
}

export interface ForceEntry {
  count?: number;
  description: string;           // "Nebula-class equivalent warships"
  equivalentTo?: string;         // ShipClass.id, for the rules engine
}

export interface Location {
  id: string;
  name: string;
  kind: "planet" | "star" | "nebula" | "open-space" | "border" | "station" | "other";
  factionId?: string;
  description?: string;
  starbaseOptions?: ("planet-orbit" | "star-orbit" | "open-space")[];
  /** Position in the sector, in light-years: 0–20 on each axis (a sector is a 20-ly cube). z defaults to 10, the mid-plane. */
  coords?: { x: number; y: number; z?: number };
}

// ── Player resources ───────────────────────────────────

export interface Resources {
  fleet?: FleetRules;
  starbase?: { description: string; model?: string };
}

export interface FleetRules {
  maxShips: number;
  /** When the assigned ships actually arrive. Absent: all are at the starbase at once. */
  arrival?: ArrivalPlan;
  tagLimits?: { tag: string; max: number; label: string }[];
  roleMinimums?: { combatRole: CombatRole; min: number; label: string }[];
  justificationRequired?: ("capital" | "non-combat" | "all")[];
  assignments: string[];         // duty categories the player assigns ships to
  categories: FleetCategory[];   // what the player can request
  /** Chance a requested class is granted, by availability. Defaults below in the engine. */
  availabilityChance?: Partial<Record<Availability, number>>;
  allocation?: AllocationFactors;
  posture?: PostureRule;
}

/**
 * How this sector shapes what Starfleet sends. Factors multiply both the chance
 * a preferred class is granted and how often a class is picked as a substitute.
 */
export interface AllocationFactors {
  statusFactor?: Record<string, number>;          // by ShipClass status: "Frontline", "Second-line"…
  roleFactor?: Partial<Record<CombatRole, number>>;
  /** Availability tiers to shift preferred-class odds by, keyed by the review outcome id. */
  gradeTierShift?: Record<string, number>;
  /** Multiplier applied for each ship of the same class already assigned. Overrides engine defaults. */
  repeatFactor?: Partial<Record<Availability, number>>;
  note?: string;                                   // shown to the player
}

/** Consequences when the assigned fleet carries too many front-line warships. */
export interface PostureRule {
  maxWarships: number;           // more warships than this triggers it
  flag: string;
  effects: Effect[];
  gmNote: string;                // how characters should react
  hint: string;                  // what the player is told up front
}

/**
 * Staggered arrival. Held-back ships are picked first; the player then chooses which
 * of the rest come in the first wave, and the others follow in later waves.
 */
export interface ArrivalPlan {
  from: string;                  // "Starbase 14": shown in each arriving ship's task
  /**
   * Ships Starfleet holds back, picked once when the fleet is assigned. "most-capable": a weighted
   * pick among n + 2 candidate slots (n = most-capable hold-backs): Experimental ships, then warships, then the other
   * larger ships by size (capital and cruiser together), status and total rating, then frigates by rating; odds 50 / 30 / 20 by slot;
   * "non-combat": a random non-combat ship. arriveAt: hours; at: a location id (default the starbase).
   */
  holdBack?: { pick: "most-capable" | "non-combat"; reason: string; arriveAt: number; at?: string; task?: string }[];
  waves: { size?: number; arriveAt: number; label: string }[];   // the last wave takes whatever remains
  prompt: string;                // shown above the wave choice
}

/** Ultra-rare: rarer than Rare. One is a rare stroke of luck; a second is never allocated (only a scenario event can add one). */
export type Availability = "Unique" | "Ultra-rare" | "Rare" | "Uncommon" | "Common" | "Ubiquitous";

export interface FleetCategory {
  id: string;                    // matches ShipClass.category
  label: string;                 // "Frigate"
  description: string;
  nonCombat?: boolean;           // counts toward the non-combat minimum
  capital?: boolean;             // counts toward the capital limit
  /**
   * For scarce categories: if the preferred class misses, other classes in this
   * category must each win their own grant roll; failing that, Starfleet sends
   * a ship from this fallback category instead.
   */
  fallbackCategory?: string;
  /** Extra weight by status when picking the fallback ship, e.g. { Frontline: 3 }. */
  fallbackStatusFactor?: Record<string, number>;
}

// ── Hidden information ─────────────────────────────────

/** A secret the GM knows but must not reveal until a "reveal" effect fires. */
export interface Secret {
  id: string;
  truth: string;
  coverStory?: string;           // what characters believe until revealed
  /** The scene that introduces it ("q2:q2-probe"); until that scene opens, the GM isn't told. */
  introducedIn?: string;
}

// ── Stages, prompts and events ─────────────────────────

export interface Stage {
  /** When the stage opens, in days since the posting began. Scenes inside it are timed from here. */
  atDay?: number;
  id: string;                    // "q1"
  title: string;                 // "Question One: Taking Command"
  briefing: string;              // shown when the stage opens
  prompts?: Prompt[];            // things the player must answer in this stage
  review?: StageReview;          // GM's in-character response to the stage prompts
  events?: GameEvent[];          // crises and developments, in order
  onEnter?: Effect[];
  secrets?: Secret[];
}

/** How the GM responds to a stage's own prompts (before its events). */
export interface StageReview {
  from: string;                  // "Starfleet Command"
  outcomes: Outcome[];
  defaultOutcomeId: string;
  gmNotes?: string;
}

export type Prompt =
  | { id: string; kind: "free-text"; text: string; guidance?: string; short?: boolean }  // short: answerable in a few sentences
  | { id: string; kind: "fleet-builder"; text: string; mode: "initial" | "add"; addRules?: AddRules }
  | { id: string; kind: "fleet-request"; text: string }
  | { id: string; kind: "starbase-placement"; text: string }
  /** flag: once sent, the chosen option's id is stored in this flag, for conditions. */
  | { id: string; kind: "choice"; text: string; options: { id: string; label: string }[]; flag?: string }
  /** Request specific reinforcements; the engine allocates them like the opening fleet. */
  | { id: string; kind: "reinforcement"; text: string; slots: ReinforcementSlot[]; arrivesInHours?: number }
  /** Pick one ship from the player's current fleet. */
  | { id: string; kind: "ship-choice"; text: string };

export interface ReinforcementSlot {
  id: string;
  label: string;                 // "One combat ship"
  categories: string[];          // categories the player may choose from
  count: number;
}

export interface AddRules {
  ships: { count: number; combatRole?: CombatRole; tag?: string; label: string }[];
}

export interface GameEvent {
  id: string;
  /** When the scene happens, in hours after its stage opens. The player isn't necessarily told. */
  atHours?: number;
  title: string;
  conditions?: Condition[];      // empty or absent = always happens
  from?: string;                 // who delivers it: "Starfleet Command", "Lysaran Court"…
  text: string;                  // what the player is told; {lost} = ships removed by this event's onEnter
  onEnter?: Effect[];            // effects applied before the player responds
  prompts: Prompt[];             // usually one free-text order prompt
  outcomes: Outcome[];
  defaultOutcomeId: string;      // used if the GM can't decide
  gmNotes?: string;              // private direction for the GM
  /** Extra GM notes that apply only when their conditions are met (no branching). */
  conditionalNotes?: { conditions: Condition[]; note: string }[];
  /** Earlier answers the GM is shown for this scene, for continuity only. */
  recall?: { promptId: string; label: string }[];
  /**
   * Branching versions of the scene. When it opens, the first variant whose conditions hold
   * is chosen and kept; its fields replace the event's own. None matching: the event as written.
   */
  variants?: EventVariant[];
  /** Effects applied after the reply, whichever outcome was chosen. */
  afterEffects?: Effect[];
  /** Facts the game works out when the scene opens, shown to the admiral and the GM. */
  facts?: Fact[];
}

export interface EventVariant {
  id: string;
  conditions: Condition[];
  title?: string;
  from?: string;
  text?: string;
  prompts?: Prompt[];
  outcomes?: Outcome[];
  defaultOutcomeId?: string;
  gmNotes?: string;
  facts?: Fact[];
  onEnter?: Effect[];
}

export type Fact =
  /** Starfleet ships at a place right now (arrived, not in transit), with combat vessels counted. */
  | { kind: "forces"; at: string }
  /** Evacuation capacity of the ships at a place, against what is needed. */
  | { kind: "evacuation"; at: string; need: number }
  /** Which ships could reach a place within so many hours, at cruise or at maximum. */
  | { kind: "reach"; at: string; withinHours: number };

export interface Outcome {
  id: string;
  label: string;                 // "Measured response"
  criteria: string;              // for the GM: which player responses fall here
  effects?: Effect[];
  reactions?: string;            // how characters should react (GM direction)
  /** A battle: the GM names which Starfleet ships at this place are destroyed or damaged, at most this many destroyed. */
  losses?: { at: string; maxDestroyed: number };
}

// ── Effects and conditions ─────────────────────────────

export type Effect =
  | { type: "set-flag"; flag: string; value: string | number | boolean }
  | { type: "adjust-standing"; factionId: string; delta: number }
  /** fate "destroyed" (default "reassigned"): the ship is lost for good. A reassigned ship stays on the board as unavailable. */
  | { type: "remove-ships"; selector: ShipSelector; count: number; reason: string; fate?: "destroyed" | "reassigned" }
  | { type: "reveal"; secretId: string }
  | { type: "log"; text: string }
  /** Mark ships so later effects and conditions can find them, e.g. the ambassador's courier. */
  | { type: "tag-ship"; selector: ShipSelector; tag: string }
  /** Put ships under someone else's command (null: back under the admiral). hostile: seized, and not Starfleet's to move. */
  | { type: "set-command"; selector: ShipSelector; commandedBy: string | null; hostile?: boolean }
  /** The scenario moves ships: a timed journey like any other. */
  | { type: "move-ship"; selector: ShipSelector; to: string; speed?: string | number; task: string }
  /** Take ships out of action: still the admiral's, but unable to act. forHours: back automatically after that long (at returnTo, if given); absent: until something brings them back. */
  | { type: "set-unavailable"; selector: ShipSelector; reason: string; forHours?: number; returnTo?: string }
  /** Bring unavailable ships back into action. */
  | { type: "set-available"; selector: ShipSelector; task?: string };

export type ShipSelector =
  | "strongest"                  // highest total rating (ties: longer hull)
  | "weakest-combat"
  | { assignment: string }       // e.g. ships the player assigned to "patrol"
  | { addedIn: string }          // ships added by a given prompt id
  | { tagged: string }           // ships marked with tag-ship
  | { choice: string };          // the ship picked in a ship-choice prompt

export type Condition =
  | { flag: string; equals: string | number | boolean }
  | { flag: string; notEquals: string | number | boolean }
  /** Combat vessels (warships and combat-capable ships) under the admiral's command at a place, not in transit. */
  | { combatVesselsAt: string; atLeast?: number; atMost?: number }
  /** Whether a heavy modern ship under the admiral's command is at a place. */
  | { heavyModernAt: string; present: boolean }
  | { standing: string; atLeast?: number; atMost?: number }
  | { fleetHasTag: string };

// ── Checkpoints and state ──────────────────────────────

export interface Checkpoint {
  id: string;
  beforeStage: string;
  description: string;
  state: StateSeed;              // the state every branch is normalised to
}

export interface StateSeed {
  flags?: Record<string, string | number | boolean>;
  standings?: Record<string, number>;
}

// ── GM guidance ────────────────────────────────────────

export interface GmGuidance {
  tone: string;
  improvisation: string;         // what the GM may and may not invent
  sampleAnswer?: { url: string; note: string };
  /** A plain note applies throughout; one with fromStage applies from that stage on, so it can't give away what's coming. */
  notes?: (string | { text: string; fromStage: string })[];
}
```
