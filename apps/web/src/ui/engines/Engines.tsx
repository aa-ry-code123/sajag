import { useEffect, useRef, useState } from 'react';
import {
  NPCS, checkPassword, crackTimeText, fmt, itemKind, pwFeedback, tr, verdictLabel,
  type ChatChallenge, type ClassifyChallenge, type DilemmaChallenge, type PasswordChallenge, type PlannerChallenge, type TogglesChallenge,
} from '@sajag/shared';
import { sfx } from '../../audio/sound';
import { useLang } from '../../state/store';
import { parseMarks, short, stripMarks, useWritten, type EngineCtx, type Graded } from './common';

interface P<C> { ch: C; ctx: EngineCtx; onGraded: (g: Graded) => void; onDone: () => void }

function Explain({ g, ctx }: { g: Graded | null; ctx: EngineCtx }) {
  const lang = useLang();
  const [txt, setTxt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setTxt(null), [g]);
  if (!g || !ctx.explain) return null;
  if (txt) return <div className="explain mid">{txt}</div>;
  return <button className="link" disabled={busy} onClick={async () => { setBusy(true); try { setTxt(await ctx.explain!(g)); } finally { setBusy(false); } }}>{tr(busy ? 'thinking' : 'explainMore', lang)}</button>;
}

// How a classify item looks on the device: an SMS thread, a mail, a web page, a news card or a social post.
type ItemLike = ClassifyChallenge['items'][number];
function ItemView({ item, renderText, lang }: { item: ItemLike; renderText: (s: string) => React.ReactNode; lang: ReturnType<typeof useLang> }) {
  const k = item.kind;
  const first = stripMarks(item.from).replace(/[^\p{L}\p{N}]/gu, '').charAt(0).toUpperCase() || '?';
  if (k === 'email') return (
    <div className="iv iv-mail">
      {item.subject && <h4 className="iv-subject">{renderText(item.subject)}</h4>}
      <div className="iv-from"><span className="iv-av">{first}</span><span>{renderText(item.from)}</span><span className="iv-kind">{itemKind(k, lang)}</span></div>
      <div className="iv-body">{renderText(item.body)}</div>
    </div>
  );
  if (k === 'link') return (
    <div className="iv iv-web">
      <div className="iv-url"><span aria-hidden="true">⌂</span><span>{renderText(item.from)}</span></div>
      {item.subject && <h4 className="iv-subject">{renderText(item.subject)}</h4>}
      <div className="iv-body mono">{renderText(item.body)}</div>
    </div>
  );
  if (k === 'headline') return (
    <div className="iv iv-news">
      <div className="iv-outlet">{renderText(item.from)}</div>
      {item.subject && <h4 className="iv-headline">{renderText(item.subject)}</h4>}
      <div className="iv-body">{renderText(item.body)}</div>
    </div>
  );
  if (k === 'post' || k === 'media' || k === 'ad') return (
    <div className={'iv iv-post' + (k === 'ad' ? ' ad' : '')}>
      <div className="iv-from"><span className="iv-av ring">{first}</span><span>{renderText(item.from)}</span>{k === 'ad' && <span className="iv-kind">{itemKind(k, lang)}</span>}</div>
      {item.subject && <h4 className="iv-subject">{renderText(item.subject)}</h4>}
      <div className="iv-body">{renderText(item.body)}</div>
      <div className="iv-actions" aria-hidden="true">♡ 💬 ↗</div>
    </div>
  );
  // sms, call, chat, app
  return (
    <div className={'iv iv-sms kind-' + k}>
      <div className="iv-from"><span className="iv-av">{first}</span><span>{renderText(item.from)}</span><span className="iv-kind">{itemKind(k, lang)}</span></div>
      <div className="iv-bubble">
        {item.subject && <b className="iv-sub">{renderText(item.subject)}</b>}
        {renderText(item.body)}
      </div>
    </div>
  );
}

