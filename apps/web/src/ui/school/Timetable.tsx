// The HUD timetable chip and the full printed timetable (the sheet pinned on Class 7 B's notice board).
import { useState, type ReactElement } from 'react';
import { fmt, trS, type Lang, type WorldState } from '@sajag/shared';
import {
  EXAMS, SUBJECTS, UTTARAYAN, dateLabel, daySlots, hhmm, isHoliday, weekday, type Slot,
} from '../../state/school';
import { slotName, subjName } from './common';

export interface ChipView {
  kicker: string; title: string; time: string; progress: number | null; color: string;
  status?: { text: string; tone: 'ok' | 'warn' | 'bad' | 'info' };
  action?: { label: string; id: string };
}

export function SchoolChip({ v, onOpen, onAction }: { v: ChipView; onOpen: () => void; onAction: (id: string) => void }) {
  return (
    <div className="tt-chip" style={{ ['--subj' as string]: v.color }}>
      <button type="button" className="tt-chip-main" onClick={onOpen} aria-label={`${v.kicker}: ${v.title}, ${v.time}`}>
        <span className="tt-kicker">{v.kicker}<span className="tt-time">{v.time}</span></span>
        <span className="tt-title">{v.title}</span>
        {v.progress !== null && <span className="tt-bar" aria-hidden="true"><i style={{ width: `${Math.round(v.progress * 100)}%` }} /></span>}
      </button>
      {(v.status || v.action) && (
        <span className="tt-chip-side">
          {v.status && <span className={'tt-status ' + v.status.tone}>{v.status.text}</span>}
          {v.action && <button type="button" className="tt-act" onClick={() => onAction(v.action!.id)}>{v.action.label}</button>}
        </span>
      )}
    </div>
  );
}

const DAYS = [1, 2, 3, 4, 5, 6];

