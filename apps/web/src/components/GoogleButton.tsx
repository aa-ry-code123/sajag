// "Sign in with Google" button (Google Identity Services). Renders nothing until the script and client id are ready.
import { useEffect, useRef } from 'react';

interface Gis { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } }
let loading: Promise<Gis> | null = null;
function loadGis(): Promise<Gis> {
  const w = window as unknown as { google?: Gis };
  if (w.google?.accounts) return Promise.resolve(w.google);
  return (loading ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (w.google ? ok(w.google) : fail(new Error('Google sign-in did not load')));
    s.onerror = () => { loading = null; fail(new Error('Google sign-in did not load')); };
    document.head.appendChild(s);
  }));
}

export function GoogleButton({ clientId, text = 'continue_with', locale, onCredential }: {
  clientId: string; text?: 'continue_with' | 'signin_with' | 'signup_with'; locale?: string; onCredential: (credential: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  cb.current = onCredential;
  useEffect(() => {
    let live = true;
    loadGis().then((g) => {
      if (!live || !box.current) return;
      g.accounts.id.initialize({ client_id: clientId, callback: (r: { credential: string }) => cb.current(r.credential) });
      g.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', shape: 'pill', text, locale, width: 280 });
    }).catch(() => { /* blocked or offline: the email form still works */ });
    return () => { live = false; };
  }, [clientId, text, locale]);
  return <div className="google-btn" ref={box} />;
}
