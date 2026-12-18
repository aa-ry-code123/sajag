import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import { trp, type PhoneStrKey } from '@sajag/shared/src/i18nPhone';
import './phone.css';
import './phone/phone.css';
import { REELS, type Reel } from './reelzFeed';
import {
  IconAdult, IconBack, IconBag, IconBox, IconCall, IconCase, IconChannel, IconCheck, IconCross, IconGlobe, IconHeart, IconHelp, IconLock, IconMap, IconMessages,
  IconNavBack, IconNavDown, IconNavHome, IconPin, IconQuestion, IconReelz, IconRide, IconWalk, IconWallet, IconWarn, IconWellbeing,
  Wallpaper, clockParts, dateText, fill, initials, makeT, rupees, timeText, type IconProps,
} from './phone/kit';
import { RideApp, type PhoneRide, type RideQuoteView, type RideReceipt, type RideDest } from './phone/RideApp';
import { WalletApp, type PhoneWallet } from './phone/WalletApp';
import { TownLive, type PhoneTown } from './phone/TownLive';
import { Bazaar, type PhoneBazaar } from './phone/Bazaar';
import { Gigs, type PhoneGigs } from './phone/Gigs';
import { FeelingsCheckIn, SaathiCheck, SaathiComposer, SaathiTask, StoryStudio, type PhoneSaathi, type PhoneStudio } from './phone/Saathi';
import type { RideKind } from './phone/kit';

export type { PhoneRide, RideQuoteView, RideReceipt, PhoneWallet, RideKind, PhoneSaathi, PhoneStudio };

// ---------- Contract (wired by GamePage) ----------
export interface PhoneAction { id: string; label: string; kind?: 'safe' | 'danger' | 'neutral' }
export interface PhoneMessage {
  id: string; text: string; at: { day: number; minutes: number }; // game clock: day number, minutes since midnight
  mine?: boolean;            // sent by the player
  actions?: PhoneAction[];   // buttons shown under an unresolved message (e.g. Block & report / Reply / Ask Maa)
  resolved?: string;         // id of the action the player picked; then show it as chosen + feedback
  feedback?: string;         // explanation shown after resolving (good or bad)
  good?: boolean;            // whether the chosen action was the safe one (colour the feedback)
  compose?: { goal: string; prompt: string };  // a "write a reply" task
  composed?: { ok: boolean; f: string };       // how the reply task went
}
export interface PhoneThread { id: string; name: string; subtitle?: string; color?: string; unknown?: boolean; /* unknown number styling + warning chip */ messages: PhoneMessage[]; unread: number }
export interface PhonePlace { id: string; name: string; area: 'Home' | 'School' | 'Town'; unlocked: boolean; here?: boolean; target?: boolean;
  /** Set when a ride can take you there (one gate per building, every town place): the name shown in the ride app. */
  ride?: { name: string; here: boolean };
  /** The map offers a ride to this place (false inside the building you are already in). */
  auto?: boolean }
export interface PhoneContact { id: string; name: string; role: string; color?: string; tip: string /* what they say when you "call" */ }
export type PhoneApp = 'home' | 'messages' | 'map' | 'case' | 'calls' | 'help' | 'reelz' | 'wellbeing' | 'ride' | 'channel' | 'wallet' | 'live' | 'bazaar' | 'gigs';
export interface PhoneWellbeing { screenMin: number; reelzMin: number; focus: boolean; bedtime: boolean; summary: boolean; timer: number; held: number }
export interface PhoneChannel { subs: number; stage: number; postcards: { id: string; name: string; filmed: boolean }[] }
/** Everything the ride app needs besides the live `ride`. */
export interface PhoneRideApp {
  night: boolean;
  quote: (placeId: string) => RideQuoteView | null;
  recent: string[];
  receipt: RideReceipt | null;
  onBook: (placeId: string, kind: RideKind, share: boolean) => boolean;
  onShare: (on: boolean) => void;
  onPlate: (ok: boolean) => void;
  onRate: (stars: number) => void;
  onReceiptDone: () => void;
}
export interface PhoneProps {
  lang: Lang; playerName: string;
  clock: { day: number; minutes: number };
  threads: PhoneThread[];
  places: PhonePlace[];
  contacts: PhoneContact[];
  /** Rendered inside the Case Board app when `onOpenCaseBoard` is not given (legacy embedded board). */
  caseBoard: React.ReactNode;
  /** Opens the full-screen Case Board (stream D's ui/CaseBoard.tsx). When set, the Case Board icon calls it. */
  onOpenCaseBoard?: () => void;
  /** Shown at the top of the Map app (stream D: the Safe City hotspot map). */
  mapExtra?: ReactNode;
  startApp?: PhoneApp;
  startThread?: string;
  /** Open the ride app straight at the vehicle chooser for this destination (from an auto stand). */
  startRideDest?: string | null;
  /** Bedtime mode after 22:00: the whole screen turns grey. */
  grey?: boolean;
  wellbeing: PhoneWellbeing;
  town?: PhoneTown;
  bazaar?: PhoneBazaar;
  gigs?: PhoneGigs;
  ride: PhoneRide | null;
  /** Ride app wiring; without it the ride app falls back to booking an auto with onRequestRide. */
  rideApp?: PhoneRideApp;
  wallet?: PhoneWallet;
  channel: PhoneChannel;
  /** Reelz: why the feed is closed right now, if it is. */
  reelzBlock: 'timer' | 'focus' | null;
  /** Saathi: message checks and the message box (kindness and safety helper). */
  saathi?: PhoneSaathi;
  /** Story Studio inside the Palanpur Diaries app. */
  studio?: PhoneStudio;
  /** Lock screen hides who wrote and what (chapter 1's "Hide content until unlocked"): shows "1 new message". */
  hidePreviews?: boolean;
  onOpenThread: (threadId: string) => void;            // mark read
  onAct: (threadId: string, messageId: string, actionId: string) => void;
  onWalk: (placeId: string) => void;                   // waypoint for the objective beam
  onRequestRide: (placeId: string) => void;
  onRideFast: (on: boolean) => void;
  onCancelRide: () => void;
  onSwipe: (reel: Reel) => void;
  onWellbeing: (patch: Partial<{ focus: boolean; bedtime: boolean; summary: boolean; timer: number; hide: boolean }>) => void;
  onClose: () => void;
}

