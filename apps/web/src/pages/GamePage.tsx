import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CASE_FINALE, CASE_QUESTION, NPCS, REVEAL, SUSPECTS, chapterResult, uid, rewardFor, fmt, objectLabel, tr,
  type AssessmentEvent, type StrKey, type Chapter, type ChapterProgress, type DialogueLine, type HomeMission, type Lang, type PlayerState, type WorldState,
} from '@sajag/shared';
import { Game, type FocusTarget, type GameEvent } from '../game/Game';
import type { Zone } from '../game/world';
import type { Landmark, Stand } from '../game/cityTypes';
import { store, useStore } from '../state/store';
import { BEATS, injectContent } from '../state/content';
import {
  FAMILY, FRIENDS, TEACHERS, channelSubscribers, currentObjective, dueHooks, findActivity, hooksToSchedule, isDone, migrateWorld,
  npcLocations, npcMarkers, npcOffer, npcReplays, openHomeMissions, pendingBeat, type Activity,
} from '../state/story';
import { absMinutes, buildThreads, dueScripts, liveFlag, syncLive, FAMILY_THREADS, inPersonAfter, messageFlag, scriptById, unreadCount, type Clock } from '../state/phone';
import * as WB from '../state/wellbeing';
import { sfx, unlockAudio } from '../audio/sound';
import { DialogueBox, type Choice } from '../ui/Dialogue';
import { ChallengeRunner, type RunResult } from '../ui/ChallengeRunner';
import { Computer } from '../ui/Computer';
import { DataCenterDashboard, DataCenterLock } from '../ui/DataCenter';
import { AskTeacher, Joystick, Minimap, PauseMenu } from '../ui/Menus';
import { CaseBoard, CaseBoardTeaser } from '../ui/CaseBoard';
import { AwardScreen } from '../ui/Award';
import { SafeCityPanel } from '../ui/SafeCity';
import * as Case from '../state/caseboard';
import { AWARD_BEAT, safeCity, warningsHandled } from '../state/safecity';
import { Journal } from '../ui/Journal';
import { useSchoolDay } from '../ui/school/SchoolLayer';
import { FoodSheet, Hint, Loading, MeterChip, Nudge, Recorder, ResultMoment, RideBanner, StandSheet, type RideView } from '../ui/Hud';
import type { PhoneTown } from '../ui/phone/TownLive';
import { CharacterCard, personFromNpc } from '../ui/CharacterCard';
import { Phone, type PhoneApp, type PhoneContact, type PhonePlace, type PhoneSaathi, type PhoneStudio } from '../ui/Phone';
import * as Saathi from '../state/saathi';
import * as Town from '../state/town';
import { buzz, deviceKind, lowerQuality } from '../state/device';
import type { Reel } from '../ui/reelzFeed';
import type { EngineCtx } from '../ui/engines/common';
import { trp } from '@sajag/shared/src/i18nPhone';
import { trS, choiceFlag, linesFor, REAL_WEB, CHOICES, endingFor, pickLive, liveTemplate, LIVE_TEMPLATES, adsForDay, townNews, type Skill as SkillT } from '@sajag/shared';

/** Grown-ups in town who may stop the player for help (street encounters). */
/** Problems grown-ups really bring to a child who knows phones. */
const ENCOUNTER_KINDS = ['otp', 'prize', 'rumour', 'deepfake', 'overshare'];
const ENCOUNTER_PEOPLE = ['Jasuben (neighbour)', 'Ramesh Kaka (tea stall)', 'Farida Aunty', 'Mr. Desai (shopkeeper)', 'Hetal Didi (tuition)', 'Joseph Uncle (bus depot)', 'Sardarji (auto stand)'];
import { FlightHud } from '../ui/FlightHud';
import * as Wallet from '../state/wallet';
import * as Shop from '../state/shop';
import * as Gigs from '../state/gigs';
import type { PhoneBazaar } from '../ui/phone/Bazaar';
import type { PhoneGigs } from '../ui/phone/Gigs';
import { useRides, type RideEngine } from '../ui/phone/useRides';
import { JobRunner } from '../ui/jobs/JobRunner';

type UI =
  | { kind: 'play' }
  | { kind: 'dialogue'; lines: DialogueLine[]; choices?: Choice[]; onDone?: () => void }
  | { kind: 'activity'; activity: Activity }
  | { kind: 'result'; npc: string; stars: number; xp: number; coins: number; line: string; passed: boolean; onDone: () => void }
  | { kind: 'computer'; owner: 'home' | 'lab' | 'cafe' }
  | { kind: 'dc_lock' }
  | { kind: 'dc_dash' }
  | { kind: 'pause' }
  | { kind: 'log' }
  | { kind: 'caseboard' }
  | { kind: 'award' }
  | { kind: 'phone'; app?: PhoneApp; thread?: string; rideDest?: string }
  | { kind: 'sleep' }
  | { kind: 'ask'; npc: string }
  | { kind: 'person'; npc: string }
  | { kind: 'food'; vendor?: string }
  | { kind: 'stand' }
  | { kind: 'record'; id: string; place: string }
  | { kind: 'school' }
  | { kind: 'job'; id: Wallet.JobId };

/** Engine API that lands with the vehicles / rides work (Game.ts); everything is optional until it exists. */
type RidePhase = RideView['phase'];
interface EngineExt {
  requestRide?(dest: string): boolean;
  ride?: null | { phase: RidePhase; dest: string; etaSec: number };
  setRideFast?(on: boolean): void;
  cancelRide?(): void;
  onRideEvent?: (e: { type: 'arrived' | 'cancelled' | 'boarding'; dest: string }) => void;
  onStandInteract?: (standId: string) => void;
  onBike?: boolean;
  setEnergy?(f: number): void;
  world?: { landmarks?: Landmark[]; stands?: Stand[] };
  landmarks?: Landmark[];
}
const ext = (g: Game | null) => g as unknown as (EngineExt | null);

const ZONE_NAME: Record<Zone, StrKey | ''> = { home: 'home', school: 'school', datacenter: 'datacenter', town: '' };
const POSTCARD_TOTAL = 12;

