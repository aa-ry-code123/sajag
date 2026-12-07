// Story progression rules: what the player should do next, which NPCs offer what.
import { CHAPTERS, SIDE_MISSIONS, NPCS, type Chapter, type ChapterProgress, type HomeMission, type WorldState } from '@sajag/shared';

export type Activity = { kind: 'chapter'; item: Chapter } | { kind: 'home'; item: HomeMission };

const done = (progress: ChapterProgress[], id: string) => progress.some((p) => p.chapterId === id && p.status === 'completed');

export function chapterUnlocked(c: Chapter, progress: ChapterProgress[], world: WorldState) {
  if (!world.flags.met_class) return false;
  if (c.number === 1) return true;
  const prev = CHAPTERS.find((x) => x.number === c.number - 1)!;
  return done(progress, prev.id);
}

export function nextChapter(progress: ChapterProgress[], world: WorldState): Chapter | null {
  return CHAPTERS.find((c) => !done(progress, c.id) && chapterUnlocked(c, progress, world)) ?? null;
}

export function openHomeMissions(progress: ChapterProgress[]): HomeMission[] {
  return SIDE_MISSIONS.filter((m) => done(progress, m.unlockAfter) && (!done(progress, m.id)));
}

export function failedHomeMissions(progress: ChapterProgress[], world: WorldState): HomeMission[] {
  return SIDE_MISSIONS.filter((m) => m.failFlag && world.flags[m.failFlag]);
}

export interface Objective { text: string; location: string; npc?: string }

export function currentObjective(progress: ChapterProgress[], world: WorldState): Objective | null {
  if (!world.flags.prologue) return { text: 'Talk to Maa in the kitchen', location: 'kitchen', npc: 'maa' };
  if (!world.flags.met_principal) return { text: 'Walk to Shri Ram Vidyalaya and meet Veena Ma\'am in the principal\'s office', location: 'principal_office', npc: 'principal' };
  if (!world.flags.met_class) return { text: 'Find Class 7 B and meet your class teacher, Divyesh Sir', location: 'class_7b_front', npc: 'divyesh' };
  const c = nextChapter(progress, world);
  if (c) {
    const npc = NPCS.find((n) => n.id === c.npc)!;
    return { text: `Chapter ${c.number}: meet ${npc.name.replace(/ \(.*\)/, '')}`, location: c.location, npc: c.npc };
  }
  const h = openHomeMissions(progress)[0];
  if (h) return { text: `${h.id.startsWith('t') ? 'Town' : 'Home'}: ${h.title.en}`, location: h.location, npc: h.npc };
  return null;
}

/** Where each NPC should stand right now (they move to the location of the chapter they are hosting). */
export function npcLocations(progress: ChapterProgress[], world: WorldState): Record<string, string> {
  const map: Record<string, string> = {};
  const c = nextChapter(progress, world);
  if (c) map[c.npc] = c.location;
  for (const h of openHomeMissions(progress)) map[h.npc] = h.location;
  if (!world.flags.prologue) map.maa = 'kitchen';
  if (world.flags.met_principal && !world.flags.met_class) map.divyesh = 'class_7b_front';
  return map;
}

export function npcMarkers(progress: ChapterProgress[], world: WorldState): Record<string, 'quest' | 'side' | null> {
  const m: Record<string, 'quest' | 'side' | null> = {};
  const obj = currentObjective(progress, world);
  if (obj?.npc) m[obj.npc] = 'quest';
  for (const h of openHomeMissions(progress)) if (!m[h.npc]) m[h.npc] = 'side';
  return m;
}

/** What an NPC offers when the player talks to them. */
export function npcOffer(npcId: string, progress: ChapterProgress[], world: WorldState): Activity | null {
  const c = nextChapter(progress, world);
  if (c && c.npc === npcId) return { kind: 'chapter', item: c };
  const h = openHomeMissions(progress).find((m) => m.npc === npcId) ?? failedHomeMissions(progress, world).find((m) => m.npc === npcId);
  if (h) return { kind: 'home', item: h };
  return null;
}

/** Completed activities this NPC can replay. */
export function npcReplays(npcId: string, progress: ChapterProgress[]): Activity[] {
  const out: Activity[] = [];
  for (const c of CHAPTERS) if (c.npc === npcId && done(progress, c.id)) out.push({ kind: 'chapter', item: c });
  for (const h of SIDE_MISSIONS) if (h.npc === npcId && done(progress, h.id)) out.push({ kind: 'home', item: h });
  return out;
}

export const TEACHERS = new Set(['meera', 'arjun', 'divyesh', 'fatima', 'gurpreet', 'lakshmi', 'principal', 'inspector', 'kavach']);
