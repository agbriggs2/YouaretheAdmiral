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
  /** Status and rarity of each class offered in this scenario (data/rosters.ts). Defaults to the 2372 roster. */
  shipRoster?: Record<string, { status: string; availability: string }>;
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
  /** Built question by question: the last stage here is not the end, so no end-of-posting review yet. */
  incomplete?: boolean;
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
  /** The contact's ships, when they are classes in the ship database (shown on the board; profiles given to the GM). */
  ships?: { classId: string; name?: string; count?: number }[];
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
  /** Classes with any of these tags can't be requested or sent at all (e.g. "heavy-combat"). */
  bannedTags?: string[];
  /** At most this many ships from non-combat categories (with roleMinimums, an exact number). */
  nonCombatMax?: number;
  /** Ask the admiral to name a flagship once the ships are assigned. */
  flagship?: boolean;
  /** Example text in the empty request boxes. */
  requestHints?: { disposition?: string; purpose?: string; capitalPurpose?: string };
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
  /**
   * Operations releases at most this many warships (counting ships already in the sector). Requests
   * are filled in order; once the cap is reached a warship preference is refused and a non-warship
   * of the same category is sent, with `warshipRefusal` as the reason the GM gives.
   */
  maxWarships?: number;
  warshipRefusal?: string;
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
  holdBack?: { pick: "most-capable" | "non-combat"; reason: string; arriveAt: number; at?: string; task?: string; /** Tag the held ship, so scenes can name it ({ship:tag}) or select it. */ tag?: string }[];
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
  /** At most this many ships may be requested in this category. */
  max?: number;
  /**
   * The classes in this category, when it isn't simply ShipClass.category (e.g. "Large explorer":
   * Galaxy, Nebula, Ambassador). A class listed here belongs only to this category.
   */
  classes?: string[];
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
  /** Always open with a Status Report on what standing orders led to since the last scene, however short the gap. */
  statusReport?: boolean;
  /** Extra direction for that Status Report (e.g. what it must leave to the scenes that follow). */
  statusReportNotes?: string;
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
  | { id: string; kind: "reinforcement"; text: string; slots: ReinforcementSlot[]; arrivesInHours?: number; /** Ships for the admiral's successor: shown arriving, but the admiral gives them no duties. */ forSuccessor?: boolean }
  /** Pick one ship from the player's current fleet (combatOnly: warships and combat-capable ships only; notFlagship: not the flagship). */
  | { id: string; kind: "ship-choice"; text: string; combatOnly?: boolean; notFlagship?: boolean };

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
  text: string;                  // what the player is told; {lost} = ships removed by this event's onEnter; {ship:tag} = the ship with that tag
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

/** `at` is a location id, or "starbase" for wherever the starbase is. */
export type Fact =
  /** Starfleet ships at a place right now (arrived, not in transit), with combat vessels counted. */
  | { kind: "forces"; at: string }
  /** Evacuation capacity of the ships at a place, against what is needed. */
  | { kind: "evacuation"; at: string; need: number }
  /** Which ships could reach a place within so many hours, at cruise or at maximum. */
  | { kind: "reach"; at: string; withinHours: number }
  /** A line of authored text, shown only while its conditions hold (e.g. which foreign ships are present). */
  | { kind: "note"; text: string; conditions?: Condition[] };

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
  | { type: "set-command"; selector: ShipSelector; commandedBy: string | null; hostile?: boolean; task?: string }
  /** The scenario moves ships: a timed journey like any other. */
  | { type: "move-ship"; selector: ShipSelector; to: string; speed?: string | number; task: string }
  /** Take ships out of action: still the admiral's, but unable to act. forHours: back automatically after that long (at returnTo, if given); absent: until something brings them back. */
  | { type: "set-unavailable"; selector: ShipSelector; reason: string; forHours?: number; returnTo?: string }
  /** Bring unavailable ships back into action. */
  | { type: "set-available"; selector: ShipSelector; task?: string };

export type ShipSelector =
  | "strongest"                  // highest total rating (ties: longer hull)
  | "weakest-combat"
  | "largest-mixed"              // the largest combat-capable ship that isn't a warship (by hull length), under the admiral's command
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
  /** Evacuation capacity (people) of the ships under the admiral's command at a place, not in transit. */
  | { evacuationAt: string; atLeast?: number; atMost?: number }
  | { standing: string; atLeast?: number; atMost?: number }
  | { fleetHasTag: string }
  /** A ship in the admiral's fleet (in any state, but not destroyed) carries this ship tag, e.g. the courier. */
  | { shipTagged: string };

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
