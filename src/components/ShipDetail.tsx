import { useEffect, useRef } from "react";
import type { ShipClass } from "../engine/shipTypes";

const RATING_LABELS: [keyof ShipClass["ratings"], string][] = [
  ["firepower", "Firepower"], ["defense", "Defense"], ["speed", "Speed"], ["agility", "Agility"], ["sensors", "Sensors"],
  ["science", "Science"], ["endurance", "Endurance"], ["logistics", "Logistics"], ["presence", "Presence"],
];
const ROLE: Record<string, string> = { warship: "Warship", "combat-capable": "Combat-capable", "non-combat": "Non-combat" };
const CATEGORY: Record<string, string> = { capital: "Capital ship", cruiser: "Cruiser", "light-cruiser": "Light cruiser", frigate: "Frigate", scout: "Scout", science: "Science vessel", transport: "Transport" };

export interface DetailRow { label: string; value: React.ReactNode }

interface Props {
  title: string;
  subtitle?: string;
  tags?: React.ReactNode;
  /** This ship's own particulars (position, captain, orders); shown before the class. */
  rows: DetailRow[];
  /** Service record lines, oldest first. */
  record?: string[];
  cls?: ShipClass;
  /** Show the class's Starfleet status (Frontline, Second-line...). Off for other powers' ships. */
  showStatus?: boolean;
  onClose: () => void;
}

/** A detailed view of one ship (or a tracked contact's ship), over the page. */
export function ShipDetail({ title, subtitle, tags, rows, record, cls, showStatus, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); back?.focus?.(); };
  }, [onClose]);

  const specs: DetailRow[] = cls ? [
    { label: "Type", value: `${cls.type} · ${CATEGORY[cls.category] ?? cls.category}` },
    { label: "Role", value: ROLE[cls.combatRole] ?? cls.combatRole },
    ...(showStatus ? [{ label: "Status", value: cls.status }] : []),
    ...(cls.serviceEntry ? [{ label: "In service since", value: String(cls.serviceEntry) }] : []),
    ...(cls.lengthM ? [{ label: "Length", value: `${cls.lengthM.toLocaleString()} m` }] : []),
    ...(cls.crew ? [{ label: "Crew", value: cls.crew.toLocaleString() }] : []),
    ...(cls.evacuation ? [{ label: "Evacuation capacity", value: `${cls.evacuation.toLocaleString()} people` }] : []),
    ...(cls.maxWarp ? [{ label: "Speed", value: `Cruise warp ${cls.cruiseWarp ?? 6}, maximum warp ${cls.maxWarp}` }] : []),
    ...(cls.weapons ? [{ label: "Armament", value: cls.weapons }] : []),
    ...(cls.auxiliaryCraft ? [{ label: "Auxiliary craft", value: cls.auxiliaryCraft }] : []),
  ] : [];

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="ship-detail-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 id="ship-detail-title">{title}{tags}</h2>
            {subtitle && <p className="muted modal-sub">{subtitle}</p>}
          </div>
          <button ref={closeRef} type="button" className="btn ghost small" onClick={onClose} aria-label="Close">Close</button>
        </div>

        {rows.length > 0 && (
          <dl className="detail-rows">
            {rows.map((r, i) => <div key={i}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
          </dl>
        )}

        {record && record.length > 0 && (
          <>
            <h3 className="sub">Service record</h3>
            <ul className="record">{record.map((t, i) => <li key={i}>{t}</li>)}</ul>
          </>
        )}

        {cls && (
          <>
            <h3 className="sub">{cls.name} class</h3>
            <p>{cls.summary}</p>
            <dl className="detail-rows">
              {specs.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
            </dl>
            <div className="sd-ratings" aria-label="Class ratings, out of 10">
              {RATING_LABELS.map(([k, label]) => (
                <div key={k} className="sd-rating">
                  <span className="sd-label">{label}</span>
                  <span className="sd-bar" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < cls.ratings[k] ? "on" : undefined} />)}</span>
                  <span className="sd-val">{cls.ratings[k]}</span>
                </div>
              ))}
            </div>
            <div className="sw">
              {cls.strengths.length > 0 && <div><h4>Strengths</h4><ul>{cls.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div>}
              {cls.weaknesses.length > 0 && <div><h4>Weaknesses</h4><ul>{cls.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul></div>}
            </div>
            {cls.reputation && <p className="muted"><i>{cls.reputation}</i></p>}
          </>
        )}
      </div>
    </div>
  );
}
