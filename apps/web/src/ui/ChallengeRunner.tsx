// A beat's challenge happens on a real-looking device in the world: somebody's phone, a laptop, or
// cards laid out on a table. There is no quiz chrome: the person who handed it over speaks the prompt,
// and the player can step away at any time. The result moment is shown by GamePage afterwards.
import { useRef, useState } from 'react';
import { NPCS, chapterResult, tr, uid, type AssessmentEvent, type Challenge, type Lang } from '@sajag/shared';
import type { Activity } from '../state/story';
import { sfx } from '../audio/sound';
import type { EngineCtx, Graded } from './engines/common';
import { ChatEngine, ClassifyEngine, DilemmaEngine, PasswordEngine, PlannerEngine, TogglesEngine } from './engines/Engines';
import { npcColor } from './Dialogue';

export interface RunResult { events: AssessmentEvent[]; score: number; stars: 0 | 1 | 2 | 3; passed: boolean; choices?: string[] }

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

export type Device = 'phone' | 'laptop' | 'table';
const LAPTOP_KINDS = new Set(['email', 'link', 'headline']);
export function deviceFor(ch: Challenge): Device {
  switch (ch.engine) {
    case 'classify': {
      const lap = ch.items.filter((i) => LAPTOP_KINDS.has(i.kind)).length;
      return lap * 2 > ch.items.length ? 'laptop' : 'phone';
    }
    case 'password': return 'laptop';
    case 'dilemma': case 'planner': return 'table';
    default: return 'phone';
  }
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

const initialsOf = (name: string) => name.replace(/\(.*\)/, '').split(/\s+/).filter((w) => w && !/^(mr|mrs|ms)\.?$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

/** A small phone status bar inside a device frame. */
function StatusBar({ clock }: { clock?: string }) {
  return (
    <div className="dev-status" aria-hidden="true">
      <span>{clock ?? '9:41'}</span><i className="dev-notch" /><span className="dev-icons">▮▮▮ ◔</span>
    </div>
  );
}

export function ChallengeRunner({ activity, playerId, lang, ctx, clock, onFinish, onQuit }: {
  activity: Activity; playerId: string; lang: Lang; ctx: EngineCtx; clock?: string; onFinish: (r: RunResult) => void; onQuit: () => void;
}) {
  const item = activity.item;
  const [stage, setStage] = useState(0);
  const events = useRef<AssessmentEvent[]>([]);
  const finished = useRef(false);
  const choices = useRef<string[]>([]);
  const onGraded = (g: Graded) => { events.current.push(toEvent(g, playerId, item.id, stage)); if (g.sets) choices.current.push(g.sets); };
  const onDone = () => {
    if (stage + 1 < item.stages.length) { setStage(stage + 1); sfx.open(); return; }
    if (finished.current) return;
    finished.current = true;
    const r = chapterResult(events.current);
    r.passed ? sfx.fanfare() : sfx.bad();
    onFinish({ events: events.current, ...r, choices: choices.current });
  };
  const ch = item.stages[stage];
  if (!ch) return null;
  const device = deviceFor(ch);
  const npc = NPCS.find((n) => n.id === item.npc);
  const name = (npc?.name ?? item.npc).replace(/ \(.*\)/, '');
  const color = npcColor(item.npc);
  const laptopTitle = ch.engine === 'password' ? ch.target : ch.engine === 'classify' ? (ch.items[0]?.kind === 'email' ? 'Mail' : 'Browser') : '';
  return (
    <div className={`moment moment-${device}`} role="dialog" aria-modal="true" aria-label={name}>
      <header className="moment-cap">
        <span className="moment-av" style={{ background: color }} aria-hidden="true">{initialsOf(name)}</span>
        <div className="moment-say">
          <b>{name}</b>
          <p>{ch.prompt}</p>
        </div>
        {item.stages.length > 1 && <span className="moment-dots" aria-hidden="true">{item.stages.map((_, k) => <i key={k} className={k < stage ? 'done' : k === stage ? 'on' : ''} />)}</span>}
        <button type="button" className="moment-leave" onClick={onQuit}>{tr('putDown', lang)}</button>
      </header>
      <div className="moment-stage">
        {device === 'phone' && (
          <div className="dev-phone"><div className="dev-phone-screen"><StatusBar clock={clock} /><div className="dev-scroll">{renderEngine(ch, `${item.id}-${stage}`, ctx, onGraded, onDone)}</div></div></div>
        )}
        {device === 'laptop' && (
          <div className="dev-laptop">
            <div className="dev-lid">
              <div className="dev-chrome" aria-hidden="true"><i /><i /><i /><span>{laptopTitle}</span></div>
              <div className="dev-scroll">{renderEngine(ch, `${item.id}-${stage}`, ctx, onGraded, onDone)}</div>
            </div>
            <div className="dev-base" aria-hidden="true" />
          </div>
        )}
        {device === 'table' && (
          <div className="dev-table"><div className="dev-scroll">{renderEngine(ch, `${item.id}-${stage}`, ctx, onGraded, onDone)}</div></div>
        )}
      </div>
    </div>
  );
}
