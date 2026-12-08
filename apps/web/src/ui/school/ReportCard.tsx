// Report card tab of the Journal: unit test marks, attendance, classes, conduct and the school diary.
import { fmt, trS, type Lang, type SchoolKey, type WorldState } from '@sajag/shared';
import { SUBJECTS, dateLabel, hasLicence, reportCard, type Subject } from '../../state/school';
import { subjName } from './common';
import { LicenceCard } from './Licence';

export function ReportCardView({ world, day, minute, lang, playerName, onTimetable }: { world: WorldState; day: number; minute: number; lang: Lang; playerName: string; onTimetable?: () => void }) {
  const r = reportCard(world.flags, day, minute);
  const subjects = [...new Set(r.exams.map((e) => e.subject))];
  const classSubs = (Object.keys(r.classes) as Subject[]);
  return (
    <div className="rc">
      <header className="rc-head">
        <div><p className="rc-school">{trS('examSchool', lang)}</p><h3>{trS('reportCard', lang)} · VII B</h3><p className="rc-name">{playerName}</p></div>
        {onTimetable && <button type="button" className="jr-btn" onClick={onTimetable}>{trS('timetable', lang)}</button>}
      </header>
      <table className="rc-marks">
        <thead><tr><th>{trS('marks', lang)}</th><th>{fmt(trS('unitTest', lang), { n: 1 })}</th><th>{fmt(trS('unitTest', lang), { n: 2 })}</th></tr></thead>
        <tbody>
          {subjects.map((s) => (
            <tr key={s}>
              <th style={{ ['--subj' as string]: SUBJECTS[s].color }}>{subjName(s, lang)}</th>
              {[1, 2].map((t) => {
                const e = r.exams.find((x) => x.subject === s && x.test === t);
                const v = e ? (e.marks === null ? (e.day < day ? trS('absentAB', lang) : '') : e.marks < 0 ? trS('absentAB', lang) : `${e.marks}/20`) : '';
                return <td key={t} className={e && e.marks !== null && e.marks >= 0 && e.marks < 8 ? 'low' : ''}>{e ? (v || <small>{dateLabel(e.day, lang, { day: 'numeric', month: 'short' })}</small>) : trS('notYet', lang)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rc-stats">
        <div><b>{r.pct}%</b><small>{trS('attendance', lang)}</small><span>{r.present}/{r.marked}</span></div>
        <div><b>{r.late}</b><small>{trS('lateCount', lang)}</small></div>
        <div><b>{r.absent}</b><small>{trS('absentCount', lang)}</small></div>
        <div className={'grade g-' + r.conduct}><b>{r.conduct}</b><small>{trS('conduct', lang)}</small></div>
      </div>
      {classSubs.length > 0 && (
        <p className="rc-classes"><b>{trS('classesAttended', lang)}:</b> {classSubs.map((s) => `${subjName(s, lang)} ×${r.classes[s]!.done}`).join(' · ')}</p>
      )}
      <h4 className="rc-h">{trS('diaryRemarks', lang)}</h4>
      {r.remarks.length === 0 ? <p className="rc-empty">{trS('noRemarks', lang)}</p> : (
        <ul className="rc-remarks">
          {[...r.remarks].reverse().map((m, i) => (
            <li key={i} className={m.g ? 'good' : ''}>
              <span className="rc-date">{dateLabel(m.d, lang, { day: 'numeric', month: 'short' })}</span>
              <span className="rc-text">{fmt(trS(('rem_' + m.k) as SchoolKey, lang), { subject: m.s ? subjName(m.s, lang) : '' })}</span>
            </li>
          ))}
        </ul>
      )}
      {hasLicence(world.flags) && (
        <div className="rc-lic"><LicenceCard name={playerName} licNo={String(world.flags['sc:licNo'] ?? 'GJ-08/CYC')} day={Number(world.flags['sc:licDay'] ?? day)} lang={lang} /></div>
      )}
    </div>
  );
}