// ---------- helpers ----------
const stampText = (at: { day: number; minutes: number }, lang: Lang) => `${fill(trp('day', lang), { n: at.day })} · ${timeText(at.minutes, lang)}`;
const atValue = (at: { day: number; minutes: number }) => at.day * 1440 + at.minutes;

// Make web addresses in SMS text look like links (they are never clickable: that is the lesson).
const LINK_RE = /((?:https?:\/\/)?(?:[\w-]+\.)+(?:com|in|net|org|xyz|ly|co|link|top|info|online|site|app|me)(?:\/[^\s]*)?)/gi;
function SmsText({ text }: { text: string }) {
  const parts = text.split(LINK_RE);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <span key={i} className="ph-link">{p}</span> : p))}</>;
}

const AREA_ICON: Record<PhonePlace['area'], (p: IconProps) => JSX.Element> = {
  Home: (p) => <svg className={p.className} viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3.5 21 11v9.5h-6.5v-6h-5v6H3z" fill="currentColor" /></svg>,
  School: (p) => <svg className={p.className} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v5" stroke="currentColor" strokeWidth="1.6" /><path d="M12 2.5h5l-1.4 1.6L17 5.7h-5z" fill="currentColor" /><path d="M2.5 12.5 12 7.5l9.5 5v8h-7v-4.5h-5v4.5h-7z" fill="currentColor" /></svg>,
  Town: (p) => <svg className={p.className} viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 20.5V10l5-3.5 5 3.5v10.5zM13.5 20.5V5.5l4-2.5 4 2.5v15z" fill="currentColor" /></svg>,
};

// ---------- apps ----------
type AppId = Exclude<PhoneApp, 'home'>;
const APP: Record<AppId, { label: PhoneStrKey; Icon: (p: IconProps) => JSX.Element }> = {
  messages: { label: 'appMessages', Icon: IconMessages },
  calls: { label: 'appCalls', Icon: IconCall },
  ride: { label: 'appRide', Icon: IconRide },
  wallet: { label: 'appWallet', Icon: IconWallet },
  map: { label: 'appMap', Icon: IconMap },
  reelz: { label: 'appReelz', Icon: IconReelz },
  channel: { label: 'appChannel', Icon: IconChannel },
  wellbeing: { label: 'appWellbeing', Icon: IconWellbeing },
  case: { label: 'appCase', Icon: IconCase },
  help: { label: 'appHelp', Icon: IconHelp },
  live: { label: 'appLive', Icon: IconGlobe },
  bazaar: { label: 'appBazaar', Icon: IconBag },
  gigs: { label: 'appGigs', Icon: IconBox },
};
const GRID: AppId[] = ['map', 'gigs', 'bazaar', 'reelz', 'channel', 'live', 'wellbeing', 'case', 'help'];
const DOCK: AppId[] = ['messages', 'calls', 'ride', 'wallet'];
const AREAS: PhonePlace['area'][] = ['Home', 'School', 'Town'];
const AREA_KEY = { Home: 'areaHome', School: 'areaSchool', Town: 'areaTown' } as const;

/** Game minute of the last unlock: the lock screen shows again after an hour of game time or with new messages. */
let lastUnlock = -1e9;
let lastSeenUnread = 0;

