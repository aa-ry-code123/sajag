// Gigs: real deliveries around Palanpur. Pick a job in the Gigs app, go to the pickup in person (walk, cycle, drive
// or fly), then to the drop-off. Pay grows with distance; arriving within the time limit adds a tip. Some gigs need
// a vehicle you own (a passenger needs a car or scooter, cargo needs your own plane). The gig in progress lives in
// world flag 'gig' as JSON, so it survives a reload.
import type { WorldState } from '@sajag/shared';

type Flags = WorldState['flags'];

export type GigKind = 'tiffin' | 'parcel' | 'medicine' | 'grocery' | 'flowers' | 'books' | 'passenger' | 'cargo';

interface GigDef {
  emoji: string;
  /** Pickup and drop-off places (location ids; missing ones are skipped). */
  from: string[];
  to: string[];
  /** A stop on the way that must be passed (cargo flights circle a landmark). */
  via?: string[];
  /** Open hours, in minutes after midnight. */
  open: [number, number];
  base: number;
  perKm: number;
  /** A vehicle the player must own. Any vehicle works otherwise. */
  needs?: 'road' | 'plane';
  /** How close counts as arrived (metres). Flying stops are wider. */
  radius?: number;
}

export const GIGS: Record<GigKind, GigDef> = {
  tiffin: { emoji: '🍱', from: ['food_street'], to: ['papa_workshop', 'heera_bazaar', 'rto', 'hospital', 'old_bazaar', 'mall'], open: [11 * 60, 15 * 60], base: 40, perKm: 60 },
  parcel: { emoji: '📦', from: ['newspaper', 'mall'], to: ['kabir_home', 'zoya_home', 'palace', 'temple', 'chaman_bagh', 'heera_bazaar'], open: [9 * 60, 19 * 60], base: 35, perKm: 55 },
  medicine: { emoji: '💊', from: ['hospital'], to: ['kabir_home', 'zoya_home', 'old_city_gate', 'old_bazaar', 'palace'], open: [7 * 60, 22 * 60], base: 50, perKm: 70 },
  grocery: { emoji: '🛒', from: ['old_bazaar', 'mall'], to: ['kabir_home', 'zoya_home', 'temple', 'papa_workshop'], open: [8 * 60, 21 * 60], base: 30, perKm: 50 },
  flowers: { emoji: '🌼', from: ['old_bazaar'], to: ['temple', 'mithi_vav', 'palace'], open: [6 * 60, 11 * 60], base: 30, perKm: 50 },
  books: { emoji: '📚', from: ['mall', 'newspaper'], to: ['ground', 'courtyard', 'kirti_stambh', 'game_zone'], open: [8 * 60, 18 * 60], base: 30, perKm: 50 },
  passenger: { emoji: '🧳', from: ['old_city_gate', 'mall', 'hospital', 'temple'], to: ['airstrip', 'heera_bazaar', 'chaman_bagh', 'kirti_stambh', 'rto'], open: [6 * 60, 23 * 60], base: 80, perKm: 110, needs: 'road' },
  cargo: { emoji: '✈️', from: ['hangar'], via: ['kirti_stambh', 'palace', 'mithi_vav'], to: ['airstrip'], open: [7 * 60, 18 * 60], base: 400, perKm: 120, needs: 'plane', radius: 45 },
};

export interface Gig {
  k: GigKind;
  /** Stops in order (pickup, maybe a fly-over, drop-off), and the index of the next one. */
  stops: string[];
  next: number;
  pay: number;
  /** Real seconds allowed for a tip, and when the clock started (ms, set at pickup). */
  par: number;
  t0?: number;
  /** A made-up customer first name for the bubbles. */
  who: string;
}

const NAMES = ['Meena ben', 'Ramesh bhai', 'Farida aunty', 'Kiran', 'Joseph uncle', 'Lata ben', 'Harshad bhai', 'Simran', 'Ayesha', 'Govind kaka'];

type Loc = { x: number; z: number };
const dist = (a: Loc, b: Loc) => Math.hypot(a.x - b.x, a.z - b.z);

/** A route's length in metres through all its stops. */
export function routeLength(stops: string[], locs: Record<string, Loc>) {
  let m = 0;
  for (let i = 1; i < stops.length; i++) m += dist(locs[stops[i - 1]], locs[stops[i]]);
  return m;
}

/** Small seeded random, so the same hour shows the same offers after a reload. */
function rnd(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

/** Three offers for this game hour (only places that exist in the town, only gigs open right now). */
export function offers(day: number, minutes: number, locs: Record<string, Loc>): Gig[] {
  const r = rnd(day * 97 + Math.floor(minutes / 60));
  const kinds = (Object.keys(GIGS) as GigKind[]).filter((k) => minutes >= GIGS[k].open[0] && minutes < GIGS[k].open[1]);
  const out: Gig[] = [];
  for (let tries = 0; out.length < 3 && tries < 30 && kinds.length; tries++) {
    const k = kinds[Math.floor(r() * kinds.length)];
    const d = GIGS[k];
    const pick = (ids: string[]) => { const ok = ids.filter((id) => locs[id]); return ok.length ? ok[Math.floor(r() * ok.length)] : null; };
    const from = pick(d.from), to = pick(d.to.filter((id) => id !== from)), via = d.via ? pick(d.via) : null;
    if (!from || !to || (d.via && !via) || out.some((g) => g.k === k)) continue;
    const stops = via ? [from, via, to] : [from, to];
    const m = routeLength(stops, locs);
    out.push({ k, stops, next: 0, pay: Math.round((d.base + (m / 1000) * d.perKm) / 5) * 5, par: Math.round(25 + m / 6), who: NAMES[Math.floor(r() * NAMES.length)] });
  }
  return out;
}

export const activeGig = (f: Flags): Gig | null => { try { return f.gig ? (JSON.parse(String(f.gig)) as Gig) : null; } catch { return null; } };
export const gigFlag = (g: Gig | null) => ({ gig: g ? JSON.stringify(g) : null });
export const radiusOf = (g: Gig) => GIGS[g.k].radius ?? 7;

/** Can the player take this gig with what they own and the licences they hold? */
export function gigBlocked(g: Gig, f: Flags): 'road' | 'plane' | null {
  const need = GIGS[g.k].needs;
  if (need === 'plane') return f['own:plane'] && f.lic_pilot ? null : 'plane';
  if (need === 'road') return (f['own:car'] && f.lic_car) || (f['own:scooter'] && f.lic_scooter) ? null : 'road';
  return null;
}

/** The tip for arriving within the time limit: a quarter of the pay, more the faster you were. */
export function tipFor(g: Gig, now: number) {
  if (!g.t0) return 0;
  const used = (now - g.t0) / 1000;
  return used <= g.par ? Math.round((g.pay * (0.15 + 0.2 * (1 - used / g.par))) / 5) * 5 : 0;
}
