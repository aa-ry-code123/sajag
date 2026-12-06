import { useState } from 'react';
import { tr } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import { Logo } from '../components/Logo';
import { LangSelect } from './Landing';

export function Auth() {
  const lang = useLang();
  const mode = useStore((s) => s.authMode);
  const backend = useStore((s) => s.backend)!;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (mode === 'register' && !consent) { setErr(tr('consentRequired', lang)); return; }
    setBusy(true);
    try {
      const me = mode === 'register'
        ? await backend.register({ email, password, guardianName: name, consent: true })
        : await backend.login({ email, password });
      store.set({ account: me.account, players: me.players, route: 'profiles' });
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <div className="screen">
      <div className="topbar-mini"><LangSelect /></div>
      <form className="card" onSubmit={submit}>
        <div className="row" style={{ marginBottom: 10 }}><Logo size={46} /><h2 style={{ margin: 0 }}>SAJAG</h2></div>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" className={mode === 'register' ? 'on' : ''} onClick={() => store.set({ authMode: 'register' })}>{tr('register', lang)}</button>
          <button type="button" role="tab" className={mode === 'login' ? 'on' : ''} onClick={() => store.set({ authMode: 'login' })}>{tr('login', lang)}</button>
        </div>
        {mode === 'register' && <p className="note" style={{ marginTop: 0 }}>{tr('authIntro', lang)}</p>}
        {err && <div className="error" role="alert">{err}</div>}
        {mode === 'register' && (
          <div className="field"><label htmlFor="gn">{tr('guardianName', lang)}</label><input id="gn" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        )}
        <div className="field"><label htmlFor="em">{tr('email', lang)}</label><input id="em" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div className="field"><label htmlFor="pw">{tr('password', lang)}</label><input id="pw" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
          {mode === 'register' && <span className="note">{tr('pwHint', lang)}</span>}</div>
        {mode === 'register' && (
          <label className="consent">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{tr('consentText', lang)}</span>
          </label>
        )}
        <button className="btn block" disabled={busy}>{busy ? '…' : mode === 'register' ? tr('register', lang) : tr('login', lang)}</button>
        <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
          <button type="button" className="link" onClick={() => store.set({ route: 'landing' })}>{tr('back', lang)}</button>
        </div>
        {backend.mode === 'local' && <p className="note" style={{ textAlign: 'center' }}>{tr('offlineMode', lang)}</p>}
      </form>
    </div>
  );
}
