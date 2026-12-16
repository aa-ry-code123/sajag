// The full-screen Case Board: a cork board of evidence where the player ties red kite string (manja)
// between clues that belong together. Correct links tie a little paper kite on the string and pin an
// insight note; enough insights unmask the Black Kite gang in the "who's who" file. Wrong links get a hint.
// State lives in world flags (state/caseboard.ts); this component only reports what the player did.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { CASE_CARDS, CASE_LINKS, GANG, fmt, tr, type CaseCard, type CaseGate, type ChapterProgress, type Lang, type WorldState } from '@sajag/shared';
import { trs } from '@sajag/shared/src/i18nStory';
import { CharacterCard } from './CharacterCard';
import { earnedCards, foundLinks, linkFound, memberRevealed, memberWaitsFor, tryLink, type LinkTry } from '../state/caseboard';
import { safeCity } from '../state/safecity';
import { SafeCityPanel } from './SafeCity';
import './caseboard.css';

const BW = 1400, BH = 920; // the board's own coordinate space
const CW = 172; // card width

type Flags = WorldState['flags'];
const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
const tilt = (id: string) => ((hash(id) % 70) - 35) / 10; // -3.5..3.5 deg
/** Card rows are squeezed a little so the bottom row (y ≈ 90%) still fits its tall cards on the board. */
const cy = (c: CaseCard) => 4 + c.y * 0.86;
const pinOf = (c: CaseCard) => ({ x: (c.x / 100) * BW, y: (cy(c) / 100) * BH - 54 });

export interface CaseBoardProps {
  lang: Lang;
  progress: ChapterProgress[];
  flags: Flags;
  /** The gate the story is waiting on, if any (its question is shown at the top). */
  gate: CaseGate | null;
  locations?: Record<string, { x: number; z: number; zone?: string }>;
  onLink: (r: Extract<LinkTry, { kind: 'new' }>) => void;
  onWrong: () => void;
  onSeen: (n: number) => void;
  onWalk?: (loc: string) => void;
  onClose: () => void;
}

