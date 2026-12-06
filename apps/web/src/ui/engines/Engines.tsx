import { useEffect, useMemo, useRef, useState } from 'react';
import {
  checkPassword,
  type ChatChallenge, type ClassifyChallenge, type DilemmaChallenge, type PasswordChallenge, type PlannerChallenge, type TogglesChallenge,
} from '@sajag/shared';
import { sfx } from '../../audio/sound';
import { parseMarks, short, stripMarks, type EngineCtx, type Graded } from './common';

interface P<C> { ch: C; ctx: EngineCtx; onGraded: (g: Graded) => void; onDone: () => void }

function Explain({ g, ctx }: { g: Graded | null; ctx: EngineCtx }) {
  const [txt, setTxt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setTxt(null), [g]);
  if (!g || !ctx.explain) return null;
  if (txt) return <div className="explain mid">{txt}</div>;
  return <button className="link" disabled={busy} onClick={async () => { setBusy(true); try { setTxt(await ctx.explain!(g)); } finally { setBusy(false); } }}>{busy ? 'Thinking…' : 'Explain this to me in more detail'}</button>;
}

// ---------------- Classify: inspect a message, tap warning signs, decide ----------------
export function ClassifyEngine({ ch, ctx, onGraded, onDone }: P<ClassifyChallenge>) {
  const [i, setI] = useState(0);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const [last, setLast] = useState<Graded | null>(null);
  const t0 = useRef(performance.now());
  const item = ch.items[i];
  const segs = useMemo(() => [...(item.subject ? [] : []), ...parseMarks(item.body)], [item]);
  const toggle = (id: string) => {
    if (picked !== null) return;
    const n = new Set(found);
    if (n.has(id)) n.delete(id); else { n.add(id); sfx.flag(); }
    setFound(n);
  };
  const decide = (v: number) => {
    const correct = v === item.answer;
    const g: Graded = {
      scenarioId: item.id, skill: item.skill, correct, difficulty: item.difficulty,
      redFlagsFound: found.size, redFlagsTotal: item.flags.length,
      detail: `Judged "${short(item.subject ?? item.body, 70)}" (${item.kind}) as "${ch.verdicts[v]}"${correct ? '' : `; it was "${ch.verdicts[item.answer]}"`}`,
      timeMs: Math.round(performance.now() - t0.current), choice: ch.verdicts[v], scenario: `${item.kind} from ${stripMarks(item.from)}: ${stripMarks(item.subject ?? '')} ${stripMarks(item.body)}`,
    };
    setPicked(v); setLast(g); onGraded(g);
    correct ? sfx.good() : sfx.bad();
  };
  const next = () => {
    if (i + 1 >= ch.items.length) { onDone(); return; }
    setI(i + 1); setFound(new Set()); setPicked(null); setLast(null); t0.current = performance.now();
  };
  const renderText = (s: string) => parseMarks(s).map((sg, k) => sg.flag
    ? <button key={k} className={'flag' + (found.has(sg.flag) || (picked !== null && item.flags.some((f) => f.id === sg.flag)) ? ' found' : '')} onClick={() => toggle(sg.flag!)}>{sg.text}</button>
    : <span key={k}>{sg.text}</span>);
  const mono = item.kind === 'link';
  return (
    <div>
      <div className="ch-prompt">{ch.prompt}</div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <span className="note">Item {i + 1} of {ch.items.length}{item.flags.length > 0 && picked === null ? ' · tap anything that looks suspicious' : ''}</span>
        {item.flags.length > 0 && picked === null && <span className="counter">{found.size} sign{found.size === 1 ? '' : 's'} marked</span>}
      </div>
      <div className={'msg' + (mono ? ' mono' : '')}>
        <div className="meta"><span className="kind">{item.kind}</span><span className="from">{renderText(item.from)}</span></div>
        {item.subject && <div className="subject">{renderText(item.subject)}</div>}
        <div className="body">{segs.length ? renderText(item.body) : item.body}</div>
      </div>
      {picked === null ? (
        <div className="verdicts">{ch.verdicts.map((v, k) => <button key={k} className={'btn ' + (k === 0 ? 'teal' : k === 1 ? 'red' : '')} onClick={() => decide(k)}>{v}</button>)}</div>
      ) : (
        <>
          <div className={'explain ' + (picked === item.answer ? 'ok' : 'bad')}>
            <b>{picked === item.answer ? 'Correct! ' : `Not quite: this one is "${ch.verdicts[item.answer]}". `}</b>{item.explain}
            {item.flags.length > 0 && (
              <ul className="flag-list">{item.flags.map((f) => <li key={f.id} className={found.has(f.id) ? 'got' : ''}><i aria-hidden="true">{found.has(f.id) ? '✓' : '○'}</i>{f.explain}<span className="sr-only">{found.has(f.id) ? ' (you spotted this)' : ' (missed)'}</span></li>)}</ul>
            )}
            {item.flags.length > 0 && <div style={{ marginTop: 6, fontWeight: 700 }}>You spotted {[...found].filter((f) => item.flags.some((x) => x.id === f)).length} of {item.flags.length} warning signs.</div>}
          </div>
          {picked !== item.answer && <Explain g={last} ctx={ctx} />}
          <div className="row end"><button className="btn" onClick={next}>{i + 1 >= ch.items.length ? 'Finish' : 'Next'} ▸</button></div>
        </>
      )}
    </div>
  );
}

