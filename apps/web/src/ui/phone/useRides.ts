// Ride booking state for the Savaari app, kept out of GamePage: quotes and fares, the booking (driver, plate,
// PIN, share-with-Maa, plate check), paying on arrival and the receipt. GamePage owns the engine and the world;
// this hook is handed what it needs.
import { useRef, useState, type MutableRefObject } from 'react';
import type { Lang, WorldState } from '@sajag/shared';
import { trp } from '@sajag/shared/src/i18nPhone';
import { canAfford, deduct, fareFor, type RideKind } from '../../state/wallet';
import { messageFlag } from '../../state/phone';
import type { PhoneRide, RideQuoteView, RideReceipt } from './RideApp';
import { fill } from './kit';

/** What the engine offers (stream A); every member optional so older engines still work (auto only). */
export interface RideEngine {
  rideQuote?(dest: string): { dest: string; distance: number; options: { kind: RideKind; pickupSec: number; tripSec: number }[] } | null;
  requestRide?(dest: string, kind?: RideKind): boolean;
  ride?: null | { phase: PhoneRide['phase']; dest: string; etaSec: number; kind?: RideKind; plate?: string; driver?: string; vehicleColor?: string };
  locations?: Record<string, { x: number; z: number; name?: string }>;
  getPose?(): { x: number; z: number };
}

const SEATS: Record<RideKind, number> = { moto: 1, auto: 3, cab: 4, black: 4 };
const DRIVERS = ['Ramesh Bhai Parmar', 'Salim Khan', 'Jignesh Chaudhary', 'Kanta Ben Solanki', 'Harish Rabari', 'Imran Sheikh', 'Bhavesh Thakor', 'Meena Ben Desai'];
const randPlate = () => {
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  return `GJ 08 ${L[Math.floor(Math.random() * L.length)]}${L[Math.floor(Math.random() * L.length)]} ${1000 + Math.floor(Math.random() * 9000)}`;
};

interface Booking {
  dest: string; destName: string; kind: RideKind; fare: number; pin: string; shared: boolean; plateOk: boolean | null;
  driver: string; plate: string; vehicleColor?: string; startAbs: number; prompted: boolean;
}

