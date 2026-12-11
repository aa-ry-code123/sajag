// Story progression: the beats (s01..s34, in STORY_ORDER) follow one another; side stories (q01..q20) open as the story
// moves on. A beat or side story with a `hook` becomes available once its hook message has arrived on the
// phone, which happens a little while after the previous beat ends (see scheduleHooks). Nothing here
// talks about chapters: the player only ever sees objectives.
import { NPCS, type Chapter, type ChapterProgress, type HomeMission, type WorldState } from '@sajag/shared';
import { BEATS, SIDES } from './content';
import { closedGate } from './caseboard';
import { AWARD_BEAT, awardReady, safeCity } from './safecity';

export type Activity = { kind: 'chapter'; item: Chapter } | { kind: 'home'; item: HomeMission };
type Flags = WorldState['flags'];

export const STORY_V = 3;

const done = (progress: ChapterProgress[], id: string) => progress.some((p) => p.chapterId === id && p.status === 'completed');
export const isDone = done;
/** Done, or skipped by a save migration (a beat added before the player's furthest point). */
const passed = (progress: ChapterProgress[], flags: Flags, id: string) => !!flags['skip:' + id] || done(progress, id);

/** Saves migrate to the current story:
 *  - very old saves (c01..c24, t01..t06...) start the story from the birthday morning; XP and money are kept,
 *    story flags and the clock are reset;
 *  - story v2 saves (s01..s27) keep everything. The Black Kite beats added since (s28..s34) that come before
 *    the player's furthest completed beat are marked `skip:<id>`, so nobody is sent back in time.
 *  Returns null when there is nothing to migrate. */
export function migrateWorld(world: WorldState, progress: ChapterProgress[] = []): WorldState | null {
  if (world.flags.story_v === STORY_V) return null;
  if (world.flags.story_v === 2) {
    const list = BEATS();
    let furthest = -1;
    list.forEach((c, i) => { if (done(progress, c.id)) furthest = i; });
    const skips: Record<string, boolean | number> = {};
    list.forEach((c, i) => { if (i < furthest && !done(progress, c.id)) skips['skip:' + c.id] = true; });
    // The old suspects dialogue already solved "who types @sach_bolo": open that Case Board gate too.
    if (world.flags.case_solved) for (const k of ['l_font', 'l_inside', 'l_hack']) skips['cb:' + k] = 1;
    if (world.flags.case_solved) skips['gate:s22'] = true;
    return { ...world, flags: { ...world.flags, ...skips, story_v: STORY_V } };
  }
  return {
    ...world,
    flags: { story_v: STORY_V, day: 1, minute: 7 * 60 + 30, en: 85, fo: 80, mo: 75 },
  };
}

const hookId = (id: string) => 'hook_' + id;
/** True once the hook message for this beat / side story has arrived (or it has no hook). */
export const hookArrived = (item: { id: string; hook?: unknown }, flags: Flags) => !item.hook || typeof flags['pm:' + hookId(item.id)] === 'number';

/** The first beat not yet completed, whether or not it is available yet. */
export function pendingBeat(progress: ChapterProgress[], flags: Flags = {}): Chapter | null {
  return BEATS().find((c) => !passed(progress, flags, c.id)) ?? null;
}

/** Why the next beat is waiting, beyond its hook: a Case Board gate, or the award's Safe City condition. */
export function beatBlock(c: Chapter, progress: ChapterProgress[], flags: Flags): { kind: 'case' | 'city' | 'licence'; text: string } | null {
  if (done(progress, c.id)) return null;
  if (c.needs && !flags['lic_' + c.needs.lic]) return { kind: 'licence', text: c.needs.why };
  const g = closedGate(c.id, flags);
  if (g) return { kind: 'case', text: g.objective };
  if (c.id === AWARD_BEAT && !awardReady(progress, flags)) {
    const sc = safeCity(progress, flags);
    return { kind: 'city', text: `Safe City ${sc.percent}%: clear the last ${sc.open.length === 1 ? 'hotspot' : `${sc.open.length} hotspots`} on your map before the award (${sc.open.map((h) => h.label).join(', ')}).` };
  }
  return null;
}

export function chapterUnlocked(c: Chapter, progress: ChapterProgress[], flags: Flags) {
  const list = BEATS();
  const i = list.indexOf(c);
  if (i < 0) return false;
  if (i > 0 && !passed(progress, flags, list[i - 1].id)) return false;
  if (done(progress, c.id)) return true;
  if (beatBlock(c, progress, flags)) return false;
  return i === 0 || hookArrived(c, flags);
}

