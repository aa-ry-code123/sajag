import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CHAPTERS, HOME_MISSIONS, NPCS, REVEAL, SAGA, SUSPECTS, chapterResult, rewardFor, fmt, objectLabel, tr, loc,
  type AssessmentEvent, type StrKey, type ChapterProgress, type DialogueLine, type Lang, type PlayerState, type WorldState,
} from '@sajag/shared';
import { Game, type FocusTarget, type GameEvent } from '../game/Game';
import type { Zone } from '../game/world';
import { store, useStore } from '../state/store';
import { currentObjective, nextChapter, npcLocations, npcMarkers, npcOffer, npcReplays, openHomeMissions, TEACHERS, type Activity, type Objective } from '../state/story';
import { sfx, unlockAudio } from '../audio/sound';
import { DialogueBox, type Choice } from '../ui/Dialogue';
import { ChallengeRunner, type RunResult } from '../ui/ChallengeRunner';
import { Computer } from '../ui/Computer';
import { DataCenterDashboard, DataCenterLock } from '../ui/DataCenter';
import { AskTeacher, Joystick, Minimap, MissionLog, PauseMenu } from '../ui/Menus';
import type { EngineCtx } from '../ui/engines/common';

type UI =
  | { kind: 'play' }
  | { kind: 'dialogue'; lines: DialogueLine[]; choices?: Choice[]; onDone?: () => void }
  | { kind: 'activity'; activity: Activity }
  | { kind: 'computer'; owner: 'home' | 'lab' }
  | { kind: 'dc_lock' }
  | { kind: 'dc_dash' }
  | { kind: 'pause' }
  | { kind: 'log' }
  | { kind: 'ask'; npc: string };

const ZONE_NAME: Record<Zone, StrKey | ''> = { home: 'home', school: 'school', datacenter: 'datacenter', town: '' };

