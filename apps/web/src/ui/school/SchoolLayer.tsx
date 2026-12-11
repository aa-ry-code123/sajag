// School life, wired into the game: one hook that GamePage calls. It watches the clock and where the player is
// (attendance, lateness, bunking, lunch, detention, the 9 PM bag reminder, e-cycle rental time), offers the
// right action in the timetable chip, points the objective at the right room when no story beat is waiting,
// and renders the school screens (timetable, class, bag, exam, licence, standing outside, detention).
// It pauses itself whenever GamePage shows anything but free play (story scenes, dialogue, the phone...).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { fmt, trS, type Lang, type WorldState } from '@sajag/shared';
import {
  BELL, EXAMS, FIRST_MARKED_DAY, LUNCH, SUBJECTS, addRemark, attendance, bagFor, bagKg, BAG_LIMIT_KG, canAfford, classResult, dateLabel, dayEnd,
  daySlots, examById, examMarks, examRoom, familyMessage, fine, hasLic, hasLicence, hhmm, isSchoolDay, licenceBlockedToday, licFlags, marked, missingItems,
  currentRental, nextLicence, RENTALS, type LicClass, type RentKind,
  nextSchoolDay, nextSlot, packingDay, pay, reportCard, roomAt, slotAt, studyLevel, withFlags,
  type ExamInfo, type ItemId, type Loc, type Slot, type Subject,
} from '../../state/school';
import { TimetableSheet, SchoolChip, type ChipView } from './Timetable';
import { ClassRun } from './ClassRun';
import { BagPack } from './BagPack';
import { ExamPaper } from './ExamPaper';
import { Licence } from './Licence';
import { RentSheet } from './RentSheet';
import { deviceKind } from '../../state/device';
import { Detention, StandOutside } from './Moments';
import { itemName, slotName, subjName, useEscape } from './common';
import './school.css';

interface Meters { en: number; fo: number; mo: number }
interface GameLike {
  locations: Record<string, Loc & { name: string }>;
  getPose(): { x: number; z: number };
  currentZone: string;
  getClock(): { day: number; minutes: number };
  setClock(day: number, minutes: number): void;
  advanceClock(minutes: number): void;
  setBikeKind?: (k: string) => void;
  rentVehicle?: (k: RentKind) => boolean;
  boardPlane?: () => boolean;
  endRental?: () => void;
  setClassRoom?: (room: string | null) => void;
}
export interface SchoolDeps {
  game: unknown;
  world: WorldState;
  getWorld: () => WorldState;
  uiKind: string;
  lang: Lang;
  playerName: string;
  /** The story's own objective: a beat always wins over school. */
  storyKind: 'beat' | 'side' | null;
  patchWorld: (fn: (w: WorldState) => WorldState, persist?: boolean) => void;
  bump: (d: Partial<Meters>) => void;
  meters: () => Meters;
  say: (text: string) => void;
  nudge: (npc: string, text: string) => void;
  /** Switch GamePage to the 'school' UI (input off, HUD away) or back to play. */
  show: (on: boolean) => void;
  walkTo: (loc: string) => void;
  placeName: (id: string) => string;
  sfx?: { good?: () => void; bad?: () => void; open?: () => void };
}

type Screen =
  | { k: 'tt' }
  | { k: 'class'; subject: Subject; seed: number; slot?: Slot; note?: string }
  | { k: 'bag'; day: number }
  | { k: 'exam'; exam: ExamInfo; minutes: number; hints: number; notes: string[] }
  | { k: 'lic'; cls: LicClass | 'pilot' }
  | { k: 'rent' }
  | { k: 'stand' }
  | { k: 'det' };

export interface SchoolObjective { text: string; location: string; kind: 'beat' }

