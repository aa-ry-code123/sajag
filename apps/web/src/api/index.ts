import type { Backend } from './backend';
import { HttpBackend } from './http';
import { LocalBackend } from './local';

export { ApiError } from './backend';
export type { Backend } from './backend';

/** Uses the Sajag server when reachable; otherwise falls back to an on-device backend. */
export async function connectBackend(): Promise<Backend> {
  if (import.meta.env.VITE_STANDALONE === 'true') return new LocalBackend();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch('/api/health', { signal: ctrl.signal });
    clearTimeout(timer);
    if (res.ok) {
      const h = await res.json();
      if (h.ok && h.db) return new HttpBackend();
    }
  } catch { /* fall through */ }
  return new LocalBackend();
}
