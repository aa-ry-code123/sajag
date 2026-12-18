import { useSyncExternalStore } from 'react';
import type { Account, Lang, Player, PlayerState } from '@sajag/shared';
import type { Backend } from '../api';
import type { Quality } from '../game/Game';

export type Route = 'landing' | 'auth' | 'profiles' | 'settings' | 'game' | 'extension';

export interface Settings { quality: Quality; music: boolean; sound: boolean; lang: Lang; /** The player chose the graphics themselves (else: suit the device). */ qualityManual?: boolean; /** Larger text everywhere. */ bigText?: boolean; /** People speak their lines out loud. */ voices?: boolean; /** Calmer motion (fewer animations). */ calm?: boolean }

export interface AppState {
  backend: Backend | null;
  /** The server could not be reached, so progress is only saved on this device (show the banner). */
  notSynced: boolean;
  account: Account | null;
  players: Player[];
  route: Route;
  authMode: 'login' | 'register';
  player: Player | null;
  playerState: PlayerState | null;
  settings: Settings;
}

import { defaultQuality } from './device';

const SETTINGS_KEY = 'sajag.settings';
function loadSettings(): Settings {
  // Graphics suit the device (phone low, tablet medium, laptop/PC high) until the player picks their own.
  const def: Settings = { quality: defaultQuality(), music: true, sound: true, lang: 'en' };
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') as Partial<Settings>;
    return { ...def, ...saved, quality: saved.qualityManual && saved.quality ? saved.quality : def.quality };
  } catch { return def; }
}

let state: AppState = {
  backend: null, notSynced: false, account: null, players: [], route: 'landing', authMode: 'register', player: null, playerState: null, settings: loadSettings(),
};
const subs = new Set<() => void>();

// ---------- Browser history: every screen has its own address, so Back and Forward work ----------
const HASH: Record<Route, string> = { landing: '', auth: '#/login', profiles: '#/play', settings: '#/settings', game: '#/game', extension: '#/extension' };
function hashOf(s: AppState) {
  if (s.route === 'auth') return s.authMode === 'register' ? '#/register' : '#/login';
  return HASH[s.route];
}
/** The screen an address asks for, adjusted to what is allowed right now (no game without a profile, and so on). */
function routeFromHash(hash: string, s: AppState): Partial<AppState> {
  const h = hash.replace(/^#\/?/, '');
  if (h === 'register' || h === 'login') return s.account ? { route: 'profiles' } : { route: 'auth', authMode: h };
  if (h === 'settings') return { route: 'settings' };
  if (h === 'extension') return { route: 'extension' };
  if (h === 'play') return { route: s.account ? 'profiles' : 'auth', authMode: s.account ? s.authMode : 'login' };
  if (h === 'game') return s.account && s.player ? { route: 'game' } : { route: s.account ? 'profiles' : 'auth' };
  return { route: 'landing' };
}
let fromHistory = false;
function syncHistory(prev: AppState) {
  if (typeof history === 'undefined' || fromHistory) return;
  const next = hashOf(state);
  if (next === hashOf(prev) && state.route === prev.route) return;
  const url = location.pathname + location.search + next;
  // Signing in or out replaces the entry, so Back never returns to a form that no longer applies.
  const replace = (prev.route === 'auth' && state.route === 'profiles') || (!state.account && prev.account);
  if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
}

export const store = {
  get: () => state,
  set(patch: Partial<AppState>) {
    const prev = state;
    state = { ...state, ...patch };
    if (patch.route !== undefined || patch.authMode !== undefined) syncHistory(prev);
    if (patch.settings) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings)); } catch { /* ignore */ } }
    subs.forEach((f) => f());
  },
  subscribe(f: () => void) { subs.add(f); return () => subs.delete(f); },
};

export function useStore<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => sel(state));
}

export function useLang(): Lang {
  return useStore((s) => s.player?.language ?? s.settings.lang);
}

/** Call once the app knows who is signed in: shows the screen in the address bar and follows Back/Forward. */
export function startHistory() {
  const apply = () => {
    fromHistory = true;
    try {
      const patch = routeFromHash(location.hash, state);
      // Leaving the game through Back returns to the profile picker, like the in-game quit button.
      if (state.route === 'game' && patch.route !== 'game') { patch.player = null; patch.playerState = null; }
      store.set(patch);
    } finally { fromHistory = false; }
    const want = hashOf(state);
    if (want !== location.hash && !(want === '' && location.hash === '')) history.replaceState(null, '', location.pathname + location.search + want);
  };
  apply();
  window.addEventListener('popstate', apply);
}
