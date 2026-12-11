// School life (stream C): the calendar, Class 7 B's timetable, attendance and lateness, the school diary
// (remarks), the school bag, unit tests and the RTO cycle licence. Everything is saved in world flags under
// the `sc:` prefix (plus the shared `lic_cycle` flag), so it travels with the rest of the save:
//   sc:att:<day>      'on' | 'late' | 'vlate' | 'absent' | 'exc'   (exc = excused by story duty)
//   sc:arr:<day>      minute the player reached school
//   sc:streak         on-time days in a row
//   sc:rem            JSON list of diary remarks [{ d, k, s?, g? }]
//   sc:cls:<day>:<i>  result of period i: 0..3 (stars) | 'bunk' | 'noid'
//   sc:bag:<day>      JSON list of item ids packed for that day
//   sc:bagchk:<day>   forgotten-item consequences already applied
//   sc:exam:<id>      marks out of 20 (or -1 = absent)
//   sc:study:<subj>   revision sessions before an exam (0..3)
//   sc:det:<day>      'owed' | 'done' | 'skipped'
//   sc:out:<day>      stood outside for period 1
//   sc:brk:<day>      had breakfast
//   sc:exc:<day>      excused for the day (a story beat needed the player during school hours)
//   sc:last           last day whose attendance was closed
//   sc:licFail        game day of the last failed licence attempt
//   sc:licNo          licence number; lic_cycle = true once passed
//   sc:ecyc           absolute minute when the e-cycle rental runs out
import type { WorldState } from '@sajag/shared';
import * as W from './wallet';
import { pushMessage } from './phone';

type Flags = WorldState['flags'];

// ---------- calendar ----------
/** Game day 1 = Friday 1 January 2027. */
export const dateOf = (day: number) => new Date(2027, 0, day);
export const weekday = (day: number) => dateOf(day).getDay(); // 0 Sun .. 6 Sat
export const UTTARAYAN = 14;
export const isHoliday = (day: number) => weekday(day) === 0 || day === UTTARAYAN;
export const isSchoolDay = (day: number) => !isHoliday(day);
/** The first day attendance is marked (day 1 is the birthday and the story's opening). */
export const FIRST_MARKED_DAY = 2;
export const marked = (day: number) => day >= FIRST_MARKED_DAY && isSchoolDay(day);
export function nextSchoolDay(day: number) { let d = day + 1; while (!isSchoolDay(d)) d++; return d; }
export function dateLabel(day: number, lang: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  try { return new Intl.DateTimeFormat(`${lang}-IN`, opts).format(dateOf(day)); } catch { return `Day ${day}`; }
}
export const hhmm = (m: number) => {
  const h = Math.floor(m / 60), mm = Math.floor(m % 60);
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
};

// ---------- subjects and rooms ----------
export type Subject = 'maths' | 'science' | 'english' | 'gujarati' | 'social' | 'computer' | 'pe' | 'library' | 'art';
export interface SubjectInfo { room: string; teacher: string; npc?: string; color: string; icon: string; items: ItemId[] }
export const SUBJECTS: Record<Subject, SubjectInfo> = {
  maths: { room: 'maths_room', teacher: 'Divyesh Sir', npc: 'divyesh', color: '#2f62c9', icon: '➗', items: ['book_maths', 'nb_maths', 'geometry'] },
  science: { room: 'science_lab', teacher: "Anjali Ma'am", npc: 'arjun', color: '#2e8b57', icon: '🧪', items: ['book_science', 'nb_science'] },
  english: { room: 'class_7b', teacher: "Smita Ma'am", color: '#7b3fa0', icon: '📖', items: ['book_english', 'nb_english'] },
  gujarati: { room: 'class_7b', teacher: "Kalpana Ma'am", color: '#c65a12', icon: 'અ', items: ['book_gujarati', 'nb_gujarati'] },
  social: { room: 'class_7b', teacher: 'Rathod Sir', color: '#9a5b2b', icon: '🗺️', items: ['book_social', 'nb_social'] },
  computer: { room: 'computer_lab', teacher: 'Vishal Sir', npc: 'meera', color: '#00838f', icon: '💻', items: ['book_computer'] },
  pe: { room: 'playground', teacher: 'Coach Gurpreet', npc: 'gurpreet', color: '#c0392b', icon: '🏃', items: ['pe_shoes'] },
  library: { room: 'library', teacher: 'Mrs. Fatima Sheikh', npc: 'fatima', color: '#6d4c41', icon: '📚', items: ['library_book'] },
  art: { room: 'art_room', teacher: "Zarina Ma'am", color: '#d81b60', icon: '🎨', items: ['art_kit'] },
};
export const SUBJECT_LIST = Object.keys(SUBJECTS) as Subject[];

