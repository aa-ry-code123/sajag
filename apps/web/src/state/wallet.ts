// Money. `world.coins` is the player's rupees (₹). Pure helpers: every function returns a new WorldState.
//
// Ledger: one string flag `ledger` holding a JSON array of the last LEDGER_MAX entries, newest last:
//   [absMinute, amount (+earn / -spend), reason]
// `reason` is a short code (see LEDGER_LABEL in i18nPhone: 'food', 'ride:auto', 'job:kirana', 'pocket', 'fine',
// 'reward', 'start', 'rental', 'detention') or free text, which is shown as it is.
//
// Pocket money: ₹200 every Sunday from 6 AM (Papa sends a message); flag `pocket:<day>` marks it paid.
// Day 1 = Friday 1 January 2027, so Sundays are days 3, 10, 17...
import type { WorldState } from '@sajag/shared';
import { pushMessage } from './phone';

export type RideKind = 'auto' | 'moto' | 'cab' | 'black';

export const START_BALANCE = 150;
export const POCKET_MONEY = 200;
export const POCKET_HOUR = 6;
const LEDGER_MAX = 20;

export interface LedgerEntry { at: number; amount: number; reason: string }

/** 0 = Sunday ... 6 = Saturday. */
export const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;
let liveClock: (() => number | null) | null = null;
/** The game's live clock (absolute minutes), so entries made without a time (e.g. fines) are stamped correctly. */
export function setWalletClock(fn: (() => number | null) | null) { liveClock = fn; }
const clockAbs = (w: WorldState) => liveClock?.() ?? Number(w.flags.day ?? 1) * 1440 + Number(w.flags.minute ?? 450);

export function ledger(world: WorldState): LedgerEntry[] {
  const raw = world.flags.ledger;
  if (typeof raw !== 'string') return [];
  try {
    const a = JSON.parse(raw) as [number, number, string][];
    return Array.isArray(a) ? a.map(([at, amount, reason]) => ({ at, amount, reason })) : [];
  } catch { return []; }
}
function withEntry(world: WorldState, amount: number, reason: string, at?: number): WorldState {
  const list = ledger(world).map((e) => [e.at, e.amount, e.reason] as [number, number, string]);
  list.push([at ?? clockAbs(world), amount, reason.slice(0, 40)]);
  return { ...world, flags: { ...world.flags, ledger: JSON.stringify(list.slice(-LEDGER_MAX)) } };
}

export const balance = (world: WorldState) => Math.max(0, Math.floor(world.coins));
export const canAfford = (world: WorldState, n: number) => balance(world) >= n;

/** Pays `n` rupees. If the player cannot afford it, the world is returned unchanged (check canAfford first). */
export function spend(world: WorldState, n: number, reason: string, at?: number): WorldState {
  n = Math.round(n);
  if (n <= 0 || !canAfford(world, n)) return world;
  return withEntry({ ...world, coins: balance(world) - n }, -n, reason, at);
}
/** Takes up to `n` rupees (a fine or a cut can't push the balance below zero). */
export function deduct(world: WorldState, n: number, reason: string, at?: number): WorldState {
  const take = Math.min(balance(world), Math.round(n));
  return take > 0 ? withEntry({ ...world, coins: balance(world) - take }, -take, reason, at) : world;
}
export function earn(world: WorldState, n: number, reason: string, at?: number): WorldState {
  n = Math.round(n);
  if (n <= 0) return world;
  return withEntry({ ...world, coins: balance(world) + n }, n, reason, at);
}

/** New saves start with ₹150; older saves are topped up to it once. */
export function ensureWallet(world: WorldState): WorldState | null {
  if (world.flags.wallet_v) return null;
  const w = { ...world, flags: { ...world.flags, wallet_v: 1 } };
  const top = START_BALANCE - balance(w);
  return top > 0 ? earn(w, top, 'start') : withEntry(w, 0, 'start');
}

