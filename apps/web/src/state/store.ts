import { useSyncExternalStore } from 'react';
import type { Account, Lang, Player, PlayerState } from '@sajag/shared';
import type { Backend } from '../api';
import type { Quality } from '../game/Game';

export type Route = 'landing' | 'auth' | 'profiles' | 'settings' | 'game';

export interface Settings { quality: Quality; music: boolean; sound: boolean; lang: Lang }

export interface AppState {
  backend: Backend | null;
  account: Account | null;
  players: Player[];
  route: Route;
  authMode: 'login' | 'register';
  player: Player | null;
  playerState: PlayerState | null;
  settings: Settings;
}

const SETTINGS_KEY = 'sajag.settings';
function loadSettings(): Settings {
  const isMobile = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const def: Settings = { quality: isMobile ? 'low' : 'high', music: true, sound: true, lang: 'en' };
  try { return { ...def, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') }; } catch { return def; }
}

let state: AppState = {
  backend: null, account: null, players: [], route: 'landing', authMode: 'register', player: null, playerState: null, settings: loadSettings(),
};
const subs = new Set<() => void>();

export const store = {
  get: () => state,
  set(patch: Partial<AppState>) {
    state = { ...state, ...patch };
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
