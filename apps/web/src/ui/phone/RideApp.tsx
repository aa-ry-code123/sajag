// Savaari: the ride app. Where to → choose a vehicle → finding a driver → driver card (plate, PIN, share trip)
// → live trip (plate check when it pulls up) → receipt with fare and rating. Safety is taught by doing.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang } from '@sajag/shared/src/types';
import {
  IconCall, IconChat, IconCheck, IconClock, IconPin, IconSearch, IconShare, IconShield, IconStar, IconWalk, IconWarn, IconMoon, IconWallet,
  VehicleArt, initials, makeT, rupees, type RideKind,
} from './kit';

export interface RideOptionView { kind: RideKind; pickupMin: number; tripMin: number; fare: number; seats: number }
export interface RideQuoteView { dest: string; destName: string; distance: number; options: RideOptionView[] }
export interface PhoneRide {
  phase: 'coming' | 'boarding' | 'riding' | 'arrived'; destName: string; etaSec: number; fast: boolean;
  kind?: RideKind; plate?: string; driver?: string; vehicleColor?: string; fare?: number; pin?: string;
  shared?: boolean; plateOk?: boolean | null; waiting?: boolean;
}
export interface RideReceipt { destName: string; kind: RideKind; fare: number; paid: number; driver: string; plate: string; minutes: number; rated?: number }
export interface RideDest { id: string; name: string; group: string; here: boolean }

export interface RideAppProps {
  lang: Lang; night: boolean; balance: number; pocketInDays: number; initialDest?: string | null;
  dests: RideDest[]; recent: string[];
  ride: PhoneRide | null; receipt: RideReceipt | null;
  quote: (placeId: string) => RideQuoteView | null;
  header: (title: string, opts?: { sub?: ReactNode; right?: ReactNode }) => ReactNode;
  onBook: (placeId: string, kind: RideKind, share: boolean) => boolean;
  onShare: (on: boolean) => void;
  onPlate: (ok: boolean) => void;
  onRate: (stars: number) => void;
  onReceiptDone: () => void;
  onFast: (on: boolean) => void;
  onCancel: () => void;
  onWalk: (placeId: string) => void;
  onWallet: () => void;
  onPutAway: () => void;
}

const KIND_ORDER: RideKind[] = ['moto', 'auto', 'cab', 'black'];
const MODEL: Record<RideKind, string> = { auto: 'Bajaj RE Auto', moto: 'Honda Activa', cab: 'Maruti Dzire', black: 'Toyota Camry' };
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const driverRating = (name: string) => (4.6 + (hash(name) % 4) / 10).toFixed(1);

