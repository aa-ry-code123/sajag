import { rateLimit } from 'express-rate-limit';

const make = (limit: number, windowMs = 15 * 60 * 1000) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.', code: 'rate_limited' },
  });

export const loginLimiter = make(Number(process.env.LOGIN_RATE_LIMIT ?? 20));
export const vaultLimiter = make(Number(process.env.VAULT_RATE_LIMIT ?? 10));
export const pairLimiter = make(Number(process.env.PAIR_RATE_LIMIT ?? 10));
export const aiLimiter = make(60, 60 * 1000);
export const generalLimiter = make(600, 60 * 1000);
