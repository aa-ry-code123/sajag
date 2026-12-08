// Small paid jobs around Palanpur. A job opens on a "parchi" (a kraft-paper work slip): who it's for, what to do,
// the pay and how long it takes. The mini-task runs for 30-90 real seconds; success pays from the employer
// and moves the clock on (GamePage does both in onPaid).
import { useEffect, useState } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import { JOBS, type JobId } from '../../state/wallet';
import { makeT, rupees, timeText } from '../phone/kit';
import { sfx } from '../../audio/sound';
import { KiranaGame } from './Kirana';
import { TiffinGame } from './Tiffin';
import { WorkshopGame } from './Workshop';
import { ChoresGame } from './Chores';
import { NewspaperGame } from './Newspaper';
import './jobs.css';

export interface JobGameProps { lang: Lang; onWin: () => void; onLose: () => void }

const GAMES: Record<JobId, (p: JobGameProps) => JSX.Element> = {
  kirana: KiranaGame, tiffin: TiffinGame, workshop: WorkshopGame, chores: ChoresGame, newspaper: NewspaperGame,
};
const WHO: Record<JobId, string> = {
  kirana: 'Gupta Kirana Store', tiffin: 'Annapurna Tiffin Service', workshop: 'Shree Diamond Works', chores: 'Maa', newspaper: 'Banas Samachar',
};

export function JobRunner({ id, lang, minutes, doneToday, onPaid, onClose }: {
  id: JobId; lang: Lang; minutes: number; doneToday: boolean;
  /** Called once when the task is won: pay the player and advance the clock. */
  onPaid: () => void;
  onClose: () => void;
}) {
  const t = makeT(lang);
  const job = JOBS[id];
  const [stage, setStage] = useState<'intro' | 'play' | 'win' | 'lose'>('intro');
  const [round, setRound] = useState(0);
  const open = minutes >= job.from && minutes < job.to;
  const Game = GAMES[id];

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && stage !== 'play') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [stage, onClose]);

  const blocked = doneToday ? t('jobDoneToday') : !open ? t('jobClosed', { from: timeText(job.from, lang), to: timeText(job.to, lang) }) : null;

  return (
    <div className="jb-scrim" role="dialog" aria-modal="true" aria-label={t(`job_${id}_title` as 'job_kirana_title')}>
      <div className={`jb jb-${id} stage-${stage}`}>
        {stage === 'intro' && (
          <div className="jb-slip">
            <span className="jb-slip-who">{WHO[id]}</span>
            <h2>{t(`job_${id}_title` as 'job_kirana_title')}</h2>
            <p className="jb-slip-how">{t(`job_${id}_how` as 'job_kirana_how')}</p>
            <div className="jb-slip-terms">
              <span className="jb-stamp">{rupees(job.pay)}</span>
              <span>{t('jobPay', { n: rupees(job.pay) })}<br />{t('jobTime', { n: job.minutes })}</span>
            </div>
            {blocked && <p className="jb-blocked" role="status">{blocked}</p>}
            <div className="jb-acts">
              {!blocked && <button type="button" className="jb-btn" autoFocus onClick={() => { sfx.open(); setStage('play'); }}>{t('jobStart')}</button>}
              <button type="button" className="jb-btn ghost" onClick={onClose}>{blocked ? t('jobLeave') : t('jobLater')}</button>
            </div>
          </div>
        )}
        {stage === 'play' && (
          <div className="jb-play">
            <header className="jb-head">
              <b>{t(`job_${id}_title` as 'job_kirana_title')}</b>
              <button type="button" className="jb-x" onClick={onClose} aria-label={t('jobLeave')}>×</button>
            </header>
            <Game key={round} lang={lang} onWin={() => { sfx.good(); onPaid(); setStage('win'); }} onLose={() => { sfx.bad(); setStage('lose'); }} />
          </div>
        )}
        {stage === 'win' && (
          <div className="jb-slip jb-result">
            <span className="jb-coin" aria-hidden="true">₹</span>
            <h2>{t('jobWin', { n: job.pay })}</h2>
            <p>{t('jobWinSub', { n: job.minutes })}</p>
            <div className="jb-acts"><button type="button" className="jb-btn" autoFocus onClick={onClose}>{t('jobCollect')}</button></div>
          </div>
        )}
        {stage === 'lose' && (
          <div className="jb-slip jb-result">
            <h2>{t('jobFail')}</h2>
            <p>{t('jobFailSub')}</p>
            <div className="jb-acts">
              <button type="button" className="jb-btn" autoFocus onClick={() => { setRound((r) => r + 1); setStage('play'); }}>{t('jobRetry')}</button>
              <button type="button" className="jb-btn ghost" onClick={onClose}>{t('jobLeave')}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** A countdown that calls onEnd once when it reaches zero. */
export function useCountdown(secs: number, onEnd: () => void, running = true) {
  const [left, setLeft] = useState(secs);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { onEnd(); return; }
    const id = window.setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => window.clearTimeout(id);
  }, [left, running]); // eslint-disable-line react-hooks/exhaustive-deps
  return left;
}

export function Timer({ left, total, lang }: { left: number; total: number; lang: Lang }) {
  const t = makeT(lang);
  return (
    <div className={`jb-timer${left <= 10 ? ' low' : ''}`} role="timer" aria-label={t('jobSecs', { n: left })}>
      <i style={{ width: `${(left / total) * 100}%` }} />
      <span>{t('jobSecs', { n: left })}</span>
    </div>
  );
}
