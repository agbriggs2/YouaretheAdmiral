/** Ship class schema v0.3 (see ship-schema.md), as the app uses it. */

export type BalanceEra = "TOS" | "TMP" | "TNG";
/** canon: on screen; beta: canon class with our figures, or a licensed source such as a game; fanon: a published fan design (ASDB); headcanon: our own invention. */
export type SourceTier = "canon" | "beta" | "fanon" | "headcanon";
/**
 * warship: built to fight (Akira, Defiant, Sovereign).
 * combat-capable: multi-role, armed to fight but combat is not its purpose (Galaxy, Excelsior).
 * non-combat: defensive armament only; never counts as a combat vessel.
 */
export type CombatRole = "warship" | "combat-capable" | "non-combat";

export interface Ratings {
  firepower: number;
  defense: number;
  speed: number;
  agility: number;
  sensors: number;
  science: number;
  endurance: number;
  logistics: number;
  presence: number;
}

export const RATING_KEYS: (keyof Ratings)[] = [
  "firepower", "defense", "speed", "agility", "sensors",
  "science", "endurance", "logistics", "presence",
];

export interface ShipClass {
  id: string;
  name: string;
  faction: string;
  era: BalanceEra;
  type: string;
  category: string;              // request category: capital, cruiser, frigate, scout, science, transport
  combatRole: CombatRole;
  tags: string[];
  /** Set by the scenario's roster (data/rosters.ts), not by the class. */
  availability: string;
  /** Set by the scenario's roster. Experimental: cutting-edge, beyond the best frontline ships. Then Frontline, Second-line, Obsolescent, Reserve. */
  status: string;
  ratings: Ratings;
  /** Range of NCC registry numbers this class is drawn from (roughly chronological; canon examples where they exist). */
  registryRange?: [number, number];
  serviceEntry?: number;
  lengthM?: number;
  crew?: number;
  evacuation?: number;
  maxWarp?: number;
  /** Normal cruising speed; defaults to warp 6, or less for slow classes. */
  cruiseWarp?: number;
  weapons?: string;
  auxiliaryCraft?: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  reputation?: string;
  sourceTier: SourceTier;
  /** Where the design and figures come from, e.g. an ASDB page. */
  sources?: string[];
}

/** A class as stored: status and availability come from the scenario's roster (non-Federation classes may carry their own). */
export type ShipClassData = Omit<ShipClass, "status" | "availability"> & Partial<Pick<ShipClass, "status" | "availability">>;

/** Ultra-rare or experimental: a request for one is locked to a single ship. */
export function isSingleOnly(c?: ShipClass): boolean {
  return !!c && (c.availability === "Ultra-rare" || c.status === "Experimental");
}

/** Combat vessel: a warship or a combat-capable ship. */
export function isCombatVessel(c?: ShipClass): boolean {
  return !!c && c.combatRole !== "non-combat";
}

/** Heavy modern ship: a frontline (or experimental) warship of any size, or a frontline combat-capable ship of cruiser size or larger. */
export function isHeavyModern(c?: ShipClass): boolean {
  if (!c || !(c.status === "Frontline" || c.status === "Experimental")) return false;
  return c.combatRole === "warship" || (isCombatVessel(c) && (c.category === "cruiser" || c.category === "capital"));
}

export function totalRating(s: ShipClass): number {
  return RATING_KEYS.reduce((sum, k) => sum + s.ratings[k], 0);
}
