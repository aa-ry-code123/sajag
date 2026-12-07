import { useEffect, useState } from 'react';
import { connectBackend } from './api';
import { store, useStore, startHistory } from './state/store';
import { Landing } from './pages/Landing';
import { ExtensionPage } from './pages/ExtensionPage';
import { Auth } from './pages/Auth';
import { Profiles } from './pages/Profiles';
import { SettingsPage } from './pages/Settings';
import { GamePage } from './pages/GamePage';
import { setAudio } from './audio/sound';

export function App() {
  const route = useStore((s) => s.route);
  const settings = useStore((s) => s.settings);
  const lang = useStore((s) => s.player?.language ?? s.settings.lang);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      const backend = await connectBackend();
      const me = await backend.me().catch(() => null);
      store.set({ backend, account: me?.account ?? null, players: me?.players ?? [] });
      startHistory();
      setBooting(false);
    })();
  }, []);
  useEffect(() => setAudio(settings), [settings]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  if (booting) return <div className="loading">SAJAG<div className="bar"><i /></div></div>;
  switch (route) {
    case 'auth': return <Auth />;
    case 'profiles': return <Profiles />;
    case 'settings': return <SettingsPage />;
    case 'game': return <GamePage />;
    case 'extension': return <ExtensionPage />;
    default: return <Landing />;
  }
}

/** Go to the play flow: login if needed, then the profile picker. */
export function goPlay() {
  const s = store.get();
  store.set({ route: s.account ? 'profiles' : 'auth', authMode: s.account ? s.authMode : 'register' });
}
