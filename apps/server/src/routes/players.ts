import { Router } from 'express';
import crypto from 'node:crypto';
import type { Api, PlayerState } from '@sajag/shared';
import { q, q1, tx } from '../db';
import { HttpError, parse } from '../http';
import { assertPlayer, requireSession } from '../auth';
import { zCreatePlayer, zEvents, zPatchPlayer, zProgress, zSession, zWorld } from '../schemas';
import { DEFAULT_WORLD, EVENT_INSERT, eventParams, toEvent, toPlayer, toProgress } from '../mappers';

const MAX_PLAYERS = 8;

export const playersRouter = Router();
playersRouter.use(requireSession);

playersRouter.post('/', async (req, res) => {
  const body: Api.CreatePlayerReq = parse(zCreatePlayer, req.body);
  const count = await q1<{ n: string }>('SELECT count(*) AS n FROM players WHERE account_id = $1', [req.accountId]);
  if (Number(count?.n) >= MAX_PLAYERS) throw new HttpError(400, `At most ${MAX_PLAYERS} player profiles per family`, 'too_many_players');
  const row = await q1(
    'INSERT INTO players (id, account_id, name, avatar, age_band, language, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    [crypto.randomUUID(), req.accountId, body.name, JSON.stringify(body.avatar), body.ageBand, body.language, Date.now()],
  );
  res.status(201).json(toPlayer(row));
});

playersRouter.patch('/:id', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const body = parse(zPatchPlayer, req.body);
  const row = await q1(
    `UPDATE players SET
       name = COALESCE($2, name), avatar = COALESCE($3, avatar),
       age_band = COALESCE($4, age_band), language = COALESCE($5, language)
     WHERE id = $1 RETURNING *`,
    [id, body.name ?? null, body.avatar ? JSON.stringify(body.avatar) : null, body.ageBand ?? null, body.language ?? null],
  );
  res.json(toPlayer(row));
});

playersRouter.delete('/:id', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  await q('DELETE FROM players WHERE id = $1', [id]);
  res.json({ ok: true });
});

playersRouter.get('/:id/state', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const [player, progress, world, events] = await Promise.all([
    q1('SELECT * FROM players WHERE id = $1', [id]),
    q('SELECT * FROM progress WHERE player_id = $1 ORDER BY chapter_id', [id]),
    q1('SELECT world FROM world_state WHERE player_id = $1', [id]),
    q('SELECT * FROM events WHERE player_id = $1 ORDER BY ts DESC LIMIT 200', [id]),
  ]);
  const state: PlayerState = {
    player: toPlayer(player),
    progress: progress.map(toProgress),
    world: world?.world ?? DEFAULT_WORLD,
    recentEvents: events.map(toEvent),
  };
  res.json(state);
});

playersRouter.put('/:id/progress', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const { progress: p } = parse(zProgress, req.body);
  // Best score and stars only ever go up; a completed chapter stays completed.
  await q(
    `INSERT INTO progress (player_id, chapter_id, status, best_score, stars, attempts, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (player_id, chapter_id) DO UPDATE SET
       status = CASE WHEN progress.status = 'completed' THEN 'completed' ELSE EXCLUDED.status END,
       best_score = GREATEST(progress.best_score, EXCLUDED.best_score),
       stars = GREATEST(progress.stars, EXCLUDED.stars),
       attempts = GREATEST(progress.attempts, EXCLUDED.attempts),
       updated_at = EXCLUDED.updated_at`,
    [id, p.chapterId, p.status, Math.round(p.bestScore), p.stars, p.attempts, p.updatedAt],
  );
  res.json({ ok: true });
});

playersRouter.post('/:id/events', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const { events } = parse(zEvents, req.body);
  const accepted = await tx(async (c) => {
    let n = 0;
    for (const e of events) {
      const r = await c.query(EVENT_INSERT, eventParams({ ...e, playerId: id }, id));
      n += r.rowCount ?? 0;
    }
    return n;
  });
  res.json({ ok: true, accepted });
});

playersRouter.put('/:id/world', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const { world } = parse(zWorld, req.body);
  await q(
    `INSERT INTO world_state (player_id, world, updated_at) VALUES ($1,$2,$3)
     ON CONFLICT (player_id) DO UPDATE SET world = EXCLUDED.world, updated_at = EXCLUDED.updated_at`,
    [id, JSON.stringify(world), Date.now()],
  );
  res.json({ ok: true });
});

playersRouter.post('/:id/session', async (req, res) => {
  const id = String(req.params.id);
  await assertPlayer(req.accountId!, id);
  const s = parse(zSession, req.body);
  if (s.start > Date.now() + 60_000) throw new HttpError(400, 'Session starts in the future', 'invalid_input');
  await q(
    `INSERT INTO play_sessions (player_id, start_ts, end_ts) VALUES ($1,$2,$3)
     ON CONFLICT (player_id, start_ts) DO UPDATE SET end_ts = GREATEST(play_sessions.end_ts, EXCLUDED.end_ts)`,
    [id, s.start, Math.min(s.end, Date.now() + 60_000)],
  );
  res.json({ ok: true });
});
