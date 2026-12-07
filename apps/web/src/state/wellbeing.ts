// Wellbeing as a mechanic (docs/story.md): Energy, Focus and Mood, 0..100, kept in world flags
// en / fo / mo. Digital Wellbeing settings live in flags too:
//   dw_focus  Focus mode (non-family pings silenced, Reelz paused)
//   dw_bed    Bedtime mode (grayscale phone after 22:00, quiet pings)
//   dw_sum    Notification summary (non-family pings batched)
//   dw_timer  Reelz app timer in minutes (0 = none)
//   st:<day>  phone screen minutes that day; rz:<day> Reelz minutes that day
import type { WorldState } from '@sajag/shared';

type Flags = WorldState['flags'];
export interface Meters { en: number; fo: number; mo: number }

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export const clamp = (v: number) => Math.max(0, Math.min(100, v));
export const readMeters = (f: Flags): Meters => ({ en: num(f.en, 85), fo: num(f.fo, 80), mo: num(f.mo, 75) });
export const meterFlags = (m: Meters) => ({ en: Math.round(m.en * 10) / 10, fo: Math.round(m.fo * 10) / 10, mo: Math.round(m.mo * 10) / 10 });

export const lateNight = (minutes: number) => minutes >= 23 * 60 || minutes < 5 * 60;
export const bedtimeActive = (f: Flags, minutes: number) => !!f.dw_bed && (minutes >= 22 * 60 || minutes < 6 * 60);

/** Passing time: energy slowly drains (faster when up past 23:00); focus recovers when nothing pings;
 *  mood drifts back towards calm and rises while outdoors. */
export function tick(m: Meters, f: Flags, dtMin: number, ctx: { minutes: number; outdoors: boolean }): Meters {
  if (dtMin <= 0) return m;
  const late = lateNight(ctx.minutes);
  const focusGain = f.dw_focus ? 0.12 : bedtimeActive(f, ctx.minutes) ? 0.08 : 0.04;
  return {
    en: clamp(m.en - dtMin * (late ? 0.22 : 0.06)),
    fo: clamp(m.fo + dtMin * focusGain),
    mo: clamp(m.mo + dtMin * ((ctx.outdoors ? 0.05 : 0) + (m.mo < 60 ? 0.02 : 0)) - (late ? dtMin * 0.03 : 0)),
  };
}

/** A notification ping. Returns the change and whether it should buzz. */
export function ping(f: Flags, family: boolean, minutes: number): { dFocus: number; buzz: boolean } {
  if (family) return { dFocus: -1, buzz: true };
  if (f.dw_focus) return { dFocus: 0, buzz: false };
  if (bedtimeActive(f, minutes)) return { dFocus: -0.5, buzz: false };
  if (f.dw_sum) return { dFocus: -1, buzz: false };
  return { dFocus: -4, buzz: true };
}

/** One Reelz swipe: drains focus and mood a little (comparison posts sting more). */
export function swipe(m: Meters, f: Flags, kind: 'fun' | 'compare' | 'fake' | 'ad', minutes: number): Meters {
  const late = lateNight(minutes) ? 1.5 : 1;
  return {
    en: clamp(m.en - (lateNight(minutes) ? 1.2 : 0.2)),
    fo: clamp(m.fo - (f.dw_focus ? 1 : 2.5) * late),
    mo: clamp(m.mo - (kind === 'compare' ? 4 : kind === 'fake' ? 2 : 1) * late + (kind === 'fun' ? 0.4 : 0)),
  };
}

/** Sleep: a full morning before 23:00, partial after; the later, the groggier. */
export function sleep(m: Meters, minutes: number): Meters {
  const lateBy = minutes >= 23 * 60 ? minutes - 23 * 60 : minutes < 6 * 60 ? minutes + 60 : 0;
  const en = lateBy === 0 ? 100 : clamp(92 - lateBy * 0.35);
  return { en, fo: clamp(Math.max(m.fo, lateBy === 0 ? 90 : 60)), mo: clamp(m.mo + (lateBy === 0 ? 10 : 0)) };
}

export const FOOD = {
  chai: { price: 10, en: 14, mo: 5, icon: '☕' },
  khaman: { price: 15, en: 22, mo: 6, icon: '🟨' },
  dabeli: { price: 20, en: 30, mo: 8, icon: '🍔' },
} as const;
export type FoodId = keyof typeof FOOD;

export const screenKey = (day: number) => 'st:' + day;
export const reelzKey = (day: number) => 'rz:' + day;
