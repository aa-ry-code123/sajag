import type {
  AssessmentEvent,
  ChapterProgress,
  ExtensionDevice,
  ExtensionLog,
  ParentReport,
  Recommendation,
  Skill,
} from './types';
import { bandFor, findGaps, findStrengths, overallScore, scoreSkills } from './scoring';
import { SKILL_META } from './skills';
import { CHAPTERS } from './content/chapters';

export interface ReportInput {
  playerId: string;
  playerName: string;
  events: AssessmentEvent[];
  progress: ChapterProgress[];
  devices: ExtensionDevice[];
  extensionLogs: ExtensionLog[];
  /** Play-session start/end times, for well-being signals. */
  sessions: { start: number; end: number }[];
  now?: number;
}

/** Converts an extension log into an assessment event (used by the server on ingest). */
export function extensionLogToEvent(playerId: string, log: ExtensionLog): AssessmentEvent {
  const safe = log.action === 'reported' || log.action === 'dismissed' || log.action === 'checked_hint';
  const flags = Math.min(3, log.recognisedSigns.length);
  const quality = safe ? (log.action === 'reported' ? 1 : 0.7) * (0.8 + flags * (0.2 / 3)) : log.action === 'ignored' ? 0.5 : 0;
  return {
    id: log.id,
    playerId,
    ts: log.ts,
    source: 'extension',
    scenarioId: log.drillId,
    skill: log.skill,
    outcome: quality >= 0.85 ? 'correct' : quality > 0.3 ? 'partial' : 'incorrect',
    quality: Math.round(quality * 100) / 100,
    difficulty: 2,
    redFlagsFound: flags,
    redFlagsTotal: 3,
    detail: DRILL_ACTION_TEXT[log.action] + ' (' + log.drillId.replace(/_/g, ' ') + ')',
    timeMs: log.responseMs,
  };
}

const DRILL_ACTION_TEXT: Record<ExtensionLog['action'], string> = {
  reported: 'Reported a practice drill while browsing',
  dismissed: 'Safely closed a practice drill while browsing',
  clicked_bait: 'Clicked the bait in a practice drill while browsing',
  entered_fake_form: 'Started filling a fake form in a practice drill',
  ignored: 'Ignored a practice drill while browsing',
  checked_hint: 'Checked the warning signs in a practice drill',
};

export function buildReport(input: ReportInput): ParentReport {
  const now = input.now ?? Date.now();
  const skills = scoreSkills(input.events);
  const overall = overallScore(skills);
  const assessedCount = skills.reduce((a, s) => a + s.events, 0);
  const gaps = findGaps(skills, input.events);
  const strengths = findStrengths(skills);

  const mistakes = input.events
    .filter((e) => e.outcome === 'incorrect')
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 25)
    .map((e) => ({ ts: e.ts, skill: e.skill, detail: e.detail, source: e.source }));

  const recommendations: Recommendation[] = [];
  for (const g of gaps) {
    const meta = SKILL_META[g];
    const ch = CHAPTERS.find((c) => c.id === meta.practiceChapter);
    recommendations.push({
      skill: g,
      priority: 'high',
      title: `Strengthen ${lowerFirst(meta.name.en)}`,
      body: meta.parentTip + (ch ? ` In the game, replay Chapter ${ch.number}: "${ch.title.en}".` : ''),
      chapterId: meta.practiceChapter,
    });
  }
  const unassessed = skills.filter((s) => s.events === 0).map((s) => s.skill);
  for (const s of unassessed.slice(0, 3)) {
    const meta = SKILL_META[s];
    recommendations.push({
      skill: s,
      priority: 'medium',
      title: `Not yet practised: ${meta.name.en}`,
      body: `Your child has not reached activities on ${lowerFirst(meta.short)} yet. ${meta.parentTip}`,
      chapterId: meta.practiceChapter,
    });
  }

  const weekAgo = now - 7 * 86400000;
  const recentSessions = input.sessions.filter((s) => s.end >= weekAgo);
  const sessionMinutesLast7d = Math.round(recentSessions.reduce((a, s) => a + (s.end - s.start), 0) / 60000);
  const lateNightSessions = recentSessions.filter((s) => {
    const h = new Date(s.start).getHours();
    return h >= 22 || h < 5;
  }).length;
  if (sessionMinutesLast7d > 7 * 60 || lateNightSessions > 1) {
    recommendations.push({
      skill: 'wellbeing',
      priority: lateNightSessions > 1 ? 'high' : 'medium',
      title: 'Check in about screen time',
      body:
        (lateNightSessions > 1 ? `${lateNightSessions} play sessions started late at night this week. ` : '') +
        SKILL_META.wellbeing.parentTip,
    });
  }
  if (strengths.length) {
    recommendations.push({
      skill: strengths[0],
      priority: 'low',
      title: `Celebrate: strong at ${lowerFirst(SKILL_META[strengths[0]].name.en)}`,
      body: 'Ask your child to teach you how they spot these tricks. Explaining it builds confidence and makes the skill stick.',
    });
  }

  const logs = input.extensionLogs;
  return {
    playerId: input.playerId,
    playerName: input.playerName,
    generatedAt: now,
    overall,
    overallBand: bandFor(overall, assessedCount),
    chaptersCompleted: input.progress.filter((p) => p.status === 'completed').length,
    chaptersTotal: CHAPTERS.length,
    skills,
    gaps,
    strengths,
    mistakes,
    recommendations,
    extension: {
      devices: input.devices,
      drills: logs.length,
      reported: logs.filter((l) => l.action === 'reported').length,
      clickedBait: logs.filter((l) => l.action === 'clicked_bait' || l.action === 'entered_fake_form').length,
    },
    wellbeing: { sessionMinutesLast7d, lateNightSessions },
  };
}

export type { Skill };

/** Lower-case only the first letter so acronyms such as SMS and OTP keep their capitals. */
function lowerFirst(t: string): string { return t.charAt(0).toLowerCase() + t.slice(1); }
