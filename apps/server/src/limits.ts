import type { Request } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';

const make = (limit: number, windowMs = 15 * 60 * 1000, opts: { failuresOnly?: boolean; perAccount?: boolean } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    // Brute-force limits count only failed attempts, so a school or family sharing one network
    // is not locked out by ordinary logins and unlocks.
    skipSuccessfulRequests: !!opts.failuresOnly,
    // The Data Center limit follows the family account (the password being guessed), not the network.
    keyGenerator: opts.perAccount
      ? (req: Request) => ((req as Request & { accountId?: string }).accountId ? `acct:${(req as Request & { accountId?: string }).accountId}` : ipKeyGenerator(req.ip ?? ''))
      : undefined,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.', code: 'rate_limited' },
  });

export const loginLimiter = make(Number(process.env.LOGIN_RATE_LIMIT ?? 20), undefined, { failuresOnly: true });
export const vaultLimiter = make(Number(process.env.VAULT_RATE_LIMIT ?? 10), undefined, { failuresOnly: true, perAccount: true });
export const pairLimiter = make(Number(process.env.PAIR_RATE_LIMIT ?? 10), undefined, { failuresOnly: true });
export const aiLimiter = make(Number(process.env.AI_RATE_LIMIT ?? 150), 60 * 1000);
export const generalLimiter = make(600, 60 * 1000);
