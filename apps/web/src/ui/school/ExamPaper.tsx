// A unit test: a cyclostyled question paper on the left, the answer sheet on the right, a clock on the wall.
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmt, trS, type Lang } from '@sajag/shared';
import type { ExamInfo } from '../../state/school';
import { PAPERS, SECTIONS, type ExamQ } from './examBank';
import { subjName } from './common';

type Ans = number | boolean | string | undefined;
const isRight = (q: ExamQ, a: Ans) => {
  if (a === undefined || a === '') return false;
  if (q.t === 'num') return Number(String(a).replace(/[^\d.-]/g, '')) === q.a;
  return a === q.a;
};

export function ExamPaper({ exam, lang, playerName, minutes, hints: hintsStart, notes, onMarked, onFinish }: {
  exam: ExamInfo; lang: Lang; playerName: string; minutes: number; hints: number; notes: string[];
  onMarked?: (marks: number) => void; onFinish: (marks: number) => void;
}) {
  const qs = PAPERS[exam.id];
  const [ans, setAns] = useState<Ans[]>(() => qs.map(() => undefined));
  const [left, setLeft] = useState(Math.round(minutes * 60));
  const [hints, setHints] = useState(hintsStart);
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [marked, setMarked] = useState(false);
  useEffect(() => {
    if (marked) return;
    if (left <= 0) { setMarked(true); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, marked]);
  const marks = useMemo(() => qs.reduce((s, q, i) => s + (isRight(q, ans[i]) ? 2 : 0), 0), [qs, ans]);
  // Save the marks as soon as the paper is marked, so a story interruption cannot lose them.
  const savedRef = useRef(false);
  useEffect(() => { if (marked && !savedRef.current) { savedRef.current = true; onMarked?.(marks); } }, [marked]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, v: Ans) => { if (!marked) setAns((a) => a.map((x, k) => (k === i ? v : x))); };
  const answered = ans.filter((a) => a !== undefined && a !== '').length;
  const order = SECTIONS.map((s) => ({ s, items: qs.map((q, i) => ({ q, i })).filter(({ q }) => (s.types as readonly string[]).includes(q.t)) }));
  let n = 0;
  const numberOf = new Map<number, number>();
  order.forEach(({ items }) => items.forEach(({ i }) => numberOf.set(i, ++n)));
  const mm = Math.max(0, Math.floor(left / 60)), ss = Math.max(0, left % 60);
  const low = left < 60 && !marked;
  const ansText = (q: ExamQ, a: Ans) => (a === undefined || a === '' ? '' : q.t === 'tf' ? (a ? 'True' : 'False') : q.t === 'num' ? String(a) : String.fromCharCode(97 + Number(a)));

  return (
    <div className="sc-scrim exam-scrim">
      <div className={'exam-desk' + (marked ? ' marked' : '')} role="dialog" aria-modal="true" aria-label={fmt(trS('unitTest', lang), { n: exam.test })}>
        <article className="qpaper">
          <header className="qp-head">
            <p className="qp-school">{trS('examSchool', lang)}</p>
            <h2>{fmt(trS('unitTest', lang), { n: exam.test })} · 2026–27</h2>
            <p className="qp-meta"><span>Class VII B</span><span>{subjName(exam.subject, lang)}</span></p>
            <p className="qp-meta"><span>{fmt(trS('examTime', lang), { n: Math.round(minutes) })}</span><span>{trS('examMax', lang)}</span></p>
            <p className="qp-rules">{trS('examRules', lang)}</p>
            {notes.map((t) => <p key={t} className="qp-note">{t}</p>)}
          </header>
          {order.map(({ s, items }) => items.length > 0 && (
            <section key={s.title} className="qp-sec">
              <h3>{s.title}</h3>
              <ol>
                {items.map(({ q, i }) => {
                  const a = ans[i];
                  const right = marked && isRight(q, a);
                  return (
                    <li key={i} className={'qp-q' + (marked ? (right ? ' tick' : ' cross') : '')} value={numberOf.get(i)}>
                      <p>{q.q} <span className="qp-mk">[2]</span></p>
                      {(q.t === 'mcq' || q.t === 'fill') && (
                        <div className="qp-opts">
                          {q.opts.map((o, k) => (
                            <button key={k} type="button" disabled={marked} aria-pressed={a === k}
                              className={'qp-opt' + (a === k ? ' on' : '') + (marked && k === q.a ? ' key' : '')} onClick={() => set(i, k)}>
                              <i>{String.fromCharCode(97 + k)})</i> {o}
                            </button>
                          ))}
                        </div>
                      )}
                      {q.t === 'tf' && (
                        <div className="qp-opts">
                          {[true, false].map((v) => (
                            <button key={String(v)} type="button" disabled={marked} aria-pressed={a === v} className={'qp-opt' + (a === v ? ' on' : '') + (marked && v === q.a ? ' key' : '')} onClick={() => set(i, v)}>{v ? 'True' : 'False'}</button>
                          ))}
                        </div>
                      )}
                      {q.t === 'num' && (
                        <label className="qp-num">{q.unit === '₹' && <span>₹</span>}<input inputMode="numeric" disabled={marked} value={typeof a === 'string' ? a : ''} onChange={(e) => set(i, e.target.value)} aria-label={`Answer ${numberOf.get(i)}`} />{q.unit && q.unit !== '₹' && <span>{q.unit}</span>}{marked && !right && <em className="qp-keyval">{q.a}</em>}</label>
                      )}
                      {!marked && shown.has(i) && <p className="qp-hint">{q.hint}</p>}
                      {!marked && hints > 0 && !shown.has(i) && <button type="button" className="qp-hintbtn" onClick={() => { setShown((s) => new Set(s).add(i)); setHints((h) => h - 1); }}>{fmt(trS('useHint', lang), { n: hints })}</button>}
                      {marked && !right && <p className="qp-hint">{q.hint}</p>}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </article>

        <aside className="asheet">
          <div className={'exam-clock' + (low ? ' low' : '')} role="timer" aria-label={`${mm}:${String(ss).padStart(2, '0')}`}>
            <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#fff" stroke="#1c2526" strokeWidth="2.5" />
              <line x1="20" y1="20" x2={20 + 11 * Math.sin((left / (minutes * 60)) * Math.PI * 2)} y2={20 - 11 * Math.cos((left / (minutes * 60)) * Math.PI * 2)} stroke="#b3262d" strokeWidth="2.5" strokeLinecap="round" /></svg>
            <b>{marked ? '—' : `${mm}:${String(ss).padStart(2, '0')}`}</b>
          </div>
          <div className="as-paper">
            <p className="as-title">{trS('answerSheet', lang)}</p>
            <p className="as-name"><span>Name</span><b>{playerName}</b></p>
            <ol className="as-grid">
              {qs.map((q, i) => i).sort((x, y) => (numberOf.get(x) ?? 0) - (numberOf.get(y) ?? 0)).map((i) => (
                <li key={i} className={marked ? (isRight(qs[i], ans[i]) ? 'tick' : 'cross') : ''}><span>{numberOf.get(i)}</span><b>{ansText(qs[i], ans[i])}</b></li>
              ))}
            </ol>
            {marked && <p className="as-total" aria-label={fmt(trS('marksOut', lang), { n: marks })}><span>{marks}</span><small>/20</small></p>}
          </div>
          {!marked ? (
            <button type="button" className="btn block" onClick={() => setMarked(true)}>{trS('submitPaper', lang)} ({answered}/10)</button>
          ) : (
            <>
              {left <= 0 && <p className="as-timeup">{trS('timeUp', lang)}</p>}
              <button type="button" className="btn block" autoFocus onClick={() => onFinish(marks)}>{trS('backToSchool', lang)}</button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