// ---------------- Toggles: configure privacy / permission settings ----------------
export function TogglesEngine({ ch, onGraded, onDone }: P<TogglesChallenge>) {
  const [vals, setVals] = useState<number[]>(ch.settings.map((s) => s.initial));
  const [checked, setChecked] = useState(false);
  const t0 = useRef(performance.now());
  const check = () => {
    let good = 0;
    ch.settings.forEach((s, k) => {
      const v = vals[k];
      const ok = s.safe.includes(v);
      if (ok) good++;
      onGraded({
        scenarioId: s.id, skill: s.skill, correct: ok, quality: ok ? (v === s.safe[0] ? 1 : 0.85) : 0, difficulty: 1,
        detail: `${ch.app.name}: set "${s.label}" to "${s.options[v]}"${ok ? '' : ` (safer: "${s.options[s.safe[0]]}")`}`,
        timeMs: Math.round(performance.now() - t0.current), choice: s.options[v], scenario: `${ch.app.name} setting: ${s.label}`,
      });
    });
    good === ch.settings.length ? sfx.good() : sfx.bad();
    setChecked(true);
  };
  return (
    <div>
      <div className="ch-prompt">{ch.prompt}</div>
      <div className="phone"><div className="screen-in">
        <div className="app-bar" style={{ background: ch.app.accent }}><span className="dot">{ch.app.icon}</span><div>{ch.app.name}<small>Settings</small></div></div>
        <div className="content toggles">
          {ch.settings.map((s, k) => {
            const ok = s.safe.includes(vals[k]);
            return (
              <div className="setting" key={s.id}>
                <div><b>{s.label}</b><span>{s.desc}</span></div>
                <div className="seg" role="radiogroup" aria-label={s.label}>
                  {s.options.map((o, oi) => <button key={oi} role="radio" aria-checked={vals[k] === oi} disabled={checked} className={vals[k] === oi ? 'on' : ''} onClick={() => { sfx.click(); setVals(vals.map((x, j) => (j === k ? oi : x))); }}>{o}</button>)}
                </div>
                {checked && <div className={'explain ' + (ok ? 'ok' : 'bad')}>{ok ? '✓ ' : `✗ Better: "${s.options[s.safe[0]]}". `}{s.why}</div>}
              </div>
            );
          })}
        </div>
      </div></div>
      <div className="row end" style={{ marginTop: 16 }}>
        {!checked ? <button className="btn" onClick={check}>Save settings</button> : <button className="btn" onClick={onDone}>Continue ▸</button>}
      </div>
    </div>
  );
}

