import { Router } from 'express';
import crypto from 'node:crypto';
import { CHAPTERS, extensionLogToEvent, type Api, type Skill } from '@sajag/shared';
import { q, q1, tx } from '../db';
import { HttpError, parse } from '../http';
import { requireDevice, sha256 } from '../auth';
import { zExtLogs, zExtPair } from '../schemas';
import { EVENT_INSERT, eventParams, toDevice } from '../mappers';
import { pairLimiter } from '../limits';

export const extRouter = Router();

extRouter.post('/pair', pairLimiter, async (req, res) => {
  const body = parse(zExtPair, req.body);
  const deviceToken = crypto.randomBytes(32).toString('base64url');
  const out = await tx(async (c) => {
    // Single use: the code is consumed atomically.
    const code = (
      await c.query(
        `UPDATE pair_codes SET used_at = $2 WHERE code_hash = $1 AND used_at IS NULL AND expires_at > $2
         RETURNING account_id, player_id`,
        [sha256(body.code), Date.now()],
      )
    ).rows[0];
    if (!code) throw new HttpError(400, 'This pairing code is invalid or has expired', 'bad_code');
    const dev = (
      await c.query(
        `INSERT INTO extension_devices (id, account_id, player_id, label, token_hash, enabled, frequency, paired_at)
         VALUES ($1,$2,$3,$4,$5,true,2,$6) RETURNING *`,
        [crypto.randomUUID(), code.account_id, code.player_id, body.label, sha256(deviceToken), Date.now()],
      )
    ).rows[0];
    const player = (await c.query('SELECT name FROM players WHERE id = $1', [code.player_id])).rows[0];
    return { dev, playerName: player.name as string };
  });
  const resBody: Api.ExtPairRes = { deviceToken, device: toDevice(out.dev), playerName: out.playerName };
  res.status(201).json(resBody);
});

extRouter.get('/config', requireDevice, async (req, res) => {
  const d = await q1(
    `SELECT d.enabled, d.frequency, p.name, p.language FROM extension_devices d JOIN players p ON p.id = d.player_id WHERE d.id = $1`,
    [req.device!.id],
  );
  const pid = req.device!.playerId;
  // Hardest skill so far (game and drills, last 60 days, at least 3 answers), so drills practise it more often.
  const weak = await q1(
    `SELECT skill, AVG(quality) AS avg FROM events WHERE player_id = $1 AND ts > $2 AND skill <> 'wellbeing'
      GROUP BY skill HAVING COUNT(*) >= 3 ORDER BY AVG(quality) ASC LIMIT 1`,
    [pid, Date.now() - 60 * 86_400_000],
  );
  const done = new Set((await q(`SELECT chapter_id FROM progress WHERE player_id = $1 AND status = 'completed'`, [pid])).map((r) => r.chapter_id));
  const next = CHAPTERS.find((c) => !done.has(c.id));
  const out: Api.ExtConfigRes = {
    enabled: d.enabled, frequency: d.frequency, playerName: d.name, language: d.language,
    focusSkill: weak && Number(weak.avg) < 0.85 ? (weak.skill as Skill) : null,
    story: { done: CHAPTERS.filter((c) => done.has(c.id)).length, total: CHAPTERS.length, next: next ? next.title[d.language as 'en'] ?? next.title.en : null },
  };
  res.json(out);
});

extRouter.post('/logs', requireDevice, async (req, res) => {
  const dev = req.device!;
  if (!dev.enabled) throw new HttpError(403, 'Drills are paused for this device by a parent', 'device_disabled');
  const { logs } = parse(zExtLogs, req.body);
  const now = Date.now();
  const accepted = await tx(async (c) => {
    let n = 0;
    for (const log of logs) {
      if (log.ts > now + 5 * 60_000) continue; // ignore clock-skewed future logs
      const r = await c.query(
        `INSERT INTO extension_logs (id, device_id, player_id, ts, drill_id, skill, action, recognised_signs, site_category, response_ms)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
        [`${dev.id}:${log.id}`, dev.id, dev.playerId, log.ts, log.drillId, log.skill, log.action,
          JSON.stringify(log.recognisedSigns), log.siteCategory, log.responseMs],
      );
      if (!r.rowCount) continue;
      n++;
      const ev = extensionLogToEvent(dev.playerId, log);
      ev.id = `ext:${dev.id}:${log.id}`;
      await c.query(EVENT_INSERT, eventParams(ev, dev.playerId));
    }
    await c.query('UPDATE extension_devices SET last_sync_at = $2 WHERE id = $1', [dev.id, now]);
    return n;
  });
  res.json({ ok: true, accepted });
});
