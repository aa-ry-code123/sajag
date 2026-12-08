// HUD pieces and small in-world moments: wellbeing meters, the ride banner, contextual hints, the
// result moment after a challenge, the postcard recorder, family nudges and the vendor / auto-stand sheets.
import { useEffect, useState } from 'react';
import { NPCS, fmt, tr, type Lang } from '@sajag/shared';
import { FOOD, type FoodId, type Meters } from '../state/wellbeing';
import { trp } from '@sajag/shared/src/i18nPhone';
import { npcColor } from './Dialogue';

const initials = (name: string) => name.replace(/\(.*\)/, '').split(/\s+/).filter((w) => w && !/^(mr|mrs|ms)\.?$/i.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

// ---------- Wellbeing meters ----------
const ICONS = {
  en: <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 1 3.5 9h3.6L6.4 15l6.1-8.4H8.8z" fill="currentColor" /></svg>,
  fo: <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="8" cy="8" r="2.6" fill="currentColor" /></svg>,
  mo: <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="currentColor" /><circle cx="5.8" cy="6.6" r="1" fill="var(--meter-ink)" /><circle cx="10.2" cy="6.6" r="1" fill="var(--meter-ink)" /><path d="M5 9.6c1.6 2 4.4 2 6 0" stroke="var(--meter-ink)" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>,
};
export function MeterChip({ m, lang }: { m: Meters; lang: Lang }) {
  const row = (k: keyof Meters, label: string) => {
    const v = Math.round(m[k]);
    return (
      <div className={`meter-row m-${k}${v < 30 ? ' low' : ''}`} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} title={`${label} ${v}%`}>
        <span className="meter-ic">{ICONS[k]}</span>
        <span className="meter-track"><i style={{ width: `${v}%` }} /></span>
      </div>
    );
  };
  return (
    <div className="meters">
      {row('en', tr('energy', lang))}
      {row('fo', tr('focusM', lang))}
      {row('mo', tr('mood', lang))}
    </div>
  );
}

// ---------- Ride banner ----------
export interface RideView { phase: 'coming' | 'boarding' | 'riding' | 'arrived'; destName: string; etaSec: number; fast: boolean }
export function RideBanner({ ride, lang, onFast, onCancel }: { ride: RideView; lang: Lang; onFast: (on: boolean) => void; onCancel: () => void }) {
  const waiting = ride.phase === 'coming' && ride.etaSec <= 0.05;
  const text = waiting ? tr('rideWaiting', lang) : ride.phase === 'coming' ? tr('rideComing', lang) : ride.phase === 'boarding' ? tr('rideBoarding', lang)
    : fmt(tr(ride.phase === 'riding' ? 'rideRiding' : 'rideArrived', lang), { place: ride.destName });
  return (
    <div className={`ride-banner phase-${ride.phase}${waiting ? ' waiting' : ''}`} role="status">
      <span className="ride-ic" aria-hidden="true">🛺</span>
      <div className="ride-txt"><b>{text}</b>{ride.phase !== 'arrived' && <small>{waiting ? ride.destName : `${ride.destName} · ${Math.max(1, Math.round(ride.etaSec))} s`}</small>}</div>
      {ride.phase !== 'arrived' && (
        <>
          <button type="button" className={'ride-fast' + (ride.fast ? ' on' : '')} aria-pressed={ride.fast} onClick={() => onFast(!ride.fast)}>⏩ {tr('rideFast', lang)}</button>
          {ride.phase !== 'riding' && <button type="button" className="ride-cancel" onClick={onCancel} aria-label={tr('rideCancel', lang)}>×</button>}
        </>
      )}
    </div>
  );
}

// ---------- Contextual hint ----------
export function Hint({ text, keys }: { text: string; keys?: string[] }) {
  return <div className="ctx-hint" role="note">{keys?.map((k) => <kbd key={k}>{k}</kbd>)}<span>{text}</span></div>;
}

// ---------- Result moment ----------
export function ResultMoment({ npc, stars, xp, coins, line, passed, lang, touch, onDone }: { npc: string; stars: number; xp: number; coins: number; line: string; passed: boolean; lang: Lang; touch?: boolean; onDone: () => void }) {
  const n = NPCS.find((x) => x.id === npc);
  const name = (n?.name ?? npc).replace(/ \(.*\)/, '');
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') { e.preventDefault(); onDone(); } };
    const t = setTimeout(() => window.addEventListener('keydown', k), 400);
    return () => { clearTimeout(t); window.removeEventListener('keydown', k); };
  }, [onDone]);
  return (
    <div className={'result-moment' + (passed ? '' : ' miss')} role="status" onClick={onDone}>
      <div className="rm-stars" aria-label={`${stars} / 3`}>{[1, 2, 3].map((s) => <i key={s} className={s <= stars ? 'on' : ''} style={{ animationDelay: `${s * 0.14}s` }}>★</i>)}</div>
      {(xp > 0 || coins > 0) && (
        <div className="rm-gain">
          {xp > 0 && <span>+{xp} <small>{tr('xp', lang)}</small></span>}
          {coins > 0 && <span>+{coins} <small>{tr('coins', lang)}</small></span>}
        </div>
      )}
      <div className="rm-say">
        <span className="rm-av" style={{ background: npcColor(npc) }} aria-hidden="true">{initials(name)}</span>
        <p><b>{name}</b>{line}</p>
      </div>
      <span className="rm-tap">{touch ? `${tr('tap', lang)} ▸` : tr('clickNext', lang)}</span>
    </div>
  );
}

