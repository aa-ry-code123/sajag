// The Data Center: parent-only dashboard behind the Data Center password (and optional biometrics).
import { useEffect, useRef, useState } from 'react';
import { SKILL_META, loc, tr, type ExtensionDevice, type Lang, type MasteryBand, type ParentReport, type Player } from '@sajag/shared';
import type { Backend } from '../api';
import { sfx } from '../audio/sound';

const BAND: Record<MasteryBand, { label: string; color: string }> = {
  expert: { label: 'Expert', color: '#45e0c0' }, proficient: { label: 'Proficient', color: '#8cc152' },
  developing: { label: 'Developing', color: '#f4a62a' }, needs_support: { label: 'Needs support', color: '#e2463c' }, not_assessed: { label: 'Not yet assessed', color: '#5d7a7f' },
};

export function DataCenterLock({ backend, vaultConfigured, biometric, lang, onUnlocked, onClose }: {
  backend: Backend; vaultConfigured: boolean; biometric: boolean; lang: Lang; onUnlocked: (token: string) => void; onClose: () => void;
}) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // Focus after the key that opened this screen (often "E") has finished, so it isn't typed into the field.
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 150); return () => clearTimeout(t); }, []);
  const unlock = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await backend.unlockVault(pw); sfx.good(); onUnlocked(r.vaultToken); } catch (e2) { sfx.bad(); setErr((e2 as Error).message); setBusy(false); }
  };
  const bio = async () => {
    setErr('');
    try { const r = await backend.unlockBiometric(); sfx.good(); onUnlocked(r.vaultToken); } catch (e2) { setErr((e2 as Error).message); }
  };
  return (
    <div className="overlay" style={{ background: 'rgba(2,12,15,.75)' }}>
      <div className="dc" style={{ width: 'min(460px, 100%)' }}>
        <div className="dc-head"><h3>{tr('datacenter', lang)}</h3><button className="close-x" onClick={onClose} aria-label="Close">×</button></div>
        <form className="dc-body lockscreen" onSubmit={unlock}>
          <svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="28" rx="6" fill="#45e0c0" /><path d="M22 28 V20 a10 10 0 0 1 20 0 V28" stroke="#45e0c0" strokeWidth="5" fill="none" /><circle cx="32" cy="41" r="4" fill="#0a1a20" /></svg>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, color: '#fff' }}>KAVACH: "{tr('restricted', lang)}"</div>
          {!vaultConfigured ? (
            <p style={{ maxWidth: 340 }}>No Data Center password has been set for this family yet. A parent can set one from the main menu: <b>Settings › Parent area</b>.</p>
          ) : (
            <>
              <p style={{ margin: 0, maxWidth: 340, fontSize: 14 }}>Children: this area is for parents and guardians. Please ask them to open it with you.</p>
              {err && <div className="error" style={{ width: '100%' }}>{err}</div>}
              <input type="password" placeholder={tr('vaultPassword', lang)} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" aria-label={tr('vaultPassword', lang)} style={{ width: '100%' }} ref={input} />
              <button className="btn teal block" disabled={busy || !pw}>{tr('unlock', lang)}</button>
              {biometric && <button type="button" className="btn ghost block" onClick={bio}>{tr('useBiometric', lang)}</button>}
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export function DataCenterDashboard({ backend, token, players, lang, biometricConfigured, onLock, onBiometricAdded }: {
  backend: Backend; token: string; players: Player[]; lang: Lang; biometricConfigured: boolean; onLock: () => void; onBiometricAdded: () => void;
}) {
  const [pid, setPid] = useState(players[0]?.id ?? '');
  const [report, setReport] = useState<ParentReport | null>(null);
  const [devices, setDevices] = useState<ExtensionDevice[]>([]);
  const [code, setCode] = useState<{ code: string; expiresAt: number } | null>(null);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const load = async () => {
    setErr('');
    try {
      setReport(await backend.report(pid, token));
      setDevices((await backend.devices(token)).filter((d) => d.playerId === pid));
    } catch (e) { setErr((e as Error).message); }
  };
  useEffect(() => { if (pid) load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pid]);

  const pair = async () => {
    setErr('');
    try { setCode(await backend.pairCode(pid, token)); } catch (e) { setErr((e as Error).message); }
  };
  const addBio = async () => {
    try { await backend.registerBiometric(token); setInfo('Fingerprint / face unlock added for this device.'); onBiometricAdded(); } catch (e) { setErr((e as Error).message); }
  };
  const r = report;
  return (
    <div className="overlay" style={{ background: 'rgba(2,12,15,.75)' }}>
      <div className="dc">
        <div className="dc-head dash">
          <h3>{tr('datacenter', lang)} <span className="dc-sub">Guardian console</span></h3>
          <select className="dc-child" value={pid} onChange={(e) => setPid(e.target.value)} aria-label="Child profile">{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className="btn small ghost" style={{ color: '#d8efe9' }} onClick={load}>Refresh</button>
          <button className="btn small red" onClick={onLock}>Lock &amp; leave</button>
        </div>
        <div className="dc-body">
          {err && <div className="error">{err}</div>}
          {info && <div className="explain ok">{info}</div>}
          {!r ? <p>Loading report…</p> : (
            <div className="grid">
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>Cyber safety score</h4>
                <div className="big">{r.overall}</div>
                <span className="band-lbl" style={{ background: BAND[r.overallBand].color, color: '#08221f' }}>{BAND[r.overallBand].label}</span>
                <p style={{ fontSize: 13, marginBottom: 0 }}>Weighted by difficulty and recency; real-world browser drills count 1.5×.</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>Missions completed</h4>
                <div className="big">{r.chaptersCompleted}<span style={{ fontSize: 24, color: '#7fa7a0' }}> / {r.chaptersTotal}</span></div>
                <p style={{ fontSize: 13, marginBottom: 0 }}>School chapters. Home missions appear in the skill scores.</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>Well-being (last 7 days)</h4>
                <div className="big">{r.wellbeing.sessionMinutesLast7d}<span style={{ fontSize: 22, color: '#7fa7a0' }}> min</span></div>
                <p style={{ fontSize: 13, marginBottom: 0 }}>{r.wellbeing.lateNightSessions ? `${r.wellbeing.lateNightSessions} late-night session(s) after 10 pm.` : 'No late-night play.'}</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 7' }}>
                <h4>{tr('skills', lang)}</h4>
                {r.skills.map((s) => (
                  <div className="skillbar" key={s.skill}>
                    <span>{loc(SKILL_META[s.skill].name, lang)}</span>
                    <span className="track"><i style={{ width: `${s.events ? Math.max(3, s.score) : 0}%`, background: BAND[s.band].color }} /></span>
                    <span className="v">{s.events ? s.score : '–'}</span>
                  </div>
                ))}
                <p style={{ fontSize: 12.5, color: '#7fa7a0', marginBottom: 0 }}>
                  {r.gaps.length ? <>Learning gaps: <b style={{ color: '#ffb4a8' }}>{r.gaps.map((g) => SKILL_META[g].name.en).join(', ')}</b>. </> : 'No learning gaps detected yet. '}
                  {r.strengths.length ? <>Strengths: <b style={{ color: '#9ff0d8' }}>{r.strengths.map((g) => SKILL_META[g].name.en).join(', ')}</b>.</> : ''}
                </p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 5' }}>
                <h4>{tr('recommendations', lang)}</h4>
                {r.recommendations.length ? (
                  <ul className="list">{r.recommendations.slice(0, 6).map((x, k) => <li key={k} className={'rec ' + x.priority}><b>{x.title}</b><div>{x.body}</div></li>)}</ul>
                ) : <p>Recommendations will appear once your child has played a few missions.</p>}
              </div>
              <div className="tile" style={{ gridColumn: 'span 7' }}>
                <h4>{tr('mistakes', lang)}</h4>
                {r.mistakes.length ? (
                  <ul className="list">{r.mistakes.slice(0, 10).map((m, k) => (
                    <li key={k}><span className="band-lbl" style={{ background: SKILL_META[m.skill].color, color: '#08221f', marginRight: 8 }}>{SKILL_META[m.skill].name.en}</span>
                      {m.source === 'extension' && <span className="band-lbl" style={{ background: '#2a5a61', marginRight: 8 }}>while browsing</span>}
                      {m.detail}<div style={{ fontSize: 12, color: '#7fa7a0' }}>{new Date(m.ts).toLocaleString()}</div></li>
                  ))}</ul>
                ) : <p>No mistakes recorded. 🎉</p>}
                <p style={{ fontSize: 12.5, color: '#7fa7a0', marginBottom: 0 }}>Talk about these calmly: mistakes in a safe game are how children avoid them in real life.</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 5' }}>
                <h4>Companion browser extension</h4>
                <p style={{ fontSize: 13.5, marginTop: 0 }}>Practice drills while browsing: {r.extension.drills} so far, {r.extension.reported} reported, {r.extension.clickedBait} where the bait was clicked. It never records passwords, payments, messages, URLs or page content.</p>
                {devices.map((d) => (
                  <div key={d.id} style={{ background: '#13313a', borderRadius: 12, padding: 10, marginBottom: 8, fontSize: 14 }}>
                    <b>{d.label}</b> <span style={{ color: '#7fa7a0' }}>paired {new Date(d.pairedAt).toLocaleDateString()}{d.lastSyncAt ? `, last sync ${new Date(d.lastSyncAt).toLocaleString()}` : ''}</span>
                    <div className="row" style={{ marginTop: 6 }}>
                      <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={d.enabled} onChange={async (e) => { const u = await backend.updateDevice(token, d.id, { enabled: e.target.checked }); setDevices(devices.map((x) => (x.id === d.id ? u : x))); }} /> Drills on</label>
                      <select value={d.frequency} onChange={async (e) => { const u = await backend.updateDevice(token, d.id, { frequency: Number(e.target.value) }); setDevices(devices.map((x) => (x.id === d.id ? u : x))); }} aria-label="Drills per week">
                        {[1, 2, 3, 5, 7].map((n) => <option key={n} value={n}>{n} per week</option>)}
                      </select>
                      <button className="btn small ghost" style={{ color: '#d8efe9' }} onClick={async () => { await backend.deleteDevice(token, d.id); setDevices(devices.filter((x) => x.id !== d.id)); }}>Remove</button>
                    </div>
                  </div>
                ))}
                {code ? (
                  <div><p style={{ fontSize: 13.5 }}>Open the SAJAG extension on your child's browser and enter this one-time code (valid 10 minutes):</p><span className="code">{code.code}</span></div>
                ) : <button className="btn small teal" onClick={pair}>Pair a browser</button>}
              </div>
              <div className="tile" style={{ gridColumn: 'span 12' }}>
                <h4>Security</h4>
                <div className="row">
                  {backend.biometricAvailable() && backend.mode === 'server' && !biometricConfigured && <button className="btn small teal" onClick={addBio}>Add fingerprint / face unlock</button>}
                  {biometricConfigured && <span>Biometric unlock is set up.</span>}
                  <span style={{ fontSize: 13, color: '#7fa7a0' }}>The console locks automatically after 15 minutes, or when you leave the building.</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
