// Shree Diamond Works (Papa's workshop): sort nine rough diamonds into small, medium and large trays.
import { useMemo, useState } from 'react';
import { makeT } from '../phone/kit';
import { Timer, useCountdown, type JobGameProps } from './JobRunner';

type Size = 0 | 1 | 2;
const RANGE: [number, number][] = [[14, 20], [26, 32], [38, 46]];
const KEYS = ['wsSmall', 'wsMedium', 'wsLarge'] as const;

/** An irregular rough-stone outline: a jittered octagon. */
function stonePath(seed: number) {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8 + ((seed * 13 + i * 7) % 5) * 0.06;
    const r = 0.78 + (((seed * 31 + i * 17) % 9) / 9) * 0.22;
    pts.push(`${(50 + Math.cos(a) * 46 * r).toFixed(1)},${(50 + Math.sin(a) * 46 * r).toFixed(1)}`);
  }
  return 'M' + pts.join('L') + 'Z';
}

export function WorkshopGame({ lang, onWin, onLose }: JobGameProps) {
  const t = makeT(lang);
  const stones = useMemo(() => {
    const sizes: Size[] = [0, 0, 0, 1, 1, 1, 2, 2, 2];
    return sizes.sort(() => Math.random() - 0.5).map((s, i) => {
      const [a, b] = RANGE[s];
      return { id: i, size: s, px: Math.round(a + Math.random() * (b - a)), path: stonePath(i + Math.floor(Math.random() * 50)), tint: 0.75 + Math.random() * 0.25 };
    });
  }, []);
  const [sel, setSel] = useState<number | null>(null);
  const [sorted, setSorted] = useState<Record<number, Size>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const leftCount = stones.length - Object.keys(sorted).length;
  const left = useCountdown(60, onLose, leftCount > 0);
  const drop = (tray: Size) => {
    if (sel == null) return;
    if (stones[sel].size === tray) {
      const s = { ...sorted, [sel]: tray };
      setSorted(s); setSel(null); setMsg(null);
      if (Object.keys(s).length === stones.length) window.setTimeout(onWin, 400);
    } else setMsg(t('wsWrong'));
  };
  const Stone = ({ s, mini }: { s: (typeof stones)[number]; mini?: boolean }) => (
    <svg viewBox="0 0 100 100" style={{ width: mini ? s.px * 0.55 : s.px, height: mini ? s.px * 0.55 : s.px, opacity: s.tint }} aria-hidden="true">
      <path d={s.path} fill="#dfe8ea" stroke="#8fa4aa" strokeWidth="3" />
      <path d={s.path} fill="url(#ws-sheen)" />
    </svg>
  );
  return (
    <div className="jb-game ws">
      <svg width="0" height="0" aria-hidden="true"><defs><linearGradient id="ws-sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".9" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#7fb6c4" stopOpacity=".5" /></linearGradient></defs></svg>
      <Timer left={left} total={60} lang={lang} />
      <p className="jb-step">{t('wsLeft', { n: leftCount })}</p>
      <div className="ws-cloth" role="group">
        {stones.map((s, i) => sorted[i] === undefined && (
          <button key={s.id} type="button" className={`ws-stone${sel === i ? ' on' : ''}`} aria-pressed={sel === i} aria-label={`${i + 1}`} onClick={() => { setSel(i); setMsg(null); }}>
            <Stone s={s} />
          </button>
        ))}
      </div>
      <div className="ws-trays">
        {([0, 1, 2] as Size[]).map((tray) => (
          <button key={tray} type="button" className="ws-tray" disabled={sel == null} onClick={() => drop(tray)}>
            <span className="ws-ref" aria-hidden="true" style={{ width: RANGE[tray][1], height: RANGE[tray][1] }} />
            <b>{t(KEYS[tray])}</b>
            <span className="ws-in" aria-hidden="true">{stones.filter((s) => sorted[s.id] === tray).map((s) => <Stone key={s.id} s={s} mini />)}</span>
          </button>
        ))}
      </div>
      {msg && <p className="jb-msg bad" role="status">{msg}</p>}
    </div>
  );
}
