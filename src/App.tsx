import { useEffect, useMemo, useRef, useState } from "react";
import type { Scenario } from "./engine/scenarioTypes";
import { catalogueFor, shipsByIdFor } from "./data/ships";
import { SectorMap } from "./components/SectorMap";
import { FleetRequest } from "./components/FleetRequest";
import { StageView } from "./components/StageView";
import { AssignedFleet } from "./components/AssignedFleet";
import { ShipDetail, type DetailRow } from "./components/ShipDetail";
import type { GameState, Transmission } from "./engine/state";
import { activeFactions, advanceClock, taskDueText, allocateFleet, applyEffects, arriveAll, boardShips, whereText, castSeen, checkAssignments, checkRequest, crewShips, migrate, newGame, postureTriggered, standingLabel } from "./engine/state";
import { isDev, toggleDev } from "./engine/dev";
import { mapProblems, stageTime } from "./engine/travel";
import { campaignHtml, campaignText } from "./engine/exportCampaign";
import { saveFile } from "./engine/download";
import { getSample, gradeStage, writeReply } from "./engine/gm";
import { contactsNow, firstWaveSize, holdBack, scheduleArrivals } from "./engine/mechanics";
import { loadGame, saveLocal, saveRemote } from "./engine/storage";

const ORBIT_LABEL: Record<string, string> = { "planet-orbit": "In planetary orbit", "star-orbit": "In orbit of the star", "open-space": "In open space" };

