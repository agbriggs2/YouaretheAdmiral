import type { GameEvent, Outcome, Prompt, Scenario, Stage } from "./scenarioTypes";
import type { ShipClass } from "./shipTypes";
import type { GameState, Transmission } from "./state";
import type { CastMember } from "./state";
import { TRANSIT, activeFactions, castSeen, locationName, nextCheckIn, readLines, shipCoords, standingLabel } from "./state";
import type { ShipOrder } from "./state";
import { cruiseWarp, distanceLy, formatClock, formatDuration, maxWarp, travelHours, unitTime } from "./travel";
import type { Loss } from "./mechanics";
import { contactsNow, contactsText } from "./mechanics";

/* The platform's "ask Claude" capability. Absent outside claude.ai. */
type SampleFn = (input: string, opts?: Record<string, unknown>) => Promise<{ text: string }>;
declare global {
  interface Window { claude?: { use: (name: string) => Promise<unknown> } }
}

let samplePromise: Promise<SampleFn | null> | null = null;
export function getSample(): Promise<SampleFn | null> {
  if (!samplePromise) {
    samplePromise = window.claude?.use
      ? (window.claude.use("sample") as Promise<SampleFn | null>).catch(() => null)
      : Promise.resolve(null);
  }
  return samplePromise;
}

type ById = Record<string, ShipClass>;

function header(s: Scenario, state: GameState, extraRules: string[]): string {
  const factions = activeFactions(s, state).map((f) => {
    const facts = [f.status, f.government, f.population && `population ${f.population}`, f.technology].filter(Boolean).join("; ");
    return `- ${f.name} (${facts}). Current standing with the Federation: ${standingLabel(state.standings[f.id] ?? 0)}. ${(f.traits ?? []).join(" ")}`;
  }).join("\n");
  return `You are the game master for "${s.title}", a Star Trek "You're the Admiral" scenario set in ${s.year}. The player is a ${s.playerRole.rank} serving as ${s.playerRole.title}.

RULES FOR YOU
- ${s.gm.improvisation}
- Tone: ${s.gm.tone}
- There is no answer key. Many different plans are reasonable; judge the player's reasoning on its own merits.
${(s.gm.notes ?? []).filter((n) => typeof n === "string" || s.stages.findIndex((st) => st.id === n.fromStage) <= state.stageIndex).map((n) => `- ${typeof n === "string" ? n : n.text}`).join("\n")}
${extraRules.map((n) => `- ${n}`).join("\n")}
- Never reveal hidden information, and never mention game mechanics, outcomes, odds or ratings to the player.
- Speak only as the person sending the reply, and give feedback the way that person naturally would. Superiors (Starfleet Command, a vice admiral) may judge, approve or criticise the admiral's plan. Subordinates (chief of staff, captains, duty officers, the admiral's own staff) acknowledge orders and report what is being done; they may raise a concern or point out a gap respectfully, but never grade or approve the admiral's decisions. Outsiders (ambassadors, foreign officials, merchants) react from their own interests, warmly or not.
- How to write a reply: write as one person, in the first person, to the admiral, the way a Starfleet officer or official speaks on screen: plain, specific and natural. If a second person must speak, give them their own paragraph and let them introduce themselves ("Minister Toma here."). Each speaker knows only what their post would let them know.
- Avoid stock phrasing: don't open with "I will be plain" or "I will be direct", don't read the admiral's orders back, and don't pad the ending ("Standing by", "Awaiting your orders") unless it fits the moment. Mention only what matters to this speaker.
- Before you answer, reread the reply as the admiral would. Fix any sentence that reads oddly or makes no sense in the story, anything said from the wrong point of view, and anything that contradicts the orders, earlier scenes, the time that has passed, or where the ships are.
- Assume the admiral keeps Starfleet Command informed as a matter of routine. Never mark an answer down, and never have a character point out, that the admiral didn't mention reporting to Starfleet, unless the question expressly asks for a report.

SETTING
${s.setting.overview}
${s.setting.assumptions.map((a) => `- ${a}`).join("\n")}

FACTIONS
${factions}`;
}

function answersText(s: Scenario, stage: Stage, state: GameState, byId: ById): string {
  const sb = state.starbase;
  const loc = s.locations.find((l) => l.id === sb.locationId);
  const req = state.fleetRequest;
  const catLabel = (id: string) => s.resources.fleet?.categories.find((c) => c.id === id)?.label ?? id;
  const requestText = req.lines.map((l) => `- ${l.count} × ${catLabel(l.category)}${l.preferredClassId ? ` (prefers ${byId[l.preferredClassId]?.name ?? l.preferredClassId} class)` : ""}: ${l.purpose}`).join("\n");
  const answers = (stage.prompts ?? []).filter((p) => p.kind === "free-text").map((p) => `${p.text}\n${state.answers[p.id] || "(no answer)"}`).join("\n\n");
  return [
    answers,
    `Starbase: ${loc ? loc.name : "not chosen"}${sb.orbit ? `, ${sb.orbit.replace("-", " ")}` : ""}. Reasoning: ${sb.reasoning || "(none given)"}`,
    `Fleet disposition requested: ${req.disposition || "(none)"}\nShip requests:\n${requestText || "(none)"}`,
  ].join("\n\n");
}

