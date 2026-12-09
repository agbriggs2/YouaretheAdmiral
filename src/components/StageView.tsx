import { useEffect, useState } from "react";
import type { FleetRules, Prompt, Scenario, Stage } from "../engine/scenarioTypes";
import type { ShipClass } from "../engine/shipTypes";
import { isCombatVessel, isSingleOnly } from "../engine/shipTypes";
import type { GameState, Transmission } from "../engine/state";
import type { RequestLine } from "../engine/state";
import { classesIn, fillShipNames, nebulaContact, placeShips, advanceClock, activeFactions, moveShips, allocateFleet, applyEffects, checkAssignments, conditionsMet, crewShips, grantChance, makeAvailable, makeUnavailable, readLines, standingChanges, standingLabel, uid } from "../engine/state";
import { saveUndo, readUndo, clearUndo } from "../engine/dev";
import { AssignedFleet } from "./AssignedFleet";
import { catchUp, resolve, writeReview } from "../engine/gm";
import { applyLosses, factLines, pickVariant, playedEvent, variantFlag } from "../engine/mechanics";
import { unitTime } from "../engine/travel";

interface Props {
  scenario: Scenario;
  stage: Stage;
  state: GameState;
  byId: Record<string, ShipClass>;
  setState: (fn: (s: GameState) => GameState) => void;
  onContinue: () => void;
  nextLabel: string;
  nextReady: boolean;
  rules: FleetRules;
  catalogue: ShipClass[];
  isLast: boolean;
  dev: boolean;
}

const SUPPORTED = ["free-text", "choice", "reinforcement", "ship-choice"];

type Unit = {
  key: string;                   // "q2" for the review, "q2:q2-piracy" for an event
  at: number;                    // sector clock, in hours, when the scene happens
  eventId?: string;
  from: string;
  title: string;
  text: string;
  prompts: Prompt[];
  outcomes: import("../engine/scenarioTypes").Outcome[];
  defaultOutcomeId: string;
  gmNotes?: string;
  onEnter?: import("../engine/scenarioTypes").Effect[];
  afterEffects?: import("../engine/scenarioTypes").Effect[];
  facts?: import("../engine/scenarioTypes").Fact[];
  event?: import("../engine/scenarioTypes").GameEvent;   // as written, for picking a variant on entry
};

function errorText(e: unknown): string {
  const err = e as { code?: string; message?: string };
  if (err.code === "rate_limited") return "The channel is busy. Wait a moment, then send again.";
  if (err.code === "not_granted") return "Permission to contact Claude wasn't granted, so the GM can't reply here.";
  return `The transmission failed: ${err.message ?? "unknown error"}. Try again.`;
}