export function Phone(props: PhoneProps) {
  const { lang, playerName, clock, threads, places, contacts, caseBoard, onOpenThread, onAct, onClose } = props;
  const t = makeT(lang);

  const totalUnread = threads.reduce((n, x) => n + Math.max(0, x.unread), 0);
  const nowAbs = clock.day * 1440 + clock.minutes;
  const [locked, setLocked] = useState(() => !props.startApp && !props.startThread && (nowAbs - lastUnlock > 60 || totalUnread > lastSeenUnread));
  const [unlocking, setUnlocking] = useState(false);
  const [app, setApp] = useState<PhoneApp>(props.startThread ? 'messages' : props.startApp ?? 'home');
  const [threadId, setThreadId] = useState<string | null>(props.startThread ?? null);
  const [calleeId, setCalleeId] = useState<string | null>(null);
  const [callSecs, setCallSecs] = useState(0);
  const [dir, setDir] = useState<'open' | 'close' | 'push' | 'pop'>('open');
  const [rideDest, setRideDest] = useState<string | null>(props.startRideDest ?? null);
  const [banner, setBanner] = useState<{ key: number; thread: PhoneThread } | null>(null);
  /** Reply task being written (message id) and text to put in the message box (from "Use this reply"). */
  const [composeFor, setComposeFor] = useState<string | null>(null);
  const [prefill, setPrefill] = useState<{ text: string; key: number } | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const convoRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Follow the caller if it asks for a different start app / thread while the phone is open.
  useEffect(() => {
    if (props.startThread) { setLocked(false); setApp('messages'); setThreadId(props.startThread); setCalleeId(null); }
    else if (props.startApp) { setLocked(false); setApp(props.startApp); setThreadId(null); setCalleeId(null); }
  }, [props.startApp, props.startThread]);

  const thread = threadId ? threads.find((x) => x.id === threadId) ?? null : null;
  const callee = calleeId ? contacts.find((c) => c.id === calleeId) ?? null : null;

  // Mark the open thread read (also when new messages arrive while it is open).
  useEffect(() => {
    if (!locked && app === 'messages' && thread && thread.unread > 0) onOpenThread(thread.id);
  }, [locked, app, thread?.id, thread?.unread]); // eslint-disable-line react-hooks/exhaustive-deps

  // Heads-up banner when a message arrives while the phone is in your hand.
  const prevUnread = useRef(totalUnread);
  useEffect(() => {
    if (totalUnread > prevUnread.current && !locked) {
      const th = [...threads].filter((x) => x.unread > 0 && x.id !== threadId).sort((a, b) => atValue(b.messages[b.messages.length - 1].at) - atValue(a.messages[a.messages.length - 1].at))[0];
      if (th) setBanner({ key: Date.now(), thread: th });
    }
    prevUnread.current = totalUnread;
  }, [totalUnread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!banner) return; const id = window.setTimeout(() => setBanner(null), 4200); return () => window.clearTimeout(id); }, [banner]);
  useEffect(() => () => { lastSeenUnread = prevUnread.current; }, []);

  // Escape closes the phone. Capture phase on window + stopPropagation so the game's pause menu stays shut.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); closeRef.current(); return; }
      if (e.key === 'Tab' && rootRef.current) {
        const f = [...rootRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, [href], [tabindex]:not([tabindex="-1"])')];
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
  const viewKey = `${locked ? 'lock' : app}|${threadId ?? ''}|${calleeId ?? ''}`;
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

  const sortedThreads = useMemo(() => {
    const last = (x: PhoneThread) => (x.messages.length ? atValue(x.messages[x.messages.length - 1].at) : -1);
    return [...threads].sort((a, b) => last(b) - last(a));
  }, [threads]);

  const unlock = () => {
    lastUnlock = nowAbs;
    setUnlocking(true);
    window.setTimeout(() => { setLocked(false); setUnlocking(false); setDir('close'); }, 260);
  };
  const openApp = (a: PhoneApp) => {
    if (a === 'case' && props.onOpenCaseBoard) { props.onOpenCaseBoard(); return; }
    setDir(a === 'home' ? 'close' : 'open'); setApp(a); setThreadId(null); setCalleeId(null); if (a !== 'ride') setRideDest(null);
  };
  const openThread = (id: string) => { setDir(app === 'messages' ? 'push' : 'open'); setApp('messages'); setThreadId(id); setComposeFor(null); setPrefill(null); onOpenThread(id); };
  const goBack = () => {
    if (locked) { onClose(); return; }
    if (app === 'messages' && threadId) { setDir('pop'); setThreadId(null); }
    else if (app === 'calls' && calleeId) { setDir('pop'); setCalleeId(null); }
    else if (app !== 'home') openApp('home');
    else onClose();
  };

  const clk = clockParts(clock.minutes, lang);
  const messageMaa = () => props.saathi?.send('maa', t('saMaaText'), 'clean');

  // ---------- screens ----------
  const header = (title: string, opts?: { sub?: ReactNode; lead?: ReactNode; right?: ReactNode }) => (
    <header className="ph-head">
      <button type="button" className="ph-head-back" onClick={goBack} aria-label={t('back')}><IconBack /></button>
      {opts?.lead}
      <div className="ph-head-text">
        <h2>{title}</h2>
        {opts?.sub && <p>{opts.sub}</p>}
      </div>
      {opts?.right && <div className="ph-head-right">{opts.right}</div>}
    </header>
  );

  const avatar = (name: string, color: string | undefined, unknown?: boolean, big?: boolean) => (
    <span className={`ph-avatar${unknown ? ' unknown' : ''}${big ? ' big' : ''}`} style={!unknown && color ? { background: color } : undefined} aria-hidden="true">
      {unknown ? <IconQuestion /> : initials(name)}
    </span>
  );

  const appIcon = (id: AppId, withLabel = true) => {
    const { label, Icon } = APP[id];
    const badge = id === 'messages' ? totalUnread : 0;
    return (
      <button key={id} type="button" className={`ph-app ph-app-${id}`} onClick={() => openApp(id)} aria-label={t(label) + (badge ? `, ${t('unreadCount', { n: badge })}` : '')}>
        <span className="ph-app-icon"><Icon />{badge > 0 && <span className="ph-badge">{badge}</span>}</span>
        {withLabel && <span className="ph-app-label">{t(label)}</span>}
      </button>
    );
  };

  function notifCards(max: number, onTap: (id: string) => void, hide = false) {
    return sortedThreads.filter((x) => x.unread > 0).slice(0, max).map((x) => {
      const last = x.messages[x.messages.length - 1];
      if (hide) {
        return (
          <button key={x.id} type="button" className="ph-notif" onClick={() => onTap(x.id)}>
            <span className="ph-notif-icon"><IconMessages /></span>
            <span className="ph-notif-body">
              <span className="ph-notif-top"><b>{t('appMessages')}</b><time>{timeText(last.at.minutes, lang)}</time></span>
              <span className="ph-notif-text">{x.unread > 1 ? t('newMany', { n: x.unread }) : t('newOne')}</span>
            </span>
          </button>
        );
      }
      return (
        <button key={x.id} type="button" className={`ph-notif${x.unknown ? ' unknown' : ''}`} onClick={() => onTap(x.id)}>
          <span className="ph-notif-icon"><IconMessages /></span>
          <span className="ph-notif-body">
            <span className="ph-notif-top"><b>{t('appMessages')}</b><time>{timeText(last.at.minutes, lang)}</time></span>
            <span className="ph-notif-from">{x.name}{x.unread > 1 && <small> · {x.unread}</small>}</span>
            <span className="ph-notif-text">{last.text}</span>
          </span>
        </button>
      );
    });
  }

  function LockScreen() {
    return (
      <div className={`ph-lock${unlocking ? ' out' : ''}`}>
        <Wallpaper className="ph-wall" />
        <div className="ph-lock-top">
          <span className="ph-lock-ic"><IconLock /></span>
          <p className="ph-lock-date">{dateText(clock.day, lang)}</p>
          <p className="ph-lock-time">{clk.hm}<small>{clk.ap}</small></p>
        </div>
        <div className="ph-lock-notifs">
          {totalUnread > 0 ? notifCards(3, (id) => { lastUnlock = nowAbs; setLocked(false); openThread(id); }, !!props.hidePreviews) : <p className="ph-lock-none">{t('lockNone')}</p>}
        </div>
        <button type="button" className="ph-unlock" onClick={unlock}
          onPointerDown={(e) => { (e.currentTarget as HTMLElement).dataset.y = String(e.clientY); }}
          onPointerUp={(e) => { const y = Number((e.currentTarget as HTMLElement).dataset.y ?? e.clientY); if (y - e.clientY > 30) unlock(); }}>
          <span className="ph-unlock-bar" aria-hidden="true" />
          {t('lockSwipe')}
        </button>
      </div>
    );
  }

  function HomeScreen() {
    const w = props.wallet;
    return (
      <div className="ph-home">
        <Wallpaper className="ph-wall dim" />
        <div className="ph-glance">
          <p className="ph-glance-date">{dateText(clock.day, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</p>
          <p className="ph-glance-hi">{t('greeting', { name: playerName })}</p>
          {w && (
            <button type="button" className="ph-glance-chip" onClick={() => openApp('wallet')}>
              <IconWallet /><b>{rupees(w.balance)}</b>
              <small>{w.pocketInDays === 0 ? t('walletPocketToday') : t('walletPocketIn', { n: w.pocketInDays })}</small>
            </button>
          )}
        </div>
        {totalUnread > 0 && <div className="ph-home-notifs">{notifCards(1, openThread)}</div>}
        <nav className="ph-grid" aria-label={t('phoneLabel')}>{GRID.map((id) => appIcon(id))}</nav>
        <nav className="ph-dock" aria-label={t('dock')}>{DOCK.map((id) => appIcon(id))}</nav>
      </div>
    );
  }

  function ThreadList() {
    return (
      <>
        {header(t('appMessages'), { sub: totalUnread ? t('unreadCount', { n: totalUnread }) : undefined })}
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
                {!m.mine && props.saathi && (
                  <SaathiCheck lang={lang} threadId={th.id} messageId={m.id} text={m.text} known={!th.unknown} saathi={props.saathi}
                    onUseReply={th.unknown ? undefined : (r) => setPrefill({ text: r, key: Date.now() })} onMaa={messageMaa} onHelp={() => openApp('help')} />
                )}
                {m.compose && props.saathi && (
                  <SaathiTask lang={lang} prompt={m.compose.prompt} done={m.composed} active={composeFor === m.id} onStart={() => setComposeFor(m.id)} />
                )}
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
        {props.saathi && !th.unknown && (() => {
          // The open reply task: the one the player tapped, else the newest one still waiting in this thread.
          const waiting = th.messages.filter((m) => m.compose && !m.composed);
          const tm = waiting.find((m) => m.id === composeFor) ?? null;
          return (
            <SaathiComposer lang={lang} threadId={th.id} saathi={props.saathi!} task={tm ? { id: tm.id, prompt: tm.compose!.prompt } : null}
              prefill={prefill} onSent={() => setComposeFor(null)} onMaa={messageMaa} onHelp={() => openApp('help')} />
          );
        })()}
        {props.saathi && th.unknown && <p className="sa-unknown-tip"><IconWarn />{t('saUnknownTip')}</p>}
      </>
    );
  }

  function MapScreen() {
    const bookRide = (id: string) => {
      if (props.rideApp) { setRideDest(id); setDir('push'); setApp('ride'); }
      else props.onRequestRide(id);
    };
    return (
      <>
        {header(t('appMap'), { sub: t('mapWalkHint') })}
        <div className="ph-body ph-map">
          {props.mapExtra}
          {AREAS.filter((a) => places.some((p) => p.area === a)).map((area) => {
            const AreaIcon = AREA_ICON[area];
            return (
              <section key={area} className={`ph-area ph-area-${area.toLowerCase()}`}>
                <h3><AreaIcon />{t(AREA_KEY[area])}</h3>
                <ul>
                  {places.filter((p) => p.area === area).map((p) => (
                    <li key={p.id} className={`ph-place${p.here ? ' here' : ''}${p.unlocked ? '' : ' locked'}${p.target ? ' target' : ''}`}>
                      <span className="ph-place-pin">{p.unlocked ? <IconPin /> : <IconLock />}</span>
                      <span className="ph-place-name">{p.name}</span>
                      {p.here ? <span className="ph-place-tag here">{t('youAreHere')}</span> : !p.unlocked ? <span className="ph-place-tag">{t('locked')}</span> : (
                        <span className="ph-place-acts">
                          <button type="button" className="ph-place-btn" onClick={() => props.onWalk(p.id)} aria-label={`${t('mapWalk')}: ${p.name}`}><IconWalk />{t('mapWalk')}</button>
                          {p.auto && <button type="button" className="ph-place-btn auto" onClick={() => bookRide(p.id)} aria-label={`${t('appRide')}: ${p.name}`}><IconRide /></button>}
                        </span>
                      )}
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

  /** Fallback ride screen when the game has not wired the ride app (auto only, no fares). */
  function LegacyRideScreen() {
    const r = props.ride;
    const dests = places.filter((p) => p.unlocked && p.ride);
    return (
      <>
        {header(t('appRide'), { sub: t('rideHint') })}
        <div className="ph-body ph-ride">
          {r && (
            <section className="ph-trip" aria-live="polite">
              <h3>{r.destName}</h3>
              <p>{r.phase === 'arrived' ? '✓' : t('rideEta', { n: Math.max(1, Math.round(r.etaSec)) })}</p>
              <button type="button" className="sv-chip danger" onClick={props.onCancelRide}>{t('rideCancel')}</button>
            </section>
          )}
          <ul className="sv-list">
            {dests.map((p) => (
              <li key={p.id}><button type="button" className="sv-dest" disabled={!!r || p.ride!.here} onClick={() => props.onRequestRide(p.id)}><span className="sv-dest-ic"><IconPin /></span><span className="sv-dest-name">{p.ride!.name}</span></button></li>
            ))}
          </ul>
        </div>
      </>
    );
  }

  function RideScreen() {
    const ra = props.rideApp;
    if (!ra) return LegacyRideScreen();
    const group = (p: PhonePlace) => (p.area === 'Town' ? t('areaTown') : p.area === 'Home' ? t('areaHome') : t('areaSchool'));
    const dests: RideDest[] = places.filter((p) => p.unlocked && p.ride).map((p) => ({ id: p.id, name: p.ride!.name, group: group(p), here: p.ride!.here }));
    return (
      <RideApp lang={lang} night={ra.night} balance={props.wallet?.balance ?? 0} pocketInDays={props.wallet?.pocketInDays ?? 0} initialDest={rideDest}
        dests={dests} recent={ra.recent} ride={props.ride} receipt={ra.receipt} quote={ra.quote}
        header={(title, o) => header(title, o)}
        onBook={ra.onBook} onShare={ra.onShare} onPlate={ra.onPlate} onRate={ra.onRate} onReceiptDone={() => { ra.onReceiptDone(); }}
        onFast={props.onRideFast} onCancel={props.onCancelRide} onWalk={props.onWalk} onWallet={() => openApp('wallet')} onPutAway={onClose} />
    );
  }

  function ChannelScreen() {
    const ch = props.channel;
    const filmed = ch.postcards.filter((p) => p.filmed).length;
    return (
      <>
        {header('Palanpur Diaries', { sub: t(`chStage${Math.min(4, ch.stage)}` as 'chStage0') })}
        <div className="ph-body ph-channel">
          <div className="ph-ch-hero">
            <span className="ph-ch-logo" aria-hidden="true">PD</span>
            <p className="ph-ch-subs"><b>{ch.subs.toLocaleString('en-IN')}</b> {t('chSubs')}</p>
          </div>
          <h3 className="ph-ch-h">{t('chPostcards')} <small>{t('chFilmed', { n: filmed, m: ch.postcards.length })}</small></h3>
          <ul className="ph-ch-grid">
            {ch.postcards.map((p, i) => (
              <li key={p.id} className={p.filmed ? 'filmed' : ''} style={{ ['--h' as string]: String((i * 47) % 360) }}>
                <span className="ph-ch-name">{p.name}</span>
                {!p.filmed && <span className="ph-ch-not">{t('chNotYet')}</span>}
              </li>
            ))}
          </ul>
          {props.studio && <StoryStudio lang={lang} studio={props.studio} />}
        </div>
      </>
    );
  }

  function WellbeingScreen() {
    const w = props.wellbeing;
    const hm = (m: number) => t('wbHm', { h: Math.floor(m / 60), m: Math.round(m % 60) });
    const other = Math.max(0, w.screenMin - w.reelzMin);
    const total = Math.max(1, w.screenMin);
    const sw = (on: boolean, label: string, desc: string, key: 'focus' | 'bedtime' | 'summary') => (
      <li className="ph-wb-row">
        <span><b>{label}</b><small>{desc}</small></span>
        <button type="button" role="switch" aria-checked={on} aria-label={label} className={`ph-switch${on ? ' on' : ''}`} onClick={() => props.onWellbeing({ [key]: !on })}><i /></button>
      </li>
    );
    return (
      <>
        {header(t('appWellbeing'))}
        <div className="ph-body ph-wb">
          {props.saathi && <FeelingsCheckIn lang={lang} saathi={props.saathi} onMaa={messageMaa} onHelp={() => openApp('help')} />}
          <section className="ph-wb-today">
            <p>{t('wbToday')}</p>
            <h3>{hm(w.screenMin)}</h3>
            <div className="ph-wb-bar" aria-hidden="true"><i className="r" style={{ width: `${(w.reelzMin / total) * 100}%` }} /><i className="o" style={{ width: `${(other / total) * 100}%` }} /></div>
            <ul className="ph-wb-legend"><li className="r">{t('appReelz')} · {hm(w.reelzMin)}</li><li className="o">{t('wbOther')} · {hm(other)}</li></ul>
            {w.held > 0 && <p className="ph-wb-held">{t('wbHeld', { n: w.held })}</p>}
          </section>
          <ul className="ph-wb-list">
            {sw(w.focus, t('wbFocus'), t('wbFocusD'), 'focus')}
            {sw(w.bedtime, t('wbBed'), t('wbBedD'), 'bedtime')}
            {sw(w.summary, t('wbSum'), t('wbSumD'), 'summary')}
            <li className="ph-wb-row">
              <span><b>{t('wbHide')}</b><small>{t('wbHideD')}</small></span>
              <button type="button" role="switch" aria-checked={!!props.hidePreviews} aria-label={t('wbHide')} className={`ph-switch${props.hidePreviews ? ' on' : ''}`} onClick={() => props.onWellbeing({ hide: !props.hidePreviews })}><i /></button>
            </li>
            <li className="ph-wb-row col">
              <span><b>{t('wbTimer')}</b></span>
              <div className="ph-seg" role="radiogroup" aria-label={t('wbTimer')}>
                {[0, 15, 30, 60].map((m) => <button key={m} type="button" role="radio" aria-checked={w.timer === m} className={w.timer === m ? 'on' : ''} onClick={() => props.onWellbeing({ timer: m })}>{m ? t('wbMin', { n: m }) : t('wbOff')}</button>)}
              </div>
            </li>
          </ul>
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
                <button type="button" className="ph-contact" onClick={() => { setDir('push'); setCalleeId(c.id); }} aria-label={`${t('call')}: ${c.name}, ${c.role}`}>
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
          <button type="button" className="ph-hangup" onClick={() => { setDir('pop'); setCalleeId(null); }} aria-label={t('hangUp')}>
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
  if (locked) screen = LockScreen();
  else if (app === 'home') screen = HomeScreen();
  else if (app === 'messages') screen = thread ? Conversation({ th: thread }) : ThreadList();
  else if (app === 'map') screen = MapScreen();
  else if (app === 'ride') screen = RideScreen();
  else if (app === 'wallet') screen = props.wallet ? <WalletApp lang={lang} w={props.wallet} today={clock.day} header={(title, o) => header(title, o)} /> : HelpScreen();
  else if (app === 'channel') screen = ChannelScreen();
  else if (app === 'wellbeing') screen = WellbeingScreen();
  else if (app === 'reelz') screen = <ReelzApp lang={lang} block={props.reelzBlock} onSwipe={props.onSwipe} onStop={() => openApp('home')} onOpenWb={() => openApp('wellbeing')} onBack={goBack} />;
  else if (app === 'case') screen = CaseScreen();
  else if (app === 'calls') screen = callee ? CallScreen({ c: callee }) : CallsScreen();
  else if (app === 'live') screen = <>{header(t('appLive'))}<div className="ph-body">{props.town && <TownLive lang={lang} town={props.town} />}</div></>;
  else if (app === 'bazaar') screen = <>{header(t('appBazaar'))}<div className="ph-body">{props.bazaar && <Bazaar lang={lang} bz={props.bazaar} />}</div></>;
  else if (app === 'gigs') screen = <>{header(t('appGigs'))}<div className="ph-body">{props.gigs && <Gigs lang={lang} gigs={props.gigs} />}</div></>;
  else screen = HelpScreen();

  const tone = locked ? 'lock' : app === 'calls' && callee ? 'call' : app;
  const lightStatus = ['lock', 'home', 'call', 'reelz', 'messages', 'calls', 'ride', 'wallet', 'channel', 'wellbeing', 'case', 'help', 'live', 'bazaar', 'gigs'].includes(tone) && tone !== 'map';

  return (
    <div className="ph-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ph" ref={rootRef} role="dialog" aria-modal="true" aria-label={t('phoneLabel')} lang={lang}>
        <span className="ph-key ph-key-power" aria-hidden="true" />
        <span className="ph-key ph-key-vol" aria-hidden="true" />
        <div className={`ph-screen tone-${tone}${props.grey ? ' grey' : ''}`}>
          <div className={`ph-status${lightStatus ? '' : ' dark'}`}>
            <span className="ph-status-time">{clk.hm}</span>
            <span className="ph-camera" aria-hidden="true" />
            <span className="ph-status-right">
              {props.ride && <span className="ph-status-ride" aria-label={t('appRide')}><IconRide /></span>}
              <svg className="ph-signal" viewBox="0 0 18 12" role="img" aria-label={t('signal')}>
                <rect x="0" y="8" width="3" height="4" rx=".6" /><rect x="5" y="5.5" width="3" height="6.5" rx=".6" /><rect x="10" y="3" width="3" height="9" rx=".6" /><rect x="15" y="0" width="3" height="12" rx=".6" opacity=".4" />
              </svg>
              <span className="ph-net" aria-hidden="true">4G</span>
              <svg className="ph-battery" viewBox="0 0 26 12" role="img" aria-label={`${t('battery')} 78%`}>
                <rect x=".75" y=".75" width="22" height="10.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <rect x="24" y="4" width="1.8" height="4" rx=".8" />
                <rect x="2.6" y="2.6" width="14" height="6.8" rx="1.6" />
              </svg>
            </span>
          </div>
          {banner && (
            <button type="button" key={banner.key} className="ph-banner" onClick={() => { setBanner(null); setLocked(false); openThread(banner.thread.id); }}>
              {avatar(banner.thread.name, banner.thread.color, banner.thread.unknown)}
              <span><b>{banner.thread.name}</b><span>{banner.thread.messages[banner.thread.messages.length - 1]?.text}</span></span>
            </button>
          )}
          <div className={`ph-view anim-${dir}`} ref={viewRef} tabIndex={-1} key={viewKey}>
            {screen}
          </div>
          <nav className="ph-nav" aria-label={t('navBar')}>
            <button type="button" onClick={goBack} aria-label={t('back')}><IconNavBack /></button>
            <button type="button" onClick={() => (locked ? unlock() : openApp('home'))} aria-label={t('home')}><IconNavHome /></button>
            <button type="button" onClick={onClose} aria-label={t('close')}><IconNavDown /></button>
          </nav>
        </div>
      </div>
    </div>
  );
}

// ---------- Reelz: the endless feed ----------
const compact = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1).replace(/\.0$/, '')}L` : n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(n));
/** Session swipes before the "you've been scrolling for an hour" moment (12 swipes x 5 game minutes). */
const HOUR_SWIPES = 12;

function ReelzApp({ lang, block, onSwipe, onStop, onOpenWb, onBack }: { lang: Lang; block: 'timer' | 'focus' | null; onSwipe: (r: Reel) => void; onStop: () => void; onOpenWb: () => void; onBack: () => void }) {
  const t = (k: Parameters<typeof trp>[0], vars?: Record<string, string | number>) => (vars ? fill(trp(k, lang), vars) : trp(k, lang));
  const [start] = useState(() => Math.floor(Math.random() * REELS.length));
  const [i, setI] = useState(0);
  const [liked, setLiked] = useState<Set<number>>(new Set());
  const [pause, setPause] = useState(false);
  const [dir, setDir] = useState(1);
  const drag = useRef<{ y: number; id: number } | null>(null);
  const wheelAt = useRef(0);
  const reel = REELS[(start + i) % REELS.length];
  const next = () => {
    if (block || pause) return;
    onSwipe(reel);
    const n = i + 1;
    setDir(1); setI(n);
    if (n % HOUR_SWIPES === 0) setPause(true);
  };
  const prev = () => { if (!block && !pause && i > 0) { setDir(-1); setI(i - 1); } };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 's') { e.preventDefault(); next(); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'w') { e.preventDefault(); prev(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (block) {
    return (
      <div className="ph-reelz blocked">
        <button type="button" className="ph-reelz-back" onClick={onBack} aria-label={t('back')}><IconBack /></button>
        <div className="ph-reelz-stop">
          <IconReelz className="ph-reelz-stop-ic" />
          <h3>{t(block === 'timer' ? 'reelzTimerUp' : 'reelzFocusOn')}</h3>
          <button type="button" className="ph-pill-btn" onClick={onOpenWb}>{t('reelzOpenWb')}</button>
        </div>
      </div>
    );
  }
  return (
    <div className="ph-reelz"
      onPointerDown={(e) => { drag.current = { y: e.clientY, id: e.pointerId }; }}
      onPointerUp={(e) => { const d = drag.current; drag.current = null; if (!d) return; const dy = e.clientY - d.y; if (dy < -40) next(); else if (dy > 40) prev(); }}
      onWheel={(e) => { const now = performance.now(); if (now - wheelAt.current < 450 || Math.abs(e.deltaY) < 20) return; wheelAt.current = now; if (e.deltaY > 0) next(); else prev(); }}>
      <button type="button" className="ph-reelz-back" onClick={onBack} aria-label={t('back')}><IconBack /></button>
      <span className="ph-reelz-brand" aria-hidden="true">Reelz</span>
      <article key={i} className={`ph-reel kind-${reel.kind} ${dir > 0 ? 'in-up' : 'in-down'}`} style={{ background: `linear-gradient(160deg, ${reel.bg[0]}, ${reel.bg[1]})` }} aria-roledescription="reel">
        <span className="ph-reel-emoji" aria-hidden="true">{reel.emoji}</span>
        {reel.overlay && <span className="ph-reel-overlay">{reel.overlay}</span>}
        <div className="ph-reel-meta">
          <p className="ph-reel-who"><span className="ph-reel-av" aria-hidden="true">{reel.creator[0].toUpperCase()}</span>@{reel.creator}{reel.verified && <span className="ph-reel-tick" aria-label="verified">✔</span>}{reel.kind === 'ad' && <span className="ph-reel-ad">{t('reelzSponsored')}</span>}</p>
          <p className="ph-reel-cap">{reel.caption} <span>{reel.tags}</span></p>
          <p className="ph-reel-sound">♫ {reel.sound}</p>
        </div>
        <div className="ph-reel-side">
          <button type="button" className={liked.has(i) ? 'on' : ''} aria-pressed={liked.has(i)} onClick={() => setLiked((s) => new Set(s).add(i))}><IconHeart /><span>{compact(reel.likes + (liked.has(i) ? 1 : 0))}</span></button>
        </div>
      </article>
      <button type="button" className="ph-reelz-next" onClick={next} aria-label={t('reelzNext')}><IconNavDown /><span>{t('reelzSwipe')}</span></button>
      {pause && (
        <div className="ph-reelz-hour" role="alertdialog" aria-label={t('reelzHour')}>
          <span className="ph-reelz-clock" aria-hidden="true">⏳</span>
          <h3>{t('reelzHour')}</h3>
          <p>{t('reelzHourSub')}</p>
          <button type="button" className="ph-pill-btn" onClick={() => { setPause(false); onStop(); }}>{t('reelzStop')}</button>
          <button type="button" className="ph-pill-btn ghost" onClick={() => setPause(false)}>{t('reelzKeep')}</button>
        </div>
      )}
    </div>
  );
}

export default Phone;