const clockText = (m: number) => {
  const h = Math.floor(m / 60), mm = Math.floor(m % 60);
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** A tiny dial: the sun (or moon) rides an arc from sunrise to sunset. */
function SkyDial({ minutes }: { minutes: number }) {
  const day = minutes >= 360 && minutes < 1080;
  const t = day ? (minutes - 360) / 720 : (((minutes - 1080) % 1440) + 1440) % 1440 / 720;
  const a = Math.PI * (1 - t);
  const x = 14 + Math.cos(a) * 10, y = 15 - Math.sin(a) * 10;
  return (
    <svg className="sky-dial" viewBox="0 0 28 18" aria-hidden>
      <path d="M3 15 A11 11 0 0 1 25 15" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" strokeDasharray="2 2" />
      <line x1="1" y1="15.5" x2="27" y2="15.5" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.2" />
      {day ? <circle cx={x} cy={y} r="3.4" fill="#f6a623" /> : <path d={`M${x + 1.5} ${y - 3.2} a3.4 3.4 0 1 0 0 6.4 a2.6 2.6 0 1 1 0 -6.4z`} fill="#e9eefc" />}
    </svg>
  );
}

/** The story runs from 1 January (the birthday, day 1) to 14 January (Uttarayan). */
const dateText = (day: number, lang: Lang) => {
  try { return new Intl.DateTimeFormat(`${lang}-IN`, { day: 'numeric', month: 'short' }).format(new Date(2027, 0, day)); } catch { return `${day} Jan`; }
};

const rand = (a: number, b: number) => Math.round(a + Math.random() * (b - a));

export function GamePage() {
  const backend = useStore((s) => s.backend)!;
  const account = useStore((s) => s.account)!;
  const players = useStore((s) => s.players);
  const player = useStore((s) => s.player)!;
  const settings = useStore((s) => s.settings);
  const initial = useStore((s) => s.playerState)!;
  const lang: Lang = player.language;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [ready, setReady] = useState(false);
  /** The loading screen stays until the first frames are drawn, then fades out (no flash of empty sky). */
  const [reveal, setReveal] = useState<'loading' | 'fading' | 'done'>('loading');
  const [ui, setUi] = useState<UI>({ kind: 'play' });
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const [zoneToast, setZoneToast] = useState<{ key: number; text: string } | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);
  const [nudge, setNudge] = useState<{ key: number; npc: string; text: string } | null>(null);
  const [ps, setPs] = useState<PlayerState>(() => {
    const m = migrateWorld(initial.world, initial.progress);
    return m ? { ...initial, world: m } : initial;
  });
  const [dcToken, setDcToken] = useState<string | null>(null);
  const [ride, setRide] = useState<RideView | null>(null);
  const [rideFast, setRideFastState] = useState(false);
  const [waypoint, setWaypoint] = useState<string | null>(null);
  const [hint, setHint] = useState<'move' | 'phone' | 'talk' | null>(null);
  const [, setContentTick] = useState(0);
  const psRef = useRef(ps); psRef.current = ps;
  const uiRef = useRef(ui); uiRef.current = ui;
  const [meters, setMeters] = useState<WB.Meters>(() => WB.readMeters(ps.world.flags));
  const metersRef = useRef(meters); metersRef.current = meters;
  const isTouch = useMemo(() => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) < 820), []);
  const buzzText = () => (isTouch ? tr('phoneBuzz', lang).replace(/\s*\(P\)$/, '') : tr('phoneBuzz', lang));
  // Panels cover the screen, so the HUD steps aside instead of peeking out from behind them.
  const panelOpen = !['play', 'dialogue', 'record', 'result'].includes(ui.kind);

  const say = (text: string) => setToast({ key: Date.now(), text });
  // ---------- feel native on each device ----------
  const deviceKindNow = useMemo(() => deviceKind(), []);
  const [rotateOk, setRotateOk] = useState(false);
  const [moveMode, setMoveMode] = useState<'walk' | 'ride' | 'fly'>('walk');
  useEffect(() => { const id = window.setInterval(() => { const m = gameRef.current?.mode; if (m) setMoveMode(m); }, 300); return () => window.clearInterval(id); }, []);
  /** Touch button that holds a key while pressed. */
  const hold = (k: 'shift' | 's' | ' ' | 'arrowdown') => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); gameRef.current?.holdKey(k, true); },
    onPointerUp: () => gameRef.current?.holdKey(k, false), onPointerLeave: () => gameRef.current?.holdKey(k, false), onPointerCancel: () => gameRef.current?.holdKey(k, false),
  });
  // Smoothness watchdog: if the frame rate stays low, step the graphics down (unless the player chose them).
  useEffect(() => {
    let frames = 0, slow = 0, raf = 0, last = performance.now();
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - last >= 2000) {
        const fps = (frames * 1000) / (now - last); frames = 0; last = now;
        const st = store.get().settings;
        slow = fps < 24 && document.visibilityState === 'visible' && uiRef.current.kind === 'play' ? slow + 1 : 0;
        const lower = lowerQuality(st.quality);
        if (slow >= 4 && lower && !st.qualityManual) { slow = 0; store.set({ settings: { ...st, quality: lower } }); say(tr('graphicsLowered', lang)); }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** A friend walking with the player (Zoya, Kabir, Ananya or Rohan). */
  const [companion, setCompanionState] = useState<string | null>(null);
  const setCompanion = (id: string | null) => { setCompanionState(id); gameRef.current?.setCompanion(id); };
  const companionName = companion ? (NPCS.find((n) => n.id === companion)?.name ?? companion) : '';
  const companionRef = useRef<string | null>(null); companionRef.current = companion;
  useEffect(() => {
    if (!companion) return;
    const id = window.setInterval(() => { if (uiRef.current.kind === 'play') sayFresh(companion, `${companionName}: `, Town.friendLine(companion, undefined, psRef.current.world.flags)); }, 75000);
    return () => window.clearInterval(id);
  }, [companion]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- persistence helpers ----------
  /** Changes the world; `persist` also saves it (meters are always folded into the saved flags). */
  const patchWorld = useCallback((fn: (w: WorldState) => WorldState, persist = true) => {
    const next = fn(psRef.current.world);
    const world = { ...next, flags: { ...next.flags, ...WB.meterFlags(metersRef.current) } };
    psRef.current = { ...psRef.current, world };
    setPs((p) => ({ ...p, world }));
    if (persist) backend.saveWorld(player.id, world).catch(() => say(tr('saveRetry', lang)));
  }, [backend, player.id, lang]);
  const saveWorld = useCallback((world: WorldState) => patchWorld(() => world), [patchWorld]);
  const setFlags = (patch: Record<string, boolean | number | string | null>, persist = true) => patchWorld((w) => {
    const flags = { ...w.flags };
    for (const [k, v] of Object.entries(patch)) { if (v === null) delete flags[k]; else flags[k] = v; }
    return { ...w, flags };
  }, persist);
  const setFlag = (k: string, v: boolean | number | string | null) => setFlags({ [k]: v });
  const setProgress = (fn: (p: ChapterProgress[]) => ChapterProgress[]) => {
    const progress = fn(psRef.current.progress);
    psRef.current = { ...psRef.current, progress };
    setPs((p) => ({ ...p, progress }));
  };
  const bumpMeters = (d: Partial<WB.Meters>) => {
    const m = metersRef.current;
    const n = { en: WB.clamp(m.en + (d.en ?? 0)), fo: WB.clamp(m.fo + (d.fo ?? 0)), mo: WB.clamp(m.mo + (d.mo ?? 0)) };
    metersRef.current = n; setMeters(n);
  };
  const setMetersTo = (n: WB.Meters) => { metersRef.current = n; setMeters(n); };
  /** Adds XP and coins locally and saves. */
  const reward = (xp: number, coins: number) => patchWorld((w) => ({ ...w, xp: w.xp + xp, coins: Math.max(0, w.coins + coins) }));

  const postEvents = useCallback(async (events: AssessmentEvent[]) => {
    if (!events.length) return { xp: 0, coins: 0 };
    let xp = 0, coins = 0;
    for (const e of events) { const r = rewardFor(e); xp += r.xp; coins += r.coins; }
    patchWorld((w) => Wallet.earn({ ...w, xp: w.xp + xp }, coins, 'reward'));
    setPs((p) => ({ ...p, recentEvents: [...events, ...p.recentEvents].slice(0, 50) }));
    backend.postEvents(player.id, events).catch(() => say(tr('syncFail', lang)));
    return { xp, coins };
  }, [backend, player.id, patchWorld, lang]);

  // Money: new saves start with ₹150 (older saves are topped up once).
  useEffect(() => {
    const w = Wallet.ensureWallet(psRef.current.world); if (w) saveWorld(w);
    Wallet.setWalletClock(() => { const c = gameRef.current?.getClock(); return c ? c.day * 1440 + c.minutes : null; });
    return () => Wallet.setWalletClock(null);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The companion extension's drills happen on the real web. New results reach the game as 'extension' events;
  // Saathi tells the crew, a catch earns coins, and the story remembers it (ext_caught, used at the award).
  useEffect(() => {
    const f = psRef.current.world.flags;
    const seen = Number(f.ext_seen) || 0;
    const all = psRef.current.recentEvents.filter((e) => e.source === 'extension' && e.ts > seen && REAL_WEB[e.scenarioId]).sort((a, b) => a.ts - b.ts);
    if (!all.length) return;
    const fresh = all.slice(-3);   // a message for the latest three; every catch counts
    const at = absMinutes(gameRef.current?.getClock() ?? clock);
    const caught = all.filter((e) => e.outcome !== 'incorrect').length;
    const msgs = Object.assign({}, ...fresh.map((e, i) => messageFlag('xw' + e.id.slice(-16), 'crew', 'Saathi: ' + REAL_WEB[e.scenarioId][e.outcome !== 'incorrect' ? 'caught' : 'fell'], at + i)));
    patchWorld((w) => Wallet.earn({ ...w, flags: { ...w.flags, ...msgs, ext_seen: fresh[fresh.length - 1].ts, ext_caught: (Number(w.flags.ext_caught) || 0) + caught } }, caught * 10, 'reward'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Old saves move to the new story once (XP and coins kept).
  useEffect(() => { if (initial.world.flags.story_v !== psRef.current.world.flags.story_v) saveWorld(psRef.current.world); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- engine lifecycle ----------
  useEffect(() => {
    const g = new Game(canvasRef.current!, {
      quality: settings.quality, avatar: player.avatar, playerName: player.name,
      onEvent: (e: GameEvent) => handleEvent.current(e),
    });
    const x = ext(g)!;
    x.onStandInteract = () => { if (uiRef.current.kind === 'play') setUi({ kind: 'stand' }); };
    g.onFlight = (e) => {
      const key = ({ takeoff: 'flyTakeoff', landed: 'flyLanded', hard: 'flyHard', low: 'flyLow', far: 'flyFar' } as const)[e];
      say(trS(key, lang));
      if (e === 'landed') { sfx.good(); reward(15, 0); } else if (e === 'takeoff') sfx.open();
    };
    x.onRideEvent = (e) => {
      const name = placeName(e.dest);
      if (e.type === 'arrived') {
        say(fmt(tr('arrivedAt', lang), { place: name })); setWaypoint(null); setRideFastState(false); sfx.good();
        if (ridesRef.current.arrived() && uiRef.current.kind === 'play') setUi({ kind: 'phone', app: 'ride' }); // receipt + rating
      }
      if (e.type === 'cancelled') { say(tr('rideCancelled', lang)); setRideFastState(false); ridesRef.current.cancelled(); }
      if (e.type === 'boarding') sfx.open();
    };
    gameRef.current = g; setGame(g);
    return () => { g.dispose(); gameRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { gameRef.current?.setQuality(settings.quality); }, [settings.quality]);
  useEffect(() => { gameRef.current?.setInputEnabled(ui.kind === 'play'); }, [ui]);
  useEffect(() => {
    if (!ready) return;
    // Two frames after the engine is ready the first view is on screen; then the curtain lifts.
    let a = 0, b = 0;
    a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setTimeout(() => setReveal('fading'), 250)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [ready]);
  useEffect(() => { if (reveal === 'fading') { const t = setTimeout(() => setReveal('done'), 700); return () => clearTimeout(t); } }, [reveal]);

  const placeName = (id: string) => gameRef.current?.locations[id]?.name ?? id.replace(/_/g, ' ');
  // Savaari rides: quotes, booking, plate check, pay on arrival (ui/phone/useRides.ts).
  const rides = useRides({
    lang, engine: () => gameRef.current as unknown as RideEngine | null, world: () => psRef.current.world,
    patchWorld: (fn) => patchWorld(fn), nowAbs: () => absMinutes(gameRef.current?.getClock() ?? { day: 1, minutes: 450 }),
    placeName, say: (text) => say(text), noRoute: () => say(tr('rideNone', lang)),
  });
  const ridesRef = useRef(rides); ridesRef.current = rides;

  // story -> world
  // School life (stream C): timetable chip, attendance, classes, bag, exams, licence. A story beat's objective wins.
  const school = useSchoolDay({
    game, world: ps.world, getWorld: () => psRef.current.world, uiKind: ui.kind, lang, playerName: player.name, storyKind: null,
    patchWorld, bump: (dm) => bumpMeters(dm), meters: () => metersRef.current, say: (t) => say(t),
    nudge: (npc, text) => setNudge({ key: Date.now(), npc, text }), show: (on) => setUi(on ? { kind: 'school' } : { kind: 'play' }),
    walkTo: (l) => walkTo(l), placeName, sfx,
  });
  const storyObjective = currentObjective(ps.progress, ps.world);
  const objective = storyObjective?.kind === 'beat' ? storyObjective : (school.objective ?? storyObjective);
  const target = waypoint ?? objective?.location ?? null;
  const objectivePos = useMemo(() => {
    if (!target || !game) return null;
    const l = game.locations[target];
    return l ? { x: l.x, z: l.z } : null;
  }, [target, game]);
  useEffect(() => {
    const g = gameRef.current; if (!g || !ready) return;
    g.setNpcLocations(npcLocations(ps.progress, ps.world));
    g.setNpcMarkers(npcMarkers(ps.progress, ps.world));
    g.setObjective(objectivePos);
    g.setFlags(ps.world.flags);
  }, [ps, ready, objectivePos]);

  // Energy below 30%: no sprint, and a groggy view.
  const groggy = meters.en < 30;
  useEffect(() => { ext(gameRef.current)?.setEnergy?.(meters.en / 100); }, [Math.round(meters.en / 5), ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // play-session heartbeat (for parents' well-being stats)
  useEffect(() => {
    const start = Date.now();
    const beat = () => backend.session(player.id, { start, end: Date.now() }).catch(() => {});
    const t = setInterval(beat, 60000);
    return () => { clearInterval(t); beat(); };
  }, [backend, player.id]);

  // ---------- game clock, phone, hooks, meters ----------
  const [clock, setClockState] = useState<Clock>(() => ({ day: Number(ps.world.flags.day ?? 1), minutes: Number(ps.world.flags.minute ?? 450) }));
  const savedClock = useRef(absMinutes(clock));
  const lastTick = useRef(absMinutes(clock));
  const nextGroupPing = useRef(absMinutes(clock) + 40);
  useEffect(() => { if (ready) gameRef.current?.setClock(clock.day, clock.minutes); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  /** A message arrived: buzz (unless the phone's wellbeing settings hold it) and nibble at focus. */
  const onPing = (family: boolean, minutes: number, text?: string) => {
    const r = WB.ping(psRef.current.world.flags, family, minutes);
    bumpMeters({ fo: r.dFocus });
    if (r.buzz) { sfx.open(); if (text) say(text); }
    else { const k = 'held:' + clock.day; setFlags({ [k]: Number(psRef.current.world.flags[k] ?? 0) + 1 }, false); }
  };
  /** Delivers every phone message whose moment has come. `at` overrides the arrival time (e.g. 2:47 AM while asleep). */
  const deliver = (opts: { forceNight?: boolean; at?: number } = {}) => {
    const g = gameRef.current; if (!g) return [];
    const { progress, world } = psRef.current;
    syncLive(world.flags);
    const due = dueScripts(progress, world.flags, g.getClock(), opts.forceNight);
    if (!due.length) return due;
    const at = opts.at ?? absMinutes(g.getClock());
    const patch: Record<string, number> = {};
    due.forEach((d, i) => { patch['pm:' + d.id] = at + i; });
    setFlags(patch);
    return due;
  };
  // Living situations: once per in-game day (after the first chapter), Saathi writes a fresh phone situation for this
  // player: their hardest skill, where they are, what they chose before. Scoring stays with the template.
  const liveAsked = useRef(-1);
  useEffect(() => {
    const { progress, world, recentEvents } = psRef.current;
    if (!ready || liveAsked.current === clock.day || world.flags[liveFlag(clock.day)] || !progress.some((p) => p.chapterId === 's01' && p.status === 'completed')) return;
    liveAsked.current = clock.day;
    const by: Record<string, number[]> = {};
    for (const e of recentEvents) if (e.skill !== 'wellbeing' || e.source === 'game') (by[e.skill] ??= []).push(e.quality);
    const weak = Object.entries(by).filter(([, q]) => q.length >= 3).map(([s, q]) => [s, q.reduce((a, b) => a + b, 0) / q.length] as const).sort((a, b) => a[1] - b[1])[0];
    const tpl = pickLive(clock.day, weak && weak[1] < 0.85 ? (weak[0] as SkillT) : null);
    const chosen = Object.keys(CHOICES).filter((c) => world.flags[choiceFlag(c)]);
    const place = (gameRef.current?.currentZone ?? 'home').replace(/_/g, ' ');
    void backend.live({ playerId: player.id, kind: tpl.kind, place, choices: chosen, day: clock.day, language: lang, ageBand: player.ageBand })
      .then((r) => setFlags({ [liveFlag(clock.day)]: JSON.stringify({ k: tpl.kind, s: r.sender, t: r.text, c: r.choices.map((c) => ({ id: c.id, l: c.label, f: c.feedback })) }) }))
      .catch(() => { liveAsked.current = -1; });
  }, [ready, clock.day]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Story hooks: schedule the next ones, deliver the ones that are due. */
  const runHooks = (nowAbs: number, buzz = true) => {
    const { progress, world } = psRef.current;
    const sched = hooksToSchedule(progress, world.flags);
    const patch: Record<string, number> = {};
    for (const s of sched) patch['hk:' + s.id] = nowAbs + (s.side ? rand(35, 55) : rand(20, 40));
    const due = dueHooks({ ...world.flags, ...patch }, nowAbs);
    due.forEach((id, i) => { patch['pm:hook_' + id] = nowAbs + i; });
    if (Object.keys(patch).length) setFlags(patch);
    if (due.length && buzz) {
      onPing(true, nowAbs % 1440, buzzText()); // story hooks always get through
      if (!psRef.current.world.flags.h_phone) setHint('phone');
    }
    return due;
  };

  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => {
      const g = gameRef.current; if (!g) return;
      const c = g.getClock();
      const now = absMinutes(c);
      setClockState((p) => (p.day === c.day && p.minutes === c.minutes ? p : c));
      // Ride state from the engine.
      const r = ext(g)?.ride;
      setRide((prev) => {
        if (!r) return prev ? null : prev;
        const v: RideView = { phase: r.phase, destName: placeName(r.dest), etaSec: r.etaSec, fast: rideFastRef.current };
        return prev && prev.phase === v.phase && Math.round(prev.etaSec) === Math.round(v.etaSec) && (prev.etaSec <= 0.05) === (v.etaSec <= 0.05) && prev.fast === v.fast && prev.destName === v.destName ? prev : v;
      });
      // Sunday morning: pocket money from Papa.
      const pocket = Wallet.pocketMoneyDue(psRef.current.world, c, lang);
      if (pocket) { saveWorld(pocket); sfx.good(); say(trp('pocketToast', lang)); }
      // The ride pulled up: the app asks the player to check the number plate.
      if (ridesRef.current.needsPlateCheck(r ? { phase: r.phase, etaSec: r.etaSec } : null) && uiRef.current.kind === 'play') setUi({ kind: 'phone', app: 'ride' });
      const flags = psRef.current.world.flags;
      // Meters follow the clock.
      const dt = now - lastTick.current; lastTick.current = now;
      if (dt > 0 && dt < 600) {
        const zone = g.currentZone;
        setMetersTo(WB.tick(metersRef.current, flags, dt, { minutes: c.minutes, outdoors: zone === 'town' }));
      }
      // Screen time while the phone is in the player's hand (real seconds at the game's pace).
      if (uiRef.current.kind === 'phone') { const k = WB.screenKey(c.day); setFlags({ [k]: Number(flags[k] ?? 0) + 0.5 }, false); }
      // Waypoint reached?
      stepEpisode(g.getPose());
      if (Gigs.activeGig(flags)) stepGig(g.getPose());
      else if (waypointRef.current) {
        const l = g.locations[waypointRef.current]; const p = g.getPose();
        if (l && Math.hypot(l.x - p.x, l.z - p.z) < 6) { say(fmt(tr('arrivedAt', lang), { place: l.name })); setWaypoint(null); }
      }
      if (hintRef.current === 'move') {
        const p = g.getPose(), s = spawnPose.current;
        if (!s) spawnPose.current = p; else if (Math.hypot(p.x - s.x, p.z - s.z) > 3) { setHint(null); setFlags({ h_move: true }); }
      }
      if (uiRef.current.kind !== 'play') return;
      // Messages and hooks.
      const arrived = deliver();
      if (arrived.length) onPing(arrived.some((a) => FAMILY_THREADS.has(a.thread)), c.minutes, buzzText());
      runHooks(now);
      // The class group never sleeps: ambient pings during the day nibble at focus.
      if (now >= nextGroupPing.current) {
        nextGroupPing.current = now + rand(35, 70);
        if (c.minutes > 7 * 60 && c.minutes < 23 * 60 + 30 && isDone(psRef.current.progress, BEATS()[1]?.id ?? 's02')) onPing(false, c.minutes, `Class 7 B 📚 · 💬 ${rand(3, 28)}`);
      }
      // Maa notices when the player is running on empty in the evening.
      if (metersRef.current.en < 35 && c.minutes >= 21 * 60 && !flags['ng_maa:' + c.day]) {
        setFlags({ ['ng_maa:' + c.day]: true }, false);
        setNudge({ key: Date.now(), npc: 'maa', text: tr('nudgeMaa', lang) });
      }
      if (Math.abs(now - savedClock.current) >= 20) { savedClock.current = now; setFlags({ day: c.day, minute: c.minutes }); }
    }, 1000);
    return () => clearInterval(t);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const rideFastRef = useRef(rideFast); rideFastRef.current = rideFast;
  const waypointRef = useRef(waypoint); waypointRef.current = waypoint;
  const hintRef = useRef(hint); hintRef.current = hint;
  const spawnPose = useRef<{ x: number; z: number } | null>(null);
  // Daytime messages arrive as soon as the story reaches them.
  useEffect(() => { if (ready && uiRef.current.kind === 'play' && deliver().length) say(buzzText()); }, [ready, ps.progress]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the opening: s01 plays by itself on the birthday morning ----------
  const opened = useRef(false);
  useEffect(() => {
    if (reveal !== 'done' || opened.current) return;
    opened.current = true;
    const first = BEATS()[0];
    if (first && pendingBeat(psRef.current.progress)?.id === first.id) {
      setTimeout(() => beginActivity({ kind: 'chapter', item: first }), 600);
    } else if (!psRef.current.world.flags.h_move) setHint('move');
  }, [reveal]); // eslint-disable-line react-hooks/exhaustive-deps
  // First-time hints.
  useEffect(() => { if (hint === 'move') { const t = setTimeout(() => { setHint(null); setFlags({ h_move: true }); }, 14000); return () => clearTimeout(t); } }, [hint]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (hint === 'talk' || hint === 'phone') { const t = setTimeout(() => setHint(null), 9000); return () => clearTimeout(t); } }, [hint]);
  useEffect(() => {
    if (focus?.kind === 'npc' && !psRef.current.world.flags.h_talk && ui.kind === 'play') { setHint('talk'); setFlags({ h_talk: true }); }
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps

  function sleepTillMorning() {
    setUi({ kind: 'sleep' });
    setTimeout(() => {
      const g = gameRef.current; if (!g) return;
      const c = g.getClock();
      const nextDay = c.minutes < 5 * 60 ? c.day : c.day + 1;
      const late = WB.lateNight(c.minutes);
      setMetersTo(WB.sleep(metersRef.current, c.minutes));
      const arrived = deliver({ forceNight: true, at: nextDay * 1440 + 2 * 60 + 47 });
      g.setClock(nextDay, 7 * 60);
      savedClock.current = absMinutes({ day: nextDay, minutes: 420 }); lastTick.current = savedClock.current;
      setFlags({ day: nextDay, minute: 420, ...Object.fromEntries(arrived.map((d, i) => ['pm:' + d.id, nextDay * 1440 + 167 + i])) });
      setClockState({ day: nextDay, minutes: 420 });
      say(late ? tr('groggy', lang) : `${fmt(tr('goodMorning', lang), { n: nextDay })} ${tr('freshMorning', lang)}`);
      if (arrived.length) { sfx.open(); setUi({ kind: 'phone', app: 'messages' }); } else setUi({ kind: 'play' });
    }, 2600);
  }

  function phoneAct(threadId: string, messageId: string, actionId: string) {
    const sc = scriptById(messageId);
    const ch = sc?.choices?.find((c) => c.id === actionId);
    if (!sc || !ch || psRef.current.world.flags['pa:' + messageId]) return;
    setFlags({ ['pa:' + messageId]: actionId });
    // Black Kite warnings: a wrong move can cost money and bring a follow-up message (content: PhoneChoice).
    if (ch.pay) patchWorld((w) => Wallet.deduct(w, ch.pay!, 'scam'));
    if (ch.then && psRef.current.world.flags['pm:' + ch.then] === undefined) {
      const at = absMinutes(gameRef.current?.getClock() ?? clock) + 1;
      setTimeout(() => { setFlags({ ['pm:' + ch.then]: at }); sfx.open(); }, 1400);
    }
    if (ch.good) sfx.good(); else sfx.bad();
    bumpMeters({ mo: ch.good ? 3 : -4 });
    if (sc.skill) postEvents([{
      id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: `phone:${sc.id}`, skill: sc.skill,
      outcome: ch.good ? 'correct' : 'incorrect', quality: ch.good ? 1 : 0, difficulty: 2, detail: `Phone (${threadId}): ${ch.label}`.slice(0, 300),
    }]);
  }

  // ---------- Reelz, wellbeing settings, rides, postcards, food ----------
  const reelzBlock = (): 'timer' | 'focus' | null => {
    const f = psRef.current.world.flags;
    if (f.dw_focus) return 'focus';
    const timer = Number(f.dw_timer ?? 0);
    return timer > 0 && Number(f[WB.reelzKey(clock.day)] ?? 0) >= timer ? 'timer' : null;
  };
  function onSwipe(reel: Reel) {
    const g = gameRef.current; if (!g) return;
    g.advanceClock(5);
    const c = g.getClock();
    setClockState(c);
    const f = psRef.current.world.flags;
    setMetersTo(WB.swipe(metersRef.current, f, reel.kind, c.minutes));
    lastTick.current = absMinutes(c);
    const sk = WB.screenKey(c.day), rk = WB.reelzKey(c.day);
    setFlags({ [sk]: Number(f[sk] ?? 0) + 5, [rk]: Number(f[rk] ?? 0) + 5 }, false);
    if ((c.minutes >= 22 * 60 + 30 || c.minutes < 5 * 60) && !f['ng_didi:' + c.day]) {
      setFlags({ ['ng_didi:' + c.day]: true }, false);
      setNudge({ key: Date.now(), npc: 'didi', text: tr('nudgeDidi', lang) });
    }
  }
  function setWellbeing(p: Partial<{ focus: boolean; bedtime: boolean; summary: boolean; timer: number; hide: boolean }>) {
    const patch: Record<string, boolean | number | null> = {};
    if (p.focus !== undefined) patch.dw_focus = p.focus || null;
    if (p.bedtime !== undefined) patch.dw_bed = p.bedtime || null;
    if (p.summary !== undefined) patch.dw_sum = p.summary || null;
    if (p.timer !== undefined) patch.dw_timer = p.timer || null;
    if (p.hide !== undefined) patch.ph_hide = p.hide;
    sfx.click();
    setFlags(patch);
  }
  /** Books a ride (pays on arrival). From the ride app the phone stays open to show the driver card. */
  function requestRide(loc: string, kind: Wallet.RideKind = 'auto', share = false, keepOpen = false) {
    if (!rides.book(loc, kind, share)) return false;
    setWaypoint(null);
    if (!keepOpen) setUi({ kind: 'play' });
    return true;
  }
  const setRideFast = (on: boolean) => { setRideFastState(on); ext(gameRef.current)?.setRideFast?.(on); };
  const cancelRide = () => { ext(gameRef.current)?.cancelRide?.(); setRideFastState(false); rides.cancelled(); };
  function walkTo(loc: string) {
    setWaypoint(loc);
    say(fmt(tr('waypointSet', lang), { place: placeName(loc) }));
    setUi({ kind: 'play' });
  }
  const landmarks = (): Landmark[] => {
    const x = ext(gameRef.current);
    return x?.world?.landmarks ?? x?.landmarks ?? [];
  };
  const filmedCount = () => Object.keys(psRef.current.world.flags).filter((k) => k.startsWith('pc:')).length;
  function filmPostcard(id: string) {
    const lm = landmarks().find((l) => l.id === id);
    const name = lm?.name ?? placeName(id);
    if (psRef.current.world.flags['pc:' + id]) { openDialogue([{ speaker: 'player', text: tr('postcardAgain', lang) }], undefined, () => setUi({ kind: 'play' })); return; }
    sfx.open();
    setUi({ kind: 'record', id, place: name });
  }
  function postcardDone(id: string, place: string) {
    setFlags({ ['pc:' + id]: clock.day });
    reward(15, 10);
    bumpMeters({ mo: 4 });
    sfx.good();
    say(fmt(tr('postcardSaved', lang), { place, n: filmedCount(), m: Math.max(POSTCARD_TOTAL, landmarks().length) }));
    setUi({ kind: 'play' });
  }
  function buyFood(id: WB.FoodId) {
    const f = WB.FOOD[id];
    if (!Wallet.canAfford(psRef.current.world, f.price)) { say(trp('foodBroke', lang)); return; }
    patchWorld((w) => Wallet.spend(w, f.price, 'food:' + id, absMinutes(clock)));
    bumpMeters({ en: f.en, mo: f.mo });
    sfx.good();
    say(fmt(tr('ate', lang), { food: tr(`food_${id}` as StrKey, lang) }));
    setUi({ kind: 'play' });
  }

  /** A job was done well: pay, move the clock on by the job's length, a little tired but proud. */
  function payJob(id: Wallet.JobId) {
    const g = gameRef.current; if (!g) return;
    const c = g.getClock();
    patchWorld((w) => Wallet.payJob(w, id, c.day, absMinutes(c)));
    g.advanceClock(Wallet.JOBS[id].minutes);
    const n = g.getClock();
    lastTick.current = absMinutes(n); setClockState(n);
    bumpMeters({ en: -6, mo: 5 });
  }

  // keyboard shortcuts for menus
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
      const kind = uiRef.current.kind;
      if (e.key === 'Escape') setUi((u) => (u.kind === 'play' ? { kind: 'pause' } : ['activity', 'dialogue', 'result', 'record', 'sleep', 'caseboard', 'award'].includes(u.kind) ? u : { kind: 'play' }));
      if ((e.key.toLowerCase() === 'm' || e.key.toLowerCase() === 'j') && kind === 'play') setUi({ kind: 'log' });
      if (e.key.toLowerCase() === 'p' && kind === 'play') { setUi({ kind: 'phone' }); if (hintRef.current === 'phone') setHint(null); setFlags({ h_phone: true }, false); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- events from the engine ----------
  const handleEvent = useRef<(e: GameEvent) => void>(() => {});
  handleEvent.current = (e: GameEvent) => {
    switch (e.type) {
      case 'ready': setReady(true); break;
      case 'focus': setFocus(e.target); break;
      case 'step': sfx.step(); break;
      case 'zone': {
        const key = ZONE_NAME[e.zone];
        if (key) setZoneToast({ key: Date.now(), text: tr(key, lang) });
        if (companionRef.current) setTimeout(() => sayFresh(companionRef.current!, `${NPCS.find((n) => n.id === companionRef.current)?.name ?? ''}: `, Town.friendLine(companionRef.current!, e.zone, psRef.current.world.flags)), 1800);
        if (e.zone !== 'datacenter' && dcToken) {
          const p = gameRef.current?.getPose();
          if (p && !(p.x < -44 && p.x > -62 && p.z > -12 && p.z < 4)) { lockDc(false); }
        }
        break;
      }
      case 'interact': interact(e.target); break;
    }
  };

  // Generative core: the script is only a brief. Saathi writes every spoken line fresh for today, in the player's
  // language, with what they chose before; facts, speakers and the fixed right answers stay as scripted.
  const sceneCache = useRef(new Map<string, string[]>());
  const sceneSeq = useRef(0);
  const writeScene = async (shown: DialogueLine[], wait = 4000): Promise<DialogueLine[]> => {
    if (!shown.length) return shown;
    const key = `${lang}|${clock.day}|${shown.map((l) => l.speaker + ':' + l.text).join('\n')}`;
    let words = sceneCache.current.get(key);
    if (!words) {
      const f = psRef.current.world.flags;
      const late = new Promise<null>((ok) => setTimeout(() => ok(null), wait));
      const r = await Promise.race([backend.scene({
        playerId: player.id, lines: shown.slice(0, 40).map((l) => ({ speaker: l.speaker, text: l.text })),
        place: (gameRef.current?.currentZone ?? 'home').replace(/_/g, ' '), day: clock.day, hour: Math.floor(clock.minutes / 60) % 24,
        choices: Object.keys(CHOICES).filter((c) => f[choiceFlag(c)]), language: lang, ageBand: player.ageBand,
      }).catch(() => null), late]);
      if (r?.source === 'ai') { words = r.lines; sceneCache.current.set(key, words); }
    }
    return words ? shown.map((l, i) => ({ ...l, text: words![i] ?? l.text })) : shown;
  };
  /** One generated line for the speech bubble (friends walking along, people in the crowd). */
  const sayFresh = (speaker: string, prefix: string, text: string) => {
    void writeScene([{ speaker, text }], 3000).then((ls) => say(prefix + ls[0].text));
  };
  const openDialogue = (lines: DialogueLine[], choices?: Choice[], onDone?: () => void, npc?: string) => {
    if (npc) gameRef.current?.faceNpc(npc, true);
    const shown = linesFor(lines, psRef.current.world.flags);
    const done = () => { if (npc) gameRef.current?.faceNpc(npc, false); onDone?.(); };
    const seq = ++sceneSeq.current;
    // A beat of "…" from the speaker while the words are written; never longer than a few seconds.
    if (shown.length) setUi({ kind: 'dialogue', lines: [{ speaker: shown[0].speaker, text: '…' }], onDone: () => {} });
    void writeScene(shown).then((ls) => { if (seq === sceneSeq.current) setUi({ kind: 'dialogue', lines: ls, choices, onDone: done }); });
  };
  const closeToPlay = (npc?: string) => { if (npc) gameRef.current?.faceNpc(npc, false); setUi({ kind: 'play' }); };

  /** Talking to the host of a beat: the intro flows straight into the moment on the device. */
  function beginActivity(a: Activity) {
    const npc = a.item.npc;
    const recalls = a.kind === 'chapter' ? (a.item.recalls ?? []).filter((c) => psRef.current.world.flags[choiceFlag(c)]) : [];
    const go = (pre: DialogueLine[]) => {
      const lines = [...pre, ...a.item.intro];
      if (!lines.length) { startActivity(a); return; }
      openDialogue(lines, undefined, () => startActivity(a), npc);
    };
    if (!recalls.length) { go([]); return; }
    // Saathi retells what you chose earlier (AI when there is a key, a built-in line otherwise; never waits long).
    const late = new Promise<null>((ok) => setTimeout(() => ok(null), 3000));
    Promise.race([backend.recap({ playerId: player.id, beat: a.item.id, choices: recalls, language: lang, ageBand: player.ageBand }).catch(() => null), late])
      .then((r) => go(r?.line ? [{ speaker: 'Saathi', text: r.line }] : []));
  }

  function idleTalk(id: string) {
    const { progress, world } = psRef.current;
    const npc = NPCS.find((n) => n.id === id);
    const lines: DialogueLine[] = [];
    if (id === 'papa' && world.flags.pc_infected) lines.push({ speaker: id, text: 'The study computer is showing a scary red screen. Can you help me fix it?' });
    else if (npc?.idle.length) lines.push({ speaker: id, text: npc.idle[Math.floor(Math.random() * npc.idle.length)] });
    // Some people point the player at a postcard spot they have not filmed yet.
    const unfilmed = landmarks().filter((l) => !world.flags['pc:' + l.id]);
    if (unfilmed.length && Math.random() < 0.35) lines.push({ speaker: id, text: fmt(tr('postcardHint', lang), { place: unfilmed[Math.floor(Math.random() * unfilmed.length)].name }) });
    if (!lines.length) lines.push({ speaker: id, text: '🙂' });
    // Time with friends lifts the mood (once an hour per friend).
    const now = absMinutes(clock);
    if ((FRIENDS.has(id) || FAMILY.has(id)) && Number(world.flags['tk:' + id] ?? -999) + 60 < now) { bumpMeters({ mo: 3 }); setFlags({ ['tk:' + id]: now }, false); }
    const choices: Choice[] = [];
    if (id === 'raju') choices.push({ label: `☕ ${tr('foodTitle', lang)}`, action: () => { gameRef.current?.faceNpc(id, false); setUi({ kind: 'food', vendor: npc?.name }); } });
    for (const r of npcReplays(id, progress).slice(-1)) choices.push({ label: tr('playAgain', lang), action: () => startActivity(r) });
    // Everyone in town can be asked a question in the child's own words (AI through the Saathi guard; built-in answers offline).
    if (FRIENDS.has(id)) choices.push(companion === id
      ? { label: `🏠 ${tr('sendHome', lang)}`, action: () => { setCompanion(null); closeToPlay(id); } }
      : { label: `👫 ${tr('walkWithMe', lang)}`, action: () => { setCompanion(id); sayFresh(id, `${npc?.name ?? id}: `, Town.friendLine(id, undefined, psRef.current.world.flags)); closeToPlay(id); } });
    if (npc) choices.push({ label: TEACHERS.has(id) ? tr('ask', lang) : `💬 ${tr('ask', lang)}`, action: () => { gameRef.current?.faceNpc(id, false); setUi({ kind: 'ask', npc: id }); } });
    if (npc) choices.push({ label: `👤 ${tr('about', lang)}`, kind: 'ghost', action: () => { gameRef.current?.faceNpc(id, false); setUi({ kind: 'person', npc: id }); } });
    gameRef.current?.wave(id);
    if (choices.length) choices.push({ label: tr('bye', lang), kind: 'ghost', action: () => closeToPlay(id) });
    openDialogue(lines, choices.length ? choices : undefined, () => setUi({ kind: 'play' }), id);
  }

  function interact(t: FocusTarget) {
    unlockAudio();
    const { progress, world } = psRef.current;
    if (t.kind === 'npc') {
      sfx.open();
      const id = t.id;
      if (id === 'kavach') {
        if (dcToken) { setUi({ kind: 'dc_dash' }); return; }
        openDialogue([{ speaker: 'kavach', text: 'Restricted area. Guardian verification is required at the door.' }], undefined, () => setUi({ kind: 'play' }), 'kavach');
        return;
      }
      const offer = npcOffer(id, progress, world);
      if (offer) { beginActivity(offer); return; }
      if (school.interact(t)) return;
      idleTalk(id);
      return;
    }
    // objects
    const oid = t.id;
    if (school.interact(t)) return;
    if (oid.startsWith('postcard_')) { filmPostcard(oid.slice('postcard_'.length)); return; }
    if (oid.startsWith('food_') || oid === 'chai_stall' || oid === 'food_stall') { sfx.open(); setUi({ kind: 'food' }); return; }
    if (oid === 'bike' || oid.startsWith('stand_')) return; // the engine handles mounting and the stand sheet
    if (oid.startsWith('job_') && Wallet.isJobId(oid.slice(4))) { sfx.open(); setUi({ kind: 'job', id: oid.slice(4) as Wallet.JobId }); return; }
    sfx.open();
    const sayObj = (label: string, ...text: string[]) => openDialogue(text.map((x) => ({ speaker: objectLabel(oid, label, lang), text: x })), undefined, () => setUi({ kind: 'play' }));
    switch (oid) {
      case 'home_computer': setUi({ kind: 'computer', owner: 'home' }); break;
      case 'lab_computer': setUi({ kind: 'computer', owner: 'lab' }); break;
      case 'cafe_pc': setUi({ kind: 'computer', owner: 'cafe' }); break;
      case 'dc_door':
        if (dcToken) { say(tr('dcDoorOpen', lang)); break; }
        setUi({ kind: 'dc_lock' }); break;
      case 'dc_console': setUi(dcToken ? { kind: 'dc_dash' } : { kind: 'dc_lock' }); break;
      case 'notice_board': sayObj('Notice board', 'CYBER FRAUD? Call 1930 immediately, or report at cybercrime.gov.in.', 'Feeling unsafe or upset? Childline: 1098. Ms. Lakshmi\'s door is always open in the teachers\' room.', 'DIGITAL YUVA UTSAV: "Show us your Palanpur". Best series screened at the Uttarayan Kite Festival, 14 January!'); break;
      case 'tv': sayObj('TV', 'Commentator: "...and India need 30 off 12 balls!" An ad flashes: "HeeraCoin: digital diamonds, 1% daily!" Papa looks up from his tea. Hmm.'); break;
      case 'fridge': sayObj('Fridge', 'Leftover birthday cake and a steel bowl of shrikhand with a note: "For after homework. – Maa"'); break;
      case 'router': sayObj('Wi-Fi router', world.flags.wifi_secured ? 'A strong password now protects the home Wi-Fi.' : 'A sticker on the router says: "Wi-Fi password: admin1234". Anyone who visits can read that.'); break;
      case 'bed': openDialogue([{ speaker: 'player', text: tr('sleepAsk', lang) }],
        [{ label: tr('sleepYes', lang) + ' 🌙', action: () => sleepTillMorning() }, { label: tr('notNow', lang), kind: 'ghost', action: () => setUi({ kind: 'play' }) }]); break;
      case 'my_desk': sayObj('My desk', `My desk in 7 B, by the window. Someone has carved "KABIR WAS HERE" into it.`); break;
      case 'complaint_desk': sayObj('Cyber crime complaint desk', 'A sign: "Lost money online? Call 1930 at once. Bring: screenshots, phone numbers, UPI IDs, transaction IDs, date and time."', 'Or file online at cybercrime.gov.in. Children can report with a parent. No fee is ever charged.'); break;
      case 'police_board': sayObj('Notice board', 'POLICE WILL NEVER: arrest you on a video call · ask you to keep it secret from family · ask for money to "clear your name". "Digital arrest" does not exist. Helpline 1930.'); break;
      case 'parcel_counter': sayObj('Parcel counter', 'A poster: "India Post does not send payment links by SMS or WhatsApp. Track parcels only on indiapost.gov.in."'); break;
      case 'atm': sayObj('ATM', 'Before using an ATM: wiggle the card slot, look for odd cameras, cover the keypad, and never accept "help" from strangers.'); break;
      case 'charging_kiosk': sayObj('Free phone charging kiosk', 'FREE CHARGING! Loose USB cables of unknown origin. A USB cable carries data as well as power. Your own charger or power bank is safer.'); break;
      case 'station_wifi': sayObj('Free Wi-Fi sign', '"Free_Station_WiFi, login with your email password." No real Wi-Fi needs your email password. Mobile data is safer.'); break;
      case 'library_shelf': setUi({ kind: 'log' }); break;
      case 'crowd:adult': if (startEncounter()) break; // fall through to a hello
      // eslint-disable-next-line no-fallthrough
      case 'crowd:kid': sayFresh(oid === 'crowd:kid' ? 'a child in the crowd' : 'a grown-up in the crowd', '💬 ', Town.crowdLine(oid === 'crowd:kid', clock.minutes, psRef.current.progress, psRef.current.world.flags)); break;
      default: say(objectLabel(oid, t.label, lang));
    }
  }

  // Overheard in town: near a crowd, now and then you catch what someone is saying (AI-written, fresh each time).
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      const g = gameRef.current;
      if (!g || uiRef.current.kind !== 'play' || g.peopleAround() < 3 || Math.random() < 0.4) return;
      const kid = Math.random() < 0.5;
      sayFresh(kid ? 'a child in the crowd' : 'a grown-up in the crowd', '👂 ', Town.crowdLine(kid, clock.minutes, psRef.current.progress, psRef.current.world.flags));
    }, 45000);
    return () => window.clearInterval(id);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- After the finale: a new AI-written episode every day, forever ----------
  const EP_PLACES = ['old_bazaar', 'food_street', 'temple', 'chaman_bagh', 'kirti_stambh', 'mithi_vav', 'heera_bazaar', 'mall', 'hospital', 'old_city_gate', 'ground', 'game_zone', 'airstrip', 'palace'];
  type Episode = { n: number; t: string; w: string; p: string; i: string[]; g: string; b: string; k: string; s: 'open' | 'done' };
  const episodeOf = (f: Record<string, unknown>, day: number): Episode | null => { try { return f['ep:' + day] ? JSON.parse(String(f['ep:' + day])) as Episode : null; } catch { return null; } };
  const epAsked = useRef(-1);
  useEffect(() => {
    const g = gameRef.current, f = psRef.current.world.flags;
    if (!ready || !g || !f.ending || epAsked.current === clock.day || f['ep:' + clock.day]) return;
    epAsked.current = clock.day;
    const places = EP_PLACES.filter((id) => g.locations[id]);
    const names = Object.fromEntries(places.map((id) => [g.locations[id].name, id]));
    const n = Number(f.ep_n ?? 0) + 1;
    const tpl = LIVE_TEMPLATES[(clock.day * 7 + n) % LIVE_TEMPLATES.length];
    const people = [...ENCOUNTER_PEOPLE, ...NPCS.filter((x) => FRIENDS.has(x.id) || FAMILY.has(x.id)).map((x) => x.name)].slice(0, 12);
    void backend.episode({
      playerId: player.id, n, kind: tpl.kind, people, places: Object.keys(names), past: String(f.ep_titles ?? '').split('|').filter(Boolean),
      choices: Object.keys(CHOICES).filter((c) => f[choiceFlag(c)]), language: lang, ageBand: player.ageBand,
    }).then((e) => {
      const ep: Episode = { n, t: e.title, w: e.who, p: names[e.place] ?? places[0], i: e.intro, g: e.good, b: e.bad, k: tpl.kind, s: 'open' };
      setFlags({ ['ep:' + clock.day]: JSON.stringify(ep), ep_n: n });
      setWaypoint(ep.p);
      setNudge({ key: Date.now(), npc: 'saathi', text: `📖 ${ep.t}: ${ep.w} needs you at ${placeName(ep.p)}!` });
    }).catch(() => { epAsked.current = -1; });
  }, [ready, clock.day, ps.world.flags.ending]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Reached the episode's place: the person tells the story, then the phone situation, then how it ends. */
  function stepEpisode(p: { x: number; z: number }) {
    const ep = episodeOf(psRef.current.world.flags, clock.day); const g = gameRef.current;
    if (!ep || ep.s !== 'open' || !g || uiRef.current.kind !== 'play') return;
    const l = g.locations[ep.p];
    if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 9) return;
    setFlags({ ['ep:' + clock.day]: JSON.stringify({ ...ep, s: 'done' }) }); setWaypoint(null);
    const tpl = liveTemplate(ep.k)!;
    const late = new Promise<null>((ok) => setTimeout(() => ok(null), 3500));
    void Promise.race([backend.live({ playerId: player.id, kind: tpl.kind, place: placeName(ep.p), choices: [], day: clock.day, language: lang, ageBand: player.ageBand }).catch(() => null), late]).then((r) => {
      const words = (id: string) => r?.choices.find((c) => c.id === id) ?? tpl.choices.find((c) => c.id === id)!;
      openDialogue([...ep.i.map((text) => ({ speaker: ep.w, text })), { speaker: ep.w, text: `📱 "${r?.text ?? tpl.text}"` }],
        tpl.choices.map((c) => ({ label: words(c.id).label, action: () => {
          postEvents([{ id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: `episode:${tpl.kind}`, skill: tpl.skill, outcome: c.good ? 'correct' : 'incorrect', quality: c.good ? 1 : 0, difficulty: 2, detail: `Episode ${ep.n}: ${words(c.id).label}`.slice(0, 300) }]);
          const titles = String(psRef.current.world.flags.ep_titles ?? '').split('|').filter(Boolean);
          patchWorld((w) => Wallet.earn({ ...w, xp: w.xp + (c.good ? 40 : 10), flags: { ...w.flags, ep_titles: [...titles, ep.t.replace(/\|/g, ' ')].slice(-6).join('|') } }, c.good ? 30 : 5, 'reward'));
          c.good ? sfx.fanfare() : sfx.bad();
          openDialogue([{ speaker: ep.w, text: words(c.id).feedback }, { speaker: ep.w, text: c.good ? ep.g : ep.b }]);
        } })), undefined);
    });
  }

  // Street encounters: once a day a grown-up in town stops the player with a real problem on their phone. Saathi writes
  // the message (the template decides what is safe); helping people is remembered and pays off at the award.
  function startEncounter(): boolean {
    const f = psRef.current.world.flags;
    if (f['enc:' + clock.day] || !isDone(psRef.current.progress, 's01')) return false;
    const who = ENCOUNTER_PEOPLE[clock.day % ENCOUNTER_PEOPLE.length];
    const tpl = liveTemplate(ENCOUNTER_KINDS[clock.day % ENCOUNTER_KINDS.length])!;
    setFlag('enc:' + clock.day, tpl.kind);
    const chosen = Object.keys(CHOICES).filter((c) => f[choiceFlag(c)]);
    const late = new Promise<null>((ok) => setTimeout(() => ok(null), 3500));
    void Promise.race([backend.live({ playerId: player.id, kind: tpl.kind, place: (gameRef.current?.currentZone ?? 'market').replace(/_/g, ' '), choices: chosen, day: clock.day, language: lang, ageBand: player.ageBand }).catch(() => null), late])
      .then((r) => {
        const text = r?.text ?? tpl.text;
        const words = (id: string) => r?.choices.find((c) => c.id === id) ?? tpl.choices.find((c) => c.id === id)!;
        openDialogue([
          { speaker: who, text: 'Beta, one minute! You children know phones. I got this. What should I do? 🙏' },
          { speaker: who, text: `📱 "${text}"` },
        ], tpl.choices.map((c) => ({ label: words(c.id).label, action: () => {
          const ok = c.good;
          postEvents([{ id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: `encounter:${tpl.kind}`, skill: tpl.skill, outcome: ok ? 'correct' : 'incorrect', quality: ok ? 1 : 0, difficulty: 2, detail: `Helped someone in town: ${words(c.id).label}`.slice(0, 300) }]);
          if (ok) {
            const names = String(psRef.current.world.flags.enc_names ?? '').split('|').filter(Boolean);
            patchWorld((w) => Wallet.earn({ ...w, flags: { ...w.flags, enc_helped: (Number(w.flags.enc_helped) || 0) + 1, enc_names: [...new Set([...names, who])].slice(-5).join('|') } }, 10, 'reward'));
            sfx.good();
          } else sfx.bad();
          openDialogue([{ speaker: who, text: ok ? `Oh! ${words(c.id).feedback} Thank you, beta! 🙏` : `Hmm... ${words(c.id).feedback}` }]);
        } })));
      });
    return true;
  }

  function startActivity(a: Activity) {
    gameRef.current?.faceNpc(a.item.npc, false);
    setUi({ kind: 'activity', activity: a });
  }

  async function finishActivity(a: Activity, r: RunResult) {
    const gained = await postEvents(r.events);
    // Chapter 1's phone setup: the lock-screen preview choice is the phone's real setting from now on.
    const pv = r.events.find((e) => /:preview$/.test(e.scenarioId));
    if (pv) setFlags({ ph_hide: pv.outcome === 'correct' });
    const prev = psRef.current.progress.find((p) => p.chapterId === a.item.id);
    const { score, stars, passed } = chapterResult(r.events);
    const np: ChapterProgress = {
      chapterId: a.item.id,
      status: passed || prev?.status === 'completed' ? 'completed' : 'in_progress',
      bestScore: Math.max(prev?.bestScore ?? 0, score),
      stars: Math.max(prev?.stars ?? 0, stars) as ChapterProgress['stars'],
      attempts: (prev?.attempts ?? 0) + 1,
      updatedAt: Date.now(),
    };
    backend.saveProgress(player.id, np).catch(() => say(tr('saveFail', lang)));
    gameRef.current?.advanceClock(45); // a moment like this takes about a school period
    lastTick.current = absMinutes(gameRef.current?.getClock() ?? clock);
    setProgress((p) => [...p.filter((x) => x.chapterId !== np.chapterId), np]);
    bumpMeters({ mo: passed ? (stars >= 3 ? 8 : 5) : -6 });
    if (a.kind === 'home' && a.item.failFlag) setFlag(a.item.failFlag, passed ? null : true);
    // The story remembers what you chose the first time through a beat.
    if (prev?.status !== 'completed' && r.choices?.length) setFlags(Object.fromEntries(r.choices.map((c) => [choiceFlag(c), true])));
    const npc = a.item.npc;
    const firstClear = passed && prev?.status !== 'completed';
    const outro = a.item.outro;
    const reactsFirst = passed && outro[0]?.speaker === npc;
    const line = !passed ? tr('reactBad', lang) : reactsFirst ? outro[0].text : tr(stars >= 3 ? 'reactGreat' : 'reactOk', lang);
    const rest = passed ? [...(reactsFirst ? outro.slice(1) : outro), ...(firstClear && a.kind === 'chapter' ? inPersonAfter(a.item.id) : [])] : [];
    // The award: the ending these choices earned, then Saathi's epilogue (AI with a built-in line; never waits long).
    const ending = firstClear && a.item.id === AWARD_BEAT ? endingFor(psRef.current.world.flags) : null;
    let ready: Promise<unknown> = Promise.resolve();
    if (ending) {
      setFlag('ending', ending.id);
      // Everyone you helped comes back for the big day.
      const helped = String(psRef.current.world.flags.enc_names ?? '').split('|').filter(Boolean).slice(-3);
      for (const n of helped) rest.push({ speaker: n, text: 'Remember me? You helped me with that phone message. I came to clap for you! 👏' });
      rest.push(...ending.lines);
      const chosen = Object.keys(CHOICES).filter((c) => psRef.current.world.flags[choiceFlag(c)]);
      const late = new Promise<null>((ok) => setTimeout(() => ok(null), 3000));
      ready = Promise.race([backend.recap({ playerId: player.id, beat: a.item.id, choices: chosen, ending: ending.id, language: lang, ageBand: player.ageBand }).catch(() => null), late])
        .then((r) => { rest.push({ speaker: 'Saathi', text: r?.line || ending.blurb }); });
    }
    const after = () => {
      setUi({ kind: 'play' });
      if (firstClear && a.item.id === CASE_FINALE) openCaseBoard();
      else if (firstClear && a.item.id === AWARD_BEAT) setUi({ kind: 'award' });
      else if (firstClear && !psRef.current.world.flags.h_phone) setHint('phone');
    };
    setUi({
      kind: 'result', npc, stars, xp: gained.xp, coins: gained.coins, line, passed,
      onDone: () => { void ready.then(() => (rest.length ? openDialogue(rest, undefined, after, npc) : after())); },
    });
  }

  /** Finale: the player names the person behind the mystery from the Case Board clues. */
  function accuse() {
    if (!SUSPECTS.length) return;
    const host = BEATS().find((c) => c.id === CASE_FINALE)?.npc ?? 'inspector';
    openDialogue([{ speaker: host, text: `${CASE_QUESTION} ${tr('caseAsk', lang)}` }],
      SUSPECTS.map((sus) => ({
        label: sus.name,
        action: () => sus.culprit
          ? openDialogue(REVEAL, undefined, () => { setFlags({ case_solved: true, 'gate:s22': true, ...Case.solveGateFlags('s22', absMinutes(clock)) }); setUi({ kind: 'play' }); }, host)
          : openDialogue([{ speaker: host, text: sus.hint }], undefined, accuse, host),
      })), undefined, host);
  }

  // ---------- the Case Board (state/caseboard.ts) ----------
  function openCaseBoard() { sfx.open(); setUi({ kind: 'caseboard' }); }
  /** Closing the board plays a gate's reveal once its last string is tied. */
  function closeCaseBoard() {
    const r = Case.pendingReveal(psRef.current.world.flags, psRef.current.progress);
    if (!r) { setUi({ kind: 'play' }); return; }
    setFlags({ ['gate:' + r.gate.beat]: true, ...(r.gate.beat === 's22' ? { case_solved: true } : {}) });
    openDialogue(r.lines, undefined, () => setUi({ kind: 'play' }));
  }
  function caseLinked(r: Extract<Case.LinkTry, { kind: 'new' }>) {
    setFlags({ ['cb:' + r.link.id]: absMinutes(gameRef.current?.getClock() ?? clock) });
    reward(10, 0);
    bumpMeters({ mo: 2 });
    if (r.gateOpened || r.members.length) sfx.good(); else sfx.click();
  }
  const caseGate = () => { const p = pendingBeat(psRef.current.progress, psRef.current.world.flags); return p ? Case.activeGate(p.id, psRef.current.world.flags) : null; };
  const townLocs = () => {
    const g = gameRef.current; if (!g) return undefined;
    return Object.fromEntries(Object.values(g.locations).filter((l) => l.zone === 'town').map((l) => [l.id, { x: l.x, z: l.z, zone: l.zone }]));
  };

  function lockDc(teleportOut = true) {
    setDcToken(null);
    const g = gameRef.current;
    if (g) {
      const p = g.getPose();
      if (teleportOut && p.x < -44 && p.x > -62 && p.z > -12 && p.z < 4) g.teleport(-42, -4, Math.PI / 2);
      g.setDcUnlocked(false);
    }
    setUi({ kind: 'play' });
  }

  const ctx: EngineCtx = {
    playerName: player.name,
    explain: async (g) => (await backend.explain({ playerId: player.id, skill: g.skill, scenario: g.scenario.slice(0, 600), choice: g.choice.slice(0, 200), correct: g.correct, language: lang })).text,
    write: async (lines) => (await writeScene(lines, 6000)).map((l) => l.text),
  };

  const sideCount = openHomeMissions(ps.progress, ps.world.flags).length;

  function phonePlaces(): PhonePlace[] {
    const g = gameRef.current; if (!g) return [];
    const p = g.getPose();
    const locs = Object.values(g.locations).filter((l) => l.zone !== 'datacenter' && !l.id.endsWith('_front'));
    const here = locs.reduce<{ id: string; d: number } | null>((best, l) => { const d = Math.hypot(l.x - p.x, l.z - p.z); return !best || d < best.d ? { id: l.id, d } : best; }, null);
    const zoneNow = g.currentZone;
    // An auto goes to every town place and to one gate per building (home, school).
    const GATE: Partial<Record<Zone, string>> = { home: 'living', school: 'reception' };
    return locs.map((l) => {
      const isHere = here?.id === l.id && (here?.d ?? 99) < 6;
      const gate = GATE[l.zone as Zone];
      const ride = l.zone === 'town' ? { name: l.name, here: isHere }
        : gate === l.id ? { name: tr(l.zone === 'home' ? 'home' : 'school', lang), here: zoneNow === l.zone } : undefined;
      return {
        id: l.id, name: l.name, area: l.zone === 'home' ? 'Home' : l.zone === 'school' ? 'School' : 'Town', unlocked: true, here: isHere, target: l.id === target,
        ride, auto: l.zone === 'town' ? !isHere : zoneNow !== l.zone,
      };
    });
  }
  function phoneContacts(): PhoneContact[] {
    const done = (id: string) => isDone(ps.progress, id);
    const c: PhoneContact[] = [
      { id: 'maa', name: 'Maa', role: 'Family', color: '#c2185b', tip: 'Beta, remember: no OTPs to anyone, no secrets from us, and show us anything strange. I\'m one call away.' },
      { id: 'papa', name: 'Papa', role: 'Family', color: '#2f6f8f', tip: 'If a call says it\'s from the bank, police or courier, hang up and call the number we already have. One minute, saves lakhs!' },
      { id: 'didi', name: 'Priya Didi', role: 'Family', color: '#7e57c2', tip: 'Board exams in two months and I\'m on Reelz. Don\'t be like me. Okay, be a little like me.' },
      { id: 'dadaji', name: 'Dadaji', role: 'Family', color: '#8d6e63', tip: 'Before I forward anything now, I ask: who wrote it, when, and why? You taught me that.' },
    ];
    if (done(BEATS()[1]?.id ?? 's02')) {
      c.push({ id: 'zoya', name: 'Zoya', role: 'Palanpur Diaries', color: '#e65100', tip: 'Light is best at the stepwell before 8. Bring the tripod. And snacks.' });
      c.push({ id: 'kabir', name: 'Kabir', role: 'Palanpur Diaries', color: '#1565c0', tip: 'Bro, I found a site with FREE diamonds— okay okay, I won\'t click it.' });
    }
    if (done('s14')) c.push({ id: 'kavita', name: 'Inspector Kavita', role: 'Cyber Cell', color: '#283593', tip: 'If anyone calling themselves police asks you for secrecy, an app, or money: hang up, tell your parents, call 1930.' });
    return c;
  }
  const unread = useMemo(() => unreadCount(ps.world.flags), [ps.world.flags]);
  const prevUnread = useRef(unread);
  useEffect(() => { if (unread > prevUnread.current) buzz(30); prevUnread.current = unread; }, [unread]);
  /** The phone's Gullak: balance, next pocket money, ledger, and the licence card once earned (flag lic_cycle). */
  function walletView() {
    const w = ps.world, pd = Wallet.nextPocketDay(w, clock.day);
    const lic = w.flags.lic_cycle;
    return {
      balance: Wallet.balance(w), pocketDay: pd, pocketInDays: pd - clock.day, ledger: Wallet.ledger(w),
      licence: lic ? { name: player.name, number: `GJ08 BL ${String(1000 + (player.id.split('').reduce((n, ch) => n + ch.charCodeAt(0), 0) % 9000)).padStart(4, '0')}`, issuedDay: typeof lic === 'number' ? lic : undefined } : null,
    };
  }

  const quit = () => { store.set({ route: 'profiles', player: null, playerState: null }); };
  const changeLang = async (l: Lang) => {
    try { const p = await backend.updatePlayer(player.id, { language: l }); store.set({ player: p, players: players.map((x) => (x.id === p.id ? p : x)) }); } catch { /* ignore */ }
  };
  const openPhone = (app?: PhoneApp, thread?: string) => { setUi({ kind: 'phone', app, thread }); if (hintRef.current === 'phone') setHint(null); setFlags({ h_phone: true }, false); };

  // Dev-only hook used by the end-to-end scripts (stripped from production builds).
  if (import.meta.env.DEV && game) {
    (window as unknown as { __sajag: unknown }).__sajag = {
      game,
      ui: () => uiRef.current.kind,
      open: (kind: 'pause' | 'log' | 'dc_lock' | 'play' | 'food' | 'stand') => setUi({ kind } as UI),
      ask: (npc: string) => setUi({ kind: 'ask', npc }),
      person: (npc: string) => setUi({ kind: 'person', npc }),
      computer: (owner: 'home' | 'lab' | 'cafe' = 'home') => setUi({ kind: 'computer', owner }),
      clock: (day: number, minutes: number) => { game.setClock(day, minutes); lastTick.current = absMinutes({ day, minutes }); },
      sleep: () => sleepTillMorning(),
      phone: (app?: PhoneApp, thread?: string) => openPhone(app, thread),
      reelz: () => openPhone('reelz'),
      journal: () => setUi({ kind: 'log' }),
      start: (id: string) => { const a = findActivity(id); if (a) startActivity(a); },
      talk: (id: string) => { const a = findActivity(id); if (a) beginActivity(a); else idleTalk(id); },
      interact: (id: string, kind: 'npc' | 'object' = 'object') => interact({ id, kind, label: id }),
      ride: (dest: string, kind: Wallet.RideKind = 'auto') => requestRide(dest, kind),
      job: (id: string) => { const j = id.replace(/^job_/, ''); if (Wallet.isJobId(j)) setUi({ kind: 'job', id: j }); },
      money: (n: number) => saveWorld({ ...psRef.current.world, coins: n }),
      walk: (loc: string) => walkTo(loc),
      postcard: (id: string) => filmPostcard(id),
      stats: () => ({
        meters: metersRef.current, ui: uiRef.current.kind, clock: gameRef.current?.getClock(), objective: currentObjective(psRef.current.progress, psRef.current.world),
        ride: ext(gameRef.current)?.ride ?? null, waypoint: waypointRef.current, xp: psRef.current.world.xp, coins: psRef.current.world.coins,
        flags: psRef.current.world.flags, progress: psRef.current.progress.map((p) => `${p.chapterId}:${p.status}:${p.stars}`),
      }),
      meters: (m: Partial<WB.Meters>) => setMetersTo({ ...metersRef.current, ...m }),
      hooks: () => runHooks(absMinutes(gameRef.current!.getClock()) + 999),
      say,
      accuse: () => accuse(),
      caseboard: () => openCaseBoard(),
      link: (a: string, b: string) => { const r = Case.tryLink(a, b, psRef.current.world.flags); if (r.kind === 'new') caseLinked(r); return r; },
      award: () => setUi({ kind: 'award' }),
      safecity: () => safeCity(psRef.current.progress, psRef.current.world.flags),
      complete: (ids: string[]) => setProgress((p) => [...p.filter((x) => !ids.includes(x.chapterId)), ...ids.map((chapterId) => ({ chapterId, status: 'completed' as const, bestScore: 90, stars: 3 as const, attempts: 1, updatedAt: Date.now() }))]),
      flags: (f: Record<string, boolean | number | string>) => saveWorld({ ...psRef.current.world, flags: { ...psRef.current.world.flags, ...f } }),
      inject: (beats: Chapter[], sides: HomeMission[]) => { injectContent(beats, sides); setContentTick((n) => n + 1); setPs((p) => ({ ...p })); },
      ...school.dev,
    };
  }

  const channel = () => {
    const lms = landmarks();
    const pcs = lms.length ? lms.map((l) => ({ id: l.id, name: l.name, filmed: !!ps.world.flags['pc:' + l.id] }))
      : Array.from({ length: POSTCARD_TOTAL }, (_, i) => ({ id: 'lm' + i, name: '?', filmed: false }));
    const ch = channelSubscribers(ps.progress, pcs.filter((p) => p.filmed).length);
    return { subs: ch.subs + Saathi.episodeSubsTotal(ps.world.flags), stage: ch.stage, postcards: pcs };
  };

  // ---------- Saathi: message checks, the message box, reply tasks, Story Studio ----------
  const gameEvents = (evs: Omit<AssessmentEvent, 'id' | 'playerId' | 'ts' | 'source'>[]) =>
    postEvents(evs.map((e) => ({ ...e, id: uid(), playerId: player.id, ts: Date.now(), source: 'game' as const })));
  const nowAbs = () => absMinutes(gameRef.current?.getClock() ?? clock);
  const saathi: PhoneSaathi = {
    check: async (_threadId, messageId, text, known) => {
      const r = await backend.check({ playerId: player.id, text, from: 'them', known, language: lang, ageBand: player.ageBand });
      if (!psRef.current.world.flags['ck:' + messageId]) {
        const ev = Saathi.checkEvent(messageId, r.verdict, r.flags.map((f) => f.kind));
        if (ev) { setFlags({ ['ck:' + messageId]: true }); void gameEvents([ev]); }
      }
      return r;
    },
    draft: (text) => backend.check({ playerId: player.id, text, from: 'me', known: true, language: lang, ageBand: player.ageBand }),
    rewrite: (text) => backend.rewrite({ playerId: player.id, text, language: lang, ageBand: player.ageBand }),
    worry: () => {
      // A signal for parents, not a decision: no reward, never the words.
      backend.postEvents(player.id, [{ id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: 'signal:worry', skill: 'wellbeing', outcome: 'partial', quality: 0.5, difficulty: 1, detail: 'Saathi noticed worry in something the player wrote' }]).catch(() => {});
    },
    feel: async (mood, text) => {
      const r = await backend.feel({ playerId: player.id, mood, text: text || undefined, language: lang, ageBand: player.ageBand });
      // Low or worried (or crisis words) is a signal for parents: the mood label only, never the words.
      if (r.crisis || mood === 'low' || mood === 'worried') {
        backend.postEvents(player.id, [{ id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: 'signal:worry', skill: 'wellbeing', outcome: 'partial', quality: 0.5, difficulty: 1, detail: `Feelings check-in: ${r.crisis ? 'needs support' : mood}` }]).catch(() => {});
      }
      return r;
    },
    send: (threadId, text, how, taskId) => {
      const at = nowAbs();
      const patch: Record<string, string | boolean> = { ...messageFlag(uid(), threadId, text, at, true) };
      const graded = taskId && psRef.current.world.flags['pw:' + taskId] === undefined ? Saathi.gradeTask(taskId, text) : null;
      if (graded) Object.assign(patch, graded.flag);
      setFlags(patch);
      const evs = [...Saathi.sendEvents(how), ...(graded ? [graded.ev] : [])];
      if (evs.length) void gameEvents(evs);
      sfx.click();
      if (graded) { if (graded.ok) sfx.good(); else sfx.bad(); }
      bumpMeters({ mo: Saathi.moodFor(how, graded?.ok) });
      const reply = Saathi.replyFor(threadId, text, how, graded && taskId ? { id: taskId, ok: graded.ok } : undefined);
      if (reply) {
        setTimeout(() => {
          // If the phone is open on this chat, the reply arrives already read.
          const t = buildThreads(psRef.current.world.flags).find((x) => x.id === threadId);
          const read = t && uiRef.current.kind === 'phone' ? { ['pr:' + threadId]: t.messages.length + 1 } : {};
          setFlags({ ...messageFlag(uid(), threadId, reply, nowAbs() + 1), ...read });
          sfx.open();
        }, 1500 + Math.random() * 1200);
      }
    },
  };
  // Palanpur Live: news from the player's own story, and the daily real-or-fake adverts.
  const adsToday = adsForDay(clock.day);
  // ---------- Bazaar (things you buy and keep) and Gigs (deliveries around town) ----------
  const bazaar: PhoneBazaar = {
    flags: ps.world.flags, coins: Wallet.balance(ps.world), day: clock.day,
    buy: (id) => {
      const r = Shop.buy(psRef.current.world, id, absMinutes(clock));
      if (!r.ok) { sfx.bad(); return; }
      saveWorld(r.world); sfx.fanfare();
      sayFresh('Saathi', '🛍️ ', `You bought the ${trp(`it_${id}` as 'it_car', 'en')}! It is yours to keep.`);
    },
    bring: (id) => {
      const g = gameRef.current; if (!g) return;
      setUi({ kind: 'play' });
      if (!g.rentVehicle(id as 'ecycle' | 'scooter' | 'car')) say(trp('bzOutside', lang));
    },
    park: () => { gameRef.current?.endRental(); setUi({ kind: 'play' }); },
    use: (id) => {
      const it = Shop.item(id); if (!it?.use) return;
      bumpMeters(it.use); setFlag('use:' + id, clock.day); sfx.good();
      sayFresh('Saathi', `${it.emoji} `, `You spend a happy little while with your ${trp(`it_${id}` as 'it_car', 'en')}.`);
    },
  };
  const gigOffers = useMemo(() => (game ? Gigs.offers(clock.day, clock.minutes, game.locations) : []),
    [game, clock.day, Math.floor(clock.minutes / 60)]); // eslint-disable-line react-hooks/exhaustive-deps
  const gigs: PhoneGigs = {
    flags: ps.world.flags, offers: gigOffers, active: Gigs.activeGig(ps.world.flags), placeName,
    take: (gig) => {
      if (Gigs.gigBlocked(gig, psRef.current.world.flags)) return;
      setFlags(Gigs.gigFlag(gig)); setWaypoint(gig.stops[0]); setUi({ kind: 'play' }); sfx.open();
      say(`${Gigs.GIGS[gig.k].emoji} ${fmt(trp('gigPick', lang), { place: placeName(gig.stops[0]) })}`);
    },
    cancel: () => { setFlags(Gigs.gigFlag(null)); setWaypoint(null); },
  };
  /** A gig in progress: reaching each stop moves it on; the last one pays (and tips the quick). */
  function stepGig(p: { x: number; z: number }) {
    const gig = Gigs.activeGig(psRef.current.world.flags); const g = gameRef.current;
    if (!gig || !g) return;
    const l = g.locations[gig.stops[gig.next]];
    if (!l || Math.hypot(l.x - p.x, l.z - p.z) > Gigs.radiusOf(gig)) return;
    const next = gig.next + 1;
    sfx.good();
    if (next < gig.stops.length) {
      const moved = { ...gig, next, t0: gig.t0 ?? Date.now() };
      setFlags(Gigs.gigFlag(moved), false); setWaypoint(gig.stops[next]);
      if (gig.next === 0) sayFresh('a customer', `${gig.who}: `, `Here it is, please take it to ${placeName(gig.stops[gig.stops.length - 1])}. Quickly, beta!`);
      else say(`${Gigs.GIGS[gig.k].emoji} ${fmt(trp('gigDrop', lang), { place: placeName(gig.stops[next]) })}`);
      return;
    }
    const tip = Gigs.tipFor(gig, Date.now());
    patchWorld((w) => { const e = Wallet.earn(w, gig.pay + tip, 'gig:' + gig.k, absMinutes(clock)); const { gig: _g, ...rest } = e.flags; return { ...e, flags: { ...rest, gigs_done: Number(w.flags.gigs_done ?? 0) + 1 } }; });
    setWaypoint(null); bumpMeters({ en: -4, mo: 5 }); sfx.fanfare();
    sayFresh('a happy customer', `${gig.who}: `, tip ? `So fast! Thank you, here is ₹${gig.pay} and a ₹${tip} tip.` : `Thank you! Here is your ₹${gig.pay}.`);
  }

  const town: PhoneTown = {
    news: townNews(ps.progress, ps.world.flags, clock.day),
    ads: adsToday,
    answered: Object.fromEntries(adsToday.filter((a) => ps.world.flags[`ad:${clock.day}:${a.id}`] !== undefined).map((a) => [a.id, ps.world.flags[`ad:${clock.day}:${a.id}`] === 'fake'])),
    answer: (ad, saidFake) => {
      const key = `ad:${clock.day}:${ad.id}`;
      if (psRef.current.world.flags[key] !== undefined) return;
      const ok = saidFake === ad.fake;
      setFlag(key, saidFake ? 'fake' : 'real');
      if (ok) { sfx.good(); patchWorld((w) => Wallet.earn(w, 5, 'reward')); } else sfx.bad();
      postEvents([{ id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: `ad:${ad.id}`, skill: ad.skill, outcome: ok ? 'correct' : 'incorrect', quality: ok ? 1 : 0, difficulty: 1, detail: `Town advert: said ${saidFake ? 'fake' : 'real'}` }]);
    },
    check: (text) => backend.check({ playerId: player.id, text, from: 'them', known: false, language: lang, ageBand: player.ageBand }),
  };

  const studio: PhoneStudio = {
    canPost: Saathi.canPostEpisode(ps.world.flags, clock.day),
    episodes: Saathi.episodes(ps.world.flags).map((e) => ({ id: e.id, title: e.title, good: e.good })),
    make: (topic, setting) => backend.story({ playerId: player.id, topic, setting, seed: Math.floor(Math.random() * 1e6), language: lang, ageBand: player.ageBand }),
    post: (story, topic, _source, picked) => {
      const good = !!story.choice.options[picked]?.good;
      const at = nowAbs();
      setFlags({
        ['ep:' + uid()]: JSON.stringify({ t: story.title.slice(0, 80), k: topic, g: good ? 1 : 0, d: clock.day }),
        ...messageFlag(uid(), 'crew', Saathi.episodeCrewMessage(story.title.slice(0, 60), good), at + 2),
      });
      void gameEvents([Saathi.episodeEvent(topic, good, story.title)]);
      if (good) sfx.good();
      bumpMeters({ mo: good ? 4 : 1 });
      return Saathi.episodeSubs(good);
    },
  };
  const promptLabel = (f: FocusTarget) => {
    if (f.kind === 'npc') return `${tr('talk', lang)}: ${f.label.replace(/ \(.*\)/, '')}`;
    if (f.id.startsWith('postcard_')) return ps.world.flags['pc:' + f.id.slice(9)] ? `✓ ${f.label}` : `🎥 ${tr('filmPostcard', lang)}`;
    if (f.id === 'bike') return `${({ scooter: '🛵', car: '🚗' } as Record<string, string>)[gameRef.current?.bikeKind ?? ''] ?? '🚲'} ${f.label || tr('rideBike', lang)}`;
    if (f.id.startsWith('stand')) return `🛺 ${f.label || tr('bookAuto', lang)}`;
    if (f.id.startsWith('food_')) return `☕ ${f.label}`;
    if (f.id.startsWith('job_') && Wallet.isJobId(f.id.slice(4))) return `💼 ${fmt(trp('jobPrompt', lang), { title: trp(`job_${f.id.slice(4)}_title` as 'job_kirana_title', lang) })}`;
    return objectLabel(f.id, f.label, lang);
  };
  const bedtimeGrey = !!ps.world.flags.dw_bed && (clock.minutes >= 22 * 60 || clock.minutes < 6 * 60);
  const today = clock.day;
  const hintText = hint === 'move' ? tr(isTouch ? 'hintMoveTouch' : 'hintMove', lang) : hint === 'phone' ? tr(isTouch ? 'hintPhoneTouch' : 'hintPhone', lang) : hint === 'talk' ? tr(isTouch ? 'hintTalkTouch' : 'hintTalk', lang) : '';
  const objText = objective ? objective.text : tr('objFree', lang);

  return (
    <div className={'game' + (groggy ? ' groggy' : '') + (ride && ride.phase === 'riding' ? ' riding' : '')}>
      <canvas ref={canvasRef} className="view" onPointerDown={() => unlockAudio()} />
      {reveal !== 'done' && <Loading lang={lang} leaving={reveal === 'fading'} />}
      {reveal !== 'loading' && (
        <div className={'hud' + (panelOpen || ui.kind === 'record' ? ' hidden' : '') + (ui.kind === 'dialogue' || ui.kind === 'result' ? ' talking' : '')} aria-hidden={panelOpen}>
          <div className="hud-top">
            <div className="hud-left">
              <button type="button" className={'objective' + (objective?.kind === 'side' ? ' side' : '') + (objective ? '' : ' free')} onClick={() => setUi({ kind: 'log' })} aria-label={`${tr('journal', lang)}: ${objText}`}>
                <span className="obj-kite" aria-hidden="true" />
                <span className="obj-body">
                  {objective?.kind === 'side' && <span className="obj-tag">{tr('sideStory', lang)}</span>}
                  <span className="txt">{waypoint && waypoint !== objective?.location ? fmt(tr('waypointSet', lang), { place: placeName(waypoint) }) : objText}</span>
                  {sideCount > 0 && objective?.kind !== 'side' && <span className="side-count">{sideCount === 1 ? tr('sideMission1', lang) : fmt(tr('sideMissionN', lang), { n: sideCount })}</span>}
                </span>
              </button>
              <MeterChip m={meters} lang={lang} />
              <FlightHud game={gameRef} lang={lang} />
              {companion && (
                <div className="companion-chip">
                  <span>👫 {fmt(tr('withYou', lang), { name: companionName })}</span>
                  <button type="button" className="btn small ghost" onClick={() => setCompanion(null)}>{tr('sendHome', lang)}</button>
                </div>
              )}
              {school.chip}
            </div>
            <div style={{ flex: 1 }} />
            <div className={'clock-chip' + (clock.minutes >= 19 * 60 || clock.minutes < 6 * 60 ? ' night' : '')} role="timer" aria-label={`${fmt(tr('dayN', lang), { n: clock.day })}, ${clockText(clock.minutes)}`}>
              <SkyDial minutes={clock.minutes} />
              <span className="when"><b>{clockText(clock.minutes)}</b><small>{dateText(clock.day, lang)}</small></span>
              <span className="purse"><span title={tr('xp', lang)}>★{ps.world.xp}</span><span title={trp('rupees', lang)}>₹{ps.world.coins}</span></span>
            </div>
            <button className={'icon-btn phone-btn' + (unread ? ' ringing' : '')} aria-label={`${tr('phoneBtn', lang)}${unread ? ` (${unread})` : ''}`} onClick={() => openPhone()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></svg>
              {unread > 0 && <span className="badge">{unread}</span>}
            </button>
            <button className="icon-btn" aria-label={`${tr('journalBtn', lang)}${sideCount ? ` (${sideCount})` : ''}`} onClick={() => setUi({ kind: 'log' })}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 4.5h11.5a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z" /><path d="M5 17.5a2 2 0 0 1 2-2h11.5M9 8.5h6M9 11.5h4" /></svg>
              {sideCount > 0 && <span className="badge">{sideCount}</span>}
            </button>
            <button className="icon-btn" aria-label={tr('settings', lang)} title={tr('settings', lang)} onClick={() => setUi({ kind: 'pause' })}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.6M12 18.6v2.6M4.6 4.6l1.9 1.9M17.5 17.5l1.9 1.9M2.8 12h2.6M18.6 12h2.6M4.6 19.4l1.9-1.9M17.5 6.5l1.9-1.9" /></svg>
            </button>
          </div>
          <Minimap game={game} objective={objectivePos} />
          {zoneToast && <div className="zone-toast" key={'z' + zoneToast.key}>{tr('entering', lang)}<b>{zoneToast.text}</b></div>}
          {toast && <div className="toast" key={'t' + toast.key}>{toast.text}</div>}
          {nudge && <Nudge key={nudge.key} npc={nudge.npc} text={nudge.text} onClose={() => setNudge(null)} />}
          {ride && <RideBanner ride={ride} lang={lang} onFast={setRideFast} onCancel={cancelRide} />}
          {ui.kind === 'play' && focus && !ride && (
            <button className="prompt" onClick={() => gameRef.current?.interact()}>
              <kbd>{isTouch ? tr('tap', lang) : 'E'}</kbd>{promptLabel(focus)}
            </button>
          )}
          {ui.kind === 'play' && hint && hintText && <Hint text={hintText} />}
          {ui.kind === 'play' && isTouch && !(ride && ride.phase === 'riding') && (
            <>
              <Joystick onMove={(x, y) => gameRef.current?.setJoystick(x, y)} />
              {/* buttons change with what you're doing: walking, on a vehicle, flying */}
              <div className="touch-btns" data-mode={moveMode}>
                {moveMode === 'walk' && <>
                  <button {...hold('shift')}>{tr('run', lang)}</button>
                  <button onClick={() => gameRef.current?.jump()}>{tr('jump', lang)}</button>
                </>}
                {moveMode === 'ride' && <button {...hold('s')}>{tr('brake', lang)}</button>}
                {moveMode === 'fly' && <>
                  <button {...hold('s')}>{tr('slow', lang)}</button>
                  <button {...hold('arrowdown')}>▼</button>
                  <button {...hold(' ')}>▲</button>
                </>}
                <button className="main" onClick={() => { buzz(); gameRef.current?.interact(); }}>{tr('use', lang)}</button>
              </div>
            </>
          )}
          {isTouch && deviceKindNow === 'phone' && !rotateOk && (
            <div className="rotate-hint" role="note">
              <span aria-hidden="true">📱↻</span><p>{tr('rotateHint', lang)}</p>
              <button type="button" className="btn small" onClick={() => setRotateOk(true)}>{tr('ok', lang)}</button>
            </div>
          )}
        </div>
      )}

      {ui.kind === 'dialogue' && <DialogueBox key={ui.lines.map((l) => l.text).join('|').slice(0, 200) + (ui.choices?.length ?? 0)} lines={ui.lines} choices={ui.choices} playerName={player.name} onDone={() => { const d = ui.onDone; setUi({ kind: 'play' }); d?.(); }} />}
      {ui.kind === 'activity' && (
        <ChallengeRunner activity={ui.activity} playerId={player.id} lang={lang} ctx={ctx} clock={clockText(clock.minutes).replace(/ [AP]M/, '')}
          onQuit={() => closeToPlay(ui.activity.item.npc)}
          onFinish={(r) => finishActivity(ui.activity, r)} />
      )}
      {ui.kind === 'result' && <ResultMoment npc={ui.npc} stars={ui.stars} xp={ui.xp} coins={ui.coins} line={ui.line} passed={ui.passed} lang={lang} touch={isTouch} onDone={ui.onDone} />}
      {ui.kind === 'record' && <Recorder place={ui.place} lang={lang} onDone={() => postcardDone(ui.id, ui.place)} />}
      {ui.kind === 'computer' && (
        <Computer lang={lang} onClose={() => setUi({ kind: 'play' })} onEvents={postEvents} progress={ps.progress} infected={!!ps.world.flags.pc_infected && ui.owner === 'home'} ctx={ctx} playerId={player.id} owner={tr(ui.owner === 'home' ? 'computerHome' : ui.owner === 'cafe' ? 'computerCafe' : 'computerLab', lang)} clock={clock} />
      )}
      {ui.kind === 'dc_lock' && (
        <DataCenterLock backend={backend} lang={lang} vaultConfigured={account.vaultConfigured} biometric={backend.mode === 'server' && account.biometricConfigured && backend.biometricAvailable()}
          onClose={() => setUi({ kind: 'play' })}
          onUnlocked={(token) => { setDcToken(token); gameRef.current?.setDcUnlocked(true); setUi({ kind: 'dc_dash' }); }} />
      )}
      {ui.kind === 'dc_dash' && dcToken && (
        <DataCenterDashboard backend={backend} token={dcToken} players={players} lang={lang} biometricConfigured={account.biometricConfigured}
          onLock={() => lockDc(true)} onBiometricAdded={() => store.set({ account: { ...account, biometricConfigured: true } })} />
      )}
      {ui.kind === 'phone' && (
        <Phone lang={lang} playerName={player.name} clock={clock} threads={buildThreads(ps.world.flags)} places={phonePlaces()} contacts={phoneContacts()}
          caseBoard={<CaseBoardTeaser lang={lang} progress={ps.progress} flags={ps.world.flags} onOpen={openCaseBoard} />}
          onOpenCaseBoard={openCaseBoard}
          mapExtra={<SafeCityPanel lang={lang} progress={ps.progress} flags={ps.world.flags} locations={townLocs()} onWalk={walkTo} compact />}
          startApp={ui.app} startThread={ui.thread} startRideDest={ui.rideDest} grey={bedtimeGrey}
          wellbeing={{
            screenMin: Number(ps.world.flags[WB.screenKey(today)] ?? 0), reelzMin: Number(ps.world.flags[WB.reelzKey(today)] ?? 0),
            focus: !!ps.world.flags.dw_focus, bedtime: !!ps.world.flags.dw_bed, summary: !!ps.world.flags.dw_sum, timer: Number(ps.world.flags.dw_timer ?? 0),
            held: Number(ps.world.flags['held:' + today] ?? 0),
          }}
          ride={rides.view(ride)} channel={channel()} reelzBlock={reelzBlock()}
          saathi={saathi} studio={studio} town={town} bazaar={bazaar} gigs={gigs} hidePreviews={!!ps.world.flags.ph_hide}
          wallet={walletView()}
          rideApp={{
            night: clock.minutes >= 21 * 60 || clock.minutes < 5 * 60, quote: rides.quote, recent: rides.recent(), receipt: rides.receipt,
            onBook: (id, kind, share) => requestRide(id, kind, share, true), onShare: rides.share, onPlate: rides.plate, onRate: rides.rate, onReceiptDone: rides.clearReceipt,
          }}
          onOpenThread={(id) => { const t = buildThreads(psRef.current.world.flags).find((x) => x.id === id); if (t?.unread) setFlag('pr:' + id, t.messages.length); }}
          onAct={phoneAct}
          onWalk={walkTo}
          onRequestRide={(id) => { requestRide(id); }}
          onRideFast={setRideFast}
          onCancelRide={cancelRide}
          onSwipe={onSwipe}
          onWellbeing={setWellbeing}
          onClose={() => setUi({ kind: 'play' })} />
      )}
      {ui.kind === 'job' && (
        <JobRunner id={ui.id} lang={lang} minutes={clock.minutes} doneToday={Wallet.jobDoneToday(ps.world, ui.id, clock.day)}
          onPaid={() => payJob(ui.id)} onClose={() => setUi({ kind: 'play' })} />
      )}
      {school.overlay}
      {ui.kind === 'sleep' && <div className="sleep-veil" role="status"><p>{tr('nightAt', lang)}</p></div>}
      {ui.kind === 'pause' && <PauseMenu lang={lang} onResume={() => setUi({ kind: 'play' })} onQuit={quit} onLang={changeLang} onFamily={() => store.set({ route: 'settings', player: null, playerState: null })} />}
      {ui.kind === 'log' && (
        <Journal lang={lang} progress={ps.progress} world={ps.world} placeName={placeName}
          school={{ day: clock.day, minute: clock.minutes, playerName: player.name, onTimetable: () => school.openTimetable() }}
          onWalk={walkTo} onRide={(l) => { requestRide(l); }} canRide={(l) => !!phonePlaces().find((p) => p.id === l)?.auto} onReplay={(a) => startActivity(a)}
          onCase={openCaseBoard} onClose={() => setUi({ kind: 'play' })} />
      )}
      {ui.kind === 'caseboard' && (
        <CaseBoard lang={lang} progress={ps.progress} flags={ps.world.flags} gate={caseGate()} locations={townLocs()}
          onLink={caseLinked} onWrong={() => { sfx.bad(); setFlags({ cbw: Number(psRef.current.world.flags.cbw ?? 0) + 1 }, false); }}
          onSeen={(n) => setFlags({ cbseen: n }, false)} onWalk={walkTo} onClose={closeCaseBoard} />
      )}
      {ui.kind === 'award' && (
        <AwardScreen lang={lang} name={player.name} ending={ps.world.flags.ending ? endingFor(ps.world.flags) : undefined} strings={Case.foundLinks(ps.world.flags).length} hotspots={safeCity(ps.progress, ps.world.flags).cleared}
          warnings={warningsHandled(ps.world.flags)} onDone={() => { setUi({ kind: 'play' }); say(tr('fullPrahari', lang)); }} />
      )}
      {ui.kind === 'person' && (() => {
        const p = personFromNpc(ui.npc, ps.world.flags);
        return p ? <CharacterCard person={p} lang={lang} onClose={() => setUi((u) => (u.kind === 'person' ? { kind: 'play' } : u))} onAsk={() => setUi({ kind: 'ask', npc: ui.npc })} /> : null;
      })()}
      {ui.kind === 'ask' && <AskTeacher npcId={ui.npc} backend={backend} playerId={player.id} lang={lang} ageBand={player.ageBand} onClose={() => setUi({ kind: 'play' })} />}
      {ui.kind === 'food' && <FoodSheet vendor={ui.vendor?.replace(/ \(.*\)/, '')} coins={ps.world.coins} lang={lang} onBuy={buyFood} onClose={() => setUi({ kind: 'play' })} />}
      {ui.kind === 'stand' && (
        <StandSheet lang={lang} places={phonePlaces().filter((p) => p.ride && !p.ride.here).map((p) => ({ id: p.id, name: p.ride!.name, area: p.area === 'Town' ? tr('town', lang) : p.name }))}
          onPick={(id) => setUi({ kind: 'phone', app: 'ride', rideDest: id })} onClose={() => setUi({ kind: 'play' })} />
      )}
    </div>
  );
}