function Reply({ t, scenario }: { t: Transmission; scenario: Scenario }) {
  const name = (id: string) => scenario.factions.find((f) => f.id === id)?.name ?? id;
  return (
    <div className="reply">
      <p className="tx-meta">Incoming transmission · {t.from}</p>
      <h3 className="sub">{t.subject}</h3>
      {t.body.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
      {t.offline && <p className="muted small-text">Standard acknowledgement: the AI game master wasn't available.</p>}
      {(t.changes?.length ?? 0) > 0 && (
        <ul className="changes">
          {t.changes!.map((c) => (
            <li key={c.factionId} className={c.to > c.from ? "up" : "down"}>
              {name(c.factionId)}: {standingLabel(c.from)} → {standingLabel(c.to)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReinforcementForm({ p, state, rules, catalogue, locked, setState }: { p: Extract<Prompt, { kind: "reinforcement" }>; state: GameState; rules: FleetRules; catalogue: ShipClass[]; locked: boolean; setState: Props["setState"] }) {
  const saved = readLines(state, p.id);
  const lines: RequestLine[] = p.slots.map((slot) => saved.find((l) => l.id === slot.id) ?? { id: slot.id, category: slot.categories.length === 1 ? slot.categories[0] : "", count: slot.count, preferredClassId: "", purpose: "" });
  const set = (id: string, patch: Partial<RequestLine>) => {
    const next = lines.map((l) => (l.id === id ? { ...l, ...patch } : l));
    setState((s) => ({ ...s, answers: { ...s.answers, [p.id]: JSON.stringify(next) } }));
  };
  const label = (id: string) => rules.categories.find((c) => c.id === id)?.label ?? id;
  return (
    <ol className="req-lines">
      {p.slots.map((slot) => {
        const l = lines.find((x) => x.id === slot.id)!;
        const pool = classesIn(rules, l.category, catalogue);
        const usedElsewhere = new Set(lines.filter((x) => x.id !== l.id && x.preferredClassId).map((x) => x.preferredClassId));
        const inFleet = new Set(state.fleet.map((f) => f.classId));
        const blocked = (c: ShipClass) => usedElsewhere.has(c.id) ? " · already requested" : isSingleOnly(c) && inFleet.has(c.id) ? " · already in your fleet" : "";
        const prefClass = pool.find((c) => c.id === l.preferredClassId);
        return (
          <li key={slot.id} className="req-line">
            <div className="req-top"><strong className="req-cat">{slot.label}</strong></div>
            <div className="req-fields">
              {slot.categories.length > 1 && (
                <label>
                  <span>Type</span>
                  <select value={l.category} disabled={locked} onChange={(e) => set(slot.id, { category: e.target.value, preferredClassId: "" })}>
                    <option value="">Choose…</option>
                    {slot.categories.map((c) => <option key={c} value={c}>{label(c)}</option>)}
                  </select>
                </label>
              )}
              <label>
                <span>Preferred class</span>
                <select value={l.preferredClassId} disabled={locked || !l.category} onChange={(e) => set(slot.id, { preferredClassId: e.target.value })}>
                  <option value="">No preference</option>
                  {pool.map((c) => <option key={c.id} value={c.id} disabled={!!blocked(c)}>{c.name} ({c.availability}, ~{Math.round(grantChance(rules, c) * 100)}%){blocked(c) || (isSingleOnly(c) ? " · one only" : "")}</option>)}
                </select>
              </label>
              <label className="grow">
                <span>What are they for?</span>
                <input value={l.purpose} disabled={locked} onChange={(e) => set(slot.id, { purpose: e.target.value })} />
              </label>
            </div>
            {isSingleOnly(prefClass) && slot.count > 1 && <p className="repeat-note small-text">{prefClass!.name} is {prefClass!.status === "Experimental" ? "experimental" : "ultra-rare"}: your preference covers one of these {slot.count} ships; Starfleet chooses the rest.</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function StageView({ scenario, stage, state, byId, setState, onContinue, nextLabel, nextReady, rules, catalogue, isLast, dev }: Props) {
  const [busy, setBusy] = useState("");
  const [, bump] = useState(0);
  const [error, setError] = useState<{ key: string; text: string } | null>(null);

  const units: Unit[] = [];
  if (stage.review && stage.prompts?.length) {
    units.push({
      key: stage.id, from: stage.review.from, title: "Your orders", text: "", at: unitTime(stage),
      prompts: stage.prompts, outcomes: stage.review.outcomes, defaultOutcomeId: stage.review.defaultOutcomeId, gmNotes: stage.review.gmNotes,
    });
  }
  for (const written of stage.events ?? []) {
    if (!conditionsMet(state, written.conditions, byId)) continue;
    const key = `${stage.id}:${written.id}`;
    // A branching scene plays as the variant chosen when it opened.
    const ev = playedEvent(written, key, state, byId);
    units.push({
      key, eventId: ev.id, from: ev.from ?? "", title: ev.title, text: ev.text, at: unitTime(stage, ev),
      prompts: ev.prompts.filter((p) => SUPPORTED.includes(p.kind)),
      outcomes: ev.outcomes, defaultOutcomeId: ev.defaultOutcomeId, onEnter: ev.onEnter,
      afterEffects: ev.afterEffects, facts: ev.facts, event: written,
      gmNotes: [ev.gmNotes, ...(ev.conditionalNotes ?? []).filter((n) => conditionsMet(state, n.conditions, byId)).map((n) => n.note), ...(ev.recall ?? []).map((r) => `${r.label}: ${(state.answers[r.promptId] ?? "").trim() || "(the admiral gave none)"}`)].filter(Boolean).join("\n- "),
    });
  }
  const unsupported = (stage.events ?? []).some((ev) => ev.prompts.some((p) => !SUPPORTED.includes(p.kind)));

  // A unit is complete once answered, and any ships it added have duties.
  const added = (u: Unit) => state.fleet.filter((f) => u.prompts.some((p) => p.kind === "reinforcement" && !p.forSuccessor && p.id === f.addedIn));
  const complete = (u: Unit) => !!state.submitted[u.key] && (added(u).length === 0 || checkAssignments(added(u)).ok);
  const lostText = (u: Unit, text: string) => {
    const names = state.departed.filter((d) => d.lostIn === u.key).map((d) => `the ${d.name} (${byId[d.classId]?.name ?? d.classId} class)`);
    return fillShipNames(text.replace("{lost}", names.length ? names.join(" and ") : "one of your ships"), state, byId);
  };
  const firstOpen = units.findIndex((u) => !complete(u));
  const allDone = firstOpen === -1;

  const send = async (u: Unit) => {
    setBusy(u.key);
    setError(null);
    try {
      let working = state;
      if (!state.submitted[`${u.key}:alloc`]) saveUndo(u.key, state);
      const rp = u.prompts.find((p) => p.kind === "reinforcement");
      if (rp && !state.submitted[`${u.key}:alloc`]) {
        const allocated = allocateFleet(rules, { disposition: "", lines: readLines(state, rp.id) }, catalogue, rp.id, 0, Math.random, [...state.fleet, ...state.departed])
          .map((f) => ({ ...f, uid: uid(), assignment: "" }));
        // Reinforcements come from outside the sector and reach the starbase after a delay.
        const eta = rp.kind === "reinforcement" ? rp.arrivesInHours ?? 48 : 0;
        const now = state.clock ?? 0;
        const newShips = crewShips(scenario, state, allocated, byId).map((f) => eta > 0
          ? { ...f, location: "transit", destination: state.starbase.locationId, task: "Arriving from outside the sector", route: { to: state.starbase.locationId, departAt: now, arriveAt: now + eta, fromOutside: true } }
          : f);
        working = { ...working, fleet: [...working.fleet, ...newShips], submitted: { ...working.submitted, [`${u.key}:alloc`]: true } };
        const w = working;
        setState(() => w);
      }
      const r = await resolve(scenario, working, byId, {
        stage, event: u.eventId ? stage.events?.find((e) => e.id === u.eventId) : undefined,
        from: u.from, title: u.title, situation: lostText(u, u.text) || stage.briefing, prompts: u.prompts,
        outcomes: u.outcomes, defaultOutcomeId: u.defaultOutcomeId, gmNotes: u.gmNotes,
        facts: factLines(scenario, working, u.facts, byId).slice(0, -1),
      });
      setState((s) => {
        // A choice with a flag records the option picked, for later conditions.
        const flags = { ...s.flags };
        for (const p of u.prompts) if (p.kind === "choice" && p.flag) {
          const o = p.options.find((x) => x.label === s.answers[p.id]);
          if (o) flags[p.flag] = o.id;
        }
        // Battle losses first (among the ships that were there), then the GM's ship moves and new characters, then the outcome's effects.
        const hit = r.outcome.losses ? applyLosses({ ...s, flags }, r.outcome.losses.at, r.outcome.losses.maxDestroyed, r.losses ?? [], `Lost in action: ${u.title}`, u.key, stage.id, byId) : { ...s, flags };
        // The GM may take ships out of action or bring them back, before moving the ones that can move.
        const byName = (n: string) => new Set(hit.fleet.filter((f) => f.name.toLowerCase() === n.toLowerCase()).map((f) => f.uid));
        let st2 = hit;
        for (const su of r.statusUpdates ?? []) {
          st2 = { ...st2, fleet: su.available ? makeAvailable(scenario, st2, byName(su.ship)) : makeUnavailable(st2, byName(su.ship), su.reason ?? "Out of action", su.hours, undefined, { outOfContact: su.outOfContact, checkInEvery: su.checkInHours }) };
        }
        const moved0 = moveShips(scenario, st2, r.shipUpdates ?? [], byId);
        const moved = nebulaContact(scenario, { ...st2, fleet: moved0 }, r.shipUpdates ?? [], new Set((r.statusUpdates ?? []).map((x) => x.ship.toLowerCase())));
        const base = { ...st2, fleet: moved, cast: [...hit.cast, ...(r.newCharacters ?? []).filter((c) => !hit.cast.some((x) => x.name === c.name))] };
        const after = applyEffects(applyEffects(base, r.outcome.effects, stage.id, byId, u.key, scenario), u.afterEffects, stage.id, byId, u.key, scenario);
        const t: Transmission = {
          stageId: stage.id, eventId: u.eventId, outcomeId: r.outcome.id, outcomeLabel: r.outcome.label,
          from: r.speaker ?? u.from, subject: r.subject, body: r.body, offline: r.offline,
          changes: standingChanges(base, after),
        };
        return {
          ...after,
          transmissions: [...after.transmissions.filter((x) => !(x.stageId === stage.id && x.eventId === u.eventId)), t],
          log: [...after.log, { stageId: stage.id, text: `${u.title}: ${r.outcome.label}` }],
          submitted: { ...after.submitted, [u.key]: true },
        };
      });
    } catch (e) {
      setError({ key: u.key, text: errorText(e) });
    } finally {
      setBusy("");
    }
  };

  // Between questions: when the clock jumps (three days or more) into a later stage, the GM first settles
  // what the admiral's standing orders led to in the gap, before the stage's first scene opens.
  const stageStart = (stage.atDay ?? 0) * 24;
  const intervalKey = `${stage.id}:interval`;
  const needInterval = scenario.stages.indexOf(stage) >= 2 && !state.submitted[intervalKey]
    && !units.some((u) => state.submitted[`${u.key}:seen`]) && state.intervalFrom !== undefined && stageStart - state.intervalFrom >= (stage.statusReport ? 1 : 72);
  const [intervalBusy, setIntervalBusy] = useState(false);
  const [intervalError, setIntervalError] = useState("");
  const runInterval = async () => {
    setIntervalBusy(true);
    setIntervalError("");
    try {
      const from = state.intervalFrom ?? state.clock ?? 0;
      const r = await catchUp(scenario, advanceClock(scenario, state, stageStart), byId, stage, from);
      setState((s0) => {
        let s = advanceClock(scenario, s0, stageStart);
        const byName = (n: string) => new Set(s.fleet.filter((f) => f.name.toLowerCase() === n.toLowerCase()).map((f) => f.uid));
        // Back-in-contact ships first, then positions, then anyone still (or newly) out of contact.
        for (const su of r.statusUpdates.filter((x) => x.available)) s = { ...s, fleet: makeAvailable(scenario, s, byName(su.ship)) };
        s = { ...s, fleet: placeShips(scenario, s, r.placements) };
        for (const su of r.statusUpdates.filter((x) => !x.available)) {
          s = { ...s, fleet: makeUnavailable(s, byName(su.ship), su.reason ?? "Out of contact", su.hours, undefined, { outOfContact: su.outOfContact, checkInEvery: su.checkInHours }) };
        }
        const t: Transmission = { stageId: stage.id, eventId: "interval", outcomeId: "interval", outcomeLabel: "Between questions", from: r.from, subject: r.subject, body: r.body, offline: r.offline, changes: [] };
        return { ...s, transmissions: [...s.transmissions, t], submitted: { ...s.submitted, [intervalKey]: true } };
      });
    } catch (e) {
      setIntervalError(errorText(e));
    } finally {
      setIntervalBusy(false);
    }
  };
  useEffect(() => {
    if (needInterval && !intervalBusy && !intervalError) void runInterval();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needInterval, stage.id]);
  const interval = state.transmissions.find((t) => t.stageId === stage.id && t.eventId === "interval");

  // Entry effects (e.g. a ship lost before the player responds) apply once, when the unit opens.
  const openUnit = needInterval ? undefined : units[firstOpen];
  const openKey = openUnit?.key;
  useEffect(() => {
    // Opening a scene moves the sector clock to its time; ships whose journeys are done arrive.
    if (!openUnit) return;
    const u = openUnit;
    setState((s0) => {
      let s = s0;
      if (!s.submitted[`${u.key}:seen`] || (s.clock ?? 0) < u.at) s = { ...advanceClock(scenario, s, u.at), submitted: { ...s.submitted, [`${u.key}:seen`]: true } };
      // A branching scene picks its variant now, with the clock at the scene's time, and keeps it.
      if (u.event?.variants?.length && s.flags[variantFlag(u.key)] === undefined) {
        s = { ...s, flags: { ...s.flags, [variantFlag(u.key)]: pickVariant(u.event, s, byId)?.id ?? "as-written" } };
      }
      if (!s.submitted[`${u.key}:entered`]) {
        const onEnter = u.event ? playedEvent(u.event, u.key, s, byId).onEnter : u.onEnter;
        if (onEnter?.length) s = { ...applyEffects(s, onEnter, stage.id, byId, u.key, scenario), submitted: { ...s.submitted, [`${u.key}:entered`]: true } };
      }
      return s;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey]);

  // Testing only: put the state back to just before the latest scene was sent, keeping the typed answer.
  const undo = dev ? readUndo(state.scenarioId) : null;
  const revise = (u: Unit) => {
    if (!undo || undo.key !== u.key) return;
    const keep = Object.fromEntries(u.prompts.map((p) => [p.id, state.answers[p.id] ?? ""]));
    setState(() => ({ ...undo.state, answers: { ...undo.state.answers, ...keep } }));
    clearUndo(state.scenarioId);
    bump((n) => n + 1);
  };

  // End of the scenario: the review of the whole posting, requested once.
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const requestReview = async () => {
    setReviewBusy(true);
    setReviewError("");
    try {
      const t = await writeReview(scenario, state, byId);
      setState((s) => ({ ...s, review: t }));
    } catch (e) {
      setReviewError(errorText(e));
    } finally {
      setReviewBusy(false);
    }
  };
  useEffect(() => {
    if (allDone && isLast && !state.review && !reviewBusy && !reviewError) requestReview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone, isLast]);

  const departedHere = [...state.departed, ...state.fleet.filter((f) => f.unavailable).map((f) => ({ ...f, reason: f.unavailable!.reason }))]
    .filter((d) => state.log.some((l) => l.stageId === stage.id && l.text.startsWith(d.name)));

  return (
    <>
      <section className="card briefing">
        <h2>{stage.title}</h2>
        <p className="lead">{stage.briefing}</p>
        {departedHere.length > 0 && (
          <div className="departed">
            <h3 className="sub">No longer under your command</h3>
            <ul>{departedHere.map((d) => <li key={d.uid}><b>{d.name}</b> ({byId[d.classId]?.name} class) · {d.reason}</li>)}</ul>
          </div>
        )}
        {interval && (
          <div className="interval">
            <h3 className="sub">Status Report</h3>
            <p className="muted small">{interval.from}</p>
            {interval.body.split(/\n+/).map((para, i) => <p key={i}>{para}</p>)}
          </div>
        )}
        {needInterval && (
          <div className="interval">
            <h3 className="sub">Status Report</h3>
            {intervalError
              ? <p className="error">{intervalError} <button type="button" className="btn small" onClick={() => void runInterval()}>Try again</button></p>
              : <p className="muted">Your staff are catching up on what happened since the last orders…</p>}
          </div>
        )}
        {units.length > 1 && (
          <ol className="unit-steps">
            {units.map((u, i) => <li key={u.key} className={complete(u) ? "done" : i === firstOpen ? "now" : ""}>{u.title}</li>)}
          </ol>
        )}
      </section>

      {!needInterval && units.map((u, i) => {
        if (i > firstOpen && firstOpen !== -1) return null;
        const done = !!state.submitted[u.key];
        const reply = state.transmissions.find((t) => t.stageId === stage.id && t.eventId === u.eventId);
        const ready = u.prompts.every((p) => p.kind === "reinforcement"
          ? p.slots.every((slot) => { const l = readLines(state, p.id).find((x) => x.id === slot.id); return !!l?.category && !!l.purpose.trim(); })
          : (state.answers[p.id] ?? "").trim().length > 0);
        const newShips = added(u);
        return (
          <section key={u.key} className={`card event${done ? " resolved" : ""}`}>
            {u.eventId ? (
              <>
                <p className="tx-meta">{u.from ? `Report · ${u.from}` : "Report"}</p>
                <h2>{u.title}</h2>
                {lostText(u, u.text).split(/\n+/).map((para, k) => <p key={k}>{para}</p>)}
                {!done && u.facts?.length ? (
                  <div className="facts">
                    <p className="tx-meta">Status</p>
                    <ul>{factLines(scenario, state, u.facts, byId).map((l) => <li key={l}>{l}</li>)}</ul>
                  </div>
                ) : null}
              </>
            ) : (
              <h2><span className="step">{i + 1}</span>{u.title}</h2>
            )}
            {u.prompts.map((p) => (
              <div key={p.id} className="field">
                <span>{p.text}</span>
                {p.kind === "reinforcement" ? (
                  <ReinforcementForm p={p} state={state} rules={rules} catalogue={catalogue} locked={done || busy === u.key} setState={setState} />
                ) : p.kind === "ship-choice" ? (
                  <div className="orbit" role="radiogroup">
                    {state.fleet.filter((f) => !f.hostileControl && !f.unavailable && !(f.route?.fromOutside && f.route.arriveAt > (state.clock ?? 0)) && (!p.combatOnly || isCombatVessel(byId[f.classId])) && (!p.notFlagship || state.answers["q1-flagship"] !== f.uid)).map((f) => (
                      <label key={f.uid} className={`radio${state.answers[p.id] === f.name ? " on" : ""}`}>
                        <input type="radio" name={p.id} disabled={done} checked={state.answers[p.id] === f.name} onChange={() => setState((s) => ({ ...s, answers: { ...s.answers, [p.id]: f.name } }))} />
                        {f.name} <span className="muted">· {byId[f.classId]?.name}</span>
                      </label>
                    ))}
                  </div>
                ) : p.kind === "choice" ? (
                  <div className="orbit" role="radiogroup">
                    {p.options.map((o) => (
                      <label key={o.id} className={`radio${state.answers[p.id] === o.label ? " on" : ""}`}>
                        <input type="radio" name={p.id} disabled={done} checked={state.answers[p.id] === o.label} onChange={() => setState((s) => ({ ...s, answers: { ...s.answers, [p.id]: o.label } }))} />
                        {o.label}
                      </label>
                    ))}
                  </div>
                ) : (
                  <textarea rows={"short" in p && p.short ? 3 : 5} placeholder={"short" in p && p.short ? "A few sentences" : undefined} value={state.answers[p.id] ?? ""} disabled={done || busy === u.key} onChange={(e) => setState((s) => ({ ...s, answers: { ...s.answers, [p.id]: e.target.value } }))} aria-label={p.text} />
                )}
              </div>
            ))}
            {!done && (
              <>
                <button type="button" className="btn primary" disabled={!ready || !!busy} onClick={() => send(u)}>
                  {busy === u.key ? "Awaiting reply…" : "Send orders"}
                </button>
                {error?.key === u.key && <p className="error" role="alert">{error.text}</p>}
              </>
            )}
            {reply && <Reply t={reply} scenario={scenario} />}
            {dev && done && undo?.key === u.key && (
              <button type="button" className="btn ghost small dev" onClick={() => revise(u)}>Revise this answer (testing)</button>
            )}
            {done && newShips.length > 0 && (
              <div className="new-ships">
                <h3 className="sub">New arrivals</h3>
                <p>Give each new ship a duty and a primary mission.</p>
                <AssignedFleet fleet={newShips} byId={byId} assignments={rules.assignments} locked={false}
                  onChange={(changed) => setState((s) => ({ ...s, fleet: s.fleet.map((f) => changed.find((c) => c.uid === f.uid) ?? f) }))} />
              </div>
            )}
          </section>
        );
      })}

      {allDone && isLast && (
        <section className="card transmission">
          <p className="tx-meta">Scenario complete</p>
          <h2>{scenario.title}: command handed over</h2>
          <p>Your time in {scenario.title} is done. Where things stand as you leave:</p>
          <ul className="changes">
            {activeFactions(scenario, state).map((f) => <li key={f.id}>{f.name}: {standingLabel(state.standings[f.id] ?? 0)}</li>)}
          </ul>
          <p className="muted small-text">{state.fleet.filter((f) => !f.unavailable).length} ships remain in the sector; {state.departed.length + state.fleet.filter((f) => f.unavailable).length} left your command or went out of action along the way. Your game is saved.</p>
        </section>
      )}
      {allDone && isLast && (
        <section className="card transmission review">
          <p className="tx-meta">Review of your posting · {scenario.debrief?.from ?? "Starfleet Command"}</p>
          {state.review ? (
            <>
              <h2>{state.review.subject}</h2>
              {state.review.body.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
              {state.review.offline && <button type="button" className="btn ghost small" onClick={requestReview}>Request the full review</button>}
            </>
          ) : reviewBusy ? (
            <p className="muted">Starfleet Command is reviewing your reports…</p>
          ) : (
            <>
              {reviewError && <p className="error" role="alert">{reviewError}</p>}
              <button type="button" className="btn primary" onClick={requestReview}>Request your review</button>
            </>
          )}
          {dev && state.review && <button type="button" className="btn ghost small dev" onClick={() => setState((s) => ({ ...s, review: undefined }))}>Clear review (testing)</button>}
        </section>
      )}
      {allDone && !isLast && (
        <section className="card transmit">
          {unsupported && <p className="muted small-text">Some parts of this stage aren't playable yet.</p>}
          <button type="button" className="btn primary" disabled={!nextReady} onClick={onContinue}>{nextLabel}</button>
          {!nextReady && <p className="muted small-text">The next stage comes in a later build. Your answers are saved.</p>}
        </section>
      )}
    </>
  );
}