export function TimetableSheet({ day, minute, lang, world, placeName, onClose, onWay, actions }: {
  day: number; minute: number; lang: Lang; world: WorldState; placeName: (id: string) => string;
  onClose: () => void; onWay: (room: string) => void;
  actions: { id: string; label: string; run: () => void }[];
}) {
  const todayWd = weekday(day);
  const [pick, setPick] = useState(todayWd === 0 ? 1 : todayWd);
  // The week that holds today (Mon..Sat), as game days.
  const monday = day - ((todayWd + 6) % 7);
  const dayOf = (wd: number) => monday + (wd - 1);
  const head = daySlots(4); // a full weekday (Mon 4 Jan) gives the period times
  const periodTimes = head.filter((s) => s.kind === 'period');
  const now = (d: number, s: Slot) => d === day && minute >= s.start && minute < s.end;
  const cell = (d: number, s: Slot | undefined, key: string | number) => {
    if (!s) return <td key={key} className="tt-empty" />;
    const color = s.subject ? SUBJECTS[s.subject].color : '#999';
    return (
      <td key={key} className={'tt-cell' + (s.kind === 'exam' ? ' exam' : '') + (now(d, s) ? ' now' : '')} style={{ ['--subj' as string]: color }} colSpan={s.kind === 'exam' ? 2 : 1}>
        <b>{s.kind === 'exam' ? `✎ ${slotName(s, lang)}` : slotName(s, lang)}</b>
        <small>{placeName(s.room)}</small>
      </td>
    );
  };
  const rowFor = (wd: number) => {
    const d = dayOf(wd);
    const hol = isHoliday(d);
    const slots = daySlots(d).filter((s) => s.kind === 'period' || s.kind === 'exam');
    const cells: ReactElement[] = [];
    if (hol) cells.push(<td key="h" className="tt-hol" colSpan={periodTimes.length}>{d === UTTARAYAN ? `🪁 ${trS('uttarayan', lang)}` : trS('holiday', lang)}</td>);
    else {
      let k = 0;
      for (let i = 0; i < periodTimes.length; i++) {
        const s = slots.find((x) => x.i === i);
        if (s) { cells.push(cell(d, s, i)); if (s.kind === 'exam') i++; }
        else if (!slots.some((x) => x.kind === 'exam' && x.i === i - 1)) cells.push(<td key={'e' + k++} className="tt-empty" />);
      }
    }
    return { d, hol, cells };
  };
  const list = (() => { const d = dayOf(pick); return { d, slots: daySlots(d) }; })();
  const upcoming = EXAMS.filter((e) => e.day >= day);
  const attendance = world.flags['sc:att:' + day];
  return (
    <div className="sc-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="tt-sheet" role="dialog" aria-modal="true" aria-label={trS('timetableOf', lang)}>
        <span className="tt-pin" aria-hidden="true" />
        <header className="tt-head">
          <div>
            <p className="tt-school">{trS('examSchool', lang)}</p>
            <h2>{trS('timetableOf', lang)}</h2>
            <p className="tt-sub">{trS('assembly', lang)} 7:50 · {fmt(trS('period', lang), { n: 1 })} 8:00 · {trS('lunch', lang)} 10:00 · {hhmm(810)} PM{attendance ? ` · ${trS('attendance', lang)}: ${attendance === 'on' ? '✓' : String(attendance)}` : ''}</p>
          </div>
          <button type="button" className="sc-x" onClick={onClose} aria-label={trS('close', lang)}>×</button>
        </header>
        <div className="tt-grid-wrap">
          <table className="tt-grid">
            <thead>
              <tr><th />{periodTimes.map((s, i) => <th key={i} className={i === 3 ? 'after-lunch' : ''}><b>{s.n}</b><small>{hhmm(s.start)}</small></th>)}</tr>
            </thead>
            <tbody>
              {DAYS.map((wd) => {
                const r = rowFor(wd);
                return <tr key={wd} className={(r.d === day ? 'today' : '') + (r.hol ? ' hol' : '')}><th>{dateLabel(r.d, lang, { weekday: 'short', day: 'numeric' })}{r.d === day && <em className="tt-today">{trS('today', lang)}</em>}</th>{r.cells}</tr>;
              })}
            </tbody>
          </table>
        </div>
        <div className="tt-list">
          <nav className="tt-days" aria-label={trS('timetable', lang)}>
            {DAYS.map((wd) => <button key={wd} type="button" className={(pick === wd ? 'on' : '') + (dayOf(wd) === day ? ' today' : '')} onClick={() => setPick(wd)}>{dateLabel(dayOf(wd), lang, { weekday: 'short' })}<small>{dateLabel(dayOf(wd), lang, { day: 'numeric' })}</small></button>)}
          </nav>
          {isHoliday(list.d) ? <p className="tt-hol-line">{list.d === UTTARAYAN ? `🪁 ${trS('uttarayan', lang)}` : trS('holiday', lang)}</p> : (
            <ol>
              {list.slots.map((s) => (
                <li key={s.start} className={(now(list.d, s) ? 'now ' : '') + 'k-' + s.kind} style={{ ['--subj' as string]: s.subject ? SUBJECTS[s.subject].color : '#b9a98a' }}>
                  <span className="tt-l-time">{hhmm(s.start)}</span>
                  <span className="tt-l-name"><b>{slotName(s, lang)}</b>{(s.kind === 'period' || s.kind === 'exam') && <small>{placeName(s.room)} · {s.subject ? SUBJECTS[s.subject].teacher : ''}</small>}</span>
                  {(s.kind === 'period' || s.kind === 'exam') && list.d === day && minute < s.end && <button type="button" className="tt-way" onClick={() => onWay(s.room)} aria-label={`${trS('showWay', lang)}: ${placeName(s.room)}`}>➜</button>}
                </li>
              ))}
            </ol>
          )}
        </div>
        <footer className="tt-foot">
          {upcoming.length > 0 && (
            <p className="tt-notice">✎ {upcoming.map((e) => `${dateLabel(e.day, lang, { weekday: 'short', day: 'numeric', month: 'short' })}: ${fmt(trS('unitTest', lang), { n: e.test })} ${subjName(e.subject, lang)}`).join(' · ')}</p>
          )}
          <div className="tt-actions">{actions.map((a) => <button key={a.id} type="button" className="btn small" onClick={a.run}>{a.label}</button>)}</div>
        </footer>
      </section>
    </div>
  );
}