function fleetText(state: GameState, byId: ById): string {
  return state.fleet.map((f) => {
    const c = byId[f.classId];
    return `- ${f.name}, ${c?.name ?? f.classId} class (${c?.type ?? ""}; ${c?.status ?? ""}), registry ${f.registry ?? "unassigned"}, commanded by Captain ${f.captain ?? "(unnamed)"}. Requested as: ${f.requested ?? "n/a"}.${f.substituted ? (f.substituteReason ? ` SUBSTITUTE, by rule: ${f.substituteReason} Say so plainly.` : " SUBSTITUTE: the preferred class could not be spared.") : ""}`;
  }).join("\n");
}

function outcomeList(outcomes: Outcome[]): string {
  return outcomes.map((o) => `- id "${o.id}" (${o.label}): ${o.criteria}`).join("\n");
}

function parseJson(text: string): Record<string, unknown> | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

/** Step 1: the GM grades the stage's answers by picking one authored outcome. */
export async function gradeStage(s: Scenario, stage: Stage, state: GameState, byId: ById): Promise<Outcome> {
  const r = stage.review!;
  const def = r.outcomes.find((o) => o.id === r.defaultOutcomeId) ?? r.outcomes[0];
  const sample = await getSample();
  if (!sample) return def;
  const prompt = `${header(s, state, [])}

STAGE: ${stage.title}
${stage.briefing}

THE PLAYER'S ANSWERS
${answersText(s, stage, state, byId)}

YOUR TASK
Decide which one outcome below best fits the quality of the player's reasoning. Be fair but discerning: reserve the top outcome for answers that are genuinely well considered.

OUTCOMES
${outcomeList(r.outcomes)}

Respond with only a JSON object: {"outcomeId": "<one id from the list>", "reason": "<one sentence>"}`;
  const res = await sample(prompt, { modelTier: "complex", cache: false });
  const data = parseJson(res.text);
  return r.outcomes.find((o) => o.id === data?.outcomeId) ?? def;
}

/** Step 2: the GM writes the in-character reply for an outcome already chosen. */
export async function writeReply(s: Scenario, stage: Stage, state: GameState, byId: ById, outcome: Outcome, extraNotes: string[]): Promise<Transmission> {
  const r = stage.review!;
  const base = { stageId: stage.id, outcomeId: outcome.id, outcomeLabel: outcome.label, from: r.from };
  const sample = await getSample();
  if (!sample) {
    return {
      ...base,
      subject: "Plan received",
      body: `Admiral, Starfleet Command has received your plan for ${s.title} and approved it. Your ships have been assigned as listed below. A full assessment will follow.`,
      offline: true,
    };
  }
  const prompt = `${header(s, state, [r.gmNotes ?? "", ...extraNotes].filter(Boolean))}

STAGE: ${stage.title}
${stage.briefing}

THE PLAYER'S ANSWERS
${answersText(s, stage, state, byId)}

SHIPS STARFLEET HAS ASSIGNED (already decided; announce exactly these)
${fleetText(state, byId) || "(none)"}

YOUR TASK
Write the in-character reply from ${r.from}, addressed to the admiral. The assessment has been decided: ${outcome.label}. ${outcome.reactions ?? ""}
Refer to specific things the player wrote. Announce the assigned ships and give a one-sentence reason for any substitution. Under 300 words, plain text, short paragraphs, no headings or bullet points.

Respond with only a JSON object: {"subject": "<short message subject>", "body": "<the in-character message>"}`;
  const res = await sample(prompt, { modelTier: "complex", cache: false });
  const data = parseJson(res.text);
  return {
    ...base,
    subject: typeof data?.subject === "string" ? data.subject : stage.title,
    body: typeof data?.body === "string" ? data.body : res.text,
  };
}

// ── Later stages: one call picks the outcome and writes the reply ──

/** Where a ship is, where it's going and when it gets there, plus travel times from here. */
function positionText(s: Scenario, state: GameState, f: GameState["fleet"][number], c?: ShipClass): string {
  const now = state.clock ?? 0;
  const where = f.location === TRANSIT
    ? `IN TRANSIT to ${locationName(s, f.route?.to ?? f.destination)}${f.route ? `${f.route.warp ? ` at warp ${f.route.warp}` : ""}${f.route.fromOutside ? ", arriving from outside the sector" : ""}, arrives in ${formatDuration(Math.max(0, f.route.arriveAt - now))}` : ""}.`
    : `AT: ${locationName(s, f.location)}.`;
  const here = shipCoords(s, state, f);
  if (!here) return where;
  const cw = cruiseWarp(c), mw = maxWarp(c);
  const times = s.locations.filter((l) => l.coords && l.id !== f.location).map((l) => {
    const ly = distanceLy(here, l.coords!);
    return `${l.name} ${formatDuration(travelHours(ly, cw))} / ${formatDuration(travelHours(ly, mw))}`;
  }).join("; ");
  return `${where} Travel times from here at cruise (warp ${cw}) / maximum (warp ${mw}): ${times}.`;
}