// ---------- bag items ----------
export type ItemId =
  | 'book_maths' | 'nb_maths' | 'book_science' | 'nb_science' | 'book_english' | 'nb_english' | 'book_gujarati' | 'nb_gujarati'
  | 'book_social' | 'nb_social' | 'book_computer' | 'geometry' | 'pe_shoes' | 'library_book' | 'art_kit'
  | 'id_card' | 'lunch' | 'bottle' | 'diary' | 'comic' | 'ball' | 'game';
export interface ItemInfo { kind: 'book' | 'notebook' | 'thing' | 'extra'; subject?: Subject; kg: number }
export const ITEMS: Record<ItemId, ItemInfo> = {
  book_maths: { kind: 'book', subject: 'maths', kg: 0.55 }, nb_maths: { kind: 'notebook', subject: 'maths', kg: 0.2 },
  book_science: { kind: 'book', subject: 'science', kg: 0.55 }, nb_science: { kind: 'notebook', subject: 'science', kg: 0.2 },
  book_english: { kind: 'book', subject: 'english', kg: 0.45 }, nb_english: { kind: 'notebook', subject: 'english', kg: 0.2 },
  book_gujarati: { kind: 'book', subject: 'gujarati', kg: 0.4 }, nb_gujarati: { kind: 'notebook', subject: 'gujarati', kg: 0.2 },
  book_social: { kind: 'book', subject: 'social', kg: 0.6 }, nb_social: { kind: 'notebook', subject: 'social', kg: 0.2 },
  book_computer: { kind: 'book', subject: 'computer', kg: 0.35 },
  geometry: { kind: 'thing', subject: 'maths', kg: 0.2 }, pe_shoes: { kind: 'thing', subject: 'pe', kg: 0.7 },
  library_book: { kind: 'thing', subject: 'library', kg: 0.3 }, art_kit: { kind: 'thing', subject: 'art', kg: 0.4 },
  id_card: { kind: 'thing', kg: 0.02 }, lunch: { kind: 'thing', kg: 0.45 }, bottle: { kind: 'thing', kg: 0.6 }, diary: { kind: 'thing', kg: 0.1 },
  comic: { kind: 'extra', kg: 0.15 }, ball: { kind: 'extra', kg: 0.06 }, game: { kind: 'extra', kg: 0.3 },
};
export const ITEM_LIST = Object.keys(ITEMS) as ItemId[];
export const ALWAYS: ItemId[] = ['id_card', 'diary', 'lunch', 'bottle'];
/** School Bag Policy 2020 (Ministry of Education): a bag should weigh at most ~10% of the child's weight. */
export const BAG_LIMIT_KG = 3.5;

// ---------- the day ----------
export const ASSEMBLY = 7 * 60 + 50;
export const BELL = 8 * 60;
const P = [[480, 520], [520, 560], [560, 600], [630, 670], [670, 710], [710, 750], [750, 790]] as const;
export const LUNCH: [number, number] = [600, 630];
export const dayEnd = (day: number) => (weekday(day) === 6 ? 670 : 810);

