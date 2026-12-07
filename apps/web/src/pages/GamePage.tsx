import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHAPTERS, SIDE_MISSIONS, NPCS, REVEAL, SAGA, SUSPECTS, chapterResult, uid, rewardFor, fmt, objectLabel, tr, loc,
  type AssessmentEvent, type StrKey, type ChapterProgress, type DialogueLine, type Lang, type PlayerState, type WorldState,
} from '@sajag/shared';
import { Game, type FocusTarget, type GameEvent } from '../game/Game';
import type { Zone } from '../game/world';
import { store, useStore } from '../state/store';
import { currentObjective, nextChapter, npcLocations, npcMarkers, npcOffer, npcReplays, openHomeMissions, TEACHERS, type Activity, type Objective } from '../state/story';
import { sfx, unlockAudio } from '../audio/sound';
import { DialogueBox, type Choice } from '../ui/Dialogue';
import { absMinutes, buildThreads, dueScripts, inPersonAfter, openDecisions, scriptById, unreadCount, type Clock } from '../state/phone';
import { ChallengeRunner, type RunResult } from '../ui/ChallengeRunner';
import { Computer } from '../ui/Computer';
import { DataCenterDashboard, DataCenterLock } from '../ui/DataCenter';
import { AskTeacher, CaseBoard, Joystick, Minimap, MissionLog, PauseMenu } from '../ui/Menus';
import { Phone, type PhoneContact, type PhonePlace } from '../ui/Phone';
import type { EngineCtx } from '../ui/engines/common';

type UI =
  | { kind: 'play' }
  | { kind: 'dialogue'; lines: DialogueLine[]; choices?: Choice[]; onDone?: () => void }
  | { kind: 'activity'; activity: Activity }
  | { kind: 'computer'; owner: 'home' | 'lab' | 'cafe' }
  | { kind: 'dc_lock' }
  | { kind: 'dc_dash' }
  | { kind: 'pause' }
  | { kind: 'log' }
  | { kind: 'phone'; app?: 'home' | 'messages' | 'map' | 'case' | 'calls' | 'help'; thread?: string }
  | { kind: 'sleep' }
  | { kind: 'ask'; npc: string };

const ZONE_NAME: Record<Zone, StrKey | ''> = { home: 'home', school: 'school', datacenter: 'datacenter', town: '' };

