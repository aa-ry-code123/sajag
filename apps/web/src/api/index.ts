import type { Backend } from './backend';
import { HttpBackend } from './http';
import { LocalBackend } from './local';

export { ApiError } from './backend';
export type { Backend } from './backend';

/** True when the Sajag server and its database answer. Waits up to `timeoutMs` (the call takes 2-3 s on a cold start). */
export async function serverReachable(timeoutMs = 8000): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch('/api/health', { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return false;
    const h = await res.json();
    return !!(h.ok && h.db);
  } catch {
    return false;
  }
}

/**
 * Uses the Sajag server when reachable (8 s, then one retry); otherwise falls back to an on-device backend.
 * `fellBack` is true when the server should have been used but could not be reached: the app then shows a
 * "Not synced, saved on this device only" banner with a retry button, instead of failing silently.
 */
export async function connectBackend(): Promise<{ backend: Backend; fellBack: boolean }> {
  if (import.meta.env.VITE_STANDALONE === 'true') return { backend: new LocalBackend(), fellBack: false };
  if (await serverReachable() || await serverReachable()) return { backend: new HttpBackend(), fellBack: false };
  return { backend: new LocalBackend(), fellBack: true };
}