/** Class 7 B's week. Indices 0-2 before lunch, 3-6 after. Saturday is a half day. */
const WEEK: Record<number, Subject[]> = {
  1: ['maths', 'english', 'science', 'gujarati', 'social', 'computer', 'pe'],
  2: ['science', 'maths', 'social', 'english', 'art', 'gujarati', 'library'],
  3: ['english', 'maths', 'computer', 'science', 'social', 'pe', 'gujarati'],
  4: ['maths', 'science', 'gujarati', 'social', 'english', 'library', 'art'],
  5: ['social', 'science', 'maths', 'computer', 'english', 'gujarati', 'pe'],
  6: ['maths', 'english', 'science', 'library'],
};
export const weekSubjects = (wd: number) => WEEK[wd] ?? [];

export type ExamId = 'ut1_maths' | 'ut1_science' | 'ut2_english' | 'ut2_social';
export interface ExamInfo { id: ExamId; day: number; subject: Subject; start: number; end: number; test: 1 | 2 }
export const EXAMS: ExamInfo[] = [
  { id: 'ut1_maths', day: 8, subject: 'maths', start: 480, end: 560, test: 1 },
  { id: 'ut1_science', day: 8, subject: 'science', start: 630, end: 710, test: 1 },
  { id: 'ut2_english', day: 12, subject: 'english', start: 480, end: 560, test: 2 },
  { id: 'ut2_social', day: 12, subject: 'social', start: 630, end: 710, test: 2 },
];
export const examById = (id: string) => EXAMS.find((e) => e.id === id) ?? null;
export const nextExam = (day: number) => EXAMS.find((e) => e.day >= day) ?? null;

export interface Slot {
  kind: 'assembly' | 'period' | 'lunch' | 'exam' | 'diary';
  /** Period number shown to the player (1..7) for periods; exam slots cover two periods. */
  n?: number;
  /** Index into the stored results (0..6). */
  i?: number;
  subject?: Subject;
  exam?: ExamInfo;
  start: number; end: number;
  room: string;
}

export const EXAM_ROOMS = ['exam_hall', 'auditorium'];

export function daySlots(day: number): Slot[] {
  if (!isSchoolDay(day)) return [];
  const subs = weekSubjects(weekday(day));
  const exams = EXAMS.filter((e) => e.day === day);
  const out: Slot[] = [{ kind: 'assembly', start: ASSEMBLY, end: BELL, room: 'class_7b' }];
  subs.forEach((s, i) => {
    const [start, end] = P[i];
    const ex = exams.find((e) => start >= e.start && end <= e.end);
    if (ex) { if (start === ex.start) out.push({ kind: 'exam', n: i + 1, i, exam: ex, subject: ex.subject, start: ex.start, end: ex.end, room: 'exam_hall' }); }
    else out.push({ kind: 'period', n: i + 1, i, subject: s, start, end, room: SUBJECTS[s].room });
    if (i === 2) out.push({ kind: 'lunch', start: LUNCH[0], end: LUNCH[1], room: 'canteen' });
  });
  if (weekday(day) !== 6) out.push({ kind: 'diary', start: 790, end: 810, room: 'class_7b' });
  return out;
}
export const slotAt = (day: number, minute: number) => daySlots(day).find((s) => minute >= s.start && minute < s.end) ?? null;
export const nextSlot = (day: number, minute: number) => daySlots(day).find((s) => s.start > minute && s.kind !== 'diary') ?? null;
/** Items the timetable asks for on a day. */
export function requiredItems(day: number): ItemId[] {
  const set = new Set<ItemId>(ALWAYS);
  for (const s of daySlots(day)) if (s.kind === 'period' && s.subject) for (const it of SUBJECTS[s.subject].items) set.add(it);
  return ITEM_LIST.filter((i) => set.has(i));
}

// ---------- flags ----------
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
function json<T>(v: unknown, d: T): T { if (typeof v !== 'string') return d; try { return JSON.parse(v) as T; } catch { return d; } }
export const withFlags = (w: WorldState, patch: Record<string, string | number | boolean | null>): WorldState => {
  const flags = { ...w.flags };
  for (const [k, v] of Object.entries(patch)) { if (v === null) delete flags[k]; else flags[k] = v; }
  return { ...w, flags };
};

export type Attendance = 'on' | 'late' | 'vlate' | 'absent' | 'exc';
export const attendance = (f: Flags, day: number) => (f['sc:att:' + day] as Attendance | undefined) ?? null;

