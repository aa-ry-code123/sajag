// Story progression: the beats (s01..s27) follow one another; side stories (q01..q18) open as the story
// moves on. A beat or side story with a `hook` becomes available once its hook message has arrived on the
// phone, which happens a little while after the previous beat ends (see scheduleHooks). Nothing here
// talks about chapters: the player only ever sees objectives.
import { NPCS, type Chapter, type ChapterProgress, type HomeMission, type WorldState } from '@sajag/shared';
import { BEATS, SIDES } from './content';

export type Activity = { kind: 'chapter'; item: Chapter } | { kind: 'home'; item: HomeMission };
type Flags = WorldState['flags'];

export const STORY_V = 2;

const done = (progress: ChapterProgress[], id: string) => progress.some((p) => p.chapterId === id && p.status === 'completed');
export const isDone = done;

/** Old saves (c01..c24, t01..t06, met_principal...) start the new story from the birthday morning.
 *  XP and coins are kept; story flags and the clock are reset. Returns null when nothing to migrate. */
export function migrateWorld(world: WorldState): WorldState | null {
  if (world.flags.story_v === STORY_V) return null;
  return {
    ...world,
    flags: { story_v: STORY_V, day: 1, minute: 7 * 60 + 30, en: 85, fo: 80, mo: 75 },
  };
}

const hookId = (id: string) => 'hook_' + id;
/** True once the hook message for this beat / side story has arrived (or it has no hook). */
export const hookArrived = (item: { id: string; hook?: unknown }, flags: Flags) => !item.hook || typeof flags['pm:' + hookId(item.id)] === 'number';

/** The first beat not yet completed, whether or not it is available yet. */
export function pendingBeat(progress: ChapterProgress[]): Chapter | null {
  return BEATS().find((c) => !done(progress, c.id)) ?? null;
}

export function chapterUnlocked(c: Chapter, progress: ChapterProgress[], flags: Flags) {
  const list = BEATS();
  const i = list.indexOf(c);
  if (i < 0) return false;
  if (i > 0 && !done(progress, list[i - 1].id)) return false;
  return i === 0 || done(progress, c.id) || hookArrived(c, flags);
}

/** The beat the player can play now (null while the next hook is still on its way). */
export function nextChapter(progress: ChapterProgress[], world: WorldState): Chapter | null {
  const c = pendingBeat(progress);
  return c && chapterUnlocked(c, progress, world.flags) ? c : null;
}

const sideUnlocked = (m: HomeMission, progress: ChapterProgress[]) => done(progress, m.unlockAfter);
export function openHomeMissions(progress: ChapterProgress[], flags: Flags = {}): HomeMission[] {
  return SIDES().filter((m) => sideUnlocked(m, progress) && !done(progress, m.id) && hookArrived(m, flags));
}

export function failedHomeMissions(progress: ChapterProgress[], world: WorldState): HomeMission[] {
  return SIDES().filter((m) => m.failFlag && world.flags[m.failFlag]);
}

/** Beats and side stories that are unlocked but whose hook has not been scheduled yet. */
export function hooksToSchedule(progress: ChapterProgress[], flags: Flags): { id: string; side: boolean }[] {
  const out: { id: string; side: boolean }[] = [];
  const c = pendingBeat(progress);
  const list = BEATS();
  if (c && c.hook && list.indexOf(c) > 0 && flags['hk:' + c.id] === undefined && !hookArrived(c, flags)) out.push({ id: c.id, side: false });
  for (const m of SIDES()) if (m.hook && sideUnlocked(m, progress) && !done(progress, m.id) && flags['hk:' + m.id] === undefined && !hookArrived(m, flags)) out.push({ id: m.id, side: true });
  return out;
}

/** Hooks whose time has come: returns the item ids. */
export function dueHooks(flags: Flags, nowAbs: number): string[] {
  const ids: string[] = [];
  for (const item of [...BEATS(), ...SIDES()]) {
    const at = flags['hk:' + item.id];
    if (item.hook && typeof at === 'number' && at <= nowAbs && !hookArrived(item, flags)) ids.push(item.id);
  }
  return ids;
}

export interface Objective { text: string; location: string; npc?: string; kind: 'beat' | 'side' }

export function currentObjective(progress: ChapterProgress[], world: WorldState): Objective | null {
  const c = nextChapter(progress, world);
  if (c) return { text: c.objective, location: c.location, npc: c.npc, kind: 'beat' };
  const h = openHomeMissions(progress, world.flags)[0];
  if (h) return { text: h.objective, location: h.location, npc: h.npc, kind: 'side' };
  return null;
}

/** Where each NPC should stand right now (they wait at the place of the beat or side story they host). */
export function npcLocations(progress: ChapterProgress[], world: WorldState): Record<string, string> {
  const map: Record<string, string> = {};
  for (const h of openHomeMissions(progress, world.flags)) map[h.npc] = h.location;
  const c = nextChapter(progress, world);
  if (c) map[c.npc] = c.location;
  return map;
}

export function npcMarkers(progress: ChapterProgress[], world: WorldState): Record<string, 'quest' | 'side' | null> {
  const m: Record<string, 'quest' | 'side' | null> = {};
  const c = nextChapter(progress, world);
  if (c) m[c.npc] = 'quest';
  for (const h of openHomeMissions(progress, world.flags)) if (!m[h.npc]) m[h.npc] = 'side';
  return m;
}

/** What an NPC has for the player when they talk. */
export function npcOffer(npcId: string, progress: ChapterProgress[], world: WorldState): Activity | null {
  const c = nextChapter(progress, world);
  if (c && c.npc === npcId) return { kind: 'chapter', item: c };
  const h = openHomeMissions(progress, world.flags).find((m) => m.npc === npcId) ?? failedHomeMissions(progress, world).find((m) => m.npc === npcId);
  if (h) return { kind: 'home', item: h };
  return null;
}

/** Completed activities this NPC can replay. */
export function npcReplays(npcId: string, progress: ChapterProgress[]): Activity[] {
  const out: Activity[] = [];
  for (const c of BEATS()) if (c.npc === npcId && done(progress, c.id)) out.push({ kind: 'chapter', item: c });
  for (const h of SIDES()) if (h.npc === npcId && done(progress, h.id)) out.push({ kind: 'home', item: h });
  return out;
}

export const findActivity = (id: string): Activity | null => {
  const c = BEATS().find((x) => x.id === id);
  if (c) return { kind: 'chapter', item: c };
  const h = SIDES().find((x) => x.id === id);
  return h ? { kind: 'home', item: h } : null;
};

export const npcName = (id: string) => (NPCS.find((n) => n.id === id)?.name ?? id).replace(/ \(.*\)/, '');

export const TEACHERS = new Set(['meera', 'arjun', 'divyesh', 'fatima', 'gurpreet', 'lakshmi', 'principal', 'inspector', 'anjali', 'editor']);
export const FAMILY = new Set(['maa', 'papa', 'didi', 'dadaji']);
export const FRIENDS = new Set(['zoya', 'kabir', 'ananya', 'rohan']);

/** Channel milestones: subscribers of Palanpur Diaries as the story moves on (docs/story.md). */
export function channelSubscribers(progress: ChapterProgress[], postcards: number): { subs: number; stage: 0 | 1 | 2 | 3 | 4 } {
  const has = (id: string) => done(progress, id);
  const stage = has('s27') ? 4 : has('s21') ? 3 : has('s14') ? 2 : has('s08') ? 1 : 0;
  const base = [has('s03') ? 24 : 0, 312, 1000, 10000, 48000][stage];
  return { subs: base + postcards * 17, stage };
}
