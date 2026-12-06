// ExtensionLog shape validation and queue maintenance (pure).
export const ACTIONS = ['reported', 'dismissed', 'clicked_bait', 'entered_fake_form', 'ignored', 'checked_hint'];
export const SKILLS = ['phishing', 'passwords', 'privacy', 'social_engineering', 'cyberbullying', 'misinformation',
  'footprint', 'fraud', 'malware', 'ai', 'wellbeing'];
import { CATEGORIES } from './site.js';
export const MAX_AGE_MS = 30 * 24 * 3600_000;
const ALLOWED_KEYS = ['id', 'ts', 'drillId', 'skill', 'action', 'recognisedSigns', 'siteCategory', 'responseMs'];

/** Returns a clean copy with only allowed fields, or null if invalid. Strips anything extra (defence in depth). */
export function validateLog(log) {
  if (!log || typeof log !== 'object') return null;
  const { id, ts, drillId, skill, action, recognisedSigns, siteCategory, responseMs } = log;
  if (typeof id !== 'string' || id.length < 8 || id.length > 64) return null;
  if (!Number.isFinite(ts) || ts <= 0) return null;
  if (typeof drillId !== 'string' || !/^[a-z0-9_]{2,40}$/.test(drillId)) return null;
  if (!SKILLS.includes(skill)) return null;
  if (!ACTIONS.includes(action)) return null;
  if (!Array.isArray(recognisedSigns) || recognisedSigns.length > 8) return null;
  if (!recognisedSigns.every((s) => typeof s === 'string' && /^[a-z0-9_]{1,40}$/.test(s))) return null;
  if (!CATEGORIES.includes(siteCategory)) return null;
  if (!Number.isFinite(responseMs) || responseMs < 0) return null;
  return { id, ts, drillId, skill, action, recognisedSigns: [...recognisedSigns],
    siteCategory, responseMs: Math.min(Math.round(responseMs), 3600_000) };
}

export function hasOnlyAllowedKeys(obj) {
  return Object.keys(obj).every((k) => ALLOWED_KEYS.includes(k));
}

export function pruneQueue(queue, now) {
  return (queue || []).filter((l) => now - l.ts < MAX_AGE_MS);
}

/** Exponential backoff for sync retries: 1m, 2m, 4m ... capped at 6h. */
export function backoffMs(failures) {
  return Math.min(6 * 3600_000, 60_000 * Math.pow(2, Math.max(0, failures)));
}

export function newId() {
  const c = globalThis.crypto;
  if (c && c.randomUUID) return c.randomUUID();
  return 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
