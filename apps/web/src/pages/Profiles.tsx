import { goNative } from '../state/device';
import { useState } from 'react';
import { LANGUAGES, LANGUAGE_NAMES, fmt, tr, type AgeBand, type AvatarConfig, type Lang, type Player } from '@sajag/shared';
import { store, useStore, useLang } from '../state/store';
import { unlockAudio, sfx } from '../audio/sound';
import { LangSelect } from './Landing';
import { deviceSaves, moveOnline } from '../api/local';

const SKINS = ['#f1c9a5', '#d9a47a', '#c98c5f', '#a86e47', '#7a4b30'];
const HAIRS = ['#1b1512', '#3b2416', '#6b3e22', '#b07a3c'];
const OUTFITS = ['#1f2c55', '#7a1f2b', '#1f5a3a', '#4a3a6b'];

export function AvatarFace({ a, size = 130 }: { a: AvatarConfig; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ borderRadius: size * 0.23, background: '#ffe2b0' }}>
      <rect x="22" y="70" width="56" height="40" rx="18" fill="#f4f6fb" />
      <rect x="44" y="70" width="12" height="30" fill={a.outfit} />
      {a.hairStyle === 'long' && <rect x="26" y="34" width="48" height="40" rx="16" fill={a.hair} />}
      <circle cx="50" cy="45" r="22" fill={a.skin} />
      <path d={a.hairStyle === 'curly' ? 'M26 44 Q24 20 50 20 Q76 20 74 44 Q70 30 50 30 Q30 30 26 44Z' : 'M27 42 Q30 20 50 21 Q70 20 73 42 Q66 31 50 31 Q34 31 27 42Z'} fill={a.hair} />
      {a.hairStyle === 'curly' && [30, 40, 50, 60, 70].map((x) => <circle key={x} cx={x} cy={25} r="6" fill={a.hair} />)}
      {a.hairStyle === 'bun' && <circle cx="50" cy="17" r="8" fill={a.hair} />}
      <circle cx="42" cy="46" r="2.6" fill="#1a1410" /><circle cx="58" cy="46" r="2.6" fill="#1a1410" />
      <path d="M43 55 Q50 60 57 55" stroke="#7a3b2a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Profiles() {
  const lang = useLang();
  const players = useStore((s) => s.players);
  const account = useStore((s) => s.account);
  const backend = useStore((s) => s.backend)!;
  const [saves, setSaves] = useState(() => (backend.mode === 'server' ? deviceSaves() : []));
  const [creating, setCreating] = useState(players.length === 0 && saves.length === 0);
  const [loadingId, setLoadingId] = useState('');
  const [err, setErr] = useState('');
  const [moving, setMoving] = useState(false);
  const move = async () => {
    setMoving(true); setErr('');
    try {
      await moveOnline(backend, saves);
      const me = await backend.me();
      if (me) store.set({ players: me.players });
      setSaves([]);
    } catch (e) { setErr((e as Error).message); } finally { setMoving(false); }
  };

  const pick = async (p: Player) => {
    unlockAudio(); sfx.open();
    void goNative();   // phones and tablets: full screen, landscape (needs this tap)
    setLoadingId(p.id);
    try {
      const st = await backend.state(p.id);
      store.set({ player: p, playerState: st, route: 'game' });
    } catch (e) { setErr((e as Error).message); setLoadingId(''); }
  };

  if (creating) return <CreatePlayer onDone={(p) => { setCreating(false); if (p) pick(p); }} canCancel={players.length > 0} />;

  return (
    <div className="screen">
      <div className="topbar-mini"><LangSelect /><button className="btn small ghost" style={{ color: '#fbf3e4' }} onClick={() => store.set({ route: 'settings' })}>{tr('settings', lang)}</button></div>
      <div className="profiles">
        <h2>{tr('whoIsPlaying', lang)}</h2>
        {err && <div className="error">{err}</div>}
        {saves.length > 0 && (
          <div className="card move-card" role="status">
            <b>{tr('moveTitle', lang)}</b>
            <p>{fmt(tr('moveBody', lang), { names: saves.map((x) => x.player.name).join(', ') })}</p>
            <button type="button" className="btn small" disabled={moving} onClick={move}>{moving ? '…' : tr('moveBtn', lang)}</button>
          </div>
        )}
        <div className="profile-grid">
          {players.map((p) => (
            <button key={p.id} className="profile" onClick={() => pick(p)} disabled={!!loadingId}>
              <span className="face"><AvatarFace a={p.avatar} /></span>
              {loadingId === p.id ? '…' : p.name}
              <small>{LANGUAGE_NAMES[p.language]} · {p.ageBand}</small>
            </button>
          ))}
          <button className="profile" onClick={() => setCreating(true)}>
            <span className="face" style={{ background: 'rgba(255,255,255,.08)', border: '3px dashed rgba(251,243,228,.5)', fontSize: 54 }}>+</span>
            {tr('addPlayer', lang)}
          </button>
        </div>
        <p className="note" style={{ color: '#a9cbc6' }}>{fmt(tr('familyAccount', lang), { name: account?.guardianName ?? '', email: account?.email ?? '' })}</p>
        {backend.mode === 'server' && <p className="note" style={{ color: '#a9cbc6' }}>{fmt(tr('anyDevice', lang), { email: account?.email ?? '' })}</p>}
      </div>
    </div>
  );
}