/** The objective text from story.ts is English; rebuild it in the player's language from the same rules. */
function objectiveText(o: Objective, progress: PlayerState['progress'], world: WorldState, lang: Lang): string {
  if (!world.flags.prologue) return tr('objTalkMaa', lang);
  if (!world.flags.met_principal) return tr('objMeetPrincipal', lang);
  if (!world.flags.met_class) return tr('objMeetClass', lang);
  const c = nextChapter(progress, world);
  if (c) return fmt(tr('objChapter', lang), { n: c.number, name: (NPCS.find((n) => n.id === c.npc)?.name ?? '').replace(/ \(.*\)/, '') });
  const h = openHomeMissions(progress)[0];
  if (h) return fmt(tr(h.id.startsWith('t') ? 'objTown' : 'objHome', lang), { title: loc(h.title, lang) });
  return o.text;
}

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
      {day ? <circle cx={x} cy={y} r="3.4" fill="#f4a62a" /> : <path d={`M${x + 1.5} ${y - 3.2} a3.4 3.4 0 1 0 0 6.4 a2.6 2.6 0 1 1 0 -6.4z`} fill="#e9eefc" />}
    </svg>
  );
}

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
  const [ui, setUi] = useState<UI>({ kind: 'play' });
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const [zoneToast, setZoneToast] = useState<{ key: number; text: string } | null>(null);
  const [toast, setToast] = useState<{ key: number; text: string } | null>(null);
  const [ps, setPs] = useState<PlayerState>(initial);
  const [dcToken, setDcToken] = useState<string | null>(null);
  const psRef = useRef(ps); psRef.current = ps;
  const uiRef = useRef(ui); uiRef.current = ui;
  const isTouch = useMemo(() => matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(innerWidth, innerHeight) < 820), []);
  // Panels cover the whole screen, so the HUD steps aside instead of peeking out from behind them.
  const panelOpen = ui.kind !== 'play' && ui.kind !== 'dialogue';

  const say = (text: string) => setToast({ key: Date.now(), text });

  // ---------- persistence helpers ----------
  const saveWorld = useCallback((world: WorldState) => {
    setPs((p) => ({ ...p, world }));
    backend.saveWorld(player.id, world).catch(() => say(tr('saveRetry', lang)));
  }, [backend, player.id, lang]);
  const setFlag = (k: string, v: boolean | number | string | null) => {
    const w = psRef.current.world;
    const flags = { ...w.flags };
    if (v === null) delete flags[k]; else flags[k] = v;
    saveWorld({ ...w, flags });
  };
  const setFlags = (patch: Record<string, boolean | number | string | null>) => {
    const w = psRef.current.world;
    const flags = { ...w.flags };
    for (const [k, v] of Object.entries(patch)) { if (v === null) delete flags[k]; else flags[k] = v; }
    saveWorld({ ...w, flags });
  };
  const postEvents = useCallback(async (events: AssessmentEvent[]) => {
    if (!events.length) return;
    try { await backend.postEvents(player.id, events); } catch { say(tr('syncFail', lang)); }
    let xp = 0, coins = 0;
    for (const e of events) { const r = rewardFor(e); xp += r.xp; coins += r.coins; }
    const w = psRef.current.world;
    saveWorld({ ...w, xp: w.xp + xp, coins: w.coins + coins });
    setPs((p) => ({ ...p, recentEvents: [...events, ...p.recentEvents].slice(0, 50) }));
  }, [backend, player.id, saveWorld, lang]);

  // ---------- engine lifecycle ----------
  useEffect(() => {
    const g = new Game(canvasRef.current!, {
      quality: settings.quality, avatar: player.avatar, playerName: player.name,
      onEvent: (e: GameEvent) => handleEvent.current(e),
    });
    gameRef.current = g; setGame(g);
    return () => { g.dispose(); gameRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { gameRef.current?.setQuality(settings.quality); }, [settings.quality]);
  useEffect(() => { gameRef.current?.setInputEnabled(ui.kind === 'play'); }, [ui]);

  // story -> world
  const objective = currentObjective(ps.progress, ps.world);
  const objectivePos = useMemo(() => {
    if (!objective || !game) return null;
    const l = game.locations[objective.location];
    return l ? { x: l.x, z: l.z } : null;
  }, [objective?.location, game]);
  useEffect(() => {
    const g = gameRef.current; if (!g || !ready) return;
    g.setNpcLocations(npcLocations(ps.progress, ps.world));
    g.setNpcMarkers(npcMarkers(ps.progress, ps.world));
    g.setObjective(objectivePos);
    g.setFlags(ps.world.flags);
  }, [ps, ready, objectivePos]);

  // play-session heartbeat (for parents' well-being stats)
  useEffect(() => {
    const start = Date.now();
    const beat = () => backend.session(player.id, { start, end: Date.now() }).catch(() => {});
    const t = setInterval(beat, 60000);
    return () => { clearInterval(t); beat(); };
  }, [backend, player.id]);

  // ---------- game clock and phone ----------
  const [clock, setClockState] = useState<Clock>(() => ({ day: Number(initial.world.flags.day ?? 1), minutes: Number(initial.world.flags.minute ?? 450) }));
  const savedClock = useRef(absMinutes(clock));
  useEffect(() => { if (ready) gameRef.current?.setClock(clock.day, clock.minutes); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Delivers every phone message whose moment has come. `at` overrides the arrival time (e.g. 2:47 AM while asleep). */
  const deliver = (opts: { forceNight?: boolean; at?: number } = {}) => {
    const g = gameRef.current; if (!g) return [];
    const { progress, world } = psRef.current;
    const due = dueScripts(progress, world.flags, g.getClock(), opts.forceNight);
    if (!due.length) return due;
    const at = opts.at ?? absMinutes(g.getClock());
    const patch: Record<string, number> = {};
    due.forEach((d, i) => { patch['pm:' + d.id] = at + i; });
    setFlags(patch);
    return due;
  };
  useEffect(() => {
    if (!ready) return;
    const t = setInterval(() => {
      const g = gameRef.current; if (!g) return;
      const c = g.getClock();
      setClockState((p) => (p.day === c.day && p.minutes === c.minutes ? p : c));
      if (uiRef.current.kind !== 'play') return;
      if (deliver().length) { sfx.open(); say(tr('phoneBuzz', lang)); }
      if (Math.abs(absMinutes(c) - savedClock.current) >= 20) { savedClock.current = absMinutes(c); setFlags({ day: c.day, minute: c.minutes }); }
    }, 1000);
    return () => clearInterval(t);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // Daytime messages arrive as soon as the story reaches them.
  useEffect(() => { if (ready && uiRef.current.kind === 'play' && deliver().length) say(tr('phoneBuzz', lang)); }, [ready, ps.progress, ps.world.flags.prologue]); // eslint-disable-line react-hooks/exhaustive-deps

  function sleepTillMorning() {
    setUi({ kind: 'sleep' });
    setTimeout(() => {
      const g = gameRef.current; if (!g) return;
      const c = g.getClock();
      const nextDay = c.minutes < 5 * 60 ? c.day : c.day + 1;
      const arrived = deliver({ forceNight: true, at: nextDay * 1440 + 2 * 60 + 47 });
      g.setClock(nextDay, 7 * 60);
      savedClock.current = absMinutes({ day: nextDay, minutes: 420 });
      setFlags({ day: nextDay, minute: 420, ...Object.fromEntries(arrived.map((d, i) => ['pm:' + d.id, nextDay * 1440 + 167 + i])) });
      say(fmt(tr('goodMorning', lang), { n: nextDay }));
      if (arrived.length) { sfx.open(); setUi({ kind: 'phone', app: 'messages' }); } else setUi({ kind: 'play' });
    }, 2600);
  }

  function phoneAct(threadId: string, messageId: string, actionId: string) {
    const sc = scriptById(messageId);
    const ch = sc?.choices?.find((c) => c.id === actionId);
    if (!sc || !ch || psRef.current.world.flags['pa:' + messageId]) return;
    setFlags({ ['pa:' + messageId]: actionId });
    if (ch.good) sfx.good(); else sfx.bad();
    if (sc.skill) postEvents([{
      id: uid(), playerId: player.id, ts: Date.now(), source: 'game', scenarioId: `phone:${sc.id}`, skill: sc.skill,
      outcome: ch.good ? 'correct' : 'incorrect', quality: ch.good ? 1 : 0, difficulty: 2, detail: `Phone (${threadId}): ${ch.label}`.slice(0, 300),
    }]);
  }

  // keyboard shortcuts for menus
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
      if (e.key === 'Escape') setUi((u) => (u.kind === 'play' ? { kind: 'pause' } : u.kind === 'activity' || u.kind === 'dialogue' ? u : { kind: 'play' }));
      if (e.key.toLowerCase() === 'm' && uiRef.current.kind === 'play') setUi({ kind: 'log' });
      if (e.key.toLowerCase() === 'p' && uiRef.current.kind === 'play' && psRef.current.world.flags.prologue) setUi({ kind: 'phone' });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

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
        if (e.zone !== 'datacenter' && dcToken) {
          // leaving the building locks it again
          const p = gameRef.current?.getPose();
          if (p && !(p.x < -44 && p.x > -62 && p.z > -12 && p.z < 4)) { lockDc(false); }
        }
        break;
      }
      case 'interact': interact(e.target); break;
    }
  };

  const openDialogue = (lines: DialogueLine[], choices?: Choice[], onDone?: () => void, npc?: string) => {
    if (npc) gameRef.current?.faceNpc(npc, true);
    setUi({ kind: 'dialogue', lines, choices, onDone: () => { if (npc) gameRef.current?.faceNpc(npc, false); onDone?.(); } });
  };
  const closeToPlay = (npc?: string) => { if (npc) gameRef.current?.faceNpc(npc, false); setUi({ kind: 'play' }); };

  function interact(t: FocusTarget) {
    unlockAudio();
    sfx.open();
    const { progress, world } = psRef.current;
    if (t.kind === 'npc') {
      const id = t.id;
      if (id === 'maa' && !world.flags.prologue) {
        openDialogue([
          { speaker: 'maa', text: `Good morning, ${player.name}! First day at your new school, Shri Ram Vidyalaya. Class 7 B! Nervous?` },
          { speaker: 'maa', text: 'Papa and I have a surprise. Your first phone! It\'s for calling us, for homework, and for your class group.' },
          { speaker: 'maa', text: 'Three family rules. One: no codes or OTPs to anyone, ever. Two: no secrets from us, even if someone says it\'s "urgent" or "official". Three: if something feels strange, show us.' },
          { speaker: 'maa', text: '*bzzz* ...See? Mine just got one. "Dear customer, your bank account will be BLOCKED today. Update KYC. Kindly do the needful 🙏" I work at a bank. This is fake.' },
          { speaker: 'maa', text: 'People in town say these messages come from someone called "Chhalia". Your Dadaji almost clicked one yesterday. Keep your eyes open, okay?' },
          { speaker: 'maa', text: 'Now go! The school is across the road. Veena Ma\'am, the principal, will meet you in her office in the new block, behind the playground. Follow the golden light.' },
        ], undefined, () => { setFlag('prologue', true); setUi({ kind: 'play' }); say(tr('newObjPrincipal', lang)); }, 'maa');
        return;
      }
      if (id === 'principal' && world.flags.prologue && !world.flags.met_principal) {
        openDialogue([
          { speaker: 'principal', text: `Welcome to Shri Ram Vidyalaya, ${player.name}! You are joining Class 7 B. Your class teacher is Divyesh Sir, our maths teacher.` },
          { speaker: 'principal', text: 'We have a student club here called the Cyber Prahari Club. "Prahari" means protector. Students learn to protect their families from online tricks.' },
          { speaker: 'principal', text: 'Lately someone called "Chhalia" has been tricking people all over town. Parents, grandparents, even teachers. Vishal Sir runs the club in the computer lab.' },
          { speaker: 'principal', text: 'But first, class! 7 B is right next door. Go and meet Divyesh Sir and your classmates.' },
        ], undefined, () => { setFlag('met_principal', true); setUi({ kind: 'play' }); say(tr('objMeetClass', lang)); }, 'principal');
        return;
      }
      if (id === 'divyesh' && world.flags.met_principal && !world.flags.met_class) {
        openDialogue([
          { speaker: 'divyesh', text: `Ah, our new student! Class, this is ${player.name}. Say hello!` },
          { speaker: 'kabir', text: 'Hellooo! I\'m Kabir. Sit next to me, I know all the shortcuts. Some of them even work.' },
          { speaker: 'ananya', text: 'I\'m Ananya. If you need notes, ask me. If you need trouble, ask Kabir.' },
          { speaker: 'divyesh', text: 'Your desk is the one by the window. The timetable is on the wall. Today: Maths with me, then Computer with Vishal Sir in the lab, in the main block.' },
          { speaker: 'divyesh', text: 'Vishal Sir wants to meet you for the Cyber Prahari Club. Go now. And remember, in maths and in life: if the numbers look too good, check your working!' },
        ], undefined, () => { setFlag('met_class', true); setUi({ kind: 'play' }); say(fmt(tr('objChapter', lang), { n: 1, name: 'Vishal Sir' })); }, 'divyesh');
        return;
      }
      if (id === 'kavach') {
        if (dcToken) { setUi({ kind: 'dc_dash' }); return; }
        openDialogue([{ speaker: 'kavach', text: 'Restricted area. Guardian verification is required at the door.' }], undefined, () => setUi({ kind: 'play' }), 'kavach');
        return;
      }
      const offer = npcOffer(id, progress, world);
      if (offer) {
        const isRetry = offer.kind === 'home' && progress.some((p) => p.chapterId === offer.item.id && p.status === 'completed');
        const label = offer.kind === 'chapter' ? fmt(tr('startChapter', lang), { n: offer.item.number }) : tr(isRetry ? 'replayFix' : 'helpOut', lang);
        openDialogue(offer.item.intro, [
          { label: label + ' ▸', action: () => startActivity(offer) },
          { label: tr('notNow', lang), kind: 'ghost', action: () => closeToPlay(id) },
        ], undefined, id);
        return;
      }
      const npc = NPCS.find((n) => n.id === id)!;
      const consequence = id === 'maa' && world.flags.maa_scammed ? 'I still feel bad about that call. At least we reported it quickly.'
        : id === 'didi' && world.flags.didi_scammed ? 'The sneakers never came. ₹1,499 gone. Ugh.'
          : id === 'papa' && world.flags.pc_infected ? 'The study computer is showing a scary red screen. Can you help me fix it?' : null;
      const line = consequence ?? npc.idle[Math.floor(Math.random() * npc.idle.length)];
      const choices: Choice[] = [];
      for (const r of npcReplays(id, progress).slice(-2)) choices.push({ label: fmt(tr('replayTitle', lang), { title: loc(r.item.title, lang) }), action: () => startActivity(r) });
      if (TEACHERS.has(id)) choices.push({ label: tr('ask', lang), action: () => { gameRef.current?.faceNpc(id, false); setUi({ kind: 'ask', npc: id }); } });
      choices.push({ label: tr('bye', lang), kind: 'ghost', action: () => closeToPlay(id) });
      gameRef.current?.wave(id);
      openDialogue([{ speaker: id, text: line }], choices, undefined, id);
      return;
    }
    // objects
    switch (t.id) {
      case 'home_computer': setUi({ kind: 'computer', owner: 'home' }); break;
      case 'lab_computer': setUi({ kind: 'computer', owner: 'lab' }); break;
      case 'dc_door':
        if (dcToken) { say(tr('dcDoorOpen', lang)); break; }
        setUi({ kind: 'dc_lock' }); break;
      case 'dc_console': setUi(dcToken ? { kind: 'dc_dash' } : { kind: 'dc_lock' }); break;
      case 'notice_board': openDialogue([
        { speaker: objectLabel('notice_board', 'Notice board', lang), text: 'CYBER FRAUD? Call 1930 immediately, or report at cybercrime.gov.in.' },
        { speaker: objectLabel('notice_board', 'Notice board', lang), text: 'Feeling unsafe or upset? Childline: 1098. Ms. Lakshmi Nair\'s door is always open in the teachers\' room.' },
        { speaker: objectLabel('notice_board', 'Notice board', lang), text: `Cyber Prahari Club: ${progress.filter((p) => p.status === 'completed' && p.chapterId.startsWith('c')).length} of ${CHAPTERS.length} chapters completed by ${player.name}.` },
      ], undefined, () => setUi({ kind: 'play' })); break;
      case 'tv': openDialogue([{ speaker: objectLabel('tv', 'TV', lang), text: 'Commentator: "...and India need 30 off 12 balls! What a match!" An ad flashes: "Bet on this match, guaranteed winnings!" Betting apps are illegal and a trap.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'fridge': openDialogue([{ speaker: objectLabel('fridge', 'Fridge', lang), text: 'There\'s kheer in a steel bowl with a note: "For after homework. – Maa"' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'router': openDialogue([{ speaker: objectLabel('router', 'Wi-Fi router', lang), text: world.flags.wifi_secured ? 'Network "Gruham_5G" · WPA2 · 6 devices. A strong password now protects the home Wi-Fi.' : 'A sticker on the router says: "Wi-Fi password: admin1234". Hmm. Anyone who visits can read that.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'bed': openDialogue([{ speaker: 'player', text: 'My bed. Phone charges outside the room at night. Coach Gurpreet would be proud.' }, { speaker: 'player', text: tr('sleepAsk', lang) }],
        [{ label: tr('sleepYes', lang) + ' 🌙', action: () => sleepTillMorning() }, { label: tr('notNow', lang), kind: 'ghost', action: () => setUi({ kind: 'play' }) }]); break;
      case 'cafe_pc': setUi({ kind: 'computer', owner: 'cafe' }); break;
      case 'my_desk': openDialogue([{ speaker: 'player', text: `My desk in 7 B, by the window. Someone has carved "KABIR WAS HERE" into it. Inside: my maths notebook and ${progress.filter((p) => p.status === 'completed').length} Cyber Prahari badges.` }], undefined, () => setUi({ kind: 'play' })); break;
      case 'timetable': openDialogue([
        { speaker: objectLabel('timetable', 'Class timetable', lang), text: 'CLASS 7 B · Mon–Sat. 1: Maths (Divyesh Sir) · 2: Computer (Vishal Sir, lab) · 3: Science (Anjali Ma\'am, lab) · 4: English · Lunch · 5: Hindi · 6: PE (Coach Gurpreet) · 7: Library (Mrs. Fatima).' },
        { speaker: objectLabel('timetable', 'Class timetable', lang), text: 'Wednesday after school: Cyber Prahari Club, computer lab. All welcome.' },
      ], undefined, () => setUi({ kind: 'play' })); break;
      case 'blackboard_7b': openDialogue([{ speaker: objectLabel('blackboard_7b', 'Blackboard', lang), text: 'Homework: Ex 4.2, Q 1–10. And in Divyesh Sir\'s handwriting: "Odds of winning a lottery you never entered = 0. Show your working."' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'principal_desk': openDialogue([{ speaker: objectLabel('principal_desk', 'Principal\'s desk', lang), text: 'A neat desk: a brass bell, a stack of report cards, and a printed note: "Staff: I will NEVER ask for money or gift cards on WhatsApp. – Veena Kulkarni"' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'maths_board': openDialogue([{ speaker: objectLabel('maths_board', 'Maths board', lang), text: '₹4,999 ÷ ₹1,29,900 = 3.8%. "An iPhone for 3.8% of its price? That is not a discount. That is a trap." – D.P.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'complaint_desk': openDialogue([
        { speaker: objectLabel('complaint_desk', 'Cyber crime complaint desk', lang), text: 'A sign: "Lost money online? Call 1930 at once. Bring: screenshots, phone numbers, UPI IDs, transaction IDs, date and time."' },
        { speaker: objectLabel('complaint_desk', 'Cyber crime complaint desk', lang), text: 'Or file online at cybercrime.gov.in. Children can report with a parent. No fee is ever charged.' },
      ], undefined, () => setUi({ kind: 'play' })); break;
      case 'police_board': openDialogue([{ speaker: objectLabel('police_board', 'Notice board', lang), text: 'POLICE WILL NEVER: arrest you on a video call · ask you to keep it secret from family · ask for money to "clear your name" · ask you to install an app. "Digital arrest" does not exist. Helpline 1930.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'parcel_counter': openDialogue([{ speaker: objectLabel('parcel_counter', 'Parcel counter', lang), text: 'A poster: "India Post does not send payment links by SMS or WhatsApp. Track parcels only on indiapost.gov.in."' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'shop_qr': openDialogue([{ speaker: objectLabel('shop_qr', 'Shop QR code stand', lang), text: world.flags.t01_seen ? 'The QR stand says "GUPTA KIRANA STORE". Before paying, always check the name that appears on your screen.' : 'The QR code stand. Hmm, the sticker looks a bit newer than the stand. Gupta Uncle might want to hear about this.' }], undefined, () => { setFlag('t01_seen', true); setUi({ kind: 'play' }); }); break;
      case 'atm': openDialogue([{ speaker: objectLabel('atm', 'ATM', lang), text: 'Before using an ATM: wiggle the card slot, look for odd cameras, cover the keypad, and never accept "help" from strangers.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'charging_kiosk': openDialogue([{ speaker: objectLabel('charging_kiosk', 'Free phone charging kiosk', lang), text: 'FREE CHARGING! Loose USB cables of unknown origin. A USB cable carries data as well as power. Your own charger or power bank is safer.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'station_wifi': openDialogue([{ speaker: objectLabel('station_wifi', 'Free Wi-Fi sign', lang), text: '"Free_Station_WiFi, login with your email password." No real Wi-Fi needs your email password. Mobile data is safer.' }], undefined, () => setUi({ kind: 'play' })); break;
      case 'library_shelf': setUi({ kind: 'log' }); break;
      default: say(objectLabel(t.id, t.label, lang));
    }
  }

  function startActivity(a: Activity) {
    const npc = a.item.npc;
    gameRef.current?.faceNpc(npc, false);
    setUi({ kind: 'activity', activity: a });
  }

  async function finishActivity(a: Activity, r: RunResult) {
    await postEvents(r.events);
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
    gameRef.current?.advanceClock(45); // an activity takes about a school period
    setPs((p) => ({ ...p, progress: [...p.progress.filter((x) => x.chapterId !== np.chapterId), np] }));
    // consequences in the home
    if (a.kind === 'home' && a.item.failFlag) {
      if (!passed) setFlag(a.item.failFlag, true);
      else setFlag(a.item.failFlag, null);
      if (passed && a.item.id === 'h05') setFlag('wifi_secured', true);
    }
    const npc = a.item.npc;
    if (passed) {
      const firstClear = prev?.status !== 'completed';
      const saga = a.kind === 'chapter' ? SAGA[a.item.id] : undefined;
      openDialogue([...a.item.outro, ...(firstClear && a.kind === 'chapter' ? inPersonAfter(a.item.id) : [])], undefined, () => {
        setUi({ kind: 'play' });
        if (a.kind === 'chapter' && a.item.id === 'c24') accuse();
        else if (a.kind === 'chapter' && firstClear && saga?.clue && !SIDE_MISSIONS.some((m) => m.unlockAfter === a.item.id)) say(tr('newClue', lang));
        else if (a.kind === 'chapter') {
          const unlocked = SIDE_MISSIONS.filter((m) => m.unlockAfter === a.item.id);
          say(unlocked.some((m) => m.id.startsWith('t')) ? tr('townNeedsHelp', lang) : unlocked.length ? tr('homeNeedsHelp', lang) : `${tr('wellDone', lang)} ${tr('nextUnlocked', lang)}`);
        }
      }, npc);
    } else {
      openDialogue([{ speaker: npc, text: a.kind === 'home' ? 'Oh no... that didn\'t go well. Let\'s learn from it. Talk to me again when you\'re ready to fix it.' : 'That was a tricky one! Read the explanations, and come back to me when you\'re ready to try again.' }], undefined, () => setUi({ kind: 'play' }), npc);
    }
  }

  /** Finale: the player names Chhalia from the Case Board clues. */
  function accuse() {
    openDialogue([{ speaker: 'meera', text: 'Who is Chhalia? Think about the sign-off, the 2:47 AM messages, the number ending in 4417 and the "vr-" websites.' }],
      SUSPECTS.map((sus) => ({
        label: sus.name,
        action: () => sus.culprit
          ? openDialogue(REVEAL, undefined, () => { setFlag('case_solved', true); setUi({ kind: 'play' }); say(tr('fullPrahari', lang)); }, 'meera')
          : openDialogue([{ speaker: 'meera', text: sus.hint }], undefined, accuse, 'meera'),
      })), undefined, 'meera');
  }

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
  };

  const sideMissions = useMemo(() => {
    const done = new Set(ps.progress.filter((p) => p.status === 'completed').map((p) => p.chapterId));
    return SIDE_MISSIONS.filter((m) => !done.has(m.id) && done.has(m.unlockAfter)).length;
  }, [ps.progress]);

  // Dev-only hook used by the end-to-end audit scripts (stripped from production builds).
  if (import.meta.env.DEV && game) {
    (window as unknown as { __sajag: unknown }).__sajag = {
      game,
      ui: () => uiRef.current.kind,
      open: (kind: 'pause' | 'log' | 'dc_lock' | 'play') => setUi({ kind } as UI),
      ask: (npc: string) => setUi({ kind: 'ask', npc }),
      computer: (owner: 'home' | 'lab' | 'cafe' = 'home') => setUi({ kind: 'computer', owner }),
      clock: (day: number, minutes: number) => game.setClock(day, minutes),
      sleep: () => sleepTillMorning(),
      phone: (app?: 'home' | 'messages' | 'map' | 'case' | 'calls' | 'help') => setUi({ kind: 'phone', app }),
      start: (id: string) => {
        const ch = CHAPTERS.find((c) => c.id === id);
        if (ch) return startActivity({ kind: 'chapter', item: ch });
        const hm = SIDE_MISSIONS.find((h) => h.id === id);
        if (hm) startActivity({ kind: 'home', item: hm });
      },
      say,
      accuse: () => accuse(),
      complete: (ids: string[]) => setPs((p) => ({ ...p, progress: [...p.progress.filter((x) => !ids.includes(x.chapterId)), ...ids.map((chapterId) => ({ chapterId, status: 'completed' as const, bestScore: 90, stars: 3 as const, attempts: 1, updatedAt: Date.now() }))] })),
      flags: (f: Record<string, boolean | number | string>) => saveWorld({ ...psRef.current.world, flags: { ...psRef.current.world.flags, ...f } }),
    };
  }

  function phonePlaces(): PhonePlace[] {
    const g = gameRef.current; if (!g) return [];
    const p = g.getPose();
    const locs = Object.values(g.locations).filter((l) => l.zone !== 'datacenter' && l.id !== 'class_7b_front');
    const here = locs.reduce<{ id: string; d: number } | null>((best, l) => { const d = Math.hypot(l.x - p.x, l.z - p.z); return !best || d < best.d ? { id: l.id, d } : best; }, null);
    const metSchool = !!ps.world.flags.met_principal;
    return locs.map((l) => ({ id: l.id, name: l.name, area: l.zone === 'home' ? 'Home' : l.zone === 'school' ? 'School' : 'Town', unlocked: l.zone !== 'school' || metSchool || l.id === 'principal_office', here: here?.id === l.id && (here?.d ?? 99) < 6 }));
  }
  function phoneContacts(): PhoneContact[] {
    const done = (id: string) => ps.progress.some((p) => p.chapterId === id && p.status === 'completed');
    const c: PhoneContact[] = [
      { id: 'maa', name: 'Maa', role: 'Family', color: '#c2185b', tip: 'Beta, remember our three rules: no OTPs to anyone, no secrets from us, and show us anything strange. I\'m always one call away.' },
      { id: 'papa', name: 'Papa', role: 'Family', color: '#2f6f8f', tip: 'If a call says it\'s from the bank, police or courier, hang up and call the number we already have. Takes one minute, saves lakhs!' },
      { id: 'didi', name: 'Priya Didi', role: 'Family', color: '#7e57c2', tip: 'If a deal looks too good, screenshot it and send it to me first. I\'ve learnt my lesson. Mostly.' },
      { id: 'dadaji', name: 'Dadaji', role: 'Family', color: '#8d6e63', tip: 'Before I forward anything now, I ask: who wrote it, when, and why? You taught me that.' },
    ];
    if (ps.world.flags.met_class) c.push({ id: 'kabir', name: 'Kabir', role: 'Class 7 B', color: '#1f6f4a', tip: 'Bro, did you finish Ex 4.2? Also I promise I stopped clicking "free diamonds" links. Mostly.' });
    if (done('c01')) c.push({ id: 'vishal', name: 'Vishal Sir', role: 'Computer teacher', color: '#2e6f8e', tip: 'Think like a detective, not a target. Every scam has a story; find the plot hole.' });
    if (done('t06')) c.push({ id: 'kavita', name: 'Inspector Kavita', role: 'Cyber Cell', color: '#8a7550', tip: 'If anyone calling themselves police asks you for secrecy, an app, or money: hang up, tell your parents, call 1930.' });
    return c;
  }
  const unread = useMemo(() => unreadCount(ps.world.flags), [ps.world.flags]);

  const quit = () => { store.set({ route: 'profiles', player: null, playerState: null }); };
  const changeLang = async (l: Lang) => {
    try { const p = await backend.updatePlayer(player.id, { language: l }); store.set({ player: p, players: players.map((x) => (x.id === p.id ? p : x)) }); } catch { /* ignore */ }
  };

  return (
    <div className="game">
      <canvas ref={canvasRef} className="view" onPointerDown={() => unlockAudio()} />
      {!ready && <div className="loading">{tr('loadingTown', lang)}<div className="bar"><i /></div></div>}
      {ready && (
        <div className={'hud' + (panelOpen ? ' hidden' : '') + (ui.kind === 'dialogue' ? ' talking' : '')} aria-hidden={panelOpen}>
          <div className="hud-top">
            <div className="pill objective" role="status">
              <div className="lbl">{tr(objective ? 'objective' : 'freeRoam', lang)}</div>
              <div className="txt">{objective ? objectiveText(objective, ps.progress, ps.world, lang) : tr('allDone', lang)}</div>
              {sideMissions > 0 && <div className="side">{sideMissions === 1 ? tr('sideMission1', lang) : fmt(tr('sideMissionN', lang), { n: sideMissions })}</div>}
            </div>
            <div style={{ flex: 1 }} />
            <div className={'pill stats clock-chip' + (clock.minutes >= 19 * 60 || clock.minutes < 6 * 60 ? ' night' : '')} role="timer" aria-label={`${fmt(tr('dayN', lang), { n: clock.day })}, ${clockText(clock.minutes)}`}>
              <SkyDial minutes={clock.minutes} />
              <span className="when"><b>{clockText(clock.minutes)}</b><small>{fmt(tr('dayN', lang), { n: clock.day })}</small></span>
              <span className="sep" aria-hidden />
              <span title="XP">⚡ {ps.world.xp}</span><span title="Coins">🪙 {ps.world.coins}</span>
            </div>
            {ps.world.flags.prologue && (
              <button className={'icon-btn phone-btn' + (unread ? ' ringing' : '')} aria-label={`${tr('phoneBtn', lang)}${unread ? ` (${unread})` : ''}`} onClick={() => setUi({ kind: 'phone' })}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 18.5h3" /></svg>
                {unread > 0 && <span className="badge">{unread}</span>}
              </button>
            )}
            <button className="icon-btn" aria-label={tr('missions', lang)} onClick={() => setUi({ kind: 'log' })}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 5h16M4 12h16M4 19h10" /></svg>
            </button>
            <button className="icon-btn" aria-label={tr('menu', lang)} onClick={() => setUi({ kind: 'pause' })}>
              <svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
            </button>
          </div>
          <Minimap game={game} objective={objectivePos} />
          {zoneToast && <div className="zone-toast" key={zoneToast.key}>{tr('entering', lang)}<b>{zoneToast.text}</b></div>}
          {toast && <div className="toast" key={toast.key}>{toast.text}</div>}
          {ui.kind === 'play' && focus && (
            <button className="prompt" onClick={() => gameRef.current?.interact()}>
              <kbd>{isTouch ? tr('tap', lang) : 'E'}</kbd>{focus.kind === 'npc' ? `${tr('talk', lang)}: ${focus.label.replace(/ \(.*\)/, '')}` : objectLabel(focus.id, focus.label, lang)}
            </button>
          )}
          {ui.kind === 'play' && isTouch && (
            <>
              <Joystick onMove={(x, y) => gameRef.current?.setJoystick(x, y)} />
              <div className="touch-btns">
                <button onClick={() => gameRef.current?.jump()}>{tr('jump', lang)}</button>
                <button className="main" onClick={() => gameRef.current?.interact()}>{tr('use', lang)}</button>
              </div>
            </>
          )}
          {ui.kind === 'play' && !isTouch && <div className="help">{tr('helpKeys', lang)}</div>}
        </div>
      )}

      {ui.kind === 'dialogue' && <DialogueBox key={ui.lines.map((l) => l.text).join('|').slice(0, 200) + (ui.choices?.length ?? 0)} lines={ui.lines} choices={ui.choices} playerName={player.name} onDone={() => { const d = ui.onDone; setUi({ kind: 'play' }); d?.(); }} />}
      {ui.kind === 'activity' && (
        <ChallengeRunner activity={ui.activity} playerId={player.id} lang={lang} ctx={ctx}
          onQuit={() => setUi({ kind: 'play' })}
          onFinish={(r) => finishActivity(ui.activity, r)} />
      )}
      {ui.kind === 'computer' && (
        <Computer lang={lang} onClose={() => setUi({ kind: 'play' })} onEvents={postEvents} progress={ps.progress} infected={!!ps.world.flags.pc_infected && ui.owner === 'home'} ctx={ctx} playerId={player.id} owner={tr(ui.owner === 'home' ? 'computerHome' : ui.owner === 'cafe' ? 'computerCafe' : 'computerLab', lang)} />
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
          caseBoard={<CaseBoard lang={lang} progress={ps.progress} solved={!!ps.world.flags.case_solved} />}
          startApp={ui.app} startThread={ui.thread}
          onOpenThread={(id) => { const t = buildThreads(psRef.current.world.flags).find((x) => x.id === id); if (t?.unread) setFlag('pr:' + id, t.messages.length); }}
          onAct={phoneAct}
          onTravel={(id) => { const l = gameRef.current?.locations[id]; if (l) gameRef.current?.teleport(l.x + 1.2, l.z + 1.6); setUi({ kind: 'play' }); }}
          onClose={() => setUi({ kind: 'play' })} />
      )}
      {ui.kind === 'sleep' && <div className="sleep-veil" role="status"><p>{tr('nightAt', lang)}</p></div>}
      {ui.kind === 'pause' && <PauseMenu lang={lang} onResume={() => setUi({ kind: 'play' })} onQuit={quit} onLang={changeLang} />}
      {ui.kind === 'log' && (
        <MissionLog lang={lang} progress={ps.progress} world={ps.world} onClose={() => setUi({ kind: 'play' })}
          onTravel={(locId) => { const l = gameRef.current?.locations[locId]; if (l) gameRef.current?.teleport(l.x + 1.2, l.z + 1.6); setUi({ kind: 'play' }); }} />
      )}
      {ui.kind === 'ask' && <AskTeacher npcId={ui.npc} backend={backend} playerId={player.id} lang={lang} ageBand={player.ageBand} onClose={() => setUi({ kind: 'play' })} />}
    </div>
  );
}
