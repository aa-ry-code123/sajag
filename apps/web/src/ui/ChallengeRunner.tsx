import { useRef, useState } from 'react';
import { chapterResult, uid, loc, type AssessmentEvent, type Challenge, type Lang } from '@sajag/shared';
import type { Activity } from '../state/story';
import { sfx } from '../audio/sound';
import type { EngineCtx, Graded } from './engines/common';
import { ChatEngine, ClassifyEngine, DilemmaEngine, PasswordEngine, PlannerEngine, TogglesEngine } from './engines/Engines';

export interface RunResult { events: AssessmentEvent[]; score: number; stars: 0 | 1 | 2 | 3; passed: boolean }

function toEvent(g: Graded, playerId: string, chapterId: string, stage: number): AssessmentEvent {
  const flagShare = g.redFlagsTotal ? 0.3 : 0;
  const flagRatio = g.redFlagsTotal ? Math.min(1, (g.redFlagsFound ?? 0) / g.redFlagsTotal) : 1;
  const quality = g.quality ?? Math.round(((g.correct ? 1 : 0) * (1 - flagShare) + flagRatio * flagShare * (g.correct ? 1 : 0.5)) * 100) / 100;
  return {
    id: uid(), playerId, ts: Date.now(), source: 'game', chapterId, scenarioId: `${chapterId}:${stage}:${g.scenarioId}`.slice(0, 80),
    skill: g.skill, outcome: !g.correct ? 'incorrect' : quality >= 0.85 ? 'correct' : 'partial', quality, difficulty: g.difficulty,
    redFlagsFound: g.redFlagsFound, redFlagsTotal: g.redFlagsTotal, detail: g.detail.slice(0, 300), timeMs: g.timeMs,
  };
}

export function renderEngine(ch: Challenge, key: string | number, ctx: EngineCtx, onGraded: (g: Graded) => void, onDone: () => void) {
  switch (ch.engine) {
    case 'classify': return <ClassifyEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
    case 'toggles': return <TogglesEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
    case 'chat': return <ChatEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
    case 'password': return <PasswordEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
    case 'dilemma': return <DilemmaEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
    case 'planner': return <PlannerEngine key={key} ch={ch} ctx={ctx} onGraded={onGraded} onDone={onDone} />;
  }
}

export function ChallengeRunner({ activity, playerId, lang, ctx, onFinish, onQuit }: {
  activity: Activity; playerId: string; lang: Lang; ctx: EngineCtx; onFinish: (r: RunResult) => void; onQuit: () => void;
}) {
  const item = activity.item;
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);
  const events = useRef<AssessmentEvent[]>([]);
  const onGraded = (g: Graded) => { events.current.push(toEvent(g, playerId, item.id, stage)); };
  const onDone = () => {
    if (stage + 1 < item.stages.length) { setStage(stage + 1); return; }
    const r = chapterResult(events.current);
    const res: RunResult = { events: events.current, ...r };
    r.passed ? sfx.fanfare() : sfx.bad();
    setResult(res);
  };
  const label = activity.kind === 'chapter' ? `Chapter ${activity.item.number}` : 'Home mission';
  const takeaways = activity.kind === 'chapter' ? activity.item.takeaways : [];
  return (
    <div className="overlay">
      <div className="panel">
        <div className="panel-head">
          <div style={{ flex: 1 }}>
            <div className="sub">{label}</div>
            <h3>{loc(item.title, lang)}</h3>
          </div>
          {item.stages.length > 1 && <div className="progress-dots">{item.stages.map((_, k) => <i key={k} className={k < stage || result ? 'done' : k === stage ? 'on' : ''} />)}</div>}
          {!result && <button className="close-x" aria-label="Leave" onClick={onQuit}>×</button>}
        </div>
        <div className="panel-body">
          {!result ? renderEngine(item.stages[stage], `${item.id}-${stage}`, ctx, onGraded, onDone) : (
            <div className="result">
              <div className="stars" aria-label={`${result.stars} of 3 stars`}>{[1, 2, 3].map((s) => <span key={s} className={s <= result.stars ? '' : 'off'}>★</span>)}</div>
              <div className="score">{result.score}</div>
              <h3 style={{ fontSize: 28, marginTop: 6 }}>{result.passed ? 'Well done, Prahari!' : 'Keep practising!'}</h3>
              <p>{result.passed ? 'You made safe choices. Every decision has been added to your Prahari record.' : 'You need 50 to complete this mission. Look at the explanations and try again: every attempt makes you sharper.'}</p>
              {takeaways.length > 0 && (
                <div className="takeaways"><b>Remember</b><ul>{takeaways.map((t) => <li key={t}>{t}</li>)}</ul></div>
              )}
            </div>
          )}
        </div>
        {result && (
          <div className="panel-foot">
            <button className="btn" onClick={() => onFinish(result)}>Continue ▸</button>
          </div>
        )}
      </div>
    </div>
  );
}
