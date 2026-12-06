import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config, IS_PROD } from './config';
import { q1 } from './db';
import { HttpError } from './http';

export const SESSION_COOKIE = 'sajag_session';
const SESSION_TTL_S = 30 * 86400;
export const VAULT_TTL_MS = 15 * 60 * 1000;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      accountId?: string;
      device?: { id: string; playerId: string; accountId: string; enabled: boolean };
    }
  }
}

export function setSessionCookie(res: Response, accountId: string) {
  const token = jwt.sign({}, config.jwtSecret, { subject: accountId, audience: 'session', expiresIn: SESSION_TTL_S });
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: SESSION_TTL_S * 1000,
    path: '/',
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'lax', secure: IS_PROD, path: '/' });
}

function verify(token: string, audience: string): string | null {
  try {
    const p = jwt.verify(token, config.jwtSecret, { audience }) as jwt.JwtPayload;
    return typeof p.sub === 'string' ? p.sub : null;
  } catch {
    return null;
  }
}

export async function requireSession(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE];
  const sub = token ? verify(token, 'session') : null;
  if (!sub) throw new HttpError(401, 'Please log in', 'unauthenticated');
  const acc = await q1('SELECT id FROM accounts WHERE id = $1', [sub]);
  if (!acc) throw new HttpError(401, 'Account no longer exists', 'unauthenticated');
  req.accountId = sub;
  next();
}

export function issueVaultToken(accountId: string) {
  const expiresAt = Date.now() + VAULT_TTL_MS;
  const vaultToken = jwt.sign({}, config.jwtSecret, { subject: accountId, audience: 'vault', expiresIn: VAULT_TTL_MS / 1000 });
  return { vaultToken, expiresAt };
}

/** Requires both a session and a vault token issued for the same account. Use after requireSession. */
export function requireVault(req: Request, _res: Response, next: NextFunction) {
  const token = req.header('x-vault-token');
  const sub = token ? verify(token, 'vault') : null;
  if (!sub || sub !== req.accountId) throw new HttpError(401, 'Data Center is locked', 'vault_locked');
  next();
}

export function sha256(s: string) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

export async function requireDevice(req: Request, _res: Response, next: NextFunction) {
  const m = /^Bearer\s+(\S+)$/i.exec(req.header('authorization') ?? '');
  if (!m) throw new HttpError(401, 'Missing device token', 'unauthenticated');
  const d = await q1(
    'SELECT id, player_id, account_id, enabled FROM extension_devices WHERE token_hash = $1',
    [sha256(m[1])],
  );
  if (!d) throw new HttpError(401, 'Unknown device', 'unauthenticated');
  req.device = { id: d.id, playerId: d.player_id, accountId: d.account_id, enabled: d.enabled };
  next();
}

/** Throws 404 unless the player belongs to the session's account. */
export async function assertPlayer(accountId: string, playerId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(playerId)) throw new HttpError(404, 'Player not found', 'not_found');
  const p = await q1('SELECT id FROM players WHERE id = $1 AND account_id = $2', [playerId, accountId]);
  if (!p) throw new HttpError(404, 'Player not found', 'not_found');
}