// ---------------- Chat: branching conversation ----------------
export function ChatEngine({ ch, onGraded, onDone }: P<ChatChallenge>) {
  type Line = { who: 'them' | 'me' | 'narr' | 'fb'; text: string; name?: string; q?: number };
  const [lines, setLines] = useState<Line[]>([]);
  const [node, setNode] = useState(ch.start);
  const [ended, setEnded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const t0 = useRef(performance.now());
  const current = ch.nodes[node];
  useEffect(() => {
    const n = ch.nodes[node];
    if (!n) return;
    const timer = setTimeout(() => {
      sfx.talk();
      setLines((l) => [...l, { who: n.from === 'narrator' ? 'narr' : 'them', text: n.text, name: n.name ?? (ch.contact.group ? undefined : undefined) }]);
      if (n.end) setEnded(true);
      else if (!n.options && n.next) setNode(n.next);
    }, lines.length ? 700 : 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node]);
  useEffect(() => { box.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [lines]);
  const shown = lines.length > 0 && lines[lines.length - 1].text === current?.text;
  const choose = (k: number) => {
    const o = current.options![k];
    onGraded({
      scenarioId: `${node}`, skill: ch.skill, correct: o.quality >= 0.7, quality: o.quality, difficulty: ch.difficulty,
      detail: `In chat with "${ch.contact.name}": chose "${short(o.text, 80)}"`, timeMs: Math.round(performance.now() - t0.current),
      choice: o.text, scenario: `Chat with ${ch.contact.name}: "${current.text}"`,
    });
    o.quality >= 0.7 ? sfx.good() : sfx.bad();
    setLines((l) => [...l, { who: 'me', text: o.text }, { who: 'fb', text: o.feedback, q: o.quality }]);
    t0.current = performance.now();
    setNode(o.next);
  };
  return (
    <div>
      <div className="ch-prompt">{ch.prompt}</div>
      <div className="phone"><div className="screen-in">
        <div className="app-bar" style={{ background: ch.contact.color }}><span className="dot">{ch.contact.group ? '👥' : ch.contact.name[0]}</span><div>{ch.contact.name}<small>{ch.contact.status}</small></div></div>
        <div className="chat" ref={box} aria-live="polite">
          {lines.map((l, k) => l.who === 'fb'
            ? <div key={k} className={'explain ' + ((l.q ?? 0) >= 0.7 ? 'ok' : (l.q ?? 0) >= 0.4 ? 'mid' : 'bad')} style={{ margin: 0, fontSize: 14, alignSelf: 'stretch' }}>{l.text}</div>
            : <div key={k} className={'bubble ' + l.who}>{l.name && <span className="nm">{l.name}</span>}{l.text}</div>)}
        </div>
        {!ended && shown && current?.options && (
          <div className="chat-opts">{current.options.map((o, k) => <button key={k} onClick={() => choose(k)}>{o.text}</button>)}</div>
        )}
      </div></div>
      {ended && <div className="row end" style={{ marginTop: 16 }}><button className="btn" onClick={onDone}>Continue ▸</button></div>}
    </div>
  );
}

// ---------------- Password forge ----------------
export function PasswordEngine({ ch, ctx, onGraded, onDone }: P<PasswordChallenge>) {
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof checkPassword> | null>(null);
  const t0 = useRef(performance.now());
  const personal = [...ch.personal, ctx.playerName];
  const c = checkPassword(pw, personal);
  const colors = ['#e2463c', '#f07a3a', '#f4a62a', '#8cc152', '#3fae6a'];
  const labels = ['Very weak', 'Weak', 'Okay', 'Strong', 'Excellent'];
  const submit = () => {
    const ok = c.score >= ch.minScore;
    // Only the strength is recorded, never the password itself.
    onGraded({
      scenarioId: 'forge', skill: ch.skill, correct: ok, quality: Math.min(1, c.score / 4 + (ok ? 0.1 : 0)), difficulty: 2,
      detail: `Created a password for ${ch.target} rated ${c.score}/4 (${labels[c.score].toLowerCase()})`, timeMs: Math.round(performance.now() - t0.current),
      choice: `a password rated ${c.score}/4`, scenario: `Create a strong password for ${ch.target}`,
    });
    ok ? sfx.good() : sfx.bad();
    setResult(c);
  };
  return (
    <div>
      <div className="ch-prompt">{ch.prompt}</div>
      <p className="note" style={{ marginTop: -6 }}>For: <b>{ch.target}</b>. This is practice: don't type a password you really use. SAJAG never saves what you type here, only how strong it was.</p>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="pw-input" type={show ? 'text' : 'password'} value={pw} disabled={!!result} onChange={(e) => setPw(e.target.value)} placeholder="e.g. mango-rocket-sitar-42" autoComplete="off" spellCheck={false} aria-label="New password" />
        <button className="btn ghost small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
      </div>
      <div className="meter"><i style={{ width: `${pw ? 12 + c.score * 22 : 0}%`, background: colors[c.score] }} /></div>
      {pw && <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ color: colors[c.score] }}>{labels[c.score]}</b><span className="note">A computer would need about <b>{c.crackTime}</b> to crack it.</span></div>}
      <ul className="checks">
        {c.good.map((g) => <li key={g} className="good">{g}</li>)}
        {c.problems.map((p) => <li key={p} className="bad">{p}</li>)}
        {!pw && <li>Try three or four random words joined with a symbol or number.</li>}
      </ul>
      {result ? (
        <>
          <div className={'explain ' + (result.score >= ch.minScore ? 'ok' : 'bad')}>
            {result.score >= ch.minScore ? 'That would keep Chhalia busy for a very long time! Store it in a password manager and turn on 2-step verification.' : 'This one could be cracked too easily. Next time make it longer, with unrelated words, and no names or birthdays.'}
          </div>
          <div className="row end"><button className="btn" onClick={onDone}>Continue ▸</button></div>
        </>
      ) : <div className="row end"><button className="btn" disabled={pw.length < 4} onClick={submit}>Use this password</button></div>}
    </div>
  );
}

// ---------------- Dilemma: scenario choices ----------------
export function DilemmaEngine({ ch, ctx, onGraded, onDone }: P<DilemmaChallenge>) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [last, setLast] = useState<Graded | null>(null);
  const t0 = useRef(performance.now());
  const s = ch.steps[i];
  const pick = (k: number) => {
    const o = s.options[k];
    const g: Graded = {
      scenarioId: s.id, skill: s.skill, correct: o.quality >= 0.7, quality: o.quality, difficulty: s.difficulty,
      detail: `"${short(s.scene, 70)}": chose "${short(o.text, 70)}"`, timeMs: Math.round(performance.now() - t0.current), choice: o.text, scenario: `${s.scene} ${s.question}`,
    };
    onGraded(g); setLast(g); setPicked(k);
    o.quality >= 0.7 ? sfx.good() : sfx.bad();
  };
  const cls = (q: number) => (q >= 0.7 ? 'good' : q >= 0.4 ? 'mid' : 'bad');
  return (
    <div className="dilemma">
      <div className="ch-prompt">{ch.prompt} <span className="note">({i + 1} / {ch.steps.length})</span></div>
      <div className="scene">{s.scene}</div>
      <div className="q">{s.question}</div>
      <div className="opts">
        {s.options.map((o, k) => <button key={k} className={'opt' + (picked === k ? ` picked ${cls(o.quality)}` : '')} disabled={picked !== null} onClick={() => pick(k)}>{o.text}</button>)}
      </div>
      {picked !== null && (
        <>
          <div className={'explain ' + (s.options[picked].quality >= 0.7 ? 'ok' : s.options[picked].quality >= 0.4 ? 'mid' : 'bad')}>{s.options[picked].feedback}
            {s.options[picked].quality < 0.7 && <div style={{ marginTop: 6 }}><b>Best choice:</b> {[...s.options].sort((a, b) => b.quality - a.quality)[0].text}</div>}
          </div>
          {s.options[picked].quality < 0.7 && <Explain g={last} ctx={ctx} />}
          <div className="row end"><button className="btn" onClick={() => { if (i + 1 >= ch.steps.length) onDone(); else { setI(i + 1); setPicked(null); setLast(null); t0.current = performance.now(); } }}>{i + 1 >= ch.steps.length ? 'Finish' : 'Next'} ▸</button></div>
        </>
      )}
    </div>
  );
}

