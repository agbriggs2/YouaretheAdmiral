import type { Location, MapArt } from "../engine/scenarioTypes";

/* Schematic sector map, drawn from each location's coordinates (34 px per light-year) and the scenario's map art. */
const PX = 34;
const W = 680;

interface Props {
  locations: Location[];
  art?: MapArt;
  title: string;
  starbase: { locationId: string; orbit: string };
  focus?: string;
  onPick?: (id: string) => void;
  /** Tracked foreign forces, positioned in light-years. */
  contacts?: { id: string; name: string; x: number; y: number }[];
}

export function SectorMap({ locations, art, title, starbase, focus, onPick, contacts = [] }: Props) {
  const placed = locations.filter((l) => l.coords).map((l) => ({ l, x: l.coords!.x * PX, y: l.coords!.y * PX }));
  // Show the part of the sector that holds something, at least 420 px tall.
  const ys = [...placed.map((p) => p.y), ...(art?.nebulae ?? []).flatMap((n) => [(n.y - n.ry) * PX, (n.y + n.ry) * PX])];
  let top = Math.max(0, Math.min(...ys, 999) - 60), bottom = Math.min(20 * PX, Math.max(...ys, 0) + 80);
  if (bottom - top < 420) { const grow = 420 - (bottom - top); top = Math.max(0, top - grow / 2); bottom = top + 420; }
  if (art?.regions?.length && top < 60) top = 0;
  const H = bottom - top;
  // And the part across that holds something, at least as wide as it is tall.
  const xs = [...placed.map((p) => p.x), ...(art?.nebulae ?? []).flatMap((n) => [(n.x - n.rx) * PX, (n.x + n.rx) * PX])];
  let left = Math.max(0, Math.min(...xs, W) - 120), right = Math.min(W, Math.max(...xs, 0) + 150);
  if (right - left < H) { const grow = H - (right - left); left = Math.max(0, left - grow / 2); right = Math.min(W, left + H); left = Math.max(0, right - H); }
  // Text and markers keep the same on-screen size however far the map is zoomed in.
  const k = (right - left) / W;
  const at = (id: string) => placed.find((p) => p.l.id === id);
  const sb = at(starbase.locationId);
  const sbPos = sb
    ? starbase.orbit === "star-orbit" ? { x: sb.x - 26 * k, y: sb.y - 22 * k } : starbase.orbit === "planet-orbit" ? { x: sb.x + 22 * k, y: sb.y - 18 * k } : { x: sb.x + 4 * k, y: sb.y - 26 * k }
    : null;
  return (
    <svg style={{ ["--k" as string]: k }} viewBox={`${left} ${top} ${right - left} ${H}`} role="img" aria-label={`Schematic map of ${title}`} className="map">
      <defs>
        <radialGradient id="neb" cx="45%" cy="45%" r="60%">
          <stop offset="0%" stopColor="var(--nebula)" stopOpacity="0.55" />
          <stop offset="70%" stopColor="var(--nebula)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--nebula)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="planet" cx="35%" cy="35%" r="70%">
          <stop offset="0%" stopColor="var(--planet-light)" />
          <stop offset="100%" stopColor="var(--planet-dark)" />
        </radialGradient>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="var(--grid)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x={left} y={top} width={right - left} height={H} fill="url(#grid)" pointerEvents="none" />
      {(art?.regions ?? []).map((r, i) => (
        <g key={i} pointerEvents="none">
          {r.fill && <path d={r.fill} fill="var(--hostile-field)" />}
          {r.edge && <path d={r.edge} fill="none" stroke="var(--accent)" strokeWidth={1.5 * k} strokeDasharray={`${6 * k} ${6 * k}`} />}
          {r.label && r.labelAt && <text x={Math.min(r.labelAt[0], right - 12 * k)} y={Math.max(r.labelAt[1], top + 30 * k)} textAnchor="end" className="map-region">{r.label}</text>}
        </g>
      ))}
      {(art?.nebulae ?? []).map((n, i) => <ellipse key={i} cx={n.x * PX} cy={n.y * PX} rx={n.rx * PX} ry={n.ry * PX} fill="url(#neb)" pointerEvents="none" />)}
      {(art?.lanes ?? []).map((chain, i) => {
        const pts = chain.map(at).filter(Boolean) as { x: number; y: number }[];
        return pts.length > 1 ? <path key={i} d={`M${pts.map((p) => `${p.x} ${p.y}`).join(" L")}`} fill="none" stroke="var(--lane)" strokeWidth={1.5 * k} strokeDasharray={`${2 * k} ${5 * k}`} pointerEvents="none" /> : null;
      })}
      {(art?.stars ?? []).map((s, i) => <circle key={i} cx={s.x * PX} cy={s.y * PX} r={s.r * k} fill="var(--star)" opacity={s.opacity ?? 1} pointerEvents="none" />)}
      {placed.map(({ l, x, y }) => {
        const lab = art?.labels?.[l.id];
        const pos = lab?.position ?? "below";
        const active = focus === l.id || starbase.locationId === l.id;
        const ly = pos === "below" ? y + 34 * k : pos === "above" ? y - 22 * k : y + 6 * k;
        const lx = pos === "right" ? x + 16 * k : pos === "left" ? x - 16 * k : x;
        const anchor = pos === "right" ? "start" : pos === "left" ? "end" : "middle";
        return (
          <g key={l.id} className={`loc${onPick ? " pickable" : ""}`} onClick={() => onPick?.(l.id)}>
            <circle cx={x} cy={y + 10 * k} r={30 * k} fill="transparent" />
            {l.kind === "planet" ? (
              <circle cx={x} cy={y} r={(active ? 13 : 11) * k} fill="url(#planet)" stroke={active ? "var(--accent)" : "none"} strokeWidth={2 * k} />
            ) : (
              <circle cx={x} cy={y} r={4 * k} fill={active ? "var(--accent)" : "var(--ink-soft)"} />
            )}
            <text x={lx} y={ly} textAnchor={anchor} className={`map-label${active ? " on" : ""}`}>{lab?.short ?? l.name}</text>
          </g>
        );
      })}
      {contacts.map((c) => (
        <g key={c.id} className="contact" transform={`translate(${c.x * PX} ${c.y * PX}) scale(${k})`} pointerEvents="none">
          <path d="M0 -9 L8 6 L-8 6 Z" fill="var(--lc-red, #c33)" />
          <text y="-13" textAnchor="middle" className="map-contact">{c.name}</text>
        </g>
      ))}
      {sbPos && (
        <g className="starbase" transform={`translate(${sbPos.x} ${sbPos.y}) scale(${k})`}>
          <circle r="9" fill="var(--bg)" stroke="var(--teal)" strokeWidth="2.5" />
          <circle r="3" fill="var(--teal)" />
          <path d="M-14 0H-9M9 0H14M0 -14V-9M0 9V14" stroke="var(--teal)" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
