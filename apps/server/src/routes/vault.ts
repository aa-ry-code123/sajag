import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { buildReport, type Api } from '@sajag/shared';
import type { AuthenticatorTransport } from '@simplewebauthn/server';
import { config } from '../config';
import { q, q1 } from '../db';
import { HttpError, parse } from '../http';
import { assertPlayer, issueVaultToken, requireSession, requireVault, sha256 } from '../auth';
import { zPairCode, zPatchDevice, zSetVault, zUnlock } from '../schemas';
import { toDevice, toEvent, toExtLog, toPlayer, toProgress } from '../mappers';
import { vaultLimiter } from '../limits';
import { BCRYPT_COST } from './auth';

export const vaultRouter = Router();
vaultRouter.use(requireSession);

vaultRouter.post('/password', vaultLimiter, async (req, res) => {
  const body: Api.SetVaultReq = parse(zSetVault, req.body);
  const acc = await q1('SELECT password_hash FROM accounts WHERE id = $1', [req.accountId]);
  if (!acc || !(await bcrypt.compare(body.accountPassword, acc.password_hash))) {
    throw new HttpError(401, 'Account password is incorrect', 'bad_credentials');
  }
  if (body.vaultPassword === body.accountPassword) {
    throw new HttpError(400, 'Use a Data Center password that is different from your account password', 'same_password');
  }
  const hash = await bcrypt.hash(body.vaultPassword, BCRYPT_COST);
  await q(
    `INSERT INTO vault (account_id, password_hash, updated_at) VALUES ($1,$2,$3)
     ON CONFLICT (account_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = EXCLUDED.updated_at`,
    [req.accountId, hash, Date.now()],
  );
  res.json({ ok: true });
});

vaultRouter.post('/unlock', vaultLimiter, async (req, res) => {
  const body = parse(zUnlock, req.body);
  const v = await q1('SELECT password_hash FROM vault WHERE account_id = $1', [req.accountId]);
  if (!v) throw new HttpError(409, 'The Data Center password has not been set up yet', 'vault_not_configured');
  if (!(await bcrypt.compare(body.vaultPassword, v.password_hash))) {
    throw new HttpError(401, 'Access denied', 'bad_credentials');
  }
  const out: Api.VaultTokenRes = issueVaultToken(req.accountId!);
  res.json(out);
});

vaultRouter.get('/report/:playerId', requireVault, async (req, res) => {
  const playerId = String(req.params.playerId);
  await assertPlayer(req.accountId!, playerId);
  const [player, events, progress, devices, logs, sessions] = await Promise.all([
    q1('SELECT * FROM players WHERE id = $1', [playerId]),
    q('SELECT * FROM events WHERE player_id = $1 ORDER BY ts', [playerId]),
    q('SELECT * FROM progress WHERE player_id = $1', [playerId]),
    q('SELECT * FROM extension_devices WHERE player_id = $1 ORDER BY paired_at', [playerId]),
    q('SELECT * FROM extension_logs WHERE player_id = $1 ORDER BY ts', [playerId]),
    q('SELECT start_ts, end_ts FROM play_sessions WHERE player_id = $1 AND end_ts >= $2', [playerId, Date.now() - 30 * 86400e3]),
  ]);
  const report: Api.ReportRes = buildReport({
    playerId,
    playerName: toPlayer(player).name,
    events: events.map(toEvent),
    progress: progress.map(toProgress),
    devices: devices.map(toDevice),
    extensionLogs: logs.map(toExtLog),
    sessions: sessions.map((s) => ({ start: s.start_ts, end: s.end_ts })),
  });
  res.json(report);
});

// ---------- WebAuthn (optional biometric unlock) ----------

const CHALLENGE_TTL = 5 * 60 * 1000;

async function saveChallenge(accountId: string, kind: 'register' | 'auth', challenge: string) {
  await q(
    `INSERT INTO webauthn_challenges (account_id, kind, challenge, expires_at) VALUES ($1,$2,$3,$4)
     ON CONFLICT (account_id, kind) DO UPDATE SET challenge = EXCLUDED.challenge, expires_at = EXCLUDED.expires_at`,
    [accountId, kind, challenge, Date.now() + CHALLENGE_TTL],
  );
}

async function takeChallenge(accountId: string, kind: 'register' | 'auth'): Promise<string> {
  const r = await q1(
    'DELETE FROM webauthn_challenges WHERE account_id = $1 AND kind = $2 RETURNING challenge, expires_at',
    [accountId, kind],
  );
  if (!r || r.expires_at < Date.now()) throw new HttpError(400, 'Biometric request expired. Please try again.', 'challenge_expired');
  return r.challenge;
}

async function credentialsFor(accountId: string) {
  return q('SELECT id, public_key, counter, transports FROM webauthn_credentials WHERE account_id = $1', [accountId]);
}

vaultRouter.post('/webauthn/register/options', requireVault, async (req, res) => {
  const acc = await q1('SELECT email, guardian_name FROM accounts WHERE id = $1', [req.accountId]);
  const creds = await credentialsFor(req.accountId!);
  const options = await generateRegistrationOptions({
    rpName: config.rpName,
    rpID: config.rpId,
    userName: acc.email,
    userDisplayName: acc.guardian_name,
    userID: new Uint8Array(Buffer.from(req.accountId!)),
    attestationType: 'none',
    excludeCredentials: creds.map((c) => ({ id: c.id, transports: c.transports ?? undefined })),
    authenticatorSelection: { residentKey: 'preferred', userVerification: 'required', authenticatorAttachment: 'platform' },
  });
  await saveChallenge(req.accountId!, 'register', options.challenge);
  res.json(options);
});

