import { useEffect, useState } from 'react';
import { tr } from '@sajag/shared';
import { connectBackend, serverReachable } from './api';
import { store, useStore, startHistory } from './state/store';
import { ExtensionPage } from './pages/ExtensionPage';
import { Auth } from './pages/Auth';
import { Profiles } from './pages/Profiles';
import { SettingsPage } from './pages/Settings';
import { GamePage } from './pages/GamePage';
import { setAudio, setVoices } from './audio/sound';

export function App() {
  const route = useStore((s) => s.route);
  const settings = useStore((s) => s.settings);
  const account = useStore((s) => s.account);
  const lang = useStore((s) => s.player?.language ?? s.settings.lang);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      const { backend, fellBack } = await connectBackend();
      const me = await backend.me().catch(() => null);
      store.set({ backend, notSynced: fellBack, account: me?.account ?? null, players: me?.players ?? [] });
      startHistory();
      setBooting(false);
    })();
  }, []);
  useEffect(() => { setAudio(settings); setVoices(settings.voices !== false); }, [settings]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const bigText = useStore((s) => !!s.settings.bigText);
  const calm = useStore((s) => !!s.settings.calm);
  useEffect(() => { document.documentElement.classList.toggle('big-text', bigText); document.documentElement.classList.toggle('calm', calm); }, [bigText, calm]);

  if (booting) return <div className="loading">SAJAG<div className="bar"><i /></div></div>;
  return <>{page(route, !!account)}<NotSyncedBanner /></>;
}

/** One site: whoever opens it lands on the login (or their profiles when already signed in), then plays. */
function page(route: string, signedIn: boolean) {
  switch (route) {
    case 'auth': return <Auth />;
    case 'profiles': return <Profiles />;
    case 'settings': return <SettingsPage />;
    case 'game': return <GamePage />;
    case 'extension': return <ExtensionPage />;
    default: return signedIn ? <Profiles /> : <Auth />;
  }
}

/** Shown on every screen when the server could not be reached and progress is saved on this device only. */
function NotSyncedBanner() {
  const notSynced = useStore((s) => s.notSynced);
  const lang = useStore((s) => s.player?.language ?? s.settings.lang);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!notSynced) return null;
  const retry = async () => {
    setBusy(true); setFailed(false);
    // Reachable now: reload so the app starts on the server (sign in there to sync from now on).
    if (await serverReachable()) { window.location.reload(); return; }
    setBusy(false); setFailed(true);
  };
  return (
    <div className="sync-banner" role="alert">
      <span>⚠️ <b>{tr('notSynced', lang)}</b> {failed && <small>{tr('stillOffline', lang)}</small>}</span>
      <button type="button" className="btn small" disabled={busy} onClick={retry}>{busy ? '…' : tr('retrySync', lang)}</button>
    </div>
  );
}

/** Go to the play flow: login if needed, then the profile picker. */
export function goPlay() {
  const s = store.get();
  store.set({ route: s.account ? 'profiles' : 'auth', authMode: s.account ? s.authMode : 'register' });
}
