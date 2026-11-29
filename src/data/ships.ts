import type { ShipClass, ShipClassData } from "../engine/shipTypes";
import { ROSTER_2372, type Roster } from "./rosters";
import { ADDED_SHIPS } from "./shipsAdded";

/** TNG-era classes: the first 13 exported from the "YatA Ship Class Data Entry" sheet, the rest added for Sector Omicron. */
const SHEET_SHIPS: ShipClassData[] = [
  {
    id: "galaxy", name: "Galaxy", faction: "Federation", era: "TNG", type: "Explorer", category: "capital", combatRole: "combat-capable",
    tags: ["capital", "saucer-separation"],
    ratings: { firepower: 8, defense: 8, speed: 8, agility: 4, sensors: 9, science: 9, endurance: 9, logistics: 9, presence: 10 },
    registryRange: [70600, 71999], serviceEntry: 2363, lengthM: 642.5, crew: 1012, evacuation: 15000, maxWarp: 9.6,
    weapons: "12× Type X phaser array (all-round); 2× burst-fire photon torpedo launcher (fore, aft)",
    auxiliaryCraft: "20 shuttlecraft; 1 captain's yacht",
    summary: "Starfleet's flagship-grade explorer of the 2360s: a self-contained city built for multi-year deep-space missions, carrying families, extensive labs and diplomatic facilities.",
    strengths: ["Unmatched science and sensor suite", "Can host summits and evacuate whole colonies", "Formidable in a straight fight"],
    weaknesses: ["Too valuable to risk lightly", "Civilians aboard complicate combat", "Ponderous at close quarters"],
    reputation: "Its arrival signals that the Federation takes a situation very seriously.", sourceTier: "beta",
  },
  {
    id: "nebula", name: "Nebula", faction: "Federation", era: "TNG", type: "Light Explorer", category: "cruiser", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 6, defense: 7, speed: 6, agility: 5, sensors: 9, science: 8, endurance: 6, logistics: 7, presence: 6 },
    registryRange: [60000, 72999], serviceEntry: 2357, lengthM: 442.23, crew: 750, evacuation: 9800, maxWarp: 9.4,
    weapons: "8× Type X phaser array; 2× burst-fire photon torpedo launcher", auxiliaryCraft: "12 shuttlecraft",
    summary: "A compact multi-mission cousin of the Galaxy class, built from many of the same components, with the secondary hull tucked under the saucer and a swappable mission pod above it.",
    strengths: ["Mission pod adapts it to sensor, science or tactical roles", "Near-Galaxy sensors and labs in a smaller hull", "Solid in a fight"],
    weaknesses: ["Less internal space and endurance than a Galaxy", "What it does best depends on the pod fitted"],
    reputation: "A serious, modern frontline ship, if less symbolic than a Galaxy.", sourceTier: "beta",
  },
  {
    id: "excelsior", name: "Excelsior", faction: "Federation", era: "TNG", type: "Heavy Cruiser", category: "cruiser", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 5, defense: 5, speed: 5, agility: 3, sensors: 7, science: 6, endurance: 7, logistics: 6, presence: 5 },
    registryRange: [2000, 42999], serviceEntry: 2285, lengthM: 467, crew: 750, evacuation: 5000, maxWarp: 9.2,
    weapons: "8× Type VIII phaser bank; 3× single-fire photon torpedo launcher (2 fore, 1 aft)", auxiliaryCraft: "8 shuttlecraft",
    summary: "Launched in 2285 as the transwarp 'Great Experiment'; production ships with conventional warp became one of Starfleet's most widespread and long-lived classes.",
    strengths: ["Proven, robust spaceframe", "Plentiful", "Adequate for most general duties"],
    weaknesses: ["Aging design outclassed by newer frontline ships", "Slow to maneuver"],
    reputation: "A familiar workhorse: signals routine Starfleet presence rather than escalation.", sourceTier: "beta",
  },
  {
    id: "akira", name: "Akira", faction: "Federation", era: "TNG", type: "Heavy Cruiser", category: "cruiser", combatRole: "warship",
    tags: [],
    ratings: { firepower: 8, defense: 8, speed: 9, agility: 6, sensors: 6, science: 5, endurance: 5, logistics: 6, presence: 7 },
    registryRange: [62000, 63999], serviceEntry: 2368, lengthM: 464.43, crew: 500, evacuation: 4500, maxWarp: 9.8,
    weapons: "3× Type X phaser array; 4× burst-fire photon torpedo launcher (fore, aft)", auxiliaryCraft: "12 shuttlecraft",
    summary: "A heavily armed cruiser with a catamaran-style hull, prominent at the Battle of Sector 001 and throughout the Dominion War.",
    strengths: ["Heavy armament", "Modern design", "Well suited to fleet actions"],
    weaknesses: ["Combat focus leaves limited science capability"],
    reputation: "Reads as a warship: its arrival signals readiness to fight.", sourceTier: "beta",
  },
  {
    id: "miranda", name: "Miranda", faction: "Federation", era: "TNG", type: "Frigate", category: "frigate", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 2, defense: 2, speed: 4, agility: 5, sensors: 3, science: 3, endurance: 2, logistics: 3, presence: 2 },
    registryRange: [1800, 31999], serviceEntry: 2280, lengthM: 243, crew: 200, evacuation: 1200, maxWarp: 9.0,
    weapons: "8× Type VII phaser bank; 4× single-fire photon torpedo launcher", auxiliaryCraft: "4 shuttlecraft",
    summary: "A 23rd-century cruiser design kept in service, in many variants, through the Dominion War as escort, science vessel and supply ship.",
    strengths: ["Plentiful", "Adaptable to many roles", "Cheap to risk"],
    weaknesses: ["Outclassed by every modern frontline design", "Small crew in its 24th-century configurations"],
    reputation: "A routine presence: nobody is impressed by a Miranda.", sourceTier: "beta",
  },
  {
    id: "new-orleans", name: "New Orleans", faction: "Federation", era: "TNG", type: "Frigate", category: "frigate", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 4, defense: 3, speed: 6, agility: 6, sensors: 4, science: 3, endurance: 4, logistics: 3, presence: 4 },
    registryRange: [63000, 65999], serviceEntry: 2332, lengthM: 350, crew: 190, evacuation: 2500, maxWarp: 9.4,
    weapons: "4× Type VIII phaser array; 3× burst-fire photon torpedo launcher", auxiliaryCraft: "4 shuttlecraft",
    summary: "A 24th-century frigate with three distinctive forward-facing pods; ships of the class, such as the Thomas Paine and Rutledge, served in the 2360s.",
    strengths: ["Modern-era systems in a mid-sized hull"],
    weaknesses: ["Overshadowed by larger cruisers", "Few established details"],
    reputation: "A capable but unremarkable Starfleet presence.", sourceTier: "beta",
  },
  {
    id: "cheyenne", name: "Cheyenne", faction: "Federation", era: "TNG", type: "Scout Cruiser", category: "cruiser", combatRole: "combat-capable",
    tags: ["scout"],
    ratings: { firepower: 2, defense: 5, speed: 7, agility: 6, sensors: 8, science: 5, endurance: 8, logistics: 2, presence: 3 },
    registryRange: [69000, 71999], serviceEntry: 2345, lengthM: 394, crew: 245, evacuation: 2000, maxWarp: 9.4,
    weapons: "2× Type VIII phaser array; 1× burst-fire photon torpedo launcher (fore)", auxiliaryCraft: "4 shuttlecraft",
    summary: "A four-nacelle Starfleet design seen only as wreckage at Wolf 359 (the USS Ahwahnee).",
    strengths: ["Long endurance", "Good sensors and labs for its size", "Four nacelles give redundancy"],
    weaknesses: ["Very light armament", "Aging design", "Not built to fight"],
    reputation: "An older survey ship: reads as exploration, not force.", sourceTier: "headcanon",
  },
  {
    id: "ambassador", name: "Ambassador", faction: "Federation", era: "TNG", type: "Explorer", category: "capital", combatRole: "combat-capable",
    tags: ["capital"],
    ratings: { firepower: 7, defense: 8, speed: 5, agility: 4, sensors: 8, science: 8, endurance: 8, logistics: 8, presence: 8 },
    registryRange: [10500, 26999], serviceEntry: 2330, lengthM: 526, crew: 700, evacuation: 10000, maxWarp: 9.2,
    weapons: "10× Type IX phaser array; 2× burst-fire photon torpedo launcher (fore, aft)", auxiliaryCraft: "10 shuttlecraft",
    summary: "The heavy cruiser generation between the Excelsior and Galaxy classes; the Enterprise-C was one. Still in service in the 2360s, though aging.",
    strengths: ["Large, capable all-rounder"],
    weaknesses: ["Being superseded by the Galaxy class", "Heavy and dated"],
    reputation: "A substantial, respected ship, though no longer Starfleet's newest.", sourceTier: "beta",
  },
  {
    id: "steamrunner", name: "Steamrunner", faction: "Federation", era: "TNG", type: "Light Cruiser", category: "light-cruiser", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 4, defense: 5, speed: 7, agility: 7, sensors: 5, science: 4, endurance: 4, logistics: 4, presence: 4 },
    registryRange: [51000, 56999], serviceEntry: 2371, lengthM: 244, crew: 185, evacuation: 1500, maxWarp: 9.5,
    weapons: "6× Type IX phaser array; 2× burst-fire photon torpedo launcher", auxiliaryCraft: "4 shuttlecraft",
    summary: "A compact, distinctive 2370s design first seen at the Battle of Sector 001, later serving with the Second Fleet in the Dominion War.",
    strengths: ["Agile and well-shielded for its size", "Modern systems"],
    weaknesses: ["Modest firepower and science", "Small crew limits long deployments"],
    reputation: "A modern patrol ship: a visible but measured presence.", sourceTier: "beta",
  },
  {
    id: "saber", name: "Saber", faction: "Federation", era: "TNG", type: "Frigate", category: "frigate", combatRole: "combat-capable",
    tags: [],
    ratings: { firepower: 3, defense: 3, speed: 8, agility: 8, sensors: 4, science: 2, endurance: 3, logistics: 3, presence: 2 },
    registryRange: [61000, 62999], serviceEntry: 2370, lengthM: 190.5, crew: 40, evacuation: 200, maxWarp: 9.7,
    weapons: "4× Type X phaser array; 2× burst-fire photon torpedo launcher", auxiliaryCraft: "2 shuttlecraft",
    summary: "A small, fast light cruiser of the 2370s, seen at Sector 001 and in large numbers through the Dominion War.",
    strengths: ["Small crew", "Agile", "Cheap to deploy"],
    weaknesses: ["Little science capability", "Fragile in a major battle"],
    reputation: "Small and unimposing: reads as a patrol or picket.", sourceTier: "beta",
  },
  {
    id: "istanbul", name: "Istanbul", faction: "Federation", era: "TNG", type: "Transport", category: "transport", combatRole: "non-combat",
    tags: ["transport", "planetfall"],
    ratings: { firepower: 1, defense: 2, speed: 5, agility: 2, sensors: 2, science: 1, endurance: 7, logistics: 9, presence: 1 },
    registryRange: [33000, 41999], serviceEntry: 2340, lengthM: 340, crew: 150, evacuation: 12000, maxWarp: 9.2,
    weapons: "2× Type VIII phaser array (defensive)", auxiliaryCraft: "6 cargo/personnel shuttles",
    summary: "A Starfleet transport class known only by name: the Star Trek Encyclopedia assigns the transport USS Constantinople to it.",
    strengths: ["Huge passenger and cargo capacity", "Long endurance"],
    weaknesses: ["Nearly defenseless", "Slow to maneuver", "Needs escort in contested space"],
    reputation: "Civilian-looking: reads as humanitarian or logistical support.", sourceTier: "headcanon",
  },
  {
    id: "oberth", name: "Oberth", faction: "Federation", era: "TNG", type: "Science", category: "science", combatRole: "non-combat",
    tags: ["science"],
    ratings: { firepower: 1, defense: 1, speed: 2, agility: 3, sensors: 7, science: 5, endurance: 3, logistics: 1, presence: 1 },
    registryRange: [600, 31999], serviceEntry: 2280, lengthM: 150.81, crew: 80, evacuation: 300, maxWarp: 5.8,
    weapons: "2× Type VII phaser bank (defensive)", auxiliaryCraft: "2 shuttlecraft",
    summary: "A small science vessel design in service since at least the 2280s and still widely used for survey and research work in the 24th century.",
    strengths: ["Plentiful", "Dedicated science platform", "Cheap to risk"],
    weaknesses: ["Barely armed and lightly protected", "Slow by 24th-century standards"],
    reputation: "An unthreatening research ship: signals science, not force.", sourceTier: "beta",
  },
  {
    id: "sydney", name: "Sydney", faction: "Federation", era: "TNG", type: "Transport", category: "transport", combatRole: "non-combat",
    tags: ["transport"],
    ratings: { firepower: 1, defense: 1, speed: 3, agility: 2, sensors: 1, science: 1, endurance: 4, logistics: 6, presence: 1 },
    registryRange: [1950, 2999], serviceEntry: 2280, lengthM: 238, crew: 125, evacuation: 3000, maxWarp: 8,
    weapons: "1× light phaser emitter (defensive)", auxiliaryCraft: "2 shuttlecraft",
    summary: "An older personnel transport design; the USS Jenolen, lost in a Dyson sphere crash in 2294 and found in 2369, was one.",
    strengths: ["Comfortable long-range personnel carrier", "Plentiful"],
    weaknesses: ["Old, slow and effectively unarmed"],
    reputation: "A routine transport nobody notices.", sourceTier: "headcanon",
  },
];

