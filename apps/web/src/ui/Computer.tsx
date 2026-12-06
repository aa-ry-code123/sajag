// SajagOS: the family / lab computer. Free practice with a mailbox, a browser full of tricky ads,
// and the Prahari notebook of everything learned so far.
import { useMemo, useRef, useState } from 'react';
import { CHAPTERS, HOME_MISSIONS, fmt, fmtParts, loc, tr, uid, type Lang, type AssessmentEvent, type ChapterProgress, type ClassifyChallenge, type ClassifyItem } from '@sajag/shared';
import { sfx } from '../audio/sound';
import { ClassifyEngine } from './engines/Engines';
import type { EngineCtx, Graded } from './engines/common';

type App = 'mail' | 'browser' | 'notebook' | 'help' | null;

export function Computer({ onClose, onEvents, progress, infected, ctx, playerId, owner, lang }: {
  lang: Lang; onClose: () => void; onEvents: (e: AssessmentEvent[]) => void; progress: ChapterProgress[]; infected: boolean; ctx: EngineCtx; playerId: string; owner: string;
}) {
  const [app, setApp] = useState<App>(null);
  const [now] = useState(() => new Date());
  const icons: { id: App; label: string; icon: string; bg: string }[] = [
    { id: 'mail', label: tr('app_mail', lang), icon: '✉', bg: '#ff8a3d' },
    { id: 'browser', label: tr('app_browser', lang), icon: '🌐', bg: '#3dd6ff' },
    { id: 'notebook', label: tr('app_notebook', lang), icon: '📒', bg: '#ffd23d' },
    { id: 'help', label: tr('app_help', lang), icon: '☎', bg: '#45e0c0' },
  ];
  return (
    <div className="overlay" style={{ background: 'rgba(0,0,0,.6)' }}>
      <div className={'os' + (infected ? ' infected' : '')}>
        <div className="os-desk">
          {infected ? (
            <div style={{ gridColumn: '1 / -1', color: '#fff', textAlign: 'center', padding: '40px 10px', fontFamily: 'var(--font-head)' }}>
              <div style={{ fontSize: 'clamp(26px, 6vw, 46px)', lineHeight: 1.15 }}>{tr('filesLocked', lang)}</div>
              <p style={{ fontSize: 18, fontFamily: 'var(--font-body)' }}>{tr('ransomText', lang)}</p>
              <p style={{ fontSize: 16, fontFamily: 'var(--font-body)', color: '#ffd27a' }}>{fmt(tr('neverPay', lang), { title: loc(HOME_MISSIONS.find((m) => m.failFlag === 'pc_infected')?.title ?? { en: 'The Free Game' }, lang) })}</p>
            </div>
          ) : icons.map((i) => (
            <button key={i.id} className="os-icon" onClick={() => { sfx.open(); setApp(i.id); }}>
              <span className="i" style={{ background: i.bg }}>{i.icon}</span>{i.label}
            </button>
          ))}
          {app && !infected && (
            <div className="os-win">
              <div className="os-win-head">
                <span style={{ flex: 1 }}>{icons.find((x) => x.id === app)?.label}</span>
                <button className="btn small ghost" onClick={() => setApp(null)}>{tr('close', lang)}</button>
              </div>
              <div className="os-win-body">
                {app === 'mail' && <MailApp ctx={ctx} onEvents={onEvents} playerId={playerId} lang={lang} />}
                {app === 'browser' && <BrowserApp onEvents={onEvents} playerId={playerId} lang={lang} />}
                {app === 'notebook' && <Notebook progress={progress} lang={lang} />}
                {app === 'help' && <Helpline lang={lang} />}
              </div>
            </div>
          )}
        </div>
        <div className="os-bar">
          <b style={{ fontFamily: 'var(--font-head)' }}>SajagOS</b>
          <span className="note os-owner">{owner}</span>
          <span style={{ flex: 1 }} />
          <span className="os-clock">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <button className="btn small red" onClick={onClose}>{tr('shutDown', lang)}</button>
        </div>
      </div>
    </div>
  );
}

function practiceItems(): ClassifyItem[] {
  const pool: ClassifyItem[] = [];
  for (const c of CHAPTERS) for (const s of c.stages) {
    if (s.engine === 'classify' && s.verdicts[0] === 'Safe') pool.push(...s.items.filter((i) => i.kind === 'email' || i.kind === 'sms'));
  }
  return pool.sort(() => Math.random() - 0.5).slice(0, 5);
}

