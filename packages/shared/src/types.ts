// Core domain types shared by the game client, backend and browser extension.

export const LANGUAGES = ['en', 'hi', 'bn', 'mr', 'te', 'ta'] as const;
export type Lang = (typeof LANGUAGES)[number];
export type L10n = Partial<Record<Lang, string>> & { en: string };

export const SKILLS = [
  'phishing',
  'passwords',
  'privacy',
  'social_engineering',
  'cyberbullying',
  'misinformation',
  'footprint',
  'fraud',
  'malware',
  'ai',
  'wellbeing',
] as const;
export type Skill = (typeof SKILLS)[number];

export type Outcome = 'correct' | 'partial' | 'incorrect';

/** One scored decision. Produced by the game or by the extension. */
export interface AssessmentEvent {
  id: string;
  playerId: string;
  ts: number; // epoch ms
  source: 'game' | 'extension';
  chapterId?: string;
  scenarioId: string;
  skill: Skill;
  outcome: Outcome;
  /** 0..1 quality of the decision. */
  quality: number;
  /** 1 (easy) .. 3 (hard). */
  difficulty: 1 | 2 | 3;
  redFlagsFound?: number;
  redFlagsTotal?: number;
  /** Short, human-readable description, e.g. "Opened prize link in fake KBC email". Never contains personal data. */
  detail: string;
  timeMs?: number;
}

export type ChapterStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface ChapterProgress {
  chapterId: string;
  status: ChapterStatus;
  bestScore: number; // 0..100
  stars: 0 | 1 | 2 | 3;
  attempts: number;
  updatedAt: number;
}

export type AgeBand = '8-10' | '11-13' | '14-16';

export interface Account {
  id: string;
  email: string;
  guardianName: string;
  vaultConfigured: boolean;
  biometricConfigured: boolean;
  createdAt: number;
  /** Signed in with Google (deleting the account can be confirmed with Google instead of a password). */
  google?: boolean;
}

export interface Player {
  id: string;
  accountId: string;
  name: string;
  avatar: AvatarConfig;
  ageBand: AgeBand;
  language: Lang;
  createdAt: number;
}

export interface AvatarConfig {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'bun' | 'curly';
  outfit: string;
}

/** Persistent world state for a player (story flags, positions, home-event outcomes). */
export interface WorldState {
  flags: Record<string, boolean | number | string>;
  lastZone?: string;
  xp: number;
  coins: number;
}

export interface PlayerState {
  player: Player;
  progress: ChapterProgress[];
  world: WorldState;
  /** The most recent events (newest first), capped. */
  recentEvents: AssessmentEvent[];
}

/** Log line sent by the browser extension. Never includes URLs, page text, typed values or messages. */
export interface ExtensionLog {
  id: string;
  ts: number;
  drillId: string;
  skill: Skill;
  /** What the child did with the simulated drill. */
  action: 'reported' | 'dismissed' | 'clicked_bait' | 'entered_fake_form' | 'ignored' | 'checked_hint';
  /** Warning signs the child correctly identified in the drill. */
  recognisedSigns: string[];
  /** Coarse site category only (e.g. "video", "search", "other"); never a URL or domain. */
  siteCategory: string;
  responseMs: number;
}

export interface ExtensionDevice {
  id: string;
  playerId: string;
  label: string;
  enabled: boolean;
  /** Average drills per week. */
  frequency: number;
  pairedAt: number;
  lastSyncAt?: number;
}

export type MasteryBand = 'needs_support' | 'developing' | 'proficient' | 'expert' | 'not_assessed';

export interface SkillScore {
  skill: Skill;
  score: number; // 0..100
  band: MasteryBand;
  events: number;
  lastTs?: number;
  trend: number; // change vs. earlier half, in points
}

export interface Recommendation {
  skill: Skill;
  priority: 'high' | 'medium' | 'low';
  title: string;
  body: string;
  /** Chapter to replay, if any. */
  chapterId?: string;
}

export interface ParentReport {
  playerId: string;
  playerName: string;
  generatedAt: number;
  overall: number;
  overallBand: MasteryBand;
  chaptersCompleted: number;
  chaptersTotal: number;
  skills: SkillScore[];
  gaps: Skill[];
  strengths: Skill[];
  mistakes: { ts: number; skill: Skill; detail: string; source: 'game' | 'extension' }[];
  recommendations: Recommendation[];
  extension: {
    devices: ExtensionDevice[];
    drills: number;
    reported: number;
    clickedBait: number;
  };
  wellbeing: { sessionMinutesLast7d: number; lateNightSessions: number };
  /** Saathi (kindness and safety checks on the in-game phone). Counts only: no message text is ever kept. */
  kindness?: KindnessSummary;
}

export interface KindnessSummary {
  /** Messages the child asked Saathi to check. */
  checks: number;
  /** Hurtful drafts the child changed (kind rewrite or own edit) before sending. */
  softened: number;
  /** Hurtful messages sent anyway after a warning. */
  hurtfulSent: number;
  /** Personal details removed before sending / sent anyway. */
  privateKept: number;
  privateShared: number;
  /** Story reply tasks (support a friend, calm a fight, correct a rumour, keep details private) done well / attempted. */
  repliesGood: number;
  replies: number;
  /** Episodes made in Story Studio. */
  episodes: number;
  /** Times Saathi noticed signs of sadness or worry in what the child wrote (last 14 days). */
  worrySignals: number;
  lastWorryTs?: number;
}
