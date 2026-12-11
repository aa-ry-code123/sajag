import type { Account, AssessmentEvent, ChapterProgress, ExtensionDevice, ExtensionLog, Player, WorldState } from '@sajag/shared';
import { q1 } from './db';

export async function loadAccount(id: string): Promise<Account> {
  const r = await q1(
    `SELECT a.id, a.email, a.guardian_name, a.created_at, a.google_sub IS NOT NULL AS google,
            EXISTS(SELECT 1 FROM vault v WHERE v.account_id = a.id) AS vault,
            EXISTS(SELECT 1 FROM webauthn_credentials w WHERE w.account_id = a.id) AS bio
       FROM accounts a WHERE a.id = $1`,
    [id],
  );
  return {
    id: r.id,
    email: r.email,
    google: r.google,
    guardianName: r.guardian_name,
    vaultConfigured: r.vault,
    biometricConfigured: r.bio,
    createdAt: r.created_at,
  };
}

export const toPlayer = (r: any): Player => ({
  id: r.id,
  accountId: r.account_id,
  name: r.name,
  avatar: r.avatar,
  ageBand: r.age_band,
  language: r.language,
  createdAt: r.created_at,
});

export const toProgress = (r: any): ChapterProgress => ({
  chapterId: r.chapter_id,
  status: r.status,
  bestScore: r.best_score,
  stars: r.stars,
  attempts: r.attempts,
  updatedAt: r.updated_at,
});

export const toEvent = (r: any): AssessmentEvent => {
  const e: AssessmentEvent = {
    id: r.id,
    playerId: r.player_id,
    ts: r.ts,
    source: r.source,
    scenarioId: r.scenario_id,
    skill: r.skill,
    outcome: r.outcome,
    quality: r.quality,
    difficulty: r.difficulty,
    detail: r.detail,
  };
  if (r.chapter_id != null) e.chapterId = r.chapter_id;
  if (r.red_flags_found != null) e.redFlagsFound = r.red_flags_found;
  if (r.red_flags_total != null) e.redFlagsTotal = r.red_flags_total;
  if (r.time_ms != null) e.timeMs = r.time_ms;
  return e;
};

export const toDevice = (r: any): ExtensionDevice => ({
  id: r.id,
  playerId: r.player_id,
  label: r.label,
  enabled: r.enabled,
  frequency: r.frequency,
  pairedAt: r.paired_at,
  ...(r.last_sync_at != null ? { lastSyncAt: r.last_sync_at } : {}),
});

export const toExtLog = (r: any): ExtensionLog => ({
  id: r.id,
  ts: r.ts,
  drillId: r.drill_id,
  skill: r.skill,
  action: r.action,
  recognisedSigns: r.recognised_signs,
  siteCategory: r.site_category,
  responseMs: r.response_ms,
});

export const DEFAULT_WORLD: WorldState = { flags: {}, xp: 0, coins: 0 };

export const EVENT_INSERT = `INSERT INTO events
  (id, player_id, ts, source, chapter_id, scenario_id, skill, outcome, quality, difficulty, red_flags_found, red_flags_total, detail, time_ms)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING`;

export function eventParams(e: AssessmentEvent, playerId: string) {
  return [
    e.id, playerId, e.ts, e.source, e.chapterId ?? null, e.scenarioId, e.skill, e.outcome, e.quality, e.difficulty,
    e.redFlagsFound ?? null, e.redFlagsTotal ?? null, e.detail, e.timeMs ?? null,
  ];
}
