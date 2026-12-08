// Home chores from Maa's list: scrub the plates, sweep the dust, water the plants (without flooding them).
import { useMemo, useState } from 'react';
import { makeT } from '../phone/kit';
import { Timer, useCountdown, type JobGameProps } from './JobRunner';

type Task = 'dishes' | 'sweep' | 'water';
const TASKS: { id: Task; icon: string; title: 'chDishes' | 'chSweep' | 'chWater'; how: 'chDishesHow' | 'chSweepHow' | 'chWaterHow' }[] = [
  { id: 'dishes', icon: '🍽️', title: 'chDishes', how: 'chDishesHow' },
  { id: 'sweep', icon: '🧹', title: 'chSweep', how: 'chSweepHow' },
  { id: 'water', icon: '🪴', title: 'chWater', how: 'chWaterHow' },
];
const STEP = 30, FULL_MIN = 80, FULL_MAX = 100;

export function ChoresGame({ lang, onWin, onLose }: JobGameProps) {
  const t = makeT(lang);
  const [task, setTask] = useState<Task | null>(null);
  const [done, setDone] = useState<Set<Task>>(new Set());
  const [plates, setPlates] = useState([3, 3, 3, 3]);
  const dust = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ x: 8 + ((i * 37 + Math.random() * 20) % 80), y: 10 + ((i * 53 + Math.random() * 30) % 70) })), []);
  const [swept, setSwept] = useState<Set<number>>(new Set());
  const [pots, setPots] = useState([0, 0, 0]);
  const [msg, setMsg] = useState<string | null>(null);
  const allDone = done.size === 3;
  const left = useCountdown(90, onLose, !allDone);

  const finish = (x: Task) => {
    const d = new Set(done).add(x);
    setDone(d);
    window.setTimeout(() => { setTask(null); if (d.size === 3) onWin(); }, 450);
  };
  const scrub = (i: number) => {
    const p = plates.map((v, j) => (j === i ? Math.max(0, v - 1) : v));
    setPlates(p);
    if (p.every((v) => v === 0)) finish('dishes');
  };
  const sweep = (i: number) => {
    const s = new Set(swept).add(i);
    setSwept(s);
    if (s.size === dust.length) finish('sweep');
  };
  const water = (i: number) => {
    const v = pots[i] + STEP;
    if (v > FULL_MAX + 10) { setMsg(t('chOver')); setPots(pots.map((x, j) => (j === i ? 0 : x))); return; }
    const p = pots.map((x, j) => (j === i ? v : x));
    setPots(p); setMsg(null);
    if (p.every((x) => x >= FULL_MIN && x <= FULL_MAX + 10)) finish('water');
  };

  return (
    <div className="jb-game ch">
      <Timer left={left} total={90} lang={lang} />
      {!task && (
        <ul className="ch-list">
          {TASKS.map((x) => (
            <li key={x.id}>
              <button type="button" className={`ch-item${done.has(x.id) ? ' done' : ''}`} disabled={done.has(x.id)} onClick={() => { setTask(x.id); setMsg(null); }}>
                <span className="ch-ic" aria-hidden="true">{x.icon}</span>
                <span><b>{t(x.title)}</b><small>{t(x.how)}</small></span>
                <span className="ch-box" aria-hidden="true">{done.has(x.id) ? '✓' : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {task === 'dishes' && (
        <div className="ch-stage dishes">
          <p className="jb-step">{t('chDishesHow')}</p>
          <div className="ch-plates">
            {plates.map((d, i) => (
              <button key={i} type="button" className="ch-plate" disabled={d === 0} onClick={() => scrub(i)} aria-label={`${t('chDishes')} ${i + 1}`}>
                <span className="ch-dirt" style={{ opacity: d / 3 }} aria-hidden="true" />
                {d === 0 && <span className="ch-shine" aria-hidden="true">✦</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {task === 'sweep' && (
        <div className="ch-stage sweep">
          <p className="jb-step">{t('chSweepHow')}</p>
          <div className="ch-floor">
            {dust.map((d, i) => !swept.has(i) && (
              <button key={i} type="button" className="ch-dust" style={{ left: `${d.x}%`, top: `${d.y}%` }} onClick={() => sweep(i)} aria-label={`${t('chSweep')} ${i + 1}`} />
            ))}
          </div>
        </div>
      )}
      {task === 'water' && (
        <div className="ch-stage water">
          <p className="jb-step">{t('chWaterHow')}</p>
          <div className="ch-pots">
            {pots.map((v, i) => (
              <button key={i} type="button" className="ch-pot" onClick={() => water(i)} aria-label={`${t('chWater')} ${i + 1}: ${v}%`}>
                <span className="ch-plant" aria-hidden="true">🌿</span>
                <span className="ch-gauge" aria-hidden="true"><i style={{ height: `${Math.min(100, v)}%` }} /><b style={{ bottom: `${FULL_MIN}%` }} /></span>
              </button>
            ))}
          </div>
        </div>
      )}
      {msg && <p className="jb-msg bad" role="status">{msg}</p>}
      {task && <div className="jb-acts"><button type="button" className="jb-btn ghost" onClick={() => setTask(null)}>{t('chBack')}</button></div>}
    </div>
  );
}
