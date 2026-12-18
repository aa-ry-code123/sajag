import { useEffect, useState } from 'react';
import { GoogleButton } from '../components/GoogleButton';
import { tr } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import { Logo } from '../components/Logo';
import { LangSelect } from './Landing';
import { HttpBackend } from '../api/http';
import { serverReachable } from '../api';

export function Auth() {
  const lang = useLang();
  const mode = useStore((s) => s.authMode);
  const backend0 = useStore((s) => s.backend)!;
  const notSynced = useStore((s) => s.notSynced);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [vault, setVault] = useState('');
  const [vault2, setVault2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [googleId, setGoogleId] = useState<string | null>(null);
  useEffect(() => { backend0.authConfig().then((c) => setGoogleId(c.googleClientId)).catch(() => {}); }, [backend0]);
  const reg = mode === 'register';
  const switchTo = (m: 'register' | 'login') => { setErr(''); store.set({ authMode: m }); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (reg && !consent) { setErr(tr('consentRequired', lang)); return; }
    // The Data Center starts with the account: its own password, set here.
    if (reg && vault !== vault2) { setErr(tr('vaultMismatch', lang)); return; }
    if (reg && vault === password) { setErr(tr('vaultDiffer', lang)); return; }
    setBusy(true);
    try {
      // The server was slow when the app opened: check again, so the account is made online (usable on every device).
      let backend = backend0;
      if (notSynced && await serverReachable(6000)) { backend = new HttpBackend(); store.set({ backend, notSynced: false }); }
      const me = reg
        ? await backend.register({ email, password, guardianName: name, consent: true })
        : await backend.login({ email, password });
      let account = me.account;
      if (reg) { await backend.setVault({ accountPassword: password, vaultPassword: vault }); account = { ...account, vaultConfigured: true }; }
      store.set({ account, players: me.players, route: 'profiles' });
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally { setBusy(false); }
  };

  const google = async (credential: string) => {
    setErr(''); setBusy(true);
    try {
      const me = await backend0.google({ credential, consent: reg ? consent : undefined, guardianName: reg && name ? name : undefined });
      store.set({ account: me.account, players: me.players, route: 'profiles' });
    } catch (e2) {
      const code = (e2 as { code?: string }).code;
      // A new family signing in with Google: ask for consent on the sign-up tab first.
      if (code === 'consent_needed') { store.set({ authMode: 'register' }); setErr(tr('consentRequired', lang)); }
      else setErr((e2 as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className="screen">
      <div className="topbar-mini"><LangSelect /></div>
      <form className="card auth-card" onSubmit={submit}>
        <div className="row auth-brand"><Logo size={40} /><span>SAJAG</span></div>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" aria-selected={reg} className={reg ? 'on' : ''} onClick={() => switchTo('register')}>{tr('regShort', lang)}</button>
          <button type="button" role="tab" aria-selected={!reg} className={!reg ? 'on' : ''} onClick={() => switchTo('login')}>{tr('login', lang)}</button>
        </div>
        <h2>{reg ? tr('register', lang) : tr('welcomeBack', lang)}</h2>
        <p className="note auth-intro">{reg ? <>{tr('authIntro', lang)} <b>{tr('authTime', lang)}</b></> : tr('loginIntro', lang)}</p>
        {err && <div className="error" role="alert">{err}</div>}
        {reg && (
          <div className="field"><label htmlFor="gn">{tr('guardianName', lang)}</label><input id="gn" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        )}
        <div className="field"><label htmlFor="em">{tr('email', lang)}</label><input id="em" type="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete={reg ? 'email' : 'username'} /></div>
        <div className="field"><label htmlFor="pw">{tr('password', lang)}</label>
          <div className="pw-wrap">
            <input id="pw" type={showPw ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={reg ? 'new-password' : 'current-password'} />
            <button type="button" className="pw-toggle" aria-controls="pw" aria-pressed={showPw} onClick={() => setShowPw(!showPw)}>{showPw ? tr('hidePw', lang) : tr('showPw', lang)}</button>
          </div>
          {reg && <span className="note">{tr('pwHint', lang)}</span>}</div>
        {reg && (
          <fieldset className="dc-signup">
            <legend>🔒 {tr('datacenter', lang)}</legend>
            <p className="note">{tr('vaultSignup', lang)}</p>
            <div className="field"><label htmlFor="vp">{tr('vaultPassword', lang)}</label><input id="vp" type="password" required minLength={6} value={vault} onChange={(e) => setVault(e.target.value)} autoComplete="new-password" /></div>
            <div className="field"><label htmlFor="vp2">{tr('repeatIt', lang)}</label><input id="vp2" type="password" required minLength={6} value={vault2} onChange={(e) => setVault2(e.target.value)} autoComplete="new-password" /></div>
          </fieldset>
        )}
        {reg && (
          <label className="consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{tr('consentText', lang)}</span>
          </label>
        )}
        <button className="btn block" disabled={busy}>{busy ? '…' : reg ? tr('register', lang) : tr('login', lang)}</button>
        {googleId && (!reg || consent) && (
          <>
            <div className="or-line"><span>{tr('orWord', lang)}</span></div>
            <GoogleButton clientId={googleId} text={reg ? 'signup_with' : 'signin_with'} locale={lang} onCredential={google} />
          </>
        )}
        {googleId && reg && !consent && <p className="note" style={{ textAlign: 'center' }}>{tr('googleConsent', lang)}</p>}
        <p className="auth-switch">
          {reg ? tr('haveAccountQ', lang) : tr('newHere', lang)}{' '}
          <button type="button" className="link" onClick={() => switchTo(reg ? 'login' : 'register')}>{reg ? tr('login', lang) : tr('ctaCreate', lang)}</button>
        </p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="link" onClick={() => store.set({ route: 'landing' })}>{tr('back', lang)}</button>
        </div>
        {backend0.mode === 'local' && <p className="note" style={{ textAlign: 'center' }}>{tr(notSynced ? 'offlineWarn' : 'offlineMode', lang)}</p>}
      </form>
    </div>
  );
}
