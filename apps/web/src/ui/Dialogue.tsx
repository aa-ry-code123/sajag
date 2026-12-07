import { useEffect, useState } from 'react';
import { NPCS, SAGA_SPEAKERS, tr, type DialogueLine } from '@sajag/shared';
import { sfx } from '../audio/sound';
import { useLang } from '../state/store';

export interface Choice { label: string; action: () => void; kind?: 'primary' | 'ghost' }

const COLORS: Record<string, string> = { ...SAGA_SPEAKERS };
export function npcColor(id: string) {
  const n = NPCS.find((x) => x.id === id);
  return COLORS[id] ?? n?.look.top ?? '#145560';
}

/** Shows lines one at a time with a typewriter effect; the last line can offer choices. */
export function DialogueBox({ lines, choices, onDone, playerName }: { lines: DialogueLine[]; choices?: Choice[]; onDone: () => void; playerName: string }) {
  const lang = useLang();
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const line = lines[i];
  const full = line?.text ?? '';
  useEffect(() => { setShown(0); }, [i, lines]);
  useEffect(() => {
    if (shown >= full.length) return;
    const t = setTimeout(() => { setShown((s) => Math.min(full.length, s + 2)); if (shown % 6 === 0) sfx.talk(); }, 16);
    return () => clearTimeout(t);
  }, [shown, full]);
  const last = i >= lines.length - 1;
  const advance = () => {
    if (shown < full.length) { setShown(full.length); return; }
    if (!last) { setI(i + 1); return; }
    if (!choices?.length) onDone();
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') { e.preventDefault(); advance(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  if (!line) return null;
  const npc = NPCS.find((n) => n.id === line.speaker);
  const isPlayer = line.speaker === 'player';
  const name = isPlayer ? playerName : npc?.name ?? line.speaker;
  const color = isPlayer ? '#f4a62a' : npcColor(line.speaker);
  const initials = name.replace(/\(.*\)/, '').split(/\s+/).filter((w) => !/^(mr|mrs|ms)\.?$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="dialogue" onClick={advance} role="dialog" aria-live="polite">
      <div className="avatar" style={{ background: color, color: isLight(color) ? '#1c2526' : '#fff' }}>{initials}</div>
      <div>
        <div className="who">{name}{npc && <span className="role">{npc.role}</span>}</div>
        <div className="line">{full.slice(0, shown)}</div>
        {last && shown >= full.length && choices?.length ? (
          <div className="choices" onClick={(e) => e.stopPropagation()}>
            {choices.map((c, k) => <button key={k} className={'btn small ' + (c.kind === 'ghost' ? 'ghost' : '')} onClick={() => { sfx.click(); c.action(); }}>{c.label}</button>)}
          </div>
        ) : <div className="hint">{shown < full.length ? '' : tr(last ? 'clickToClose' : 'clickNext', lang)}</div>}
      </div>
    </div>
  );
}

function isLight(hex: string) {
  const c = hex.replace('#', '');
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 170;
}