export function CaseBoard({ lang, progress, flags, gate, locations, onLink, onWrong, onSeen, onWalk, onClose }: CaseBoardProps) {
  const cards = useMemo(() => earnedCards(progress, flags), [progress, flags]);
  const ids = useMemo(() => new Set(cards.map((c) => c.id)), [cards]);
  const links = foundLinks(flags).filter((l) => ids.has(l.a) && ids.has(l.b));
  const reachable = CASE_LINKS.filter((l) => ids.has(l.a) && ids.has(l.b)).length;
  const [picked, setPicked] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; x: number; y: number; x0: number; y0: number; over: string | null; moved: boolean } | null>(null);
  const [note, setNote] = useState<{ key: number; kind: 'insight' | 'hint' | 'known'; title?: string; text: string; at?: { x: number; y: number }; unmasked?: string[]; gate?: boolean } | null>(null);
  const [shake, setShake] = useState<string[]>([]);
  const [fresh, setFresh] = useState<string | null>(null);
  const [side, setSide] = useState<'who' | 'city' | null>(null);
  const [scale, setScale] = useState(1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const seenAtOpen = useRef(Number(flags.cbseen ?? 0));
  const city = safeCity(progress, flags);

  useEffect(() => { onSeen(cards.length); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (picked) setPicked(null); else if (side) setSide(null); else onClose(); }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose, picked, side]);

  // Fit the board: the whole board on wide screens; on small screens fit the height and scroll sideways.
  useLayoutEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      let s = Math.min(1.15, w / BW, h / BH);
      if (s < 0.6) s = Math.max(0.6, Math.min(1, h / BH));
      setScale(s);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toBoard = (cx: number, cy: number) => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: (cx - r.left) / scale, y: (cy - r.top) / scale };
  };
  const cardAt = (cx: number, cy: number) => {
    const el = document.elementFromPoint(cx, cy)?.closest('[data-card]') as HTMLElement | null;
    return el?.dataset.card ?? null;
  };

  function attempt(a: string, b: string) {
    setPicked(null);
    if (a === b) return;
    const r = tryLink(a, b, flags);
    const ca = CASE_CARDS.find((c) => c.id === a)!, cb = CASE_CARDS.find((c) => c.id === b)!;
    const mid = { x: ((ca.x + cb.x) / 2 / 100) * BW, y: ((cy(ca) + cy(cb)) / 2 / 100) * BH };
    if (r.kind === 'new') {
      onLink(r);
      setFresh(r.link.id);
      setNote({ key: Date.now(), kind: 'insight', title: r.link.insight.title, text: r.link.insight.text, at: mid, unmasked: r.members.map((m) => m.name), gate: !!r.gateOpened });
    } else if (r.kind === 'known') {
      setNote({ key: Date.now(), kind: 'known', title: r.link.insight.title, text: r.link.insight.text, at: mid });
    } else {
      onWrong();
      setShake([a, b]);
      setTimeout(() => setShake([]), 520);
      setNote({ key: Date.now(), kind: 'hint', title: trs('cbWrong', lang), text: r.hint });
    }
  }

  // ---- pointer: drag string from a card, or tap two cards ----
  function onCardDown(e: RPointerEvent, id: string) {
    if (e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const p = toBoard(e.clientX, e.clientY);
    setDrag({ from: id, x: p.x, y: p.y, x0: p.x, y0: p.y, over: null, moved: false });
  }
  function onMove(e: RPointerEvent) {
    if (!drag) return;
    const p = toBoard(e.clientX, e.clientY);
    const moved = drag.moved || Math.hypot(p.x - drag.x0, p.y - drag.y0) > 12;
    const over = moved ? cardAt(e.clientX, e.clientY) : null;
    setDrag({ ...drag, x: p.x, y: p.y, over: over && over !== drag.from ? over : null, moved });
  }
  function onUp(e: RPointerEvent) {
    if (!drag) return;
    const d = drag; setDrag(null);
    if (d.moved) {
      const target = cardAt(e.clientX, e.clientY);
      if (target && target !== d.from) attempt(d.from, target);
      return;
    }
    // A tap.
    if (picked && picked !== d.from) attempt(picked, d.from);
    else setPicked(picked === d.from ? null : d.from);
  }

  const dragFrom = drag?.moved ? CASE_CARDS.find((c) => c.id === drag.from) : null;
  const gateDone = gate ? gate.links.filter((id) => linkFound(flags, id)).length : 0;
  const newIds = new Set(cards.slice(seenAtOpen.current).map((c) => c.id));

  return (
    <div className="cbx" role="dialog" aria-modal="true" aria-label={trs('cbTitle', lang)}>
      <header className="cbx-top">
        <div className="cbx-q">
          <span className="cbx-q-pin" aria-hidden="true" />
          <p className="cbx-q-text">{gate ? gate.question : 'Who is Kaali Patang? Join the clues that belong together.'}</p>
          <p className="cbx-q-meta">
            {gate ? <span className="cbx-gate">{gateDone} / {gate.links.length}</span> : null}
            <span>{trs('cbLinks', lang, { n: links.length, m: reachable })}</span>
          </p>
        </div>
        <div className="cbx-tools">
          <button type="button" className={'cbx-tab' + (side === 'who' ? ' on' : '')} onClick={() => setSide(side === 'who' ? null : 'who')} aria-pressed={side === 'who'}>
            <KiteGlyph /> {trs('cbWho', lang)} <b>{GANG.filter((m) => memberRevealed(m, flags)).length}/{GANG.length}</b>
          </button>
          <button type="button" className={'cbx-tab city' + (side === 'city' ? ' on' : '')} onClick={() => setSide(side === 'city' ? null : 'city')} aria-pressed={side === 'city'}>
            <span className="cbx-meter" style={{ ['--p' as string]: `${city.percent}%` }} aria-hidden="true" /> {trs('scTitle', lang)} <b>{city.percent}%</b>
          </button>
          <button type="button" className="cbx-close" onClick={onClose} aria-label={trs('close', lang)}>×</button>
        </div>
      </header>

      <div className="cbx-main">
        <div className="cbx-wrap" ref={wrapRef}>
          <div className="cbx-board" ref={boardRef} style={{ width: BW * scale, height: BH * scale }}
            onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => setDrag(null)}
            onClick={(e) => { if (e.target === e.currentTarget) setPicked(null); }}>
            <div className="cbx-inner" style={{ transform: `scale(${scale})` }}>
              {cards.length === 0 && <p className="cbx-empty">{trs('cbEmpty', lang)}</p>}
              {cards.map((c) => (
                <Card key={c.id} c={c} picked={picked === c.id || drag?.from === c.id} over={drag?.over === c.id} shake={shake.includes(c.id)} fresh={newIds.has(c.id)}
                  onPointerDown={(e) => onCardDown(e, c.id)} onKey={() => (picked && picked !== c.id ? attempt(picked, c.id) : setPicked(picked === c.id ? null : c.id))} />
              ))}
              <svg className="cbx-strings" viewBox={`0 0 ${BW} ${BH}`} width={BW} height={BH} aria-hidden="true">
                <defs>
                  <linearGradient id="manja" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff5b6e" /><stop offset=".5" stopColor="#c8102e" /><stop offset="1" stopColor="#7d0a1c" /></linearGradient>
                </defs>
                {links.map((l) => {
                  const a = pinOf(CASE_CARDS.find((c) => c.id === l.a)!), b = pinOf(CASE_CARDS.find((c) => c.id === l.b)!);
                  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + Math.min(60, Math.hypot(b.x - a.x, b.y - a.y) * 0.08);
                  const d = `M${a.x} ${a.y} Q${mx} ${my + 18} ${b.x} ${b.y}`;
                  const kx = (a.x + 2 * mx + b.x) / 4, ky = (a.y + 2 * (my + 18) + b.y) / 4;
                  return (
                    <g key={l.id} className={'cbx-link' + (fresh === l.id ? ' fresh' : '')}>
                      <path d={d} className="manja-shadow" />
                      <path d={d} className="manja" pathLength={1} />
                      <path d={d} className="manja-glint" />
                      <g transform={`translate(${kx} ${ky})`} className="cbx-knot" onClick={() => setNote({ key: Date.now(), kind: 'known', title: l.insight.title, text: l.insight.text, at: { x: kx, y: ky } })}>
                        <path d="M0 -15 L11 0 L0 15 L-11 0 Z" fill="#f4c430" stroke="#7a4a00" strokeWidth="1.2" />
                        <path d="M0 -15 L0 15 M-11 0 L11 0" stroke="#7a4a00" strokeWidth=".9" />
                        <path d="M0 15 q-4 7 0 12 q4 5 0 10" fill="none" stroke="#c8102e" strokeWidth="1.6" />
                        <title>{l.insight.title}</title>
                      </g>
                    </g>
                  );
                })}
                {dragFrom && drag && (() => {
                  const a = pinOf(dragFrom);
                  return <path className="manja live" d={`M${a.x} ${a.y} Q${(a.x + drag.x) / 2} ${(a.y + drag.y) / 2 + 30} ${drag.x} ${drag.y}`} />;
                })()}
              </svg>
              {note && note.kind !== 'hint' && note.at && (
                <InsightNote key={note.key} note={note} lang={lang} onClose={() => setNote(null)} />
              )}
            </div>
          </div>
        </div>

        {side && (
          <aside className={'cbx-side ' + side}>
            {side === 'who' ? <WhosWho flags={flags} lang={lang} progress={progress} /> : (
              <SafeCityPanel lang={lang} progress={progress} flags={flags} locations={locations} onWalk={onWalk ? (l) => { onWalk(l); } : undefined} />
            )}
          </aside>
        )}
      </div>

      <footer className="cbx-foot" aria-live="polite">
        {note?.kind === 'hint' ? (
          <p className="cbx-hint" key={note.key}><b>{note.title}</b> {note.text}</p>
        ) : picked ? <p className="cbx-help on">{trs('cbPicked', lang)}</p> : <p className="cbx-help">{trs('cbHelp', lang)} <span className="cbx-count">{trs('cbClues', lang, { n: cards.length })}</span></p>}
      </footer>
    </div>
  );
}

