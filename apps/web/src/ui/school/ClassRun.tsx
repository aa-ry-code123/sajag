// One period of class: the blackboard header (subject, teacher, period, room), a few steps, then a result.
import { useMemo, useState } from 'react';
import { fmt, trS, type Lang } from '@sajag/shared';
import { SUBJECTS, type Subject } from '../../state/school';
import { lessonFor, type Step } from './lessons';
import {
  CircuitStep, CompoundStep, InterestStep, KiteStep, LitmusStep, MatchStep, McqStep, PassStep, ReactionStep, ReadingStep, TimingStep, TrickStep, UrlStep,
} from './activities';
import { subjName } from './common';

export function ClassRun({ subject, seed, lang, period, room, playerName, note, onFinish, onQuit }: {
  subject: Subject; seed: number; lang: Lang; period?: number; room: string; playerName: string; note?: string;
  onFinish: (score: number) => void; onQuit?: () => void;
}) {
  const steps = useMemo(() => lessonFor(subject, seed), [subject, seed]);
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const info = SUBJECTS[subject];
  const done = i >= steps.length;
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const stars = Math.round(avg * 3);
  const next = (s: number) => { setScores((x) => [...x, s]); setI((n) => n + 1); };
  const props = { lang, onDone: next, playerName };
  const render = (st: Step) => {
    switch (st.t) {
      case 'mcq': return <McqStep key={i} q={st} {...props} />;
      case 'compound': return <CompoundStep key={i} {...props} />;
      case 'interest': return <InterestStep key={i} {...props} />;
      case 'litmus': return <LitmusStep key={i} {...props} />;
      case 'circuit': return <CircuitStep key={i} {...props} />;
      case 'url': return <UrlStep key={i} {...props} />;
      case 'pass': return <PassStep key={i} {...props} />;
      case 'trick': return <TrickStep key={i} msg={st.msg} {...props} />;
      case 'match': return <MatchStep key={i} set={st.set} seed={seed} {...props} />;
      case 'reaction': return <ReactionStep key={i} {...props} />;
      case 'timing': return <TimingStep key={i} {...props} />;
      case 'reading': return <ReadingStep key={i} {...props} />;
      case 'kite': return <KiteStep key={i} seed={seed} {...props} />;
    }
  };
  return (
    <div className="sc-scrim">
      <section className="sc-class" role="dialog" aria-modal="true" aria-label={subjName(subject, lang)} style={{ ['--subj' as string]: info.color }}>
        <header className="board">
          <span className="board-icon" aria-hidden="true">{info.icon}</span>
          <div className="board-text">
            <h2>{subjName(subject, lang)}</h2>
            <p>{info.teacher}{period ? ` · ${fmt(trS('period', lang), { n: period })}` : ''} · {room}</p>
          </div>
          <ol className="board-dots" aria-label={`${Math.min(i + 1, steps.length)} / ${steps.length}`}>
            {steps.map((_, k) => <li key={k} className={k < i ? (scores[k] >= 0.6 ? 'ok' : 'meh') : k === i ? 'now' : ''} />)}
          </ol>
          {onQuit && !done && <button type="button" className="sc-x" onClick={onQuit} aria-label={trS('close', lang)}>×</button>}
        </header>
        {note && i === 0 && <p className="class-note">{note}</p>}
        <div className="class-body">
          {!done ? render(steps[i]) : (
            <div className="class-end">
              <p className="class-stars" aria-label={`${stars} / 3`}>{[1, 2, 3].map((s) => <i key={s} className={s <= stars ? 'on' : ''}>★</i>)}</p>
              <h3>{trS('classOver', lang)}</h3>
              <p>{fmt(trS('score', lang), { n: scores.filter((s) => s >= 0.6).length, m: steps.length })} · +{10 + stars * 5} XP</p>
              <button type="button" className="btn" autoFocus onClick={() => onFinish(avg)}>{trS('backToSchool', lang)}</button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