vaultRouter.post('/webauthn/register/verify', requireVault, async (req, res) => {
  const expectedChallenge = await takeChallenge(req.accountId!, 'register');
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: config.rpOrigin,
      expectedRPID: config.rpId,
      requireUserVerification: true,
    });
  } catch (e) {
    throw new HttpError(400, `Biometric registration failed: ${(e as Error).message}`, 'webauthn_failed');
  }
  if (!verification.verified || !verification.registrationInfo) {
    throw new HttpError(400, 'Biometric registration could not be verified', 'webauthn_failed');
  }
  const { credential } = verification.registrationInfo;
  await q(
    `INSERT INTO webauthn_credentials (id, account_id, public_key, counter, transports, created_at)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
    [credential.id, req.accountId, Buffer.from(credential.publicKey), credential.counter, JSON.stringify(credential.transports ?? []), Date.now()],
  );
  res.json({ ok: true });
});

vaultRouter.post('/webauthn/auth/options', vaultLimiter, async (req, res) => {
  const creds = await credentialsFor(req.accountId!);
  if (!creds.length) throw new HttpError(409, 'No biometric is set up for this Data Center', 'no_biometric');
  const options = await generateAuthenticationOptions({
    rpID: config.rpId,
    userVerification: 'required',
    allowCredentials: creds.map((c) => ({ id: c.id, transports: (c.transports ?? undefined) as AuthenticatorTransport[] | undefined })),
  });
  await saveChallenge(req.accountId!, 'auth', options.challenge);
  res.json(options);
});

vaultRouter.post('/webauthn/auth/verify', vaultLimiter, async (req, res) => {
  const expectedChallenge = await takeChallenge(req.accountId!, 'auth');
  const credId = typeof req.body?.id === 'string' ? req.body.id : '';
  const cred = await q1(
    'SELECT id, public_key, counter, transports FROM webauthn_credentials WHERE id = $1 AND account_id = $2',
    [credId, req.accountId],
  );
  if (!cred) throw new HttpError(401, 'Access denied', 'bad_credentials');
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: config.rpOrigin,
      expectedRPID: config.rpId,
      requireUserVerification: true,
      credential: {
        id: cred.id,
        publicKey: new Uint8Array(cred.public_key),
        counter: Number(cred.counter),
        transports: cred.transports ?? undefined,
      },
    });
  } catch {
    throw new HttpError(401, 'Access denied', 'bad_credentials');
  }
  if (!verification.verified) throw new HttpError(401, 'Access denied', 'bad_credentials');
  await q('UPDATE webauthn_credentials SET counter = $2 WHERE id = $1', [cred.id, verification.authenticationInfo.newCounter]);
  const out: Api.VaultTokenRes = issueVaultToken(req.accountId!);
  res.json(out);
});

// ---------- Extension management ----------

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PAIR_TTL = 10 * 60 * 1000;

vaultRouter.post('/extension/pair-code', requireVault, async (req, res) => {
  const { playerId } = parse(zPairCode, req.body);
  await assertPlayer(req.accountId!, playerId);
  const bytes = crypto.randomBytes(8);
  const code = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
  const expiresAt = Date.now() + PAIR_TTL;
  await q('DELETE FROM pair_codes WHERE expires_at < $1', [Date.now()]);
  await q('INSERT INTO pair_codes (code_hash, account_id, player_id, expires_at) VALUES ($1,$2,$3,$4)', [
    sha256(code), req.accountId, playerId, expiresAt,
  ]);
  const out: Api.PairCodeRes = { code, expiresAt };
  res.json(out);
});

vaultRouter.get('/extension/devices', requireVault, async (req, res) => {
  const rows = await q('SELECT * FROM extension_devices WHERE account_id = $1 ORDER BY paired_at', [req.accountId]);
  res.json({ devices: rows.map(toDevice) });
});

function deviceId(raw: unknown): string {
  const id = String(raw);
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(404, 'Device not found', 'not_found');
  return id;
}

vaultRouter.patch('/extension/devices/:id', requireVault, async (req, res) => {
  const id = deviceId(req.params.id);
  const body = parse(zPatchDevice, req.body);
  const row = await q1(
    `UPDATE extension_devices SET enabled = COALESCE($3, enabled), frequency = COALESCE($4, frequency)
     WHERE id = $1 AND account_id = $2 RETURNING *`,
    [id, req.accountId, body.enabled ?? null, body.frequency ?? null],
  );
  if (!row) throw new HttpError(404, 'Device not found', 'not_found');
  res.json(toDevice(row));
});

vaultRouter.delete('/extension/devices/:id', requireVault, async (req, res) => {
  const id = deviceId(req.params.id);
  const rows = await q('DELETE FROM extension_devices WHERE id = $1 AND account_id = $2 RETURNING id', [id, req.accountId]);
  if (!rows.length) throw new HttpError(404, 'Device not found', 'not_found');
  res.json({ ok: true });
});
