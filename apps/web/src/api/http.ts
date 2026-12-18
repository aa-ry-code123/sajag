import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser';
import { noModel, saathiCheck, saathiRewrite, saathiFeel, saathiLive, saathiScene, saathiEpisode, saathiRecap, saathiStory, type Api, type ExtensionDevice, type ParentReport, type Player, type PlayerState } from '@sajag/shared';
import { ApiError, type Backend } from './backend';

async function call<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'include',
    headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...headers },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new ApiError(data.error || res.statusText, res.status, data.code);
  return data as T;
}

const vh = (t: string) => ({ 'x-vault-token': t });

export class HttpBackend implements Backend {
  mode = 'server' as const;
  async me() {
    try { return await call<Api.MeRes>('GET', '/auth/me'); } catch (e) { if (e instanceof ApiError && e.status === 401) return null; throw e; }
  }
  register(r: Api.RegisterReq) { return call<Api.MeRes>('POST', '/auth/register', r); }
  login(r: Api.LoginReq) { return call<Api.MeRes>('POST', '/auth/login', r); }
  async logout() { await call('POST', '/auth/logout', {}); }
  async deleteAccount(password: string, googleCredential?: string) { await call('DELETE', '/auth/account', googleCredential ? { googleCredential } : { password }); }
  createPlayer(r: Api.CreatePlayerReq) { return call<Player>('POST', '/players', r); }
  updatePlayer(id: string, patch: Partial<Api.CreatePlayerReq>) { return call<Player>('PATCH', `/players/${id}`, patch); }
  state(id: string) { return call<PlayerState>('GET', `/players/${id}/state`); }
  async saveProgress(id: string, progress: Api.ProgressReq['progress']) { await call('PUT', `/players/${id}/progress`, { progress }); }
  async postEvents(id: string, events: Api.EventsReq['events']) { if (events.length) await call('POST', `/players/${id}/events`, { events }); }
  async saveWorld(id: string, world: Api.WorldReq['world']) { await call('PUT', `/players/${id}/world`, { world }); }
  async session(id: string, s: Api.SessionReq) { await call('POST', `/players/${id}/session`, s); }
  async setVault(r: Api.SetVaultReq) { await call('POST', '/vault/password', r); }
  unlockVault(vaultPassword: string) { return call<Api.VaultTokenRes>('POST', '/vault/unlock', { vaultPassword }); }
  report(id: string, t: string) { return call<ParentReport>('GET', `/vault/report/${id}`, undefined, vh(t)); }
  biometricAvailable() { return browserSupportsWebAuthn(); }
  async registerBiometric(t: string) {
    const options = await call<any>('POST', '/vault/webauthn/register/options', {}, vh(t));
    const att = await startRegistration({ optionsJSON: options });
    await call('POST', '/vault/webauthn/register/verify', att, vh(t));
  }
  async unlockBiometric() {
    const options = await call<any>('POST', '/vault/webauthn/auth/options', {});
    const asr = await startAuthentication({ optionsJSON: options });
    return call<Api.VaultTokenRes>('POST', '/vault/webauthn/auth/verify', asr);
  }
  pairCode(playerId: string, t: string) { return call<Api.PairCodeRes>('POST', '/vault/extension/pair-code', { playerId }, vh(t)); }
  async devices(t: string) { return (await call<{ devices: ExtensionDevice[] }>('GET', '/vault/extension/devices', undefined, vh(t))).devices; }
  updateDevice(t: string, id: string, patch: { enabled?: boolean; frequency?: number }) { return call<ExtensionDevice>('PATCH', `/vault/extension/devices/${id}`, patch, vh(t)); }
  async deleteDevice(t: string, id: string) { await call('DELETE', `/vault/extension/devices/${id}`, undefined, vh(t)); }
  explain(r: Api.ExplainReq) { return call<Api.ExplainRes>('POST', '/ai/explain', r); }
  ask(r: Api.AskReq) { return call<Api.AskRes>('POST', '/ai/ask', r); }
  // Saathi falls back to the on-device checker if the server can't be reached, so it always answers.
  async check(r: Api.CheckReq) { try { return await call<Api.CheckRes>('POST', '/ai/check', r); } catch { return saathiCheck(r, noModel); } }
  async rewrite(r: Api.RewriteReq) { try { return await call<Api.RewriteRes>('POST', '/ai/rewrite', r); } catch { return saathiRewrite(r, noModel); } }
  async authConfig() { try { return await call<Api.AuthConfigRes>('GET', '/auth/config'); } catch { return { googleClientId: null }; } }
  google(r: Api.GoogleReq) { return call<Api.MeRes>('POST', '/auth/google', r); }
  async feel(r: Api.FeelReq) { try { return await call<Api.FeelRes>('POST', '/ai/feel', r); } catch { return saathiFeel(r, noModel); } }
  async episode(r: Api.EpisodeReq) { try { return await call<Api.EpisodeRes>('POST', '/ai/episode', r); } catch { return saathiEpisode(r, noModel); } }
  async scene(r: Api.SceneReq) { try { return await call<Api.SceneRes>('POST', '/ai/scene', r); } catch { return saathiScene(r, noModel); } }
  async live(r: Api.LiveReq) { try { return await call<Api.LiveRes>('POST', '/ai/live', r); } catch { return saathiLive(r, noModel); } }
  async recap(r: Api.RecapReq) { try { return await call<Api.RecapRes>('POST', '/ai/recap', r); } catch { return saathiRecap(r, noModel); } }
  async story(r: Api.StoryReq) { try { return await call<Api.StoryRes>('POST', '/ai/story', r); } catch { return saathiStory(r, noModel); } }
}