function campaignSoFar(s: Scenario, state: GameState, byId: ById): string {
  const sb = s.locations.find((l) => l.id === state.starbase.locationId);
  const fleet = state.fleet.map((f) => {
    const c = byId[f.classId];
    const r = c?.ratings;
    const command = f.hostileControl ? ` SEIZED: held by ${f.commandedBy}; no one's orders move it.` : f.commandedBy ? ` COMMANDED BY ${f.commandedBy}, not the admiral.` : "";
    const arriving = f.route?.fromOutside && f.route.arriveAt > (state.clock ?? 0) ? " Still on its way into the sector: it can't be redirected until it arrives." : "";
    if (f.unavailable?.outOfContact) {
      const u = f.unavailable;
      const ci = nextCheckIn(f, state.clock ?? 0);
      return `- ${f.name}, ${c?.name ?? f.classId} class. Captain ${f.captain ?? "(unnamed)"}. OUT OF CONTACT${f.location && f.location !== TRANSIT ? ` at ${locationName(s, f.location)}` : ""}: ${u.reason}. It checks in every ${formatDuration(u.checkInEvery ?? 168)}${ci !== undefined ? `; next check-in ${formatClock(ci)}` : ""}${u.until !== undefined ? `; its mission ends and it is back in contact ${formatClock(u.until)}` : ""}. Orders sent now reach it only at its next check-in, and it can act on them only from then.`;
    }
    if (f.unavailable) {
      const u = f.unavailable;
      return `- ${f.name}, ${c?.name ?? f.classId} class. Captain ${f.captain ?? "(unnamed)"}. UNAVAILABLE: ${u.reason}. It can't act, take orders or join any action${u.until !== undefined ? `; it comes back into action ${formatClock(u.until)}${u.returnTo ? ` at ${locationName(s, u.returnTo)}` : ""}` : " until something brings it back"}.`;
    }
    return `- ${f.name}, ${c?.name ?? f.classId} class (${c?.type ?? ""}; ${c?.combatRole ?? ""}; firepower ${r?.firepower}, defense ${r?.defense}, speed ${r?.speed}, sensors ${r?.sensors}, science ${r?.science}, logistics ${r?.logistics}; evacuation ${c?.evacuation ?? "?"}). Registry ${f.registry ?? "unassigned"}. Captain ${f.captain ?? "(unnamed)"}.${f.condition === "damaged" ? " DAMAGED." : ""}${command} Duty: ${f.assignment || "none"}. Mission: ${f.mission || "none"}. ${positionText(s, state, f, c)}${arriving} CURRENT TASK: ${f.task || "none"}${f.taskUntil !== undefined ? ` (${f.thenOrder ? "until" : "expected complete"} ${formatClock(f.taskUntil)}${f.thenOrder ? `; then, by standing orders: ${f.thenOrder.task}${f.thenOrder.destination ? ` (to ${locationName(s, f.thenOrder.destination)})` : ""}` : ""})` : ""}.`;
  }).join("\n");
  const departed = state.departed.map((d) => `- ${d.name} (${byId[d.classId]?.name ?? d.classId} class): ${d.reason}`).join("\n");
  const history = state.transmissions.map((t) => `- ${t.subject} (from ${t.from}): outcome "${t.outcomeLabel}"`).join("\n");
  const priorities = (state.answers["q1-priorities"] ?? "").slice(0, 1200);
  return `THE CAMPAIGN SO FAR
Admiral's stated priorities (from the first stage): ${priorities || "(none)"}
Starbase: ${sb ? sb.name : "none"}${state.starbase.orbit ? `, ${state.starbase.orbit.replace("-", " ")}` : ""}.${state.answers["q1-flagship"] ? `\nFlagship: ${state.fleet.find((f) => f.uid === state.answers["q1-flagship"])?.name ?? "(no longer in the fleet)"}.` : ""}
Current fleet (only these ships exist; orders naming other ships cannot be carried out; ships marked UNAVAILABLE are the admiral's but can't act). Positions, journeys and travel times are exact and kept by the game: a ship can only act where it is, and a ship ordered elsewhere gets there no sooner than its travel time.${state.fleet.some((f) => f.commandedBy) ? `
A ship COMMANDED BY someone else follows that commander, not the admiral. The admiral may ask the commander to move it or do something; the commander decides, in character, agreeing to reasonable requests and saying so. When the commander would move it (on a request, or on their own judgment as the scenario notes describe), give the move in shipUpdates, and have the commander give the admiral notice of it. A SEIZED ship cannot be moved by anyone's orders.` : ""}
${fleet || "(none)"}
${departed ? `Ships no longer available:\n${departed}\n` : ""}Earlier results:
${history || "(none)"}`;
}

function castText(s: Scenario, state: GameState): string {
  const people = castSeen(s, state);
  if (!people.length) return "";
  return `PEOPLE AND PLACES ALREADY IN THE STORY (reuse these names for these roles; never give a second person the same role or name; ship captains are listed with the fleet)
${people.map((p) => `- ${p.name}: ${p.role}`).join("\n")}`;
}

function locationIds(s: Scenario): string {
  return s.locations.map((l) => `"${l.id}" (${l.name})`).join(", ");
}

export type ShipUpdate = ShipOrder;
export interface StatusUpdate { ship: string; available: boolean; reason?: string; hours?: number; outOfContact?: boolean; checkInHours?: number }

/** A tracked contact a ship is ordered to shadow: where it is going, and when it gets there. */
type Shadow = (id: unknown) => { to: string; arriveBy: number; from?: { x: number; y: number; z?: number } } | undefined;
function shadowOf(s: Scenario, state: GameState, byId: ById): Shadow {
  const now = state.clock ?? 0;
  const cs = contactsNow(s, state, byId);
  return (id) => {
    const c = typeof id === "string" ? cs.find((x) => x.contact.id === id) : undefined;
    if (!c) return undefined;
    if (c.etaTo) return { to: c.etaTo.to, arriveBy: now + c.etaTo.hours, from: c.coords };
    return c.at ? { to: c.at, arriveBy: now } : undefined;
  };
}

function readThen(v: unknown, ids: Set<string>, shadow: Shadow): ShipUpdate["then"] {
  const t = v as Record<string, unknown> | null;
  if (!t || typeof t !== "object" || typeof t.task !== "string") return undefined;
  const sh = shadow(t.shadow);
  return { task: t.task.slice(0, 120), destination: sh?.to ?? (typeof t.destination === "string" && ids.has(t.destination) ? t.destination : undefined), speed: t.speed, taskHours: typeof t.taskHours === "number" && t.taskHours > 0 ? Math.min(2160, t.taskHours) : undefined, arriveBy: sh?.arriveBy };
}

/** Read the GM's ship orders and new characters, keeping only valid ones. */
function extras(s: Scenario, state: GameState, data: Record<string, unknown> | null, byId: ById): { shipUpdates: ShipUpdate[]; newCharacters: CastMember[]; speaker?: string; statusUpdates: StatusUpdate[] } {
  const ids = new Set(s.locations.map((l) => l.id));
  const shadow = shadowOf(s, state, byId);
  const names = new Set(state.fleet.map((f) => f.name.toLowerCase()));
  const ups = Array.isArray(data?.shipUpdates) ? (data!.shipUpdates as Record<string, unknown>[]) : [];
  const shipUpdates = ups.filter((u) => typeof u?.ship === "string" && names.has((u.ship as string).toLowerCase()))
    .map((u) => {
      // Shadowing a tracked contact: go where it goes, arriving with it.
      const sh = shadow(u.shadow);
      return {
        ship: u.ship as string,
        destination: sh?.to ?? (typeof u.destination === "string" && ids.has(u.destination) ? u.destination : undefined),
        speed: u.speed,
        task: typeof u.task === "string" ? u.task.slice(0, 120) : "",
        taskHours: typeof u.taskHours === "number" && u.taskHours > 0 ? Math.min(2160, u.taskHours) : undefined,
        arriveBy: sh?.arriveBy,
        then: readThen(u.then, ids, shadow),
      };
    });
  const known = new Set(castSeen(s, state).map((c) => c.name.toLowerCase()));
  const chars = Array.isArray(data?.newCharacters) ? (data!.newCharacters as Record<string, unknown>[]) : [];
  const newCharacters = chars.filter((c) => typeof c?.name === "string" && typeof c.role === "string" && !known.has((c.name as string).toLowerCase()))
    .map((c) => ({ name: (c.name as string).slice(0, 60), role: (c.role as string).slice(0, 100), source: "gm" as const }));
  const speaker = typeof data?.speaker === "string" && data.speaker.trim() ? data.speaker.trim().slice(0, 90) : undefined;
  // Taking a ship out of action, or bringing one back: real ships only, at most 30 days at a time.
  const sts = Array.isArray(data?.statusUpdates) ? (data!.statusUpdates as Record<string, unknown>[]) : [];
  const statusUpdates = sts.filter((u) => typeof u?.ship === "string" && names.has((u.ship as string).toLowerCase()) && typeof u.available === "boolean")
    .map((u) => ({ ship: u.ship as string, available: u.available as boolean, reason: typeof u.reason === "string" ? u.reason.slice(0, 120) : undefined, hours: typeof u.hours === "number" && u.hours > 0 ? Math.min(2160, u.hours) : undefined,
      outOfContact: u.outOfContact === true, checkInHours: typeof u.checkInHours === "number" && u.checkInHours > 0 ? Math.min(720, u.checkInHours) : undefined }));
  return { shipUpdates, newCharacters, speaker, statusUpdates };
}

const EXTRAS_SPEC = `"speaker": "<who is speaking: name and post, e.g. Captain Ingrid Quintero, USS Atalanta>", "shipUpdates": [{"ship": "<exact ship name from the fleet>", "destination": "<location id where the ship should be or go; omit to leave it where it is or on its current journey>", "speed": "<cruise, maximum, or a warp factor; only when it must travel>", "shadow": "<the id of a tracked force (from OTHER FORCES) when the ship is ordered to shadow, trail or escort it: the game then sends it where that force is going, arriving with it; omit otherwise>", "task": "<what it is doing now, under 12 words>", "taskHours": <for a finite or time-limited task, how many hours it lasts once the ship is there: a survey, a delivery, an escort run, or a hold or wait with a time limit ("hold for 18 hours"); omit for open-ended duties such as patrol or station-keeping>, "then": {"task": "<what the ship does when that time is up, under 12 words>", "destination": "<location id, if it then moves>", "speed": "<cruise, maximum or a warp factor>", "taskHours": <if that next task is also time-limited>, "shadow": "<contact id, if it then shadows a tracked force>"} only when the orders say what follows ("hold 18 hours, then shadow the squadron"); the game carries it out at that time}] for every ship these orders send somewhere or give a new task (an empty list if none), "newCharacters": [{"name": "<full name>", "role": "<who they are, a few words>"}] for any named person your reply introduces who isn't already listed (an empty list if none), and "statusUpdates": [{"ship": "<exact ship name>", "available": false, "reason": "<why it is out of action>", "hours": <how long until it is back, if known>, "outOfContact": <true if it is away by choice on a mission, e.g. scouting inside a nebula>, "checkInHours": <for an out-of-contact ship, hours between scheduled check-ins: 168 (weekly) unless the admiral ordered otherwise>}] to take a ship out of action when the story clearly makes it unable to act for a time (laid up for repairs), and ALWAYS when your reply sends a ship somewhere it cannot communicate from, such as inside a nebula (outOfContact true, with hours until its mission ends if known; a ship that only works the nebula's edge and keeps its signal open stays in contact); a ship ordered to check in more often than weekly may take longer over its task, so lengthen "hours" to suit, or [{"ship": "<exact ship name>", "available": true}] to bring an UNAVAILABLE ship back when the story clearly calls for it; use sparingly, and an empty list if none`;

function secretsText(s: Scenario, state: GameState): string {
  // Only secrets introduced up to the current stage; later ones don't exist yet.
  // A secret tied to a scene stays unknown until that scene opens.
  const opened = (key?: string) => !key || !!(state.submitted[key] || state.submitted[`${key}:seen`] || state.submitted[`${key}:entered`]);
  const all = s.stages.slice(0, state.stageIndex + 1).flatMap((st) => st.secrets ?? []).filter((x) => opened(x.introducedIn) || state.revealed.includes(x.id));
  if (!all.length) return "";
  const lines = all.map((x) => state.revealed.includes(x.id)
    ? `- REVEALED, may be discussed: ${x.truth}`
    : x.coverStory ? `- What everyone currently believes (keep to this; nothing more is known): ${x.coverStory}` : "").filter(Boolean);
  return lines.length ? `KNOWN SITUATION\n${lines.join("\n")}` : "";
}

/** The sector clock for this scene, and how long since the previous one. */
function timeText(s: Scenario, state: GameState, inp: ResolveInput): string {
  const now = state.clock ?? unitTime(inp.stage, inp.event);
  const units = s.stages.flatMap((st) => [{ key: st.id, at: unitTime(st) }, ...(st.events ?? []).map((e) => ({ key: `${st.id}:${e.id}`, at: unitTime(st, e) }))]);
  const before = units.filter((u) => u.at < now && state.submitted[u.key]).map((u) => u.at);
  const prev = before.length ? Math.max(...before) : undefined;
  return `It is now ${formatClock(now)} (sector time; quote it only if a character naturally would).${prev !== undefined ? ` The previous scene was ${formatDuration(now - prev)} ago.` : ""} Describe only what has happened by now: a ship still in transit hasn't arrived yet.`;
}

