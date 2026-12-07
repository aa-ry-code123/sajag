// The player's phone: which messages have arrived, which are waiting for the night, and what the
// player chose. Everything lives in world flags so it is saved with the rest of the world:
//   pm:<id> = absolute game minute it arrived (day * 1440 + minutes)
//   pa:<id> = id of the action the player picked
//   pr:<thread> = how many messages of that thread have been read
// Beat and side-story hooks are phone messages too (id hook_<itemId>); story.ts decides when they come.
import { PHONE_SCRIPTS, PHONE_THREADS, SAGA, SAGA_IN_PERSON, SAGA_THREADS, type ChapterProgress, type PhoneScript, type WorldState } from '@sajag/shared';
import { BEATS, SIDES, contentVersion } from './content';

type Flags = WorldState['flags'];

export interface Clock { day: number; minutes: number }
export const absMinutes = (c: Clock) => c.day * 1440 + c.minutes;
export const fromAbs = (m: number): Clock => ({ day: Math.floor(m / 1440), minutes: m % 1440 });
/** 9 PM to 5 AM: when night messages arrive. */
export const isNight = (c: Clock) => c.minutes >= 21 * 60 || c.minutes < 5 * 60;

const done = (progress: ChapterProgress[], id: string) => progress.some((p) => p.chapterId === id && p.status === 'completed');
const HOOK = '__hook';

/** Story lines of the online antagonists arrive as night messages, except the in-person ones. */
function sagaScripts(): PhoneScript[] {
  const out: PhoneScript[] = [];
  for (const c of BEATS()) {
    const s = SAGA[c.id];
    if (!s?.after || SAGA_IN_PERSON.has(c.id)) continue;
    s.after.forEach((l, i) => {
      const thread = SAGA_THREADS[l.speaker];
      if (thread) out.push({ id: `saga_${c.id}_${i}`, thread, after: c.id, night: true, text: l.text });
    });
  }
  return out;
}
function hookScripts(): PhoneScript[] {
  return [...BEATS(), ...SIDES()].filter((x) => x.hook).map((x) => ({ id: 'hook_' + x.id, thread: x.hook!.thread, after: HOOK, text: x.hook!.text }));
}

let cache: { v: number; all: PhoneScript[]; byId: Map<string, PhoneScript> } | null = null;
function scripts() {
  if (!cache || cache.v !== contentVersion()) {
    const all = [...PHONE_SCRIPTS, ...sagaScripts(), ...hookScripts()];
    cache = { v: contentVersion(), all, byId: new Map(all.map((s) => [s.id, s])) };
  }
  return cache;
}
export const allScripts = () => scripts().all;
export const scriptById = (id: string) => scripts().byId.get(id);

/** Lines that stay in the face-to-face dialogue after a beat (phone lines are delivered separately). */
export function inPersonAfter(chapterId: string) {
  const after = SAGA[chapterId]?.after ?? [];
  return SAGA_IN_PERSON.has(chapterId) ? after : after.filter((l) => !SAGA_THREADS[l.speaker]);
}

/** Messages whose story moment has come but that have not arrived yet (hooks excluded). */
export function dueScripts(progress: ChapterProgress[], flags: Flags, clock: Clock, forceNight = false): PhoneScript[] {
  return allScripts().filter((s) => s.after !== HOOK && flags['pm:' + s.id] === undefined
    && (s.after === 'start' || done(progress, s.after))
    && (!s.night || forceNight || isNight(clock)));
}

export const FAMILY_THREADS = new Set(['maa', 'papa', 'didi', 'dadaji']);

export interface ThreadView {
  id: string; name: string; subtitle?: string; color?: string; unknown?: boolean; unread: number;
  messages: { id: string; text: string; at: Clock; actions?: { id: string; label: string; kind?: 'safe' | 'danger' | 'neutral' }[]; resolved?: string; feedback?: string; good?: boolean }[];
}

export function buildThreads(flags: Flags): ThreadView[] {
  const threads = new Map<string, ThreadView>();
  const arrived = allScripts().filter((s) => typeof flags['pm:' + s.id] === 'number')
    .sort((a, b) => (flags['pm:' + a.id] as number) - (flags['pm:' + b.id] as number));
  for (const s of arrived) {
    const def = PHONE_THREADS[s.thread] ?? { name: s.thread };
    let t = threads.get(s.thread);
    if (!t) { t = { id: s.thread, ...def, unread: 0, messages: [] }; threads.set(s.thread, t); }
    const picked = flags['pa:' + s.id] as string | undefined;
    const choice = s.choices?.find((c) => c.id === picked);
    t.messages.push({
      id: s.id, text: s.text, at: fromAbs(flags['pm:' + s.id] as number),
      actions: s.choices?.map((c) => ({ id: c.id, label: c.label, kind: 'neutral' as const })),
      resolved: picked, feedback: choice?.feedback, good: choice?.good,
    });
  }
  for (const t of threads.values()) t.unread = Math.max(0, t.messages.length - Number(flags['pr:' + t.id] ?? 0));
  // Newest conversation first.
  return [...threads.values()].sort((a, b) => absMinutes(b.messages[b.messages.length - 1].at) - absMinutes(a.messages[a.messages.length - 1].at));
}

export const unreadCount = (flags: Flags) => buildThreads(flags).reduce((n, t) => n + t.unread, 0);
/** Scam messages that still wait for a decision. */
export const openDecisions = (flags: Flags) => allScripts().filter((s) => s.choices && typeof flags['pm:' + s.id] === 'number' && !flags['pa:' + s.id]).length;