/** The beat the player can play now (null while the next hook is still on its way or a gate is closed). */
export function nextChapter(progress: ChapterProgress[], world: WorldState): Chapter | null {
  const c = pendingBeat(progress, world.flags);
  return c && chapterUnlocked(c, progress, world.flags) ? c : null;
}

const sideUnlocked = (m: HomeMission, progress: ChapterProgress[], flags: Flags = {}) => passed(progress, flags, m.unlockAfter);
/** Side stories open as soon as their chapter is done. The hook message is a nudge, not a gate, so a quest can
 *  never be lost by missing or clearing a message thread. */
export function openHomeMissions(progress: ChapterProgress[], flags: Flags = {}): HomeMission[] {
  return SIDES().filter((m) => sideUnlocked(m, progress, flags) && !done(progress, m.id));
}

/** Every side story with where the player stands: for the Journal's quest list. */
export function questList(progress: ChapterProgress[], flags: Flags = {}) {
  const num = (id: string) => BEATS().find((c) => c.id === id)?.number ?? 0;
  return SIDES().map((m) => ({
    m,
    status: done(progress, m.id) ? 'done' as const : sideUnlocked(m, progress, flags) ? 'open' as const : 'locked' as const,
    after: num(m.unlockAfter),
  })).sort((a, b) => a.after - b.after);
}

export function failedHomeMissions(progress: ChapterProgress[], world: WorldState): HomeMission[] {
  return SIDES().filter((m) => m.failFlag && world.flags[m.failFlag]);
}

/** Beats and side stories that are unlocked but whose hook has not been scheduled yet. */
export function hooksToSchedule(progress: ChapterProgress[], flags: Flags): { id: string; side: boolean }[] {
  const out: { id: string; side: boolean }[] = [];
  const c = pendingBeat(progress, flags);
  const list = BEATS();
  if (c && c.hook && list.indexOf(c) > 0 && flags['hk:' + c.id] === undefined && !hookArrived(c, flags)) out.push({ id: c.id, side: false });
  for (const m of SIDES()) if (m.hook && sideUnlocked(m, progress, flags) && !done(progress, m.id) && flags['hk:' + m.id] === undefined && !hookArrived(m, flags)) out.push({ id: m.id, side: true });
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

/** kind 'case': the next beat waits for links on the Case Board; 'city': the award waits for Safe City. */
export interface Objective { text: string; location: string; npc?: string; kind: 'beat' | 'side' | 'case' | 'city' | 'licence' }

export function currentObjective(progress: ChapterProgress[], world: WorldState): Objective | null {
  const c = nextChapter(progress, world);
  if (c) return { text: c.objective, location: c.location, npc: c.npc, kind: 'beat' };
  const p = pendingBeat(progress, world.flags);
  const block = p && beatBlock(p, progress, world.flags);
  if (p && block && block.kind === 'case') return { text: block.text, location: p.location, kind: 'case' };
  if (p && block && block.kind === 'licence') return { text: block.text, location: p.needs?.lic === 'pilot' ? 'flight_school' : 'rto', kind: 'licence' };
  if (p && block && block.kind === 'city') {
    const open = safeCity(progress, world.flags).open[0];
    const side = open && openHomeMissions(progress, world.flags).find((m) => m.id === open.clearedBy);
    return { text: block.text, location: side?.location ?? open?.location ?? p.location, npc: side?.npc, kind: 'city' };
  }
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

export const TEACHERS = new Set(['meera', 'arjun', 'divyesh', 'fatima', 'gurpreet', 'lakshmi', 'principal', 'inspector', 'anjali', 'editor', 'constable', 'parmar', 'collector']);
export const FAMILY = new Set(['maa', 'papa', 'didi', 'dadaji']);
export const FRIENDS = new Set(['zoya', 'kabir', 'ananya', 'rohan']);

/** Channel milestones: subscribers of Palanpur Diaries as the story moves on (docs/story.md). */
export function channelSubscribers(progress: ChapterProgress[], postcards: number): { subs: number; stage: 0 | 1 | 2 | 3 | 4 } {
  const has = (id: string) => done(progress, id);
  const stage = has('s27') || has('s34') ? 4 : has('s21') ? 3 : has('s14') ? 2 : has('s08') ? 1 : 0;
  const base = [has('s03') ? 24 : 0, 312, 1000, 10000, 48000][stage];
  return { subs: base + postcards * 17, stage };
}