/** The next day (from `day`, inclusive) on which pocket money will arrive. */
export function nextPocketDay(world: WorldState, day: number): number {
  let d = day;
  if (weekday(d) === 0 && world.flags['pocket:' + d]) d++;
  while (weekday(d) !== 0) d++;
  return d;
}

const PAPA_TEXT: Record<string, string> = {
  en: 'Papa: Pocket money ₹200 sent 💸 Spend it wisely, beta. Rides add up fast!',
  hi: 'पापा: पॉकेट मनी ₹200 भेज दी 💸 समझदारी से खर्च करना, बेटा। सवारी का खर्च जल्दी बढ़ता है!',
  bn: 'বাবা: পকেট মানি ₹200 পাঠালাম 💸 বুঝে খরচ কোরো। রাইডের খরচ তাড়াতাড়ি বাড়ে!',
  mr: 'पप्पा: पॉकेट मनी ₹200 पाठवले 💸 विचार करून खर्च कर, बाळा. प्रवासाचा खर्च पटकन वाढतो!',
  te: 'నాన్న: పాకెట్ మనీ ₹200 పంపాను 💸 జాగ్రత్తగా ఖర్చు పెట్టు. రైడ్ ఖర్చులు త్వరగా పెరుగుతాయి!',
  ta: 'அப்பா: பாக்கெட் மணி ₹200 அனுப்பினேன் 💸 கவனமாகச் செலவு செய். சவாரிச் செலவு வேகமாகக் கூடும்!',
};

/** Sunday morning: pays pocket money once and drops Papa's message. Null when nothing is due. */
export function pocketMoneyDue(world: WorldState, clock: { day: number; minutes: number }, lang: string): WorldState | null {
  if (weekday(clock.day) !== 0 || clock.minutes < POCKET_HOUR * 60 || world.flags['pocket:' + clock.day]) return null;
  const at = clock.day * 1440 + clock.minutes;
  let w = earn(world, POCKET_MONEY, 'pocket', at);
  w = { ...w, flags: { ...w.flags, ['pocket:' + clock.day]: true } };
  return pushMessage(w, 'pocket_' + clock.day, 'papa', PAPA_TEXT[lang] ?? PAPA_TEXT.en, at);
}

// ---------- Rides ----------
export const FARES: Record<RideKind, { base: number; perKm: number }> = {
  auto: { base: 25, perKm: 12 },
  moto: { base: 15, perKm: 8 },
  cab: { base: 50, perKm: 16 },
  black: { base: 90, perKm: 26 },
};
/** Fare in rupees for a ride of `metres` (rounded to ₹5). */
export function fareFor(kind: RideKind, metres: number) {
  const f = FARES[kind];
  return Math.max(f.base, Math.round((f.base + (f.perKm * metres) / 1000) / 5) * 5);
}

// ---------- Jobs ----------
export type JobId = 'kirana' | 'tiffin' | 'workshop' | 'chores' | 'newspaper';
export const JOBS: Record<JobId, { pay: number; minutes: number; from: number; to: number }> = {
  kirana: { pay: 40, minutes: 45, from: 8 * 60, to: 21 * 60 },
  tiffin: { pay: 50, minutes: 60, from: 11 * 60, to: 16 * 60 },
  workshop: { pay: 40, minutes: 45, from: 9 * 60, to: 19 * 60 },
  chores: { pay: 20, minutes: 30, from: 6 * 60, to: 22 * 60 },
  newspaper: { pay: 30, minutes: 30, from: 5 * 60, to: 10 * 60 },
};
export const isJobId = (s: string): s is JobId => s in JOBS;
export const jobDoneToday = (world: WorldState, id: JobId, day: number) => Number(world.flags['job:' + id] ?? 0) === day;
export const jobOpen = (id: JobId, minutes: number) => minutes >= JOBS[id].from && minutes < JOBS[id].to;
export function payJob(world: WorldState, id: JobId, day: number, at?: number): WorldState {
  const w = earn(world, JOBS[id].pay, 'job:' + id, at);
  return { ...w, flags: { ...w.flags, ['job:' + id]: day } };
}