function InsightNote({ note, lang, onClose }: { note: { kind: string; title?: string; text: string; at?: { x: number; y: number }; unmasked?: string[]; gate?: boolean }; lang: Lang; onClose: () => void }) {
  const x = Math.max(150, Math.min(BW - 150, note.at!.x)), y = Math.max(120, Math.min(BH - 140, note.at!.y));
  return (
    <div className={'cbx-insight' + (note.kind === 'insight' ? ' new' : '')} style={{ left: x, top: y }} role="status">
      <span className="cbx-insight-pin" aria-hidden="true" />
      <h3>{note.title}</h3>
      <p>{note.text}</p>
      {note.unmasked?.length ? <p className="cbx-unmask">{trs('cbNewMember', lang)}: <b>{note.unmasked.join(', ')}</b></p> : null}
      {note.gate ? <p className="cbx-gate-open">{trs('cbGateOpen', lang)}</p> : null}
      <button type="button" className="cbx-insight-ok" onClick={onClose}>OK</button>
    </div>
  );
}

function WhosWho({ flags, lang, progress }: { flags: Flags; lang: Lang; progress: ChapterProgress[] }) {
  const [open, setOpen] = useState<(typeof GANG)[number] | null>(null);
  return (
    <section className="cbx-who" aria-label={trs('cbWho', lang)}>
      {open && <CharacterCard lang={lang} onClose={() => setOpen(null)}
        person={{ name: open.name, role: open.role, color: open.victim ? '#5c8a5c' : open.place ? '#6b6b7b' : '#b3261e', about: open.text }} />}
      <h2>Kaali Patang</h2>
      <ol>
        {GANG.map((m) => {
          const on = memberRevealed(m, flags);
          const wait = on ? null : memberWaitsFor(m, progress, flags);
          return (
            <li key={m.id} className={(on ? 'on' : '') + (m.victim ? ' victim' : '') + (m.place ? ' place' : '') + (m.id === 'raja' ? ' boss' : '')}
              {...(on ? { role: 'button', tabIndex: 0, style: { cursor: 'pointer' }, onClick: () => setOpen(m), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(m); } } } : {})}>
              <span className="cbx-who-face" aria-hidden="true">{m.place ? <PlaceGlyph /> : <KiteGlyph victim={m.victim} lit={on} />}</span>
              <span className="cbx-who-body">
                <small>{m.role}</small>
                <b>{on ? m.name : '?'}</b>
                <span>{on ? m.text : m.unknown}</span>
                {wait && <em className="cbx-who-wait">{fmt(tr('comeBackAfter', lang), { n: wait })}</em>}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function KiteGlyph({ victim, lit }: { victim?: boolean; lit?: boolean }) {
  return (
    <svg viewBox="0 0 24 30" width="18" height="22" className={'kite-glyph' + (victim ? ' victim' : '') + (lit ? ' lit' : '')}>
      <path d="M12 1 L22 12 L12 23 L2 12 Z" />
      <path d="M12 1 V23 M2 12 H22" className="ribs" />
      <path d="M12 23 q-3 3 0 5 q3 2 0 4" className="tail" />
    </svg>
  );
}
function PlaceGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" className="kite-glyph place"><path d="M3 20 V10 L12 4 L21 10 V20 Z" /><path d="M9 20 v-6 h6 v6" className="ribs" /></svg>
  );
}

// ---------------- the evidence ----------------
function Card({ c, picked, over, shake, fresh, onPointerDown, onKey }: {
  c: CaseCard; picked: boolean; over: boolean; shake: boolean; fresh: boolean;
  onPointerDown: (e: RPointerEvent) => void; onKey: () => void;
}) {
  const style = { left: (c.x / 100) * BW - CW / 2, top: (cy(c) / 100) * BH - 58, ['--tilt' as string]: `${tilt(c.id)}deg` };
  return (
    <div className={`cbx-card k-${c.kind}${picked ? ' picked' : ''}${over ? ' over' : ''}${shake ? ' shake' : ''}${fresh ? ' fresh' : ''}${c.herring ? ' herring' : ''}`}
      style={style} data-card={c.id} tabIndex={0} role="button" aria-label={`${c.title}: ${c.big}. ${c.text}`}
      onPointerDown={onPointerDown} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey(); } }}>
      <span className="cbx-pin" aria-hidden="true" />
      <Evidence c={c} />
      <p className="cbx-card-title">{c.title}</p>
      <p className="cbx-card-text">{c.text}</p>
    </div>
  );
}

