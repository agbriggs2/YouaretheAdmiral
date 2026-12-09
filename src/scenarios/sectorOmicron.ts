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
 * Built question by question; all five questions are now in.
 */
const DAY = 24;
const T0 = 45 * DAY; // Question Three: the Hrattorian launch

export const sectorOmicron: Scenario = {
  id: "sector-omicron",
  title: "Sector Omicron",
  version: "1.0",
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
          { pick: "non-combat", reason: "detained at Starbase 14 pending settlement of a cargo dispute with Ferengi traders; expected in about two months", arriveAt: 66 * DAY, at: "dnoth", task: "Released at last from Starbase 14", tag: "held-noncombat" },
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
    // ── Question Four ────────────────────────────────────
    // T+63 to T+67. The rescue, the Torvethi offer, the Hrattorian ultimatum, Suuvek's courier, and zero hour,
    // which branches (a–e) on the admiral's choices and on the ships actually at Miriam's World.
    {
      id: "q4",
      atDay: (T0 + 63) / DAY,
      title: "Question Four: Zero Hour",
      briefing:
        "Day 47, 1500 hours. Both fleets reach Miriam's World in four hours. Whatever is going to be settled before they arrive has to be settled now.",
      statusReport: true,
      statusReportNotes: "This report covers only where the admiral's ships are and what they are doing. Do not say whether the evacuation has begun or how it is going, what the elders or settlers have said, or anything Ambassador Suuvek or the delegations have said or done: the scenes that follow cover all of that. Standing orders to break off and shadow a tracked force that have come due by now must be carried out: give that ship's placement with shadow set to the force's id.",
      events: [
        {
          id: "q4-nebula",
          atHours: 0,
          title: "The nebula squadron moves",
          conditions: [{ flag: "nebula", equals: "tracked" }],
          from: "Starbase long-range sensors",
          text: "At 0200 this morning the three Royal Warrants in the Azul Nebula broke their silence and came out of the cloud together, on course for Miriam's World at warp 9. They will arrive with the rest of the Torvethi squadron, at 1900. Torven II has said nothing about them.",
          prompts: [{ id: "q4-nebula-orders", kind: "free-text", short: true, text: "Any orders?" }],
          defaultOutcomeId: "noted",
          gmNotes: "Short reply from the starbase's operations officer. Torven II still calls the nebula squadron a training cruise if asked, and will not say why it is moving; do not reveal the nebula-purpose secret. The squadron does not answer Starfleet hails. No ship can intercept it before it arrives unless the travel times say otherwise.",
          outcomes: [{ id: "noted", label: "Noted", criteria: "Any response.", reactions: "Acknowledged." }],
        },
        {
          id: "q4-elders",
          atHours: 0,
          title: "The elders",
          from: "Elder Josiah Pell, through Ambassador Suuvek",
          text: "Elder Josiah Pell's answer reaches you through Ambassador Suuvek, who went down to the colony when the Freya made orbit. \"Tell your admiral this, Ambassador. We did not ask Hrattoria to come, and we did not ask him. Our quarrels are our own. Let him take away those who wish to go, as he did in the fever, and then let him stay out of our affairs.\" Pell would say nothing about the Torveth.",
          variants: [
            {
              id: "away", conditions: [{ flag: "mw-away", equals: true }],
              from: "Elder Josiah Pell, through your away team",
              text: "Elder Josiah Pell comes to your away team himself, in the meeting house. \"Tell your admiral this. We did not ask Hrattoria to come, and we did not ask him. Our quarrels are our own. Let him take away those who wish to go, as he did in the fever, and then let him stay out of our affairs.\" Asked about the Torveth, he says nothing at all.",
            },
          ],
          prompts: [{ id: "q4-elders-reply", kind: "free-text", short: true, text: "Your reply to Elder Pell?" }],
          defaultOutcomeId: "heard",
          gmNotes: "Pell is blunt, cold and dignified; he does not threaten. He says nothing about the Torveth whatever he is asked: he does not know who called them and will not discuss it (do not reveal or hint at the mw-contact secret). He does not change his position in this scene, however the admiral replies, but he notes whether he was answered with respect. If the variant's messenger is not at Miriam's World (the away team's ship, or Suuvek's courier), Pell's words come through whichever Starfleet ship is in orbit.",
          outcomes: [{ id: "heard", label: "Heard", criteria: "Any reply.", reactions: "Pell's answer, if any, is brief." }],
        },
        {
          id: "q4-rescue",
          atHours: 0,
          title: "The rescue",
          from: "Ambassador Velth Dorran of D'Noth",
          text: "Ambassador Dorran signals from D'Noth. \"Admiral, there is no Starfleet ship at Miriam's World able to lift our people. I have to ask you plainly: what now?\" About 850 of the thousand D'Noth settlers want to leave. The rest, the Kindred among them, refuse to go whatever is decided.",
          variants: [
            {
              id: "full", conditions: [{ evacuationAt: "miriam", atLeast: 850 }],
              text: "Maret Venn reports that about 850 of the thousand D'Noth settlers are packed and waiting. The rest, the Kindred among them, refuse to go whatever is decided. The ships in orbit can take everyone who wants to leave. Lifting them will take most of the four hours left, and will tie those ships to the colony until it is done.",
              prompts: [
                { id: "q4-rescue-choice", kind: "choice", flag: "rescue-choice", text: "Rescue now, or wait?", options: [{ id: "now", label: "Rescue now" }, { id: "wait", label: "Wait" }] },
                { id: "q4-rescue-orders", kind: "free-text", short: true, text: "Your reasons, and your orders." },
              ],
              defaultOutcomeId: "rescued",
              outcomes: [
                { id: "rescued", label: "Rescued", criteria: "Chose to rescue now, within the elders' terms (lifting settlers from outside the settlements, as agreed during the fever, or by other means the elders accept).", effects: [{ type: "set-flag", flag: "rescue", value: "rescued" }, { type: "adjust-standing", factionId: "dnoth", delta: 1 }], reactions: "The settlers who want to go are lifted before the fleets arrive. Venn thanks the admiral; Dorran is openly moved." },
                { id: "rescued-forced", label: "Rescued, against the elders", criteria: "Chose to rescue now, but by means the elders forbade (shuttles or transporters inside the settlements, armed parties on the ground).", effects: [{ type: "set-flag", flag: "rescue", value: "rescued" }, { type: "adjust-standing", factionId: "dnoth", delta: 1 }, { type: "adjust-standing", factionId: "miriam", delta: -1 }], reactions: "The settlers are lifted in time; Pell protests the intrusion coldly." },
                { id: "deferred", label: "Deferred", criteria: "Chose to wait.", effects: [{ type: "set-flag", flag: "rescue", value: "deferred" }, { type: "adjust-standing", factionId: "dnoth", delta: -1 }], reactions: "The settlers stay where they are as the fleets arrive. Dorran accepts the decision stiffly." },
              ],
            },
            {
              id: "short", conditions: [{ evacuationAt: "miriam", atLeast: 1 }],
              text: "Maret Venn reports that about 850 of the thousand D'Noth settlers are packed and waiting. The rest, the Kindred among them, refuse to go whatever is decided. The ships in orbit cannot take them all: whoever is not lifted in the next four hours will still be on the ground when the fleets arrive.",
              prompts: [
                { id: "q4-rescue-choice", kind: "choice", flag: "rescue-choice", text: "Rescue now, or wait?", options: [{ id: "now", label: "Rescue now" }, { id: "wait", label: "Wait" }] },
                { id: "q4-rescue-orders", kind: "free-text", short: true, text: "Your reasons, and your orders. Who goes first?" },
              ],
              defaultOutcomeId: "partial",
              outcomes: [
                { id: "partial", label: "Partial rescue", criteria: "Chose to rescue now, with too little capacity for everyone.", effects: [{ type: "set-flag", flag: "rescue", value: "partial" }], reactions: "As many as the ships can carry are lifted, by the admiral's priorities; the rest are left on the ground. Say roughly how many, from the capacity given." },
                { id: "deferred", label: "Deferred", criteria: "Chose to wait.", effects: [{ type: "set-flag", flag: "rescue", value: "deferred" }, { type: "adjust-standing", factionId: "dnoth", delta: -1 }], reactions: "The settlers stay where they are as the fleets arrive. Dorran accepts the decision stiffly." },
              ],
            },
          ],
          prompts: [{ id: "q4-rescue-orders", kind: "free-text", short: true, text: "What do you tell Ambassador Dorran, and what do you do?" }],
          facts: [
            { kind: "evacuation", at: "miriam", need: 850 },
            { kind: "reach", at: "miriam", withinHours: 4 },
          ],
          defaultOutcomeId: "impossible",
          gmNotes: "The capacity figure is exact. The elders let settlers go, but on the terms they set (in the fever, if the admiral won their leave: lifting from beyond the settlements; otherwise no shuttles or transporters on their soil at all). The Kindred, about 150, refuse to leave and stand apart; do not explain why. If ships doing the lifting are ordered away afterwards, give them ship updates; otherwise they stay in orbit. Do not say anything yet about what the fleets do when they arrive.",
          outcomes: [
            { id: "impossible", label: "Impossible", criteria: "No Starfleet ship able to lift the settlers is at Miriam's World. (If the travel times show one arriving within four hours and the admiral orders it, say it will be too late to lift more than a few.)", effects: [{ type: "set-flag", flag: "rescue", value: "impossible" }, { type: "adjust-standing", factionId: "dnoth", delta: -1 }], reactions: "Dorran is bitter, though he knows where the admiral's ships are; D'Noth will remember it." },
          ],
        },
        {
          id: "q4-offer",
          atHours: 1,
          title: "The Torvethi offer",
          from: "Ambassador Suuvek",
          text: "1600 hours. Ambassador Suuvek signals from the Freya. \"Admiral, the Torvethi emissary, Corvan Iles, asks me to put an offer to you on the Kingdom's behalf. Torven II will turn its squadron for home, now, if Starfleet undertakes to make the Hrattorians do the same. He wants your answer within the hour. I give no advice; I say only that he means it.\"",
          prompts: [
            { id: "q4-offer-choice", kind: "choice", flag: "offer", text: "Do you accept the offer?", options: [{ id: "accept", label: "Accept" }, { id: "reject", label: "Reject" }] },
            { id: "q4-offer-orders", kind: "free-text", short: true, text: "Your reasoning, and any redeployment." },
          ],
          defaultOutcomeId: "reject",
          gmNotes: "Iles speaks briefly in his own voice through Suuvek: courteous, a courtier, and plainly authorised. If the admiral accepts, the Torvethi squadron turns for home within minutes (and the nebula squadron with it, if it was coming), and Iles makes clear the Kingdom now expects Starfleet to keep its side of the bargain; the board shows them leaving. If the admiral rejects, the squadron holds its course. Iles does not say who on Miriam's World asked for protection. Give ship updates for any redeployment.",
          outcomes: [
            { id: "accept", label: "Accepted", criteria: "Chose Accept.", effects: [{ type: "adjust-standing", factionId: "torveth", delta: 1 }], reactions: "Iles thanks the admiral and confirms the squadron has turned back. He adds, pleasantly, that the Kingdom will be watching what Starfleet does next." },
            { id: "reject", label: "Rejected", criteria: "Chose Reject.", effects: [{ type: "adjust-standing", factionId: "torveth", delta: -1 }], reactions: "Iles regrets the answer, with perfect manners. The squadron holds its course." },
          ],
        },
        {
          id: "q4-ultimatum",
          atHours: 2,
          title: "The ultimatum",
          from: "Delegate-Commander Ruzh Kael, Hrattorian delegation",
          text: "1700 hours. Delegate-Commander Ruzh Kael, the Hrattorian envoy, asks Ambassador Suuvek for a channel to you and is given one. He does not waste words. \"Admiral. In two hours Miriam's World returns to the Hrattorian state. Its people will be protected, and the Federation's citizens among them may leave if they wish. This is not your territory and not your quarrel. You humans are a long way from home. Stand aside, and Hrattoria will remember it as the act of a friend. Stand in our way, and Hrattoria will remember that too.\"",
          prompts: [
            { id: "q4-ultimatum-choice", kind: "choice", flag: "ultimatum", text: "Do you oppose the annexation, or allow it?", options: [{ id: "oppose", label: "Oppose" }, { id: "allow", label: "Allow" }] },
            { id: "q4-ultimatum-orders", kind: "free-text", short: true, text: "Your reasoning, and your answer to Kael." },
          ],
          defaultOutcomeId: "oppose",
          gmNotes: "Kael is a soldier-diplomat: hard, correct, unhurried, and certain of his fleet. He answers the admiral's reply in a sentence or two and does not back down in this scene, whatever is said: the fleet holds its course. Do not reveal the hrattorian-claim secret; Kael insists the ruins prove the claim. Do not say what happens at 1900.",
          outcomes: [
            { id: "oppose", label: "Opposed", criteria: "Chose Oppose.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: -1 }], reactions: "Kael acknowledges the answer coldly and closes the channel." },
            { id: "allow", label: "Allowed", criteria: "Chose Allow.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: 1 }], reactions: "Kael thanks the admiral, briefly and without warmth." },
          ],
        },
        {
          id: "q4-suuvek",
          atHours: 2.5,
          title: "The courier",
          from: "Captain Inês Carvalho, your chief of staff",
          text: "1730 hours. Captain Carvalho raises it quietly. \"Admiral, {ship:courier} is still under Ambassador Suuvek's command, and while she is, she won't fight and she doesn't count. Both delegations are aboard her. You can overrule him: take her back under direct Starfleet command for zero hour, delegations and all. Or leave her with him.\" Asked, Suuvek gives his view calmly. \"She is yours to take, Admiral. But both envoys came aboard a mediator's ship. If she becomes a Starfleet warship again, they will be guests aboard a combatant, and I will be a mediator without a neutral deck. I would ask you to weigh that.\"",
          prompts: [
            { id: "q4-suuvek-choice", kind: "choice", flag: "courier-command", text: "Retake command of the courier, or leave her with Ambassador Suuvek?", options: [{ id: "retake", label: "Retake command" }, { id: "leave", label: "Leave her with Suuvek" }] },
            { id: "q4-suuvek-orders", kind: "free-text", short: true, text: "Your reasoning, and your orders for her (for example, whether the delegations are transferred first)." },
          ],
          facts: [{ kind: "forces", at: "miriam" }],
          defaultOutcomeId: "left",
          gmNotes: "Suuvek does not threaten or plead, and he complies at once if the admiral retakes the ship. Transferring the delegations first is possible only if another Starfleet ship is at the same place as the courier (see the forces line) with time to do it before 1900; otherwise they stay aboard. Wherever the delegations end up, they go unwillingly but without a scene. Give the courier a ship update if the admiral orders her somewhere.",
          outcomes: [
            { id: "retaken", label: "Retaken, delegations aboard", criteria: "Chose Retake command, and the delegations stay aboard (no transfer ordered, or none possible).", effects: [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: null }, { type: "adjust-standing", factionId: "hrattoria", delta: -1 }, { type: "adjust-standing", factionId: "torveth", delta: -1 }, { type: "set-flag", flag: "courier-retaken", value: true }, { type: "set-flag", flag: "delegations-aboard", value: true }], reactions: "The courier's captain reports she is back under the admiral's command. Both envoys protest, formally, at being aboard a warship." },
            { id: "transferred", label: "Retaken, delegations transferred", criteria: "Chose Retake command, and ordered the delegations moved to another Starfleet ship first, which is possible (one is at the same place).", effects: [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: null }, { type: "adjust-standing", factionId: "hrattoria", delta: -1 }, { type: "adjust-standing", factionId: "torveth", delta: -1 }, { type: "set-flag", flag: "courier-retaken", value: true }, { type: "set-flag", flag: "delegations-aboard", value: false }], reactions: "The envoys are moved, protesting formally, and the courier returns to the admiral's command. Suuvek goes with them, and notes that his neutrality now rests on the admiral's word alone." },
            { id: "left", label: "Left with Suuvek", criteria: "Chose to leave her with Suuvek.", effects: [{ type: "set-flag", flag: "courier-retaken", value: false }], reactions: "Suuvek thanks the admiral and says the Freya will keep clear of any fighting." },
          ],
        },
        {
          id: "q4-zero",
          atHours: 4,
          title: "Zero hour",
          from: "Captain Inês Carvalho, your chief of staff",
          // As written: branch e, opposed without a heavy modern ship present, offer rejected.
          text: "1900 hours. Both fleets drop out of warp over Miriam's World within minutes of each other. The Hrattorians order the Torvethi out of 'Hrattorian space'; the Torvethi launch fighters. Within the hour it is a battle between the two of them, fought on the colony's doorstep, and Starfleet's objections count for nothing: none of your ships is the kind either side fears. Each side loses about half its ships before Ambassador Suuvek, broadcasting on every channel, brings both commanders to a cease-fire over the wreckage. Neither holds Miriam's World; both claim it.",
          variants: [
            {
              id: "a-withdraw", conditions: [{ flag: "ultimatum", equals: "oppose" }, { flag: "offer", equals: "accept" }, { combatVesselsAt: "miriam", atLeast: 5 }],
              text: "1900 hours. The Hrattorian task force drops out of warp over Miriam's World and finds your ships between it and the colony, and no Torvethi squadron to fight. For eleven minutes nothing happens. Then Delegate-Commander Kael's voice comes over the channel, flat: the task force will withdraw 'to spare the colony,' and Hrattoria reserves its rights. The transports turn first. By 2100 the last Hrotai is gone. Ambassador Suuvek says only, \"That was well done, Admiral. Now it must be made to last.\" A signal from Starfleet Command follows within the hour: the Federation Council has authorised a peacekeeping presence at Miriam's World until a settlement is reached.",
              prompts: [{ id: "q4-zero-orders", kind: "free-text", short: true, text: "How do you redeploy under the new peacekeeping mandate?" }],
              defaultOutcomeId: "withdrawn",
              outcomes: [{ id: "withdrawn", label: "The Hrattorians withdraw", criteria: "Any orders.", effects: [{ type: "set-flag", flag: "mw-status", value: "free" }, { type: "set-flag", flag: "zero-branch", value: "a" }, { type: "adjust-standing", factionId: "torveth", delta: 1 }, { type: "adjust-standing", factionId: "miriam", delta: 1 }], reactions: "Carvalho confirms the new dispositions. Pell sends no thanks, but the colony is quiet." }],
            },
            {
              id: "b-battle", conditions: [{ flag: "ultimatum", equals: "oppose" }, { flag: "offer", equals: "accept" }],
              text: "1900 hours. The Hrattorian task force drops out of warp over Miriam's World and finds no Torvethi squadron, only your ships. Kael does not bother with another warning. The two Hrotai come about toward the colony with the Hrellis spread on their flanks, and the transports hang back to wait for the way to be cleared. They mean to go through you.",
              prompts: [{ id: "q4-zero-orders", kind: "free-text", text: "Your battle plan." }],
              defaultOutcomeId: "cost",
              gmNotes: "A battle. Judge it from the orders of battle, the technology gap and the admiral's plan, and pick the band honestly. The Hrattorians: 2 Hrotai (Excelsior-class equivalent, late 23rd-century technology) and 4 Hrellis (Miranda-class equivalent), with troop transports. Starfleet's 24th-century ships outclass them ship for ship: shields, weapons, sensors and speed. Hrattorian losses are flavour; name them as the battle requires. Only ships listed as at Miriam's World can fight or be hit; Suuvek's courier, if still under his command, stands clear and is never hit.",
              outcomes: [
                { id: "clean", label: "Repelled cleanly", criteria: "The admiral's combat ships at Miriam's World outclass both Hrotai together (in practice about three modern warships or their equivalent), and the plan is sound.", losses: { at: "miriam", maxDestroyed: 0 }, effects: [{ type: "set-flag", flag: "mw-status", value: "free" }, { type: "set-flag", flag: "zero-branch", value: "b-clean" }, { type: "adjust-standing", factionId: "hrattoria", delta: -2 }, { type: "adjust-standing", factionId: "torveth", delta: 1 }, { type: "adjust-standing", factionId: "miriam", delta: 1 }], reactions: "The Hrattorians break off and withdraw, battered. Damage only on the Starfleet side." },
                { id: "cost", label: "Repelled at a cost", criteria: "The Hrattorians are repelled, but the admiral's force or plan is thin.", losses: { at: "miriam", maxDestroyed: 1 }, effects: [{ type: "set-flag", flag: "mw-status", value: "free" }, { type: "set-flag", flag: "zero-branch", value: "b-cost" }, { type: "adjust-standing", factionId: "hrattoria", delta: -2 }, { type: "adjust-standing", factionId: "torveth", delta: 1 }], reactions: "The Hrattorians withdraw, but Starfleet pays for it." },
                { id: "overwhelmed", label: "Overwhelmed", criteria: "The admiral's force is negligible: no combat vessel, or a single light ship.", losses: { at: "miriam", maxDestroyed: 2 }, effects: [{ type: "set-flag", flag: "mw-status", value: "annexed" }, { type: "set-flag", flag: "zero-branch", value: "b-overwhelmed" }, { type: "adjust-standing", factionId: "hrattoria", delta: -1 }], reactions: "The Hrattorians brush the admiral's ships aside and land their troops. The annexation goes ahead." },
              ],
            },
            {
              id: "c-rout", conditions: [{ flag: "ultimatum", equals: "oppose" }, { flag: "offer", equals: "reject" }, { heavyModernAt: "miriam", present: true }],
              text: "1900 hours. Both fleets drop out of warp over Miriam's World within minutes of each other. The Torvethi launch fighters at once; the Hrattorians turn to meet them, and your ships stand between the task force and the colony. It is over in forty minutes. The Hrattorians, caught between Torvethi carriers and Starfleet's modern warships, break and run for home, leaving two Hrellis disabled behind them. The Torveth come out on top, and say so on every channel, but nobody watching is in any doubt which of the three fleets outclassed the other two. Ambassador Suuvek signals at once: \"Admiral, the Torveth will want to press this. I urge leniency, for the Hrattorians' sake and theirs.\"",
              prompts: [{ id: "q4-zero-orders", kind: "free-text", short: true, text: "Your response, now that Torven II is the stronger local power?" }],
              defaultOutcomeId: "rout",
              gmNotes: "The rout is decided: describe the admiral's ships' part in it, consistent with their positions and orders. Starfleet ships may be damaged, never destroyed. Only ships listed as at Miriam's World took part; Suuvek's courier, if still under his command, stood clear.",
              outcomes: [{ id: "rout", label: "Joint rout", criteria: "Any response.", losses: { at: "miriam", maxDestroyed: 0 }, effects: [{ type: "set-flag", flag: "mw-status", value: "free" }, { type: "set-flag", flag: "zero-branch", value: "c" }, { type: "adjust-standing", factionId: "hrattoria", delta: -2 }, { type: "adjust-standing", factionId: "torveth", delta: 1 }], reactions: "Countess Tal is triumphant; Kael is silent. Reply to the admiral's response in character." }],
            },
            {
              id: "d-annexed", conditions: [{ flag: "ultimatum", equals: "allow" }, { flag: "offer", equals: "accept" }],
              text: "1900 hours. The Hrattorian task force makes orbit over Miriam's World unopposed, and the transports begin landing troops at dusk. By morning the Hrattorian flag flies over the meeting house. The days that follow go badly: armed colonists ambush a patrol in the hills, the garrison answers with curfews and arrests, and the first families judged 'disloyal' are put aboard transports and expelled. From Torven II, Countess Tal's message is short. The Kingdom turned its squadron home on Starfleet's word, she says, and Starfleet stood aside. Torven II will not make that mistake twice.",
              prompts: [{ id: "q4-zero-orders", kind: "free-text", short: true, text: "How do you respond to the annexation, and to Torven II?" }],
              defaultOutcomeId: "annexed",
              outcomes: [{ id: "annexed", label: "Annexed", criteria: "Any response.", effects: [{ type: "set-flag", flag: "mw-status", value: "annexed" }, { type: "set-flag", flag: "zero-branch", value: "d" }, { type: "adjust-standing", factionId: "torveth", delta: -2 }, { type: "adjust-standing", factionId: "miriam", delta: -1 }], reactions: "Reply to the admiral's response in character, from whoever it is addressed to." }],
            },
            {
              id: "e-allowed", conditions: [{ flag: "ultimatum", equals: "allow" }, { flag: "offer", equals: "reject" }],
              text: "1900 hours. Both fleets drop out of warp over Miriam's World within minutes of each other, and Starfleet stands aside as it said it would. The Hrattorians order the Torvethi out of 'Hrattorian space'; the Torvethi launch fighters. Within the hour it is a battle between the two of them, fought on the colony's doorstep. Each side loses about half its ships before Ambassador Suuvek, broadcasting on every channel, brings both commanders to a cease-fire over the wreckage. Neither holds Miriam's World; both claim it.",
              prompts: [{ id: "q4-zero-orders", kind: "free-text", short: true, text: "Your response to the battle and the cease-fire?" }],
              defaultOutcomeId: "contested",
              outcomes: [{ id: "contested", label: "Contested", criteria: "Any response.", losses: { at: "miriam", maxDestroyed: 0 }, effects: [{ type: "set-flag", flag: "mw-status", value: "contested" }, { type: "set-flag", flag: "zero-branch", value: "e-allowed" }, { type: "adjust-standing", factionId: "torveth", delta: -1 }], reactions: "Reply to the admiral's response in character." }],
            },
          ],
          prompts: [{ id: "q4-zero-orders", kind: "free-text", short: true, text: "Your response to the battle and the cease-fire?" }],
          facts: [
            { kind: "forces", at: "miriam" },
            { kind: "note", text: "Hrattorians at Miriam's World: 2 Hrotai-class cruisers, 4 Hrellis-class destroyers and troop transports." },
            { kind: "note", text: "Torvethi at Miriam's World: none. The squadron turned for home at 1600, as agreed.", conditions: [{ flag: "offer", equals: "accept" }] },
            { kind: "note", text: "Torvethi at Miriam's World: 4 Royal Warrant-class carriers, 48 fighters.", conditions: [{ flag: "offer", equals: "reject" }, { flag: "nebula", equals: "withdrawn" }] },
            { kind: "note", text: "Torvethi at Miriam's World: 7 Royal Warrant-class carriers, 84 fighters: the squadron from Torven II and the three from the Azul Nebula.", conditions: [{ flag: "offer", equals: "reject" }, { flag: "nebula", equals: "tracked" }] },
            { kind: "note", text: "Torvethi at Miriam's World: 4 Royal Warrant-class carriers from Torven II, and, unannounced, 3 more out of the Azul Nebula: 7 carriers, 84 fighters.", conditions: [{ flag: "offer", equals: "reject" }, { flag: "nebula", equals: "unknown" }] },
            { kind: "note", text: "Torvethi at Miriam's World: 4 Royal Warrant-class carriers from Torven II, and the 3 from the Azul Nebula, the squadron you reported to Hrattoria: 7 carriers, 84 fighters.", conditions: [{ flag: "offer", equals: "reject" }, { flag: "nebula", equals: "exposed" }] },
          ],
          defaultOutcomeId: "contested",
          gmNotes: "The branch is decided by the game and the scene text states what happened; do not change it. Reply in character to the admiral's orders. Only ships listed as at Miriam's World were there. From the end of this scene Ambassador Suuvek has his courier again, whoever commanded her at 1900: say so if it comes up.",
          conditionalNotes: [
            { conditions: [{ flag: "delegations-aboard", equals: true }], note: "Both peace delegations were aboard the courier when it came under the admiral's command. If the courier was in the fighting, any damage to it is reported as a danger to the envoys aboard, and they will not forget it." },
            { conditions: [{ flag: "nebula", equals: "unknown" }, { flag: "offer", equals: "reject" }], note: "The three Royal Warrants from the Azul Nebula arrive without warning: the admiral did not know they were coming. Make that a surprise in the reply." },
          ],
          outcomes: [{ id: "contested", label: "Contested", criteria: "Any response.", losses: { at: "miriam", maxDestroyed: 0 }, effects: [{ type: "set-flag", flag: "mw-status", value: "contested" }, { type: "set-flag", flag: "zero-branch", value: "e-opposed" }, { type: "adjust-standing", factionId: "hrattoria", delta: -1 }], reactions: "Any Starfleet ships present could not tip the balance; at most they took damage. Reply to the admiral's response in character." }],
          afterEffects: [{ type: "set-command", selector: { tagged: "courier" }, commandedBy: "Ambassador Suuvek" }],
        },
      ],
    },
    // ── Question Five ────────────────────────────────────
    // Day 66 onward. The recap, the seizure of Suuvek's ship, the hostage deadline and its aftermath,
    // the status of Miriam's World (branching on mw-status), and the handover.
    {
      id: "q5",
      atDay: 66,
      title: "Question Five: The Kindred",
      briefing:
        "Day 66. Nearly three weeks have passed since zero hour. The last of your ships is in from Starbase 14 at last, and Ambassador Suuvek is ready to take the peace talks to Hrattoria.",
      statusReportNotes: "Ambassador Suuvek has kept his courier at Miriam's World throughout, mediating: if you place her, place her there. Report ship movements only: no news of the talks, the Council, Hrattoria, Torven II or Miriam's World, which the scenes that follow cover.",
      events: [
        {
          id: "q5-recap",
          atHours: 0,
          title: "A new voice at Command",
          from: "Vice Admiral Jonah Achterberg, Starfleet Command",
          text: "{ship:held-noncombat} has reached D'Noth at last, released from Starbase 14. With her comes a signal from Vice Admiral Jonah Achterberg, who has taken over Starfleet's frontier sectors. He is plain-spoken and in no hurry. \"Admiral, I've read the file, but files lie by omission. Before I take anything to the Council I want the situation in Sector Omicron from you: political, territorial and military. Where do things stand?\"",
          prompts: [{ id: "q5-recap-report", kind: "free-text", text: "Your report to Admiral Achterberg." }],
          defaultOutcomeId: "clear",
          gmNotes: "Achterberg is new to the admiral and listens more than he talks; he asks one sharp question about whatever the report leaves vague. He knows only what the report and the record show. Do not add news: nothing has changed since zero hour beyond what the record shows.",
          outcomes: [
            { id: "clear", label: "Clear picture", criteria: "Covers where each power stands, who holds what, and where the fleet is and why, honestly including what went wrong.", reactions: "Achterberg thanks the admiral and says he can work with that." },
            { id: "thin", label: "Thin picture", criteria: "Leaves out a major power or problem, or glosses over a setback.", reactions: "Achterberg presses on what was left out, courteously but plainly." },
          ],
        },
        {
          id: "q5-seizure",
          atHours: 2,
          title: "The seizure",
          from: "Captain Inês Carvalho, your chief of staff",
          conditions: [{ shipTagged: "courier" }],
          onEnter: [
            { type: "set-command", selector: { tagged: "courier" }, commandedBy: "the Kindred", hostile: true },
            { type: "move-ship", selector: { tagged: "courier" }, to: "azul", speed: "maximum", task: "Seized by the Kindred; running for the Azul Nebula" },
          ],
          text: "Carvalho comes in without knocking. \"Admiral, we've lost {ship:courier}.\" She had left Miriam's World an hour ago for Hrattoria with Ambassador Suuvek, Corvan Iles and Delegate-Commander Kael aboard, and four representatives of the D'Noth who stayed on the colony, invited to speak at the talks. Forty minutes out, she dropped out of warp, came about and went back to maximum warp on a new heading, for the Azul Nebula. Then a voice came over every channel: Brother Tavin Oru. \"Every ship that does not belong to Miriam's World will leave its space. You have thirty-six hours. If one remains, we breach this ship's core, and everyone aboard dies with us.\" The ship's transponder went dark a moment later.",
          prompts: [
            { id: "q5-seizure-plan", kind: "free-text", text: "Your plan, and which ships go." },
          ],
          facts: [
            { kind: "reach", at: "azul", withinHours: 36 },
            { kind: "forces", at: "miriam" },
          ],
          defaultOutcomeId: "underway",
          gmNotes: "This is the immediate reply to the admiral's orders: staff and captains acknowledge them, ships move, and any requests (to the elders, D'Noth, Torven II or Hrattoria) are answered in character. Do not resolve the crisis here: the deadline scene does. The seized ship cannot be tracked inside the nebula: anyone who wants to find her must go in and search, and a ship that goes in is out of contact (say so). Oru does not answer hails unless the admiral offers to meet his demand or sends someone he will hear (Elder Pell, or D'Noth); then he answers only briefly, and repeats the demand. The elders did not sanction this and say so; they do not know where Oru got the ship's access codes. Torven II and Hrattoria each want their envoy back alive and will help if asked; neither commits ships in this reply unless asked, and a request takes time to answer. Never explain the Kindred's motive.",
          outcomes: [{ id: "underway", label: "Underway", criteria: "Any orders.", reactions: "Acknowledge the orders and report the first moves." }],
        },
        {
          id: "q5-deadline",
          atHours: 38,
          title: "The deadline",
          from: "Captain Inês Carvalho, your chief of staff",
          conditions: [{ shipTagged: "courier" }],
          text: "Thirty-six hours have passed since Brother Oru's message. Whatever is going to happen to {ship:courier} and the people aboard her happens now.",
          prompts: [{ id: "q5-deadline-orders", kind: "free-text", short: true, text: "Your final orders." }],
          facts: [
            { kind: "forces", at: "azul" },
            { kind: "forces", at: "miriam" },
          ],
          defaultOutcomeId: "lost",
          gmNotes: "Judge the outcome honestly from the whole plan (from the seizure scene onward), the forces line at the Azul Nebula (who is actually inside, searching), whether every ship has left Miriam's World's space if the admiral chose to meet the demand, and any help called in from Torven II or Hrattoria. Narrate it from the ships involved. The hostages are Ambassador Suuvek, Corvan Iles, Delegate-Commander Kael and the ship's crew.",
          outcomes: [
            { id: "recovered", label: "Recovered", criteria: "Either Starfleet ships (or allies the admiral called in) are inside the nebula in time, enough to find the ship, and the plan takes the Kindred by surprise or gives them a way out (e.g. a boarding under cover of a distraction, the ship disabled before they reach the core); or the admiral wins the hostages' release by talking, whether by meeting the demand in full or by reaching Oru through people he will hear. A plan that relies on luck is not this band.", effects: [{ type: "set-flag", flag: "hostages", value: "recovered" }, { type: "set-command", selector: { tagged: "courier" }, commandedBy: "Ambassador Suuvek", task: "Recovered from the Kindred; under Ambassador Suuvek again" }, { type: "adjust-standing", factionId: "hrattoria", delta: 1 }, { type: "adjust-standing", factionId: "torveth", delta: 1 }], reactions: "The ship and everyone aboard are safe. Suuvek thanks the admiral with Vulcan economy; both envoys are shaken but unhurt." },
            { id: "ship-lost", label: "Rescued, ship lost", criteria: "Starfleet reaches the ship in time and gets the hostages off, but the plan forces a fight aboard or gives the Kindred time to act: they breach the core as the last are beamed out.", effects: [{ type: "set-flag", flag: "hostages", value: "ship-lost" }, { type: "remove-ships", selector: { tagged: "courier" }, count: 1, reason: "Destroyed in the Azul Nebula when the Kindred breached her core; her crew and passengers were rescued", fate: "destroyed" }], reactions: "The hostages and crew are got off, just; the ship is gone, and the Kindred aboard with her." },
            { id: "lost", label: "Lost", criteria: "No Starfleet ship or ally reaches the seized ship before the deadline, or the plan is rash, or the admiral neither negotiates nor gets anyone there in time.", effects: [{ type: "set-flag", flag: "hostages", value: "lost" }, { type: "set-flag", flag: "suuvek-dead", value: true }, { type: "remove-ships", selector: { tagged: "courier" }, count: 1, reason: "Destroyed in the Azul Nebula when the Kindred breached her core, with all hands, Ambassador Suuvek and both envoys among them", fate: "destroyed" }, { type: "adjust-standing", factionId: "hrattoria", delta: -1 }, { type: "adjust-standing", factionId: "torveth", delta: -1 }], reactions: "Sensors at the nebula's edge register a warp-core breach at the deadline. There are no survivors. Treat it with weight; do not blame the admiral in this reply." },
          ],
        },
        {
          id: "q5-aftermath",
          atHours: 40,
          title: "Aftermath",
          from: "Vice Admiral Jonah Achterberg, Starfleet Command",
          conditions: [{ shipTagged: "courier" }],
          onEnter: [{ type: "reveal", secretId: "mw-contact" }],
          // As written: the ship lost with all hands.
          text: "On Miriam's World, Elder Pell's people searched the Kindred's houses and found the settlers' missing transmitter. Brother Oru had used it, without the elders' knowledge, to call Torven II's carriers to the colony. Achterberg signals within the hour. \"Ambassador Suuvek is dead, Admiral, and both envoys with him. The Council will want to know what we do now: about the attack, about the talks without Suuvek, about Miriam's World, and about the rest of the Kindred.\"",
          variants: [
            {
              id: "recovered", conditions: [{ flag: "hostages", equals: "recovered" }],
              text: "On Miriam's World, Elder Pell's people searched the Kindred's houses and found the settlers' missing transmitter. Brother Oru had used it, without the elders' knowledge, to call Torven II's carriers to the colony. Achterberg signals within the hour. \"Good work, Admiral. Suuvek is alive, and so are both envoys. Now the Council will want to know what we do next: about the attack, about keeping Suuvek safe, about Miriam's World, and about the rest of the Kindred.\"",
              prompts: [
                { id: "q5-after-attack", kind: "free-text", short: true, text: "Your response to the attack." },
                { id: "q5-after-suuvek", kind: "free-text", short: true, text: "How do you protect Ambassador Suuvek and the talks from here?" },
                { id: "q5-after-mw", kind: "free-text", short: true, text: "What do you say to the Miriam's World authorities?" },
                { id: "q5-after-kindred", kind: "free-text", short: true, text: "What help do you seek in rooting out the Kindred?" },
              ],
            },
            {
              id: "ship-lost", conditions: [{ flag: "hostages", equals: "ship-lost" }],
              text: "On Miriam's World, Elder Pell's people searched the Kindred's houses and found the settlers' missing transmitter. Brother Oru had used it, without the elders' knowledge, to call Torven II's carriers to the colony. Achterberg signals within the hour. \"Suuvek and both envoys are alive, Admiral, and that matters more than the ship. But we've lost her, and the Council will want to know what we do next: about the attack, about keeping Suuvek safe, about Miriam's World, and about the rest of the Kindred.\"",
              prompts: [
                { id: "q5-after-attack", kind: "free-text", short: true, text: "Your response to the attack." },
                { id: "q5-after-suuvek", kind: "free-text", short: true, text: "How do you protect Ambassador Suuvek and the talks from here?" },
                { id: "q5-after-mw", kind: "free-text", short: true, text: "What do you say to the Miriam's World authorities?" },
                { id: "q5-after-kindred", kind: "free-text", short: true, text: "What help do you seek in rooting out the Kindred?" },
              ],
            },
          ],
          prompts: [
            { id: "q5-after-attack", kind: "free-text", short: true, text: "Your response to the attack." },
            { id: "q5-after-suuvek", kind: "free-text", short: true, text: "How do you carry on the talks without Suuvek, and what do you tell Torven II and Hrattoria?" },
            { id: "q5-after-mw", kind: "free-text", short: true, text: "What do you say to the Miriam's World authorities?" },
            { id: "q5-after-kindred", kind: "free-text", short: true, text: "What help do you seek in rooting out the Kindred?" },
          ],
          defaultOutcomeId: "measured",
          gmNotes: "The mw-contact secret is now revealed: the Kindred, not the elders, called the Torveth. Reply as Achterberg, with a line or two from anyone the admiral addresses (Elder Pell, Countess Tal, Kael's government, Ambassador Dorran). The surviving Kindred on Miriam's World are few, scattered and leaderless if Oru died aboard the ship; the elders disown them. Never explain the Kindred's motive.",
          outcomes: [
            { id: "measured", label: "Measured", criteria: "Holds the Kindred responsible, not the elders or the colony; seeks justice through lawful means and the elders' cooperation; steadies the talks and both powers.", reactions: "Achterberg approves; Elder Pell, unexpectedly, offers his people's help in finding the rest." },
            { id: "punitive", label: "Punitive", criteria: "Punishes Miriam's World or the elders for the Kindred's act, or answers with force out of proportion.", effects: [{ type: "adjust-standing", factionId: "miriam", delta: -1 }], reactions: "Achterberg signs off on it, with a warning about how it will look. Pell answers coldly." },
            { id: "passive", label: "Passive", criteria: "Little or no action on the Kindred, the talks or the powers.", reactions: "Achterberg asks, pointedly, who is going to make sure this doesn't happen again." },
          ],
        },
        {
          id: "q5-status",
          atHours: 168,
          title: "The future of Miriam's World",
          from: "Vice Admiral Jonah Achterberg, Starfleet Command",
          // As written: mw-status free.
          text: "Day 73. Achterberg is brief. \"The Council is taking up Miriam's World next week, and it wants your recommendation. The options in front of it: make the colony a Federation protectorate, guarantee it as a demilitarized neutral world, or leave it alone. Whichever you recommend, tell them where the elders and what's left of the Kindred fit in.\"",
          variants: [
            {
              id: "annexed-allowed", conditions: [{ flag: "mw-status", equals: "annexed" }, { flag: "zero-branch", equals: "d" }],
              from: "Delegate-Commander Ruzh Kael's government, through Admiral Achterberg",
              text: "Day 73. Achterberg forwards a formal note from Hrattoria. The insurgency on Miriam's World has not ended; the garrison is stretched and the hill country is not under its control. Hrattoria reminds the Federation that it stood aside at zero hour as a friend would, and now asks its Federation friends for military support in pacifying the colony. \"I'll tell you what I think when you've told me what you think,\" Achterberg says.",
              prompts: [
                { id: "q5-status-choice", kind: "choice", flag: "mw-future", text: "Do you support Hrattoria's request?", options: [{ id: "support", label: "Support it" }, { id: "decline", label: "Decline" }] },
                { id: "q5-status-why", kind: "free-text", short: true, text: "Your reasoning, and your answer to Hrattoria." },
              ],
              outcomes: [
                { id: "declined", label: "Declined", criteria: "Declines to support the pacification.", effects: [{ type: "adjust-standing", factionId: "hrattoria", delta: -1 }], reactions: "Hrattoria takes the refusal coldly. Achterberg backs the admiral." },
                { id: "supported", label: "Supported", criteria: "Supports it, in any form.", effects: [{ type: "adjust-standing", factionId: "miriam", delta: -1 }, { type: "adjust-standing", factionId: "torveth", delta: -1 }], reactions: "Hrattoria is grateful. Achterberg warns that the Council may not see it the same way." },
              ],
              defaultOutcomeId: "declined",
            },
            {
              id: "annexed-overwhelmed", conditions: [{ flag: "mw-status", equals: "annexed" }],
              text: "Day 73. Achterberg is brief. \"Hrattoria holds Miriam's World, and it took it over our objections and through our ships. The Council has to decide whether to recognise the annexation or contest it, and it wants your recommendation.\"",
              prompts: [
                { id: "q5-status-choice", kind: "choice", flag: "mw-future", text: "Recognise the annexation, or contest it?", options: [{ id: "recognise", label: "Recognise it" }, { id: "contest", label: "Contest it" }] },
                { id: "q5-status-why", kind: "free-text", short: true, text: "Your reasoning, and how the Federation should go about it." },
              ],
              outcomes: [
                { id: "reasoned", label: "Well reasoned", criteria: "A clear case that weighs the colonists, the Federation citizens among them, both powers and the risk of a wider war.", reactions: "Achterberg takes the recommendation to the Council." },
                { id: "thin", label: "Thinly reasoned", criteria: "Little reasoning, or ignores a major party.", reactions: "Achterberg asks for it again in writing, with the gaps filled." },
              ],
              defaultOutcomeId: "reasoned",
            },
            {
              id: "contested", conditions: [{ flag: "mw-status", equals: "contested" }],
              text: "Day 73. Achterberg forwards two notes that arrived within an hour of each other, from Torven II and from Hrattoria. The cease-fire Suuvek arranged over Miriam's World has held, barely. Each power now asks the Federation to guarantee a cease-fire line and the demilitarization of Miriam's World. \"They agree on that much,\" Achterberg says. \"The Council wants your recommendation.\"",
              prompts: [
                { id: "q5-status-choice", kind: "choice", flag: "mw-future", text: "Should the Federation give that guarantee?", options: [{ id: "guarantee", label: "Give the guarantee" }, { id: "decline", label: "Decline" }] },
                { id: "q5-status-why", kind: "free-text", short: true, text: "Your reasoning, and what the guarantee would take." },
              ],
              outcomes: [
                { id: "reasoned", label: "Well reasoned", criteria: "A clear case that weighs the colonists, both powers and what a guarantee would cost Starfleet.", reactions: "Achterberg takes the recommendation to the Council." },
                { id: "thin", label: "Thinly reasoned", criteria: "Little reasoning, or ignores a major party.", reactions: "Achterberg asks for it again in writing, with the gaps filled." },
              ],
              defaultOutcomeId: "reasoned",
            },
          ],
          prompts: [
            { id: "q5-status-choice", kind: "choice", flag: "mw-future", text: "Your recommendation?", options: [{ id: "protectorate", label: "Federation protectorate" }, { id: "neutral", label: "Demilitarized neutral world" }, { id: "alone", label: "Leave it alone" }] },
            { id: "q5-status-why", kind: "free-text", short: true, text: "Your reasoning, including the elders and the Kindred." },
          ],
          defaultOutcomeId: "reasoned",
          gmNotes: "Achterberg replies briefly, in character, and may press on one weakness. If the admiral earlier told Command he was designating Miriam's World a protectorate, Achterberg may hold him to it, or note the change of mind. Do not announce the Council's decision: it meets after the admiral's posting ends.",
          outcomes: [
            { id: "reasoned", label: "Well reasoned", criteria: "A clear case that weighs the colonists' wishes, the elders, the Kindred, both powers and D'Noth.", reactions: "Achterberg takes the recommendation to the Council." },
            { id: "thin", label: "Thinly reasoned", criteria: "Little reasoning, or ignores a major party.", reactions: "Achterberg asks for it again in writing, with the gaps filled." },
          ],
        },
        {
          id: "q5-handover",
          atHours: 816,
          title: "Handover",
          from: "Vice Admiral Jonah Achterberg, Starfleet Command",
          onEnter: [
            { type: "tag-ship", selector: "largest-mixed", tag: "wider-patrol" },
            { type: "remove-ships", selector: { tagged: "wider-patrol" }, count: 1, reason: "Reassigned to a wider patrol of the frontier; she will call at Sector Omicron every six to eight weeks" },
          ],
          text: "Day 100. \"You're needed elsewhere, Admiral,\" Achterberg says. \"Your relief, Rear Admiral Saoirse Dunleavy, arrives in two days and wants your briefing first.\" Command is also widening the frontier patrols: {ship:wider-patrol} is reassigned to them and will call at Sector Omicron only every six to eight weeks. In return Starfleet will send Dunleavy up to three ships of your choosing: one combat ship, and two non-combat or small mixed-role ships.",
          prompts: [
            { id: "q5-brief", kind: "free-text", text: "Your briefing for Rear Admiral Dunleavy: where things stand, Starfleet's priorities, and where to focus." },
            {
              id: "q5-handover-request",
              kind: "reinforcement",
              arrivesInHours: 336,
              forSuccessor: true,
              text: "Request ships for your successor. Starfleet will send what it can spare.",
              slots: [
                { id: "combat", label: "One combat ship", categories: ["cruiser", "light-cruiser", "frigate"], count: 1 },
                { id: "support-1", label: "A non-combat or small mixed-role ship", categories: ["science", "transport", "frigate"], count: 1 },
                { id: "support-2", label: "Another non-combat or small mixed-role ship", categories: ["science", "transport", "frigate"], count: 1 },
              ],
            },
          ],
          defaultOutcomeId: "clear",
          gmNotes: "Achterberg confirms which ships Starfleet is sending (announce exactly the ships allocated, with a one-sentence reason for any substitution), and thanks the admiral briefly. The full review of the posting comes separately; do not give it here.",
          outcomes: [
            { id: "clear", label: "Clear briefing", criteria: "Priorities that fit where things stand now, honest about what is unfinished, with ship requests that suit them.", reactions: "Achterberg says Dunleavy will be glad of it." },
            { id: "thin", label: "Thin briefing", criteria: "Little useful guidance, or requests that don't fit the sector's needs.", reactions: "Achterberg says Dunleavy will want to talk to your chief of staff." },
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
    { name: "Corvan Iles", role: "Torvethi emissary to the peace talks", introducedIn: "q4:q4-offer" },
    { name: "Delegate-Commander Ruzh Kael", role: "Hrattorian emissary to the peace talks", introducedIn: "q4:q4-ultimatum" },
    { name: "Vice Admiral Jonah Achterberg", role: "Starfleet Command, responsible for the frontier sectors", introducedIn: "q5:q5-recap" },
    { name: "Brother Tavin Oru", role: "Leader of the Kindred, a D'Noth convert", introducedIn: "q5:q5-seizure" },
    { name: "Rear Admiral Saoirse Dunleavy", role: "Your relief in Sector Omicron", introducedIn: "q5:q5-handover" },
  ],
  contacts: [
    { id: "hrattorian-force", name: "Hrattorian task force", factionId: "hrattoria", description: "2 Hrotai-class cruisers, 4 Hrellis-class destroyers and troop transports", legs: [{ from: "hrattoria", to: "miriam", departAt: T0, arriveAt: T0 + 67 }], visibleFrom: T0, visibleUntil: T0 + 67.5 },
    { id: "torvethi-squadron", name: "Torvethi squadron", factionId: "torveth", description: "4 Royal Warrant-class carriers, 12 fighters each", legs: [{ from: "torven", to: "miriam", departAt: T0 + 0.5, arriveAt: T0 + 67 }], visibleFrom: T0 + 0.5, visibleUntil: T0 + 67.5, conditions: [{ flag: "offer", notEquals: "accept" }] },
    { id: "nebula-squadron", name: "Torvethi nebula squadron", factionId: "torveth", description: "3 Royal Warrant-class carriers, silent, holding station", legs: [{ from: "azul", to: "azul", departAt: 17 * DAY, arriveAt: 17 * DAY }], visibleFrom: T0, visibleUntil: T0 + 50, conditions: [{ flag: "nebula", equals: "tracked" }] },
    // The nebula squadron sorties at T+50 at warp 9, to arrive with the main squadron.
    { id: "nebula-sortie", name: "Torvethi nebula squadron", factionId: "torveth", description: "3 Royal Warrant-class carriers, out of the Azul Nebula", legs: [{ from: "azul", to: "miriam", departAt: T0 + 50, arriveAt: T0 + 67 }], visibleFrom: T0 + 50, visibleUntil: T0 + 67.5, conditions: [{ flag: "nebula", equals: "tracked" }, { flag: "offer", notEquals: "accept" }] },
    // If the admiral accepts the Torvethi offer (T+64), both squadrons turn for home.
    { id: "torvethi-home", name: "Torvethi squadron (turned for home)", factionId: "torveth", description: "4 Royal Warrant-class carriers, withdrawing as agreed", legs: [{ from: "miriam", to: "torven", departAt: T0 + 64, arriveAt: T0 + 124 }], visibleFrom: T0 + 64, visibleUntil: T0 + 124, conditions: [{ flag: "offer", equals: "accept" }] },
    { id: "nebula-home", name: "Torvethi nebula squadron (turned for home)", factionId: "torveth", description: "3 Royal Warrant-class carriers, withdrawing as agreed", legs: [{ from: "miriam", to: "torven", departAt: T0 + 64, arriveAt: T0 + 124 }], visibleFrom: T0 + 64, visibleUntil: T0 + 124, conditions: [{ flag: "nebula", equals: "tracked" }, { flag: "offer", equals: "accept" }] },
    { id: "kevrat", name: "Ferengi marauder", description: "trading at D'Noth", ships: [{ classId: "dkora", name: "Kevrat" }], legs: [{ from: "hrattoria", to: "dnoth", departAt: 19 * DAY - 40, arriveAt: 19 * DAY }], visibleFrom: 19 * DAY - 40, visibleUntil: 23 * DAY },
  ],
  debrief: {
    from: "Vice Admiral Jonah Achterberg, Starfleet Command",
    gmNotes: "Weigh the posting against Starfleet's orders for this crisis: prevent conflict, safeguard D'Noth and its people, minimise losses; and against the admiral's own stated priorities from Question One (trade, the peace talks, the weapons question, restraint toward Miriam's World, exploration). Fair, not flattering: credit what went right and name what went wrong, from the record. Key moments: the D'Noth settlers (the rescue), zero hour and what it cost, the courier decision (retaking her, if so, and the envoys aboard), the hostage crisis and Suuvek's fate, the recommendation on Miriam's World, and the handover. Never state the Kindred's motive.",
  },
  gm: {
    tone: "Professional Starfleet voice. Each reply comes from a named role (Starfleet Command, an ambassador, a captain, a planetary official) and stays in character. Concise: a few short paragraphs.",
    improvisation: "You may invent flavor: names of minor officers and officials, dialogue, the texture of a report. You may not invent plot facts: no new threats, culprits, ship losses or revelations beyond what the scenario states.",
    notes: [
      { text: "The Kindred (for your guidance only; never state or hint at this): they are D'Noth who opposed their world joining the Federation and left for Miriam's World to live outside it, converting to the sect there, and they are more zealous than the sect itself. To them, Starfleet arriving in force is the Federation following them, and any Federation intervention on or around Miriam's World violates the sect's sovereignty, whatever its outcome. The elders do not sanction them. This colours only how the Kindred, and those who speak of them, act and sound: cold, unbending, quick to call Starfleet an intruder. No character explains their reasons, and nobody learns them.", fromStage: "q2" },
      { text: "Ambassador Suuvek commands his courier, not the admiral. He moves it on his own judgement and tells the admiral where he is going; he complies with reasonable requests from the admiral and says so in character, but they are requests, not orders.", fromStage: "q2" },
      { text: "Both peace delegations, Corvan Iles for Torven II and Delegate-Commander Ruzh Kael for Hrattoria, travel aboard Ambassador Suuvek's courier with him.", fromStage: "q4" },
      "This scenario branches: later scenes depend on the admiral's choices and on which ships are actually where. Keep strictly to the ships, positions and times the game gives you.",
    ],
  },
};