function CreatePlayer({ onDone, canCancel }: { onDone: (p?: Player) => void; canCancel: boolean }) {
  const lang = useLang();
  const backend = useStore((s) => s.backend)!;
  const [name, setName] = useState('');
  const [age, setAge] = useState<AgeBand>('11-13');
  const [plang, setPlang] = useState<Lang>(lang);
  const [a, setA] = useState<AvatarConfig>({ skin: SKINS[2], hair: HAIRS[0], hairStyle: 'short', outfit: OUTFITS[0] });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const p = await backend.createPlayer({ name: name.trim(), avatar: a, ageBand: age, language: plang });
      store.set({ players: [...store.get().players, p] });
      onDone(p);
    } catch (e2) { setErr((e2 as Error).message); setBusy(false); }
  };

  return (
    <div className="screen">
      <div className="topbar-mini"><LangSelect /><button type="button" className="btn small ghost" style={{ color: '#fbf3e4' }} onClick={() => store.set({ route: 'settings' })}>{tr('settings', lang)}</button></div>
      <form className="card" style={{ width: 'min(620px, 100%)' }} onSubmit={submit}>
        <h2>{tr('addPlayer', lang)}</h2>
        {err && <div className="error">{err}</div>}
        <div className="row" style={{ alignItems: 'flex-start', gap: 22 }}>
          <AvatarFace a={a} size={140} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div className="field"><label htmlFor="pn">{tr('nickname', lang)}</label><input id="pn" required maxLength={24} value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('nicknameEg', lang)} />
              <span className="note">{tr('nicknameNote', lang)}</span></div>
            <div className="field"><label>{tr('skin', lang)}</label><div className="swatches">{SKINS.map((c) => <button type="button" key={c} aria-label={tr('skin', lang)} className={'swatch' + (a.skin === c ? ' on' : '')} style={{ background: c }} onClick={() => setA({ ...a, skin: c })} />)}</div></div>
            <div className="field"><label>{tr('hair', lang)}</label><div className="swatches">{HAIRS.map((c) => <button type="button" key={c} aria-label={tr('hair', lang)} className={'swatch' + (a.hair === c ? ' on' : '')} style={{ background: c }} onClick={() => setA({ ...a, hair: c })} />)}</div></div>
          </div>
        </div>
        <div className="field"><label>{tr('hairstyle', lang)}</label><div className="seg">{(['short', 'long', 'bun', 'curly'] as const).map((h) => <button type="button" key={h} className={a.hairStyle === h ? 'on' : ''} onClick={() => setA({ ...a, hairStyle: h })}>{tr(`hair_${h}`, lang)}</button>)}</div></div>
        <div className="field"><label>{tr('uniform', lang)}</label><div className="swatches">{OUTFITS.map((c) => <button type="button" key={c} aria-label={tr('uniform', lang)} className={'swatch' + (a.outfit === c ? ' on' : '')} style={{ background: c }} onClick={() => setA({ ...a, outfit: c })} />)}</div></div>
        <div className="field"><label>{tr('age', lang)}</label><div className="seg">{(['8-10', '11-13', '14-16'] as const).map((x) => <button type="button" key={x} className={age === x ? 'on' : ''} onClick={() => setAge(x)}>{x}</button>)}</div></div>
        <div className="field"><label htmlFor="pl">{tr('language', lang)}</label>
          <select id="pl" value={plang} onChange={(e) => setPlang(e.target.value as Lang)}>{LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_NAMES[l]}</option>)}</select></div>
        <div className="row end">
          {canCancel && <button type="button" className="btn ghost" onClick={() => onDone()}>{tr('close', lang)}</button>}
          <button className="btn" disabled={busy || !name.trim()}>{tr('play', lang)} ▸</button>
        </div>
      </form>
    </div>
  );
}
