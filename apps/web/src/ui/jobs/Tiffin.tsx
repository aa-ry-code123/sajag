// Annapurna Tiffin Service: match four tiffins to the right shop on a little map of Heera Bazaar.
// Tags give a shop number and a door colour; some shops share one of the two, so both must be read.
import { useMemo, useState } from 'react';
import { makeT } from '../phone/kit';
import { Timer, useCountdown, type JobGameProps } from './JobRunner';

type Col = 'red' | 'blue' | 'green' | 'yellow';
const COLS: Col[] = ['red', 'blue', 'green', 'yellow'];
const HEX: Record<Col, string> = { red: '#d6453a', blue: '#2f63c4', green: '#2f8a4f', yellow: '#e8b417' };
const PEOPLE = ['Mehta', 'Soni', 'Shah', 'Joshi', 'Qureshi', 'Desai'];

function layout() {
  // Six shops; numbers repeat across colours so a quick glance is not enough.
  const nums = [4, 7, 12].sort(() => Math.random() - 0.5);
  const cols = [...COLS].sort(() => Math.random() - 0.5);
  const shops = [
    { n: nums[0], c: cols[0] }, { n: nums[0], c: cols[1] }, { n: nums[1], c: cols[1] },
    { n: nums[1], c: cols[2] }, { n: nums[2], c: cols[3] }, { n: nums[2], c: cols[0] },
  ].sort(() => Math.random() - 0.5).map((s, i) => ({ ...s, id: i }));
  const people = [...PEOPLE].sort(() => Math.random() - 0.5);
  const targets = [...shops].sort(() => Math.random() - 0.5).slice(0, 4);
  return { shops, tiffins: targets.map((s, i) => ({ id: i, name: people[i], shop: s.id })) };
}

export function TiffinGame({ lang, onWin, onLose }: JobGameProps) {
  const t = makeT(lang);
  const { shops, tiffins } = useMemo(layout, []);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const finished = done.size === tiffins.length;
  const left = useCountdown(75, onLose, !finished);
  const deliver = (shopId: number) => {
    if (sel == null) return;
    const tf = tiffins[sel];
    if (tf.shop === shopId) {
      const d = new Set(done).add(sel);
      setDone(d); setSel(null); setMsg(null);
      if (d.size === tiffins.length) window.setTimeout(onWin, 500);
    } else setMsg({ ok: false, text: t('tfWrong') });
  };
  const shopOf = (id: number) => shops.find((s) => s.id === id)!;
  return (
    <div className="jb-game tf">
      <Timer left={left} total={75} lang={lang} />
      <p className="jb-step">{sel != null ? t('tfPick', { name: tiffins[sel].name }) : t('tfDelivered', { n: done.size, m: tiffins.length })}</p>
      <div className="tf-map" role="group" aria-label="Heera Bazaar">
        <span className="tf-road h" aria-hidden="true" /><span className="tf-road v" aria-hidden="true" />
        {shops.map((s) => {
          const got = tiffins.some((tf) => tf.shop === s.id && done.has(tf.id));
          return (
            <button key={s.id} type="button" className={`tf-shop${got ? ' got' : ''}`} style={{ ['--door' as string]: HEX[s.c] }}
              disabled={sel == null || got} onClick={() => deliver(s.id)} aria-label={`${t('tfShop', { n: s.n })}, ${t(`col_${s.c}` as 'col_red')}`}>
              <span className="tf-awning" aria-hidden="true" />
              <b>{s.n}</b>
              <span className="tf-door" aria-hidden="true" />
              {got && <span className="tf-tick" aria-hidden="true">✓</span>}
            </button>
          );
        })}
      </div>
      <ul className="tf-tiffins">
        {tiffins.map((tf, i) => {
          const s = shopOf(tf.shop);
          return (
            <li key={tf.id}>
              <button type="button" className={`tf-box${sel === i ? ' on' : ''}${done.has(i) ? ' done' : ''}`} disabled={done.has(i)} aria-pressed={sel === i} onClick={() => { setSel(i); setMsg(null); }}>
                <span className="tf-tin" aria-hidden="true"><i /><i /><i /></span>
                <span className="tf-tag"><b>{tf.name}</b>{t('tfShop', { n: s.n })}, {t(`col_${s.c}` as 'col_red')}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {msg && <p className={`jb-msg ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.text}</p>}
    </div>
  );
}