export type RemarkKey = 'late' | 'vlate' | 'absent' | 'bunk' | 'nobook' | 'noid' | 'nogeo' | 'detSkip' | 'streak' | 'goodClass' | 'examTop' | 'heavyBag';
export interface Remark { d: number; k: RemarkKey; s?: Subject; g?: boolean }
export const remarks = (f: Flags): Remark[] => json<Remark[]>(f['sc:rem'], []);
export const GOOD_REMARKS = new Set<RemarkKey>(['streak', 'goodClass', 'examTop']);
export function addRemark(w: WorldState, r: Omit<Remark, 'g'>): WorldState {
  const list = remarks(w.flags);
  if (list.some((x) => x.d === r.d && x.k === r.k && x.s === r.s)) return w;
  return withFlags(w, { 'sc:rem': JSON.stringify([...list, { ...r, ...(GOOD_REMARKS.has(r.k) ? { g: true } : {}) }].slice(-40)) });
}

export const bagFor = (f: Flags, day: number): ItemId[] | null => {
  const v = f['sc:bag:' + day];
  return typeof v === 'string' ? json<ItemId[]>(v, []) : null;
};
export const bagKg = (items: ItemId[]) => Math.round(items.reduce((s, i) => s + (ITEMS[i]?.kg ?? 0), 0) * 100) / 100;
/** Items missing for a day ("not packed at all" means everything but the ID card and diary, which live in the bag). */
export function missingItems(f: Flags, day: number): ItemId[] {
  const packed = bagFor(f, day) ?? ['id_card', 'diary'];
  return requiredItems(day).filter((i) => !packed.includes(i));
}
/** Which day the bag should be packed for right now: tonight → tomorrow's school day; morning before school → today. */
export function packingDay(day: number, minute: number) {
  if (isSchoolDay(day) && minute < BELL) return day;
  return nextSchoolDay(day);
}

export type ClassResult = number | 'bunk' | 'noid';
export const classResult = (f: Flags, day: number, i: number) => (f[`sc:cls:${day}:${i}`] as ClassResult | undefined) ?? null;

export const studyLevel = (f: Flags, s: Subject) => Math.min(3, num(f['sc:study:' + s]));
export const examMarks = (f: Flags, id: ExamId) => (typeof f['sc:exam:' + id] === 'number' ? (f['sc:exam:' + id] as number) : null);

// ---------- money (stream B's wallet: ledger lines in the phone's Wallet view) ----------
export const canAfford = W.canAfford;
/** A fine or cut: takes up to `n` (never below zero). */
export const fine = (w: WorldState, n: number, reason = 'fine') => W.deduct(w, n, reason);
/** A purchase: unchanged world if the player can't afford it (check canAfford first). */
export const pay = (w: WorldState, n: number, reason: string) => W.spend(w, n, reason);
/** A message from a family member into the phone. */
export const familyMessage = (w: WorldState, id: string, thread: string, text: string, at: number) => pushMessage(w, id, thread, text, at);

// ---------- licences and rentals ----------
// Sajag city has no age limit: anyone who passes the RTO test may drive. Licences come in order:
// cycle (e-cycles), then scooter, then car. Flags: lic_cycle / lic_scooter / lic_car, sc:licNo[:class], sc:licFail.
export type LicClass = 'cycle' | 'scooter' | 'car';
export const LIC_CLASSES: LicClass[] = ['cycle', 'scooter', 'car'];
export const hasLic = (f: Flags, c: LicClass) => !!f['lic_' + c];
export const hasLicence = (f: Flags) => hasLic(f, 'cycle');
/** The next licence the RTO will test for (null = all done). */
export const nextLicence = (f: Flags): LicClass | null => LIC_CLASSES.find((c) => !hasLic(f, c)) ?? null;
export const licenceBlockedToday = (f: Flags, day: number) => nextLicence(f) !== null && num(f['sc:licFail'], -9) === day;
export const licFlags = (c: LicClass, no: string, day: number): Flags =>
  c === 'cycle' ? { lic_cycle: true, 'sc:licNo': no, 'sc:licDay': day } : { ['lic_' + c]: true, ['sc:licNo:' + c]: no, ['sc:licDay:' + c]: day };