// ---------------- Planner: build a balanced day ----------------
export function PlannerEngine({ ch, onGraded, onDone }: P<PlannerChallenge>) {
  const hours = Array.from({ length: ch.slots }, (_, k) => (ch.startHour + k) % 24);
  const [plan, setPlan] = useState<Record<number, string>>({ ...ch.fixed });
  const [sel, setSel] = useState(ch.activities[0].id);
  const [checked, setChecked] = useState(false);
  const act = (id?: string) => ch.activities.find((a) => a.id === id);
  const fmt = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;
  const evalRules = () => {
    const seq = hours.map((h) => act(plan[h]));
    const sleep = seq.filter((a) => a?.sleep).length;
    const screen = seq.filter((a) => a?.screen).length;
    const firstSleep = seq.findIndex((a) => a?.sleep);
    const beforeBed = firstSleep > 0 ? seq[firstSleep - 1] : undefined;
    return {
      sleep9: sleep >= 9,
      screen2: screen <= 2,
      nobedscreen: firstSleep > 0 && !beforeBed?.screen,
      active1: seq.some((a) => a?.physical),
      homework1: seq.some((a) => a?.id === 'homework'),
    } as Record<string, boolean>;
  };
  const r = evalRules();
  const filled = hours.every((h) => plan[h]);
  const submit = () => {
    for (const rule of ch.rules) onGraded({ scenarioId: rule.id, skill: 'wellbeing', correct: !!r[rule.id], difficulty: 1, detail: `Daily plan: ${r[rule.id] ? 'met' : 'missed'} "${rule.text}"`, timeMs: 0, choice: r[rule.id] ? 'met' : 'missed', scenario: rule.text });
    Object.values(r).every(Boolean) ? sfx.good() : sfx.bad();
    setChecked(true);
  };
  return (
    <div>
      <div className="ch-prompt">{ch.prompt}</div>
      <div className="planner">
        <div className="hours">
          {hours.map((h) => {
            const a = act(plan[h]);
            const fixed = ch.fixed[h] !== undefined;
            return (
              <button key={h} className={'hour' + (a ? ' filled' : '') + (fixed ? ' fixed' : '')} disabled={fixed || checked} onClick={() => { sfx.click(); setPlan({ ...plan, [h]: sel }); }}>
                <div><b>{fmt(h)}</b>{a ? <><div className="ic">{a.icon}</div>{a.label}</> : <span className="note">tap to fill</span>}</div>
              </button>
            );
          })}
        </div>
        <div>
          <div className="palette">
            {ch.activities.filter((a) => !Object.values(ch.fixed).includes(a.id)).map((a) => (
              <button key={a.id} className={sel === a.id ? 'on' : ''} onClick={() => setSel(a.id)}><span>{a.icon}</span>{a.label}{a.screen && <span className="s">screen</span>}</button>
            ))}
          </div>
          <ul className="rules">{ch.rules.map((rule) => <li key={rule.id} className={checked ? (r[rule.id] ? 'ok' : 'no') : ''}>{checked ? (r[rule.id] ? '✓ ' : '✗ ') : ''}{rule.text}</li>)}</ul>
        </div>
      </div>
      <div className="row end" style={{ marginTop: 14 }}>
        {!checked ? <button className="btn" disabled={!filled} onClick={submit}>{filled ? 'Check my day' : 'Fill every hour first'}</button> : <button className="btn" onClick={onDone}>Continue ▸</button>}
      </div>
    </div>
  );
}
