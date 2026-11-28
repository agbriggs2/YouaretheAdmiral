import type { Scenario } from "../engine/scenarioTypes";

/**
 * Sector Omicron — an original "You're the Admiral" scenario by Andrew Briggs, adapted for the
 * game with the agreed changes (see docs/sector-omicron-plan.md): staggered arrival in place of
 * withheld ships, Question Two incidents that seed the crisis, a hostage crisis in place of the
 * courier's destruction, and an ending that turns on the status of Miriam's World.
 *
 * Map: coordinates are in light-years with y increasing southward on screen (the plan's
 * north-up y, flipped). Distances match the plan's timings:
 *   D'Noth → Miriam's World 4.50 ly (26 h at warp 9); Hrattoria → Miriam's World 1.65 ly (67 h at warp 5);
 *   Torven II → Miriam's World 3.99 ly (67 h at warp 6.5); southern crossing → Miriam's World 9.11 ly
 *   (52.7 h at warp 9, against 55 h available in Question Three).
 * The Federation border runs from x 11.0 at the northern edge to x 10.5 at the southern edge.
 *
 * Built question by question; this build holds Question One.
 */
const DAY = 24;
const T0 = 45 * DAY; // Question Three: the Hrattorian launch

export const sectorOmicron: Scenario = {
  id: "sector-omicron",
  title: "Sector Omicron",
  version: "0.1",
  complexity: "medium",
  source: { name: "You're the Admiral — Sector Omicron (original scenario)", author: "Andrew Briggs" },
  era: "TNG",
  year: 2380,
  playerRole: {
    rank: "Rear Admiral",
    title: "Commander, Sector Omicron",
    briefing:
      "Starfleet has given you command of Sector Omicron, on the Federation's core-ward border. Federation influence here declined during the Dominion War, and it is up to you to restore it: balance the Federation's goals and ideals against those of several independent, sometimes hostile, powers, and keep the peace.",
  },
  setting: {
    overview:
      "A border sector a week from Starbase 14 and several weeks from Earth at high warp. D'Noth, a recent Federation member, depends on trade. Beyond the border, Hrattoria and Torven II have only just declared a cease-fire after a long war of attrition, and Miriam's World is a small, isolationist human colony. Other than the occasional Ferengi trader, the Federation is the only outside power with a presence here.",
    assumptions: [
      "The sector is essentially flat and 20 light-years on a side. At warp 9 a ship crosses it in a little under five days.",
      "The nearest Starfleet facility is Starbase 14, a week away. The sector is equally far from the other Alpha and Beta Quadrant powers.",
      "D'Noth is a recently admitted member of the Federation. So far its membership has raised no issues or controversies.",
      "The Azul Nebula is a simple cloud of interstellar gas: harmless, but a good place to hide things. Surveys of the nebula must be made from inside it.",
      "The space beyond the Federation border is unaligned and mostly unexplored.",
      "Hrattoria and Torven II recently declared a cease-fire in a long, bloody war of attrition that ended with both sides using interstellar weapons of mass destruction. Each world's population once numbered over six billion.",
      "Both Hrattoria and Torven II trade with D'Noth, though they raid each other's convoys. The D'Noth depend on that trade and want the Federation to focus on improving it.",
      "Miriam's World is a neutral human colony of a fundamentalist religious sect that shuns modern technology. Outwardly tolerant of settlers outside the order, though hardly friendly to them, it avoids contact with the wider galaxy and has no formal ties with the Federation.",
    ],
    map: {
      // Unaligned space east of the border.
      regions: [{ fill: "M374 0 L357 680 L680 680 L680 0 Z", edge: "M374 0 L357 680", label: "Unaligned space", labelAt: [668, 240] }],
      nebulae: [{ x: 14.4, y: 8.2, rx: 1.3, ry: 1.0 }, { x: 14.9, y: 8.6, rx: 0.8, ry: 0.6 }],
      lanes: [["dnoth", "hrattoria"], ["dnoth", "torven"]],
      labels: {
        dnoth: { short: "D'Noth", position: "left" },
        miriam: { short: "Miriam's World", position: "below" },
        hrattoria: { short: "Hrattoria", position: "right" },
        torven: { short: "Torven II", position: "above" },
        azul: { short: "Azul Nebula", position: "right" },
        "border-post": { short: "Border post", position: "below" },
        south: { short: "Southern crossing", position: "right" },
      },
    },
  },
  factions: [
    {
      id: "dnoth",
      name: "D'Noth",
      status: "member",
      population: "13.3 billion",
      government: "Republic",
      technology: "Federation standard",
      military: [{ description: "a large commercial fleet and antiquated orbital defenses; depends on Starfleet for defense" }],
      resources: "Depleted natural resources (sustainably exploited), a heavy industrial base, and an economy that depends on interstellar trade.",
      traits: [
        "A new Federation member, proud of it, and expecting Starfleet to protect it and its trade.",
        "Trades with both Hrattoria and Torven II, and suffers when they raid each other's convoys.",
      ],
      startingStanding: 2,
    },
    {
      id: "hrattoria",
      name: "Hrattoria",
      status: "neutral",
      population: "5.2 billion",
      government: "Plebiscite democracy, controlled by a military junta",
      technology: "Late 23rd-century Federation equivalent",
      military: [
        { count: 8, description: "Hrotai-class warships (Excelsior-class equivalent)", equivalentTo: "excelsior" },
        { count: 12, description: "Hrellis-class destroyers (Miranda-class equivalent)", equivalentTo: "miranda" },
        { description: "a small commercial fleet and heavy orbital defenses" },
      ],
      resources: "Poor natural resources and a heavy industrial base.",
      traits: [
        "Expansionist, and on poor terms with its neighbours, Torven II above all.",
        "Its junta speaks of the people's will but answers to the military.",
      ],
      startingStanding: 0,
    },
    {
      id: "torveth",
      name: "Torven II",
      status: "aligned",
      population: "4.9 billion",
      government: "Constitutional monarchy",
      technology: "Mid-23rd-century Federation equivalent",
      military: [
        { count: 12, description: "Royal Warrant-class warships (New Orleans-class equivalent), each carrying 12 fighters", equivalentTo: "new-orleans" },
        { description: "a large number of impulse fighters (Type-6 shuttlecraft equivalent), a modest commercial fleet and moderate orbital defenses" },
      ],
      resources: "Abundant natural resources and a heavy agricultural base.",
      traits: [
        "Protectionist, and on poor terms with its neighbours, Hrattoria above all.",
        "Leans toward the Federation, and expects that to count for something.",
      ],
      startingStanding: 1,
    },
    {
      id: "miriam",
      name: "Miriam's World",
      status: "neutral",
      population: "4,500",
      government: "Religious fundamentalism",
      technology: "18th-century Earth",
      military: [{ description: "none" }],
      resources: "Abundant natural resources. Settlers outside the sect are tolerated but can't take part in government or civil society.",
      traits: [
        "Earth-originated, low-technology and isolationist: wants nothing from the outside galaxy.",
        "Mostly human, with a mix of other Federation and non-aligned species among the settlers.",
      ],
      startingStanding: 0,
    },
  ],
  locations: [
    { id: "dnoth", name: "D'Noth", kind: "planet", factionId: "dnoth", starbaseOptions: ["planet-orbit", "star-orbit"], coords: { x: 9.0, y: 11.2 } },
    { id: "border-post", name: "Open space at the border, facing Miriam's World", kind: "open-space", description: "Inside the Federation border, the closest point to Miriam's World.", starbaseOptions: ["open-space"], coords: { x: 10.4, y: 11.0 } },
    { id: "miriam", name: "Miriam's World", kind: "planet", factionId: "miriam", coords: { x: 13.5, y: 11.0 } },
    { id: "hrattoria", name: "Hrattoria", kind: "planet", factionId: "hrattoria", coords: { x: 15.1, y: 10.6 } },
    { id: "torven", name: "Torven II", kind: "planet", factionId: "torveth", coords: { x: 12.0, y: 7.3 } },
    { id: "azul", name: "The Azul Nebula", kind: "nebula", description: "Harmless gas, but a good place to hide things; surveys must be made from inside it.", coords: { x: 14.4, y: 8.2 } },
    { id: "south", name: "Where the border meets the sector's southern edge", kind: "border", description: "The southern lanes into the sector.", coords: { x: 10.5, y: 19.6 } },
  ],
  resources: {
    fleet: {
      maxShips: 10,
      bannedTags: ["heavy-combat"],
      tagLimits: [{ tag: "large-explorer", max: 1, label: "No more than one large explorer (Galaxy, Nebula or Ambassador class)" }],
      roleMinimums: [{ combatRole: "non-combat", min: 2, label: "Two non-combat ships (science, transport, etc.)" }],
      nonCombatMax: 2,
      justificationRequired: ["capital", "non-combat"],
      flagship: true,
      assignments: ["Patrol", "Escort", "Border watch", "Science and survey", "Diplomacy", "Transport and logistics", "Starbase defense", "Reserve"],
      categories: [
        { id: "explorer", label: "Large explorer", description: "Galaxy, Nebula or Ambassador class. At most one, and hard to get: if Starfleet can't spare one, it sends a cruiser. Justify it in its purpose.", capital: true, classes: ["galaxy", "nebula", "ambassador"], fallbackCategory: "cruiser", fallbackStatusFactor: { Frontline: 3 } },
        { id: "combat", label: "Combat-optimised ship", description: "Akira, Defiant or Achilles class. At most two. Sovereign and Prometheus class heavy combat ships aren't available for this sector.", max: 2, classes: ["akira", "defiant", "achilles"] },
        { id: "cruiser", label: "Cruiser", description: "Large multi-role ships." },
        { id: "light-cruiser", label: "Light cruiser", description: "Medium-sized ships between cruisers and frigates." },
        { id: "frigate", label: "Frigate", description: "Smaller ships for patrol and escort." },
        { id: "scout", label: "Scout", description: "Long-range reconnaissance and survey." },
        { id: "science", label: "Science vessel", description: "Dedicated research and survey ships. Explain its presence and use.", nonCombat: true },
        { id: "transport", label: "Transport", description: "Personnel, cargo, medical and evacuation ships. Explain its presence and use.", nonCombat: true },
      ],
      allocation: {
        statusFactor: { Frontline: 0.7, "Second-line": 1, Obsolescent: 1.2, Reserve: 1 },
        roleFactor: { warship: 0.8, "combat-capable": 1, "non-combat": 1.1 },
        gradeTierShift: { commended: 1, approved: 0, "approved-with-concerns": -1 },
        note: "Starfleet is still rebuilding after the Dominion War, and frontline ships are scarce on this border. A well-argued plan improves your odds.",
      },
      arrival: {
        from: "Starbase 14",
        prompt: "Your ships are mustering at Starbase 14, a week away, and Starfleet will send them on in two waves. Choose which four come first; the rest follow two weeks later.",
        holdBack: [
          { pick: "most-capable", reason: "finishing a refit at Starbase 14; will join you by the southern lanes in about six weeks", arriveAt: T0 + 12, at: "south", task: "Refit complete; joining via the southern lanes" },
          { pick: "non-combat", reason: "held at Starbase 14 by a cargo dispute with Ferengi traders; Starfleet expects it in about two months", arriveAt: 66 * DAY, at: "dnoth", task: "Released at last from Starbase 14" },
        ],
        waves: [
          { size: 4, arriveAt: 7 * DAY, label: "First wave" },
          { arriveAt: 21 * DAY, label: "Second wave" },
        ],
      },
    },
    starbase: {
      description: "A small frontier starbase, equivalent to Starbase 173. It can defend itself against all but heavy attack and is a very visible Federation presence wherever it is placed: in orbit of a planet, of a star, or in deep space, so long as it is inside the Federation border.",
      model: "Starbase 173",
    },
  },
  stages: [
    // ── Question One ─────────────────────────────────────
    {
      id: "q1",
      atDay: 0,
      title: "Question One: Taking Command",
      briefing:
        "Before your fleet is assigned, Starfleet Command wants your plan for the sector: what matters most, where the starbase goes, and which ships you need.",
      prompts: [
        {
          id: "q1-priorities",
          kind: "free-text",
          text: "Set out the priorities of the Federation presence in Sector Omicron, keeping in mind the politics of each world. Note what the information above leaves out, and what should be done to fill the gaps.",
          guidance: "Consider D'Noth's trade, the fragile Hrattorian–Torvethi cease-fire, Miriam's World, the Azul Nebula and the unexplored space beyond the border.",
        },
        {
          id: "q1-starbase",
          kind: "starbase-placement",
          text: "Where will you build the starbase, and why?",
        },
        {
          id: "q1-fleet",
          kind: "fleet-request",
          text: "Tell Starfleet what your fleet needs to do and what kinds of ships you want, up to ten: no more than one large explorer (justify it), no more than two combat-optimised ships, no heavy combat ships, and exactly two non-combat ships (explain their presence and use). Give each request its primary and secondary missions. You'll choose your flagship once the ships are assigned. Starfleet assigns ships based on what's available: rare classes are hard to get, and you may receive a substitute.",
        },
      ],
      review: {
        from: "Starfleet Command",
        defaultOutcomeId: "approved",
        gmNotes:
          "Starfleet approves the plan in every outcome; the outcome only changes the tone of the reply and any concerns raised. The ships actually assigned have already been decided by availability and are listed for you: announce them exactly, and explain any substitution in a sentence. Do not change, add or remove ships. A good plan weighs D'Noth's dependence on trade and on Starfleet, the danger of the Hrattorian–Torvethi cease-fire breaking down, Miriam's World's wish to be left alone, and what isn't known (the two powers' real intentions, what lies beyond the border, what the nebula might hide). Judge whether the large explorer (if any) and the two non-combat ships are justified. Do not hint at anything that happens later in the posting.",
        outcomes: [
          {
            id: "commended",
            label: "Commended",
            criteria: "Priorities address D'Noth and its trade, the cease-fire between Hrattoria and Torven II, Miriam's World and the unknowns, with sensible ways to fill the intelligence gaps; the starbase location is well argued; the requests fit their stated missions, the explorer and non-combat ships are justified, and the fleet is balanced for a sector still recovering from war.",
            effects: [{ type: "set-flag", flag: "q1-assessment", value: "commended" }],
            reactions: "Command approves warmly, singling out one or two specific strengths.",
          },
          {
            id: "approved",
            label: "Approved",
            criteria: "A workable plan with some gaps or thin reasoning.",
            effects: [{ type: "set-flag", flag: "q1-assessment", value: "approved" }],
            reactions: "Command approves and raises one or two pointed questions about the weakest parts.",
          },
          {
            id: "approved-with-concerns",
            label: "Approved with concerns",
            criteria: "The priorities ignore a major factor (for example the cease-fire, or D'Noth's dependence on Starfleet), the starbase choice is poorly reasoned, or the ship requests don't match their missions.",
            effects: [{ type: "set-flag", flag: "q1-assessment", value: "concerns" }],
            reactions: "Command approves reluctantly and states its concerns plainly, as a senior admiral would.",
          },
        ],
      },
    },
  ],
  cast: [],
  gm: {
    tone: "Professional Starfleet voice. Each reply comes from a named role (Starfleet Command, an ambassador, a captain, a planetary official) and stays in character. Concise: a few short paragraphs.",
    improvisation: "You may invent flavor: names of minor officers and officials, dialogue, the texture of a report. You may not invent plot facts: no new threats, culprits, ship losses or revelations beyond what the scenario states.",
    notes: [
      "This scenario branches: later scenes depend on the admiral's choices and on which ships are actually where. Keep strictly to the ships, positions and times the game gives you.",
    ],
  },
};