// ---------------- Classify: inspect a message, tap warning signs, decide ----------------
export function ClassifyEngine({ ch, ctx, onGraded, onDone }: P<ClassifyChallenge>) {
  const lang = useLang();
  const [i, setI] = useState(0);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<number | null>(null);
  const [last, setLast] = useState<Graded | null>(null);
  const t0 = useRef(performance.now());
  const item = ch.items[i];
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
  return (
    <div>
      <div className="eng-meta">
        <span>{ch.items.length > 1 ? fmt(tr('itemOf', lang), { i: i + 1, n: ch.items.length }) : ''}{item.flags.length > 0 && picked === null ? `${ch.items.length > 1 ? ' · ' : ''}${tr('tapSigns', lang)}` : ''}</span>
        {item.flags.length > 0 && picked === null && <span className="counter">{fmt(tr(found.size === 1 ? 'signMarked1' : 'signMarkedN', lang), { n: found.size })}</span>}
      </div>
      <ItemView item={item} renderText={renderText} lang={lang} />
      {picked === null ? (
        <div className="verdicts">{ch.verdicts.map((v, k) => <button key={k} className={'btn ' + (k === 0 ? 'teal' : k === 1 ? 'red' : '')} onClick={() => decide(k)}>{verdictLabel(v, lang)}</button>)}</div>
      ) : (
        <>
          <div className={'explain ' + (picked === item.answer ? 'ok' : 'bad')}>
            <b>{picked === item.answer ? tr('correct', lang) : fmt(tr('notQuite', lang), { v: verdictLabel(ch.verdicts[item.answer], lang) })} </b>{item.explain}
            {item.flags.length > 0 && (
              <ul className="flag-list">{item.flags.map((f) => <li key={f.id} className={found.has(f.id) ? 'got' : ''}><i aria-hidden="true">{found.has(f.id) ? '✓' : '○'}</i>{f.explain}<span className="sr-only">{tr(found.has(f.id) ? 'spottedThis' : 'missed', lang)}</span></li>)}</ul>
            )}
            {item.flags.length > 0 && <div style={{ marginTop: 6, fontWeight: 700 }}>{fmt(tr('spottedOf', lang), { n: [...found].filter((f) => item.flags.some((x) => x.id === f)).length, m: item.flags.length })}</div>}
          </div>
          {picked !== item.answer && <Explain g={last} ctx={ctx} />}
          <div className="eng-foot"><button className="btn" onClick={next}>{tr(i + 1 >= ch.items.length ? 'finish' : 'next', lang)} ▸</button></div>
        </>
      )}
    </div>
  );
}

