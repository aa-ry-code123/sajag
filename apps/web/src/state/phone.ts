// The player's phone: which messages have arrived, which are waiting for the night, and what the
// player chose. Everything lives in world flags so it is saved with the rest of the world:
//   pm:<id> = absolute game minute it arrived (day * 1440 + minutes)
//   pa:<id> = id of the action the player picked
//   pr:<thread> = how many messages of that thread have been read
//   pw:<id> = JSON {ok, f} result of a "write a reply" task (f = Saathi's feedback; the player's words are a dm: message)
//   ck:<id> = the player checked this message with Saathi (so the check is counted once)
// Beat and side-story hooks are phone messages too (id hook_<itemId>); story.ts decides when they come.
import { liveTemplate, PHONE_SCRIPTS, PHONE_THREADS, SAGA, SAGA_IN_PERSON, SAGA_THREADS, type ChapterProgress, type PhoneScript, type WorldState } from '@sajag/shared';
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

// ---------- living situations (written by Saathi each day; content/live.ts) ----------
// Saved in world flags as 'lv:<day>' = {k: kind, s: sender, t: text, c: [{id, l: label, f: feedback}]}. Which answer
// is safe always comes from the template, never from the saved words.
let live: PhoneScript[] = [];
let liveKey = '';
export const liveFlag = (day: number) => 'lv:' + day;
export function syncLive(flags: Flags) {
  const keys = Object.keys(flags).filter((k) => k.startsWith('lv:')).sort();
  const key = keys.map((k) => k + flags[k]).join('|');
  if (key === liveKey) return;
  liveKey = key;
  live = [];
  for (const k of keys) {
    try {
      const d = JSON.parse(String(flags[k])) as { k: string; s: string; t: string; c: { id: string; l: string; f: string }[] };
      const tpl = liveTemplate(d.k);
      if (!tpl) continue;
      const day = k.slice(3), thread = 'lv_' + day;
      PHONE_THREADS[thread] = { name: d.s, subtitle: tpl.unknown ? 'Not in your contacts' : 'New chat', color: '#5c6bc0', unknown: tpl.unknown };
      live.push({ id: 'live_' + day, thread, after: 'start', skill: tpl.skill, text: d.t,
        choices: tpl.choices.map((c) => { const w = d.c.find((x) => x.id === c.id); return { id: c.id, good: c.good, label: w?.l || c.label, feedback: w?.f || c.feedback }; }) });
    } catch { /* a damaged save: skip that day */ }
  }
  cache = null;
}

let cache: { v: number; all: PhoneScript[]; byId: Map<string, PhoneScript> } | null = null;
function scripts() {
  if (!cache || cache.v !== contentVersion()) {
    const all = [...PHONE_SCRIPTS, ...sagaScripts(), ...hookScripts(), ...live];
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
  messages: {
    id: string; text: string; at: Clock; mine?: boolean; actions?: { id: string; label: string; kind?: 'safe' | 'danger' | 'neutral' }[]; resolved?: string; feedback?: string; good?: boolean;
    /** A "write a reply" task and, once done, how it went. */
    compose?: { goal: string; prompt: string }; composed?: { ok: boolean; f: string };
  }[];
}

/** Result of a reply task, from flags. */
export function composedOf(flags: Flags, id: string): { ok: boolean; f: string } | undefined {
  const v = flags['pw:' + id];
  if (typeof v !== 'string') return undefined;
  try { const d = JSON.parse(v) as { ok?: unknown; f?: unknown }; return { ok: !!d.ok, f: typeof d.f === 'string' ? d.f : '' }; } catch { return undefined; }
}

// Messages sent by game systems (pocket money from Papa, trip shared with Maa, a teacher's note...):
//   dm:<id> = JSON {t: thread, x: text, a: absolute minute, m?: 1 when sent by the player}
interface DynMsg { id: string; t: string; x: string; a: number; m?: number }
function dynMessages(flags: Flags): DynMsg[] {
  const out: DynMsg[] = [];
  for (const [k, v] of Object.entries(flags)) {
    if (!k.startsWith('dm:') || typeof v !== 'string') continue;
    try { const d = JSON.parse(v) as Omit<DynMsg, 'id'>; if (d && typeof d.t === 'string' && typeof d.x === 'string') out.push({ id: k.slice(3), ...d, a: Number(d.a) || 0 }); } catch { /* ignore */ }
  }
  return out;
}
/** Adds a message from a game system to a thread (e.g. Papa: "Pocket money sent"). `mine` = sent by the player. */
export function pushMessage<W extends { flags: Flags }>(world: W, id: string, thread: string, text: string, at: number, mine = false): W {
  return { ...world, flags: { ...world.flags, ['dm:' + id]: JSON.stringify({ t: thread, x: text, a: at, ...(mine ? { m: 1 } : {}) }) } };
}
/** The same as flags, for GamePage's setFlags(). */
export const messageFlag = (id: string, thread: string, text: string, at: number, mine = false) =>
  ({ ['dm:' + id]: JSON.stringify({ t: thread, x: text, a: at, ...(mine ? { m: 1 } : {}) }) });

export function buildThreads(flags: Flags): ThreadView[] {
  syncLive(flags);
  const threads = new Map<string, ThreadView>();
  const dyn = dynMessages(flags);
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
      ...(s.compose ? { compose: s.compose, composed: composedOf(flags, s.id) } : {}),
    });
  }
  for (const d of dyn) {
    const def = PHONE_THREADS[d.t] ?? { name: d.t };
    let t = threads.get(d.t);
    if (!t) { t = { id: d.t, ...def, unread: 0, messages: [] }; threads.set(d.t, t); }
    t.messages.push({ id: 'dm_' + d.id, text: d.x, at: fromAbs(d.a), ...(d.m ? { mine: true } : {}) });
  }
  if (dyn.length) for (const t of threads.values()) t.messages.sort((a, b) => absMinutes(a.at) - absMinutes(b.at));
  for (const t of threads.values()) t.unread = t.messages.slice(Number(flags['pr:' + t.id] ?? 0)).filter((m) => !m.mine).length;
  // Newest conversation first.
  return [...threads.values()].sort((a, b) => absMinutes(b.messages[b.messages.length - 1].at) - absMinutes(a.messages[a.messages.length - 1].at));
}

export const unreadCount = (flags: Flags) => buildThreads(flags).reduce((n, t) => n + t.unread, 0);
/** Scam messages and reply tasks that still wait for the player. */
export const openDecisions = (flags: Flags) => allScripts().filter((s) => typeof flags['pm:' + s.id] === 'number'
  && ((s.choices && !flags['pa:' + s.id]) || (s.compose && flags['pw:' + s.id] === undefined))).length;
