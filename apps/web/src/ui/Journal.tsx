// The player's Journal: a diary that writes itself as the story moves on. It holds the current goal,
// the story so far (each beat's `journal` line), open side stories with their places, the takeaways,
// and a link to the Case Board in the phone. Replays live here too.
import { useEffect, useState } from 'react';
import { CHOICES, choiceFlag, endingFor, tr, type ChapterProgress, type Lang, type WorldState } from '@sajag/shared';
import { BEATS, SIDES } from '../state/content';
import { currentObjective, findActivity, npcName, questList, type Activity } from '../state/story';
import { fmt } from '@sajag/shared';
import { ReportCardView } from './school/ReportCard';
import { trS } from '@sajag/shared';

type Tab = 'now' | 'diary' | 'learnt' | 'school';

export function Journal({ lang, progress, world, placeName, onWalk, onRide, canRide, onReplay, onCase, onClose, school }: {
  lang: Lang; progress: ChapterProgress[]; world: WorldState;
  placeName: (locId: string) => string;
  onWalk: (locId: string) => void; onRide: (locId: string) => void; canRide?: (locId: string) => boolean;
  onReplay: (a: Activity) => void; onCase: () => void; onClose: () => void;
  /** School life: the report card tab (stream C). */
  school?: { day: number; minute: number; playerName: string; onTimetable: () => void };
}) {
  const [tab, setTab] = useState<Tab>('now');
  const pr = (id: string) => progress.find((p) => p.chapterId === id && p.status === 'completed');
  const obj = currentObjective(progress, world);
  const quests = questList(progress, world.flags);
  const diary = [...BEATS(), ...SIDES()].map((x) => ({ x, p: pr(x.id) })).filter((e) => e.p)
    .sort((a, b) => a.p!.updatedAt - b.p!.updatedAt);
  const takeaways = diary.flatMap((e) => e.x.takeaways.filter((t) => t?.trim()).map((t) => ({ t, id: e.x.id })));
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key.toLowerCase() === 'j') { e.preventDefault(); e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  const stars = (n: number) => <span className="jr-stars" aria-label={`${n} / 3`}>{[1, 2, 3].map((s) => <i key={s} className={s <= n ? 'on' : ''}>★</i>)}</span>;
  const goButtons = (loc: string) => (
    <span className="jr-go">
      <button type="button" className="jr-btn" onClick={() => onWalk(loc)}>{tr('walkThere', lang)}</button>
      {(canRide?.(loc) ?? true) && <button type="button" className="jr-btn ghost" onClick={() => onRide(loc)}>{tr('takeAuto', lang)}</button>}
    </span>
  );
  return (
    <div className="journal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="journal" role="dialog" aria-modal="true" aria-label={tr('journal', lang)}>
        <header className="jr-head">
          <h2>{tr('journal', lang)}</h2>
          <nav className="jr-tabs" role="tablist">
            {(['now', 'diary', 'learnt', ...(school ? ['school'] : [])] as Tab[]).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
                {t === 'school' ? trS('reportCard', lang) : tr(t === 'now' ? 'journalNow' : t === 'diary' ? 'journalDiary' : 'journalTakeaways', lang)}
              </button>
            ))}
          </nav>
          <button type="button" className="jr-close" onClick={onClose} aria-label={tr('close', lang)}>×</button>
        </header>
        <div className="jr-page">
          {tab === 'now' && (
            <>
              <article className="jr-goal">
                {obj ? (
                  <>
                    <p className="jr-goal-text">{obj.text}</p>
                    <p className="jr-where">{placeName(obj.location)}{obj.npc ? ` · ${npcName(obj.npc)}` : ''}</p>
                    {goButtons(obj.location)}
                  </>
                ) : <p className="jr-goal-text">{tr('objFree', lang)}</p>}
              </article>
              <h3 className="jr-h">{tr('journalSides', lang)}</h3>
              {/* every quest: open ones first with directions, then locked (greyed, with when), then done */}
              <ul className="jr-sides">
                {[...quests.filter((q) => q.status === 'open'), ...quests.filter((q) => q.status === 'locked'), ...quests.filter((q) => q.status === 'done')].map(({ m, status, after }) => (
                  <li key={m.id} className={'jr-quest ' + status}>
                    <div>
                      <b>{status === 'done' ? '✓ ' : status === 'locked' ? '🔒 ' : ''}{status === 'locked' ? m.title[lang] || m.title.en : m.objective}</b>
                      <span className="jr-where">{status === 'locked' ? fmt(tr('questUnlocks', lang), { n: after }) : `${placeName(m.location)} · ${npcName(m.npc)}`}</span>
                    </div>
                    {status === 'open' && goButtons(m.location)}
                    {status === 'done' && <button type="button" className="jr-link" onClick={() => { const a = findActivity(m.id); if (a) onReplay(a); }}>{tr('playAgain', lang)}</button>}
                  </li>
                ))}
              </ul>
              {quests.every((q) => q.status !== 'open') && <p className="jr-empty">{tr('noSides', lang)}</p>}
              <button type="button" className="jr-case" onClick={onCase}>
                <span aria-hidden="true" className="jr-case-pin" />{tr('openCaseBoard', lang)}
              </button>
            </>
          )}
          {tab === 'diary' && (
            diary.length === 0 ? <p className="jr-empty hand">{tr('journalEmpty', lang)}</p> : (
              <ol className="jr-diary">
                {diary.map(({ x, p }) => (
                  <li key={x.id} className={x.id.startsWith('q') ? 'side' : ''}>
                    <p className="jr-entry">{x.journal}</p>
                    <div className="jr-entry-foot">
                      <span className="jr-where">{placeName(x.location)}</span>
                      {stars(p!.stars)}
                      <button type="button" className="jr-link" onClick={() => { const a = findActivity(x.id); if (a) onReplay(a); }}>{tr('playAgain', lang)}</button>
                    </div>
                  </li>
                ))}
              </ol>
            )
          )}
          {tab === 'diary' && (() => {
            // The choices the story remembers, in the diary's voice, and the ending they earned.
            const mine = Object.keys(CHOICES).filter((c) => world.flags[choiceFlag(c)]);
            if (!mine.length && !world.flags.ending) return null;
            return (
              <section className="jr-choices">
                <h3 className="jr-h">{tr('choicesTitle', lang)}</h3>
                <ul>{mine.map((c) => <li key={c} className="hand">{CHOICES[c][0].toUpperCase() + CHOICES[c].slice(1)}.</li>)}</ul>
                {world.flags.ending && <p className="jr-entry"><b>{endingFor(world.flags).title}.</b> {endingFor(world.flags).journal}</p>}
              </section>
            );
          })()}
          {tab === 'school' && school && (
            <ReportCardView world={world} day={school.day} minute={school.minute} lang={lang} playerName={school.playerName} onTimetable={school.onTimetable} />
          )}
          {tab === 'learnt' && (
            takeaways.length === 0 ? <p className="jr-empty hand">{tr('journalEmpty', lang)}</p> : (
              <ul className="jr-learnt">{takeaways.map((t, i) => <li key={t.id + i}>{t.t}</li>)}</ul>
            )
          )}
        </div>
      </section>
    </div>
  );
}
