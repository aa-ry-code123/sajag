import { useEffect, useRef, useState } from 'react';
import { CHAPTERS, HOME_MISSIONS, TOWN_MISSIONS, SAGA, LANGUAGES, LANGUAGE_NAMES, NPCS, fmt, loc, tr, type ChapterProgress, type Lang, type WorldState } from '@sajag/shared';
import type { Game, Quality } from '../game/Game';
import { chapterUnlocked } from '../state/story';
import { store, useStore } from '../state/store';
import type { Backend } from '../api';

export function PauseMenu({ lang, onResume, onQuit, onLang }: { lang: Lang; onResume: () => void; onQuit: () => void; onLang: (l: Lang) => void }) {
  const settings = useStore((s) => s.settings);
  const set = (p: Partial<typeof settings>) => store.set({ settings: { ...settings, ...p } });
  return (
    <div className="overlay">
      <div className="panel" style={{ width: 'min(460px, 100%)' }}>
        <div className="panel-head"><h3>SAJAG</h3><button className="close-x" onClick={onResume} aria-label={tr('resume', lang)}>×</button></div>
        <div className="panel-body">
          <div className="field"><label>{tr('language', lang)}</label>
            <select value={lang} onChange={(e) => onLang(e.target.value as Lang)}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></div>
          <div className="field"><label>{tr('quality', lang)}</label>
            <div className="seg">{(['low', 'medium', 'high'] as Quality[]).map((q) => <button key={q} className={settings.quality === q ? 'on' : ''} onClick={() => set({ quality: q })}>{tr(`q_${q}`, lang)}</button>)}</div></div>
          <div className="row" style={{ marginBottom: 16 }}>
            <label className="row"><input type="checkbox" checked={settings.music} onChange={(e) => set({ music: e.target.checked })} /> {tr('music', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.sound} onChange={(e) => set({ sound: e.target.checked })} /> {tr('sound', lang)}</label>
          </div>
          <p className="note">{tr('controlsNote', lang)}</p>
        </div>
        <div className="panel-foot"><button className="btn ghost" onClick={onQuit}>{tr('quit', lang)}</button><button className="btn" onClick={onResume}>{tr('resume', lang)}</button></div>
      </div>
    </div>
  );
}

export function MissionLog({ lang, progress, world, onClose, onTravel }: { lang: Lang; progress: ChapterProgress[]; world: WorldState; onClose: () => void; onTravel: (location: string) => void }) {
  const pr = (id: string) => progress.find((p) => p.chapterId === id);
  return (
    <div className="overlay">
      <div className="panel">
        <div className="panel-head"><h3>{tr('missions', lang)}</h3><span className="sub">{progress.filter((p) => p.status === 'completed' && p.chapterId.startsWith('c')).length} / {CHAPTERS.length}</span><button className="close-x" onClick={onClose} aria-label={tr('close', lang)}>×</button></div>
        <div className="panel-body">
          <CaseBoard lang={lang} progress={progress} solved={!!world.flags.case_solved} />
          <h4 style={{ fontSize: 20 }}>{tr('school', lang)}</h4>
          <div style={{ display: 'grid', gap: 8 }}>
            {CHAPTERS.map((c) => {
              const p = pr(c.id);
              const open = chapterUnlocked(c, progress, world);
              const npc = NPCS.find((n) => n.id === c.npc)!;
              return (
                <div key={c.id} className={'mission-row' + (open || p ? '' : ' locked')}>
                  <b style={{ width: 28, color: 'var(--peacock-3)' }}>{c.number}</b>
                  <div style={{ flex: 1 }}>
                    <b>{loc(c.title, lang)}</b>
                    <div className="note">{c.summary} · {npc.name.replace(/ \(.*\)/, '')}</div>
                    {!open && !p && <div className="note lock-why">{!world.flags.met_principal ? tr(world.flags.prologue ? 'meetPrincipalFirst' : 'talkMaaFirst', lang) : !world.flags.met_class ? tr('meetClassFirst', lang) : fmt(tr('finishChapterFirst', lang), { n: c.number - 1 })}</div>}
                  </div>
                  <span className="stars-mini" aria-label={p?.status === 'completed' ? fmt(tr('starsOf', lang), { n: p.stars }) : tr(open ? 'available' : 'locked', lang)}>{p?.status === 'completed' ? '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : open ? '' : '🔒'}</span>
                  {open && p?.status !== 'completed' && <button className="btn small" onClick={() => onTravel(c.location)}>{tr('travel', lang)}</button>}
                </div>
              );
            })}
          </div>
          {([['home', HOME_MISSIONS], ['town', TOWN_MISSIONS]] as const).map(([key, list]) => { const title = tr(key, lang); return (<div key={key}>
          <h4 style={{ fontSize: 20, marginTop: 20 }}>{title}</h4>
          <div style={{ display: 'grid', gap: 8 }}>
            {list.map((m) => {
              const p = pr(m.id);
              const open = progress.some((x) => x.chapterId === m.unlockAfter && x.status === 'completed');
              const failed = m.failFlag && world.flags[m.failFlag];
              return (
                <div key={m.id} className={'mission-row' + (open ? '' : ' locked')}>
                  <div style={{ flex: 1 }}>
                    <b>{loc(m.title, lang)}</b>
                    <div className="note">{open ? m.summary : fmt(tr('unlocksAfter', lang), { n: CHAPTERS.find((c) => c.id === m.unlockAfter)?.number ?? '' })}{failed ? tr('consequences', lang) : ''}</div>
                  </div>
                  <span style={{ color: 'var(--marigold)', letterSpacing: 2 }}>{p?.status === 'completed' ? '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars) : open ? '' : '🔒'}</span>
                  {open && (p?.status !== 'completed' || failed) && <button className="btn small" onClick={() => onTravel(m.location)}>{tr('travel', lang)}</button>}
                </div>
              );
            })}
          </div>
          </div>); })}
        </div>
      </div>
    </div>
  );
}

export function CaseBoard({ lang, progress, solved }: { lang: Lang; progress: ChapterProgress[]; solved: boolean }) {
  const done = new Set(progress.filter((p) => p.status === 'completed').map((p) => p.chapterId));
  const clues = CHAPTERS.filter((c) => done.has(c.id) && SAGA[c.id]?.clue).map((c) => ({ n: c.number, ...SAGA[c.id].clue! }));
  return (
    <section className="case-board" aria-label={tr('caseBoard', lang)}>
      <h4>{tr('caseBoard', lang)}</h4>
      {solved && <p className="case-solved">{tr('caseSolved', lang)}</p>}
      {clues.length === 0 ? <p className="note">{tr('caseEmpty', lang)}</p> : (
        <ul>
          {clues.map((c) => (
            <li key={c.n} className={c.key ? 'key' : ''}>
              <b>{c.title}</b><span className="ch">{c.n}</span>
              <p>{c.text}</p>
              {c.key && <em>{tr('caseKey', lang)}</em>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AskTeacher({ npcId, backend, playerId, lang, ageBand, onClose }: { npcId: string; backend: Backend; playerId: string; lang: Lang; ageBand: '8-10' | '11-13' | '14-16'; onClose: () => void }) {
  const npc = NPCS.find((n) => n.id === npcId)!;
  const [q, setQ] = useState('');
  const [log, setLog] = useState<{ who: 'me' | 'them'; text: string; ai?: boolean }[]>([{ who: 'them', text: tr('askIntro', lang) }]);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: 1e6 }); }, [log]);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = q.trim();
    if (!question) return;
    setQ(''); setBusy(true);
    setLog((l) => [...l, { who: 'me', text: question }]);
    try {
      const r = await backend.ask({ playerId, npc: npcId, question: question.slice(0, 500), language: lang, ageBand });
      setLog((l) => [...l, { who: 'them', text: r.text, ai: r.source === 'ai' }]);
    } catch {
      setLog((l) => [...l, { who: 'them', text: tr('askError', lang) }]);
    } finally { setBusy(false); }
  };
  return (
    <div className="overlay">
      <div className="panel" style={{ width: 'min(560px, 100%)' }}>
        <div className="panel-head"><h3>{tr('ask', lang)}: {npc.name}</h3><button className="close-x" onClick={onClose} aria-label={tr('close', lang)}>×</button></div>
        <div className="chat" ref={box} style={{ maxHeight: '50vh' }}>
          {log.map((m, k) => <div key={k} className={'bubble ' + m.who}>{m.text}{m.ai && <span className="nm" style={{ marginTop: 4, color: '#7a8a8b', fontWeight: 400 }}>{tr('aiAnswer', lang)}</span>}</div>)}
          {busy && <div className="bubble them">…</div>}
        </div>
        <form className="panel-foot" onSubmit={send}>
          <input className="input" style={{ flex: 1, minHeight: 46, borderRadius: 12, border: '2px solid var(--line)', padding: '8px 12px', fontSize: 16 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('typeQuestion', lang)} maxLength={500} aria-label={tr('yourQuestion', lang)} />
          <button className="btn" disabled={busy || !q.trim()}>{tr('askBtn', lang)}</button>
        </form>
        <p className="note" style={{ padding: '0 20px 12px', margin: 0 }}>{tr('noPersonal', lang)}</p>
      </div>
    </div>
  );
}

/** Rotating circular minimap drawn on a canvas. */
export function Minimap({ game, objective }: { game: Game | null; objective: { x: number; z: number } | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = ref.current; if (!c || !game) return;
      const g = c.getContext('2d')!;
      const W = c.width = c.clientWidth * 2, H = c.height = c.clientHeight * 2;
      const pose = game.getPose();
      const scale = W / 90; // ~90 m across
      g.fillStyle = '#6f9e4a'; g.fillRect(0, 0, W, H);
      g.save();
      g.translate(W / 2, H / 2);
      g.rotate(pose.camYaw);
      g.scale(scale, scale);
      g.translate(-pose.x, -pose.z);
      for (const r of game.minimap.rects) { g.fillStyle = r.color; g.fillRect(r.box.minX, r.box.minZ, r.box.maxX - r.box.minX, r.box.maxZ - r.box.minZ); }
      if (objective) {
        g.fillStyle = '#ffb020'; g.strokeStyle = '#fff'; g.lineWidth = 0.5;
        g.beginPath(); g.arc(objective.x, objective.z, 2.2, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      g.restore();
      // objective arrow at edge when off-map
      if (objective) {
        const dx = objective.x - pose.x, dz = objective.z - pose.z;
        const dist = Math.hypot(dx, dz);
        if (dist * scale > W / 2 - 10) {
          const a = Math.atan2(dz, dx) + pose.camYaw;
          const r = W / 2 - 18;
          g.fillStyle = '#ffb020';
          g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 9, 0, Math.PI * 2); g.fill();
        }
      }
      // player arrow (always pointing up = camera forward), rotated by facing relative to camera
      g.save(); g.translate(W / 2, H / 2); g.rotate(-(pose.yaw - pose.camYaw) + Math.PI);
      g.fillStyle = '#fbf3e4'; g.strokeStyle = '#0e3b43'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, -16); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.fill(); g.stroke();
      g.restore();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [game, objective]);
  return <canvas className="minimap" ref={ref} aria-label="Minimap" />;
}

/** Virtual joystick for touch devices. */
export function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const handle = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    setKnob({ x, y }); onMove(x, -y);
  };
  return (
    <div className="joystick" ref={ref}
      onPointerDown={(e) => { active.current = e.pointerId; (e.target as HTMLElement).setPointerCapture(e.pointerId); handle(e); }}
      onPointerMove={(e) => { if (active.current === e.pointerId) handle(e); }}
      onPointerUp={() => { active.current = null; setKnob({ x: 0, y: 0 }); onMove(0, 0); }}
      onPointerCancel={() => { active.current = null; setKnob({ x: 0, y: 0 }); onMove(0, 0); }}>
      <i style={{ transform: `translate(${knob.x * 36}px, ${knob.y * 36}px)` }} />
    </div>
  );
}