function MailApp({ ctx, onEvents, playerId, lang }: { ctx: EngineCtx; onEvents: (e: AssessmentEvent[]) => void; playerId: string; lang: Lang }) {
  const ch = useMemo<ClassifyChallenge>(() => ({ engine: 'classify', prompt: tr('inboxPrompt', lang), verdicts: ['Safe', 'Suspicious'], items: practiceItems() }), [lang]);
  const [done, setDone] = useState(false);
  const evs = useRef<AssessmentEvent[]>([]);
  const graded = (g: Graded) => evs.current.push({
    id: uid(), playerId, ts: Date.now(), source: 'game', scenarioId: `practice:${g.scenarioId}`, skill: g.skill,
    outcome: g.correct ? 'correct' : 'incorrect', quality: g.correct ? (g.redFlagsTotal ? 0.7 + 0.3 * Math.min(1, (g.redFlagsFound ?? 0) / g.redFlagsTotal) : 1) : 0,
    difficulty: g.difficulty, redFlagsFound: g.redFlagsFound, redFlagsTotal: g.redFlagsTotal, detail: `Practice inbox: ${g.detail}`.slice(0, 300), timeMs: g.timeMs,
  });
  if (done) return <div className="explain ok">{tr('inboxClear', lang)}</div>;
  return <ClassifyEngine ch={ch} ctx={ctx} onGraded={graded} onDone={() => { onEvents(evs.current); setDone(true); }} />;
}

function BrowserApp({ onEvents, playerId, lang }: { onEvents: (e: AssessmentEvent[]) => void; playerId: string; lang: Lang }) {
  const [popup, setPopup] = useState<'prize' | 'download' | null>('prize');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const log = (skill: AssessmentEvent['skill'], ok: boolean, detail: string, text: string) => {
    onEvents([{ id: uid(), playerId, ts: Date.now(), source: 'game', scenarioId: 'browser:' + skill, skill, outcome: ok ? 'correct' : 'incorrect', quality: ok ? 1 : 0, difficulty: 1, detail }]);
    ok ? sfx.good() : sfx.bad();
    setMsg({ ok, text });
  };
  return (
    <div style={{ position: 'relative', minHeight: 420 }}>
      <div className="row" style={{ marginBottom: 12 }}><span className="addr">https://www.taaza-khabar.test/sports/cricket</span></div>
      <h2 style={{ fontSize: 28 }}>India clinch the series in a last-over thriller</h2>
      <p>Chasing 287, India needed 9 runs off the final over. A calm boundary off the fourth ball sealed a famous win and the series 3–1…</p>
      <div style={{ background: '#fff4dd', border: '2px dashed #f4a62a', borderRadius: 12, padding: 12, margin: '14px 0' }}>
        <b>{tr('sponsored', lang)}</b> CricketLegends 2026 FULL VERSION FREE! <button className="btn small red" onClick={() => log('malware', false, 'Browser: clicked a "free full version" game download ad', tr('browserBadDl', lang))}>Download .exe</button>
      </div>
      <p>The team will now travel to Chennai for the Test series starting next week. Tickets go on sale on the official board website.</p>
      {msg && <div className={'explain ' + (msg.ok ? 'ok' : 'bad')}>{msg.text}</div>}
      {popup === 'prize' && (
        <div className="popup" style={{ top: 70, right: 12 }}>
          <button aria-label={tr('close', lang)} style={{ position: 'absolute', top: 4, right: 8, border: 0, background: 'none', fontSize: 20, cursor: 'pointer' }} onClick={() => { setPopup('download'); log('phishing', true, 'Browser: closed a fake "you won an iPhone" pop-up', tr('browserGoodClose', lang)); }}>×</button>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#e2463c' }}>🎉 CONGRATULATIONS!</div>
          <p style={{ margin: '6px 0' }}>You are the 1,000,000th visitor! Claim your iPhone 16 now. Offer expires in <b>00:59</b>.</p>
          <button className="btn small red block" onClick={() => { setPopup('download'); log('phishing', false, 'Browser: clicked "Claim" on a fake prize pop-up', tr('browserBadClaim', lang)); }}>CLAIM NOW</button>
        </div>
      )}
    </div>
  );
}

function Notebook({ progress, lang }: { progress: ChapterProgress[]; lang: Lang }) {
  const done = CHAPTERS.filter((c) => progress.some((p) => p.chapterId === c.id && p.status === 'completed'));
  if (!done.length) return <p>{tr('notebookEmpty', lang)}</p>;
  return (
    <div>
      {done.map((c) => (
        <div key={c.id} style={{ marginBottom: 14 }}>
          <b>{tr('chapter', lang)} {c.number}: {loc(c.title, lang)}</b>
          <ul style={{ margin: '4px 0' }}>{c.takeaways.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      ))}
    </div>
  );
}

function Helpline({ lang }: { lang: Lang }) {
  return (
    <div style={{ fontSize: 17 }}>
      <h3>{tr('helpTitle', lang)}</h3>
      <ol>
        <li><b>{tr('help1b', lang)}</b>{tr('help1', lang)}</li>
        <li><b>{tr('help2b', lang)}</b>{tr('help2', lang)}</li>
        <li><b>{tr('help3b', lang)}</b>{fmtParts(tr('help3', lang), { n: <b key="n">1930</b> })}</li>
        <li><b>{tr('help4b', lang)}</b>{fmtParts(tr('help4', lang), { site: <a key="s" href="https://cybercrime.gov.in" target="_blank" rel="noreferrer">cybercrime.gov.in</a> })}</li>
        <li><b>{tr('help5b', lang)}</b>{fmtParts(tr('help5', lang), { n: <b key="n">1098</b> })}</li>
      </ol>
    </div>
  );
}