export interface ResolveInput {
  /** Facts the game worked out for this scene (forces present, evacuation capacity, who can arrive in time). */
  facts?: string[];
  stage: Stage;
  event?: GameEvent;
  from: string;
  title: string;
  situation: string;
  prompts: Prompt[];
  outcomes: Outcome[];
  defaultOutcomeId: string;
  gmNotes?: string;
}

/** Pick one authored outcome for the player's orders and write the in-character reply. */
export async function resolve(s: Scenario, state: GameState, byId: ById, inp: ResolveInput): Promise<{ outcome: Outcome; subject: string; body: string; offline?: boolean; shipUpdates?: ShipUpdate[]; newCharacters?: CastMember[]; speaker?: string; losses?: Loss[]; statusUpdates?: StatusUpdate[] }> {
  const def = inp.outcomes.find((o) => o.id === inp.defaultOutcomeId) ?? inp.outcomes[0];
  const sample = await getSample();
  if (!sample) {
    return { outcome: def, subject: inp.title, body: `Admiral, your orders have been received and are being carried out.`, offline: true };
  }
  const catLabel = (id: string) => s.resources.fleet?.categories.find((c) => c.id === id)?.label ?? id;
  const answerText = (p: Prompt): string => {
    if (p.kind === "reinforcement") {
      const req = readLines(state, p.id).map((l) => `- ${l.count} × ${catLabel(l.category)}${l.preferredClassId ? ` (prefers ${byId[l.preferredClassId]?.name ?? l.preferredClassId})` : ""}: ${l.purpose}`).join("\n");
      const got = state.fleet.filter((f) => f.addedIn === p.id).map((f) => `- ${f.name}, ${byId[f.classId]?.name ?? f.classId} class. Requested as: ${f.requested ?? ""}.${f.substituted ? (f.substituteReason ? ` SUBSTITUTE, by rule: ${f.substituteReason} Say so plainly.` : " SUBSTITUTE: the preferred class could not be spared.") : ""}`).join("\n");
      return `Requested:\n${req || "(none)"}\nShips Starfleet has sent (already decided; announce exactly these and give a one-sentence reason for any substitution):\n${got || "(none)"}`;
    }
    return state.answers[p.id] || "(no answer)";
  };
  const orders = inp.prompts.map((p) => `${p.text}\n${answerText(p)}`).join("\n\n");
  const brief = inp.prompts.some((p) => p.kind === "free-text" && p.short);
  // A compact picture of the present, so reports and assessments can be judged against reality.
  const standingsNow = activeFactions(s, state).map((f) => `- ${f.name}: ${standingLabel(state.standings[f.id] ?? 0)} (${state.standings[f.id] ?? 0} on a scale of -3 to +3)`).join("\n");
  const resultsSoFar = state.log.filter((l) => !l.text.includes("Reassigned")).map((l) => `- ${l.text}`).join("\n");
  // Continuity: earlier scenes of this stage, with the admiral's answers and the replies.
  const earlier = state.transmissions.filter((t) => t.stageId === inp.stage.id).map((t) => {
    const ev = inp.stage.events?.find((e) => e.id === t.eventId);
    const ps = ev ? ev.prompts : (inp.stage.prompts ?? []);
    const ans = ps.map((p) => state.answers[p.id]).filter(Boolean).join(" / ");
    return `- ${ev?.title ?? "Stage orders"}. Admiral: ${ans.slice(0, 500)}\n  Reply from ${t.from}: ${t.body.slice(0, 700)}`;
  }).join("\n");
  const prompt = `${header(s, state, [inp.gmNotes ?? ""].filter(Boolean))}

${campaignSoFar(s, state, byId)}

${secretsText(s, state)}

${castText(s, state)}

CURRENT STAGE: ${inp.stage.title}
${inp.stage.briefing}
${earlier ? `\nEARLIER IN THIS STAGE (stay consistent with these)\n${earlier}\n` : ""}
WHERE THINGS STAND NOW
Relations with the Federation:
${standingsNow}
Results so far (scene: outcome):
${resultsSoFar || "(none)"}

TIME
${timeText(s, state, inp)}
${inp.facts?.length ? `\nFACTS WORKED OUT BY THE GAME (exact; judge the orders against these, and never contradict them)\n${inp.facts.map((f) => `- ${f}`).join("\n")}\n` : ""}${contactsText(s, state, byId) ? `\n${contactsText(s, state, byId)}\n` : ""}
SITUATION: ${inp.title}${inp.from ? ` (reported by ${inp.from})` : ""}
${inp.situation}

THE ADMIRAL'S ORDERS
${orders}

YOUR TASK
1. Decide which one outcome below best fits the admiral's orders. Judge the reasoning and whether the ships named can plausibly do what is asked, given their duties and capabilities. When the admiral gives an assessment or report, judge whether it fits WHERE THINGS STAND NOW, not whether it ticks every box in the question. Pick the closest outcome; it doesn't have to match perfectly. Be fair, not flattering: characters can be unhappy, and a sound decision can still disappoint someone.
2. Write the in-character reply from ${inp.from || "the relevant party"} (or the captain carrying out the orders, if more fitting; say who in "speaker"), addressed to the admiral, showing how events unfold under that outcome. Refer to specific ships and details from the orders. The reply must reflect everything the admiral actually ordered or offered, even under an unfavourable outcome: never contradict or ignore it (for example, don't have characters still short of supplies the admiral just sent). Do not state any standing changes or game terms. ${brief ? "This is one scene in a fast-moving sequence and the admiral's orders are brief: reply in under 140 words, as a live exchange, and do not jump ahead to later events." : "Under 250 words."} Plain text, short paragraphs, no headings or bullet points.
${inp.outcomes.some((o) => o.losses) ? `3a. A battle. If the outcome you choose allows losses (its LOSSES note says how many), list in "losses" each Starfleet ship at the battle that is destroyed or damaged, consistent with the forces involved, the admiral's plan and the outcome: [{"ship": "<exact ship name>", "fate": "destroyed" or "damaged"}]. Only ships actually at the battle can be hit. Never exceed the number destroyed that the outcome allows; an empty list is fine if no ship is hurt. Your reply must match the losses you list.
` : ""}3. Give the ship orders: for each ship these orders send somewhere, its destination (one of: ${locationIds(s)}), its speed (cruise unless the orders say otherwise or the situation is urgent), and its task, e.g. "En route to Lysara". For a ship given a new task where it already is, give just the task. The game works out the journey and arrival; when your reply mentions when a ship will arrive, use its travel time above. Ships not mentioned carry on as they are.

OUTCOMES
${inp.outcomes.map((o) => `- id "${o.id}" (${o.label}): ${o.criteria} How characters react: ${o.reactions ?? ""}${o.losses ? ` LOSSES: battle at ${locationName(s, o.losses.at)}; at most ${o.losses.maxDestroyed} Starfleet ship${o.losses.maxDestroyed === 1 ? "" : "s"} destroyed${o.losses.maxDestroyed === 0 ? " (damage only)" : ""}.` : ""}`).join("\n")}

Respond with only a JSON object: {"outcomeId": "<one id from the list>", "subject": "<short message subject>", "body": "<the in-character message>", ${EXTRAS_SPEC}${inp.outcomes.some((o) => o.losses) ? `, "losses": [ ... ]` : ""}}`;
  const res = await sample(prompt, { modelTier: "complex", cache: false });
  const data = parseJson(res.text);
  const outcome = inp.outcomes.find((o) => o.id === data?.outcomeId) ?? def;
  const losses = Array.isArray(data?.losses) ? (data!.losses as Record<string, unknown>[]).filter((l) => typeof l?.ship === "string" && (l.fate === "destroyed" || l.fate === "damaged")).map((l) => ({ ship: l.ship as string, fate: l.fate as Loss["fate"] })) : [];
  return {
    outcome,
    subject: typeof data?.subject === "string" ? data.subject : inp.title,
    body: typeof data?.body === "string" ? data.body : res.text,
    ...extras(s, state, data, byId),
    losses,
  };
}

