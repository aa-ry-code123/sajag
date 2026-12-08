// Gupta Uncle's kirana: work out the change for three customers and hand it back in notes and coins.
import { useMemo, useState } from 'react';
import { makeT } from '../phone/kit';
import { Timer, useCountdown, type JobGameProps } from './JobRunner';

const ITEMS = [
  { name: 'Parle-G', price: 10, icon: '🍪' }, { name: 'Amul milk', price: 33, icon: '🥛' }, { name: 'Maggi', price: 14, icon: '🍜' },
  { name: 'Toor dal 1 kg', price: 145, icon: '🫘' }, { name: 'Bathing soap', price: 38, icon: '🧼' }, { name: 'Eggs ×6', price: 42, icon: '🥚' },
  { name: 'Bread', price: 45, icon: '🍞' }, { name: 'Matchbox', price: 2, icon: '🔥' }, { name: 'Notebook', price: 27, icon: '📓' },
  { name: 'Lemons ×4', price: 20, icon: '🍋' }, { name: 'Peanuts 250 g', price: 36, icon: '🥜' },
];
const NOTES = [500, 200, 100, 50];
const CHANGE = [200, 100, 50, 20, 10, 5, 2, 1];
const NAMES = ['Mehta Aunty', 'Rafiq Bhai', 'Dave Dadi', 'A boy from 5 C', 'Patel Uncle'];

function makeCustomer(seed: number) {
  const pick = [...ITEMS].sort(() => Math.random() - 0.5).slice(0, 2 + (seed % 2));
  const total = pick.reduce((n, i) => n + i.price, 0);
  const paid = [...NOTES].reverse().find((n) => n > total) ?? 500;
  return { name: NAMES[(seed + Math.floor(Math.random() * 5)) % NAMES.length], items: pick, total, paid };
}

export function KiranaGame({ lang, onWin, onLose }: JobGameProps) {
  const t = makeT(lang);
  const customers = useMemo(() => [0, 1, 2].map(makeCustomer), []);
  const [ci, setCi] = useState(0);
  const [given, setGiven] = useState<number[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const left = useCountdown(90, onLose, ci < 3);
  const c = customers[Math.min(ci, 2)];
  const sum = given.reduce((n, x) => n + x, 0);
  const due = c.paid - c.total;
  const give = () => {
    if (sum === due) {
      setMsg({ ok: true, text: t('kiRight') });
      window.setTimeout(() => { setMsg(null); setGiven([]); if (ci === 2) { setCi(3); onWin(); } else setCi(ci + 1); }, 900);
    } else setMsg({ ok: false, text: t('kiWrong', { n: sum }) });
  };
  return (
    <div className="jb-game ki">
      <Timer left={left} total={90} lang={lang} />
      <p className="jb-step">{t('kiCustomer', { n: Math.min(ci + 1, 3), m: 3 })} · <b>{c.name}</b></p>
      <div className="ki-counter">
        <ul className="ki-bill" aria-label={t('kiBill')}>
          {c.items.map((i) => <li key={i.name}><span aria-hidden="true">{i.icon}</span>{i.name}<b>₹{i.price}</b></li>)}
          <li className="tot">{t('kiBill')}<b>₹{c.total}</b></li>
        </ul>
        <div className="ki-paid"><span>{t('kiPaid')}</span><span className={`ki-note n${c.paid}`}>₹{c.paid}</span></div>
      </div>
      <div className="ki-tray" aria-live="polite">
        <span>{t('kiChange')}: <b>₹{sum}</b></span>
        <div className="ki-given">{given.map((g, i) => <i key={i} className={g >= 10 ? `ki-note mini n${g}` : 'ki-coin mini'}>{g}</i>)}</div>
      </div>
      <div className="ki-cash">
        {CHANGE.map((d) => (
          <button key={d} type="button" className={d >= 10 ? `ki-note n${d}` : 'ki-coin'} onClick={() => { setMsg(null); setGiven([...given, d]); }} aria-label={`₹${d}`}>₹{d}</button>
        ))}
      </div>
      {msg && <p className={`jb-msg ${msg.ok ? 'ok' : 'bad'}`} role="status">{msg.text}</p>}
      <div className="jb-acts row">
        <button type="button" className="jb-btn ghost" disabled={!given.length} onClick={() => { setGiven([]); setMsg(null); }}>{t('kiClear')}</button>
        <button type="button" className="jb-btn" disabled={!given.length || !!msg?.ok} onClick={give}>{t('kiGive')}</button>
      </div>
    </div>
  );
}
