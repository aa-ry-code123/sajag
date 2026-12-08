// Safe City: a little map of Palanpur with the crime hotspots (online and street), and how many are cleared.
// Used inside the Case Board and offered to the phone's Map app (prop `mapExtra`). Pure view.
import type { ChapterProgress, Lang, WorldState } from '@sajag/shared';
import { trs } from '@sajag/shared/src/i18nStory';
import { hotspots, safeCity } from '../state/safecity';
import './caseboard.css';

type Locs = Record<string, { x: number; z: number; zone?: string }>;

export function SafeCityPanel({ lang, progress, flags, locations, onWalk, compact }: {
  lang: Lang; progress: ChapterProgress[]; flags: WorldState['flags']; locations?: Locs;
  onWalk?: (loc: string) => void; compact?: boolean;
}) {
  const list = hotspots(progress, flags, locations);
  const sc = safeCity(progress, flags);
  const town = Object.values(locations ?? {}).filter((l) => (l.zone ?? 'town') === 'town');
  const pts = [...town, ...list.filter((h) => h.x !== undefined).map((h) => ({ x: h.x!, z: h.z! }))];
  const minX = Math.min(...pts.map((p) => p.x)) - 20, maxX = Math.max(...pts.map((p) => p.x)) + 20;
  const minZ = Math.min(...pts.map((p) => p.z)) - 20, maxZ = Math.max(...pts.map((p) => p.z)) + 20;
  const W = 300, H = Math.round(W * Math.max(0.55, Math.min(1.1, (maxZ - minZ) / Math.max(1, maxX - minX))));
  const px = (x: number) => ((x - minX) / (maxX - minX)) * W, pz = (z: number) => ((z - minZ) / (maxZ - minZ)) * H;
  const open = list.filter((h) => !h.cleared);
  return (
    <section className={'scx' + (compact ? ' compact' : '')} aria-label={trs('scTitle', lang)}>
      <header className="scx-head">
        <h2>{trs('scTitle', lang)}</h2>
        <div className="scx-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sc.percent}><i style={{ width: `${sc.percent}%` }} /></div>
        <p>{sc.percent}% · {trs('scCleared', lang, { n: sc.cleared, m: sc.total })}</p>
      </header>
      {pts.length > 2 && (
        <svg className="scx-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={trs('scCleared', lang, { n: sc.cleared, m: sc.total })}>
          <rect width={W} height={H} rx="10" className="scx-land" />
          {town.map((l, i) => <circle key={i} cx={px(l.x)} cy={pz(l.z)} r="1.8" className="scx-place" />)}
          {list.filter((h) => h.x !== undefined).map((h) => (
            <g key={h.id} transform={`translate(${px(h.x!)} ${pz(h.z!)})`} className={'scx-spot ' + h.kind + (h.cleared ? ' ok' : '')}>
              {h.cleared ? <><circle r="6" /><path d="M-3 0 l2 2.4 l4 -5" /></> : h.kind === 'cyber' ? <><circle r="7" className="pulse" /><circle r="6" /><path d="M-3 1 a4 4 0 0 1 6 0 M-1.4 2.6 a1.6 1.6 0 0 1 2.8 0" /></> : <><circle r="7" className="pulse" /><rect x="-6" y="-6" width="12" height="12" rx="2" transform="rotate(45)" /><path d="M0 -3 v3.4 M0 2.6 v.4" /></>}
              <title>{h.label}{h.cleared ? ` (${trs('scDone', lang)})` : ''}</title>
            </g>
          ))}
        </svg>
      )}
      {open.length === 0 ? <p className="scx-all">{trs('scAll', lang)}</p> : (
        <ul className="scx-list">
          {(compact ? open.slice(0, 2) : open).map((h) => (
            <li key={h.id} className={h.kind}>
              <span className="scx-kind">{trs(h.kind === 'cyber' ? 'scCyber' : 'scStreet', lang)}</span>
              <b>{h.label}</b>
              <span>{h.text}</span>
              {onWalk && <button type="button" onClick={() => onWalk(h.location)}>{trs('scGo', lang)}</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
