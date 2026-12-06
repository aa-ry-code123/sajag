import { useState } from 'react';
import { LANGUAGES, LANGUAGE_NAMES, tr, type Lang } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import type { Quality } from '../game/Game';

export function SettingsPage() {
  const lang = useLang();
  const settings = useStore((s) => s.settings);
  const account = useStore((s) => s.account);
  const backend = useStore((s) => s.backend)!;
  const set = (patch: Partial<typeof settings>) => store.set({ settings: { ...settings, ...patch } });

  return (
    <div className="screen" style={{ alignItems: 'start' }}>
      <div style={{ width: 'min(620px, 100%)', display: 'grid', gap: 18 }}>
        <div className="card">
          <h2>{tr('settings', lang)}</h2>
          <div className="field"><label htmlFor="sl">{tr('language', lang)}</label>
            <select id="sl" value={settings.lang} onChange={(e) => set({ lang: e.target.value as Lang })}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select>
            <span className="note">Each player profile also has its own language.</span></div>
          <div className="field"><label>{tr('quality', lang)}</label>
            <div className="seg">{(['low', 'medium', 'high'] as Quality[]).map((q) => <button key={q} className={settings.quality === q ? 'on' : ''} onClick={() => set({ quality: q })}>{q}</button>)}</div>
            <span className="note">Use "low" on phones and older laptops.</span></div>
          <div className="row">
            <label className="row"><input type="checkbox" checked={settings.music} onChange={(e) => set({ music: e.target.checked })} /> {tr('music', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.sound} onChange={(e) => set({ sound: e.target.checked })} /> {tr('sound', lang)}</label>
          </div>
        </div>
        {account && <VaultSetup />}
        {account && <DangerZone />}
        <div className="row">
          <button className="btn ghost" style={{ color: '#fbf3e4' }} onClick={() => store.set({ route: account ? 'profiles' : 'landing' })}>← Back</button>
          {account && <button className="btn ghost" style={{ color: '#fbf3e4' }} onClick={async () => { await backend.logout(); store.set({ account: null, players: [], player: null, route: 'landing' }); }}>{tr('logout', lang)}</button>}
        </div>
      </div>
    </div>
  );
}

function VaultSetup() {
  const lang = useLang();
  const account = useStore((s) => s.account)!;
  const backend = useStore((s) => s.backend)!;
  const [acctPw, setAcctPw] = useState('');
  const [vault, setVault] = useState('');
  const [vault2, setVault2] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (vault !== vault2) { setMsg({ ok: false, text: 'The two Data Center passwords do not match.' }); return; }
    try {
      await backend.setVault({ accountPassword: acctPw, vaultPassword: vault });
      store.set({ account: { ...account, vaultConfigured: true } });
      setMsg({ ok: true, text: 'Saved. Use this password at the Data Center door in the game, west of Gruham.' });
      setAcctPw(''); setVault(''); setVault2('');
    } catch (e2) { setMsg({ ok: false, text: (e2 as Error).message }); }
  };
  return (
    <form className="card" onSubmit={submit}>
      <h3 style={{ fontSize: 24 }}>Parent area: {tr('datacenter', lang)}</h3>
      <p className="note" style={{ marginTop: 0 }}>
        The Data Center is a locked building inside the game where you can see your child's progress. Set a password only you know; it should differ from your account password.
        {account.vaultConfigured ? ' A password is set; you can change it here.' : ' No password is set yet.'}
      </p>
      {msg && <div className={msg.ok ? 'explain ok' : 'error'}>{msg.text}</div>}
      <div className="field"><label htmlFor="ap">Your account password (to confirm it's you)</label><input id="ap" type="password" required value={acctPw} onChange={(e) => setAcctPw(e.target.value)} autoComplete="current-password" /></div>
      <div className="field"><label htmlFor="vp">New {tr('vaultPassword', lang)}</label><input id="vp" type="password" required minLength={6} value={vault} onChange={(e) => setVault(e.target.value)} autoComplete="new-password" /></div>
      <div className="field"><label htmlFor="vp2">Repeat it</label><input id="vp2" type="password" required minLength={6} value={vault2} onChange={(e) => setVault2(e.target.value)} autoComplete="new-password" /></div>
      <button className="btn">{account.vaultConfigured ? 'Change password' : 'Set password'}</button>
      {backend.mode === 'server' && <p className="note">You can also add fingerprint or face unlock from inside the Data Center, on devices that support it.</p>}
    </form>
  );
}

function DangerZone() {
  const backend = useStore((s) => s.backend)!;
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="card">
      <h3 style={{ fontSize: 22 }}>Delete account and all data</h3>
      <p className="note" style={{ marginTop: 0 }}>Permanently removes the family account, every player profile, progress, assessment records and extension logs.</p>
      {!open ? <button className="btn red small" onClick={() => setOpen(true)}>Delete account…</button> : (
        <form onSubmit={async (e) => { e.preventDefault(); try { await backend.deleteAccount(pw); store.set({ account: null, players: [], player: null, route: 'landing' }); } catch (e2) { setErr((e2 as Error).message); } }}>
          {err && <div className="error">{err}</div>}
          <div className="field"><label htmlFor="dp">Type your account password to confirm</label><input id="dp" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="row"><button type="button" className="btn ghost small" onClick={() => setOpen(false)}>Cancel</button><button className="btn red small">Delete everything</button></div>
        </form>
      )}
    </div>
  );
}
