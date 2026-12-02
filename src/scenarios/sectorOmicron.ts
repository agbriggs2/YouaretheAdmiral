import type { Scenario } from "../engine/scenarioTypes";
import { ROSTER_2380 } from "../data/rosters";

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
 * Built question by question; this build holds Questions One to Three.
 */
const DAY = 24;
const T0 = 45 * DAY; // Question Three: the Hrattorian launch

export const sectorOmicron: Scenario = {
  id: "sector-omicron",
  title: "Sector Omicron",
  version: "0.3",
  incomplete: true,
  complexity: "medium",
  source: { name: "You're the Admiral — Sector Omicron (original scenario)", author: "Andrew Briggs" },
  era: "TNG",
  shipRoster: ROSTER_2380,
  year: 2380,
  playerRole: {
    rank: "Rear Admiral",
    title: "Commander, Sector Omicron",
    briefing:
      "From the Office of the Chief of Starfleet Operations: You are assigned to command Sector Omicron, on the Federation's core-ward frontier. Our presence in the region was reduced to a few patrols during the Dominion War, and the Federation's standing has declined with it. Your orders are to restore that standing: protect the Federation's interests and its newest member, respect the independence of the region's non-aligned worlds, and keep the peace among them.",
  },
  setting: {
    overview:
      "A border sector a week from Starbase 14 and several weeks from Earth at high warp. D'Noth, a recent Federation member, depends on trade. Beyond the border, Hrattoria and Torven II have only just declared a cease-fire after a long war of attrition, and Miriam's World is a small, isolationist human colony. Other than the occasional Ferengi trader, the Federation is the only outside power with a presence here.",
    assumptions: [
      "Sector Omicron lies on the Federation's core-ward border, several weeks from Earth at high warp. The nearest Starfleet facility is Starbase 14, one week away.",
      "The sector is effectively a single plane, twenty light-years across. A ship at warp 9 crosses it in just under five days.",
      "No other major power maintains a presence in the sector. Ferengi traders pass through from time to time.",
      "D'Noth was admitted to the Federation recently. Its membership has raised no difficulties so far.",
      "The Azul Nebula is a cloud of harmless interstellar gas that our sensors cannot penetrate from outside. Any survey must be made from within it.",
      "Space beyond the Federation border is unaligned and largely uncharted.",
      "Hrattoria and Torven II have lately agreed a cease-fire, ending a long war of attrition in which both sides used interstellar weapons of mass destruction. Each world's population once exceeded six billion.",
      "Both worlds trade with D'Noth, and both raid each other's convoys. The D'Noth government depends on that trade and has asked that Starfleet make its protection a priority.",
      "Miriam's World is a neutral colony of a fundamentalist human sect that rejects modern technology. It tolerates settlers outside the faith, coolly, avoids outside contact and has no formal relations with the Federation.",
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
      military: [{ description: "None" }],
      resources: "Abundant natural resources. Settlers outside the sect are tolerated but may not take part in government or civil society.",
      traits: [
        "Earth-originated, low-technology and isolationist: wants nothing from the outside galaxy, the Federation included.",
        "Mostly human, with a mix of other Federation and non-aligned species among the settlers.",
      ],
      startingStanding: -2,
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
      tagLimits: [{ tag: "capital", max: 1, label: "No more than one Galaxy or Ambassador class ship" }],
      roleMinimums: [{ combatRole: "non-combat", min: 2, label: "Two non-combat ships (science, transport, etc.)" }],
      nonCombatMax: 2,
      justificationRequired: ["capital", "non-combat"],
      flagship: true,
      requestHints: {
        disposition: "e.g. Safeguard D'Noth and its convoys, monitor the cease-fire, keep a discreet watch on Miriam's World, and chart the Azul Nebula.",
        purpose: "e.g. Escort D'Noth convoys on the Hrattoria run",
        capitalPurpose: "Why this command needs a capital ship",
      },
      assignments: ["Patrol", "Escort", "Border watch", "Science and survey", "Diplomacy", "Transport and logistics", "Starbase defense", "Reserve"],
      categories: [
        { id: "capital", label: "Capital ship", description: "Galaxy or Ambassador class. At most one, and scarce: if Operations cannot spare one, a cruiser will be assigned instead. Justify it in its mission.", capital: true, fallbackCategory: "cruiser", fallbackStatusFactor: { Frontline: 3 } },
        { id: "cruiser", label: "Cruiser", description: "Large multi-role ships: light explorers, cruisers, heavy cruisers." },
        { id: "light-cruiser", label: "Light cruiser", description: "Medium-sized ships between cruisers and frigates." },
        { id: "frigate", label: "Frigate", description: "Smaller ships for patrol and escort." },
        { id: "science", label: "Science vessel", description: "Dedicated research and survey ships. Explain its presence and use in its mission.", nonCombat: true },
        { id: "transport", label: "Transport", description: "Personnel, cargo, medical and evacuation ships. Explain its presence and use in its mission.", nonCombat: true },
      ],
      allocation: {
        statusFactor: { Frontline: 0.7, "Second-line": 1, Obsolescent: 1.2, Reserve: 1 },
        roleFactor: { warship: 0.8, "combat-capable": 1, "non-combat": 1.1 },
        gradeTierShift: { commended: 1, approved: 0, "approved-with-concerns": -1 },
        maxWarships: 2,
        warshipRefusal: "Operations will release no more than two warships to this command, and those requested earlier were already allocated.",
        note: "Starfleet Operations advisory: frontline hulls remain in short supply following the Dominion War. A well-argued requirement improves the chance of receiving the classes you ask for.",
      },
      arrival: {
        from: "Starbase 14",
        prompt: "Movement orders. Your ships are mustering at Starbase 14, one week out, and will proceed to the sector in two groups. Designate the four to sail with the first; the remainder follow two weeks later.",
        holdBack: [
          { pick: "most-capable", reason: "completing a refit at Starbase 14; expected to join you by the southern lanes in about six weeks", arriveAt: T0 + 12, at: "south", task: "Refit complete; joining via the southern lanes", tag: "late-arrival" },
          { pick: "non-combat", reason: "detained at Starbase 14 pending settlement of a cargo dispute with Ferengi traders; expected in about two months", arriveAt: 66 * DAY, at: "dnoth", task: "Released at last from Starbase 14" },
        ],
        waves: [
          { size: 4, arriveAt: 7 * DAY, label: "First wave" },
          { arriveAt: 21 * DAY, label: "Second wave" },
        ],
      },
    },
    starbase: {
      description: "Starfleet Engineering will deliver a frontier starbase on the pattern of Starbase 173. It can hold off all but a heavy attack, and it will be a highly visible Federation presence wherever it stands. It may be placed in orbit of a planet or a star, or in open space, provided it lies inside the Federation border.",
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
        "Before ships are released to your command, Starfleet requires your initial assessment: the Federation's priorities in the sector, the site of the sector starbase, and the composition of your fleet. The attached intelligence summary and stellar cartography are the most current available to Starfleet Intelligence.",
      prompts: [
        {
          id: "q1-priorities",
          kind: "free-text",
          text: "State the priorities of the Federation presence in Sector Omicron, with due regard for the political situation on each world. Identify the gaps in our intelligence, and how you intend to close them.",
          guidance: "Command will expect your assessment to address D'Noth's trade, the Hrattorian–Torvethi cease-fire, Miriam's World, the Azul Nebula and the uncharted space beyond the border.",
        },
        {
          id: "q1-starbase",
          kind: "starbase-placement",
          text: "Name your site for the sector starbase, and your reasons.",
        },
        {
          id: "q1-fleet",
          kind: "fleet-request",
          text: "Starfleet Operations will release no more than ten starships to this command, under these restrictions: no more than one capital ship (Galaxy or Ambassador class), whose assignment you must justify; no more than two dedicated warships (such as the Akira or Defiant class), with any further warship requests filled by other ships; no heavy combat ships (Sovereign or Prometheus class); and two non-combat ships, science or transport, whose presence and use you must explain. State what your fleet must be able to do, and the primary and secondary missions of each request. You will name your flagship once assignments are confirmed. Operations will meet your requirements where it can and substitute where it cannot.",
        },
      ],
      review: {
        from: "Starfleet Command",
        defaultOutcomeId: "approved",
        gmNotes:
          "Starfleet approves the plan in every outcome; the outcome only changes the tone of the reply and any concerns raised. The ships actually assigned have already been decided by availability and are listed for you: announce them exactly, and explain any substitution in a sentence. Do not change, add or remove ships. A good plan weighs D'Noth's dependence on trade and on Starfleet, the danger of the Hrattorian–Torvethi cease-fire breaking down, Miriam's World's wish to be left alone, and what isn't known (the two powers' real intentions, what lies beyond the border, what the nebula might hide). Judge whether the capital ship (if any) and the two non-combat ships are justified. Do not hint at anything that happens later in the posting.",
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
    // ── Question Two ─────────────────────────────────────
    // Days 8–21. The incidents that seed the crisis: Suuvek's courier, the settlers' fever,
    // the attack on the expedition, the Torvethi in the nebula, and a Ferengi trader (no plot effect).
    {
      id: "q2",
      atDay: 8,
      title: "Question Two: First Weeks",
      briefing:
        "Day 8. The first wave of your ships reached the sector yesterday; the rest are still a fortnight out from Starbase 14. The Federation Council has sent a mediator to help turn the cease-fire between Hrattoria and Torven II into a lasting peace, and he arrives this morning.",
      secrets: [
        {
          id: "nebula-purpose",
          truth: "The three Royal Warrants in the Azul Nebula are pre-positioning, not raiding. Torvethi intelligence has learned of the Hrattorian expedition's find on Miriam's World and expects a Hrattorian move on the colony; the squadron is a reserve held within reach of it. Torveth will not admit this: if challenged, its officers call it a training cruise.",
          coverStory: "Three Torvethi warships have entered the nebula, purpose unknown.",
          introducedIn: "q2:q2-nebula",
        },
      ],
      events: [
        {
          id: "q2-suuvek",
          atHours: 0,
          title: "The mediator",
          from: "Ambassador Suuvek",
          text: "Ambassador Suuvek, the Council's mediator, comes aboard the starbase with a small staff. \"Admiral. My task is to bring Hrattoria and Torven II to a lasting peace. I will need to travel between them often and without notice, and to receive their envoys in some privacy. I require a ship as courier and headquarters: the lightest combat vessel you can spare. A larger ship would be read as a threat by one side or the other, and I prefer not to begin with a misunderstanding.\"",
          prompts: [
            { id: "q2-courier", kind: "ship-choice", combatOnly: true, notFlagship: true, text: "Which ship do you assign to Ambassador Suuvek?" },
            { id: "q2-redeploy", kind: "free-text", text: "Where do you recommend the ambassador station himself, and how do you deploy the rest of the ships you have?" },
          ],
          afterEffects: [
            { type: "tag-ship", selector: { choice: "q2-courier" }, tag: "courier" },
            { type: "set-command", selector: { tagged: "courier" }, commandedBy: "Ambassador Suuvek" },
          ],
          defaultOutcomeId: "suitable",
          gmNotes: "Suuvek is Vulcan: courteous, precise, unhurried, and not deferential. He accepts the ship assigned. If it is not a light combat vessel (a frigate or a small light cruiser), he notes plainly, once, that a larger ship may be misread, and accepts it all the same. He takes the admiral's recommendation on where to be stationed as advice, not an order. From this reply on, the courier is under Suuvek's command, not the admiral's: say so in character, and say where he means to go first (Hrattoria or Torven II, or the starbase while he reads in). Only ships that have arrived (the first wave) can be deployed now; the second wave is still in transit.",
          outcomes: [
            { id: "suitable", label: "Suitable courier", criteria: "A light combat vessel, with sensible advice on where Suuvek should be based and a deployment that covers D'Noth's convoys and the cease-fire.", reactions: "Suuvek accepts with evident approval, in his fashion." },
            { id: "heavy", label: "Heavier than asked", criteria: "A large ship (a cruiser or capital ship) given as courier, or a deployment that leaves obvious gaps.", reactions: "Suuvek accepts the ship and notes, once and without complaint, how it may be read." },
          ],
        },
        {
          id: "q2-settlers",
          atHours: 72,
          title: "The D'Noth on Miriam's World",
          from: "Ambassador Velth Dorran of D'Noth",
          text: "Ambassador Dorran has an urgent request on behalf of D'Noth's own people. About a thousand D'Noth live on Miriam's World as settlers outside the sect, tolerated but without any voice in its affairs. A fever is spreading among them. Their spokeswoman, Maret Venn, reached D'Noth on the settlers' emergency transmitter: the colony has no modern medicine, and the elders have forbidden any shuttle to land. \"Most of the settlers want help, Admiral. A few do not: a small group of converts who call themselves the Kindred say the fever is the will of the faith and want no outsiders on the ground. But they are a handful. The rest are D'Noth citizens, and they are asking us.\"",
          prompts: [{ id: "q2-settlers-orders", kind: "free-text", short: true, text: "Which ship do you send, if any, and what do you do?" }],
          defaultOutcomeId: "respectful",
          gmNotes: "Elder Josiah Pell speaks for the colony, coldly but without hostility: he does not want shuttles or transporters on his world, and he says so. Respecting the elders means asking their leave and working within it (landing on foot from a distance, conventional craft, sending medicine down with a settler escort, treating the sick in orbit). The fever is treatable with ordinary Starfleet medicine; do not make it mysterious or link it to anything else. The Kindred appear only in passing: a few settlers who refuse treatment and stand apart. Do not explain who they are or why they hold that view. Only ships listed as present can be sent; if none can reach Miriam's World soon, say how long help will take.",
          outcomes: [
            { id: "respectful", label: "Respectful", criteria: "Helps the settlers while working through the elders: seeks permission, accepts their limits, uses conventional craft or treats patients in orbit.", effects: [{ type: "adjust-standing", factionId: "miriam", delta: 1 }, { type: "adjust-standing", factionId: "dnoth", delta: 1 }, { type: "set-flag", flag: "settlers", value: "respectful" }], reactions: "The settlers are treated; Elder Pell is surprised to have been asked and says so, grudgingly. Dorran is grateful." },
            { id: "heavy-handed", label: "Heavy-handed", criteria: "Overrides the elders: beams in or lands shuttles against their prohibition.", effects: [{ type: "adjust-standing", factionId: "dnoth", delta: 1 }, { type: "adjust-standing", factionId: "miriam", delta: -1 }, { type: "set-flag", flag: "settlers", value: "heavy-handed" }, { type: "set-flag", flag: "kindred-grievance", value: true }], reactions: "The settlers are treated and D'Noth is grateful; Elder Pell protests the violation in measured, cold terms. The Kindred are seen watching the landing party, and say nothing." },
            { id: "refused", label: "Refused", criteria: "Declines to help, or delays until the settlers must fend for themselves.", effects: [{ type: "adjust-standing", factionId: "dnoth", delta: -1 }, { type: "set-flag", flag: "settlers", value: "refused" }], reactions: "Dorran is dismayed and says D'Noth will remember it. The fever runs its course among the settlers with losses." },
          ],
        },
        {
          id: "q2-expedition",
          atHours: 144,
          title: "The expedition",
          from: "Distress call, relayed by the starbase",
          text: "A distress call on a Hrattorian frequency, from Miriam's World. A small Hrattorian archaeological expedition, surveying ancient ruins in the hills far from the colony's settlements, has been attacked by a group of armed zealots from the colony. Two of the eleven archaeologists are wounded and their shuttle is disabled; they have barricaded themselves inside the ruins. The expedition leader asks for help from anyone in range. Hrattoria has not yet responded.",
          prompts: [{ id: "q2-expedition-orders", kind: "free-text", short: true, text: "Do you respond, with which ship, and what are your orders?" }],
          defaultOutcomeId: "left",
          gmNotes: "The zealots are a small band of the Kindred, armed with muskets and blades; they withdraw if Starfleet arrives in strength and do not fight a starship crew. The elders deny sanctioning the attack and are plainly shaken by it. Do not say what the expedition found or what the ruins are; the archaeologists are guarded about it and want their survey data saved along with themselves. If Starfleet does not respond, a Hrattorian Hrellis-class destroyer reaches them four days later. Only ships listed as present can respond.",
          conditionalNotes: [{ conditions: [{ flag: "kindred-grievance", equals: true }], note: "The zealots were heard to cite the Federation's landing during the fever as proof that outsiders will not leave the colony alone." }],
          outcomes: [
            { id: "rescued", label: "Rescued by Starfleet", criteria: "A Starfleet ship recovers the archaeologists (and their data) without bloodshed on the colony.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: 1 }, { type: "set-flag", flag: "expedition", value: "starfleet" }], reactions: "The expedition leader is effusive; Hrattoria sends formal thanks. The rescued archaeologists insist on bringing their survey data with them, and Starfleet carries it home to Hrattoria." },
            { id: "left", label: "Left to Hrattoria", criteria: "Declines to intervene, or only monitors, leaving Hrattoria to recover its people.", effects: [{ type: "set-flag", flag: "expedition", value: "hrattoria" }], reactions: "A Hrattorian destroyer collects the survivors four days later. Hrattoria notes, without comment, that Starfleet did not come." },
            { id: "mishandled", label: "Mishandled", criteria: "Bloodshed among the colonists, a bungled or abandoned rescue, or a response that leaves the expedition worse off.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: -1 }, { type: "set-flag", flag: "expedition", value: "hrattoria" }], reactions: "Hrattoria protests; a Hrattorian destroyer recovers the survivors." },
          ],
        },
        {
          id: "q2-nebula",
          atHours: 216,
          title: "Ships in the nebula",
          from: "Ambassador Suuvek",
          text: "Sensors have tracked three Torvethi Royal Warrant-class warships entering the Azul Nebula, where nothing can follow them except by going in. Ambassador Suuvek signals you privately. \"Torven II has said nothing of this to me. I do not yet know their purpose. I would advise that Hrattoria not learn of it from us: the talks are at a delicate point, and the junta would read it in the worst light.\"",
          prompts: [{ id: "q2-nebula-orders", kind: "free-text", short: true, text: "What do you do about the Torvethi ships, and what, if anything, do you tell Hrattoria?" }],
          defaultOutcomeId: "ignored",
          gmNotes: "Say where the sighting came from: if Suuvek's courier is within about 8 light-years of the nebula, its own sensors made it; otherwise the starbase's long-range sensors did. Do not reveal the nebula-purpose secret: Torveth calls it a training cruise if asked. A ship sent into the nebula can find and shadow the squadron, but learns nothing of its intentions. Suuvek can quietly press Torven II to recall it if the admiral asks.",
          outcomes: [
            { id: "tracked", label: "Tracked", criteria: "Sends a ship into the nebula to find and watch the squadron.", effects: [{ type: "set-flag", flag: "nebula", value: "tracked" }], reactions: "The ship finds the squadron holding station deep in the nebula, apparently waiting." },
            { id: "withdrawn", label: "Pressed to withdraw", criteria: "Asks Torven II, quietly and through Suuvek or other private channels, to withdraw the squadron.", effects: [{ type: "adjust-standing", factionId: "torveth", delta: -1 }, { type: "set-flag", flag: "nebula", value: "withdrawn" }], reactions: "Torven II is stiffly displeased, but the squadron leaves the nebula and returns home." },
            { id: "exposed", label: "Told the Hrattorians", criteria: "Informs Hrattoria of the Torvethi ships, against Suuvek's advice.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: 1 }, { type: "adjust-standing", factionId: "torveth", delta: -2 }, { type: "set-flag", flag: "nebula", value: "exposed" }, { type: "set-flag", flag: "talks", value: "soured" }], reactions: "Hrattoria thanks the admiral and protests furiously to Torven II; Torven II feels betrayed, and the talks sour. Suuvek says only that it will make his work harder." },
            { id: "ignored", label: "Ignored", criteria: "Takes no action and tells no one.", effects: [{ type: "set-flag", flag: "nebula", value: "unknown" }], reactions: "The squadron stays out of sight; nobody knows what it is doing." },
          ],
        },
        {
          id: "q2-ferengi",
          atHours: 264,
          title: "A Ferengi trader",
          from: "DaiMon Pelk, Ferengi marauder Kevrat",
          text: "A Ferengi D'Kora-class marauder, the Kevrat, has made orbit at D'Noth after a trading run to Hrattoria. Her DaiMon, Pelk, hails you directly, all teeth and goodwill. He is having \"a small difficulty\" with D'Noth customs over a cargo of Hrattorian ceramics, and would be grateful for a word in the right ear, a berth at your starbase, or simply \"the Federation's friendship, which a humble trader values above latinum. Well. Nearly above.\"",
          prompts: [{ id: "q2-ferengi-orders", kind: "free-text", short: true, text: "How do you deal with DaiMon Pelk?" }],
          defaultOutcomeId: "brushed",
          gmNotes: "Low stakes: nothing in the plot depends on this scene, and no standing changes. Pelk is a Ferengi trader, not a villain: greedy, cheerful, persistent. The Federation has no money to offer; a good bargain gives him something of value to a trader (a favour, a contact, a small concession, information of his own) on fair terms. Only on a good bargain does Pelk, pleased, share what he picked up on Hrattoria: the junta has been requisitioning civilian transports, and its archaeologists are boasting in the dockside bars about 'Hrattorian ruins' on Miriam's World. He says no more than that, and does not know what it means. On any other outcome he says nothing useful.",
          outcomes: [
            { id: "bargain", label: "A good bargain", criteria: "Deals fairly with Pelk and gives him something a trader values, without breaking Federation law or D'Noth's.", effects: [{ type: "set-flag", flag: "ferengi-tip", value: true }], reactions: "Pelk is delighted, and passes on, as a sweetener, what he heard on Hrattoria." },
            { id: "brushed", label: "Brushed off", criteria: "Polite but gives him nothing of interest, or refers him to the proper channels.", reactions: "Pelk sighs, does a little trade, and leaves for his next port without saying anything useful." },
            { id: "heavy", label: "Heavy-handed", criteria: "Threatens, lectures or obstructs him.", reactions: "Pelk takes offence, finishes his business in a hurry and leaves early. Nothing else follows." },
          ],
        },
        {
          id: "q2-arrivals",
          atHours: 318,
          title: "The second wave",
          from: "Captain Inês Carvalho, your chief of staff",
          text: "Day 21, 0600 hours. The rest of your ships have arrived from Starbase 14 and report ready for orders. Two are still held back: the ship completing her refit, due in by the southern lanes in about three and a half weeks, and the ship detained by the cargo dispute. \"Admiral, with everyone else in, this is the moment to settle the fleet's dispositions. Whatever you order now is what they'll be doing when the next thing happens.\"",
          prompts: [{ id: "q2-arrivals-orders", kind: "free-text", text: "What are your orders for the newly arrived ships, and any changes for the rest?" }],
          facts: [{ kind: "forces", at: "starbase" }],
          defaultOutcomeId: "ordered",
          gmNotes: "Short reply from Carvalho confirming each ship's orders, with a ship update for every ship given a destination or task. The ships are not under threat; nothing happens in this scene. Suuvek's courier is his, not the admiral's: if the admiral asks something of it, Carvalho passes the request on. Ships that are held back cannot be given orders yet.",
          outcomes: [{ id: "ordered", label: "Dispositions set", criteria: "Any orders.", reactions: "Carvalho confirms the dispositions, ship by ship." }],
        },
      ],
    },
    // ── Question Three ───────────────────────────────────
    // T0 = day 45. Short, rapid-fire scenes: both fleets launch for Miriam's World and arrive at T+67.
    {
      id: "q3",
      atDay: 45,
      title: "Question Three: The Fleets Move",
      briefing:
        "Day 45. Three weeks have passed quietly since the rest of your ships arrived, each at the post you gave it, and Ambassador Suuvek has spent the time between the two capitals. It is just past midnight, station time.",
      secrets: [
        {
          id: "hrattorian-claim",
          truth: "The ruins on Miriam's World are genuine, Hrattorian, and several thousand years old: a colony of an ancient Hrattorian state, abandoned long before the sect arrived. The claim is legally plausible but morally thin: nobody on Hrattoria has lived there for millennia, and 4,500 people live there now.",
          coverStory: "Hrattoria claims the ruins in the colony's hills prove Miriam's World is ancestral Hrattorian territory. Nobody outside Hrattoria has examined them.",
          introducedIn: "q3:q3-launch",
        },
        {
          id: "mw-contact",
          truth: "Miriam's World did not call the Torveth: Brother Tavin Oru of the Kindred did, on the settlers' emergency transmitter, without the elders' knowledge. He would not let Hrattoria take the colony, and he would not ask the Federation for anything.",
          coverStory: "Torven II says Miriam's World asked for its protection. The elders have not confirmed it.",
          introducedIn: "q3:q3-torveth",
        },
      ],
      events: [
        {
          id: "q3-launch",
          atHours: 0,
          title: "Launch",
          from: "Starbase operations",
          text: "0000 hours. D'Noth traffic control and your long-range sensors report a Hrattorian task force leaving Hrattoria: two Hrotai-class cruisers, four Hrellis-class destroyers and a column of transports, on course for Miriam's World at warp 5. They will arrive in 67 hours. Minutes later the junta broadcasts a proclamation: Miriam's World is ancestral Hrattorian territory, lost in antiquity, and will be restored to the Hrattorian state; its inhabitants will be protected. As proof it cites the ruins in the colony's hills, and the survey its archaeologists completed there. One more thing: the settlers' emergency transmitter, your only line to Miriam's World, went silent shortly before midnight, and Maret Venn has not answered since.",
          variants: [
            { id: "tip-starfleet", conditions: [{ flag: "ferengi-tip", equals: true }, { flag: "expedition", equals: "starfleet" }],
              text: "0000 hours. It is what DaiMon Pelk's dockside gossip foretold: the transports Hrattoria requisitioned were troopships. D'Noth traffic control and your long-range sensors report a Hrattorian task force leaving Hrattoria: two Hrotai-class cruisers, four Hrellis-class destroyers and a column of transports, on course for Miriam's World at warp 5. They will arrive in 67 hours. Minutes later the junta broadcasts a proclamation: Miriam's World is ancestral Hrattorian territory, lost in antiquity, and will be restored to the Hrattorian state; its inhabitants will be protected. As proof it cites the ruins in the colony's hills, and the survey data its archaeologists brought home last month aboard one of your own ships. One more thing: the settlers' emergency transmitter, your only line to Miriam's World, went silent shortly before midnight, and Maret Venn has not answered since." },
            { id: "tip", conditions: [{ flag: "ferengi-tip", equals: true }],
              text: "0000 hours. It is what DaiMon Pelk's dockside gossip foretold: the transports Hrattoria requisitioned were troopships. D'Noth traffic control and your long-range sensors report a Hrattorian task force leaving Hrattoria: two Hrotai-class cruisers, four Hrellis-class destroyers and a column of transports, on course for Miriam's World at warp 5. They will arrive in 67 hours. Minutes later the junta broadcasts a proclamation: Miriam's World is ancestral Hrattorian territory, lost in antiquity, and will be restored to the Hrattorian state; its inhabitants will be protected. As proof it cites the ruins in the colony's hills, and the survey its archaeologists completed there. One more thing: the settlers' emergency transmitter, your only line to Miriam's World, went silent shortly before midnight, and Maret Venn has not answered since." },
            { id: "starfleet", conditions: [{ flag: "expedition", equals: "starfleet" }],
              text: "0000 hours. D'Noth traffic control and your long-range sensors report a Hrattorian task force leaving Hrattoria: two Hrotai-class cruisers, four Hrellis-class destroyers and a column of transports, on course for Miriam's World at warp 5. They will arrive in 67 hours. Minutes later the junta broadcasts a proclamation: Miriam's World is ancestral Hrattorian territory, lost in antiquity, and will be restored to the Hrattorian state; its inhabitants will be protected. As proof it cites the ruins in the colony's hills, and the survey data its archaeologists brought home last month aboard one of your own ships. One more thing: the settlers' emergency transmitter, your only line to Miriam's World, went silent shortly before midnight, and Maret Venn has not answered since." },
          ],
          prompts: [
            { id: "q3-redeploy", kind: "free-text", short: true, text: "How do you redeploy?" },
            { id: "q3-mw", kind: "free-text", short: true, text: "What do you do about Miriam's World? With the transmitter silent, reaching the elders, or finding out what has happened, means sending a ship and an away team." },
            { id: "q3-secure", kind: "free-text", short: true, text: "How do you secure D'Noth?" },
          ],
          defaultOutcomeId: "no-away",
          gmNotes: "Short reply, from your operations officer or Carvalho, acknowledging the orders. Hrattoria answers no hails about the fleet beyond repeating the proclamation. The transports carry troops. Do not reveal the hrattorian-claim secret: nobody outside Hrattoria has examined the ruins. If the admiral sends an away team to Miriam's World, the ship must get there first; say when, and do not play out the meeting with the elders (that comes later). The settlers' transmitter went silent because the Kindred took it after Brother Oru used it: nobody outside the Kindred knows that, and you must not say or hint who has it. Hails to the colony go unanswered.",
          outcomes: [
            { id: "away", label: "Away team sent", criteria: "Sends a ship to put an away team down on Miriam's World, to speak to the elders or find out why the transmitter went silent.", effects: [{ type: "set-flag", flag: "mw-away", value: true }], reactions: "Orders acknowledged; the away team is on its way." },
            { id: "no-away", label: "No away team", criteria: "Does not send anyone down to the colony.", effects: [{ type: "set-flag", flag: "mw-away", value: false }], reactions: "Orders acknowledged." },
          ],
        },
        {
          id: "q3-torveth",
          atHours: 0.5,
          title: "Torven II answers",
          from: "Countess Renna Tal, Torvethi foreign minister",
          text: "Torven II answers within the half hour. Countess Renna Tal, the Torvethi foreign minister, addresses you directly: \"Miriam's World has asked the Kingdom for protection, Admiral, and the Kingdom will give it.\" Four Royal Warrants are leaving Torven II at warp 6.5; they too will reach Miriam's World in about 67 hours. Close behind comes a signal from Starfleet Command: prevent a conflict, safeguard D'Noth, and minimize losses. Ambassador Suuvek reports that he is setting course for Miriam's World at maximum warp.",
          prompts: [
            { id: "q3-threat", kind: "free-text", short: true, text: "Who is the primary threat?" },
            { id: "q3-redeploy2", kind: "free-text", short: true, text: "Any further redeployment?" },
            { id: "q3-suuvek", kind: "free-text", short: true, text: "What do you ask of Ambassador Suuvek?" },
          ],
          defaultOutcomeId: "both",
          gmNotes: "Royal Warrants are carriers, each with 12 fighters. Countess Tal will not say who on Miriam's World asked; the elders have not confirmed it, and with the settlers' transmitter silent nobody can ask them without going there (that is all anyone knows). Give Suuvek's courier a ship update: destination miriam, speed maximum, unless the admiral's request changes his mind; he arrives in 13 to 20 hours depending on where he is. His answer to the admiral's request comes in character, as a mediator: he will do what serves the peace, and says so.",
          outcomes: [
            { id: "both", label: "Even-handed", criteria: "Treats both powers as threats to the peace, or names the risk of their collision as the threat.", effects: [{ type: "set-flag", flag: "primary-threat", value: "both" }], reactions: "Acknowledged." },
            { id: "hrattoria", label: "Hrattoria", criteria: "Names Hrattoria as the primary threat.", effects: [{ type: "set-flag", flag: "primary-threat", value: "hrattoria" }], reactions: "Acknowledged." },
            { id: "torveth", label: "Torveth", criteria: "Names Torveth as the primary threat.", effects: [{ type: "set-flag", flag: "primary-threat", value: "torveth" }], reactions: "Acknowledged." },
          ],
        },
        {
          id: "q3-nebula",
          atHours: 6,
          title: "The nebula squadron",
          conditions: [{ flag: "nebula", equals: "tracked" }],
          from: "Sensor report from the Azul Nebula",
          text: "T+6. The latest track on the Azul Nebula: since Torven II's announcement, the three Royal Warrants inside have gone completely silent. No transmissions, no movement. They are still there.",
          prompts: [{ id: "q3-nebula-orders", kind: "free-text", short: true, text: "Any orders regarding the nebula squadron?" }],
          defaultOutcomeId: "noted",
          gmNotes: "The report comes from whichever ship is still watching the nebula; if the ship that tracked the squadron has since left (for example, Suuvek's courier bound for Miriam's World), it is the last track it sent before leaving, confirmed by the starbase's long-range sensors. The squadron stays where it is unless something forces it to move. It does not answer hails.",
          outcomes: [{ id: "noted", label: "Noted", criteria: "Any response.", reactions: "Acknowledged." }],
        },
        {
          id: "q3-explorer",
          atHours: 12,
          title: "The late arrival",
          from: "Your late-arriving ship",
          text: "T+12. Her refit complete, {ship:late-arrival} drops out of warp at the southern crossing, where the border meets the sector's southern edge, and reports ready for orders. Miriam's World is about nine light-years away; D'Noth slightly nearer. Both fleets reach Miriam's World in 55 hours.",
          prompts: [{ id: "q3-explorer-orders", kind: "free-text", short: true, text: "Where does she go, and what is her mission?" }],
          facts: [{ kind: "reach", at: "miriam", withinHours: 55 }],
          defaultOutcomeId: "elsewhere",
          gmNotes: "Give this ship a ship update with the destination and speed the orders call for. From the southern crossing it can reach Miriam's World before the fleets only at warp 9 or above; say plainly if the orders send it too slowly to arrive in time.",
          outcomes: [
            { id: "miriam", label: "To Miriam's World", criteria: "Sent to Miriam's World.", effects: [{ type: "set-flag", flag: "late-arrival", value: "miriam" }], reactions: "Acknowledged, with her arrival time." },
            { id: "dnoth", label: "To D'Noth", criteria: "Sent to D'Noth or the starbase.", effects: [{ type: "set-flag", flag: "late-arrival", value: "dnoth" }], reactions: "Acknowledged, with her arrival time." },
            { id: "elsewhere", label: "Elsewhere", criteria: "Sent anywhere else, or held where she is.", effects: [{ type: "set-flag", flag: "late-arrival", value: "elsewhere" }], reactions: "Acknowledged." },
          ],
        },
        {
          id: "q3-dnoth",
          atHours: 24,
          title: "The settlers",
          from: "Ambassador Velth Dorran of D'Noth",
          text: "T+24. Ambassador Dorran comes to you in person. About a thousand D'Noth still live among the settlers on Miriam's World, and in 43 hours two fleets will meet over their heads. D'Noth has heard nothing from Maret Venn since the transmitter went silent. \"Whatever has happened there, Admiral, D'Noth asks the Federation to bring them out before the fleets arrive. When we last heard, most of them wanted to leave. Not all.\"",
          prompts: [{ id: "q3-rescue", kind: "free-text", short: true, text: "What is your response, and your rescue plan?" }],
          facts: [
            { kind: "evacuation", at: "miriam", need: 1000 },
            { kind: "reach", at: "miriam", withinHours: 43 },
          ],
          defaultOutcomeId: "short",
          gmNotes: "Use the evacuation capacities and travel times given. Whether the rescue succeeds is decided later, by the capacity actually at Miriam's World in time; here, judge the plan and give the ships their orders. The elders will not stop settlers leaving, but still forbid transporters and shuttles on the ground (unless the admiral already won their leave during the fever). The Kindred among the settlers will refuse to go; do not explain why. If a Starfleet away team has reached the colony by now, Venn can speak through it (she does not know who took the transmitter); otherwise D'Noth still has no word from her.",
          outcomes: [
            { id: "planned", label: "Rescue planned", criteria: "Sends enough evacuation capacity to reach Miriam's World before the fleets, with a workable plan.", effects: [{ type: "set-flag", flag: "rescue-plan", value: "planned" }], reactions: "Dorran is grateful; Venn begins gathering the settlers." },
            { id: "short", label: "Short or late", criteria: "Sends too little capacity, or ships that cannot arrive in time.", effects: [{ type: "set-flag", flag: "rescue-plan", value: "short" }], reactions: "Dorran thanks the admiral but asks, pointedly, whether it will be enough." },
            { id: "declined", label: "Declined", criteria: "Refuses or defers the rescue.", effects: [{ type: "set-flag", flag: "rescue-plan", value: "declined" }], reactions: "Dorran is stunned, and says D'Noth will not forget it." },
          ],
        },
      ],
    },
  ],
  cast: [
    { name: "Ambassador Suuvek", role: "Federation Council mediator (Vulcan)", introducedIn: "q2:q2-suuvek" },
    { name: "Captain Inês Carvalho", role: "Your chief of staff", introducedIn: "q2:q2-arrivals" },
    { name: "Ambassador Velth Dorran", role: "D'Noth's ambassador to the sector command", introducedIn: "q2:q2-settlers" },
    { name: "Maret Venn", role: "Spokeswoman for the D'Noth settlers on Miriam's World", introducedIn: "q2:q2-settlers" },
    { name: "Elder Josiah Pell", role: "Elder of Miriam's World", introducedIn: "q2:q2-settlers" },
    { name: "DaiMon Pelk", role: "Ferengi trader, marauder Kevrat", introducedIn: "q2:q2-ferengi" },
    { name: "Countess Renna Tal", role: "Torvethi foreign minister", introducedIn: "q3:q3-torveth" },
  ],
  contacts: [
    { id: "hrattorian-force", name: "Hrattorian task force", factionId: "hrattoria", description: "2 Hrotai-class cruisers, 4 Hrellis-class destroyers and troop transports", legs: [{ from: "hrattoria", to: "miriam", departAt: T0, arriveAt: T0 + 67 }], visibleFrom: T0, visibleUntil: T0 + 67 },
    { id: "torvethi-squadron", name: "Torvethi squadron", factionId: "torveth", description: "4 Royal Warrant-class carriers, 12 fighters each", legs: [{ from: "torven", to: "miriam", departAt: T0 + 0.5, arriveAt: T0 + 67 }], visibleFrom: T0 + 0.5, visibleUntil: T0 + 67 },
    { id: "nebula-squadron", name: "Torvethi nebula squadron", factionId: "torveth", description: "3 Royal Warrant-class carriers, silent, holding station", legs: [{ from: "azul", to: "azul", departAt: 17 * DAY, arriveAt: 17 * DAY }], visibleFrom: T0, visibleUntil: T0 + 67, conditions: [{ flag: "nebula", equals: "tracked" }] },
    { id: "kevrat", name: "Ferengi marauder", description: "trading at D'Noth", ships: [{ classId: "dkora", name: "Kevrat" }], legs: [{ from: "hrattoria", to: "dnoth", departAt: 19 * DAY - 40, arriveAt: 19 * DAY }], visibleFrom: 19 * DAY - 40, visibleUntil: 23 * DAY },
  ],
  gm: {
    tone: "Professional Starfleet voice. Each reply comes from a named role (Starfleet Command, an ambassador, a captain, a planetary official) and stays in character. Concise: a few short paragraphs.",
    improvisation: "You may invent flavor: names of minor officers and officials, dialogue, the texture of a report. You may not invent plot facts: no new threats, culprits, ship losses or revelations beyond what the scenario states.",
    notes: [
      { text: "The Kindred (for your guidance only; never state or hint at this): they are D'Noth who opposed their world joining the Federation and left for Miriam's World to live outside it, converting to the sect there, and they are more zealous than the sect itself. To them, Starfleet arriving in force is the Federation following them, and any Federation intervention on or around Miriam's World violates the sect's sovereignty, whatever its outcome. The elders do not sanction them. This colours only how the Kindred, and those who speak of them, act and sound: cold, unbending, quick to call Starfleet an intruder. No character explains their reasons, and nobody learns them.", fromStage: "q2" },
      { text: "Ambassador Suuvek commands his courier, not the admiral. He moves it on his own judgement and tells the admiral where he is going; he complies with reasonable requests from the admiral and says so in character, but they are requests, not orders.", fromStage: "q2" },
      "This scenario branches: later scenes depend on the admiral's choices and on which ships are actually where. Keep strictly to the ships, positions and times the game gives you.",
    ],
  },
};
