import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import { trp } from '@sajag/shared/src/i18nPhone';
import './phone.css';

// ---------- Contract (wired by GamePage) ----------
export interface PhoneAction { id: string; label: string; kind?: 'safe' | 'danger' | 'neutral' }
export interface PhoneMessage {
  id: string; text: string; at: { day: number; minutes: number }; // game clock: day number, minutes since midnight
  mine?: boolean;            // sent by the player
  actions?: PhoneAction[];   // buttons shown under an unresolved message (e.g. Block & report / Reply / Ask Maa)
  resolved?: string;         // id of the action the player picked; then show it as chosen + feedback
  feedback?: string;         // explanation shown after resolving (good or bad)
  good?: boolean;            // whether the chosen action was the safe one (colour the feedback)
}
export interface PhoneThread { id: string; name: string; subtitle?: string; color?: string; unknown?: boolean; /* unknown number styling + warning chip */ messages: PhoneMessage[]; unread: number }
export interface PhonePlace { id: string; name: string; area: 'Home' | 'School' | 'Town'; unlocked: boolean; here?: boolean }
export interface PhoneContact { id: string; name: string; role: string; color?: string; tip: string /* what they say when you "call" */ }
export type PhoneApp = 'home' | 'messages' | 'map' | 'case' | 'calls' | 'help';
export interface PhoneProps {
  lang: Lang; playerName: string;
  clock: { day: number; minutes: number };
  threads: PhoneThread[];
  places: PhonePlace[];
  contacts: PhoneContact[];
  caseBoard: React.ReactNode;            // rendered inside the Case Board app
  startApp?: PhoneApp;
  startThread?: string;
  onOpenThread: (threadId: string) => void;            // mark read
  onAct: (threadId: string, messageId: string, actionId: string) => void;
  onTravel: (placeId: string) => void;                 // map fast travel
  onClose: () => void;
}

// ---------- helpers ----------
const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

function clockParts(minutes: number, lang: Lang) {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hm: `${h}:${String(m % 60).padStart(2, '0')}`, ap: trp(h24 < 12 ? 'am' : 'pm', lang) };
}
const timeText = (minutes: number, lang: Lang) => { const c = clockParts(minutes, lang); return `${c.hm} ${c.ap}`; };
const stampText = (at: { day: number; minutes: number }, lang: Lang) => `${fill(trp('day', lang), { n: at.day })} · ${timeText(at.minutes, lang)}`;
const atValue = (at: { day: number; minutes: number }) => at.day * 1440 + at.minutes;
const initials = (name: string) => {
  const w = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] ?? '?') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};

// Make web addresses in SMS text look like links (they are never clickable: that is the lesson).
const LINK_RE = /((?:https?:\/\/)?(?:[\w-]+\.)+(?:com|in|net|org|xyz|ly|co|link|top|info|online|site|app|me)(?:\/[^\s]*)?)/gi;
function SmsText({ text }: { text: string }) {
  const parts = text.split(LINK_RE);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <span key={i} className="ph-link">{p}</span> : p))}</>;
}