/** The objective text from story.ts is English; rebuild it in the player's language from the same rules. */
function objectiveText(o: Objective, progress: PlayerState['progress'], world: WorldState, lang: Lang): string {
  if (!world.flags.prologue) return tr('objTalkMaa', lang);
  if (!world.flags.met_principal) return tr('objMeetPrincipal', lang);
  const c = nextChapter(progress, world);
  if (c) return fmt(tr('objChapter', lang), { n: c.number, name: (NPCS.find((n) => n.id === c.npc)?.name ?? '').replace(/ \(.*\)/, '') });
  const h = openHomeMissions(progress)[0];
  if (h) return fmt(tr('objHome', lang), { title: loc(h.title, lang) });
  return o.text;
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

  // keyboard shortcuts for menus
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
      if (e.key === 'Escape') setUi((u) => (u.kind === 'play' ? { kind: 'pause' } : u.kind === 'activity' || u.kind === 'dialogue' ? u : { kind: 'play' }));
      if (e.key.toLowerCase() === 'm' && uiRef.current.kind === 'play') setUi({ kind: 'log' });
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
          { speaker: 'maa', text: `Good morning, ${player.name}! Today is your first day at Shri Ram Vidyalaya. Excited?` },
          { speaker: 'maa', text: 'The school is just across the road. Look both ways at the zebra crossing!' },
          { speaker: 'maa', text: 'And that dark building with blue lights, west of our house? That\'s the Data Center. Only parents can go in there.' },
          { speaker: 'maa', text: '*bzzz* ...Another one. "Dear customer, your bank account will be BLOCKED today. Click link to update KYC. Kindly do the needful 🙏"' },
          { speaker: 'maa', text: 'Third one this week! I work in a bank, so I know it\'s fake. But your Dadaji almost clicked one yesterday. People in town say the messages come from someone called "Chhalia".' },
          { speaker: 'maa', text: 'Principal Rao is waiting for you at reception. Follow the golden light. Go, go, you\'ll be late!' },
        ], undefined, () => { setFlag('prologue', true); setUi({ kind: 'play' }); say(tr('newObjPrincipal', lang)); }, 'maa');
        return;
      }
      if (id === 'principal' && world.flags.prologue && !world.flags.met_principal) {
        openDialogue([
          { speaker: 'principal', text: `Welcome to Shri Ram Vidyalaya, ${player.name}! We have heard good things about you.` },
          { speaker: 'principal', text: 'Our school has a special club: the Cyber Prahari Club. "Prahari" means guard. Our guards protect people from online tricks.' },
          { speaker: 'principal', text: 'Lately someone called "Chhalia" has been tricking people all over town. We need sharp new guards.' },
          { speaker: 'principal', text: 'Ms. Meera Iyer runs the club from the computer lab, through the corridor on the left. Go and meet her!' },
        ], undefined, () => { setFlag('met_principal', true); setUi({ kind: 'play' }); }, 'principal');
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
      case 'bed': openDialogue([{ speaker: 'player', text: 'My bed. Phone charges outside the room at night. Coach Gurpreet would be proud.' }], undefined, () => setUi({ kind: 'play' })); break;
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
      openDialogue([...a.item.outro, ...(firstClear ? saga?.after ?? [] : [])], undefined, () => {
        setUi({ kind: 'play' });
        if (a.kind === 'chapter' && a.item.id === 'c24') accuse();
        else if (a.kind === 'chapter' && firstClear && saga?.clue) say(tr('newClue', lang));
        else if (a.kind === 'chapter') {
          const unlocked = (['h01', 'h02', 'h03', 'h04', 'h05', 'h06'] as const).filter((h) => ({ h01: 'c03', h02: 'c11', h03: 'c12', h04: 'c06', h05: 'c04', h06: 'c13' })[h] === a.item.id);
          say(unlocked.length ? tr('homeNeedsHelp', lang) : `${tr('wellDone', lang)} ${tr('nextUnlocked', lang)}`);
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
    return ['h01', 'h02', 'h03', 'h04', 'h05', 'h06'].filter((h) => !done.has(h) && done.has(({ h01: 'c03', h02: 'c11', h03: 'c12', h04: 'c06', h05: 'c04', h06: 'c13' } as Record<string, string>)[h])).length;
  }, [ps.progress]);

  // Dev-only hook used by the end-to-end audit scripts (stripped from production builds).
  if (import.meta.env.DEV && game) {
    (window as unknown as { __sajag: unknown }).__sajag = {
      game,
      ui: () => uiRef.current.kind,
      open: (kind: 'pause' | 'log' | 'dc_lock' | 'play') => setUi({ kind } as UI),
      ask: (npc: string) => setUi({ kind: 'ask', npc }),
      computer: (owner: 'home' | 'lab' = 'home') => setUi({ kind: 'computer', owner }),
      start: (id: string) => {
        const ch = CHAPTERS.find((c) => c.id === id);
        if (ch) return startActivity({ kind: 'chapter', item: ch });
        const hm = HOME_MISSIONS.find((h) => h.id === id);
        if (hm) startActivity({ kind: 'home', item: hm });
      },
      say,
      accuse: () => accuse(),
      complete: (ids: string[]) => setPs((p) => ({ ...p, progress: [...p.progress.filter((x) => !ids.includes(x.chapterId)), ...ids.map((chapterId) => ({ chapterId, status: 'completed' as const, bestScore: 90, stars: 3 as const, attempts: 1, updatedAt: Date.now() }))] })),
      flags: (f: Record<string, boolean>) => saveWorld({ ...psRef.current.world, flags: { ...psRef.current.world.flags, ...f } }),
    };
  }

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
            <div className="pill stats"><span title="XP">⚡ {ps.world.xp}</span><span title="Coins">🪙 {ps.world.coins}</span></div>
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
        <Computer lang={lang} onClose={() => setUi({ kind: 'play' })} onEvents={postEvents} progress={ps.progress} infected={!!ps.world.flags.pc_infected && ui.owner === 'home'} ctx={ctx} playerId={player.id} owner={tr(ui.owner === 'home' ? 'computerHome' : 'computerLab', lang)} />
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
      {ui.kind === 'pause' && <PauseMenu lang={lang} onResume={() => setUi({ kind: 'play' })} onQuit={quit} onLang={changeLang} />}
      {ui.kind === 'log' && (
        <MissionLog lang={lang} progress={ps.progress} world={ps.world} onClose={() => setUi({ kind: 'play' })}
          onTravel={(locId) => { const l = gameRef.current?.locations[locId]; if (l) gameRef.current?.teleport(l.x + 1.2, l.z + 1.6); setUi({ kind: 'play' }); }} />
      )}
      {ui.kind === 'ask' && <AskTeacher npcId={ui.npc} backend={backend} playerId={player.id} lang={lang} ageBand={player.ageBand} onClose={() => setUi({ kind: 'play' })} />}
    </div>
  );
}
