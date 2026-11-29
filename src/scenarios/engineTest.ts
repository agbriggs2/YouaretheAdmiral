import type { Scenario } from "../engine/scenarioTypes";
import { ROSTER_2380 } from "../data/rosters";
import { sectorAlpha } from "./sectorAlpha";

/**
 * Testing only (shown in the menu when testing tools are on): a two-question scenario that
 * exercises the Sector Omicron mechanics: staggered arrival, a ship under an ambassador's
 * command, a flagged choice, a branching battle with facts and losses, and a tracked contact.
 */
const Q2 = 8 * 24;

export const engineTest: Scenario = {
  ...sectorAlpha,
  id: "engine-test",
  title: "Engine test",
  version: "0.1",
  shipRoster: ROSTER_2380,
  year: 2379,
  cast: [{ name: "Ambassador Suuvek", role: "Vulcan mediator", introducedIn: "q2:t-courier" }],
  debrief: undefined,
  factions: [
    { id: "dnoth", name: "D'Noth", status: "member", population: "13.3 billion", government: "Democracy", technology: "Federation", startingStanding: 2 },
    { id: "hrattoria", name: "Hrattoria", status: "neutral", population: "4 billion", government: "Military junta", technology: "Late 23rd century", startingStanding: 0 },
  ],
  locations: [
    { id: "dnoth", name: "D'Noth", kind: "planet", factionId: "dnoth", starbaseOptions: ["planet-orbit", "star-orbit"], coords: { x: 9, y: 8.8 } },
    { id: "miriam", name: "Miriam's World", kind: "planet", coords: { x: 13.5, y: 9 } },
    { id: "hrattoria", name: "Hrattoria", kind: "planet", factionId: "hrattoria", coords: { x: 15.1, y: 9.4 } },
    { id: "south", name: "Southern crossing", kind: "border", coords: { x: 10.5, y: 0.2 } },
  ],
  resources: {
    ...sectorAlpha.resources,
    fleet: {
      ...sectorAlpha.resources.fleet!,
      posture: undefined,
      arrival: {
        from: "Starbase 14",
        prompt: "Starfleet will send your ships from Starbase 14 in two waves. Choose which come first.",
        holdBack: [
          { pick: "most-capable", reason: "finishing a refit; joins you via the southern lanes later", arriveAt: Q2 + 12, at: "south", task: "Refit; joining via the southern lanes" },
          { pick: "non-combat", reason: "held at Starbase 14 to finish a cargo transfer", arriveAt: Q2 + 200, at: "dnoth", task: "Held at Starbase 14" },
        ],
        waves: [{ size: 4, arriveAt: 168, label: "First wave" }, { arriveAt: Q2 + 30, label: "Second wave" }],
      },
    },
  },
  contacts: [
    { id: "trader", name: "Ferengi trader", description: "trading at D'Noth", ships: [{ classId: "dkora", name: "Kevrat" }], legs: [{ from: "hrattoria", to: "dnoth", departAt: Q2 - 36, arriveAt: Q2 }], visibleFrom: Q2 - 36, visibleUntil: Q2 + 96 },
    { id: "task-force", name: "Hrattorian task force", factionId: "hrattoria", description: "2 Hrotai, 4 Hrellis and transports", legs: [{ from: "hrattoria", to: "miriam", departAt: Q2 + 24, arriveAt: Q2 + 72 }], visibleFrom: Q2 + 24 },
  ],
  stages: [
    sectorAlpha.stages[0],
    {
      id: "q2",
      atDay: 8,
      title: "Question Two: Engine test",
      briefing: "A test of the new mechanics.",
      events: [
        {
          id: "t-courier", atHours: 0, title: "The ambassador arrives", from: "Ambassador Suuvek",
          text: "Ambassador Suuvek needs a ship as his courier and headquarters.",
          prompts: [{ id: "t-courier-ship", kind: "ship-choice", text: "Which ship do you assign to the ambassador?" }],
          afterEffects: [
            { type: "tag-ship", selector: { choice: "t-courier-ship" }, tag: "courier" },
            { type: "set-command", selector: { tagged: "courier" }, commandedBy: "Ambassador Suuvek" },
          ],
          outcomes: [{ id: "ok", label: "Assigned", criteria: "Any answer." }], defaultOutcomeId: "ok",
        },
        {
          id: "t-launch", atHours: 24, title: "The fleets move", from: "Commander Test",
          text: "A Hrattorian task force has launched toward Miriam's World, arriving in two days. Ambassador Suuvek is heading there at maximum warp.",
          onEnter: [{ type: "move-ship", selector: { tagged: "courier" }, to: "miriam", speed: "maximum", task: "Carrying Ambassador Suuvek to Miriam's World" }],
          facts: [{ kind: "reach", at: "miriam", withinHours: 48 }],
          prompts: [
            { id: "t-annex", kind: "choice", text: "Do you oppose the annexation?", flag: "annex", options: [{ id: "oppose", label: "Oppose it" }, { id: "allow", label: "Allow it" }] },
            { id: "t-orders", kind: "free-text", text: "Your orders.", short: true },
          ],
          outcomes: [{ id: "ok", label: "Orders given", criteria: "Any answer." }], defaultOutcomeId: "ok",
        },
        {
          id: "t-zero", atHours: 72, title: "Zero hour", from: "Commander Test",
          text: "(written fallback)",
          variants: [
            {
              id: "deterred", conditions: [{ flag: "annex", equals: "oppose" }, { combatVesselsAt: "miriam", atLeast: 3 }],
              text: "Faced with your ships, the Hrattorians turn back.",
              facts: [{ kind: "forces", at: "miriam" }],
              outcomes: [{ id: "ok", label: "Withdrawal", criteria: "Any answer." }], defaultOutcomeId: "ok",
              prompts: [{ id: "t-zero-a", kind: "free-text", text: "Your orders.", short: true }],
            },
            {
              id: "battle", conditions: [{ flag: "annex", equals: "oppose" }],
              text: "The Hrattorians open fire on your ships at Miriam's World.",
              facts: [{ kind: "forces", at: "miriam" }, { kind: "evacuation", at: "miriam", need: 1000 }],
              prompts: [{ id: "t-zero-b", kind: "free-text", text: "Your battle plan.", short: true }],
              outcomes: [
                { id: "repelled", label: "Repelled at a cost", criteria: "Any plan.", losses: { at: "miriam", maxDestroyed: 1 }, effects: [{ type: "set-flag", flag: "mw-status", value: "free" }] },
              ],
              defaultOutcomeId: "repelled",
            },
          ],
          prompts: [{ id: "t-zero-e", kind: "free-text", text: "Your orders.", short: true }],
          outcomes: [{ id: "ok", label: "Annexed", criteria: "Any answer.", effects: [{ type: "set-flag", flag: "mw-status", value: "annexed" }] }], defaultOutcomeId: "ok",
        },
      ],
    },
  ],
};