function Evidence({ c }: { c: CaseCard }) {
  switch (c.kind) {
    case 'plate':
      return <div className="ev-plate"><span className="ev-ind">IND</span><b>{c.big}</b></div>;
    case 'upi':
      return <div className="ev-receipt"><small>UPI · paid to</small><b>{c.big}</b><span className="ev-zig" aria-hidden="true" /></div>;
    case 'number':
      return <div className="ev-call"><span className="ev-call-ic" aria-hidden="true">✆</span><b>{c.big}</b><small>{c.id === 'c_cbi' ? 'video call · 11:48 PM' : 'incoming · 10:05 AM'}</small></div>;
    case 'voice':
      return (
        <div className="ev-voice">
          <span className="ev-play" aria-hidden="true">▶</span>
          <svg viewBox="0 0 100 24" aria-hidden="true">{Array.from({ length: 26 }, (_, i) => { const h = 4 + ((hash(c.id + i) % 17)); return <rect key={i} x={i * 3.9} y={12 - h / 2} width="2.2" height={h} rx="1" />; })}</svg>
          <b>{c.big}</b>
        </div>
      );
    case 'screenshot':
      return <div className="ev-shot"><span className="ev-shot-bar" aria-hidden="true" /><b>{c.big}</b></div>;
    case 'photo':
      return <div className="ev-photo"><PhotoArt id={c.id} /><b>{c.big}</b></div>;
    case 'doc':
      return <div className="ev-doc"><span className="ev-stamp">{c.id === 'c_rto' ? 'RTO · GJ-08' : 'NAGAR BANK'}</span><b>{c.big}</b></div>;
    default:
      return <div className="ev-note"><b>{c.big}</b></div>;
  }
}