// ---------- Postcard recorder: REC dot + viewfinder over the live 3D view ----------
export function Recorder({ place, lang, onDone }: { place: string; lang: Lang; onDone: () => void }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    const end = setTimeout(onDone, 3200);
    return () => { clearInterval(id); clearTimeout(end); };
  }, [onDone]);
  return (
    <div className="recorder" role="status" aria-label={`${tr('rec', lang)} ${place}`}>
      <i className="vf tl" /><i className="vf tr" /><i className="vf bl" /><i className="vf br" />
      <span className="rec"><b />{tr('rec', lang)} 00:0{Math.min(3, sec)}</span>
      <span className="rec-place">{place}</span>
      <span className="rec-grid" aria-hidden="true" />
    </div>
  );
}

// ---------- Family nudge (a voice from the next room) ----------
export function Nudge({ npc, text, onClose }: { npc: string; text: string; onClose: () => void }) {
  const n = NPCS.find((x) => x.id === npc);
  const name = (n?.name ?? npc).replace(/ \(.*\)/, '');
  useEffect(() => { const t = setTimeout(onClose, 7000); return () => clearTimeout(t); }, [onClose]);
  return (
    <button type="button" className="nudge" onClick={onClose}>
      <span className="nudge-av" style={{ background: npcColor(npc) }} aria-hidden="true">{initials(name)}</span>
      <span className="nudge-txt"><b>{name}</b>{text}</span>
    </button>
  );
}

// ---------- Bottom sheets: food stall and auto stand ----------
function Sheet({ title, sub, children, onClose, tone, lang }: { title: string; sub?: string; children: React.ReactNode; onClose: () => void; tone: 'food' | 'ride'; lang: Lang }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onClose]);
  return (
    <div className="sheet-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className={`sheet sheet-${tone}`} role="dialog" aria-modal="true" aria-label={title}>
        <i className="sheet-grab" aria-hidden="true" />
        <header><h3>{title}</h3>{sub && <p>{sub}</p>}<button type="button" className="sheet-x" onClick={onClose} aria-label={tr('close', lang)}>×</button></header>
        {children}
      </section>
    </div>
  );
}

export function FoodSheet({ vendor, coins, lang, onBuy, onClose }: { vendor?: string; coins: number; lang: Lang; onBuy: (f: FoodId) => void; onClose: () => void }) {
  return (
    <Sheet title={tr('foodTitle', lang)} sub={vendor ? `${vendor} · ${tr('foodSub', lang)}` : tr('foodSub', lang)} onClose={onClose} tone="food" lang={lang}>
      <ul className="menu-list">
        {(Object.keys(FOOD) as FoodId[]).map((id) => {
          const f = FOOD[id];
          return (
            <li key={id}>
              <button type="button" disabled={coins < f.price} onClick={() => onBuy(id)}>
                <span className="menu-ic" aria-hidden="true">{f.icon}</span>
                <span className="menu-name">{tr(`food_${id}` as 'food_chai', lang)}<small>⚡ +{f.en} · ☺ +{f.mo}</small></span>
                <span className="menu-price">₹{f.price}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="sheet-note">{trp('walletBalance', lang)}: <b>₹{coins}</b></p>
      {coins < Math.min(...Object.values(FOOD).map((f) => f.price)) && <p className="sheet-note broke" role="status">{trp('foodBroke', lang)}</p>}
    </Sheet>
  );
}

export function StandSheet({ places, lang, onPick, onClose }: { places: { id: string; name: string; area: string }[]; lang: Lang; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title={tr('standTitle', lang)} sub={tr('standSub', lang)} onClose={onClose} tone="ride" lang={lang}>
      <ul className="dest-list">
        {places.map((p) => (
          <li key={p.id}><button type="button" onClick={() => onPick(p.id)}><span className="dest-pin" aria-hidden="true" /><span>{p.name}</span><small>{p.area}</small></button></li>
        ))}
      </ul>
    </Sheet>
  );
}

// ---------- Loading screen ----------
export function Loading({ lang, leaving }: { lang: Lang; leaving: boolean }) {
  return (
    <div className={'loading' + (leaving ? ' out' : '')} aria-live="polite">
      <div className="ld-kite" aria-hidden="true"><i /></div>
      <p className="ld-title">Palanpur Diaries</p>
      <p className="ld-line">{tr('loadingLine', lang)}</p>
    </div>
  );
}