const SCHOOL_ROOMS = new Set(['class_7b', 'class_7b_front', 'maths_room', 'science_lab', 'computer_lab', 'playground', 'library', 'art_room', 'auditorium', 'exam_hall']);
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function useSchoolDay(d: SchoolDeps) {
  const [screen, setScreen] = useState<Screen | null>(null);
  const depsRef = useRef(d); depsRef.current = d;
  const g = d.game as GameLike | null;
  const { lang } = d;
  const obs = useRef<Record<string, { play: number; inRoom: number }>>({});
  // The game clock, polled once a second (it only moves during free play).
  const [clock, setClock] = useState(() => g?.getClock() ?? { day: 1, minutes: 450 });
  const clockRef = useRef(clock); clockRef.current = clock;
  const [here, setHere] = useState<{ room: string | null; zone: string }>({ room: null, zone: '' });
  useEffect(() => {
    const t = setInterval(() => {
      const c = (depsRef.current.game as GameLike | null)?.getClock();
      if (c && (c.day !== clockRef.current.day || c.minutes !== clockRef.current.minutes)) { clockRef.current = c; setClock(c); }
      const w = where();
      setHere((h) => (h.room === w.room && h.zone === w.zone ? h : w));
    }, 500);
    return () => clearInterval(t);
  }, []);
  const lastMin = useRef(-1);
  // Tell the crowd which room 7 B is in this period, so that room fills with the class and its teacher.
  const classRoom = (() => {
    if (!isSchoolDay(clock.day)) return null;
    const sl = slotAt(clock.day, clock.minutes);
    if (!sl) return null;
    if (sl.kind === 'exam') return g ? examRoom(g.locations) : 'exam_hall';
    return sl.kind === 'period' && sl.room && sl.room !== 'playground' && sl.room !== 'library' ? sl.room : null;
  })();
  useEffect(() => { (depsRef.current.game as GameLike | null)?.setClassRoom?.(classRoom); }, [classRoom, d.game]);

  const open = (s: Screen) => { setScreen(s); depsRef.current.show(true); };
  const close = () => { setScreen(null); depsRef.current.show(false); };
  // GamePage closed the school UI by itself (e.g. Escape went through): drop the screen.
  useEffect(() => { if (d.uiKind !== 'school' && screen) setScreen(null); }, [d.uiKind]); // eslint-disable-line react-hooks/exhaustive-deps

  const where = () => {
    const gg = depsRef.current.game as GameLike | null;
    if (!gg) return { room: null as string | null, zone: '' };
    const p = gg.getPose();
    const room = roomAt(gg.locations, p.x, p.z);
    return { room: room === 'class_7b_front' ? 'class_7b' : room, zone: gg.currentZone };
  };
  const exRoom = () => (g ? examRoom(g.locations) : 'auditorium');
  const roomOk = (slot: Slot, room: string | null) => !!room && (slot.kind === 'exam' ? room === exRoom() || room === 'exam_hall' || room === 'auditorium' : room === slot.room);
  const patch = (fn: (w: WorldState) => WorldState, persist = true) => depsRef.current.patchWorld(fn, persist);
  const flagsNow = () => depsRef.current.getWorld().flags;
  const now = () => { const c = clockRef.current; return c.day * 1440 + c.minutes; };

  // ---------- consequences ----------
  function noteHome(day: number, abs: number, absent = false) {
    const D = depsRef.current;
    const text = trS(absent ? 'maaAbsent' : 'maaNote', D.lang);
    patch((w) => familyMessage(fine(w, 20, 'fine'), 'sc_note_' + day, 'maa', text, abs));
    D.nudge('maa', text);
  }
  function markAbsent(day: number) {
    const nd = nextSchoolDay(day);
    patch((w) => addRemark(withFlags(w, { ['sc:att:' + day]: 'absent', 'sc:streak': 0, ['sc:det:' + nd]: 'owed' }), { d: day, k: 'absent' }));
    noteHome(day, Math.max(now(), day * 1440 + dayEnd(day)), true);
    depsRef.current.say(trS('absentNote', depsRef.current.lang));
  }
  function arrive(day: number, m: number) {
    const D = depsRef.current;
    const f = flagsNow();
    const excused = !!f['sc:exc:' + day];
    const kind = m < BELL ? 'on' : excused ? 'exc' : m - BELL <= 20 ? 'late' : 'vlate';
    let streak = num(f['sc:streak']);
    streak = kind === 'on' ? streak + 1 : kind === 'exc' ? streak : 0;
    patch((w) => {
      let x = withFlags(w, { ['sc:att:' + day]: kind, ['sc:arr:' + day]: m, 'sc:streak': streak });
      if (kind === 'late') x = addRemark(x, { d: day, k: 'late' });
      if (kind === 'vlate') x = addRemark(withFlags(x, { ['sc:det:' + day]: 'owed' }), { d: day, k: 'vlate' });
      if (kind === 'on' && streak % 3 === 0) x = addRemark({ ...x, xp: x.xp + 25 }, { d: day, k: 'streak' });
      return x;
    });
    if (kind === 'on') {
      if (streak % 3 === 0) { D.say(trS('streakReward', D.lang)); D.bump({ mo: 5 }); D.sfx?.good?.(); }
      else D.say(`${trS('onTime', D.lang)} ${streak > 1 ? fmt(trS('streak', D.lang), { n: streak }) : ''}`.trim());
    } else if (kind === 'exc') D.say(trS('excused', D.lang));
    else if (kind === 'late') { D.say(fmt(trS('lateMinor', D.lang), { n: m - BELL })); D.sfx?.bad?.(); if (m < 520) setTimeout(() => open({ k: 'stand' }), 900); }
    else { D.say(trS('lateMajor', D.lang)); D.sfx?.bad?.(); noteHome(day, day * 1440 + m); }
    // What did the bag forget? Breakfast?
    setTimeout(() => {
      const ff = flagsNow();
      const miss = missingItems(ff, day);
      const packed = bagFor(ff, day) ?? [];
      if (bagKg(packed) > BAG_LIMIT_KG) { patch((w) => addRemark(w, { d: day, k: 'heavyBag' })); depsRef.current.bump({ en: -6 }); }
      if (miss.length) depsRef.current.say(fmt(trS('bagForgot', depsRef.current.lang), { list: miss.map((i) => itemName(i, depsRef.current.lang)).join(', ') }));
      if (!ff['sc:brk:' + day]) { depsRef.current.bump({ en: -10 }); setTimeout(() => depsRef.current.say(trS('noBreakfast', depsRef.current.lang)), 4200); }
    }, kind === 'late' ? 400 : 4300);
  }

  // ---------- the clock watcher (only during free play) ----------
  useEffect(() => {
    if (!g || d.uiKind !== 'play') return;
    const { day, minutes: m } = clock;
    const stamp = day * 1440 + m;
    if (stamp === lastMin.current) return;
    const step = lastMin.current < 0 ? 0 : Math.max(0, Math.min(5, stamp - lastMin.current));
    lastMin.current = stamp;
    const f = flagsNow();
    const D = depsRef.current;

    // Close days that passed without the player at school (sleeping through, wandering off).
    const last = num(f['sc:last'], Math.max(FIRST_MARKED_DAY - 1, day - 1));
    if (last < day - 1) {
      for (let dd = Math.max(last + 1, day - 6); dd < day; dd++) if (marked(dd) && !attendance(flagsNow(), dd)) { markAbsent(dd); break; }
      patch((w) => withFlags(w, { 'sc:last': day - 1 }), false);
    } else if (f['sc:last'] === undefined) patch((w) => withFlags(w, { 'sc:last': day - 1 }), false);

    const { room, zone } = where();
    const att = attendance(f, day);
    const end = dayEnd(day);

    // Morning: leave by 7:30.
    if (marked(day) && zone === 'home' && m >= 420 && m < 450 && !f['sc:mhint:' + day]) {
      patch((w) => withFlags(w, { ['sc:mhint:' + day]: true }), false);
      D.say(trS('leaveBy', D.lang));
    }
    // Arrival.
    if (marked(day) && !att && m >= 360 && m < end && zone === 'school') arrive(day, m);
    if (marked(day) && !att && m >= end && f['sc:last'] !== day) { markAbsent(day); patch((w) => withFlags(w, { 'sc:last': day }), false); }

    // Periods: watch where the player spends each one; a period missed while free to attend is bunking.
    const slot = slotAt(day, m);
    if (slot && (slot.kind === 'period' || slot.kind === 'exam') && step > 0) {
      const key = `${day}:${slot.i}`;
      const o = obs.current[key] ?? (obs.current[key] = { play: 0, inRoom: 0 });
      o.play += step; if (roomOk(slot, room)) o.inRoom += step;
    }
    for (const s of daySlots(day)) {
      if (s.kind !== 'period' || m < s.end || s.i === undefined) continue;
      const key = `${day}:${s.i}`;
      const o = obs.current[key];
      if (!o || o.play < 15 || o.inRoom > 0 || classResult(f, day, s.i) !== null) continue;
      delete obs.current[key];
      const a = attendance(f, day);
      if (!marked(day) || !a || a === 'absent' || a === 'exc' || f['sc:exc:' + day]) continue;
      if (s.i === 0 && a === 'late') continue; // stood outside
      patch((w) => addRemark(withFlags(w, { [`sc:cls:${day}:${s.i}`]: 'bunk' }), { d: day, k: 'bunk', s: s.subject }));
      D.say(fmt(trS('bunked', D.lang), { subject: subjName(s.subject!, D.lang) }));
    }
    // Exams not taken by the end of the day.
    if (m >= end) for (const e of EXAMS) if (e.day === day && examMarks(f, e.id) === null && att && att !== 'absent') patch((w) => withFlags(w, { ['sc:exam:' + e.id]: -1 }));
    if (day > 12) for (const e of EXAMS) if (e.day < day && examMarks(f, e.id) === null) patch((w) => withFlags(w, { ['sc:exam:' + e.id]: -1 }), false);

    // Lunch.
    if (isSchoolDay(day) && att && att !== 'absent' && m >= LUNCH[0] && m < LUNCH[1] && zone === 'school' && !f['sc:lunch:' + day]) {
      const packed = bagFor(f, day) ?? [];
      patch((w) => withFlags(w, { ['sc:lunch:' + day]: true }), false);
      if (packed.includes('lunch')) { D.bump({ en: 20, mo: 2 }); D.say(trS('lunchEat', D.lang)); }
      else { D.bump({ en: 6, mo: 3 }); D.say(trS('noLunch', D.lang)); }
      if (!packed.includes('bottle')) D.bump({ en: -5 });
    }
    // Detention after school.
    const det = f['sc:det:' + day];
    if (det === 'owed' && m >= end) {
      if (room === 'library') open({ k: 'det' });
      else if (m >= end + 120) { patch((w) => addRemark(withFlags(w, { ['sc:det:' + day]: 'skipped' }), { d: day, k: 'detSkip' })); D.say(trS('rem_detSkip', D.lang)); }
    }
    // 9 PM: is tomorrow's bag packed?
    const tmr = day + 1;
    if (m >= 21 * 60 && isSchoolDay(tmr) && !bagFor(f, tmr) && !f['sc:bagrem:' + day]) {
      patch((w) => withFlags(w, { ['sc:bagrem:' + day]: true }), false);
      D.nudge('maa', trS('bagRemind', D.lang));
    }
    // Rentals: a warning 5 minutes before, then the vehicle goes back to the stand.
    const rent = currentRental(f);
    if (rent && stamp >= rent.until) {
      patch((w) => withFlags(w, { 'sc:rent': null, 'sc:ecyc': null, 'sc:rentWarn': null }));
      if (g.endRental) g.endRental(); else g.setBikeKind?.('bicycle');
      D.say(trS('rentOver', D.lang));
    } else if (rent && stamp >= rent.until - 5 && f['sc:rentWarn'] !== rent.until) {
      patch((w) => withFlags(w, { 'sc:rentWarn': rent.until }), false);
      D.say(trS('rentEnding', D.lang));
    }
  }, [clock.day, clock.minutes, d.uiKind, g]); // eslint-disable-line react-hooks/exhaustive-deps

  // A story beat during school hours excuses the day (the story needed the player elsewhere).
  useEffect(() => {
    if (d.uiKind !== 'activity') return;
    const { day, minutes: m } = clock;
    if (marked(day) && m >= 420 && m < dayEnd(day) && !flagsNow()['sc:exc:' + day]) patch((w) => withFlags(w, { ['sc:exc:' + day]: true }), false);
  }, [d.uiKind]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- actions ----------
  function startClass(slot: Slot) {
    const D = depsRef.current;
    if (!slot.subject || slot.i === undefined) return;
    const { day } = clockRef.current;
    const f = flagsNow();
    const packed = bagFor(f, day);
    const has = (i: ItemId) => !packed || packed.includes(i) || !marked(day);
    if (slot.subject === 'computer' && packed && !packed.includes('id_card') && marked(day)) {
      patch((w) => addRemark(withFlags(w, { [`sc:cls:${day}:${slot.i}`]: 'noid' }), { d: day, k: 'noid' }));
      D.say(trS('noIdLab', D.lang)); D.sfx?.bad?.();
      return;
    }
    let note: string | undefined;
    const book = SUBJECTS[slot.subject].items.find((i) => i.startsWith('book_'));
    if (book && !has(book)) { note = trS('noBookRemark', D.lang); patch((w) => addRemark(w, { d: day, k: 'nobook', s: slot.subject })); }
    if (slot.subject === 'maths' && !has('geometry')) patch((w) => addRemark(w, { d: day, k: 'nogeo' }));
    open({ k: 'class', subject: slot.subject, seed: day * 7 + slot.i, slot, note });
  }
  function finishClass(sc: Extract<Screen, { k: 'class' }>, score: number) {
    const D = depsRef.current;
    const stars = Math.round(score * 3);
    const { day, minutes } = clockRef.current;
    patch((w) => {
      let x: WorldState = { ...w, xp: w.xp + 10 + stars * 5 };
      if (sc.slot?.i !== undefined) x = withFlags(x, { [`sc:cls:${day}:${sc.slot.i}`]: stars });
      if (stars === 3) x = addRemark(x, { d: day, k: 'goodClass', s: sc.subject });
      return x;
    });
    D.bump({ fo: sc.subject === 'library' ? 10 : 4, mo: stars * 2 - 1, en: sc.subject === 'pe' ? -6 : -2 });
    if (sc.slot && minutes < sc.slot.end) (D.game as GameLike).advanceClock(sc.slot.end - minutes);
    if (stars >= 2) D.sfx?.good?.();
    close();
  }
  function startExam(exam: ExamInfo) {
    const D = depsRef.current;
    const f = flagsNow();
    const lv = studyLevel(f, exam.subject);
    const tired = D.meters().en < 40;
    const minutes = 6 + lv - (tired ? 2 : 0);
    const notes: string[] = [];
    if (lv) notes.push(fmt(trS('studyBonus', D.lang), { n: lv, h: lv }));
    if (tired) notes.push(fmt(trS('tiredShort', D.lang), { n: 2 }));
    open({ k: 'exam', exam, minutes, hints: lv, notes });
  }
  function saveExam(exam: ExamInfo, marks: number) {
    if (examMarks(flagsNow(), exam.id) !== null) return;
    patch((w) => {
      let x: WorldState = withFlags({ ...w, xp: w.xp + marks * 2 }, { ['sc:exam:' + exam.id]: marks });
      if (marks === 20) x = addRemark(x, { d: exam.day, k: 'examTop', s: exam.subject });
      return x;
    });
  }
  function finishExam(exam: ExamInfo, marks: number) {
    const D = depsRef.current;
    saveExam(exam, marks);
    D.bump({ mo: marks >= 14 ? 8 : marks >= 8 ? 2 : -6, en: -5 });
    const { minutes } = clockRef.current;
    if (clockRef.current.day === exam.day && minutes < exam.end) (D.game as GameLike).advanceClock(exam.end - minutes);
    D.say(`${subjName(exam.subject, D.lang)}: ${fmt(trS('marksOut', D.lang), { n: marks })}`);
    close();
  }
  function revise() {
    const D = depsRef.current;
    const f = flagsNow();
    const up = EXAMS.filter((e) => e.day >= clockRef.current.day && examMarks(f, e.id) === null);
    if (!up.length) return;
    const subj = [...up.slice(0, 2)].sort((a, b) => studyLevel(f, a.subject) - studyLevel(f, b.subject))[0].subject;
    patch((w) => withFlags(w, { ['sc:study:' + subj]: Math.min(3, studyLevel(w.flags, subj) + 1) }));
    (D.game as GameLike).advanceClock(30);
    D.bump({ fo: -3, en: -3, mo: 1 });
    D.say(fmt(trS('revised', D.lang), { subject: subjName(subj, D.lang) }));
    D.sfx?.good?.();
  }
  function packDone(day: number, items: ItemId[]) {
    const D = depsRef.current;
    patch((w) => withFlags(w, { ['sc:bag:' + day]: JSON.stringify(items) }));
    if (clockRef.current.minutes < BELL && clockRef.current.day === day) (D.game as GameLike).advanceClock(10);
    D.say(fmt(trS('bagPacked', D.lang), { date: dateLabel(day, D.lang) }));
    D.sfx?.good?.();
    close();
  }
  /** The RTO tests licences in order: cycle, then scooter, then car. No age limit in Sajag city. */
  function openLicence() {
    const D = depsRef.current;
    const f = flagsNow();
    const cls = nextLicence(f);
    if (!cls) { D.say(trS('licAll', D.lang)); return; }
    if (licenceBlockedToday(f, clockRef.current.day)) { D.say(trS('rtoComeTomorrow', D.lang)); return; }
    open({ k: 'lic', cls });
  }
  /** At a vehicle stand: the first time without a licence, say where to get one; otherwise show what can be rented. */
  function openRent() {
    const D = depsRef.current;
    if (!hasLicence(flagsNow())) { D.say(trS('ecycleNeedLic', D.lang)); return; }
    open({ k: 'rent' });
  }
  /** Pay, and the vehicle appears next to the player, who gets straight on. */
  function rent(k: RentKind) {
    const D = depsRef.current;
    const w = D.getWorld();
    const opt = RENTALS.find((r) => r.k === k)!;
    if (!hasLic(w.flags, opt.lic)) return;
    if (!canAfford(w, opt.price)) { D.say(trS('notEnoughMoney', D.lang)); return; }
    const gg = D.game as GameLike;
    const until = now() + opt.minutes;
    close();
    if (gg.rentVehicle ? !gg.rentVehicle(k) : (gg.setBikeKind?.(k), false)) return;
    patch((x) => withFlags(pay(x, opt.price, 'rental'), { 'sc:rent': JSON.stringify({ k, u: until }), 'sc:ecyc': null, 'sc:rentWarn': null }));
    D.say(fmt(trS('rentOn', D.lang), { v: trS(`rent_${k}`, D.lang), time: hhmm(until % 1440), tip: trS(`tip_${k}`, D.lang) }));
  }
  function returnRental() {
    const D = depsRef.current;
    patch((w) => withFlags(w, { 'sc:rent': null, 'sc:ecyc': null, 'sc:rentWarn': null }));
    (D.game as GameLike).endRental?.();
    close();
  }
  function eatBreakfast() {
    const D = depsRef.current;
    patch((w) => withFlags(w, { ['sc:brk:' + clockRef.current.day]: true }));
    (D.game as GameLike).advanceClock(10);
    D.bump({ en: 15, mo: 3 });
    D.say(trS('breakfastDone', D.lang));
  }

  /** Object and NPC interactions the school handles. Returns true when handled. */
  function interact(t: { id: string; kind: 'npc' | 'object' }): boolean {
    const D = depsRef.current;
    const { day, minutes: m } = clockRef.current;
    const f = flagsNow();
    if (t.kind === 'npc') {
      const slot = slotAt(day, m);
      if (slot?.kind === 'period' && slot.subject && SUBJECTS[slot.subject].npc === t.id && slot.i !== undefined && classResult(f, day, slot.i) === null) { startClass(slot); return true; }
      return false;
    }
    switch (t.id) {
      case 'timetable': open({ k: 'tt' }); return true;
      case 'school_bag': case 'study_table': open({ k: 'bag', day: packingDay(day, m) }); return true;
      case 'rto_counter': case 'rto_course': case 'rto_desk': openLicence(); return true;
      case 'flight_school':
        if (f.lic_pilot) D.say(trS('pilotHave', D.lang));
        else if (licenceBlockedToday({ ...f, lic_cycle: true }, day)) D.say(trS('rtoComeTomorrow', D.lang));
        else open({ k: 'lic', cls: 'pilot' });
        return true;
      case 'plane':
        if (!f.lic_pilot) { D.say(trS('pilotNeed', D.lang)); return true; }
        if ((D.game as GameLike).boardPlane?.()) D.say(trS(deviceKind() === 'desktop' ? 'flyHow' : 'flyHowTouch', D.lang));
        return true;
      case 'fridge': if (isSchoolDay(day) && m >= 360 && m < 9 * 60 && !f['sc:brk:' + day]) { eatBreakfast(); return true; } return false;
      case 'bed':
        if ((m >= 19 * 60 || m < 3 * 60) && isSchoolDay(nextSchoolDay(day)) && !bagFor(f, packingDay(day, m)) && !f['sc:bedask:' + day]) {
          patch((w) => withFlags(w, { ['sc:bedask:' + day]: true }), false);
          D.say(trS('bagRemind', D.lang));
          open({ k: 'bag', day: packingDay(day, m) });
          return true;
        }
        return false;
    }
    if (/^(ecycle|rent_|stand_ecycle)/.test(t.id)) { openRent(); return true; }
    return false;
  }

  // ---------- what the chip shows, and the school objective ----------
  const { day, minutes: m } = clock;
  const flags = d.world.flags;
  const slot = slotAt(day, m);
  const att = attendance(flags, day);
  const upExam = EXAMS.find((e) => e.day >= day && examMarks(flags, e.id) === null && (e.day > day || m < dayEnd(day)));

  const chip: ChipView = (() => {
    const color = slot?.subject ? SUBJECTS[slot.subject].color : '#b99b6e';
    const base = (kicker: string, title: string, time: string, progress: number | null, c = color): ChipView => ({ kicker, title, time, progress, color: c });
    let v: ChipView;
    if (!isSchoolDay(day)) {
      const nd = nextSchoolDay(day);
      v = base(day === 14 ? `🪁 ${trS('uttarayan', lang)}` : trS('holiday', lang), `${trS('nextAt', lang).split(':')[0]}: ${dateLabel(nd, lang)}`, '', null);
    } else if (slot && (slot.kind === 'period' || slot.kind === 'exam')) {
      const label = slot.kind === 'exam' ? slotName(slot, lang) : subjName(slot.subject!, lang);
      v = base(slot.kind === 'exam' ? `✎ ${fmt(trS('unitTest', lang), { n: slot.exam!.test })}` : fmt(trS('period', lang), { n: slot.n ?? 0 }), `${label} · ${d.placeName(slot.kind === 'exam' ? exRoom() : slot.room)}`, hhmm(slot.start), (m - slot.start) / (slot.end - slot.start));
    } else if (slot) {
      const nx = nextSlot(day, m);
      v = base(slotName(slot, lang), nx ? fmt(trS('nextAt', lang), { what: slotName(nx, lang), time: hhmm(nx.start) }) : trS('schoolOver', lang), hhmm(slot.start), (m - slot.start) / (slot.end - slot.start), '#b99b6e');
    } else if (m < BELL - 10) {
      const first = daySlots(day).find((s) => s.kind === 'period' || s.kind === 'exam');
      v = base(trS('beforeSchool', lang), first ? fmt(trS('nextAt', lang), { what: slotName(first, lang), time: hhmm(first.start) }) : '', hhmm(m), marked(day) ? Math.max(0, Math.min(1, (m - 420) / 50)) : null, '#b99b6e');
    } else {
      const nd = nextSchoolDay(day);
      const first = daySlots(nd).find((s) => s.kind === 'period' || s.kind === 'exam');
      v = base(trS('schoolOver', lang), first ? `${nd === day + 1 ? trS('tomorrow', lang) : dateLabel(nd, lang)}: ${slotName(first, lang)}` : '', '', null, '#b99b6e');
    }
    // Status.
    if (marked(day) && att && m < dayEnd(day) + 60) v.status = att === 'on' ? { text: '✓', tone: 'ok' } : att === 'exc' ? { text: '✓', tone: 'info' } : att === 'absent' ? { text: trS('absentCount', lang), tone: 'bad' } : { text: trS('lateCount', lang), tone: 'warn' };
    else if (marked(day) && !att && m >= 400 && m < BELL) v.status = { text: `⏰ ${BELL - m}′`, tone: m > BELL - 15 ? 'bad' : 'warn' };
    // Action.
    const inSlotRoom = slot && roomOk(slot, here.room);
    if (slot?.kind === 'period' && slot.i !== undefined && classResult(flags, day, slot.i) === null && inSlotRoom) v.action = { id: 'join', label: trS('joinClass', lang) };
    else if (slot?.kind === 'exam' && slot.exam && examMarks(flags, slot.exam.id) === null && inSlotRoom) v.action = { id: 'exam:' + slot.exam.id, label: trS('startPaper', lang) };
    else if (!slot && upExam && upExam.day === day && m < dayEnd(day) && m >= upExam.start && here.room && (here.room === exRoom() || here.room === 'auditorium')) v.action = { id: 'exam:' + upExam.id, label: trS('startPaper', lang) };
    else if (flags['sc:det:' + day] === 'owed' && m >= dayEnd(day)) v.action = { id: 'way:library', label: trS('detOwed', lang) };
    else if ((here.room === 'study' || here.room === 'library') && upExam && upExam.day - day <= 3 && !(slot && slot.kind === 'period')) v.action = { id: 'revise', label: trS('revise', lang) };
    else if (here.zone === 'home' && (m >= 17 * 60 || m < BELL) && isSchoolDay(packingDay(day, m)) && !bagFor(flags, packingDay(day, m))) v.action = { id: 'bag', label: trS('packBag', lang) };
    else if (slot && (slot.kind === 'period' || slot.kind === 'exam') && !inSlotRoom && slot.i !== undefined && classResult(flags, day, slot.i) === null && (slot.kind !== 'exam' || examMarks(flags, slot.exam!.id) === null)) v.action = { id: 'way:' + (slot.kind === 'exam' ? exRoom() : slot.room), label: trS('showWay', lang) };
    return v;
  })();

  const objective: SchoolObjective | null = (() => {
    if (!marked(day)) return null;
    if (!att && m >= 390 && m < BELL + 20) return { text: trS(m >= BELL ? 'checkInLate' : 'checkIn', lang), location: 'class_7b', kind: 'beat' };
    if (!att || att === 'absent') return null;
    if (flags['sc:det:' + day] === 'owed' && m >= dayEnd(day)) return { text: trS('detOwed', lang), location: 'library', kind: 'beat' };
    if (slot?.kind === 'exam' && slot.exam && examMarks(flags, slot.exam.id) === null) return { text: `${slotName(slot, lang)}: ${fmt(trS('goTo', lang), { place: d.placeName(exRoom()) })}`, location: exRoom(), kind: 'beat' };
    if (slot?.kind === 'period' && slot.i !== undefined && classResult(flags, day, slot.i) === null && !(slot.i === 0 && att === 'late'))
      return { text: `${fmt(trS('period', lang), { n: slot.n ?? 0 })} · ${subjName(slot.subject!, lang)}: ${fmt(trS('goTo', lang), { place: d.placeName(slot.room) })}`, location: slot.room, kind: 'beat' };
    return null;
  })();

  function chipAction(id: string) {
    const D = depsRef.current;
    if (id === 'join' && slot) { startClass(slot); return; }
    if (id.startsWith('exam:')) { const e = examById(id.slice(5)); if (e) startExam(e); return; }
    if (id === 'revise') { revise(); return; }
    if (id === 'bag') { open({ k: 'bag', day: packingDay(day, m) }); return; }
    if (id.startsWith('way:')) { D.walkTo(id.slice(4)); return; }
  }

  // ---------- screens ----------
  const escRef = useRef<() => void>(() => {});
  escRef.current = screen && (screen.k === 'tt' || screen.k === 'bag' || screen.k === 'lic' || screen.k === 'rent') ? close : () => {};
  const escape = useMemo(() => () => escRef.current(), []);
  useEscape(screen ? escape : null);
  let overlay: ReactNode = null;
  if (screen && d.uiKind === 'school') {
    switch (screen.k) {
      case 'tt': {
        const actions: { id: string; label: string; run: () => void }[] = [];
        if (here.zone === 'home' && isSchoolDay(packingDay(day, m))) actions.push({ id: 'bag', label: `🎒 ${trS('packBag', lang)}`, run: () => setScreen({ k: 'bag', day: packingDay(day, m) }) });
        if ((here.room === 'study' || here.room === 'library') && upExam) actions.push({ id: 'rev', label: `✎ ${trS('revise', lang)}`, run: () => { close(); revise(); } });
        overlay = <TimetableSheet day={day} minute={m} lang={lang} world={d.world} placeName={d.placeName} onClose={close} onWay={(r) => { close(); d.walkTo(r); }} actions={actions} />;
        break;
      }
      case 'class': overlay = <ClassRun subject={screen.subject} seed={screen.seed} lang={lang} period={screen.slot?.n} room={d.placeName(screen.slot?.room ?? SUBJECTS[screen.subject].room)} playerName={d.playerName} note={screen.note} onFinish={(s) => finishClass(screen, s)} onQuit={screen.slot ? undefined : close} />; break;
      case 'bag': overlay = <BagPack day={screen.day} lang={lang} initial={bagFor(flags, screen.day) ?? ['id_card', 'diary']} onDone={(items) => packDone(screen.day, items)} onClose={close} />; break;
      case 'exam': overlay = <ExamPaper exam={screen.exam} lang={lang} playerName={d.playerName} minutes={screen.minutes} hints={screen.hints} notes={screen.notes} onMarked={(mk) => saveExam(screen.exam, mk)} onFinish={(mk) => finishExam(screen.exam, mk)} />; break;
      case 'lic': overlay = (
        <Licence lang={lang} playerName={d.playerName} day={day}
          cls={screen.cls}
          onPass={(no) => { const c = screen.cls; patch((w) => withFlags({ ...w, xp: w.xp + 40 }, c === 'pilot' ? { lic_pilot: true, 'sc:licNo:pilot': no, 'sc:licDay:pilot': day } : licFlags(c, no, day))); d.say(trS(c === 'cycle' ? 'licUnlock' : c === 'scooter' ? 'licUnlock_scooter' : c === 'car' ? 'licUnlock_car' : 'licUnlock_pilot', lang)); d.sfx?.good?.(); close(); }}
          onFail={() => { patch((w) => withFlags(w, { 'sc:licFail': day })); d.say(trS('rtoComeTomorrow', lang)); close(); }}
          onClose={close} />
      ); break;
      case 'rent': overlay = <RentSheet lang={lang} flags={flags} active={currentRental(flags)} onRent={rent} onReturn={returnRental} onClose={close} />; break;
      case 'stand': overlay = <StandOutside lang={lang} onDone={() => { patch((w) => withFlags(w, { ['sc:out:' + day]: true })); if (m < 520) (g as GameLike).advanceClock(520 - m); close(); }} />; break;
      case 'det': overlay = <Detention lang={lang} onDone={() => { patch((w) => withFlags(w, { ['sc:det:' + day]: 'done' })); (g as GameLike).advanceClock(30); d.bump({ en: -4 }); d.say(trS('detDone', lang)); close(); }} />; break;
    }
  }

  const chipNode = g ? <SchoolChip v={chip} onOpen={() => open({ k: 'tt' })} onAction={chipAction} /> : null;

  // ---------- dev hooks ----------
  const dev = {
    school: () => {
      const D = depsRef.current; const f = flagsNow();
      return { clock: clockRef.current, slot: slotAt(clockRef.current.day, clockRef.current.minutes), where: where(), att: attendance(f, clockRef.current.day), bag: bagFor(f, clockRef.current.day), screen, chip, objective, report: reportCard(f, clockRef.current.day, clockRef.current.minutes), lic: hasLicence(f) };
    },
    setPeriod: (n: number, day?: number) => {
      const gg = depsRef.current.game as GameLike; const dd = day ?? gg.getClock().day;
      const s = daySlots(dd).find((x) => x.n === n || (n === 0 && x.kind === 'assembly'));
      if (s) gg.setClock(dd, s.start + 1);
      return s ?? null;
    },
    cls: (subject: Subject) => open({ k: 'class', subject, seed: clockRef.current.day * 7 + 1 }),
    exam: (id: string) => { const e = examById(id); if (e) startExam(e); },
    licence: (cls?: LicClass) => open({ k: 'lic', cls: cls ?? nextLicence(flagsNow()) ?? 'cycle' }),
    bag: (day?: number) => open({ k: 'bag', day: day ?? packingDay(clockRef.current.day, clockRef.current.minutes) }),
    timetable: () => open({ k: 'tt' }),
    stand: () => open({ k: 'stand' }),
    detention: () => open({ k: 'det' }),
    revise: () => revise(),
    rent: (k?: RentKind) => (k ? rent(k) : openRent()),
    schoolInteract: (id: string, kind: 'npc' | 'object' = 'object') => interact({ id, kind }),
  };

  return { chip: chipNode, overlay, interact, objective, dev, openTimetable: () => open({ k: 'tt' }), busy: !!screen };
}

export { SCHOOL_ROOMS };