/** One scenario in play. The menu (Root) chooses which. */
export default function App({ scenario: S, onExit }: { scenario: Scenario; onExit: () => void }) {
  const RULES = S.resources.fleet!;
  // What Starfleet can assign: Federation classes of this era already in service. Other powers' ships are for contacts.
  const CATALOGUE = useMemo(() => catalogueFor(S), [S]);
  const SHIPS_BY_ID = useMemo(() => shipsByIdFor(S.shipRoster), [S]);
  /** A stage is playable once every prompt kind it uses is supported by the stage engine. */
  const playable = (i: number) => {
    const st = S.stages[i];
    if (!st) return false;
    const kinds = [...(st.prompts ?? []), ...(st.events ?? []).flatMap((e) => e.prompts)].map((p) => p.kind);
    return kinds.every((k) => ["free-text", "choice", "reinforcement", "ship-choice"].includes(k));
  };
  const [state, setState] = useState<GameState>(() => newGame(S));
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gmAvailable, setGmAvailable] = useState<boolean | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mapFocus, setMapFocus] = useState("");
  const replyRef = useRef<HTMLDivElement>(null);
  const [dev, setDev] = useState(isDev);
  const [detail, setDetail] = useState<{ kind: "ship"; uid: string } | { kind: "contact"; id: string } | null>(null);
  const [boardOpen, setBoardOpen] = useState(() => { try { return localStorage.getItem("yata-board") !== "closed"; } catch { return true; } });
  const toggleBoard = () => setBoardOpen((o) => { try { localStorage.setItem("yata-board", o ? "closed" : "open"); } catch { /* unavailable */ } return !o; });
  const [exportNote, setExportNote] = useState("");

  // Authoring check: every location must sit inside the 20-ly sector.
  useEffect(() => { const p = mapProblems(S); if (p.length) console.warn("Sector map problems:", p); }, []);

  // Testing aids stay hidden unless switched on with Alt+Shift+D.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.altKey && e.shiftKey && e.code === "KeyD") setDev(toggleDev()); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const exportFile = async () => {
    const html = campaignHtml(S, state, SHIPS_BY_ID);
    const filename = `${S.id}-campaign.html`;
    try {
      setExportNote((await saveFile(filename, html)) === "saved" ? "Campaign record saved." : "Downloading the campaign record.");
    } catch {
      setExportNote("The file wasn't saved. Use Copy as text instead.");
    }
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(campaignText(S, state, SHIPS_BY_ID));
      setExportNote("Campaign copied to the clipboard.");
    } catch {
      setExportNote("Couldn't reach the clipboard here.");
    }
  };

  useEffect(() => {
    loadGame(S.id).then((g) => {
      if (g && g.scenarioId === S.id) setState(migrate(S, { ...newGame(S), ...g }, SHIPS_BY_ID));
      setLoaded(true);
    });
    getSample().then((s) => setGmAvailable(!!s));
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (!loaded) return;
    if (first.current) { first.current = false; return; }
    saveLocal(state);
    const t = setTimeout(() => saveRemote(state), 1500);
    return () => clearTimeout(t);
  }, [state, loaded]);

  const stage = S.stages[state.stageIndex];
  const q1 = S.stages[0];
  const q1Done = !!state.submitted.q1;
  const checks = useMemo(() => checkRequest(RULES, state.fleetRequest, SHIPS_BY_ID), [state.fleetRequest]);
  const fleetOk = checks.every((c) => c.ok);
  const dutyCheck = checkAssignments(state.fleet);
  const prioritiesOk = (state.answers["q1-priorities"] ?? "").trim().length > 20;
  const starbaseOk = !!state.starbase.locationId && !!state.starbase.orbit && state.starbase.reasoning.trim().length > 0;
  const ready = fleetOk && prioritiesOk && starbaseOk;
  const reply: Transmission | undefined = state.transmissions.find((t) => t.stageId === "q1");
  const sbLoc = S.locations.find((l) => l.id === state.starbase.locationId);

  const setAnswer = (id: string, v: string) => setState((s) => ({ ...s, answers: { ...s.answers, [id]: v } }));
  const setStarbase = (patch: Partial<GameState["starbase"]>) => setState((s) => ({ ...s, starbase: { ...s.starbase, ...patch } }));

  const pickLocation = (id: string) => {
    if (q1Done) return;
    const loc = S.locations.find((l) => l.id === id);
    if (!loc?.starbaseOptions?.length) return;
    setStarbase({ locationId: id, orbit: loc.starbaseOptions.length === 1 ? loc.starbaseOptions[0] : "" });
  };

  const transmit = async () => {
    setBusy(true);
    setError("");
    try {
      let working = state;
      // Step 1 (once): grade the plan, then assign ships with odds shaped by the grade.
      if (!working.submitted.q1alloc) {
        const graded = await gradeStage(S, q1, working, SHIPS_BY_ID);
        const shift = RULES.allocation?.gradeTierShift?.[graded.id] ?? 0;
        const fleet = crewShips(S, working, allocateFleet(RULES, working.fleetRequest, CATALOGUE, "q1-fleet", shift), SHIPS_BY_ID);
        working = applyEffects({ ...working, fleet }, graded.effects, "q1", SHIPS_BY_ID, undefined, S);
        if (RULES.posture && postureTriggered(RULES, fleet, SHIPS_BY_ID)) {
          working = applyEffects(working, [...RULES.posture.effects, { type: "set-flag", flag: RULES.posture.flag, value: "heavy" }], "q1", SHIPS_BY_ID, undefined, S);
        }
        // Staggered arrival: Starfleet holds some ships back, picked once, now; they are unavailable until they arrive.
        if (RULES.arrival) working = { ...working, fleet: holdBack(RULES.arrival, working, SHIPS_BY_ID) };
        working = { ...working, flags: { ...working.flags, "q1-outcome": graded.id }, submitted: { ...working.submitted, q1alloc: true } };
        setState(working);
      }
      // Step 2: Starfleet Command's reply announcing the ships.
      const outcome = q1.review!.outcomes.find((o) => o.id === working.flags["q1-outcome"]) ?? q1.review!.outcomes[0];
      const notes = RULES.posture && working.flags[RULES.posture.flag] === "heavy" ? [RULES.posture.gmNote] : [];
      if (RULES.arrival) {
        const held = working.fleet.filter((f) => f.unavailable);
        if (held.length) notes.push(`Starfleet is holding some assigned ships back for now; say so plainly in the reply: ${held.map((f) => `${f.name} (${f.unavailable!.reason})`).join("; ")}. The rest come from ${RULES.arrival.from} in waves the admiral will choose.`);
      }
      const t = await writeReply(S, q1, working, SHIPS_BY_ID, outcome, notes);
      setState((s) => ({ ...s, transmissions: [...s.transmissions.filter((x) => x.stageId !== "q1"), t], submitted: { ...s.submitted, q1: true } }));
      setTimeout(() => replyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      const err = e as { code?: string; message?: string };
      setError(err.code === "rate_limited" ? "Starfleet Command's channel is busy. Wait a moment, then transmit again." : err.code === "not_granted" ? "Permission to contact Claude wasn't granted, so the GM can't reply here." : `The transmission failed: ${err.message ?? "unknown error"}. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  const advance = () => {
    setState((s) => {
      const i = s.stageIndex + 1;
      const st = S.stages[i];
      if (!st) return s;
      // Weeks pass between questions: the clock moves on and ships whose journeys are done arrive.
      const arrived = advanceClock(S, { ...s, fleet: arriveAll(S, s) }, stageTime(st));
      const next = applyEffects(arrived, st.onEnter, st.id, SHIPS_BY_ID, undefined, S);
      return { ...next, stageIndex: i, intervalFrom: s.clock ?? 0 };
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Staggered arrival: Starfleet holds some ships back, and the admiral picks the first wave.
  const plan = RULES.arrival;
  const held = plan ? state.fleet.filter((f) => f.unavailable) : [];
  const waveSize = plan ? firstWaveSize(plan, state.fleet) : 0;
  const firstWave: string[] = (() => { try { return JSON.parse(state.answers["q1-waves"] || "[]"); } catch { return []; } })().filter((id: string) => state.fleet.some((f) => f.uid === id && !f.unavailable));
  const wavesOk = !plan || firstWave.length === waveSize;
  const flagshipOk = !RULES.flagship || state.fleet.some((f) => f.uid === state.answers["q1-flagship"] && !f.unavailable);
  const toggleWave = (id: string) => setAnswer("q1-waves", JSON.stringify(firstWave.includes(id) ? firstWave.filter((x) => x !== id) : firstWave.length < waveSize ? [...firstWave, id] : firstWave));
  const continueToQ2 = () => {
    if (plan) setState((s) => ({ ...s, fleet: scheduleArrivals(s, plan, firstWave) }));
    advance();
  };

  const reset = () => {
    setState(newGame(S));
    setConfirmReset(false);
    window.scrollTo({ top: 0 });
  };

  // The ship board's detailed view of one ship or tracked contact.
  const stageName = (key: string) => S.stages.find((st) => key === st.id || key.startsWith(`${st.id}-`) || key.startsWith(`${st.id}:`))?.title.split(":")[0] ?? "";
  let detailView: React.ReactNode = null;
  if (detail?.kind === "ship") {
    const f = state.fleet.find((x) => x.uid === detail.uid) ?? state.departed.find((x) => x.uid === detail.uid);
    const lost = state.departed.find((x) => x.uid === detail.uid);
    if (f) {
      const cls = SHIPS_BY_ID[f.classId];
      const rows: DetailRow[] = [
        { label: "Captain", value: f.captain ?? "Unassigned" },
        ...(lost ? [{ label: lost.fate === "destroyed" ? "Lost" : "Left the sector", value: lost.reason }] : [
          { label: f.unavailable ? (f.unavailable.outOfContact ? "Out of contact" : "Unavailable") : "Position", value: f.unavailable ? `${f.unavailable.reason}${whereText(S, state, f).replace(/^(Unavailable|Out of contact)( at [^·]+)? ?·? ?/, "") ? ` (${whereText(S, state, f).replace(/^(Unavailable|Out of contact)( at [^·]+)? ?·? ?/, "")})` : ""}` : whereText(S, state, f) },
          ...(f.task && !f.unavailable ? [{ label: "Current task", value: `${f.task}${taskDueText(state, f) ? ` (${taskDueText(state, f)})` : ""}` }] : []),
          ...(f.commandedBy ? [{ label: f.hostileControl ? "Seized by" : "Under the command of", value: f.commandedBy }] : []),
          ...(f.condition === "damaged" ? [{ label: "Condition", value: "Damaged" }] : []),
        ]),
        ...(f.assignment ? [{ label: "Assignment", value: f.assignment }] : []),
        ...(f.mission ? [{ label: "Requested for", value: f.mission }] : []),
        { label: "Joined", value: `${stageName(f.addedIn)}${f.requested ? ` · requested as ${f.requested}${f.substituted ? ", substituted" : ""}` : ""}` },
      ];
      const record = state.log.filter((l) => l.text.includes(f.name)).map((l) => `${stageName(l.stageId)}: ${l.text.replace(`${f.name} (${cls?.name} class): `, "")}`);
      detailView = (
        <ShipDetail
          title={f.name}
          subtitle={[f.registry, cls && `${cls.name}-class ${cls.type.toLowerCase()}`].filter(Boolean).join(" · ")}
          tags={<>{state.answers["q1-flagship"] === f.uid && !lost && <span className="tag cmd">Flagship</span>}{lost?.fate === "destroyed" && <span className="tag lost">Destroyed</span>}{!lost && f.unavailable && <span className="tag off">{f.unavailable.outOfContact ? "Out of contact" : "Unavailable"}</span>}</>}
          rows={rows} record={record} cls={cls} showStatus onClose={() => setDetail(null)}
        />
      );
    }
  } else if (detail?.kind === "contact") {
    const c = contactsNow(S, state, SHIPS_BY_ID).find((x) => x.contact.id === detail.id);
    if (c) {
      const ships = c.contact.ships ?? [];
      const first = ships[0] && SHIPS_BY_ID[ships[0].classId];
      const rows: DetailRow[] = [
        { label: "Status", value: c.status },
        { label: "Report", value: c.contact.description },
        ...ships.map((sh, i) => { const k = SHIPS_BY_ID[sh.classId]; return { label: i === 0 ? (ships.length > 1 ? "Ships" : "Ship") : "", value: `${sh.count && sh.count > 1 ? `${sh.count}× ` : ""}${sh.name ? `${sh.name}, ` : ""}${k ? `${k.name}-class ${k.type.toLowerCase()}` : sh.classId}${k ? ` (${k.faction})` : ""}` }; }),
      ];
      detailView = (
        <ShipDetail
          title={ships.length === 1 && ships[0].name ? ships[0].name : c.contact.name}
          subtitle={ships.length === 1 && ships[0].name ? c.contact.name : undefined}
          rows={rows} cls={first} onClose={() => setDetail(null)}
        />
      );
    }
  }

  return (
    <div className="app">
      <header className="band top" data-code={`47-${S.year}`}>
        <div className="top-inner">
          <p className="kicker">You're the Admiral <button type="button" className="btn ghost small menu-btn" onClick={onExit}>Main menu</button></p>
          <h1>{S.title}</h1>
          <p className="role">{S.playerRole.rank} · {S.playerRole.title} · {S.year}</p>
          <nav className="stages" aria-label="Scenario stages">
            {S.stages.map((st, i) => (
              <span key={st.id} className={`stage-pill${i === state.stageIndex ? " now" : ""}${i < state.stageIndex ? " done" : ""}`}>
                {st.title.split(":")[0]}
              </span>
            ))}
          </nav>
        </div>
        <ul className="standings" aria-label="Faction standings">
          {activeFactions(S, state).map((f) => {
            const n = state.standings[f.id] ?? 0;
            return (
              <li key={f.id}>
                <span className="f-name">{f.name}</span>
                <span className={`f-meter s${n + 3}`} aria-hidden="true">{[-3, -2, -1, 0, 1, 2, 3].map((v) => <i key={v} className={v <= n ? "on" : ""} />)}</span>
                <span className="f-label">{standingLabel(n)}</span>
              </li>
            );
          })}
        </ul>
      </header>

      <main className="band main">
        <div className="col-prompts">
          {state.stageIndex === 0 ? (
            <>
              <section className="card briefing">
                <h2>{q1.title}</h2>
                <p className="lead">{S.playerRole.briefing}</p>
                <p>{q1.briefing}</p>
                <details>
                  <summary>Intelligence summary</summary>
                  <ul>{S.setting.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
                </details>
                <details>
                  <summary>Stellar cartography: the inhabited worlds</summary>
                  <table className="stack worlds">
                    <thead><tr><th>World</th><th>Population</th><th>Government</th><th>Technology</th><th>Defenses</th></tr></thead>
                    <tbody>
                      {S.factions.filter((f) => f.population).map((f) => (
                        <tr key={f.id}>
                          <td><b>{f.name}</b><br /><span className="muted">{f.status === "member" ? "Federation member" : f.status === "applicant" ? "Petitioning to join" : f.status === "aligned" ? "Federation-aligned" : "Neutral"}</span></td>
                          <td>{f.population}</td>
                          <td>{f.government}</td>
                          <td>{f.technology}</td>
                          <td>{(f.military ?? []).map((m) => `${m.count ? m.count + " " : ""}${m.description}`).join("; ")}. {f.resources}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </section>

              <section className="card">
                <h2><span className="step">1</span>Assessment</h2>
                <p>{(q1.prompts![0] as { text: string }).text}</p>
                <p className="muted">{(q1.prompts![0] as { guidance?: string }).guidance}</p>
                <textarea rows={7} value={state.answers["q1-priorities"] ?? ""} disabled={q1Done} onChange={(e) => setAnswer("q1-priorities", e.target.value)} aria-label="Starfleet's priorities" placeholder="Admiral's log…" />
              </section>

              <section className="card">
                <h2><span className="step">2</span>Starbase site</h2>
                <p>{(q1.prompts![1] as { text: string }).text}</p>
                <p>{S.resources.starbase!.description}</p>
                <p className="muted small-text">Pick a location below or on the map.</p>
                <div className="loc-grid" role="radiogroup" aria-label="Starbase location">
                  {S.locations.filter((l) => l.starbaseOptions?.length).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      aria-checked={state.starbase.locationId === l.id}
                      className={`loc-btn${state.starbase.locationId === l.id ? " on" : ""}`}
                      disabled={q1Done}
                      onMouseEnter={() => setMapFocus(l.id)}
                      onMouseLeave={() => setMapFocus("")}
                      onClick={() => pickLocation(l.id)}
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
                {sbLoc && (sbLoc.starbaseOptions?.length ?? 0) > 1 && (
                  <div className="orbit" role="radiogroup" aria-label="Orbit">
                    {sbLoc.starbaseOptions!.map((o) => (
                      <label key={o} className={`radio${state.starbase.orbit === o ? " on" : ""}`}>
                        <input type="radio" name="orbit" checked={state.starbase.orbit === o} disabled={q1Done} onChange={() => setStarbase({ orbit: o })} />
                        {ORBIT_LABEL[o]}
                      </label>
                    ))}
                  </div>
                )}
                <label className="field">
                  <span>Why here?</span>
                  <textarea rows={3} value={state.starbase.reasoning} disabled={q1Done} onChange={(e) => setStarbase({ reasoning: e.target.value })} />
                </label>
              </section>

              <section className="card">
                <h2><span className="step">3</span>Fleet requirements</h2>
                <p>{(q1.prompts![2] as { text: string }).text}</p>
                {RULES.allocation?.note && <p className="sector-note">{RULES.allocation.note}{RULES.posture ? ` ${RULES.posture.hint}` : ""}</p>}
                <FleetRequest rules={RULES} catalogue={CATALOGUE} request={state.fleetRequest} locked={q1Done || busy || !!state.submitted.q1alloc} onChange={(fleetRequest) => setState((s) => ({ ...s, fleetRequest }))} />
              </section>

              {!q1Done && (
                <section className="card transmit">
                  <ul className="checklist">
                    <li className={prioritiesOk ? "ok" : ""}>Priorities written</li>
                    <li className={starbaseOk ? "ok" : ""}>Starbase location, orbit and reasoning</li>
                    {checks.map((c) => <li key={c.label} className={c.ok ? "ok" : ""}>{c.label} <span className="muted">· {c.detail}</span></li>)}
                  </ul>
                  <button type="button" className="btn primary" disabled={!ready || busy} onClick={transmit}>
                    {busy ? "Awaiting reply from Starfleet Command…" : "Transmit plan and fleet request to Starfleet Command"}
                  </button>
                  {gmAvailable === false && <p className="muted small-text">The AI game master only answers inside Claude. Here you'll get a short standard acknowledgement instead.</p>}
                  {error && <p className="error" role="alert">{error}</p>}
                </section>
              )}

              {reply && (
                <section className="card transmission" ref={replyRef} aria-live="polite">
                  <p className="tx-meta">Incoming transmission · {reply.from}</p>
                  <h2>{reply.subject}</h2>
                  {reply.body.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
                  {reply.offline && <p className="muted small-text">Standard acknowledgement: the AI game master wasn't available.</p>}
                </section>
              )}

              {reply && (
                <section className="card">
                  <h2><span className="step">4</span>Your assigned fleet</h2>
                  <p>Starfleet has assigned these ships. Name them if you like, then give each one a duty and a primary mission.</p>
                  <AssignedFleet fleet={state.fleet} byId={SHIPS_BY_ID} assignments={RULES.assignments} locked={false} onChange={(fleet) => setState((s) => ({ ...s, fleet }))} />
                  {RULES.flagship && (
                    <div className="waves">
                      <h3 className="sub">Flagship</h3>
                      <div className="orbit" role="radiogroup" aria-label="Flagship">
                        {state.fleet.filter((f) => !f.unavailable).map((f) => (
                          <label key={f.uid} className={`radio${state.answers["q1-flagship"] === f.uid ? " on" : ""}`}>
                            <input type="radio" name="flagship" checked={state.answers["q1-flagship"] === f.uid} onChange={() => setAnswer("q1-flagship", f.uid)} />
                            {f.name} <span className="muted">· {SHIPS_BY_ID[f.classId]?.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  {plan && (
                    <div className="waves">
                      <h3 className="sub">Movement order</h3>
                      <p>{plan.prompt}</p>
                      {held.map((f) => <p key={f.uid} className="sector-note"><b>{f.name}</b> ({SHIPS_BY_ID[f.classId]?.name} class): {f.unavailable!.reason}</p>)}
                      <p className="muted small-text">Choose {waveSize} ship{waveSize === 1 ? "" : "s"} for the {plan.waves[0].label.toLowerCase()}. {plan.waves.slice(1).map((w) => w.label).join(" and ")} follow{plan.waves.length > 2 ? "" : "s"} with the rest.</p>
                      <ul className="wave-pick">
                        {state.fleet.filter((f) => !f.unavailable).map((f) => (
                          <li key={f.uid}>
                            <label className={`radio${firstWave.includes(f.uid) ? " on" : ""}`}>
                              <input type="checkbox" checked={firstWave.includes(f.uid)} disabled={!firstWave.includes(f.uid) && firstWave.length >= waveSize} onChange={() => toggleWave(f.uid)} />
                              {f.name} <span className="muted">· {SHIPS_BY_ID[f.classId]?.name}{f.assignment ? ` · ${f.assignment}` : ""}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <ul className="checklist">
                    <li className={dutyCheck.ok ? "ok" : ""}>{dutyCheck.label} <span className="muted">· {dutyCheck.detail}</span></li>
                    {plan && <li className={wavesOk ? "ok" : ""}>{plan.waves[0].label} chosen <span className="muted">· {firstWave.length} of {waveSize}</span></li>}
                    {RULES.flagship && <li className={flagshipOk ? "ok" : ""}>Flagship chosen</li>}
                  </ul>
                  <button type="button" className="btn primary" disabled={!dutyCheck.ok || !wavesOk || !flagshipOk || !S.stages[1]} onClick={continueToQ2}>Continue to Question Two</button>
                  {!S.stages[1] && <p className="muted small-text">Question Two comes in the next build. Your answers are saved.</p>}
                </section>
              )}
            </>
          ) : (
            <>
              <StageView
                scenario={S}
                stage={stage}
                state={state}
                byId={SHIPS_BY_ID}
                setState={setState}
                onContinue={advance}
                nextLabel={S.stages[state.stageIndex + 1] ? `Continue to ${S.stages[state.stageIndex + 1].title.split(":")[0]}` : S.incomplete ? "Continue" : "Scenario complete"}
                nextReady={playable(state.stageIndex + 1)}
                rules={RULES}
                catalogue={CATALOGUE}
                isLast={!S.incomplete && state.stageIndex === S.stages.length - 1}
                dev={dev}
              />
              {reply && (
                <details className="card">
                  <summary>Starfleet Command's reply to your plan</summary>
                  <h3 className="sub">{reply.subject}</h3>
                  {reply.body.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
                </details>
              )}
            </>
          )}
        </div>

        <aside className="col-side">
          <div className="side-sticky">
            <div className="map-wrap">
              <SectorMap locations={S.locations} art={S.setting.map} title={S.title} starbase={state.starbase} focus={mapFocus} onPick={state.stageIndex === 0 && !q1Done ? pickLocation : undefined}
                contacts={contactsNow(S, state, SHIPS_BY_ID).filter((c) => c.coords && !c.at).map((c) => ({ id: c.contact.id, name: c.contact.name, x: c.coords!.x, y: c.coords!.y }))} />
              <p className="map-cap">
                {sbLoc ? <>Starbase: <b>{sbLoc.name}</b>{state.starbase.orbit ? `, ${ORBIT_LABEL[state.starbase.orbit].toLowerCase()}` : " (choose an orbit)"}</> : "Schematic map. Pick a starbase location."}
              </p>
            </div>
            <div className="roster">
              <h3 className="sub board-head">
                <button type="button" className="disclose" aria-expanded={boardOpen} onClick={toggleBoard}>
                  <span className="arrow" aria-hidden="true">{boardOpen ? "▾" : "▸"}</span> Ship board
                  {state.fleet.length > 0 && <span className="muted count"> · {state.fleet.some((f) => f.unavailable) ? `${state.fleet.filter((f) => !f.unavailable).length} of ${state.fleet.length} available` : `${state.fleet.length} ships`}</span>}
                </button>
              </h3>
              {!boardOpen ? null : state.fleet.length === 0 ? <p className="empty">{state.fleetRequest.lines.length ? `${state.fleetRequest.lines.reduce((n, l) => n + l.count, 0)} ships requested. Awaiting assignment.` : "No ships assigned."}</p> : (
                <ul className="board">
                  {boardShips(state, SHIPS_BY_ID).map(({ ship: f, destroyed, reason }) => (
                    <li key={f.uid} className={`clickable${destroyed ? " destroyed" : f.unavailable ? " unavailable" : f.condition === "damaged" ? " damaged" : ""}`} role="button" tabIndex={0} aria-label={`${f.name}: details`} onClick={() => setDetail({ kind: "ship", uid: f.uid })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDetail({ kind: "ship", uid: f.uid }); } }}>
                      <span className="r-name">{f.name}{f.registry && <span className="reg"> {f.registry}</span>}{destroyed && <span className="tag lost">Destroyed</span>}{!destroyed && state.answers["q1-flagship"] === f.uid && <span className="tag cmd">Flagship</span>}{!destroyed && f.unavailable && <span className="tag off">{f.unavailable.outOfContact ? "Out of contact" : "Unavailable"}</span>}{!destroyed && !f.unavailable && f.condition === "damaged" && <span className="tag hurt">Damaged</span>}</span>
                      <span className="muted">{SHIPS_BY_ID[f.classId]?.name} · Capt. {f.captain ?? "unassigned"}{!destroyed && f.commandedBy && <span className={`tag ${f.hostileControl ? "lost" : "cmd"}`}>{f.hostileControl ? `Seized: ${f.commandedBy}` : `Under ${f.commandedBy}`}</span>}</span>
                      <span className="r-pos">{destroyed ? reason : f.unavailable ? <><b>{(whereText(S, state, f).replace(/^Unavailable · ?/, "") || "until further notice").replace(/^./, (ch) => ch.toUpperCase())}</b> · {f.unavailable.reason}</> : <><b>{whereText(S, state, f)}</b>{f.task ? ` · ${f.task}` : ""}{taskDueText(state, f) ? ` (${taskDueText(state, f)})` : ""}</>}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {contactsNow(S, state, SHIPS_BY_ID).length > 0 && (
              <div className="roster contacts">
                <h3 className="sub">Tracked contacts</h3>
                <ul className="board">
                  {contactsNow(S, state, SHIPS_BY_ID).map((c) => (
                    <li key={c.contact.id} className="clickable" role="button" tabIndex={0} aria-label={`${c.contact.name}: details`} onClick={() => setDetail({ kind: "contact", id: c.contact.id })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDetail({ kind: "contact", id: c.contact.id }); } }}>
                      <span className="r-name">{c.contact.name}</span>
                      <span className="muted">{(c.contact.ships ?? []).map((sh) => { const k = SHIPS_BY_ID[sh.classId]; return k ? `${sh.count && sh.count > 1 ? `${sh.count}× ` : ""}${sh.name ? `${sh.name} · ` : ""}${k.name}-class ${k.type.toLowerCase()} · ` : ""; }).join("")}{c.contact.description}</span>
                      <span className="r-pos"><b>{c.status}</b></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {castSeen(S, state).length > 0 && (
              <details className="who">
                <summary>Who's who</summary>
                {["People", ...new Set(castSeen(S, state).map((c) => c.group).filter((g) => g !== "People"))].map((g) => (
                  <div key={g}>
                    <h4>{g}</h4>
                    <ul>{castSeen(S, state).filter((c) => c.group === g).map((c) => <li key={c.name}><b>{c.name}</b> <span className="muted">· {c.role}</span></li>)}</ul>
                  </div>
                ))}
              </details>
            )}
          </div>
        </aside>
      </main>

      <footer className="band foot">
        <span className="export">
          <button type="button" className="btn ghost small" onClick={exportFile} disabled={!state.transmissions.length}>Export campaign</button>
          <button type="button" className="btn ghost small" onClick={copyText} disabled={!state.transmissions.length}>Copy as text</button>
          {exportNote && <span className="muted small-text" role="status">{exportNote}</span>}
          {dev && <span className="badge dev">Testing tools on</span>}
        </span>
        <p className="muted small-text">{S.source?.url ? <>Adapted from "You're the Admiral!" on <a href={S.source.url}>Star Trek Minutiae</a>.</> : <>Original scenario{S.source?.author ? ` by ${S.source.author}` : ""}, in the style of "You're the Admiral!".</>} Personal fan project; not affiliated with Paramount or CBS.</p>
        {confirmReset ? (
          <span className="reset-confirm">Start the scenario over? Your answers will be cleared. <button type="button" className="btn small danger" onClick={reset}>Start over</button> <button type="button" className="btn ghost small" onClick={() => setConfirmReset(false)}>Cancel</button></span>
        ) : (
          <button type="button" className="btn ghost small" onClick={() => setConfirmReset(true)}>Start over</button>
        )}
      </footer>
      {detailView}
    </div>
  );
}
