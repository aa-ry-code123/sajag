// The hands-on moments inside a class. Every activity reports a score from 0 to 1 through onDone.
import { useEffect, useMemo, useRef, useState } from 'react';
import { checkPassword, trS, type Lang } from '@sajag/shared';
import { BOOKS, MATCH_SETS, TRICK_MSGS, URL_ROUNDS, type Mcq } from './lessons';
import { useDrag } from './drag';

interface P { lang: Lang; onDone: (score: number) => void; playerName?: string }
const shuffle = <T,>(a: readonly T[], seed: number) => {
  const r = [...a]; let s = seed || 1;
  for (let i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
};
const fmtRs = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

function Foot({ children }: { children: React.ReactNode }) { return <div className="act-foot">{children}</div>; }

// ---------- multiple choice ----------
export function McqStep({ q, lang, onDone }: P & { q: Mcq }) {
  const [pick, setPick] = useState<number | null>(null);
  const ok = pick === q.a;
  return (
    <div className="act act-mcq">
      <p className="act-q">{q.q}</p>
      <div className="act-opts" role="group">
        {q.opts.map((o, i) => (
          <button key={i} type="button" disabled={pick !== null} onClick={() => setPick(i)}
            className={'act-opt' + (pick !== null && i === q.a ? ' right' : '') + (pick === i && !ok ? ' wrongpick' : '')}>{o}</button>
        ))}
      </div>
      {pick !== null && (
        <Foot>
          <p className={'act-verdict ' + (ok ? 'ok' : 'no')}><b>{trS(ok ? 'correct' : 'wrong', lang)}</b> {q.why}</p>
          <button type="button" className="btn small" autoFocus onClick={() => onDone(ok ? 1 : 0)}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- Maths: "1% a day" ----------
export function CompoundStep({ lang, onDone }: P) {
  const [d, setD] = useState(30);
  const [seenYear, setSeen] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const coin = 1000 * Math.pow(1.01, d);
  const fd = 1000 * (1 + 0.07 * d / 365);
  const W = 300, H = 120, max = 1000 * Math.pow(1.01, 365);
  const pts = (f: (x: number) => number) => Array.from({ length: 74 }, (_, i) => { const x = i * 5; return `${(x / 365) * W},${H - (f(x) / max) * H}`; }).join(' ');
  const opts = ['₹1,365', '₹4,650', '₹37,800', '₹10,000'];
  return (
    <div className="act act-compound">
      <p className="act-q">An ad on TV: <b>"HeeraCoin: digital diamonds, 1% profit every day!"</b> Put in ₹1,000 and slide the days.</p>
      <div className="cmp-chart">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={pts((x) => 1000 * (1 + 0.07 * x / 365))} fill="none" stroke="#2e8b57" strokeWidth="2.5" />
          <polyline points={pts((x) => (x <= d ? 1000 * Math.pow(1.01, x) : NaN)).split(' ').filter((p) => !p.includes('NaN')).join(' ')} fill="none" stroke="#e2463c" strokeWidth="2.5" />
          <line x1={(d / 365) * W} x2={(d / 365) * W} y1="0" y2={H} stroke="#1c2526" strokeOpacity=".25" strokeDasharray="3 3" />
        </svg>
        <div className="cmp-read">
          <span className="cmp-coin">HeeraCoin promise <b>{fmtRs(coin)}</b></span>
          <span className="cmp-fd">Bank FD at 7% a year <b>{fmtRs(fd)}</b></span>
        </div>
      </div>
      <label className="cmp-slide">
        <span>Day {d}</span>
        <input type="range" min={0} max={365} value={d} onChange={(e) => { const v = Number(e.target.value); setD(v); if (v >= 300) setSeen(true); }} aria-label="Days" />
      </label>
      {!seenYear ? <p className="act-tip">Slide towards a full year (365 days).</p> : (
        <>
          <p className="act-q">So after one year, ₹1,000 at "1% a day" would be about…</p>
          <div className="act-opts">
            {opts.map((o, i) => <button key={o} type="button" disabled={pick !== null} className={'act-opt' + (pick !== null && i === 2 ? ' right' : '') + (pick === i && i !== 2 ? ' wrongpick' : '')} onClick={() => setPick(i)}>{o}</button>)}
          </div>
        </>
      )}
      {pick !== null && (
        <Foot>
          <p className={'act-verdict ' + (pick === 2 ? 'ok' : 'no')}><b>{trS(pick === 2 ? 'correct' : 'wrong', lang)}</b> 1.01 multiplied 365 times is about 37.8, so ₹37,800. That is over 3,600% a year; banks pay about 7%. No honest business can pay that. Schemes like this pay early people with new people's money, until they vanish.</p>
          <button type="button" className="btn small" onClick={() => onDone(pick === 2 ? 1 : 0.3)}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- Maths: simple interest ----------
export function InterestStep({ lang, onDone }: P) {
  const [v, setV] = useState('');
  const [checked, setChecked] = useState(false);
  const ok = Number(v.replace(/[^\d.]/g, '')) === 700;
  return (
    <div className="act act-interest">
      <p className="act-q">Papa keeps ₹5,000 in a bank fixed deposit at 7% simple interest for 2 years. How much interest does he earn?</p>
      <div className="si-card"><span>SI =</span><span className="frac"><i>P × R × T</i><i>100</i></span><span>=</span><span className="frac"><i>5000 × 7 × 2</i><i>100</i></span></div>
      <label className="si-input">₹ <input inputMode="numeric" value={v} disabled={checked} onChange={(e) => setV(e.target.value)} aria-label="Interest in rupees" onKeyDown={(e) => { if (e.key === 'Enter' && v) setChecked(true); }} /></label>
      {!checked ? <Foot><span /><button type="button" className="btn small" disabled={!v} onClick={() => setChecked(true)}>{trS('check', lang)}</button></Foot> : (
        <Foot>
          <p className={'act-verdict ' + (ok ? 'ok' : 'no')}><b>{trS(ok ? 'correct' : 'wrong', lang)}</b> 5000 × 7 × 2 ÷ 100 = ₹700. After 2 years he has ₹5,700: slow, steady and real.</p>
          <button type="button" className="btn small" onClick={() => onDone(ok ? 1 : 0)}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- Science: litmus ----------
const BEAKERS = [
  { id: 'lemon', name: 'Lemon juice', kind: 'acid', fill: '#f6e27a' },
  { id: 'soap', name: 'Soap solution', kind: 'base', fill: '#d9ecf5' },
  { id: 'vinegar', name: 'Vinegar', kind: 'acid', fill: '#f3ead2' },
  { id: 'soda', name: 'Baking soda solution', kind: 'base', fill: '#eef4f7' },
  { id: 'sugar', name: 'Sugar solution', kind: 'neutral', fill: '#f7f7f2' },
] as const;
type Kind = 'acid' | 'base' | 'neutral';
export function LitmusStep({ lang, onDone }: P) {
  const [tests, setTests] = useState<Record<string, ('red' | 'blue')[]>>({});
  const [tags, setTags] = useState<Record<string, Kind>>({});
  const [checked, setChecked] = useState(false);
  const [sel, setSel] = useState<'red' | 'blue' | null>(null);
  const dip = (strip: string, beaker: string | null) => {
    if (!beaker || (strip !== 'red' && strip !== 'blue')) return;
    setTests((t) => ({ ...t, [beaker]: [...new Set([...(t[beaker] ?? []), strip as 'red' | 'blue'])] }));
    setSel(null);
  };
  const { handle, ghost } = useDrag(dip, (id) => setSel((s) => (s === id ? null : (id as 'red' | 'blue'))));
  const result = (b: typeof BEAKERS[number], strip: 'red' | 'blue') => (b.kind === 'acid' ? 'red' : b.kind === 'base' ? 'blue' : strip);
  const score = BEAKERS.filter((b) => tags[b.id] === b.kind).length;
  const strip = (c: 'red' | 'blue', after?: 'red' | 'blue') => <span className={`strip s-${c}`}><i className={after ? `s-${after}` : ''} /></span>;
  return (
    <div className="act act-litmus">
      <p className="act-q">Drag a litmus strip into each beaker (or tap a strip, then a beaker). Then mark each one: acid, base or neutral.</p>
      <div className="lit-strips">
        {(['red', 'blue'] as const).map((c) => (
          <button key={c} type="button" className={'lit-strip-btn' + (sel === c ? ' sel' : '')} {...handle(c, strip(c))} aria-pressed={sel === c}>
            {strip(c)}<span>{c === 'red' ? 'Red litmus' : 'Blue litmus'}</span>
          </button>
        ))}
      </div>
      <div className="lit-row">
        {BEAKERS.map((b) => (
          <div key={b.id} className="lit-beaker" data-drop={b.id} onClick={() => sel && dip(sel, b.id)}>
            <svg viewBox="0 0 60 70" aria-hidden="true"><path d="M8 4h44v6l-4 2v50a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V12l-4-2z" fill="#fff" fillOpacity=".55" stroke="#5d7b85" strokeWidth="2" /><path d="M13 30h34v32a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" fill={b.fill} /></svg>
            <div className="lit-tests">{(tests[b.id] ?? []).map((s) => <span key={s}>{strip(s, result(b, s))}</span>)}</div>
            <b>{b.name}</b>
            <div className="lit-tags" role="group" aria-label={b.name}>
              {(['acid', 'base', 'neutral'] as Kind[]).map((k) => (
                <button key={k} type="button" disabled={checked} className={'lit-tag' + (tags[b.id] === k ? ' on' : '') + (checked && b.kind === k ? ' right' : '') + (checked && tags[b.id] === k && b.kind !== k ? ' wrongpick' : '')}
                  onClick={(e) => { e.stopPropagation(); setTags((t) => ({ ...t, [b.id]: k })); }}>{k}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {ghost}
      <Foot>
        {checked ? <p className="act-verdict ok"><b>{score} / 5.</b> Acids turn blue litmus red; bases turn red litmus blue; neutral solutions change neither.</p> : <span className="act-tip">{Object.keys(tags).length} / 5</span>}
        {checked ? <button type="button" className="btn small" onClick={() => onDone(score / 5)}>{trS('next', lang)}</button>
          : <button type="button" className="btn small" disabled={Object.keys(tags).length < 5} onClick={() => setChecked(true)}>{trS('check', lang)}</button>}
      </Foot>
    </div>
  );
}

// ---------- Science: circuit ----------
const THINGS = [
  { id: 'nail', name: 'Iron nail', conductor: true, icon: '📌' },
  { id: 'scale', name: 'Plastic scale', conductor: false, icon: '📏' },
  { id: 'copper', name: 'Copper wire', conductor: true, icon: '〰️' },
  { id: 'eraser', name: 'Rubber eraser', conductor: false, icon: '🧽' },
  { id: 'spoon', name: 'Steel spoon', conductor: true, icon: '🥄' },
  { id: 'bangle', name: 'Glass bangle', conductor: false, icon: '⭕' },
];
export function CircuitStep({ lang, onDone }: P) {
  const [inGap, setInGap] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [found, setFound] = useState<Record<string, boolean>>({});
  const thing = THINGS.find((t) => t.id === inGap);
  const glow = closed && !!thing?.conductor;
  useEffect(() => { if (closed && thing) setFound((f) => ({ ...f, [thing.id]: thing.conductor })); }, [closed, thing]);
  const { handle, ghost } = useDrag((id, target) => { if (target === 'gap') setInGap(id); }, (id) => setInGap(id));
  const conductors = THINGS.filter((t) => found[t.id] === true).length;
  return (
    <div className="act act-circuit">
      <p className="act-q">A cell, a switch and a bulb, with a gap in the wire. Put things in the gap, close the switch, and find the three that let current flow.</p>
      <div className="cir-board">
        <svg viewBox="0 0 320 170" className="cir-svg" role="img" aria-label={glow ? 'Bulb glowing' : 'Bulb off'}>
          <path d="M40 40 H130 M190 40 H280 V130 H200 M140 130 H40 V40" fill="none" stroke="#b5651d" strokeWidth="4" />
          <g transform="translate(130 22)"><rect width="60" height="36" rx="6" fill={glow ? '#fff5c2' : '#eef1ef'} stroke="#5d7b85" strokeWidth="2" /><circle cx="30" cy="18" r="11" fill={glow ? '#ffd54a' : '#cfd8dc'} />{glow && <circle cx="30" cy="18" r="22" fill="#ffd54a" opacity=".35" />}</g>
          <g transform="translate(20 70)"><rect width="40" height="44" rx="5" fill="#37474f" /><rect x="14" y="-6" width="12" height="7" fill="#90a4ae" /><text x="20" y="28" textAnchor="middle" fontSize="16" fill="#fff">+</text></g>
          <g onClick={() => setClosed((c) => !c)} style={{ cursor: 'pointer' }}>
            <circle cx="200" cy="130" r="5" fill="#37474f" /><circle cx="240" cy="130" r="5" fill="#37474f" />
            <line x1="200" y1="130" x2={closed ? 240 : 232} y2={closed ? 130 : 108} stroke="#37474f" strokeWidth="5" strokeLinecap="round" />
          </g>
          <rect x="140" y="112" width="60" height="36" rx="6" fill="#fff" fillOpacity=".7" stroke="#e2463c" strokeDasharray="5 4" strokeWidth="2" />
        </svg>
        <div className="cir-gap" data-drop="gap">{thing ? <><span aria-hidden="true">{thing.icon}</span>{thing.name}</> : 'gap'}</div>
        <button type="button" className={'cir-switch' + (closed ? ' on' : '')} onClick={() => setClosed((c) => !c)} aria-pressed={closed}>{closed ? 'Switch ON' : 'Switch OFF'}</button>
      </div>
      <div className="cir-tray">
        {THINGS.map((t) => (
          <button key={t.id} type="button" className={'cir-thing' + (inGap === t.id ? ' in' : '') + (found[t.id] === true ? ' yes' : found[t.id] === false ? ' no' : '')} {...handle(t.id, <span className="cir-ghost">{t.icon} {t.name}</span>)}>
            <span aria-hidden="true">{t.icon}</span>{t.name}
          </button>
        ))}
      </div>
      {ghost}
      <Foot>
        <p className={'act-verdict ' + (conductors === 3 ? 'ok' : '')}>{conductors === 3 ? <><b>{trS('correct', lang)}</b> Metals conduct electricity; plastic, rubber and glass are insulators. That is why wires are copper inside and plastic outside.</> : `${conductors} / 3`}</p>
        <button type="button" className="btn small" onClick={() => onDone(conductors / 3)}>{conductors === 3 ? trS('next', lang) : trS('done', lang)}</button>
      </Foot>
    </div>
  );
}

// ---------- Computer: spot the fake URL ----------
export function UrlStep({ lang, onDone }: P) {
  const [round, setRound] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const r = URL_ROUNDS[round];
  const domain = (u: string) => u.replace(/^https?:\/\//, '').split('/')[0];
  return (
    <div className="act act-url">
      <p className="act-q">{r.ask}</p>
      <div className="url-list">
        {r.opts.map((u, i) => (
          <button key={u} type="button" disabled={pick !== null} className={'url-opt' + (pick !== null && i === r.a ? ' right' : '') + (pick === i && i !== r.a ? ' wrongpick' : '')} onClick={() => { setPick(i); if (i === r.a) setScore((s) => s + 1); }}>
            <span className="url-lock" aria-hidden="true">🔒</span><code>{u}</code>
          </button>
        ))}
      </div>
      {pick !== null && (
        <Foot>
          <p className={'act-verdict ' + (pick === r.a ? 'ok' : 'no')}><b>{trS(pick === r.a ? 'correct' : 'wrong', lang)}</b> Read the address up to the first "/": the real name sits right before it. <code>{domain(r.opts[r.a])}</code> is genuine. A lock icon only means the connection is private, not that the site is honest.</p>
          <button type="button" className="btn small" onClick={() => { if (round + 1 < URL_ROUNDS.length) { setRound(round + 1); setPick(null); } else onDone(score / URL_ROUNDS.length); }}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- Computer: passphrase ----------
export function PassStep({ lang, onDone, playerName = 'Me' }: P) {
  const first = playerName.split(/\s+/)[0] || 'Me';
  const tiles = useMemo(() => shuffle(['mango', 'kite', 'purple', 'river', 'tiffin', 'rocket', 'ladder', 'monsoon', first, '0101', 'Palanpur', '7B', '!', '-', '42'], first.length), [first]);
  const [parts, setParts] = useState<string[]>([]);
  const pw = parts.join('');
  const chk = checkPassword(pw, [first, 'palanpur', '0101', '7b']);
  const personal = chk.problems.some((p) => /personal|year/i.test(p));
  const good = chk.score >= 3 && !personal;
  const labels = ['Very weak', 'Weak', 'Fair', 'Strong', 'Very strong'];
  return (
    <div className="act act-pass">
      <p className="act-q">Build a passphrase for your school email. Tap tiles to add them. Make it strong, and keep anything people know about you out of it.</p>
      <div className="pass-out" aria-live="polite"><code>{pw || ' '}</code>{parts.length > 0 && <button type="button" className="link" onClick={() => setParts((p) => p.slice(0, -1))}>⌫</button>}</div>
      <div className={'pass-meter s' + chk.score}><i style={{ width: `${(chk.score + 1) * 20}%` }} /><span>{pw ? labels[chk.score] : ''}</span></div>
      {pw && chk.problems[0] && <p className="act-tip">{chk.problems[0]}</p>}
      <div className="pass-tiles">
        {tiles.map((t) => <button key={t} type="button" className="pass-tile" disabled={parts.length >= 6} onClick={() => setParts((p) => [...p, t])}>{t}</button>)}
      </div>
      <Foot>
        <p className={'act-verdict ' + (good ? 'ok' : '')}>{good ? <><b>{trS('correct', lang)}</b> Random words are long and easy to remember. Your name, birthday, town or class are the first things a guesser tries.</> : ''}</p>
        <button type="button" className="btn small" disabled={!pw} onClick={() => onDone(good ? 1 : chk.score >= 3 ? 0.5 : 0.2)}>{trS('done', lang)}</button>
      </Foot>
    </div>
  );
}

// ---------- English: find the trick ----------
export function TrickStep({ lang, onDone, msg }: P & { msg: number }) {
  const m = TRICK_MSGS[msg % TRICK_MSGS.length];
  const [on, setOn] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const tricks = m.parts.map((p, i) => (p.trick ? i : -1)).filter((i) => i >= 0);
  const hit = tricks.filter((i) => on.has(i)).length;
  const wrong = [...on].filter((i) => !m.parts[i].trick).length;
  const score = Math.max(0, (hit - wrong * 0.5) / tricks.length);
  const toggle = (i: number) => setOn((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  return (
    <div className="act act-trick">
      <p className="act-q">Read the message. Tap every part that is a trick ({tricks.length}).</p>
      <div className="trick-msg">
        <span className="trick-from">{m.from}</span>
        <p>{m.parts.map((p, i) => (
          <span key={i} role="button" tabIndex={checked ? -1 : 0} aria-pressed={on.has(i)} aria-disabled={checked}
            className={'trick-part' + (on.has(i) ? ' on' : '') + (checked && p.trick ? ' right' : '') + (checked && on.has(i) && !p.trick ? ' wrongpick' : '')}
            onClick={() => { if (!checked) toggle(i); }} onKeyDown={(e) => { if (!checked && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(i); } }}>{p.text}</span>
        ))}</p>
      </div>
      {checked && <ul className="trick-why">{m.parts.filter((p) => p.trick).map((p) => <li key={p.text}>{p.trick}</li>)}</ul>}
      <Foot>
        {checked ? <p className="act-verdict ok"><b>{hit} / {tricks.length}</b></p> : <span className="act-tip">{on.size}</span>}
        {checked ? <button type="button" className="btn small" onClick={() => onDone(score)}>{trS('next', lang)}</button>
          : <button type="button" className="btn small" disabled={!on.size} onClick={() => setChecked(true)}>{trS('check', lang)}</button>}
      </Foot>
    </div>
  );
}

// ---------- match pairs (Gujarati words, who keeps the city safe) ----------
export function MatchStep({ lang, onDone, set, seed = 1 }: P & { set: keyof typeof MATCH_SETS; seed?: number }) {
  const pairs = useMemo(() => shuffle(MATCH_SETS[set], seed).slice(0, 5), [set, seed]);
  const right = useMemo(() => shuffle(pairs.map((p) => p[1]), seed + 3), [pairs, seed]);
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState<Set<number>>(new Set());
  const [miss, setMiss] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const tryPair = (r: string) => {
    if (left === null) return;
    if (pairs[left][1] === r) { setDone((d) => new Set(d).add(left)); setLeft(null); }
    else { setMiss((n) => n + 1); setFlash(r); setTimeout(() => setFlash(null), 450); }
  };
  const all = done.size === pairs.length;
  return (
    <div className={'act act-match m-' + set}>
      <p className="act-q">{set === 'gujarati' ? 'Match each Gujarati word to its meaning.' : 'Who keeps Palanpur safe? Match each problem to who you call.'}</p>
      <div className="match-cols">
        <div>{pairs.map((p, i) => <button key={p[0]} type="button" disabled={done.has(i)} className={'match-l' + (left === i ? ' sel' : '') + (done.has(i) ? ' right' : '')} onClick={() => setLeft(i)}>{p[0]}</button>)}</div>
        <div>{right.map((r) => { const usedBy = pairs.findIndex((p) => p[1] === r); return <button key={r} type="button" disabled={done.has(usedBy)} className={'match-r' + (done.has(usedBy) ? ' right' : '') + (flash === r ? ' wrongpick' : '')} onClick={() => tryPair(r)}>{r}</button>; })}</div>
      </div>
      <Foot>
        <p className={'act-verdict ' + (all ? 'ok' : '')}>{all ? <><b>{trS('correct', lang)}</b>{set === 'safety' ? ' One emergency number works everywhere in India too: 112.' : ''}</> : `${done.size} / ${pairs.length}`}</p>
        <button type="button" className="btn small" disabled={!all} onClick={() => onDone(Math.max(0.2, 1 - miss * 0.12))}>{trS('next', lang)}</button>
      </Foot>
    </div>
  );
}

// ---------- PE: whistle reaction ----------
export function ReactionStep({ lang, onDone }: P) {
  const [phase, setPhase] = useState<'ready' | 'wait' | 'go' | 'shown'>('ready');
  const [times, setTimes] = useState<number[]>([]);
  const [early, setEarly] = useState(0);
  const t0 = useRef(0); const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const begin = () => { setPhase('wait'); timer.current = window.setTimeout(() => { t0.current = performance.now(); setPhase('go'); }, 1000 + Math.random() * 2200); };
  const tap = () => {
    if (phase === 'ready' || phase === 'shown') { if (times.length < 3) begin(); return; }
    if (phase === 'wait') { clearTimeout(timer.current); setEarly((n) => n + 1); setPhase('ready'); return; }
    setTimes((t) => [...t, Math.round(performance.now() - t0.current)]); setPhase('shown');
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); tap(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const fin = times.length >= 3;
  return (
    <div className="act act-reaction">
      <p className="act-q">Sprint start! Coach Gurpreet blows the whistle; tap (or press Space) the moment the light turns green. Three starts.</p>
      <button type="button" className={'react-pad p-' + phase} onPointerDown={(e) => { e.preventDefault(); if (!fin) tap(); }}>
        {phase === 'ready' && (fin ? '🏁' : 'Tap to get set')}
        {phase === 'wait' && 'Get set…'}
        {phase === 'go' && 'GO! 📣'}
        {phase === 'shown' && `${times[times.length - 1]} ms`}
      </button>
      <p className="act-tip">{times.map((t) => `${t} ms`).join(' · ')}{early ? ` · false starts: ${early}` : ''}</p>
      {fin && (
        <Foot>
          <p className="act-verdict ok"><b>{avg} ms</b> {avg < 320 ? 'Lightning start!' : avg < 450 ? 'Good start.' : 'Keep practising, and sleep well: tired brains react slower.'}</p>
          <button type="button" className="btn small" onClick={() => onDone(Math.max(0.2, (avg < 320 ? 1 : avg < 450 ? 0.75 : 0.5) - early * 0.1))}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- PE: relay baton timing ----------
export function TimingStep({ lang, onDone }: P) {
  const [x, setX] = useState(0);
  const [hits, setHits] = useState<boolean[]>([]);
  const raf = useRef(0); const xRef = useRef(0);
  const fin = hits.length >= 3;
  useEffect(() => {
    if (fin) return;
    const t0 = performance.now();
    const loop = (t: number) => { const v = (Math.sin((t - t0) / (380 - hits.length * 60)) + 1) / 2; xRef.current = v; setX(v); raf.current = requestAnimationFrame(loop); };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [fin, hits.length]);
  const zone = [0.62, 0.78];
  const press = () => { if (!fin) setHits((h) => [...h, xRef.current >= zone[0] && xRef.current <= zone[1]]); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ') { e.preventDefault(); press(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const n = hits.filter(Boolean).length;
  return (
    <div className="act act-timing">
      <p className="act-q">Relay baton pass: hand over the baton when your runner is in the green zone.</p>
      <div className="tim-bar"><i className="tim-zone" style={{ left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }} /><b className="tim-mark" style={{ left: `${x * 100}%` }} aria-hidden="true">🏃</b></div>
      <button type="button" className="btn" disabled={fin} onPointerDown={(e) => { e.preventDefault(); press(); }}>Pass! (Space)</button>
      <p className="act-tip">{hits.map((h, i) => <span key={i}>{h ? '✅' : '❌'}</span>)}</p>
      {fin && <Foot><p className="act-verdict ok"><b>{n} / 3</b></p><button type="button" className="btn small" onClick={() => onDone(Math.max(0.3, n / 3))}>{trS('next', lang)}</button></Foot>}
    </div>
  );
}

// ---------- Library: pick a book, then read without the phone ----------
export function ReadingStep({ lang, onDone }: P) {
  const [book, setBook] = useState<number | null>(null);
  const [sec, setSec] = useState(0);
  const [buzz, setBuzz] = useState(false);
  const [peeked, setPeeked] = useState(false);
  const LEN = 14;
  useEffect(() => {
    if (book === null || sec >= LEN) return;
    const t = setTimeout(() => { setSec((s) => s + 1); if (sec === 4) setBuzz(true); if (sec === 9) setBuzz(false); }, 1000);
    return () => clearTimeout(t);
  }, [book, sec]);
  if (book === null) {
    return (
      <div className="act act-books">
        <p className="act-q">Mrs. Sheikh: "Pick something to read for the period."</p>
        <div className="book-shelf">{BOOKS.map((b, i) => <button key={b.title} type="button" className="book-spine" style={{ background: b.color }} onClick={() => setBook(i)}><b>{b.title}</b><small>{b.by}</small></button>)}</div>
      </div>
    );
  }
  const b = BOOKS[book];
  return (
    <div className="act act-reading">
      <div className="read-page" style={{ borderColor: b.color }}>
        <b>{b.title}</b><small>{b.by}</small>
        <p>{b.line}</p>
        <div className="read-prog"><i style={{ width: `${(sec / LEN) * 100}%` }} /></div>
      </div>
      {buzz && !peeked && (
        <div className="read-buzz" role="alert">
          <span>📳 Class 7 B · 💬 14</span>
          <button type="button" className="btn small ghost" onClick={() => { setPeeked(true); setBuzz(false); }}>Check phone</button>
          <button type="button" className="btn small" onClick={() => setBuzz(false)}>Keep reading</button>
        </div>
      )}
      {sec >= LEN && (
        <Foot>
          <p className="act-verdict ok">{peeked ? 'You lost your place after checking the phone. The group chat will still be there later.' : <><b>Deep focus.</b> Fourteen quiet minutes and the story pulled you in.</>}</p>
          <button type="button" className="btn small" onClick={() => onDone(peeked ? 0.5 : 1)}>{trS('next', lang)}</button>
        </Foot>
      )}
    </div>
  );
}

// ---------- Art: paint the kite pattern ----------
const PAL = ['#e2463c', '#f4a62a', '#2f62c9', '#2e8b57', '#7b3fa0'];
const REGIONS = ['top', 'right', 'bottom', 'left', 'tail'] as const;
export function KiteStep({ lang, onDone, seed = 3 }: P & { seed?: number }) {
  const target = useMemo(() => { const sh = shuffle(PAL, seed + 11); return REGIONS.map((_, i) => sh[(i * 3 + seed) % PAL.length]); }, [seed]);
  const [paint, setPaint] = useState<Record<string, string>>({});
  const [brush, setBrush] = useState(PAL[0]);
  const [left, setLeft] = useState(25);
  const fin = left <= 0 || REGIONS.every((r, i) => paint[r] === target[i]);
  useEffect(() => { if (fin) return; const t = setTimeout(() => setLeft((s) => s - 1), 1000); return () => clearTimeout(t); }, [left, fin]);
  const n = REGIONS.filter((r, i) => paint[r] === target[i]).length;
  const kite = (fill: (r: typeof REGIONS[number]) => string, click?: (r: typeof REGIONS[number]) => void) => (
    <svg viewBox="0 0 100 130" className="kite-svg">
      {([['top', 'M50 4 L50 50 L14 50Z'], ['right', 'M50 4 L86 50 L50 50Z'], ['bottom', 'M50 50 L86 50 L50 104Z'], ['left', 'M14 50 L50 50 L50 104Z']] as const).map(([r, d]) => (
        <path key={r} d={d} fill={fill(r)} stroke="#1c2526" strokeWidth="1.5" onClick={() => click?.(r)} style={click ? { cursor: 'pointer' } : undefined} />
      ))}
      <path d="M50 104 q-6 8 0 14 q6 6 0 12" fill="none" stroke="#1c2526" strokeWidth="1.2" />
      <path d="M42 112 L50 118 L58 112 L50 106Z" fill={fill('tail')} stroke="#1c2526" strokeWidth="1.2" onClick={() => click?.('tail')} style={click ? { cursor: 'pointer' } : undefined} />
    </svg>
  );
  return (
    <div className="act act-kite">
      <p className="act-q">Zarina Ma'am wants Uttarayan kites for the notice board. Copy the pattern before the bell! <b>{Math.max(0, left)} s</b></p>
      <div className="kite-pair">
        <figure><figcaption>Pattern</figcaption>{kite((r) => target[REGIONS.indexOf(r)])}</figure>
        <figure><figcaption>Yours</figcaption>{kite((r) => paint[r] ?? '#fbf3e4', fin ? undefined : (r) => setPaint((p) => ({ ...p, [r]: brush })))}</figure>
      </div>
      <div className="kite-pal" role="radiogroup" aria-label="Colours">
        {PAL.map((c) => <button key={c} type="button" role="radio" aria-checked={brush === c} className={'kite-c' + (brush === c ? ' on' : '')} style={{ background: c }} onClick={() => setBrush(c)} aria-label={c} />)}
      </div>
      {fin && <Foot><p className="act-verdict ok"><b>{n} / 5</b></p><button type="button" className="btn small" onClick={() => onDone(n / 5)}>{trS('next', lang)}</button></Foot>}
    </div>
  );
}
