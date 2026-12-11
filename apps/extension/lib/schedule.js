// Drill scheduling rules (pure, testable in node).
export const HOUR = 3600_000;
export const DAY = 24 * HOUR;
export const MIN_GAP_MS = 4 * HOUR;          // never more than 1 drill per 4h
export const QUIET_START = 22;               // no drills 22:00-06:00 local time
export const QUIET_END = 6;
export const PENDING_TTL_MS = 12 * HOUR;     // an unclaimed drill expires
export const MAX_FREQUENCY = 14;             // drills per week, hard cap

export function isQuietHour(ts) {
  const h = new Date(ts).getHours();
  return h >= QUIET_START || h < QUIET_END;
}

/** Moves a timestamp out of quiet hours to 06:00 + up to 3h jitter. */
export function shiftOutOfQuiet(ts, rand = Math.random) {
  if (!isQuietHour(ts)) return ts;
  const d = new Date(ts);
  if (d.getHours() >= QUIET_START) d.setDate(d.getDate() + 1);
  d.setHours(QUIET_END, 0, 0, 0);
  return d.getTime() + Math.floor(rand() * 3 * HOUR);
}

/**
 * Next drill time. Mean interval is one week / frequency; each interval is randomised
 * (0.4x .. 1.6x) so drills are unpredictable. Respects min gap and quiet hours.
 */
export function nextDrillTime(now, frequency, lastDrillAt = 0, rand = Math.random) {
  const f = Math.max(0.25, Math.min(MAX_FREQUENCY, Number(frequency) || 0));
  const mean = (7 * DAY) / f;
  let t = now + mean * (0.4 + 1.2 * rand());
  t = Math.max(t, (lastDrillAt || 0) + MIN_GAP_MS, now + 15 * 60_000);
  return shiftOutOfQuiet(t, rand);
}

/** Whether a drill may be offered right now. */
export function canRunDrill(state, now) {
  if (!state) return { ok: false, reason: 'no_state' };
  if (!state.consent) return { ok: false, reason: 'no_consent' };
  if (!state.deviceToken) return { ok: false, reason: 'not_paired' };
  if (state.config && state.config.enabled === false) return { ok: false, reason: 'disabled' };
  if (state.pausedUntil && now < state.pausedUntil) return { ok: false, reason: 'paused' };
  if (isQuietHour(now)) return { ok: false, reason: 'quiet_hours' };
  if (state.lastDrillAt && now - state.lastDrillAt < MIN_GAP_MS) return { ok: false, reason: 'too_soon' };
  return { ok: true };
}

/**
 * Pick a drill id, avoiding the last few shown. Well-being drill only after long sessions. When the game says which
 * skill the child finds hardest (`focusIds` = drills for that skill), half the time a drill for it is picked.
 */
export function pickDrill(drillIds, recent = [], opts = {}, rand = Math.random) {
  const { longSession = false, wellbeingId = 'screen_time_nudge', focusIds = [] } = opts;
  let pool = drillIds.filter((id) => id !== wellbeingId || longSession);
  if (longSession && pool.includes(wellbeingId) && rand() < 0.5) return wellbeingId;
  const fresh = pool.filter((id) => !recent.slice(-4).includes(id));
  if (fresh.length) pool = fresh;
  const focus = pool.filter((id) => focusIds.includes(id));
  if (focus.length && rand() < 0.5) return focus[Math.floor(rand() * focus.length)];
  return pool[Math.floor(rand() * pool.length)];
}
