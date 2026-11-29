import { useEffect, useState } from "react";
import { SCENARIOS, type ScenarioEntry } from "./scenarios";
import type { GameState } from "./engine/state";
import { migrate, newGame } from "./engine/state";
import { loadGame, saveLocal, saveRemote } from "./engine/storage";
import { clearUndo, isDev } from "./engine/dev";
import { campaignHtml } from "./engine/exportCampaign";
import { saveFile } from "./engine/download";
import { shipsByIdFor } from "./data/ships";

type Status = { kind: "new" } | { kind: "progress"; where: string } | { kind: "complete" } | { kind: "loading" };

/** Where a saved game stands, for the menu. */
function statusOf(entry: ScenarioEntry, g: GameState | null): Status {
  const s = entry.scenario;
  if (!s || !g || !g.transmissions?.length) return { kind: "new" };
  const last = s.stages[s.stages.length - 1];
  const lastDone = g.stageIndex === s.stages.length - 1 && !!last.events?.length && last.events.every((e) => g.submitted?.[`${last.id}:${e.id}`]);
  if (g.review || lastDone) return { kind: "complete" };
  return { kind: "progress", where: s.stages[g.stageIndex]?.title ?? "" };
}

export function Menu({ onPlay }: { onPlay: (id: string) => void }) {
  const [status, setStatus] = useState<Record<string, Status>>(() => Object.fromEntries(SCENARIOS.map((e) => [e.id, { kind: e.scenario ? "loading" : "new" }])));
  const [games, setGames] = useState<Record<string, GameState | null>>({});
  const [confirm, setConfirm] = useState<string | null>(null);
  const [note, setNote] = useState<Record<string, string>>({});

  useEffect(() => {
    for (const e of SCENARIOS) {
      if (!e.scenario) continue;
      loadGame(e.id).then((g) => {
        setGames((s) => ({ ...s, [e.id]: g }));
        setStatus((s) => ({ ...s, [e.id]: statusOf(e, g) }));
      });
    }
  }, []);

  /** Download the campaign record of a saved game, as the in-game Export button does. */
  const exportGame = async (e: ScenarioEntry) => {
    const g = games[e.id];
    if (!e.scenario || !g) return;
    try {
      const byId = shipsByIdFor(e.scenario.shipRoster);
      const st = migrate(e.scenario, { ...newGame(e.scenario), ...g }, byId);
      const r = await saveFile(`${e.id}-campaign.html`, campaignHtml(e.scenario, st, byId));
      setNote((n) => ({ ...n, [e.id]: r === "saved" ? "Campaign record saved." : "Downloading the campaign record." }));
    } catch {
      setNote((n) => ({ ...n, [e.id]: "The file wasn't saved. Open the posting and use Copy as text instead." }));
    }
  };

  /** Erase a posting's progress: a fresh game is saved over it. */
  const restart = (e: ScenarioEntry) => {
    if (!e.scenario) return;
    const fresh = newGame(e.scenario);
    saveLocal(fresh);
    saveRemote(fresh);
    clearUndo(e.id);
    setGames((s) => ({ ...s, [e.id]: fresh }));
    setStatus((s) => ({ ...s, [e.id]: { kind: "new" } }));
    setConfirm(null);
    setNote((n) => ({ ...n, [e.id]: "Progress erased. The posting starts fresh." }));
  };

  return (
    <div className="app menu">
      <header className="band top" data-code="47-0000">
        <div className="top-inner">
          <p className="kicker">Starfleet Command · Sector assignments</p>
          <h1>You're the Admiral</h1>
          <p className="role">Choose your command</p>
        </div>
      </header>
      <main className="menu-list">
        {SCENARIOS.filter((e) => !e.devOnly || isDev()).map((e, i) => {
          const st = status[e.id];
          const ready = !!e.scenario;
          return (
            <section key={e.id} className={`card menu-card${ready ? "" : " locked"}`}>
              <p className="tx-meta">Posting {i + 1} · {e.year} · Complexity: {e.complexity}</p>
              <h2>{e.title}</h2>
              <p>{e.blurb}</p>
              <div className="menu-actions">
                {!ready ? (
                  <span className="badge">Coming next</span>
                ) : st.kind === "loading" ? (
                  <span className="muted">Checking your records…</span>
                ) : (
                  <>
                    <button type="button" className="btn primary" onClick={() => onPlay(e.id)}>
                      {st.kind === "new" ? "Take command" : st.kind === "complete" ? "Review posting" : "Continue"}
                    </button>
                    {st.kind === "progress" && <span className="muted">In progress · {st.where}</span>}
                    {st.kind === "complete" && <span className="muted">Posting complete</span>}
                    {st.kind !== "new" && confirm !== e.id && (
                      <span className="menu-tools">
                        <button type="button" className="btn small" onClick={() => exportGame(e)}>Export record</button>
                        <button type="button" className="btn small" onClick={() => setConfirm(e.id)}>Restart</button>
                      </span>
                    )}
                  </>
                )}
              </div>
              {confirm === e.id && (
                <div className="confirm-row">
                  <span>Erase your progress in {e.title} and start over? This can't be undone; export the record first if you want to keep it.</span>
                  <button type="button" className="btn small danger" onClick={() => restart(e)}>Erase and restart</button>
                  <button type="button" className="btn small" onClick={() => setConfirm(null)}>Cancel</button>
                </div>
              )}
              {note[e.id] && <p className="muted small-text">{note[e.id]}</p>}
            </section>
          );
        })}
      </main>
      <footer className="foot"><p className="muted small-text">Adapted from the "You're the Admiral!" game on Flare SciFi Forums. Personal use.</p></footer>
    </div>
  );
}
