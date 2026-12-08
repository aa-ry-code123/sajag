// Short school moments: standing outside 7 B for period 1, and detention in the library (copying lines).
import { useEffect, useState } from 'react';
import { trS, type Lang } from '@sajag/shared';

const WHISPERS = [
  { who: 'Kabir', text: 'Psst! Divyesh Sir called your name at roll call. Twice.' },
  { who: 'Ananya', text: 'Fractions homework is page 42, all of exercise 2.3. Copy mine later, no, do it yourself!' },
  { who: 'Divyesh Sir', text: 'Come in now. From tomorrow, 7:50 sharp. I am writing this in your diary.' },
];

export function StandOutside({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= WHISPERS.length) return;
    const t = setTimeout(() => setN((x) => x + 1), n === 0 ? 1600 : 2600);
    return () => clearTimeout(t);
  }, [n]);
  const fin = n >= WHISPERS.length;
  return (
    <div className="sc-scrim">
      <section className="stand" role="dialog" aria-modal="true" aria-label={trS('standTitle', lang)}>
        <div className="stand-scene" aria-hidden="true">
          <div className="stand-wall" />
          <div className="stand-door"><span className="stand-plate">VII B</span><span className="stand-window"><i /></span></div>
          <div className="stand-kid"><i /></div>
          <div className="stand-floor" />
        </div>
        <div className="stand-text">
          <h2>{trS('standTitle', lang)}</h2>
          <p className="stand-wait">{trS('standWait', lang)}</p>
          <div className="stand-clock"><i style={{ width: `${(Math.min(n, WHISPERS.length) / WHISPERS.length) * 100}%` }} /></div>
          <ul className="stand-whispers" aria-live="polite">
            {WHISPERS.slice(0, n).map((w) => <li key={w.who} className={w.who === 'Divyesh Sir' ? 'teacher' : ''}><b>{w.who}</b>{w.text}</li>)}
          </ul>
          <button type="button" className="btn" disabled={!fin} onClick={onDone}>{trS('next', lang)}</button>
        </div>
      </section>
    </div>
  );
}

const LINE = 'I will reach school before 8 o\'clock.';

export function Detention({ lang, onDone }: { lang: Lang; onDone: () => void }) {
  const [lines, setLines] = useState<string[]>([]);
  const [cur, setCur] = useState('');
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase().replace(/[’‘]/g, "'");
  const ok = norm(cur) === norm(LINE);
  const fin = lines.length >= 3;
  const submit = () => { if (ok) { setLines((l) => [...l, cur]); setCur(''); } };
  return (
    <div className="sc-scrim">
      <section className="detention" role="dialog" aria-modal="true" aria-label={trS('detTitle', lang)}>
        <header><h2>{trS('detTitle', lang)}</h2><p>{trS('detCopy', lang)}</p></header>
        <p className="det-board">{LINE}</p>
        <div className="det-page">
          {lines.map((l, i) => <p key={i} className="det-done">{l}</p>)}
          {!fin && (
            <label className="det-line">
              <span className="sr-only">{LINE}</span>
              <input autoFocus value={cur} onChange={(e) => setCur(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                className={cur && !norm(LINE).startsWith(norm(cur)) ? 'off' : ''} spellCheck={false} autoComplete="off" aria-label={LINE} />
            </label>
          )}
        </div>
        <footer className="det-foot">
          <span className="det-count">{lines.length} / 3</span>
          {fin ? <button type="button" className="btn" onClick={onDone}>{trS('done', lang)}</button>
            : <button type="button" className="btn" disabled={!ok} onClick={submit}>✓</button>}
        </footer>
      </section>
    </div>
  );
}