export type RentKind = 'ecycle' | 'scooter' | 'car';
/** What the vehicle stands rent out: price in rupees for a block of game minutes. */
export const RENTALS: { k: RentKind; lic: LicClass; price: number; minutes: number }[] = [
  { k: 'ecycle', lic: 'cycle', price: 10, minutes: 30 },
  { k: 'scooter', lic: 'scooter', price: 30, minutes: 45 },
  { k: 'car', lic: 'car', price: 60, minutes: 60 },
];
/** The rental in use: sc:rent = JSON {k, u: until (absolute minute)}; old saves used sc:ecyc = until. */
export function currentRental(f: Flags): { k: RentKind; until: number } | null {
  const r = f['sc:rent'];
  if (typeof r === 'string') { try { const d = JSON.parse(r); if (d && typeof d.u === 'number') return { k: d.k, until: d.u }; } catch { /* ignore */ } }
  const old = num(f['sc:ecyc'], 0);
  return old ? { k: 'ecycle', until: old } : null;
}

// ---------- report card ----------
export interface ReportCard {
  marked: number; present: number; late: number; absent: number; pct: number;
  exams: { id: ExamId; subject: Subject; test: 1 | 2; day: number; marks: number | null }[];
  classes: Partial<Record<Subject, { done: number; stars: number }>>;
  remarks: Remark[]; conduct: 'A' | 'B' | 'C'; streak: number;
}
export function reportCard(f: Flags, today: number, minute: number): ReportCard {
  let markedDays = 0, present = 0, late = 0, absent = 0;
  for (let d = FIRST_MARKED_DAY; d <= today; d++) {
    if (!marked(d)) continue;
    const a = attendance(f, d);
    if (!a) { if (d < today || minute >= dayEnd(d)) { markedDays++; absent++; } continue; }
    markedDays++;
    if (a === 'absent') absent++; else { present++; if (a === 'late' || a === 'vlate') late++; }
  }
  const classes: ReportCard['classes'] = {};
  for (const k of Object.keys(f)) {
    const m = /^sc:cls:(\d+):(\d+)$/.exec(k);
    if (!m) continue;
    const v = f[k];
    const s = daySlots(Number(m[1])).find((x) => x.i === Number(m[2]))?.subject;
    if (!s || typeof v !== 'number') continue;
    const c = classes[s] ?? { done: 0, stars: 0 };
    c.done++; c.stars += v; classes[s] = c;
  }
  const rem = remarks(f);
  const bad = rem.filter((r) => !r.g).length;
  return {
    marked: markedDays, present, late, absent, pct: markedDays ? Math.round((present / markedDays) * 100) : 100,
    exams: EXAMS.map((e) => ({ id: e.id, subject: e.subject, test: e.test, day: e.day, marks: examMarks(f, e.id) })),
    classes, remarks: rem, conduct: bad <= 1 ? 'A' : bad <= 3 ? 'B' : 'C', streak: num(f['sc:streak']),
  };
}

// ---------- rooms: where is the player? ----------
export interface Loc { id: string; x: number; z: number; zone: string }
/** Nearest school/home room within reach (rooms are a few metres across). */
export function roomAt(locs: Record<string, Loc>, x: number, z: number, reach = 7.5): string | null {
  let best: { id: string; d: number } | null = null;
  for (const l of Object.values(locs)) {
    if (l.zone !== 'school' && l.zone !== 'home' && !['rto', 'exam_hall'].includes(l.id)) continue;
    const d = Math.hypot(l.x - x, l.z - z);
    if (d < reach && (!best || d < best.d)) best = { id: l.id, d };
  }
  return best?.id ?? null;
}
/** The exam room that exists in this world. */
export const examRoom = (locs: Record<string, unknown>) => EXAM_ROOMS.find((r) => locs[r]) ?? 'auditorium';
