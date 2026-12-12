import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { pool } from '../src/db';
import { migrate } from '../src/migrate';
import { createApp } from '../src/app';

let base = '';
let server: Server;

class Client {
  cookie = '';
  constructor(public headers: Record<string, string> = {}) {}
  async req(method: string, path: string, body?: unknown, extra: Record<string, string> = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...this.headers,
        ...extra,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  }
}

const avatar = { skin: '#c68642', hair: '#1a1a1a', hairStyle: 'short', outfit: '#3355ff' };

before(async () => {
  await migrate(false);
  await pool.query('TRUNCATE accounts CASCADE');
  server = createApp().listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server.close();
  await pool.end();
});

describe('Sajag API', () => {
  const parent = new Client();
  const other = new Client();
  let playerId = '';
  let vaultToken = '';

  it('health', async () => {
    const r = await parent.req('GET', '/api/health');
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { ok: true, db: true, ai: false });
  });

  it('register, logout, login, me', async () => {
    const bad = await parent.req('POST', '/api/auth/register', { email: 'x@y.in', password: 'short', guardianName: 'A', consent: true });
    assert.equal(bad.status, 400);
    const noConsent = await parent.req('POST', '/api/auth/register', { email: 'x@y.in', password: 'long-enough-pw', guardianName: 'A', consent: false });
    assert.equal(noConsent.status, 400);

    const r = await parent.req('POST', '/api/auth/register', { email: 'Parent@Example.in', password: 'correct-horse-battery', guardianName: 'Anjali', consent: true });
    assert.equal(r.status, 201);
    assert.equal(r.body.account.email, 'parent@example.in');
    assert.equal(r.body.account.vaultConfigured, false);
    assert.ok(parent.cookie.startsWith('sajag_session='));

    const dup = await other.req('POST', '/api/auth/register', { email: 'parent@example.in', password: 'whatever-123456', guardianName: 'B', consent: true });
    assert.equal(dup.status, 409);

    await parent.req('POST', '/api/auth/logout');
    parent.cookie = '';
    assert.equal((await parent.req('GET', '/api/auth/me')).status, 401);
    assert.equal((await parent.req('POST', '/api/auth/login', { email: 'parent@example.in', password: 'wrong-password' })).status, 401);
    const li = await parent.req('POST', '/api/auth/login', { email: 'parent@example.in', password: 'correct-horse-battery' });
    assert.equal(li.status, 200);
    const me = await parent.req('GET', '/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.account.guardianName, 'Anjali');
    assert.deepEqual(me.body.players, []);
  });

  it('create player and update', async () => {
    const r = await parent.req('POST', '/api/players', { name: 'Aarav', avatar, ageBand: '11-13', language: 'hi' });
    assert.equal(r.status, 201);
    playerId = r.body.id;
    assert.equal(r.body.language, 'hi');
    const p = await parent.req('PATCH', `/api/players/${playerId}`, { language: 'en' });
    assert.equal(p.body.language, 'en');
    assert.equal(p.body.name, 'Aarav');
    const extra = await parent.req('POST', '/api/players', { name: 'X', avatar, ageBand: '11-13', language: 'en', admin: true });
    assert.equal(extra.status, 400);
  });

  it('progress, events, world, session, state', async () => {
    const now = Date.now();
    const pr = await parent.req('PUT', `/api/players/${playerId}/progress`, {
      progress: { chapterId: 'c01', status: 'completed', bestScore: 80, stars: 2, attempts: 1, updatedAt: now },
    });
    assert.equal(pr.status, 200);
    // A worse later attempt must not lower the best score or un-complete the chapter.
    await parent.req('PUT', `/api/players/${playerId}/progress`, {
      progress: { chapterId: 'c01', status: 'in_progress', bestScore: 40, stars: 0, attempts: 2, updatedAt: now + 1 },
    });
    const mk = (i: number, outcome: string, quality: number) => ({
      id: `ev-${i}`, playerId, ts: now + i, source: 'game', chapterId: 'c02', scenarioId: `s${i}`, skill: 'phishing',
      outcome, quality, difficulty: 2, detail: `Decision ${i}`,
    });
    const ev = await parent.req('POST', `/api/players/${playerId}/events`, {
      events: [mk(1, 'correct', 1), mk(2, 'incorrect', 0), mk(3, 'incorrect', 0)],
    });
    assert.deepEqual(ev.body, { ok: true, accepted: 3 });
    const dupe = await parent.req('POST', `/api/players/${playerId}/events`, { events: [mk(1, 'correct', 1)] });
    assert.equal(dupe.body.accepted, 0);
    const badEv = await parent.req('POST', `/api/players/${playerId}/events`, { events: [{ ...mk(9, 'correct', 1), url: 'http://x' }] });
    assert.equal(badEv.status, 400);

    const w = await parent.req('PUT', `/api/players/${playerId}/world`, { world: { flags: { met_meera: true, day: 2 }, lastZone: 'school', xp: 40, coins: 10 } });
    assert.equal(w.status, 200);
    assert.equal((await parent.req('POST', `/api/players/${playerId}/session`, { start: now - 600000, end: now })).status, 200);

    const st = await parent.req('GET', `/api/players/${playerId}/state`);
    assert.equal(st.status, 200);
    assert.equal(st.body.player.name, 'Aarav');
    assert.equal(st.body.progress[0].status, 'completed');
    assert.equal(st.body.progress[0].bestScore, 80);
    assert.equal(st.body.progress[0].stars, 2);
    assert.equal(st.body.world.flags.met_meera, true);
    assert.equal(st.body.recentEvents.length, 3);
    assert.equal(st.body.recentEvents[0].id, 'ev-3'); // newest first
  });

  it('vault: set, unlock, report', async () => {
    assert.equal((await parent.req('POST', '/api/vault/unlock', { vaultPassword: 'anything' })).body.code, 'vault_not_configured');
    assert.equal((await parent.req('POST', '/api/vault/password', { accountPassword: 'wrong', vaultPassword: 'dc-secret-77' })).status, 401);
    assert.equal((await parent.req('POST', '/api/vault/password', { accountPassword: 'correct-horse-battery', vaultPassword: 'correct-horse-battery' })).status, 400);
    assert.equal((await parent.req('POST', '/api/vault/password', { accountPassword: 'correct-horse-battery', vaultPassword: 'dc-secret-77' })).status, 200);
    assert.equal((await parent.req('GET', '/api/auth/me')).body.account.vaultConfigured, true);

    assert.equal((await parent.req('POST', '/api/vault/unlock', { vaultPassword: 'nope-nope' })).status, 401);
    const u = await parent.req('POST', '/api/vault/unlock', { vaultPassword: 'dc-secret-77' });
    assert.equal(u.status, 200);
    vaultToken = u.body.vaultToken;
    assert.ok(u.body.expiresAt > Date.now());

    assert.equal((await parent.req('GET', `/api/vault/report/${playerId}`)).status, 401);
    const rep = await parent.req('GET', `/api/vault/report/${playerId}`, undefined, { 'x-vault-token': vaultToken });
    assert.equal(rep.status, 200);
    assert.equal(rep.body.playerName, 'Aarav');
    assert.equal(rep.body.chaptersCompleted, 1);
    const phishing = rep.body.skills.find((s: any) => s.skill === 'phishing');
    assert.equal(phishing.events, 3);
    assert.ok(rep.body.gaps.includes('phishing'));
    assert.equal(rep.body.mistakes.length, 2);
  });

  it('extension: pair code, pair, config, logs, report reflects drill', async () => {
    const vh = { 'x-vault-token': vaultToken };
    const pc = await parent.req('POST', '/api/vault/extension/pair-code', { playerId }, vh);
    assert.equal(pc.status, 200);
    assert.match(pc.body.code, /^[A-Z2-9]{8}$/);

    const ext = new Client({ origin: 'chrome-extension://abcdefghijklmnop' });
    const pair = await ext.req('POST', '/api/ext/pair', { code: pc.body.code.toLowerCase(), label: 'Chrome on laptop' });
    assert.equal(pair.status, 201);
    assert.equal(pair.body.playerName, 'Aarav');
    const token = pair.body.deviceToken as string;
    // Single use.
    assert.equal((await ext.req('POST', '/api/ext/pair', { code: pc.body.code, label: 'again' })).status, 400);

    const auth = { authorization: `Bearer ${token}` };
    assert.equal((await ext.req('GET', '/api/ext/config')).status, 401);
    const cfg = await ext.req('GET', '/api/ext/config', undefined, auth);
    const { focusSkill, story, ...basic } = cfg.body;
    assert.deepEqual(basic, { enabled: true, frequency: 2, playerName: 'Aarav', language: 'en' });
    assert.equal(story.total, 34);
    assert.ok(focusSkill === null || typeof focusSkill === 'string');

    const log = {
      id: 'log-1', ts: Date.now(), drillId: 'fake_prize_popup', skill: 'fraud', action: 'reported',
      recognisedSigns: ['urgency', 'too_good'], siteCategory: 'video', responseMs: 4200,
    };
    const withUrl = await ext.req('POST', '/api/ext/logs', { logs: [{ ...log, url: 'https://example.com/private' }] }, auth);
    assert.equal(withUrl.status, 400);
    const ok = await ext.req('POST', '/api/ext/logs', { logs: [log, { ...log, id: 'log-2', action: 'clicked_bait', recognisedSigns: [] }] }, auth);
    assert.deepEqual(ok.body, { ok: true, accepted: 2 });
    assert.equal((await ext.req('POST', '/api/ext/logs', { logs: [log] }, auth)).body.accepted, 0);

    const stored = await pool.query('SELECT * FROM extension_logs');
    assert.equal(stored.rowCount, 2);
    assert.ok(!JSON.stringify(stored.rows).includes('example.com'));

    const rep = await parent.req('GET', `/api/vault/report/${playerId}`, undefined, vh);
    assert.equal(rep.body.extension.drills, 2);
    assert.equal(rep.body.extension.reported, 1);
    assert.equal(rep.body.extension.clickedBait, 1);
    assert.equal(rep.body.extension.devices.length, 1);
    const fraud = rep.body.skills.find((s: any) => s.skill === 'fraud');
    assert.equal(fraud.events, 2);
    assert.ok(rep.body.extension.devices[0].lastSyncAt);

    // Parent pauses the device -> logs rejected, config reflects it.
    const devId = pair.body.device.id;
    const patch = await parent.req('PATCH', `/api/vault/extension/devices/${devId}`, { enabled: false, frequency: 1 }, vh);
    assert.equal(patch.body.enabled, false);
    assert.equal((await ext.req('GET', '/api/ext/config', undefined, auth)).body.enabled, false);
    assert.equal((await ext.req('POST', '/api/ext/logs', { logs: [{ ...log, id: 'log-3' }] }, auth)).status, 403);

    assert.equal((await parent.req('DELETE', `/api/vault/extension/devices/${devId}`, undefined, vh)).status, 200);
    assert.equal((await ext.req('GET', '/api/ext/config', undefined, auth)).status, 401);
  });

  it('cross-account access is denied', async () => {
    const r = await other.req('POST', '/api/auth/register', { email: 'other@example.in', password: 'another-strong-pw', guardianName: 'Ravi', consent: true });
    assert.equal(r.status, 201);
    assert.equal((await other.req('GET', `/api/players/${playerId}/state`)).status, 404);
    assert.equal((await other.req('PUT', `/api/players/${playerId}/world`, { world: { flags: {}, xp: 0, coins: 0 } })).status, 404);
    assert.equal((await other.req('POST', `/api/players/${playerId}/events`, { events: [] })).status, 404);
    // A vault token issued to account A is useless with account B's session.
    assert.equal((await other.req('GET', `/api/vault/report/${playerId}`, undefined, { 'x-vault-token': vaultToken })).status, 401);
    await other.req('POST', '/api/vault/password', { accountPassword: 'another-strong-pw', vaultPassword: 'ravi-vault-1' });
    const u = await other.req('POST', '/api/vault/unlock', { vaultPassword: 'ravi-vault-1' });
    assert.equal((await other.req('GET', `/api/vault/report/${playerId}`, undefined, { 'x-vault-token': u.body.vaultToken })).status, 404);
    assert.equal((await other.req('POST', '/api/vault/extension/pair-code', { playerId }, { 'x-vault-token': u.body.vaultToken })).status, 404);
  });

  it('AI falls back to templates without a key', async () => {
    const a = await parent.req('POST', '/api/ai/ask', { playerId, npc: 'Ms. Meera', question: 'Should I share my OTP?', language: 'hi', ageBand: '11-13' });
    assert.equal(a.status, 200);
    assert.equal(a.body.source, 'template');
    assert.match(a.body.text, /OTP/);
    const e = await parent.req('POST', '/api/ai/explain', { playerId, skill: 'fraud', scenario: 's', choice: 'c', correct: false, language: 'en' });
    assert.equal(e.body.source, 'template');
  });

  it('delete account cascades', async () => {
    assert.equal((await other.req('DELETE', '/api/auth/account', { password: 'wrong' })).status, 401);
    assert.equal((await parent.req('DELETE', '/api/auth/account', { password: 'correct-horse-battery' })).status, 200);
    const left = await pool.query('SELECT count(*)::int AS n FROM players');
    assert.equal(left.rows[0].n, 0);
    assert.equal((await parent.req('GET', '/api/auth/me')).status, 401);
  });
});