// ── Between questions: what happened while the clock jumped ──

export interface Placement { ship: string; at: string; task: string; taskHours?: number; /** Still under way, shadowing a tracked force: arrives at `at` with it. */ arriveBy?: number; from?: { x: number; y: number; z?: number } }

/**
 * When the clock jumps between questions, the GM settles what the admiral's standing orders led to
 * in the gap: journeys finished, reliefs and hand-overs carried out, conditional orders resolved.
 * It may not add plot: no events, no moves by other powers, nothing the admiral didn't order.
 */
export async function catchUp(s: Scenario, state: GameState, byId: ById, stage: Stage, fromHour: number): Promise<{ from: string; subject: string; body: string; placements: Placement[]; statusUpdates: StatusUpdate[]; offline?: boolean }> {
  const sample = await getSample();
  const toHour = state.clock ?? 0;
  if (!sample) return { from: "Your chief of staff", subject: "The intervening weeks", body: "The intervening time passed quietly; your ships carried on with their orders.", placements: [], statusUpdates: [], offline: true };
  const prev = s.stages[s.stages.indexOf(stage) - 1];
  const orders = state.transmissions.filter((t) => t.stageId === prev?.id).map((t) => {
    const ev = prev?.events?.find((e) => e.id === t.eventId);
    const ps = ev ? ev.prompts : (prev?.prompts ?? []);
    const ans = ps.map((p) => state.answers[p.id]).filter(Boolean).join(" / ");
    return `- ${ev?.title ?? "Stage orders"}. Admiral's orders: ${ans.slice(0, 1500)}\n  Reply from ${t.from}: ${t.body.slice(0, 900)}`;
  }).join("\n");
  const prompt = `${header(s, state, [])}

${campaignSoFar(s, state, byId)}

${castText(s, state)}
${contactsText(s, state, byId) ? `\n${contactsText(s, state, byId)}\n` : ""}
THE GAP
The last scene took place ${formatClock(fromHour)}. The next stage, "${stage.title}", opens ${formatClock(toHour)}: ${formatDuration(toHour - fromHour)} later. Nothing has been played in between. The game has already finished every timed journey and returned every held ship due back; the fleet list above shows where each ship is now as far as the game knows.

THE ADMIRAL'S ORDERS FROM THE LAST STAGE, AND THE REPLIES
${orders || "(none)"}

YOUR TASK
Work out what the admiral's standing orders led to during the gap, and nothing more.
- Carry out orders that were waiting on something: a relief or hand-over once ships meet, "once X, then Y", a return after a task ends. Do it in the most plausible way and time, given travel times and positions.
- A ship out of contact (for example, deep in a nebula) gets new orders only when a ship or message can reach it, or at its scheduled check-in; work out when that would plausibly have happened. A ship that went out of contact by choice checks in once a week unless the admiral ordered otherwise.
- A ship COMMANDED BY someone else does what its commander would reasonably do with the admiral's requests and their own business.
- Ships with nothing pending carry on as they are. A finished task becomes routine station-keeping.
- Do NOT add plot: no new events, incidents, discoveries, contacts or moves by other powers, no losses, no standing changes, and nothing about what happens next. The next stage's briefing covers the world; you cover only the admiral's own ships.

${stage.statusReportNotes ? `- ${stage.statusReportNotes}\n\n` : ""}Then write a short note from the admiral's chief of staff summarising, ship by ship and only where something changed, what happened in the gap (under 120 words, plain text, no headings or bullets; if nothing changed, say so in one sentence).

Respond with only a JSON object: {"from": "<speaker, name and post>", "subject": "<short subject>", "body": "<the note>", "placements": [{"ship": "<exact ship name>", "at": "<location id where the ship is when the stage opens; one of: ${locationIds(s)}>", "task": "<what it is doing now, under 12 words>", "taskHours": <hours left on a finite task; omit for ongoing duties>, "shadow": "<for a ship that is by now shadowing a tracked force (OTHER FORCES), that force's id: the game then puts the ship on its journey alongside it, arriving with it; omit otherwise>"}] for every ship whose position or task changed during the gap (an empty list if none), "statusUpdates": [{"ship": "<exact ship name>", "available": false, "reason": "<why>", "hours": <how much longer>, "outOfContact": <true if away by choice on a mission>, "checkInHours": <hours between check-ins, 168 unless ordered otherwise>}] only for a ship that is still out of contact or out of action when the stage opens, or {"ship": "...", "available": true} for one that came back into contact (an empty list if none)}`;
  const res = await sample(prompt, { modelTier: "complex", cache: false });
  const data = parseJson(res.text);
  const ids = new Set(s.locations.map((l) => l.id));
  const names = new Set(state.fleet.map((f) => f.name.toLowerCase()));
  const shadow = shadowOf(s, state, byId);
  const raw = Array.isArray(data?.placements) ? (data!.placements as Record<string, unknown>[]) : [];
  const placements = raw.filter((p) => typeof p?.ship === "string" && names.has((p.ship as string).toLowerCase()) && typeof p.at === "string" && ids.has(p.at as string))
    .map((p) => {
      const sh = shadow(p.shadow);
      return { ship: p.ship as string, at: sh?.to ?? (p.at as string), task: typeof p.task === "string" ? (p.task as string).slice(0, 120) : "", taskHours: typeof p.taskHours === "number" && p.taskHours > 0 ? Math.min(2160, p.taskHours as number) : undefined, arriveBy: sh?.arriveBy, from: sh?.from };
    });
  return {
    from: typeof data?.from === "string" ? (data.from as string).slice(0, 90) : "Your chief of staff",
    subject: typeof data?.subject === "string" ? (data.subject as string) : "The intervening weeks",
    body: typeof data?.body === "string" ? (data.body as string) : res.text,
    placements,
    statusUpdates: extras(s, state, data, byId).statusUpdates,
  };
}

