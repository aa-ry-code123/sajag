import { z } from 'zod';
import { LANGUAGES, SKILLS, STORY_SETTINGS, STORY_TOPICS, type StorySetting, type StoryTopic } from '@sajag/shared';

export const zLang = z.enum(LANGUAGES);
export const zSkill = z.enum(SKILLS);
export const zAgeBand = z.enum(['8-10', '11-13', '14-16']);
const color = z.string().regex(/^#[0-9a-fA-F]{3,8}$/);

export const zAvatar = z
  .object({
    skin: color,
    hair: color,
    hairStyle: z.enum(['short', 'long', 'bun', 'curly']),
    outfit: color,
  })
  .strict();

export const zRegister = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254)),
    password: z.string().min(8, 'Password must be at least 8 characters').max(200),
    guardianName: z.string().trim().min(1).max(80),
    consent: z.literal(true),
  })
  .strict();

export const zLogin = z.object({ email: z.string().trim().toLowerCase().max(254), password: z.string().max(200) }).strict();

export const zCreatePlayer = z
  .object({
    name: z.string().trim().min(1).max(40),
    avatar: zAvatar,
    ageBand: zAgeBand,
    language: zLang,
  })
  .strict();
export const zPatchPlayer = zCreatePlayer.partial();

const ts = z.number().int().nonnegative().max(8.64e15);

export const zProgress = z
  .object({
    progress: z
      .object({
        chapterId: z.string().min(1).max(40),
        status: z.enum(['locked', 'available', 'in_progress', 'completed']),
        bestScore: z.number().min(0).max(100),
        stars: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
        attempts: z.number().int().min(0).max(100000),
        updatedAt: ts,
      })
      .strict(),
  })
  .strict();

export const zEvent = z
  .object({
    id: z.string().min(1).max(80),
    playerId: z.string().max(80),
    ts,
    source: z.literal('game'),
    chapterId: z.string().max(40).optional(),
    scenarioId: z.string().min(1).max(80),
    skill: zSkill,
    outcome: z.enum(['correct', 'partial', 'incorrect']),
    quality: z.number().min(0).max(1),
    difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    redFlagsFound: z.number().int().min(0).max(50).optional(),
    redFlagsTotal: z.number().int().min(0).max(50).optional(),
    detail: z.string().max(300),
    timeMs: z.number().int().min(0).max(86400000).optional(),
  })
  .strict();
export const zEvents = z.object({ events: z.array(zEvent).max(500) }).strict();

const flagValue = z.union([z.boolean(), z.number(), z.string().max(200)]);
export const zWorld = z
  .object({
    world: z
      .object({
        flags: z.record(z.string().max(60), flagValue).refine((o) => Object.keys(o).length <= 500, 'too many flags'),
        lastZone: z.string().max(40).optional(),
        xp: z.number().int().min(0).max(1e9),
        coins: z.number().int().min(0).max(1e9),
      })
      .strict(),
  })
  .strict();

export const zSession = z.object({ start: ts, end: ts }).strict().refine((s) => s.end >= s.start && s.end - s.start <= 24 * 3600e3, 'invalid session');

export const zSetVault = z
  .object({ accountPassword: z.string().max(200), vaultPassword: z.string().min(6, 'Data Center password must be at least 6 characters').max(200) })
  .strict();
export const zUnlock = z.object({ vaultPassword: z.string().max(200) }).strict();
export const zDeleteAccount = z
  .object({ password: z.string().max(200).optional(), googleCredential: z.string().max(4096).optional() })
  .strict()
  .refine((b) => !!b.password || !!b.googleCredential, 'Password is required');

export const zGoogle = z
  .object({ credential: z.string().min(10).max(4096), consent: z.boolean().optional(), guardianName: z.string().trim().min(1).max(80).optional() })
  .strict();

export const zPairCode = z.object({ playerId: z.string().uuid() }).strict();
export const zPatchDevice = z
  .object({ enabled: z.boolean().optional(), frequency: z.number().min(0).max(21).optional() })
  .strict();

export const zExtPair = z.object({ code: z.string().trim().toUpperCase().min(6).max(12), label: z.string().trim().min(1).max(60) }).strict();

// Privacy guard: strict objects, so any extra field (url, title, text, ...) rejects the whole batch.
export const zExtLog = z
  .object({
    id: z.string().min(1).max(80),
    ts,
    drillId: z.string().regex(/^[a-z0-9_-]{1,60}$/),
    skill: zSkill,
    action: z.enum(['reported', 'dismissed', 'clicked_bait', 'entered_fake_form', 'ignored', 'checked_hint']),
    recognisedSigns: z.array(z.string().regex(/^[a-z0-9_-]{1,40}$/)).max(10),
    siteCategory: z.enum(['video', 'search', 'social', 'shopping', 'news', 'education', 'games', 'other']),
    responseMs: z.number().int().min(0).max(86400000),
  })
  .strict();
export const zExtLogs = z.object({ logs: z.array(zExtLog).max(200) }).strict();

export const zExplain = z
  .object({
    playerId: z.string().max(80),
    skill: z.string().max(40),
    scenario: z.string().max(1000),
    choice: z.string().max(500),
    correct: z.boolean(),
    language: zLang,
  })
  .strict();
export const zAsk = z
  .object({
    playerId: z.string().max(80),
    npc: z.string().max(40),
    question: z.string().trim().min(1).max(500),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zCheck = z
  .object({
    playerId: z.string().max(80),
    text: z.string().trim().min(1).max(1000),
    from: z.enum(['me', 'them']),
    known: z.boolean(),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zRewrite = z
  .object({
    playerId: z.string().max(80),
    text: z.string().trim().min(1).max(600),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zScene = z
  .object({
    playerId: z.string().max(80),
    lines: z.array(z.object({ speaker: z.string().max(40), text: z.string().max(400) }).strict()).min(1).max(40),
    place: z.string().max(60),
    day: z.number().int().min(0).max(10000),
    hour: z.number().int().min(0).max(23),
    beat: z.string().max(40).optional(),
    choices: z.array(z.string().max(30)).max(8),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zEpisode = z
  .object({
    playerId: z.string().max(80),
    n: z.number().int().min(1).max(100000),
    kind: z.string().max(20),
    people: z.array(z.string().max(60)).min(1).max(12),
    places: z.array(z.string().max(60)).min(1).max(16),
    past: z.array(z.string().max(60)).max(6),
    choices: z.array(z.string().max(30)).max(8),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zLive = z
  .object({
    playerId: z.string().max(80),
    kind: z.string().max(20),
    place: z.string().max(60),
    choices: z.array(z.string().max(30)).max(8),
    day: z.number().int().min(0).max(10000),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zFeel = z
  .object({
    playerId: z.string().max(80),
    mood: z.enum(['great', 'okay', 'low', 'worried', 'angry']),
    text: z.string().max(500).optional(),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zRecap = z
  .object({
    playerId: z.string().max(80),
    beat: z.string().max(8),
    choices: z.array(z.string().max(30)).max(8),
    ending: z.enum(['sky', 'together', 'quiet', 'lone']).optional(),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();

export const zStory = z
  .object({
    playerId: z.string().max(80),
    topic: z.enum(STORY_TOPICS as [StoryTopic, ...StoryTopic[]]),
    setting: z.enum(STORY_SETTINGS as [StorySetting, ...StorySetting[]]),
    seed: z.number().int().min(0).max(1e9),
    language: zLang,
    ageBand: zAgeBand,
  })
  .strict();
