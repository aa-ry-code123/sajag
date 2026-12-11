import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { Api } from '@sajag/shared';
import { q, q1 } from '../db';
import { HttpError, parse } from '../http';
import { clearSessionCookie, requireSession, setSessionCookie } from '../auth';
import { zDeleteAccount, zGoogle, zLogin, zRegister } from '../schemas';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../config';
import { loadAccount, toPlayer } from '../mappers';
import { loginLimiter } from '../limits';

export const BCRYPT_COST = 12;
// Used to keep login timing similar whether or not the email exists.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-sajag', BCRYPT_COST);

export async function meFor(accountId: string): Promise<Api.MeRes> {
  const players = await q('SELECT * FROM players WHERE account_id = $1 ORDER BY created_at', [accountId]);
  return { account: await loadAccount(accountId), players: players.map(toPlayer) };
}

export const authRouter = Router();

// ---------- Sign in with Google (for parents) ----------

export interface GoogleId { sub: string; email: string; name: string }
/** Checks a Google ID token (signature, audience, expiry, verified email). Tests replace it with setGoogleVerifier. */
let verifyGoogle = async (credential: string): Promise<GoogleId | null> => {
  if (!config.googleClientId) return null;
  try {
    const t = await new OAuth2Client(config.googleClientId).verifyIdToken({ idToken: credential, audience: config.googleClientId });
    const p = t.getPayload();
    if (!p?.sub || !p.email || !p.email_verified) return null;
    return { sub: p.sub, email: p.email.toLowerCase(), name: p.name ?? p.email.split('@')[0] };
  } catch {
    return null;
  }
};
export const setGoogleVerifier = (f: typeof verifyGoogle) => { verifyGoogle = f; };

/** What the sign-in page needs to know (no secrets). */
authRouter.get('/config', (_req, res) => {
  res.json({ googleClientId: config.googleClientId || null });
});

authRouter.post('/google', loginLimiter, async (req, res) => {
  const body = parse(zGoogle, req.body);
  const g = await verifyGoogle(body.credential);
  if (!g) throw new HttpError(401, 'Google sign-in failed. Please try again.', 'bad_google');
  let acc = await q1('SELECT id FROM accounts WHERE google_sub = $1', [g.sub]);
  if (!acc) {
    // Google has verified this email, so an existing account with it is the same parent: link it.
    acc = await q1('UPDATE accounts SET google_sub = $1 WHERE email = $2 AND google_sub IS NULL RETURNING id', [g.sub, g.email]);
  }
  if (!acc) {
    if (!body.consent) throw new HttpError(409, 'New here? Tick the consent box to create your family account.', 'consent_needed');
    const id = crypto.randomUUID();
    const now = Date.now();
    // No password yet: a random one nobody knows (the parent signs in with Google).
    const hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), BCRYPT_COST);
    await q(
      'INSERT INTO accounts (id, email, password_hash, guardian_name, consent_at, created_at, google_sub) VALUES ($1,$2,$3,$4,$5,$5,$6)',
      [id, g.email, hash, body.guardianName ?? g.name, now, g.sub],
    );
    acc = { id };
  }
  setSessionCookie(res, acc.id);
  res.json(await meFor(acc.id));
});

authRouter.post('/register', loginLimiter, async (req, res) => {
  const body = parse(zRegister, req.body);
  const exists = await q1('SELECT 1 FROM accounts WHERE email = $1', [body.email]);
  if (exists) throw new HttpError(409, 'An account with this email already exists', 'email_taken');
  const id = crypto.randomUUID();
  const now = Date.now();
  const hash = await bcrypt.hash(body.password, BCRYPT_COST);
  try {
    await q(
      'INSERT INTO accounts (id, email, password_hash, guardian_name, consent_at, created_at) VALUES ($1,$2,$3,$4,$5,$5)',
      [id, body.email, hash, body.guardianName, now],
    );
  } catch (e: any) {
    if (e?.code === '23505') throw new HttpError(409, 'An account with this email already exists', 'email_taken');
    throw e;
  }
  setSessionCookie(res, id);
  res.status(201).json(await meFor(id));
});

authRouter.post('/login', loginLimiter, async (req, res) => {
  const body = parse(zLogin, req.body);
  const acc = await q1('SELECT id, password_hash FROM accounts WHERE email = $1', [body.email]);
  const ok = await bcrypt.compare(body.password, acc?.password_hash ?? DUMMY_HASH);
  if (!acc || !ok) throw new HttpError(401, 'Email or password is incorrect', 'bad_credentials');
  setSessionCookie(res, acc.id);
  res.json(await meFor(acc.id));
});

authRouter.get('/me', requireSession, async (req, res) => {
  res.json(await meFor(req.accountId!));
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

authRouter.delete('/account', requireSession, loginLimiter, async (req, res) => {
  const body = parse(zDeleteAccount, req.body);
  const acc = await q1('SELECT password_hash, google_sub FROM accounts WHERE id = $1', [req.accountId]);
  const byPassword = !!body.password && !!acc && (await bcrypt.compare(body.password, acc.password_hash));
  const byGoogle = !byPassword && !!body.googleCredential && !!acc?.google_sub && (await verifyGoogle(body.googleCredential))?.sub === acc.google_sub;
  if (!acc || (!byPassword && !byGoogle)) {
    throw new HttpError(401, 'Password is incorrect', 'bad_credentials');
  }
  await q('DELETE FROM accounts WHERE id = $1', [req.accountId]);
  clearSessionCookie(res);
  res.json({ ok: true });
});