// ---------- icons ----------
type IconProps = { className?: string };
const Svg = ({ children, className, vb = '0 0 24 24' }: { children: ReactNode; className?: string; vb?: string }) => (
  <svg className={className} viewBox={vb} aria-hidden="true" focusable="false">{children}</svg>
);
const IconMessages = (p: IconProps) => (
  <Svg {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.6 3.8a.6.6 0 0 1-1-.46V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor" /><circle cx="8.5" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /><circle cx="12" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /><circle cx="15.5" cy="9.6" r="1.25" fill="var(--ph-icon-ink)" /></Svg>
);
const IconMap = (p: IconProps) => (
  <Svg {...p}><path d="M3 6.2 8.5 4l7 2.4L21 4.3v13.5L15.5 20l-7-2.4L3 19.7z" fill="currentColor" opacity=".45" /><path d="M8.5 4v13.6M15.5 6.4V20" stroke="currentColor" strokeWidth="1.4" fill="none" /><path d="M12 6.2a3.6 3.6 0 0 0-3.6 3.6c0 2.7 3.6 6.4 3.6 6.4s3.6-3.7 3.6-6.4A3.6 3.6 0 0 0 12 6.2z" fill="currentColor" /><circle cx="12" cy="9.8" r="1.4" fill="var(--ph-icon-ink)" /></Svg>
);
const IconCase = (p: IconProps) => (
  <Svg {...p}><rect x="3" y="4" width="18" height="16" rx="2.2" fill="currentColor" opacity=".45" /><rect x="5.6" y="6.6" width="5.4" height="4.6" rx=".6" fill="currentColor" /><rect x="13" y="12.4" width="5.4" height="4.8" rx=".6" fill="currentColor" /><path d="M8.3 9 15.7 14.8" stroke="var(--ph-icon-ink)" strokeWidth="1.3" strokeDasharray="1.6 1.4" /><circle cx="8.3" cy="6.6" r="1.3" fill="var(--ph-icon-ink)" /><circle cx="15.7" cy="12.4" r="1.3" fill="var(--ph-icon-ink)" /></Svg>
);
const IconCall = (p: IconProps) => (
  <Svg {...p}><path d="M6.6 3.3 9 3a1 1 0 0 1 1 .66l1.1 3.3a1 1 0 0 1-.3 1.07L9.3 9.4a12 12 0 0 0 5.3 5.3l1.37-1.5a1 1 0 0 1 1.07-.3l3.3 1.1a1 1 0 0 1 .66 1l-.3 2.4A2.6 2.6 0 0 1 18.1 20 14.6 14.6 0 0 1 4 5.9a2.6 2.6 0 0 1 2.6-2.6z" fill="currentColor" /></Svg>
);
const IconHelp = (p: IconProps) => (
  <Svg {...p}><path d="M12 2.6 19.6 5.6v5.6c0 4.6-3.2 8.4-7.6 10.2-4.4-1.8-7.6-5.6-7.6-10.2V5.6z" fill="currentColor" /><path d="M12 16.4s-4-2.5-4-5.3A2.2 2.2 0 0 1 12 9.8a2.2 2.2 0 0 1 4 1.3c0 2.8-4 5.3-4 5.3z" fill="var(--ph-icon-ink)" /></Svg>
);
const IconBack = (p: IconProps) => <Svg {...p}><path d="M15.5 4.5 7.5 12l8 7.5" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const IconNavBack = (p: IconProps) => <Svg {...p}><path d="M16.5 5.5v13L6.5 12z" stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round" /></Svg>;
const IconNavHome = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="6.5" stroke="currentColor" strokeWidth="2" fill="none" /></Svg>;
const IconNavDown = (p: IconProps) => <Svg {...p}><path d="M6 9.5 12 15.5l6-6" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const IconLock = (p: IconProps) => <Svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="currentColor" strokeWidth="2.2" fill="none" /></Svg>;
const IconPin = (p: IconProps) => <Svg {...p}><path d="M12 2.5a6.5 6.5 0 0 0-6.5 6.5c0 4.9 6.5 12.5 6.5 12.5s6.5-7.6 6.5-12.5A6.5 6.5 0 0 0 12 2.5z" fill="currentColor" /><circle cx="12" cy="9" r="2.4" fill="#fff" /></Svg>;
const IconWarn = (p: IconProps) => <Svg {...p}><path d="M12 3 22 20.5H2z" fill="currentColor" /><path d="M12 9.5v5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /><circle cx="12" cy="17.4" r="1.3" fill="#fff" /></Svg>;
const IconCheck = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="m7.2 12.4 3.2 3.2 6.4-6.8" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>;
const IconCross = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="10" fill="currentColor" /><path d="m8.5 8.5 7 7m0-7-7 7" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></Svg>;
const IconQuestion = (p: IconProps) => <Svg {...p}><path d="M9.3 9.2a2.8 2.8 0 1 1 3.9 2.6c-.8.35-1.2.9-1.2 1.8v.6" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" /><circle cx="12" cy="17.6" r="1.35" fill="currentColor" /></Svg>;
const IconAdult = (p: IconProps) => <Svg {...p}><circle cx="9" cy="7" r="3.2" fill="currentColor" /><path d="M3.5 20c0-3.6 2.5-6.3 5.5-6.3s5.5 2.7 5.5 6.3z" fill="currentColor" /><circle cx="17" cy="10" r="2.3" fill="currentColor" opacity=".7" /><path d="M13.6 20c.2-2.8 1.6-4.7 3.4-4.7s3.4 1.9 3.5 4.7z" fill="currentColor" opacity=".7" /></Svg>;
const IconGlobe = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" fill="none" /><path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" stroke="currentColor" strokeWidth="1.6" fill="none" /></Svg>;
const AREA_ICON: Record<PhonePlace['area'], (p: IconProps) => JSX.Element> = {
  Home: (p) => <Svg {...p}><path d="M3 11 12 3.5 21 11v9.5h-6.5v-6h-5v6H3z" fill="currentColor" /></Svg>,
  School: (p) => <Svg {...p}><path d="M12 2.5v5" stroke="currentColor" strokeWidth="1.6" /><path d="M12 2.5h5l-1.4 1.6L17 5.7h-5z" fill="currentColor" /><path d="M2.5 12.5 12 7.5l9.5 5v8h-7v-4.5h-5v4.5h-7z" fill="currentColor" /></Svg>,
  Town: (p) => <Svg {...p}><path d="M2.5 20.5V10l5-3.5 5 3.5v10.5zM13.5 20.5V5.5l4-2.5 4 2.5v15z" fill="currentColor" /></Svg>,
};

// A rangoli drawn in SVG for the home-screen wallpaper.
function Rangoli({ className }: IconProps) {
  const petals = (n: number, rx: number, ry: number, cy: number) =>
    Array.from({ length: n }, (_, i) => <ellipse key={i} cx="0" cy={cy} rx={rx} ry={ry} transform={`rotate(${(360 / n) * i})`} />);
  const dots = (n: number, r: number, size: number) =>
    Array.from({ length: n }, (_, i) => { const a = (Math.PI * 2 * i) / n; return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={size} />; });
  return (
    <svg className={className} viewBox="-100 -100 200 200" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle r="96" strokeDasharray="2 5" />
        <circle r="84" />
        <g>{petals(16, 9, 22, -62)}</g>
        <circle r="44" />
        <g>{petals(8, 11, 24, -26)}</g>
        <circle r="10" />
      </g>
      <g fill="currentColor">{dots(32, 90, 2)}{dots(8, 52, 3.2)}<circle r="4" /></g>
    </svg>
  );
}

// ---------- the component ----------
type AppId = Exclude<PhoneApp, 'home'>;
const APPS: { id: AppId; label: 'appMessages' | 'appCalls' | 'appMap' | 'appCase' | 'appHelp'; Icon: (p: IconProps) => JSX.Element }[] = [
  { id: 'messages', label: 'appMessages', Icon: IconMessages },
  { id: 'calls', label: 'appCalls', Icon: IconCall },
  { id: 'map', label: 'appMap', Icon: IconMap },
  { id: 'case', label: 'appCase', Icon: IconCase },
  { id: 'help', label: 'appHelp', Icon: IconHelp },
];
const AREAS: PhonePlace['area'][] = ['Home', 'School', 'Town'];
const AREA_KEY = { Home: 'areaHome', School: 'areaSchool', Town: 'areaTown' } as const;

export function Phone(props: PhoneProps) {
  const { lang, playerName, clock, threads, places, contacts, caseBoard, onOpenThread, onAct, onTravel, onClose } = props;
  const t = (k: Parameters<typeof trp>[0], vars?: Record<string, string | number>) => (vars ? fill(trp(k, lang), vars) : trp(k, lang));

  const [app, setApp] = useState<PhoneApp>(props.startThread ? 'messages' : props.startApp ?? 'home');
  const [threadId, setThreadId] = useState<string | null>(props.startThread ?? null);
  const [calleeId, setCalleeId] = useState<string | null>(null);
  const [callSecs, setCallSecs] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const convoRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Follow the caller if it asks for a different start app / thread while the phone is open.
  useEffect(() => {
    if (props.startThread) { setApp('messages'); setThreadId(props.startThread); setCalleeId(null); }
    else if (props.startApp) { setApp(props.startApp); setThreadId(null); setCalleeId(null); }
  }, [props.startApp, props.startThread]);

  const thread = threadId ? threads.find((x) => x.id === threadId) ?? null : null;
  const callee = calleeId ? contacts.find((c) => c.id === calleeId) ?? null : null;

  // Mark the open thread read (also when new messages arrive while it is open).
  useEffect(() => {
    if (app === 'messages' && thread && thread.unread > 0) onOpenThread(thread.id);
  }, [app, thread?.id, thread?.unread]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes the phone. Capture phase on window + stopPropagation so the game's pause menu stays shut.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); closeRef.current(); return; }
      if (e.key === 'Tab' && rootRef.current) {
        const f = [...rootRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1], a = document.activeElement;
        if (!rootRef.current.contains(a)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);

  // Move focus into the new screen whenever the view changes (the button that was pressed may be gone).
  const viewKey = `${app}|${threadId ?? ''}|${calleeId ?? ''}`;
  useEffect(() => { viewRef.current?.focus({ preventScroll: true }); }, [viewKey]);

  // Keep the conversation scrolled to the newest message.
  const convoSig = thread ? thread.messages.map((m) => `${m.id}:${m.resolved ?? ''}`).join() : '';
  useEffect(() => {
    const el = convoRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [threadId, convoSig]);

  // Call timer.
  useEffect(() => {
    if (!calleeId) return;
    setCallSecs(0);
    const id = window.setInterval(() => setCallSecs((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [calleeId]);

  const totalUnread = threads.reduce((n, x) => n + Math.max(0, x.unread), 0);
  const sortedThreads = useMemo(() => {
    const last = (x: PhoneThread) => (x.messages.length ? atValue(x.messages[x.messages.length - 1].at) : -1);
    return [...threads].sort((a, b) => last(b) - last(a));
  }, [threads]);

  const openApp = (a: PhoneApp) => { setApp(a); setThreadId(null); setCalleeId(null); };
  const openThread = (id: string) => { setApp('messages'); setThreadId(id); onOpenThread(id); };
  const goBack = () => {
    if (app === 'messages' && threadId) setThreadId(null);
    else if (app === 'calls' && calleeId) setCalleeId(null);
    else if (app !== 'home') openApp('home');
    else onClose();
  };

  const clk = clockParts(clock.minutes, lang);
  const dayLabel = t('day', { n: clock.day });

  // ---------- screens ----------
  const header = (title: string, opts?: { back?: boolean; sub?: ReactNode; lead?: ReactNode }) => (
    <header className="ph-head">
      <button type="button" className="ph-head-back" onClick={goBack} aria-label={t('back')}><IconBack /></button>
      {opts?.lead}
      <div className="ph-head-text">
        <h2>{title}</h2>
        {opts?.sub && <p>{opts.sub}</p>}
      </div>
    </header>
  );

  const avatar = (name: string, color: string | undefined, unknown?: boolean, big?: boolean) => (
    <span className={`ph-avatar${unknown ? ' unknown' : ''}${big ? ' big' : ''}`} style={!unknown && color ? { background: color } : undefined} aria-hidden="true">
      {unknown ? <IconQuestion /> : initials(name)}
    </span>
  );

  function HomeScreen() {
    const latest = sortedThreads.find((x) => x.unread > 0);
    const lastMsg = latest?.messages[latest.messages.length - 1];
    return (
      <div className="ph-home">
        <Rangoli className="ph-rangoli" />
        <div className="ph-widget">
          <p className="ph-widget-time"><span>{clk.hm}</span> <small>{clk.ap}</small></p>
          <p className="ph-widget-day">{dayLabel}</p>
          <p className="ph-widget-hi">{t('greeting', { name: playerName })}</p>
        </div>
        {latest && lastMsg && (
          <button type="button" className={`ph-notif${latest.unknown ? ' unknown' : ''}`} onClick={() => openThread(latest.id)}>
            <span className="ph-notif-icon"><IconMessages /></span>
            <span className="ph-notif-body">
              <span className="ph-notif-top">
                <b>{totalUnread === 1 ? t('newOne') : t('newMany', { n: totalUnread })}</b>
                <time>{timeText(lastMsg.at.minutes, lang)}</time>
              </span>
              <span className="ph-notif-from">{latest.name}</span>
              <span className="ph-notif-text">{lastMsg.text}</span>
            </span>
          </button>
        )}
        <nav className="ph-apps" aria-label={t('phoneLabel')}>
          {APPS.map(({ id, label, Icon }) => (
            <button key={id} type="button" className={`ph-app ph-app-${id}`} onClick={() => openApp(id)}>
              <span className="ph-app-icon"><Icon />
                {id === 'messages' && totalUnread > 0 && <span className="ph-badge" aria-label={t('unreadCount', { n: totalUnread })}>{totalUnread}</span>}
              </span>
              <span className="ph-app-label">{t(label)}</span>
            </button>
          ))}
        </nav>
      </div>
    );
  }

  function ThreadList() {
    return (
      <>
        {header(t('appMessages'))}
        <div className="ph-body ph-threads">
          {sortedThreads.length === 0 && <p className="ph-empty">{t('noMessages')}</p>}
          <ul>
            {sortedThreads.map((x) => {
              const last = x.messages[x.messages.length - 1];
              return (
                <li key={x.id}>
                  <button type="button" className={`ph-thread${x.unread > 0 ? ' unread' : ''}${x.unknown ? ' unknown' : ''}`} onClick={() => openThread(x.id)}>
                    {avatar(x.name, x.color, x.unknown)}
                    <span className="ph-thread-main">
                      <span className="ph-thread-top">
                        <span className="ph-thread-name">{x.name}</span>
                        {last && <time>{last.at.day === clock.day ? timeText(last.at.minutes, lang) : t('day', { n: last.at.day })}</time>}
                      </span>
                      <span className="ph-thread-bottom">
                        {x.unknown && <span className="ph-chip-warn"><IconWarn />{t('unknownNumber')}</span>}
                        <span className="ph-thread-preview">{last ? (last.mine ? `${t('sent')}: ` : '') + last.text : x.subtitle ?? ''}</span>
                        {x.unread > 0 && <span className="ph-badge inline" aria-label={t('unreadCount', { n: x.unread })}>{x.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </>
    );
  }

  function Conversation({ th }: { th: PhoneThread }) {
    return (
      <>
        {header(th.name, { sub: th.unknown ? t('unknownNumber') : th.subtitle, lead: avatar(th.name, th.color, th.unknown) })}
        <div className={`ph-body ph-convo${th.unknown ? ' unknown' : ''}`} ref={convoRef}>
          {th.unknown && (
            <p className="ph-warnbar" role="note"><IconWarn />{t('unknownWarn')}</p>
          )}
          {th.messages.map((m) => {
            const chosen = m.resolved ? m.actions?.find((a) => a.id === m.resolved) : undefined;
            const pending = !m.resolved && !!m.actions?.length;
            return (
              <div key={m.id} className="ph-msg-group">
                <div className={`ph-bubble ${m.mine ? 'mine' : 'theirs'}`}>
                  <p><SmsText text={m.text} /></p>
                  <time>{stampText(m.at, lang)}</time>
                </div>
                {pending && (
                  <div className="ph-actions" role="group" aria-label={t('whatDo')}>
                    <p className="ph-actions-q">{t('whatDo')}</p>
                    {m.actions!.map((a) => (
                      <button key={a.id} type="button" className="ph-action" data-kind={a.kind ?? 'neutral'} onClick={() => onAct(th.id, m.id, a.id)}>
                        {a.label}
                      </button>
                    ))}
                  </div>
                )}
                {m.resolved && (
                  <>
                    {chosen && (
                      <div className="ph-bubble mine chosen">
                        <span className="ph-chosen-label">{t('youChose')}</span>
                        <p>{chosen.label}</p>
                      </div>
                    )}
                    {(m.feedback || m.good !== undefined) && (
                      <div className={`ph-feedback ${m.good === true ? 'good' : m.good === false ? 'bad' : 'neutral'}`} role="status">
                        {m.good === false ? <IconCross /> : <IconCheck />}
                        <div>
                          {m.good !== undefined && <b>{m.good ? t('goodChoice') : t('badChoice')}</b>}
                          {m.feedback && <p>{m.feedback}</p>}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </>
    );
  }

  function MapScreen() {
    return (
      <>
        {header(t('appMap'), { sub: t('mapHint') })}
        <div className="ph-body ph-map">
          {AREAS.filter((a) => places.some((p) => p.area === a)).map((area) => {
            const AreaIcon = AREA_ICON[area];
            return (
              <section key={area} className={`ph-area ph-area-${area.toLowerCase()}`}>
                <h3><AreaIcon />{t(AREA_KEY[area])}</h3>
                <ul>
                  {places.filter((p) => p.area === area).map((p) => (
                    <li key={p.id}>
                      <button type="button" className={`ph-place${p.here ? ' here' : ''}${p.unlocked ? '' : ' locked'}`} disabled={!p.unlocked || p.here}
                        onClick={() => onTravel(p.id)}>
                        <span className="ph-place-pin">{p.unlocked ? <IconPin /> : <IconLock />}</span>
                        <span className="ph-place-name">{p.name}</span>
                        <span className="ph-place-tag">{p.here ? t('youAreHere') : p.unlocked ? t('go') : t('locked')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </>
    );
  }

  function CallsScreen() {
    return (
      <>
        {header(t('appCalls'), { sub: t('callsHint') })}
        <div className="ph-body ph-calls">
          {contacts.length === 0 && <p className="ph-empty">{t('noContacts')}</p>}
          <ul>
            {contacts.map((c) => (
              <li key={c.id}>
                <button type="button" className="ph-contact" onClick={() => setCalleeId(c.id)} aria-label={`${t('call')}: ${c.name}, ${c.role}`}>
                  {avatar(c.name, c.color)}
                  <span className="ph-contact-main"><b>{c.name}</b><span>{c.role}</span></span>
                  <span className="ph-contact-dial"><IconCall /></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </>
    );
  }

  function CallScreen({ c }: { c: PhoneContact }) {
    const mm = Math.floor(callSecs / 60), ss = String(callSecs % 60).padStart(2, '0');
    return (
      <div className="ph-callscreen">
        <div className="ph-call-who">
          <span className="ph-call-ring">{avatar(c.name, c.color, false, true)}</span>
          <h2>{c.name}</h2>
          <p>{c.role}</p>
          <p className="ph-call-timer">{t('onCall')} <span>{mm}:{ss}</span></p>
        </div>
        <blockquote className="ph-call-tip"><p>{c.tip}</p></blockquote>
        <div className="ph-call-end">
          <button type="button" className="ph-hangup" onClick={() => setCalleeId(null)} aria-label={t('hangUp')}>
            <IconCall />
          </button>
          <span aria-hidden="true">{t('hangUp')}</span>
        </div>
      </div>
    );
  }

  function CaseScreen() {
    return (
      <>
        {header(t('appCase'))}
        <div className="ph-body ph-case">{caseBoard}</div>
      </>
    );
  }

  function HelpScreen() {
    return (
      <>
        {header(t('appHelp'))}
        <div className="ph-body ph-help">
          <p className="ph-help-intro">{t('helpIntro')}</p>
          <section className="ph-help-card adult">
            <span className="ph-help-icon"><IconAdult /></span>
            <div><h3>{t('trustedAdult')}</h3><p>{t('trustedAdultBody')}</p></div>
          </section>
          <section className="ph-help-card">
            <span className="ph-help-num">1930</span>
            <div><h3>{t('cyberHelpline')}</h3><p>{t('cyberHelplineBody')}</p></div>
          </section>
          <section className="ph-help-card">
            <span className="ph-help-icon"><IconGlobe /></span>
            <div><h3>{t('reportOnline')}</h3><p className="ph-help-site">cybercrime.gov.in</p><p>{t('reportOnlineBody')}</p></div>
          </section>
          <section className="ph-help-card">
            <span className="ph-help-num">1098</span>
            <div><h3>{t('childline')}</h3><p>{t('childlineBody')}</p></div>
          </section>
          <p className="ph-help-note">{t('helpNote')}</p>
        </div>
      </>
    );
  }

  let screen: ReactNode;
  if (app === 'home') screen = HomeScreen();
  else if (app === 'messages') screen = thread ? Conversation({ th: thread }) : ThreadList();
  else if (app === 'map') screen = MapScreen();
  else if (app === 'case') screen = CaseScreen();
  else if (app === 'calls') screen = callee ? CallScreen({ c: callee }) : CallsScreen();
  else screen = HelpScreen();

  const tone = app === 'calls' && callee ? 'call' : app;

  return (
    <div className="ph-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ph" ref={rootRef} role="dialog" aria-modal="true" aria-label={t('phoneLabel')} lang={lang}>
        <span className="ph-key ph-key-power" aria-hidden="true" />
        <span className="ph-key ph-key-vol" aria-hidden="true" />
        <div className={`ph-screen tone-${tone}`}>
          <div className="ph-status">
            <span className="ph-status-time">{clk.hm}<small> {clk.ap}</small></span>
            <span className="ph-camera" aria-hidden="true" />
            <span className="ph-status-right">
              <span className="ph-status-day">{dayLabel}</span>
              <svg className="ph-signal" viewBox="0 0 18 12" role="img" aria-label={t('signal')}>
                <rect x="0" y="8" width="3" height="4" rx=".6" /><rect x="5" y="5.5" width="3" height="6.5" rx=".6" /><rect x="10" y="3" width="3" height="9" rx=".6" /><rect x="15" y="0" width="3" height="12" rx=".6" opacity=".4" />
              </svg>
              <svg className="ph-battery" viewBox="0 0 26 12" role="img" aria-label={`${t('battery')} 78%`}>
                <rect x=".75" y=".75" width="22" height="10.5" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <rect x="24" y="4" width="1.8" height="4" rx=".8" />
                <rect x="2.6" y="2.6" width="14" height="6.8" rx="1.3" />
              </svg>
            </span>
          </div>
          <div className="ph-view" ref={viewRef} tabIndex={-1} key={viewKey}>
            {screen}
          </div>
          <nav className="ph-nav" aria-label={t('phoneLabel')}>
            <button type="button" onClick={goBack} aria-label={t('back')}><IconNavBack /></button>
            <button type="button" onClick={() => openApp('home')} aria-label={t('home')}><IconNavHome /></button>
            <button type="button" onClick={onClose} aria-label={t('close')}><IconNavDown /></button>
          </nav>
        </div>
      </div>
    </div>
  );
}

export default Phone;
