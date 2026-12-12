// The API as one Vercel Function (built by scripts/vercel-output.mjs). Migrations run once per cold start.
import type { Request, Response } from 'express';
import { createApp } from './app';
import { applyMigrations } from './migrate';

declare const MIGRATIONS: { name: string; sql: string }[];

const app = createApp();
let ready: Promise<void> | null = null;

export default async function handler(req: Request, res: Response) {
  ready ??= applyMigrations(MIGRATIONS, false).catch((e) => { ready = null; throw e; });
  await ready;
  return app(req, res);
}
