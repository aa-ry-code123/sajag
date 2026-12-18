import { useEffect, useRef, useState } from 'react';
import { CASE_QUESTION, SAGA, LANGUAGES, LANGUAGE_NAMES, NPCS, tr, type ChapterProgress, type Lang } from '@sajag/shared';
import type { Game, Quality } from '../game/Game';
import { BEATS } from '../state/content';
import { store, useStore } from '../state/store';
import type { Backend } from '../api';

export function PauseMenu({ lang, onResume, onQuit, onLang, onFamily }: { lang: Lang; onResume: () => void; onQuit: () => void; onLang: (l: Lang) => void; onFamily: () => void }) {
  const settings = useStore((s) => s.settings);
  const set = (p: Partial<typeof settings>) => store.set({ settings: { ...settings, ...p } });
  return (
    <div className="overlay">
      <div className="panel" style={{ width: 'min(460px, 100%)' }}>
        <div className="panel-head"><h3>⚙️ {tr('settings', lang)}</h3><button className="close-x" onClick={onResume} aria-label={tr('resume', lang)}>×</button></div>
        <div className="panel-body">
          <div className="field"><label>{tr('language', lang)}</label>
            <select value={lang} onChange={(e) => onLang(e.target.value as Lang)}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select>
            <span className="note">{tr('langNote', lang)}</span></div>
          <div className="field"><label>{tr('quality', lang)}</label>
            <div className="seg">{(['low', 'medium', 'high'] as Quality[]).map((q) => <button key={q} className={settings.quality === q ? 'on' : ''} onClick={() => set({ quality: q, qualityManual: true })}>{tr(`q_${q}`, lang)}</button>)}</div></div>
          <div className="row" style={{ marginBottom: 16 }}>
            <label className="row"><input type="checkbox" checked={settings.music} onChange={(e) => set({ music: e.target.checked })} /> {tr('music', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.sound} onChange={(e) => set({ sound: e.target.checked })} /> {tr('sound', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.voices !== false} onChange={(e) => set({ voices: e.target.checked })} /> {tr('voicesOn', lang)}</label>
          </div>
          <div className="row" style={{ marginBottom: 16 }}>
            <label className="row"><input type="checkbox" checked={!!settings.bigText} onChange={(e) => set({ bigText: e.target.checked })} /> {tr('bigText', lang)}</label>
            <label className="row"><input type="checkbox" checked={!!settings.calm} onChange={(e) => set({ calm: e.target.checked })} /> {tr('calmMotion', lang)}</label>
          </div>
          <button type="button" className="btn ghost block" style={{ marginBottom: 12 }} onClick={onFamily}>👨‍👩‍👧 {tr('familySettings', lang)}</button>
          <p className="note">{tr('controlsNote', lang)}</p>
        </div>
        <div className="panel-foot"><button className="btn ghost" onClick={onQuit}>{tr('quit', lang)}</button><button className="btn" onClick={onResume}>{tr('resume', lang)}</button></div>
      </div>
    </div>
  );
}

export function CaseBoard({ lang, progress, solved }: { lang: Lang; progress: ChapterProgress[]; solved: boolean }) {
  const done = new Set(progress.filter((p) => p.status === 'completed').map((p) => p.chapterId));
  const clues = BEATS().filter((c) => done.has(c.id) && SAGA[c.id]?.clue).map((c) => ({ id: c.id, act: c.act, ...SAGA[c.id].clue! }));
  return (
    <section className="case-board" aria-label={tr('caseBoard', lang)}>
      <h4>{CASE_QUESTION}</h4>
      {solved && <p className="case-solved">{tr('caseSolved', lang)}</p>}
      {clues.length === 0 ? <p className="note">{tr('caseEmpty', lang)}</p> : (
        <ul>
          {clues.map((c) => (
            <li key={c.id} className={c.key ? 'key' : ''}>
              <b>{c.title}</b>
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
