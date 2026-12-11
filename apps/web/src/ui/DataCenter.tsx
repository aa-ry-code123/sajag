// The Data Center: parent-only dashboard behind the Data Center password (and optional biometrics).
import { useEffect, useRef, useState } from 'react';
import { SKILL_META, fmt, loc, tr, type ExtensionDevice, type Lang, type MasteryBand, type ParentReport, type Player } from '@sajag/shared';
import type { Backend } from '../api';
import { sfx } from '../audio/sound';

const BAND: Record<MasteryBand, { color: string }> = {
  expert: { color: '#45e0c0' }, proficient: { color: '#8cc152' },
  developing: { color: '#f4a62a' }, needs_support: { color: '#e2463c' }, not_assessed: { color: '#5d7a7f' },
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
        <div className="dc-head"><h3>{tr('datacenter', lang)}</h3><button className="close-x" onClick={onClose} aria-label={tr('close', lang)}>×</button></div>
        <form className="dc-body lockscreen" onSubmit={unlock}>
          <svg viewBox="0 0 64 64"><rect x="14" y="28" width="36" height="28" rx="6" fill="#45e0c0" /><path d="M22 28 V20 a10 10 0 0 1 20 0 V28" stroke="#45e0c0" strokeWidth="5" fill="none" /><circle cx="32" cy="41" r="4" fill="#0a1a20" /></svg>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, color: '#fff' }}>KAVACH: "{tr('restricted', lang)}"</div>
          {!vaultConfigured ? (
            <p style={{ maxWidth: 340 }}>{tr('noVault', lang)} <b>{tr('settings', lang)} › {tr('parentArea', lang)}</b></p>
          ) : (
            <>
              <p style={{ margin: 0, maxWidth: 340, fontSize: 14 }}>{tr('childrenNote', lang)}</p>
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
    try { await backend.registerBiometric(token); setInfo(tr('bioAdded', lang)); onBiometricAdded(); } catch (e) { setErr((e as Error).message); }
  };
  const r = report;
  return (
    <div className="overlay" style={{ background: 'rgba(2,12,15,.75)' }}>
      <div className="dc">
        <div className="dc-head dash">
          <h3>{tr('datacenter', lang)} <span className="dc-sub">{tr('guardianConsole', lang)}</span></h3>
          <select className="dc-child" value={pid} onChange={(e) => setPid(e.target.value)} aria-label={tr('childProfile', lang)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className="btn small ghost" style={{ color: '#d8efe9' }} onClick={load}>{tr('refresh', lang)}</button>
          <button className="btn small red" onClick={onLock}>{tr('lockLeave', lang)}</button>
        </div>
        <div className="dc-body">
          {err && <div className="error">{err}</div>}
          {info && <div className="explain ok">{info}</div>}
          {!r ? <p>{tr('loadingReport', lang)}</p> : (
            <div className="grid">
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>{tr('safetyScore', lang)}</h4>
                <div className="big">{r.overall}</div>
                <span className="band-lbl" style={{ background: BAND[r.overallBand].color, color: '#08221f' }}>{tr(`band_${r.overallBand}`, lang)}</span>
                <p style={{ fontSize: 13, marginBottom: 0 }}>{tr('weightedNote', lang)}</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>{tr('missionsCompleted', lang)}</h4>
                <div className="big">{r.chaptersCompleted}<span style={{ fontSize: 24, color: '#7fa7a0' }}> / {r.chaptersTotal}</span></div>
                <p style={{ fontSize: 13, marginBottom: 0 }}>{tr('schoolChaptersNote', lang)}</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 4' }}>
                <h4>{tr('wellbeing7d', lang)}</h4>
                <div className="big">{r.wellbeing.sessionMinutesLast7d}<span style={{ fontSize: 22, color: '#7fa7a0' }}>{tr('minUnit', lang)}</span></div>
                <p style={{ fontSize: 13, marginBottom: 0 }}>{r.wellbeing.lateNightSessions ? fmt(tr('lateNight', lang), { n: r.wellbeing.lateNightSessions }) : tr('noLateNight', lang)}</p>
              </div>
              {r.kindness && (
                <div className="tile" style={{ gridColumn: 'span 12' }}>
                  <h4>{tr('kindTitle', lang)}</h4>
                  <div className="kind-grid">
                    <div><b>{r.kindness.checks}</b><span>{tr('kindChecks', lang)}</span></div>
                    <div><b>{r.kindness.softened}</b><span>{tr('kindSoftened', lang)}</span></div>
                    <div><b style={r.kindness.hurtfulSent ? { color: '#ffb4a8' } : undefined}>{r.kindness.hurtfulSent}</b><span>{tr('kindHurtful', lang)}</span></div>
                    <div><b>{r.kindness.privateKept} / {r.kindness.privateShared}</b><span>{tr('kindPrivate', lang)}</span></div>
                    <div><b>{r.kindness.repliesGood} / {r.kindness.replies}</b><span>{tr('kindReplies', lang)}</span></div>
                    <div><b>{r.kindness.episodes}</b><span>{tr('kindEpisodes', lang)}</span></div>
                  </div>
                  {r.kindness.worrySignals > 0 && <p className="kind-worry">💛 {fmt(tr('kindWorry', lang), { n: r.kindness.worrySignals })}</p>}
                  <p style={{ fontSize: 12.5, color: '#7fa7a0', marginBottom: 0 }}>{tr('kindNote', lang)}</p>
                </div>
              )}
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
                  {r.gaps.length ? <>{tr('learningGaps', lang)} <b style={{ color: '#ffb4a8' }}>{r.gaps.map((g) => loc(SKILL_META[g].name, lang)).join(', ')}</b>. </> : `${tr('noGaps', lang)} `}
                  {r.strengths.length ? <>{tr('strengths', lang)} <b style={{ color: '#9ff0d8' }}>{r.strengths.map((g) => loc(SKILL_META[g].name, lang)).join(', ')}</b>.</> : ''}
                </p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 5' }}>
                <h4>{tr('recommendations', lang)}</h4>
                {r.recommendations.length ? (
                  <ul className="list">{r.recommendations.slice(0, 6).map((x, k) => <li key={k} className={'rec ' + x.priority}><b>{x.title}</b><div>{x.body}</div></li>)}</ul>
                ) : <p>{tr('recsLater', lang)}</p>}
              </div>
              <div className="tile" style={{ gridColumn: 'span 7' }}>
                <h4>{tr('mistakes', lang)}</h4>
                {r.mistakes.length ? (
                  <ul className="list">{r.mistakes.slice(0, 10).map((m, k) => (
                    <li key={k}><span className="band-lbl" style={{ background: SKILL_META[m.skill].color, color: '#08221f', marginRight: 8 }}>{loc(SKILL_META[m.skill].name, lang)}</span>
                      {m.source === 'extension' && <span className="band-lbl" style={{ background: '#2a5a61', marginRight: 8 }}>{tr('whileBrowsing', lang)}</span>}
                      {m.detail}<div style={{ fontSize: 12, color: '#7fa7a0' }}>{new Date(m.ts).toLocaleString(lang)}</div></li>
                  ))}</ul>
                ) : <p>{tr('noMistakes', lang)}</p>}
                <p style={{ fontSize: 12.5, color: '#7fa7a0', marginBottom: 0 }}>{tr('talkCalmly', lang)}</p>
              </div>
              <div className="tile" style={{ gridColumn: 'span 5' }}>
                <h4>{tr('extTitle', lang)}</h4>
                <p style={{ fontSize: 13.5, marginTop: 0 }}>{fmt(tr('extStats', lang), { d: r.extension.drills, r: r.extension.reported, c: r.extension.clickedBait })}</p>
                {devices.map((d) => (
                  <div key={d.id} style={{ background: '#13313a', borderRadius: 12, padding: 10, marginBottom: 8, fontSize: 14 }}>
                    <b>{d.label}</b> <span style={{ color: '#7fa7a0' }}>{fmt(tr('paired', lang), { d: new Date(d.pairedAt).toLocaleDateString(lang) })}{d.lastSyncAt ? fmt(tr('lastSync', lang), { d: new Date(d.lastSyncAt).toLocaleString(lang) }) : ''}</span>
                    <div className="row" style={{ marginTop: 6 }}>
                      <label className="row" style={{ gap: 6 }}><input type="checkbox" checked={d.enabled} onChange={async (e) => { const u = await backend.updateDevice(token, d.id, { enabled: e.target.checked }); setDevices(devices.map((x) => (x.id === d.id ? u : x))); }} /> {tr('drillsOn', lang)}</label>
                      <select value={d.frequency} onChange={async (e) => { const u = await backend.updateDevice(token, d.id, { frequency: Number(e.target.value) }); setDevices(devices.map((x) => (x.id === d.id ? u : x))); }} aria-label={tr('drillsPerWeek', lang)}>
                        {[1, 2, 3, 5, 7].map((n) => <option key={n} value={n}>{fmt(tr('perWeek', lang), { n })}</option>)}
                      </select>
                      <button className="btn small ghost" style={{ color: '#d8efe9' }} onClick={async () => { await backend.deleteDevice(token, d.id); setDevices(devices.filter((x) => x.id !== d.id)); }}>{tr('remove', lang)}</button>
                    </div>
                  </div>
                ))}
                {code ? (
                  <div><p style={{ fontSize: 13.5 }}>{tr('pairNote', lang)}</p><span className="code">{code.code}</span></div>
                ) : <div className="row"><button className="btn small teal" onClick={pair}>{tr('pairBrowser', lang)}</button><a className="btn small ghost" style={{ color: '#d8efe9' }} href="#/extension" target="_blank" rel="noreferrer">{tr('getExtension', lang)}</a></div>}
              </div>
              <div className="tile" style={{ gridColumn: 'span 12' }}>
                <h4>{tr('security', lang)}</h4>
                <div className="row">
                  {backend.biometricAvailable() && backend.mode === 'server' && !biometricConfigured && <button className="btn small teal" onClick={addBio}>{tr('addBio', lang)}</button>}
                  {biometricConfigured && <span>{tr('bioSet', lang)}</span>}
                  <span style={{ fontSize: 13, color: '#7fa7a0' }}>{tr('autoLock', lang)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
