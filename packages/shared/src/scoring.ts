// Assessment Engine: deterministic, documented scoring rules.
// The same functions run on the server (authoritative reports) and on the client (live HUD feedback),
// so a decision always gets the same score wherever it is evaluated.

import type {
  AssessmentEvent,
  MasteryBand,
  Outcome,
  Skill,
  SkillScore,
} from './types';
import { SKILLS } from './types';

export const SCORING_RULES = {
  /** Each older event counts this much less than the one after it (per skill). */
  recencyDecay: 0.93,
  /** Real-world drills from the extension count more than in-game practice. */
  extensionWeight: 1.5,
  /** Minimum events before a skill can be called a gap or a strength. */
  minEventsForJudgement: 2,
  gapThreshold: 60,
  strengthThreshold: 85,
  bands: { developing: 50, proficient: 75, expert: 90 },
  /** Red-flag spotting adds up to this share of a decision's quality. */
  redFlagShare: 0.3,
} as const;

/**
 * Turns a raw decision into an outcome + quality.
 * correctDecision: did the child make the safe choice?
 * redFlags: how many warning signs they identified out of the total.
 */
export function gradeDecision(
  correctDecision: boolean,
  redFlagsFound = 0,
  redFlagsTotal = 0,
): { outcome: Outcome; quality: number } {
  const flagRatio = redFlagsTotal > 0 ? Math.min(1, redFlagsFound / redFlagsTotal) : 1;
  const share = redFlagsTotal > 0 ? SCORING_RULES.redFlagShare : 0;
  const base = correctDecision ? 1 : 0;
  const quality = round2(base * (1 - share) + flagRatio * share * (correctDecision ? 1 : 0.5));
  const outcome: Outcome = !correctDecision ? 'incorrect' : quality >= 0.85 ? 'correct' : 'partial';
  return { outcome, quality };
}

export function bandFor(score: number, events: number): MasteryBand {
  if (events === 0) return 'not_assessed';
  const b = SCORING_RULES.bands;
  if (score >= b.expert) return 'expert';
  if (score >= b.proficient) return 'proficient';
  if (score >= b.developing) return 'developing';
  return 'needs_support';
}

function weightedScore(events: AssessmentEvent[]): number {
  // events sorted oldest -> newest
  let num = 0;
  let den = 0;
  const n = events.length;
  events.forEach((e, i) => {
    const recency = Math.pow(SCORING_RULES.recencyDecay, n - 1 - i);
    const src = e.source === 'extension' ? SCORING_RULES.extensionWeight : 1;
    const w = e.difficulty * recency * src;
    num += e.quality * w;
    den += w;
  });
  return den === 0 ? 0 : (num / den) * 100;
}

export function scoreSkills(events: AssessmentEvent[]): SkillScore[] {
  const sorted = [...events].sort((a, b) => a.ts - b.ts);
  return SKILLS.map((skill) => {
    const evs = sorted.filter((e) => e.skill === skill);
    const score = Math.round(weightedScore(evs));
    const half = Math.floor(evs.length / 2);
    const trend =
      evs.length >= 4 ? Math.round(weightedScore(evs) - weightedScore(evs.slice(0, half))) : 0;
    return {
      skill,
      score,
      band: bandFor(score, evs.length),
      events: evs.length,
      lastTs: evs.at(-1)?.ts,
      trend,
    };
  });
}

export function overallScore(skills: SkillScore[]): number {
  const assessed = skills.filter((s) => s.events > 0);
  if (!assessed.length) return 0;
  return Math.round(assessed.reduce((a, s) => a + s.score, 0) / assessed.length);
}

export function findGaps(skills: SkillScore[], events: AssessmentEvent[]): Skill[] {
  const gaps = new Set<Skill>();
  for (const s of skills) {
    if (s.events >= SCORING_RULES.minEventsForJudgement && s.score < SCORING_RULES.gapThreshold) gaps.add(s.skill);
  }
  // Three incorrect decisions in a row on a skill is always a gap, whatever the average.
  for (const skill of SKILLS) {
    const last3 = events.filter((e) => e.skill === skill).sort((a, b) => b.ts - a.ts).slice(0, 3);
    if (last3.length === 3 && last3.every((e) => e.outcome === 'incorrect')) gaps.add(skill);
  }
  return [...gaps];
}

export function findStrengths(skills: SkillScore[]): Skill[] {
  return skills
    .filter((s) => s.events >= SCORING_RULES.minEventsForJudgement && s.score >= SCORING_RULES.strengthThreshold)
    .map((s) => s.skill);
}

/** Chapter score (0..100) and stars from the events produced during one attempt. */
export function chapterResult(events: Pick<AssessmentEvent, 'quality' | 'difficulty'>[]): {
  score: number;
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
} {
  if (!events.length) return { score: 0, stars: 0, passed: false };
  const den = events.reduce((a, e) => a + e.difficulty, 0);
  const score = Math.round((events.reduce((a, e) => a + e.quality * e.difficulty, 0) / den) * 100);
  const stars = score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0;
  return { score, stars, passed: score >= 50 };
}

/** XP and coins awarded for a decision; used for in-game rewards only, never for assessment. */
export function rewardFor(e: Pick<AssessmentEvent, 'quality' | 'difficulty'>): { xp: number; coins: number } {
  return { xp: Math.round(10 * e.difficulty * e.quality), coins: e.quality >= 0.85 ? 5 * e.difficulty : 0 };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function uid(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}