// ── End of the sector: a review of the whole posting ──

function campaignRecord(s: Scenario, state: GameState): string {
  const lines: string[] = [];
  for (const st of s.stages.slice(0, state.stageIndex + 1)) {
    const units = [{ id: undefined as string | undefined, title: "Plan and orders", prompts: st.prompts ?? [] }, ...(st.events ?? []).map((e) => ({ id: e.id as string | undefined, title: e.title, prompts: e.prompts }))];
    lines.push(`${st.title}`);
    for (const u of units) {
      const t = state.transmissions.find((x) => x.stageId === st.id && x.eventId === u.id);
      if (!t) continue;
      const ans = u.prompts.map((p) => state.answers[p.id]).filter(Boolean).join(" / ").replace(/\s+/g, " ").slice(0, 600);
      lines.push(`- ${u.title}: outcome "${t.outcomeLabel}". Admiral: ${ans || "(see fleet request)"}`);
    }
  }
  return lines.join("\n");
}

export async function writeReview(s: Scenario, state: GameState, byId: ById): Promise<Transmission> {
  const from = s.debrief?.from ?? "Starfleet Command";
  const base = { stageId: "review", outcomeId: "review", outcomeLabel: "Review", from };
  const sample = await getSample();
  if (!sample) return { ...base, subject: `${s.title}: end of posting`, body: "Admiral, your posting is complete. A full review will follow once Starfleet Command has studied your reports.", offline: true };
  const standingsNow = activeFactions(s, state).map((f) => `- ${f.name}: ${standingLabel(state.standings[f.id] ?? 0)} (${state.standings[f.id] ?? 0})`).join("\n");
  const prompt = `${header(s, state, [s.debrief?.gmNotes ?? ""].filter(Boolean))}

${campaignSoFar(s, state, byId)}

${secretsText(s, state)}

THE WHOLE POSTING, SCENE BY SCENE
${campaignRecord(s, state)}

WHERE THINGS STAND AT THE END
${standingsNow}

YOUR TASK
Write ${from}'s end-of-posting review, addressed to the admiral, in character. Assess the posting as a whole: two or three things the admiral did well, two or three decisions Starfleet would question or that cost something, and a candid closing judgment of how the sector stands. Be specific: name scenes, ships and people. Be fair, not flattering; a good posting can still have real mistakes. Do not mention game mechanics, outcomes, ratings or standings numbers. Under 400 words, plain text, short paragraphs, no headings or bullet points.

Respond with only a JSON object: {"subject": "<short subject>", "body": "<the review>"}`;
  const res = await sample(prompt, { modelTier: "complex", cache: false });
  const data = parseJson(res.text);
  return { ...base, subject: typeof data?.subject === "string" ? data.subject : `${s.title}: end of posting`, body: typeof data?.body === "string" ? data.body : res.text };
}
