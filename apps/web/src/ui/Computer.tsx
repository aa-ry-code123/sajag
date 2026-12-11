// SajagOS: the family / lab / cyber-café computer, laid out like a real desktop. Wallpaper with icons, a taskbar
// with a start menu, pinned apps and the clock, and windows with title bars (minimise, maximise, close).
// Apps: Mail (practice inbox), Browser (a news site full of tricky ads, with a clear address bar), Files
// (Downloads with a disguised .exe), the Prahari notebook and the helpline card.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { CHAPTERS, HOME_MISSIONS, fmt, fmtParts, loc, tr, uid, type Lang, type AssessmentEvent, type ChapterProgress, type ClassifyChallenge, type ClassifyItem } from '@sajag/shared';
import { trp, type PhoneStrKey } from '@sajag/shared/src/i18nPhone';
import { sfx } from '../audio/sound';
import { ClassifyEngine } from './engines/Engines';
import type { EngineCtx, Graded } from './engines/common';
import './computer.css';

type App = 'mail' | 'browser' | 'files' | 'notebook' | 'help';
interface Win { app: App; x: number; y: number; w: number; h: number; min: boolean; max: boolean }

const ICON: Record<App, ReactNode> = {
  mail: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="#2d63c8" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinejoin="round" /></svg>,
  browser: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#0f8a8a" /><path d="M2.5 12h19M12 2.5c3 3 3 16 0 19M12 2.5c-3 3-3 16 0 19" stroke="#fff" strokeWidth="1.4" fill="none" /></svg>,
  files: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5A2 2 0 0 1 4.5 4.5h5l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" fill="#f4a62a" /><path d="M2.5 9.5h19" stroke="#c57d10" strokeWidth="1.2" /></svg>,
  notebook: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="2.5" width="15" height="19" rx="2" fill="#0e3b43" /><path d="M8 2.5v19" stroke="#e2463c" strokeWidth="1.5" /><path d="M10.5 8h6M10.5 11h6M10.5 14h4" stroke="#cfe4de" strokeWidth="1.3" /></svg>,
  help: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 5.6v5.8c0 4.7-3.3 8.7-8 10.6-4.7-1.9-8-5.9-8-10.6V5.6z" fill="#c63a31" /><text x="12" y="15.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#fff" fontFamily="system-ui">1930</text></svg>,
};
const APPS: App[] = ['mail', 'browser', 'files', 'notebook', 'help'];

const clock12 = (m: number) => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };

export function Computer({ onClose, onEvents, progress, infected, ctx, playerId, owner, lang, clock }: {
  lang: Lang; onClose: () => void; onEvents: (e: AssessmentEvent[]) => void; progress: ChapterProgress[]; infected: boolean; ctx: EngineCtx; playerId: string; owner: string;
  /** Game clock for the taskbar (falls back to the real time). */
  clock?: { day: number; minutes: number };
}) {
  const p = (k: PhoneStrKey) => trp(k, lang);
  const [wins, setWins] = useState<Win[]>([]);
  const [start, setStart] = useState(false);
  const [narrow, setNarrow] = useState(() => innerWidth < 760);
  const deskRef = useRef<HTMLDivElement>(null);
  const label = (a: App) => (a === 'files' ? p('pcFiles') : tr(a === 'mail' ? 'app_mail' : a === 'browser' ? 'app_browser' : a === 'notebook' ? 'app_notebook' : 'app_help', lang));

  useEffect(() => {
    const r = () => setNarrow(innerWidth < 760);
    addEventListener('resize', r);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setStart(false); } };
    addEventListener('keydown', k, true);
    return () => { removeEventListener('resize', r); removeEventListener('keydown', k, true); };
  }, []);

  const top = wins[wins.length - 1];
  const open = (a: App) => {
    sfx.open(); setStart(false);
    setWins((ws) => {
      const ex = ws.find((w) => w.app === a);
      if (ex) return [...ws.filter((w) => w !== ex), { ...ex, min: false }];
      const d = deskRef.current?.getBoundingClientRect();
      const W = Math.min(820, (d?.width ?? 900) - 140), H = Math.min(560, (d?.height ?? 600) - 40);
      const n = ws.length;
      return [...ws, { app: a, x: 110 + n * 28, y: 16 + n * 24, w: W, h: H, min: false, max: false }];
    });
  };
  const close = (a: App) => setWins((ws) => ws.filter((w) => w.app !== a));
  const patch = (a: App, f: Partial<Win>) => setWins((ws) => ws.map((w) => (w.app === a ? { ...w, ...f } : w)));
  const focus = (a: App) => setWins((ws) => { const w = ws.find((x) => x.app === a); return w && ws[ws.length - 1] !== w ? [...ws.filter((x) => x !== w), w] : ws; });
  const taskClick = (a: App) => {
    const w = wins.find((x) => x.app === a);
    if (!w) open(a);
    else if (w.min) { patch(a, { min: false }); focus(a); }
    else if (top === w) patch(a, { min: true });
    else focus(a);
  };

  // Title-bar drag.
  const drag = useRef<{ app: App; dx: number; dy: number } | null>(null);
  const onDown = (e: RPointerEvent, w: Win) => {
    if (narrow || w.max || (e.target as HTMLElement).closest('button')) return;
    focus(w.app);
    drag.current = { app: w.app, dx: e.clientX - w.x, dy: e.clientY - w.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: RPointerEvent) => {
    const g = drag.current; if (!g) return;
    const d = deskRef.current?.getBoundingClientRect();
    patch(g.app, { x: Math.max(-200, Math.min((d?.width ?? 1000) - 120, e.clientX - g.dx)), y: Math.max(0, Math.min((d?.height ?? 700) - 40, e.clientY - g.dy)) });
  };

  const now = clock ? clock.minutes : new Date().getHours() * 60 + new Date().getMinutes();
  const dateStr = useMemo(() => {
    const d = clock ? new Date(2027, 0, clock.day) : new Date();
    try { return new Intl.DateTimeFormat(`${lang}-IN`, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d); } catch { return d.toLocaleDateString(); }
  }, [clock?.day, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="overlay pc-scrim">
      <div className={'pc' + (infected ? ' infected' : '')} role="dialog" aria-modal="true" aria-label={owner}>
        <div className="pc-desk" ref={deskRef} onPointerDown={(e) => { if (e.target === e.currentTarget) setStart(false); }}>
          <PatolaWall />
          {infected ? (
            <div className="pc-ransom" role="alert">
              <span className="pc-ransom-lock" aria-hidden="true">🔒</span>
              <h2>{tr('filesLocked', lang)}</h2>
              <p>{tr('ransomText', lang)}</p>
              <p className="pc-ransom-tip">{fmt(tr('neverPay', lang), { title: loc(HOME_MISSIONS.find((m) => m.failFlag === 'pc_infected')?.title ?? { en: 'The Free Game' }, lang) })}</p>
            </div>
          ) : (
            <nav className="pc-icons" aria-label={p('pcDesktop')}>
              {APPS.map((a) => (
                <button key={a} type="button" className="pc-icon" data-app={a} onDoubleClick={() => open(a)} onClick={() => (narrow || matchMedia('(pointer: coarse)').matches) && open(a)} onKeyDown={(e) => { if (e.key === 'Enter') open(a); }}>
                  <span className="pc-icon-i">{ICON[a]}</span>{label(a)}
                </button>
              ))}
            </nav>
          )}
          {!infected && wins.map((w, i) => (
            <section key={w.app} className={`pc-win${w.max || narrow ? ' max' : ''}${w.min ? ' min' : ''}${top === w ? ' focus' : ''}`}
              style={w.max || narrow ? { zIndex: 10 + i } : { left: w.x, top: w.y, width: w.w, height: w.h, zIndex: 10 + i }}
              onPointerDown={() => focus(w.app)} aria-label={label(w.app)}>
              <header className="pc-title" onPointerDown={(e) => onDown(e, w)} onPointerMove={onMove} onPointerUp={() => { drag.current = null; }} onDoubleClick={() => patch(w.app, { max: !w.max })}>
                <span className="pc-title-i">{ICON[w.app]}</span>
                <b>{label(w.app)}</b>
                <span className="pc-title-btns">
                  <button type="button" onClick={() => patch(w.app, { min: true })} aria-label={p('pcMin')}><svg viewBox="0 0 12 12"><path d="M2 6.5h8" stroke="currentColor" strokeWidth="1.3" /></svg></button>
                  {!narrow && <button type="button" onClick={() => patch(w.app, { max: !w.max })} aria-label={p('pcMax')}><svg viewBox="0 0 12 12"><rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none" /></svg></button>}
                  <button type="button" className="x" onClick={() => close(w.app)} aria-label={tr('close', lang)}><svg viewBox="0 0 12 12"><path d="m2.5 2.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.3" /></svg></button>
                </span>
              </header>
              <div className="pc-win-body">
                {w.app === 'mail' && <MailApp ctx={ctx} onEvents={onEvents} playerId={playerId} lang={lang} />}
                {w.app === 'browser' && <BrowserApp onEvents={onEvents} playerId={playerId} lang={lang} />}
                {w.app === 'files' && <FilesApp onEvents={onEvents} playerId={playerId} lang={lang} />}
                {w.app === 'notebook' && <div className="pc-pad"><Notebook progress={progress} lang={lang} /></div>}
                {w.app === 'help' && <div className="pc-pad"><Helpline lang={lang} /></div>}
              </div>
            </section>
          ))}
          {start && (
            <div className="pc-start" role="menu">
              <p className="pc-start-user"><span>{owner.slice(0, 1)}</span>{owner}</p>
              <div className="pc-start-grid">
                {!infected && APPS.map((a) => <button key={a} type="button" role="menuitem" onClick={() => open(a)}><span className="pc-icon-i sm">{ICON[a]}</span>{label(a)}</button>)}
              </div>
              <button type="button" className="pc-power" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8M6.3 6.6a8 8 0 1 0 11.4 0" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>{tr('shutDown', lang)}</button>
            </div>
          )}
        </div>
        <footer className="pc-bar">
          <button type="button" className={`pc-startbtn${start ? ' on' : ''}`} onClick={() => setStart((s) => !s)} aria-label={p('pcStart')} aria-expanded={start}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 11 12 22 3 11z" fill="#f4a62a" /><path d="M12 2v20M3 11h18" stroke="#7a3d00" strokeWidth="1.2" /></svg>
          </button>
          <div className="pc-tasks">
            {!infected && APPS.map((a) => {
              const w = wins.find((x) => x.app === a);
              return (
                <button key={a} type="button" data-app={a} className={`pc-task${w ? ' open' : ''}${w && top === w && !w.min ? ' active' : ''}`} onClick={() => taskClick(a)} aria-label={label(a)} title={label(a)}>
                  {ICON[a]}
                </button>
              );
            })}
          </div>
          <span className="pc-owner">{owner}</span>
          <span className="pc-tray" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" /><circle cx="12" cy="19.2" r="1.4" fill="currentColor" /></svg>
          </span>
          <span className="pc-clock"><b>{clock12(now)}</b><small>{dateStr}</small></span>
          <button type="button" className="pc-off" onClick={onClose}>{tr('shutDown', lang)}</button>
        </footer>
      </div>
    </div>
  );
}

/** Wallpaper: a Patan patola (double-ikat) lattice in indigo and madder, blurred edges like a dyed silk. */
function PatolaWall() {
  return (
    <svg className="pc-wall" preserveAspectRatio="xMidYMid slice" viewBox="0 0 400 240" aria-hidden="true">
      <defs>
        <pattern id="patola" width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#24306b" />
          <path d="M20 2 38 20 20 38 2 20z" fill="#a4282f" />
          <path d="M20 9 31 20 20 31 9 20z" fill="#f2b33d" />
          <path d="M20 14 26 20 20 26 14 20z" fill="#24306b" />
          <circle cx="20" cy="20" r="2" fill="#f7efe0" />
          <circle cx="0" cy="0" r="3" fill="#f7efe0" /><circle cx="40" cy="0" r="3" fill="#f7efe0" /><circle cx="0" cy="40" r="3" fill="#f7efe0" /><circle cx="40" cy="40" r="3" fill="#f7efe0" />
        </pattern>
        <radialGradient id="pc-vig" cx="0.5" cy="0.45" r="0.75"><stop offset=".35" stopColor="#141b3f" stopOpacity=".15" /><stop offset="1" stopColor="#0b0f26" stopOpacity=".85" /></radialGradient>
      </defs>
      <rect width="400" height="240" fill="url(#patola)" opacity=".55" />
      <rect width="400" height="240" fill="#1a2350" opacity=".55" />
      <rect width="400" height="240" fill="url(#pc-vig)" />
    </svg>
  );
}

function practiceItems(): ClassifyItem[] {
  const pool: ClassifyItem[] = [];
  for (const c of CHAPTERS) for (const s of c.stages) {
    // Two-verdict stages list the good verdict first (Safe/Real/Normal…) and a scam-ish one second, so answers map onto Safe/Suspicious.
    if (s.engine === 'classify' && s.verdicts.length === 2 && /scam|trick|fake|trap|phishing|suspicious|warning/i.test(s.verdicts[1])) {
      pool.push(...s.items.filter((i) => i.kind === 'email' || i.kind === 'sms' || i.kind === 'chat'));
    }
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
  const p = (k: PhoneStrKey) => trp(k, lang);
  return (
    <div className="pc-mail">
      <aside className="pc-mail-side">
        <button type="button" className="pc-compose" disabled>{p('pcCompose')}</button>
        <ul>
          <li className="on"><span>{p('pcInbox')}</span><b>{done ? 0 : ch.items.length}</b></li>
          <li><span>{p('pcSpam')}</span></li>
          <li><span>{p('pcSent')}</span></li>
        </ul>
      </aside>
      <div className="pc-mail-main">
        {done || !ch.items.length ? <div className="explain ok">{tr('inboxClear', lang)}</div>
          : <ClassifyEngine ch={ch} ctx={ctx} onGraded={graded} onDone={() => { onEvents(evs.current); setDone(true); }} />}
      </div>
    </div>
  );
}

/** Address bar: the scheme and path are quiet, the real domain stands out (that's what to check). */
export function UrlBar({ url, lang }: { url: string; lang: Lang }) {
  const [info, setInfo] = useState(false);
  const m = /^(https?:\/\/)?([^/]+)(.*)$/.exec(url) ?? [url, '', url, ''];
  const host = m[2], sub = host.startsWith('www.') ? 'www.' : '', domain = host.slice(sub.length);
  const secure = (m[1] ?? '').startsWith('https');
  return (
    <div className="pc-url">
      <button type="button" className={`pc-url-lock${secure ? '' : ' bad'}`} onClick={() => setInfo((i) => !i)} aria-label={trp('pcSiteInfo', lang)} aria-expanded={info}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="2.2" fill="none" /></svg>
      </button>
      <span className="pc-url-text"><i>{m[1]}{sub}</i><b>{domain}</b><i>{m[3]}</i></span>
      {info && <p className="pc-url-info" role="note"><b>{domain}</b>{trp('pcLockInfo', lang)}</p>}
    </div>
  );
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
    <div className="pc-browser">
      <div className="pc-tabs">
        <span className="pc-tab on"><i className="pc-fav">TK</i>Taaza Khabar · Sports<span aria-hidden="true">×</span></span>
        <span className="pc-tab-plus" aria-hidden="true">+</span>
      </div>
      <div className="pc-toolbar">
        <span className="pc-nav-btns" aria-hidden="true"><i>←</i><i>→</i><i>↻</i></span>
        <UrlBar url="https://www.taaza-khabar.test/sports/cricket" lang={lang} />
      </div>
      <div className="pc-page">
        <header className="pc-site-head"><b>TAAZA KHABAR</b><nav><span>India</span><span>Gujarat</span><span className="on">Sports</span><span>Tech</span></nav></header>
        <article className="pc-article">
          <h2>India clinch the series in a last-over thriller</h2>
          <p className="pc-byline">Sports desk · Palanpur edition</p>
          <p>Chasing 287, India needed 9 runs off the final over. A calm boundary off the fourth ball sealed a famous win and the series 3–1…</p>
          <div className="pc-ad">
            <small>{tr('sponsored', lang)}</small>
            <b>CricketLegends 2026 FULL VERSION FREE!</b>
            <button type="button" className="btn small red" onClick={() => log('malware', false, 'Browser: clicked a "free full version" game download ad', tr('browserBadDl', lang))}>Download .exe</button>
          </div>
          <p>The team will now travel to Chennai for the Test series starting next week. Tickets go on sale on the official board website.</p>
          {msg && <div className={'explain ' + (msg.ok ? 'ok' : 'bad')}>{msg.text}</div>}
        </article>
        {popup === 'prize' && (
          <div className="popup pc-popup">
            <button aria-label={tr('close', lang)} className="pc-popup-x" onClick={() => { setPopup('download'); log('phishing', true, 'Browser: closed a fake "you won an iPhone" pop-up', tr('browserGoodClose', lang)); }}>×</button>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#e2463c' }}>🎉 CONGRATULATIONS!</div>
            <p style={{ margin: '6px 0' }}>You are the 1,000,000th visitor! Claim your iPhone 16 now. Offer expires in <b>00:59</b>.</p>
            <button className="btn small red block" onClick={() => { setPopup('download'); log('phishing', false, 'Browser: clicked "Claim" on a fake prize pop-up', tr('browserBadClaim', lang)); }}>CLAIM NOW</button>
          </div>
        )}
      </div>
    </div>
  );
}

type FileRow = { name: string; kind: 'pdf' | 'jpg' | 'exe' | 'docx' | 'folder'; size: string; risky?: boolean };
const FILES: Record<'docs' | 'downloads' | 'pictures', FileRow[]> = {
  docs: [
    { name: 'Holiday homework - Class 7.docx', kind: 'docx', size: '48 KB' },
    { name: 'Science project - circuits.pdf', kind: 'pdf', size: '1.2 MB' },
  ],
  downloads: [
    { name: 'Uttarayan_kites_2026.jpg', kind: 'jpg', size: '2.4 MB' },
    { name: 'Report_card_7B.pdf', kind: 'pdf', size: '210 KB' },
    { name: 'Kite_festival_photo.jpg.exe', kind: 'exe', size: '3.1 MB', risky: true },
  ],
  pictures: [
    { name: 'Birthday_cake.jpg', kind: 'jpg', size: '1.8 MB' },
    { name: 'Stepwell_sunrise.jpg', kind: 'jpg', size: '3.0 MB' },
  ],
};

function FilesApp({ onEvents, playerId, lang }: { onEvents: (e: AssessmentEvent[]) => void; playerId: string; lang: Lang }) {
  const p = (k: PhoneStrKey) => trp(k, lang);
  const [dir, setDir] = useState<keyof typeof FILES>('downloads');
  const [warn, setWarn] = useState<FileRow | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const decide = (ok: boolean) => {
    onEvents([{ id: uid(), playerId, ts: Date.now(), source: 'game', scenarioId: 'files:double-extension', skill: 'malware', outcome: ok ? 'correct' : 'incorrect', quality: ok ? 1 : 0, difficulty: 1, detail: ok ? 'Files: refused to run a ".jpg.exe" file' : 'Files: ran a ".jpg.exe" file from Downloads' }]);
    ok ? sfx.good() : sfx.bad();
    setWarn(null);
    setMsg({ ok, text: p(ok ? 'pcExeGood' : 'pcExeBad') });
  };
  const DIRS: [keyof typeof FILES, PhoneStrKey][] = [['docs', 'pcDocs'], ['downloads', 'pcDownloads'], ['pictures', 'pcPictures']];
  return (
    <div className="pc-files">
      <aside className="pc-files-side">
        {DIRS.map(([d, k]) => <button key={d} type="button" className={dir === d ? 'on' : ''} onClick={() => { setDir(d); setMsg(null); setOpened(null); }}>{ICON.files}{p(k)}</button>)}
      </aside>
      <div className="pc-files-main">
        <div className="pc-crumbs">{p('pcThisPc')} › {p(DIRS.find(([d]) => d === dir)![1])}</div>
        <table className="pc-table">
          <thead><tr><th>{p('pcName')}</th><th>{p('pcType')}</th><th>{p('pcSize')}</th></tr></thead>
          <tbody>
            {FILES[dir].map((f) => (
              <tr key={f.name} onDoubleClick={() => (f.kind === 'exe' ? setWarn(f) : setOpened(f.name))}>
                <td><button type="button" onClick={() => (f.kind === 'exe' ? setWarn(f) : setOpened(f.name))}><span className={`pc-ft ${f.kind}`}>{f.kind}</span>{f.name}</button></td>
                <td>{f.kind === 'exe' ? p('pcApp') : f.kind.toUpperCase()}</td>
                <td>{f.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {opened && <p className="pc-opened">{fmt(p('pcOpened'), { name: opened })}</p>}
        {msg && <div className={'explain ' + (msg.ok ? 'ok' : 'bad')}>{msg.text}</div>}
        <p className="pc-hint">{p('pcExtHint')}</p>
      </div>
      {warn && (
        <div className="pc-dialog" role="alertdialog" aria-label={p('pcExeTitle')}>
          <div>
            <h3>{p('pcExeTitle')}</h3>
            <p><b>{warn.name}</b></p>
            <p>{p('pcExeBody')}</p>
            <div className="pc-dialog-acts">
              <button type="button" className="btn small teal" autoFocus onClick={() => decide(true)}>{p('pcDontRun')}</button>
              <button type="button" className="btn small ghost" onClick={() => decide(false)}>{p('pcRunAnyway')}</button>
            </div>
          </div>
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
          <b>{loc(c.title, lang)}</b>
          <ul style={{ margin: '4px 0' }}>{c.takeaways.filter((t) => t?.trim()).map((t) => <li key={t}>{t}</li>)}</ul>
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
