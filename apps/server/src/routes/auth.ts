import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { Api } from '@sajag/shared';
import { q, q1 } from '../db';
import { HttpError, parse } from '../http';
import { clearSessionCookie, requireSession, setSessionCookie } from '../auth';
import { zDeleteAccount, zLogin, zRegister } from '../schemas';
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
  const acc = await q1('SELECT password_hash FROM accounts WHERE id = $1', [req.accountId]);
  if (!acc || !(await bcrypt.compare(body.password, acc.password_hash))) {
    throw new HttpError(401, 'Password is incorrect', 'bad_credentials');
  }
  await q('DELETE FROM accounts WHERE id = $1', [req.accountId]);
  clearSessionCookie(res);
  res.json({ ok: true });
});