// ---------------- Toggles: configure privacy / permission settings ----------------
export function TogglesEngine({ ch, onGraded, onDone }: P<TogglesChallenge>) {
  const lang = useLang();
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
      <div className="app-screen">
        <div className="app-bar" style={{ background: ch.app.accent }}><span className="dot">{ch.app.icon}</span><div>{ch.app.name}<small>{tr('settings', lang)}</small></div></div>
        <div className="content toggles">
          {ch.settings.map((s, k) => {
            const ok = s.safe.includes(vals[k]);
            return (
              <div className="setting" key={s.id}>
                <div><b>{s.label}</b><span>{s.desc}</span></div>
                <div className="seg" role="radiogroup" aria-label={s.label}>
                  {s.options.map((o, oi) => <button key={oi} role="radio" aria-checked={vals[k] === oi} disabled={checked} className={vals[k] === oi ? 'on' : ''} onClick={() => { sfx.click(); setVals(vals.map((x, j) => (j === k ? oi : x))); }}>{o}</button>)}
                </div>
                {checked && <div className={'explain ' + (ok ? 'ok' : 'bad')}>{ok ? '✓ ' : fmt(tr('betterOpt', lang), { v: s.options[s.safe[0]] })}{s.why}</div>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="eng-foot">
        {!checked ? <button className="btn" onClick={check}>{tr('saveSettings', lang)}</button> : <button className="btn" onClick={onDone}>{tr('continue', lang)} ▸</button>}
      </div>
    </div>
  );
}

// ---------------- Chat: branching conversation ----------------
export function ChatEngine({ ch, ctx, onGraded, onDone }: P<ChatChallenge>) {
  const lang = useLang();
  const words = useWritten(ctx, Object.values(ch.nodes).flatMap((n) => [
    { speaker: n.from === 'narrator' ? 'narrator' : n.name ?? ch.contact.name, text: n.text },
    ...(n.options ?? []).flatMap((o) => [{ speaker: 'player', text: o.text }, { speaker: 'Saathi', text: o.feedback }]),
  ]).slice(0, 40));
  const { w } = words;
  type Line = { who: 'them' | 'me' | 'narr' | 'fb'; text: string; name?: string; q?: number };
  const [lines, setLines] = useState<Line[]>([]);
  const [node, setNode] = useState(ch.start);
  const [ended, setEnded] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const t0 = useRef(performance.now());
  const current = ch.nodes[node];
  useEffect(() => {
    const n = ch.nodes[node];
    if (!n || !words.ready) return;
    const timer = setTimeout(() => {
      sfx.talk();
      setLines((l) => [...l, { who: n.from === 'narrator' ? 'narr' : 'them', text: w(n.text), name: n.name ?? (ch.contact.group ? undefined : undefined) }]);
      if (n.end) setEnded(true);
      else if (!n.options && n.next) setNode(n.next);
    }, lines.length ? 700 : 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, words.ready]);
  useEffect(() => { box.current?.scrollTo({ top: 1e6, behavior: 'smooth' }); }, [lines]);
  const shown = lines.length > 0 && !!current && lines[lines.length - 1].text === w(current.text);
  const choose = (k: number) => {
    const o = current.options![k];
    onGraded({
      scenarioId: `${node}`, skill: ch.skill, correct: o.quality >= 0.7, quality: o.quality, difficulty: ch.difficulty,
      detail: `In chat with "${ch.contact.name}": chose "${short(o.text, 80)}"`, timeMs: Math.round(performance.now() - t0.current),
      choice: o.text, scenario: `Chat with ${ch.contact.name}: "${current.text}"`, sets: o.sets,
    });
    o.quality >= 0.7 ? sfx.good() : sfx.bad();
    setLines((l) => [...l, { who: 'me', text: w(o.text) }, { who: 'fb', text: w(o.feedback), q: o.quality }]);
    t0.current = performance.now();
    setNode(o.next);
  };
  return (
    <div className="eng-fill">
      <div className="app-screen chat-screen">
        <div className="app-bar" style={{ background: ch.contact.color }}><span className="dot">{ch.contact.group ? '👥' : ch.contact.name[0]}</span><div>{ch.contact.name}<small>{ch.contact.status}</small></div></div>
        <div className="chat" ref={box} aria-live="polite">
          {!words.ready && <div className="bubble them typing" aria-label="typing">…</div>}
          {lines.map((l, k) => l.who === 'fb'
            ? <div key={k} className={'explain ' + ((l.q ?? 0) >= 0.7 ? 'ok' : (l.q ?? 0) >= 0.4 ? 'mid' : 'bad')} style={{ margin: 0, fontSize: 14, alignSelf: 'stretch' }}>{l.text}</div>
            : <div key={k} className={'bubble ' + l.who}>{l.name && <span className="nm">{l.name}</span>}{l.text}</div>)}
        </div>
        {!ended && shown && current?.options && (
          <div className="chat-opts">{current.options.map((o, k) => <button key={k} onClick={() => choose(k)}>{w(o.text)}</button>)}</div>
        )}
      </div>
      {ended && <div className="eng-foot"><button className="btn" onClick={onDone}>{tr('continue', lang)} ▸</button></div>}
    </div>
  );
}

// ---------------- Password forge ----------------
export function PasswordEngine({ ch, ctx, onGraded, onDone }: P<PasswordChallenge>) {
  const lang = useLang();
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
      <div className="signup-head"><span className="signup-logo" aria-hidden="true">{ch.target.charAt(0)}</span><div><b>{ch.target}</b><p className="note">{tr('pwFor', lang)} <b>{ch.target}</b>. {tr('pwPractice', lang)}</p></div></div>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="pw-input" type={show ? 'text' : 'password'} value={pw} disabled={!!result} onChange={(e) => setPw(e.target.value)} placeholder={tr('pwExample', lang)} autoComplete="off" spellCheck={false} aria-label={tr('newPassword', lang)} />
        <button className="btn ghost small" onClick={() => setShow(!show)}>{tr(show ? 'hide' : 'show', lang)}</button>
      </div>
      <div className="meter"><i style={{ width: `${pw ? 12 + c.score * 22 : 0}%`, background: colors[c.score] }} /></div>
      {pw && <div className="row" style={{ justifyContent: 'space-between' }}><b style={{ color: colors[c.score] }}>{tr(`pw${c.score}`, lang)}</b><span className="note">{crackTimeText(c.crackTime, lang)}</span></div>}
      <ul className="checks">
        {c.good.map((g) => <li key={g} className="good">{pwFeedback(g, lang)}</li>)}
        {c.problems.map((p) => <li key={p} className="bad">{pwFeedback(p, lang)}</li>)}
        {!pw && <li>{tr('pwTip', lang)}</li>}
      </ul>
      {result ? (
        <>
          <div className={'explain ' + (result.score >= ch.minScore ? 'ok' : 'bad')}>
            {tr(result.score >= ch.minScore ? 'pwGood' : 'pwBad', lang)}
          </div>
          <div className="eng-foot"><button className="btn" onClick={onDone}>{tr('continue', lang)} ▸</button></div>
        </>
      ) : <div className="eng-foot"><button className="btn" disabled={pw.length < 4} onClick={submit}>{tr('usePw', lang)}</button></div>}
    </div>
  );
}

// ---------------- Dilemma: scenario choices ----------------
export function DilemmaEngine({ ch, ctx, onGraded, onDone }: P<DilemmaChallenge>) {
  const lang = useLang();
  const { ready, w } = useWritten(ctx, ch.steps.flatMap((st) => [
    { speaker: 'narrator', text: st.scene }, { speaker: st.speaker ?? 'narrator', text: st.question },
    ...st.options.flatMap((o) => [{ speaker: 'player', text: o.text }, { speaker: 'Saathi', text: o.feedback }]),
  ]).slice(0, 40));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [last, setLast] = useState<Graded | null>(null);
  const t0 = useRef(performance.now());
  const s = ch.steps[i];
  const pick = (k: number) => {
    const o = s.options[k];
    const g: Graded = {
      scenarioId: s.id, skill: s.skill, correct: o.quality >= 0.7, quality: o.quality, difficulty: s.difficulty,
      detail: `"${short(s.scene, 70)}": chose "${short(o.text, 70)}"`, timeMs: Math.round(performance.now() - t0.current), choice: o.text, scenario: `${s.scene} ${s.question}`, sets: o.sets,
    };
    onGraded(g); setLast(g); setPicked(k);
    o.quality >= 0.7 ? sfx.good() : sfx.bad();
  };
  const cls = (q: number) => (q >= 0.7 ? 'good' : q >= 0.4 ? 'mid' : 'bad');
  if (!ready) return <div className="dilemma"><div className="scene typing">…</div></div>;
  return (
    <div className="dilemma">
      <div className="scene">{w(s.scene)}</div>
      <div className="q">{s.speaker && <b>{(NPCS.find((n) => n.id === s.speaker)?.name ?? s.speaker).replace(/ \(.*\)/, '')}</b>}{w(s.question)}</div>
      {ch.steps.length > 1 && <div className="eng-meta"><span>{i + 1} / {ch.steps.length}</span></div>}
      <div className="opts">
        {s.options.map((o, k) => <button key={k} className={'opt' + (picked === k ? ` picked ${cls(o.quality)}` : '')} disabled={picked !== null} onClick={() => pick(k)}>{w(o.text)}</button>)}
      </div>
      {picked !== null && (
        <>
          <div className={'explain ' + (s.options[picked].quality >= 0.7 ? 'ok' : s.options[picked].quality >= 0.4 ? 'mid' : 'bad')}>{w(s.options[picked].feedback)}
            {s.options[picked].quality < 0.7 && <div style={{ marginTop: 6 }}><b>{tr('bestChoice', lang)}</b> {w([...s.options].sort((a, b) => b.quality - a.quality)[0].text)}</div>}
          </div>
          {s.options[picked].quality < 0.7 && <Explain g={last} ctx={ctx} />}
          <div className="eng-foot"><button className="btn" onClick={() => { if (i + 1 >= ch.steps.length) onDone(); else { setI(i + 1); setPicked(null); setLast(null); t0.current = performance.now(); } }}>{tr(i + 1 >= ch.steps.length ? 'finish' : 'next', lang)} ▸</button></div>
        </>
      )}
    </div>
  );
}

// ---------------- Planner: build a balanced day ----------------
export function PlannerEngine({ ch, onGraded, onDone }: P<PlannerChallenge>) {
  const lang = useLang();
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
      <div className="planner">
        <div className="hours">
          {hours.map((h) => {
            const a = act(plan[h]);
            const fixed = ch.fixed[h] !== undefined;
            return (
              <button key={h} className={'hour' + (a ? ' filled' : '') + (fixed ? ' fixed' : '')} disabled={fixed || checked} onClick={() => { sfx.click(); setPlan({ ...plan, [h]: sel }); }}>
                <div><b>{fmt(h)}</b>{a ? <><div className="ic">{a.icon}</div>{a.label}</> : <span className="note">{tr('tapToFill', lang)}</span>}</div>
              </button>
            );
          })}
        </div>
        <div>
          <div className="palette">
            {ch.activities.filter((a) => !Object.values(ch.fixed).includes(a.id)).map((a) => (
              <button key={a.id} className={sel === a.id ? 'on' : ''} onClick={() => setSel(a.id)}><span>{a.icon}</span>{a.label}{a.screen && <span className="s">{tr('screenTag', lang)}</span>}</button>
            ))}
          </div>
          <ul className="rules">{ch.rules.map((rule) => <li key={rule.id} className={checked ? (r[rule.id] ? 'ok' : 'no') : ''}>{checked ? (r[rule.id] ? '✓ ' : '✗ ') : ''}{rule.text}</li>)}</ul>
        </div>
      </div>
      <div className="eng-foot">
        {!checked ? <button className="btn" disabled={!filled} onClick={submit}>{tr(filled ? 'checkMyDay' : 'fillEveryHour', lang)}</button> : <button className="btn" onClick={onDone}>{tr('continue', lang)} ▸</button>}
      </div>
    </div>
  );
}