/** Little drawings for the photo cards: a scooter, a school gate, an ATM, a film frame. */
function PhotoArt({ id }: { id: string }) {
  const kite = (x: number, y: number, s = 1) => <path d={`M${x} ${y - 6 * s} l${5 * s} ${6 * s} l${-5 * s} ${6 * s} l${-5 * s} ${-6 * s} z`} fill="#111" />;
  if (id === 'c_scooter') return (
    <svg viewBox="0 0 120 64" className="ev-art"><rect width="120" height="64" fill="#cfd8dc" /><rect y="46" width="120" height="18" fill="#90a4ae" />
      <circle cx="30" cy="48" r="9" fill="#263238" /><circle cx="88" cy="48" r="9" fill="#263238" /><path d="M24 40 h40 l10 -12 h10 l4 12 h-8 l-6 8 h-48z" fill="#546e7a" />
      <circle cx="56" cy="20" r="7" fill="#37474f" /><circle cx="70" cy="18" r="7" fill="#263238" />{kite(40, 40, 1.1)}</svg>
  );
  if (id === 'c_gate_photo') return (
    <svg viewBox="0 0 120 64" className="ev-art"><rect width="120" height="64" fill="#b0bec5" /><rect x="14" y="10" width="92" height="46" fill="none" stroke="#5d4037" strokeWidth="4" />
      <path d="M14 18 h92" stroke="#5d4037" strokeWidth="3" /><rect x="40" y="2" width="40" height="10" fill="#fff8e1" /><circle cx="70" cy="44" r="8" fill="none" stroke="#e53935" strokeWidth="2" />
      <rect x="0" y="0" width="120" height="64" fill="url(#glass)" opacity=".35" /><text x="86" y="60" fontSize="7" fill="#fff" opacity=".8">GJ 08 KP 07</text>
      <defs><linearGradient id="glass" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".6" stopColor="#fff" stopOpacity=".9" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs></svg>
  );
  if (id === 'c_skimmer') return (
    <svg viewBox="0 0 120 64" className="ev-art cctv"><rect width="120" height="64" fill="#37474f" /><rect x="10" y="8" width="34" height="50" fill="#607d8b" /><rect x="16" y="14" width="22" height="14" fill="#90caf9" />
      <rect x="22" y="34" width="12" height="4" fill="#ffca28" /><path d="M60 44 h44 l-6 -10 h-30z" fill="#cfd8dc" /><circle cx="68" cy="46" r="5" fill="#111" /><circle cx="96" cy="46" r="5" fill="#111" />
      <text x="4" y="62" fontSize="6" fill="#c5e1a5">CAM 02  05:52:14</text></svg>
  );
  if (id === 'c_meme_frame') return (
    <svg viewBox="0 0 120 64" className="ev-art"><rect width="120" height="64" fill="#212121" />{Array.from({ length: 8 }, (_, i) => <rect key={i} x={6 + i * 14} y="3" width="7" height="5" fill="#eee" />)}{Array.from({ length: 8 }, (_, i) => <rect key={'b' + i} x={6 + i * 14} y="56" width="7" height="5" fill="#eee" />)}
      <rect x="6" y="12" width="108" height="40" fill="#ffcc80" /><path d="M56 52 V22 h8 V52" fill="#8d6e63" /><path d="M52 22 h16 l-8 -8z" fill="#6d4c41" /></svg>
  );
  return <svg viewBox="0 0 120 64" className="ev-art"><rect width="120" height="64" fill="#cfd8dc" />{kite(60, 32, 2)}</svg>;
}

/** A small entry point for the phone's Case Board app and the journal: counts and a button. */
export function CaseBoardTeaser({ lang, progress, flags, onOpen }: { lang: Lang; progress: ChapterProgress[]; flags: Flags; onOpen: () => void }) {
  const n = earnedCards(progress, flags).length;
  const fresh = Math.max(0, n - Number(flags.cbseen ?? 0));
  const city = safeCity(progress, flags);
  return (
    <div className="cbx-teaser">
      <p>{trs('cbClues', lang, { n })}{fresh ? ` (${trs('cbNew', lang, { n: fresh })})` : ''}</p>
      <p>{trs('scTitle', lang)}: {city.percent}%</p>
      <button type="button" className="btn" onClick={onOpen}>{trs('cbOpen', lang)}</button>
    </div>
  );
}