export function RideApp(p: RideAppProps) {
  const t = makeT(p.lang);
  const [stage, setStage] = useState<'where' | 'choose' | 'night'>(p.initialDest ? 'choose' : 'where');
  const [dest, setDest] = useState<string | null>(p.initialDest ?? null);
  const [kind, setKind] = useState<RideKind | null>(null);
  const [q, setQ] = useState('');
  const [finding, setFinding] = useState(false);
  const [tip, setTip] = useState<'call' | 'msg' | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  // "Finding your driver" plays for a moment after booking, then the driver card appears.
  useEffect(() => { if (!finding) return; const id = window.setTimeout(() => setFinding(false), 2200); return () => window.clearTimeout(id); }, [finding]);

  const quote = useMemo(() => (dest ? p.quote(dest) : null), [dest]); // eslint-disable-line react-hooks/exhaustive-deps
  const label = (k: RideKind) => t(`ride_${k}` as 'ride_auto');

  if (p.receipt) return <Receipt {...p} r={p.receipt} />;
  if (p.ride && (finding || p.ride.phase !== 'arrived')) {
    return finding ? <Finding p={p} kind={p.ride.kind ?? 'auto'} /> : <Trip p={p} tip={tip} setTip={setTip} sent={sent} setSent={setSent} />;
  }

  // ---------- Where to? ----------
  if (stage === 'where' || !dest || !quote) {
    const term = q.trim().toLowerCase();
    const list = p.dests.filter((d) => !term || d.name.toLowerCase().includes(term));
    const recent = p.recent.map((id) => p.dests.find((d) => d.id === id)).filter((d): d is RideDest => !!d && !d.here).slice(0, 3);
    const groups = [...new Set(list.map((d) => d.group))];
    const pick = (id: string) => { setDest(id); setKind(null); setStage('choose'); };
    return (
      <>
        {p.header('Savaari', { sub: t('rideTagline'), right: <button type="button" className="sv-bal" onClick={p.onWallet}><IconWallet />{rupees(p.balance)}</button> })}
        <div className="ph-body sv sv-where">
          <div className="sv-hero" aria-hidden="true"><MapArt /></div>
          <label className="sv-search">
            <IconSearch />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('rideWhere')} aria-label={t('rideWhere')} />
          </label>
          {!term && recent.length > 0 && (
            <section className="sv-sec">
              <h3>{t('rideRecent')}</h3>
              <ul className="sv-list">
                {recent.map((d) => (
                  <li key={'r' + d.id}><button type="button" className="sv-dest" onClick={() => pick(d.id)}><span className="sv-dest-ic recent"><IconClock /></span><span className="sv-dest-name">{d.name}<small>{d.group}</small></span></button></li>
                ))}
              </ul>
            </section>
          )}
          {groups.map((g) => (
            <section className="sv-sec" key={g}>
              <h3>{g}</h3>
              <ul className="sv-list">
                {list.filter((d) => d.group === g).map((d) => (
                  <li key={d.id}>
                    <button type="button" className="sv-dest" disabled={d.here} onClick={() => pick(d.id)}>
                      <span className="sv-dest-ic"><IconPin /></span>
                      <span className="sv-dest-name">{d.name}{d.here && <small>{t('youAreHere')}</small>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {list.length === 0 && <p className="ph-empty">{t('rideNoMatch')}</p>}
        </div>
      </>
    );
  }

  // ---------- Choose a vehicle ----------
  const opts = KIND_ORDER.map((k) => quote.options.find((o) => o.kind === k)).filter((o): o is RideOptionView => !!o);
  const fastest = opts.reduce<RideOptionView | null>((b, o) => (!b || o.pickupMin + o.tripMin < b.pickupMin + b.tripMin ? o : b), null)?.kind;
  const cheapest = opts.reduce<RideOptionView | null>((b, o) => (!b || o.fare < b.fare ? o : b), null)?.kind;
  const affordable = opts.filter((o) => o.fare <= p.balance);
  const sel = opts.find((o) => o.kind === kind) ?? affordable.find((o) => o.kind === cheapest) ?? affordable[0] ?? null;
  const book = (share: boolean) => {
    if (!sel) return;
    if (p.onBook(quote.dest, sel.kind, share)) { setFinding(true); setStage('where'); setDest(null); setTip(null); setSent(null); }
  };
  if (stage === 'night' && sel) {
    return (
      <>
        {p.header(t('rideNightTitle'))}
        <div className="ph-body sv sv-night">
          <span className="sv-night-ic"><IconMoon /></span>
          <h3>{t('rideNightTitle')}</h3>
          <p>{t('rideNightBody')}</p>
          <button type="button" className="sv-cta" onClick={() => book(true)}><IconShare />{t('rideNightShare')}</button>
          <button type="button" className="sv-ghost" onClick={() => book(false)}>{t('rideNightSkip')}</button>
        </div>
      </>
    );
  }
  return (
    <>
      {p.header(quote.destName, { sub: quote.distance < 1000 ? t('rideM', { n: Math.max(10, Math.round(quote.distance / 10) * 10) }) : t('rideKm', { n: (quote.distance / 1000).toFixed(1) }) })}
      <div className="ph-body sv sv-choose">
        <div className="sv-route" aria-hidden="true"><MapArt route /></div>
        <ul className="sv-opts" role="radiogroup" aria-label={t('rideChoose')}>
          {opts.map((o) => {
            const can = o.fare <= p.balance;
            const on = sel?.kind === o.kind;
            return (
              <li key={o.kind}>
                <button type="button" role="radio" aria-checked={on} disabled={!can} className={`sv-opt k-${o.kind}${on ? ' on' : ''}`} onClick={() => setKind(o.kind)}>
                  <VehicleArt kind={o.kind} className="sv-opt-art" />
                  <span className="sv-opt-main">
                    <span className="sv-opt-name">{label(o.kind)} <small>· {o.seats} {t(o.seats === 1 ? 'rideSeat' : 'rideSeats')}</small></span>
                    <span className="sv-opt-meta">{t('rideAway', { n: o.pickupMin })} · {t('rideTrip', { n: o.tripMin })}</span>
                    <span className="sv-opt-tags">
                      {o.kind === fastest && <i className="fast">{t('rideFastest')}</i>}
                      {o.kind === cheapest && <i className="cheap">{t('rideCheapest')}</i>}
                      {!can && <i className="short">{t('rideNeedMore', { n: o.fare - p.balance })}</i>}
                    </span>
                  </span>
                  <span className="sv-opt-fare">{rupees(o.fare)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {affordable.length === 0 ? (
          <div className="sv-broke" role="status">
            <IconWallet />
            <div>
              <b>{t('broke')}</b>
              <p>{p.pocketInDays === 0 ? t('brokeToday') : t('brokeBody', { n: p.pocketInDays })}</p>
              <button type="button" className="sv-ghost dark" onClick={() => p.onWalk(quote.dest)}><IconWalk />{t('rideWalkInstead')}</button>
            </div>
          </div>
        ) : (
          <div className="sv-confirm">
            <p className="sv-pay"><IconWallet />{t('ridePayWallet', { n: rupees(p.balance) })}</p>
            <button type="button" className="sv-cta" disabled={!sel} onClick={() => (p.night ? setStage('night') : book(false))}>
              {sel ? t('rideConfirm', { kind: label(sel.kind), fare: rupees(sel.fare) }) : t('rideChoose')}
            </button>
            <button type="button" className="sv-ghost" onClick={() => setStage('where')}>{t('rideChange')}</button>
          </div>
        )}
      </div>
    </>
  );
}

function Finding({ p, kind }: { p: RideAppProps; kind: RideKind }) {
  const t = makeT(p.lang);
  return (
    <div className="ph-body sv sv-finding" role="status" aria-live="polite">
      <div className="sv-radar"><i /><i /><i /><VehicleArt kind={kind} className="sv-radar-art" /></div>
      <h3>{t('rideFinding')}</h3>
      <p>{t('rideFindingSub')}</p>
    </div>
  );
}

function Plate({ text }: { text: string }) {
  return <span className="sv-plate" aria-label={text}><i>IND</i>{text}</span>;
}

function Trip({ p, tip, setTip, sent, setSent }: { p: RideAppProps; tip: 'call' | 'msg' | null; setTip: (x: 'call' | 'msg' | null) => void; sent: string | null; setSent: (s: string | null) => void }) {
  const t = makeT(p.lang);
  const r = p.ride!;
  const kind = r.kind ?? 'auto';
  const driver = r.driver ?? 'Ramesh Bhai';
  const plate = r.plate ?? 'GJ 08 AU 4417';
  const steps: PhoneRide['phase'][] = ['coming', 'boarding', 'riding', 'arrived'];
  const si = steps.indexOf(r.phase);
  const waiting = !!r.waiting;
  const eta = Math.max(1, Math.round(r.etaSec));
  const status = waiting ? t('rideHere', { kind: t(`ride_${kind}` as 'ride_auto') })
    : r.phase === 'coming' ? t('rideComingIn', { n: eta }) : r.phase === 'boarding' ? t('rideBoardingNow') : t('rideRidingTo', { place: r.destName, n: eta });
  return (
    <>
      <header className="ph-head sv-trip-head">
        <div className="ph-head-text"><h2>{status}</h2><p>{r.destName}{r.fare ? ` · ${rupees(r.fare)}` : ''}</p></div>
      </header>
      <div className="ph-body sv sv-trip" aria-live="polite">
        <ol className="sv-steps" aria-label={t('rideStatus')}>
          {steps.slice(0, 3).map((s, i) => <li key={s} className={i < si ? 'done' : i === si ? 'now' : ''}>{t(`ridePhase_${s}` as 'ridePhase_coming')}</li>)}
        </ol>

        {waiting && r.plateOk == null && (
          <section className="sv-check" role="alertdialog" aria-label={t('ridePlateQ')}>
            <IconShield />
            <h3>{t('ridePlateQ')}</h3>
            <p>{t('ridePlateBody')}</p>
            <Plate text={plate} />
            <div className="sv-check-acts">
              <button type="button" className="sv-cta" onClick={() => p.onPlate(true)}><IconCheck />{t('ridePlateYes')}</button>
              <button type="button" className="sv-ghost dark" onClick={() => p.onPlate(false)}>{t('ridePlateNo')}</button>
            </div>
          </section>
        )}
        {r.plateOk === false && (
          <section className="sv-check bad" role="alert">
            <IconWarn />
            <h3>{t('ridePlateBadT')}</h3>
            <p>{t('ridePlateBad')}</p>
            <button type="button" className="sv-cta red" onClick={p.onCancel}>{t('rideCancel')}</button>
          </section>
        )}
        {waiting && r.plateOk === true && (
          <p className="sv-board-tip"><IconCheck />{t('ridePlateGood', { pin: r.pin ?? '----' })}</p>
        )}

        <section className="sv-driver">
          <div className="sv-driver-top">
            <span className="sv-av">{initials(driver)}<i><IconStar />{driverRating(driver)}</i></span>
            <div className="sv-driver-who">
              <b>{driver}</b>
              <span>{r.vehicleColor?.startsWith('#') ? <i className="sv-swatch" style={{ background: r.vehicleColor }} aria-hidden="true" /> : <>{r.vehicleColor || t(`rideColor_${kind}` as 'rideColor_auto')} · </>}{MODEL[kind]}</span>
              <Plate text={plate} />
            </div>
            <VehicleArt kind={kind} color={r.vehicleColor?.startsWith('#') ? r.vehicleColor : undefined} className="sv-driver-art" />
          </div>
          <div className="sv-pin">
            <span>{t('ridePin')}</span>
            <b aria-label={(r.pin ?? '').split('').join(' ')}>{(r.pin ?? '----').split('').map((d, i) => <i key={i}>{d}</i>)}</b>
            <small>{t('ridePinHelp')}</small>
          </div>
          <div className="sv-driver-acts">
            <button type="button" className={tip === 'call' ? 'on' : ''} onClick={() => setTip(tip === 'call' ? null : 'call')}><IconCall />{t('rideCall')}</button>
            <button type="button" className={tip === 'msg' ? 'on' : ''} onClick={() => setTip(tip === 'msg' ? null : 'msg')}><IconChat />{t('rideMsg')}</button>
          </div>
          {tip === 'call' && <p className="sv-tip" role="note">{t('rideCallTip')}</p>}
          {tip === 'msg' && (
            <div className="sv-tip" role="note">
              {sent ? <p className="sv-sent">✓ “{sent}”</p> : (
                <div className="sv-quick">
                  {(['rideQ1', 'rideQ2', 'rideQ3'] as const).map((k) => <button key={k} type="button" onClick={() => setSent(t(k))}>{t(k)}</button>)}
                </div>
              )}
              <p>{t('rideMsgTip')}</p>
            </div>
          )}
        </section>

        <section className="sv-share">
          <span className="sv-share-ic"><IconShare /></span>
          <span className="sv-share-txt"><b>{t('rideShare')}</b><small>{r.shared ? t('rideShareOn') : t('rideShareOff')}</small></span>
          <button type="button" role="switch" aria-checked={!!r.shared} aria-label={t('rideShare')} className={`ph-switch${r.shared ? ' on' : ''}`} onClick={() => p.onShare(!r.shared)}><i /></button>
        </section>

        <div className="sv-trip-acts">
          {r.phase !== 'arrived' && <button type="button" role="switch" aria-checked={r.fast} className={`sv-chip${r.fast ? ' on' : ''}`} onClick={() => p.onFast(!r.fast)}>⏩ {t('rideFastFwd')}</button>}
          {(r.phase === 'coming') && <button type="button" className="sv-chip danger" onClick={p.onCancel}>{t('rideCancel')}</button>}
          <button type="button" className="sv-cta slim" onClick={p.onPutAway}>{t(r.phase === 'coming' ? 'rideWaitRoad' : 'ridePutAway')}</button>
        </div>
      </div>
    </>
  );
}

function Receipt(p: RideAppProps & { r: RideReceipt }) {
  const t = makeT(p.lang);
  const { r } = p;
  const [stars, setStars] = useState(r.rated ?? 0);
  return (
    <div className="ph-body sv sv-receipt">
      <div className="sv-rc-top">
        <IconCheck />
        <h3>{t('rideArrivedAt', { place: r.destName })}</h3>
        <p>{t(`ride_${r.kind}` as 'ride_auto')} · {r.driver} · {r.minutes} {t('rideMin')}</p>
      </div>
      <div className="sv-rc-bill">
        <div><span>{t('rideFare')}</span><b>{rupees(r.fare)}</b></div>
        <div><span>{t('ridePaidWallet')}</span><b className={r.paid < r.fare ? 'short' : ''}>{rupees(r.paid)}</b></div>
        {r.paid < r.fare && <p className="sv-owed">{t('rideOwed', { n: rupees(r.fare - r.paid) })}</p>}
        <Plate text={r.plate} />
      </div>
      <div className="sv-rate">
        <p>{t('rideRate', { name: r.driver.split(' ')[0] })}</p>
        <div role="radiogroup" aria-label={t('rideRate', { name: r.driver })}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n}`} className={n <= stars ? 'on' : ''} onClick={() => { setStars(n); p.onRate(n); }}><IconStar /></button>
          ))}
        </div>
        {stars > 0 && <small>{t('rideThanks')}</small>}
      </div>
      <button type="button" className="sv-cta" onClick={p.onReceiptDone}>{t('done')}</button>
    </div>
  );
}

/** A stylised street map of Palanpur (decorative). With `route`, a route line from you to the pin. */
function MapArt({ route }: { route?: boolean }) {
  return (
    <svg viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="150" fill="#e9e4d8" />
      <path d="M0 120 C 80 100 140 130 320 95" stroke="#b9dcef" strokeWidth="14" fill="none" />
      <rect x="196" y="18" width="56" height="34" rx="6" fill="#cfe5c3" />
      <rect x="30" y="20" width="44" height="28" rx="6" fill="#cfe5c3" />
      <g stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round">
        <path d="M-10 70H330M110 -10V160M240 -10V160M-10 30 C 80 40 160 20 330 50" />
      </g>
      <g stroke="#f3d68a" strokeWidth="4" fill="none" strokeLinecap="round"><path d="M-10 70H330M110 -10V160" /></g>
      {route && <path d="M60 70H110V30 C 160 24 200 30 240 40V112" stroke="#16181d" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {route && <circle cx="60" cy="70" r="7" fill="#16181d" stroke="#fff" strokeWidth="3" />}
      <g transform={route ? 'translate(240 112)' : 'translate(160 70)'}>
        <circle r="16" fill="#ffd23d" opacity=".35" />
        <path d="M0 -2a10 10 0 0 0-10 10" fill="none" />
        <circle r="7" fill="#ffd23d" stroke="#16181d" strokeWidth="3" />
      </g>
    </svg>
  );
}