describe('Sign in with Google', () => {
  it('needs consent for a new family, links an existing email, and can confirm deletion', async () => {
    const { setGoogleVerifier } = await import('../src/routes/auth');
    setGoogleVerifier(async (c) => (c === 'tok-new-parent' ? { sub: 'g-1', email: 'newparent@example.in', name: 'Meena' }
      : c === 'tok-old-parent' ? { sub: 'g-2', email: 'oldparent@example.in', name: 'Old' } : null));
    const a = new Client();
    assert.equal((await a.req('POST', '/api/auth/google', { credential: 'tok-bad-token' })).status, 401);
    const noConsent = await a.req('POST', '/api/auth/google', { credential: 'tok-new-parent' });
    assert.equal(noConsent.status, 409);
    assert.equal(noConsent.body.code, 'consent_needed');
    const made = await a.req('POST', '/api/auth/google', { credential: 'tok-new-parent', consent: true });
    assert.equal(made.status, 200);
    assert.equal(made.body.account.email, 'newparent@example.in');
    assert.equal(made.body.account.google, true);
    // Same Google account on another device: same family.
    const b = new Client();
    const again = await b.req('POST', '/api/auth/google', { credential: 'tok-new-parent' });
    assert.equal(again.body.account.id, made.body.account.id);
    // An email/password family signing in with Google for the first time is linked, not duplicated.
    const c = new Client();
    const reg = await c.req('POST', '/api/auth/register', { email: 'oldparent@example.in', password: 'Kavi@19820', guardianName: 'Old', consent: true });
    const linked = await new Client().req('POST', '/api/auth/google', { credential: 'tok-old-parent' });
    assert.equal(linked.body.account.id, reg.body.account.id);
    // Deleting a Google family: a wrong token is refused, the right one works.
    assert.equal((await b.req('DELETE', '/api/auth/account', { googleCredential: 'tok-old-parent' })).status, 401);
    assert.equal((await b.req('DELETE', '/api/auth/account', { googleCredential: 'tok-new-parent' })).status, 200);
  });
});