export function useRides(deps: {
  lang: Lang;
  engine: () => RideEngine | null;
  world: () => WorldState;
  patchWorld: (fn: (w: WorldState) => WorldState) => void;
  nowAbs: () => number;
  placeName: (id: string) => string;
  say: (text: string) => void;
  /** Called when the engine can't route a ride there. */
  noRoute: () => void;
}) {
  const d = useRef(deps); d.current = deps;
  const [booking, setBookingState] = useState<Booking | null>(null);
  const bookingRef: MutableRefObject<Booking | null> = useRef(booking);
  const setBooking = (b: Booking | null) => { bookingRef.current = b; setBookingState(b); };
  const [receipt, setReceipt] = useState<RideReceipt | null>(null);
  const t = (k: Parameters<typeof trp>[0], v?: Record<string, string | number>) => (v ? fill(trp(k, d.current.lang), v) : trp(k, d.current.lang));

  function quote(placeId: string): RideQuoteView | null {
    const e = d.current.engine();
    if (!e) return null;
    let q = e.rideQuote?.(placeId) ?? null;
    if (!q) {
      // Older engine: straight-line distance with a road factor, autos only.
      const l = e.locations?.[placeId], p = e.getPose?.();
      if (!l || !p) return null;
      const distance = Math.max(300, Math.hypot(l.x - p.x, l.z - p.z) * 1.35);
      q = { dest: placeId, distance, options: [{ kind: 'auto', pickupSec: 20, tripSec: distance / 10 }] };
    }
    const ref = q.options.find((o) => o.kind === 'auto') ?? q.options[0];
    // The clock moves about one game minute per 100 m driven; scale real seconds to game minutes with that.
    const k = ref && ref.tripSec > 0 ? (q.distance / 100) / ref.tripSec : 0.1;
    return {
      dest: q.dest, destName: d.current.placeName(placeId), distance: q.distance,
      options: q.options.map((o) => ({
        kind: o.kind, seats: SEATS[o.kind], fare: fareFor(o.kind, q!.distance),
        pickupMin: Math.max(1, Math.round(o.pickupSec * k)), tripMin: Math.max(1, Math.round(o.tripSec * k)),
      })),
    };
  }

  function shareMessages(b: Booking) {
    const at = d.current.nowAbs();
    const text = t('rideShareMsg', { kind: t(`ride_${b.kind}` as 'ride_auto'), plate: b.plate, driver: b.driver, place: b.destName });
    d.current.patchWorld((w) => ({ ...w, flags: { ...w.flags, ...messageFlag(`trip_${at}`, 'maa', text, at, true), ...messageFlag(`trip_${at}_r`, 'maa', t('rideShareReply'), at + 1) } }));
  }

  /** Books a ride; false (with a toast) if it can't be afforded or the engine has no route. */
  function book(placeId: string, kind: RideKind = 'auto', share = false): boolean {
    const e = d.current.engine();
    const q = quote(placeId);
    const opt = q?.options.find((o) => o.kind === kind) ?? q?.options[0];
    const fare = opt?.fare ?? fareFor(kind, 1500);
    if (!canAfford(d.current.world(), fare)) { d.current.say(t('rideNoMoney')); return false; }
    if (!e?.requestRide || !e.requestRide(placeId, opt?.kind ?? kind)) { d.current.noRoute(); return false; }
    const r = e.ride;
    const b: Booking = {
      dest: placeId, destName: d.current.placeName(placeId), kind: r?.kind ?? opt?.kind ?? 'auto', fare,
      pin: String(1000 + Math.floor(Math.random() * 9000)), shared: share, plateOk: null,
      driver: r?.driver ?? DRIVERS[Math.floor(Math.random() * DRIVERS.length)], plate: r?.plate ?? randPlate(), vehicleColor: r?.vehicleColor,
      startAbs: d.current.nowAbs(), prompted: false,
    };
    setBooking(b);
    setReceipt(null);
    const recent = [placeId, ...String(d.current.world().flags.ride_recent ?? '').split(',').filter((x) => x && x !== placeId)].slice(0, 4).join(',');
    d.current.patchWorld((w) => ({ ...w, flags: { ...w.flags, ride_recent: recent } }));
    if (share) shareMessages(b);
    return true;
  }

  /** Engine said "arrived": pay from the wallet and keep a receipt. */
  function arrived(): RideReceipt | null {
    const b = bookingRef.current;
    if (!b) return null;
    const before = d.current.world().coins;
    d.current.patchWorld((w) => deduct(w, b.fare, 'ride:' + b.kind));
    const paid = Math.min(Math.max(0, Math.floor(before)), b.fare);
    const rc: RideReceipt = { destName: b.destName, kind: b.kind, fare: b.fare, paid, driver: b.driver, plate: b.plate, minutes: Math.max(1, d.current.nowAbs() - b.startAbs) };
    setBooking(null);
    setReceipt(rc);
    d.current.say(t('ridePaidToast', { fare: `₹${paid}` }));
    return rc;
  }
  const cancelled = () => setBooking(null);

  /** The live ride for the phone, merged with the booking. `waiting` = the vehicle is at the kerb. */
  function view(r: { phase: PhoneRide['phase']; destName: string; etaSec: number; fast: boolean } | null): PhoneRide | null {
    if (!r) return null;
    const b = bookingRef.current;
    const live = d.current.engine()?.ride;
    return {
      // Once the vehicle has pulled up for this booking it counts as waiting until the player boards, even if
      // the engine nudges it along the kerb.
      ...r, destName: b?.destName ?? r.destName, waiting: r.phase === 'coming' && (r.etaSec <= 0.05 || !!b?.prompted),
      kind: live?.kind ?? b?.kind, plate: live?.plate ?? b?.plate, driver: live?.driver ?? b?.driver, vehicleColor: live?.vehicleColor ?? b?.vehicleColor,
      fare: b?.fare, pin: b?.pin, shared: b?.shared, plateOk: b?.plateOk ?? null,
    };
  }
  /** True once per booking when the vehicle pulls up and the plate has not been checked: open the phone. */
  function needsPlateCheck(r: { phase: PhoneRide['phase']; etaSec: number } | null) {
    const b = bookingRef.current;
    if (!b || !r || b.prompted || b.plateOk != null || !(r.phase === 'coming' && r.etaSec <= 0.05)) return false;
    setBooking({ ...b, prompted: true });
    return true;
  }

  return {
    booking, receipt, quote, book, arrived, cancelled, view, needsPlateCheck,
    recent: () => String(d.current.world().flags.ride_recent ?? '').split(',').filter(Boolean),
    share: (on: boolean) => { const b = bookingRef.current; if (!b) return; const nb = { ...b, shared: on }; setBooking(nb); if (on && !b.shared) shareMessages(nb); },
    plate: (ok: boolean) => { const b = bookingRef.current; if (b) setBooking({ ...b, plateOk: ok }); },
    rate: (n: number) => setReceipt((r) => (r ? { ...r, rated: n } : r)),
    clearReceipt: () => setReceipt(null),
  };
}
