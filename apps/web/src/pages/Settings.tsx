import { useEffect, useState } from 'react';
import { GoogleButton } from '../components/GoogleButton';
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
            <span className="note">{tr('profileLangNote', lang)} {tr('langNote', lang)}</span></div>
          <div className="field"><label>{tr('quality', lang)}</label>
            <div className="seg">{(['low', 'medium', 'high'] as Quality[]).map((q) => <button key={q} className={settings.quality === q ? 'on' : ''} onClick={() => set({ quality: q, qualityManual: true })}>{tr(`q_${q}`, lang)}</button>)}</div>
            <span className="note">{tr('lowNote', lang)}</span></div>
          <div className="row">
            <label className="row"><input type="checkbox" checked={settings.music} onChange={(e) => set({ music: e.target.checked })} /> {tr('music', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.sound} onChange={(e) => set({ sound: e.target.checked })} /> {tr('sound', lang)}</label>
            <label className="row"><input type="checkbox" checked={settings.voices !== false} onChange={(e) => set({ voices: e.target.checked })} /> {tr('voicesOn', lang)}</label>
            <label className="row"><input type="checkbox" checked={!!settings.bigText} onChange={(e) => set({ bigText: e.target.checked })} /> {tr('bigText', lang)}</label>
            <label className="row"><input type="checkbox" checked={!!settings.calm} onChange={(e) => set({ calm: e.target.checked })} /> {tr('calmMotion', lang)}</label>
          </div>
        </div>
        {account && <VaultSetup />}
        {account && <DangerZone />}
        <div className="row">
          <button className="btn ghost" style={{ color: '#fbf3e4' }} onClick={() => store.set({ route: account ? 'profiles' : 'landing' })}>{tr('back', lang)}</button>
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
    if (vault !== vault2) { setMsg({ ok: false, text: tr('vaultMismatch', lang) }); return; }
    try {
      await backend.setVault({ accountPassword: acctPw, vaultPassword: vault });
      store.set({ account: { ...account, vaultConfigured: true } });
      setMsg({ ok: true, text: tr('vaultSaved', lang) });
      setAcctPw(''); setVault(''); setVault2('');
    } catch (e2) { setMsg({ ok: false, text: (e2 as Error).message }); }
  };
  return (
    <form className="card" onSubmit={submit}>
      <h3 style={{ fontSize: 24 }}>{tr('parentArea', lang)}: {tr('datacenter', lang)}</h3>
      <p className="note" style={{ marginTop: 0 }}>
        {tr('vaultIntro', lang)} {tr(account.vaultConfigured ? 'vaultIsSet' : 'vaultNotSet', lang)}
      </p>
      {msg && <div className={msg.ok ? 'explain ok' : 'error'}>{msg.text}</div>}
      <div className="field"><label htmlFor="ap">{tr('acctPwConfirm', lang)}</label><input id="ap" type="password" required value={acctPw} onChange={(e) => setAcctPw(e.target.value)} autoComplete="current-password" /></div>
      <div className="field"><label htmlFor="vp">{tr('newVaultPw', lang)}</label><input id="vp" type="password" required minLength={6} value={vault} onChange={(e) => setVault(e.target.value)} autoComplete="new-password" /></div>
      <div className="field"><label htmlFor="vp2">{tr('repeatIt', lang)}</label><input id="vp2" type="password" required minLength={6} value={vault2} onChange={(e) => setVault2(e.target.value)} autoComplete="new-password" /></div>
      <button className="btn">{tr(account.vaultConfigured ? 'changePw' : 'setPw', lang)}</button>
      {backend.mode === 'server' && <p className="note">{tr('bioNote', lang)}</p>}
    </form>
  );
}

function DangerZone() {
  const lang = useLang();
  const backend = useStore((s) => s.backend)!;
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const account = useStore((s) => s.account);
  const [googleId, setGoogleId] = useState<string | null>(null);
  useEffect(() => { if (account?.google) backend.authConfig().then((c) => setGoogleId(c.googleClientId)).catch(() => {}); }, [account?.google, backend]);
  const gone = () => store.set({ account: null, players: [], player: null, route: 'landing' });
  return (
    <div className="card">
      <h3 style={{ fontSize: 22 }}>{tr('deleteTitle', lang)}</h3>
      <p className="note" style={{ marginTop: 0 }}>{tr('deleteNote', lang)}</p>
      {!open ? <button className="btn red small" onClick={() => setOpen(true)}>{tr('deleteBtn', lang)}</button> : (
        <form onSubmit={async (e) => { e.preventDefault(); try { await backend.deleteAccount(pw); store.set({ account: null, players: [], player: null, route: 'landing' }); } catch (e2) { setErr((e2 as Error).message); } }}>
          {err && <div className="error">{err}</div>}
          <div className="field"><label htmlFor="dp">{tr('deleteConfirmPw', lang)}</label><input id="dp" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div className="row"><button type="button" className="btn ghost small" onClick={() => setOpen(false)}>{tr('cancel', lang)}</button><button className="btn red small">{tr('deleteAll', lang)}</button></div>
          {googleId && (
            <>
              <p className="note">{tr('deleteWithGoogle', lang)}</p>
              <GoogleButton clientId={googleId} locale={lang} onCredential={async (c) => { try { await backend.deleteAccount('', c); gone(); } catch (e2) { setErr((e2 as Error).message); } }} />
            </>
          )}
        </form>
      )}
    </div>
  );
}