export const SHIP_DATA: ShipClassData[] = [...SHEET_SHIPS, ...ADDED_SHIPS];

/** Every class, with status and availability from the roster (classes it leaves out keep their own, or Second-line and Uncommon). */
export function shipsFor(roster: Roster = ROSTER_2372): ShipClass[] {
  return SHIP_DATA.map((c) => ({ ...c, status: roster[c.id]?.status ?? c.status ?? "Second-line", availability: roster[c.id]?.availability ?? c.availability ?? "Uncommon" }));
}

export function shipsByIdFor(roster?: Roster): Record<string, ShipClass> {
  return Object.fromEntries(shipsFor(roster).map((s) => [s.id, s]));
}

/** The classes a scenario offers: Federation, of its era, in service by its year, in its roster, and not retired. */
export function catalogueFor(s: { era: string; year: number; shipRoster?: Roster }): ShipClass[] {
  const roster = s.shipRoster ?? ROSTER_2372;
  return shipsFor(roster).filter((c) => c.faction === "Federation" && c.era === s.era && (c.serviceEntry ?? 0) <= s.year && !!roster[c.id] && c.availability !== "Retired" && c.status !== "Retired");
}

/** Resolved with the 2372 roster; for code with no scenario at hand. */
export const SHIPS: ShipClass[] = shipsFor(ROSTER_2372);
export const SHIPS_BY_ID: Record<string, ShipClass> = Object.fromEntries(SHIPS.map((s) => [s.id, s]));
