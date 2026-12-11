// Content validation for the SAJAG story. Run: npx tsx packages/shared/test/content.check.ts
// Exits non-zero on any error. Warnings are printed but do not fail the run.
import * as All from '../src/index';
import * as Saga from '../src/content/saga';
import type { Chapter, Challenge, DialogueLine, HomeMission } from '../src/index';

const { CHAPTERS, SIDE_MISSIONS, NPCS, SKILLS } = All;
const PHONE_THREADS = (All as Record<string, unknown>).PHONE_THREADS as Record<string, unknown> | undefined;

const errors: string[] = [];
const warnings: string[] = [];
const err = (where: string, msg: string) => errors.push(`${where}: ${msg}`);
const warn = (where: string, msg: string) => warnings.push(`${where}: ${msg}`);

const LANGS = ['en', 'hi', 'bn', 'mr', 'te', 'ta'] as const;

const LOCATIONS = new Set([
  // Home
  'living', 'kitchen', 'study', 'bedroom', 'didi_room', 'dadaji_room', 'courtyard',
  // School
  'reception', 'computer_lab', 'library', 'teachers_room', 'science_lab', 'classroom_a', 'classroom_b', 'corridor',
  'cafeteria', 'auditorium', 'garden', 'playground', 'principal_office', 'class_7b', 'maths_room', 'art_room',
  // City
  'police', 'post_office', 'market', 'bank', 'mobile_shop', 'bus_stand', 'kirti_stambh', 'mithi_vav', 'old_city_gate',
  'old_bazaar', 'heera_bazaar', 'papa_workshop', 'chaman_bagh', 'palace', 'mall', 'game_zone', 'hospital', 'temple',
  'newspaper', 'food_street', 'auto_stand', 'zoya_home', 'kabir_home', 'ground', 'rto', 'exam_hall',
  'airstrip', 'flight_school', 'hangar',
]);

const NPC_IDS = new Set(NPCS.map((n) => n.id));
const SKILL_SET = new Set<string>(SKILLS);

// ---- Allowed online speakers, built from saga.ts exports where they exist ----
const ONLINE = new Set<string>();
for (const [k, v] of Object.entries(Saga)) {
  if (typeof v === 'string' && /^[A-Z_]+$/.test(k)) ONLINE.add(v);
}
const sagaSpeakers = (Saga as Record<string, unknown>).SAGA_SPEAKERS;
if (sagaSpeakers && typeof sagaSpeakers === 'object') for (const k of Object.keys(sagaSpeakers)) ONLINE.add(k);
if (!('SAMEER' in Saga)) warn('saga.ts', 'SAMEER is not exported yet');
if (!('SACH_BOLO' in Saga)) warn('saga.ts', 'SACH_BOLO is not exported yet');

const speakerOk = (s: string) =>
  s === 'player' || NPC_IDS.has(s) || ONLINE.has(s) || s.includes('(phone)') || /caller/i.test(s) || s.includes('@');

// ---- NPCs ----
const seenNpc = new Set<string>();
for (const n of NPCS) {
  const w = `npc ${n.id}`;
  if (seenNpc.has(n.id)) err(w, 'duplicate id');
  seenNpc.add(n.id);
  if (!LOCATIONS.has(n.location) && n.zone !== 'datacenter') err(w, `unknown location "${n.location}"`);
  if (!n.personality?.trim()) err(w, 'empty personality');
  if (!n.idle?.length) err(w, 'no idle lines');
  if (!n.look?.skin || !n.look?.top || !n.look?.bottom || !n.look?.hair) err(w, 'incomplete look');
}

// ---- Shared checks ----
const counts: Record<string, number> = { classify: 0, toggles: 0, chat: 0, password: 0, dilemma: 0, planner: 0 };
const skillsCovered = new Map<string, number>();
const addSkill = (s: string, where: string) => {
  if (!SKILL_SET.has(s)) err(where, `unknown skill "${s}"`);
  skillsCovered.set(s, (skillsCovered.get(s) ?? 0) + 1);
};
let classifyItems = 0;
let dilemmaSteps = 0;
let chatNodes = 0;

const FLAG_RE = /\[\[([^|\]]+)\|[^\]]*\]\]/g;
const flagIdsIn = (s: string | undefined) => [...(s ?? '').matchAll(FLAG_RE)].map((m) => m[1]);

function checkLines(where: string, lines: DialogueLine[] | undefined, min: number, max: number) {
  if (!lines || !lines.length) { err(where, 'no lines'); return; }
  if (lines.length < min || lines.length > max) warn(where, `${lines.length} lines (expected ${min}–${max})`);
  lines.forEach((l, i) => {
    if (!l.text?.trim()) err(`${where}[${i}]`, 'empty text');
    if (!speakerOk(l.speaker)) warn(`${where}[${i}]`, `display-only speaker "${l.speaker}"`);
  });
}

function checkChallenge(where: string, c: Challenge) {
  counts[c.engine] = (counts[c.engine] ?? 0) + 1;
  if (!c.prompt?.trim()) err(where, 'empty prompt');
  switch (c.engine) {
    case 'classify': {
      if (c.verdicts.length < 2) err(where, 'fewer than 2 verdicts');
      if (c.items.length < 5 || c.items.length > 7) warn(where, `${c.items.length} items (expected 5–7)`);
      const ids = new Set<string>();
      for (const it of c.items) {
        const w = `${where} item ${it.id}`;
        classifyItems++;
        if (ids.has(it.id)) err(w, 'duplicate item id');
        ids.add(it.id);
        if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= c.verdicts.length) err(w, `answer ${it.answer} out of range`);
        addSkill(it.skill, w);
        if (!it.explain?.trim()) err(w, 'empty explain');
        const inText = [...flagIdsIn(it.from), ...flagIdsIn(it.subject), ...flagIdsIn(it.body)];
        const textSet = new Set(inText);
        if (textSet.size !== inText.length) err(w, 'a flag id is used twice in the text');
        const declared = new Set(it.flags.map((f) => f.id));
        if (declared.size !== it.flags.length) err(w, 'duplicate flag id in flags');
        for (const f of textSet) if (!declared.has(f)) err(w, `flag "${f}" in text but not in flags`);
        for (const f of it.flags) {
          if (!textSet.has(f.id)) err(w, `flag "${f.id}" in flags but not in text`);
          if (!f.explain?.trim()) err(w, `flag "${f.id}" has no explanation`);
        }
      }
      break;
    }
    case 'toggles': {
      for (const s of c.settings) {
        const w = `${where} setting ${s.id}`;
        addSkill(s.skill, w);
        if (s.options.length < 2) err(w, 'fewer than 2 options');
        if (!Number.isInteger(s.initial) || s.initial < 0 || s.initial >= s.options.length) err(w, `initial ${s.initial} out of range`);
        if (!s.safe.length) err(w, 'no safe option');
        for (const i of s.safe) if (!Number.isInteger(i) || i < 0 || i >= s.options.length) err(w, `safe index ${i} out of range`);
      }
      break;
    }
    case 'chat': {
      addSkill(c.skill, where);
      const nodes = c.nodes;
      const ids = Object.keys(nodes);
      chatNodes += ids.length;
      if (!nodes[c.start]) err(where, `start "${c.start}" missing`);
      let decisions = 0;
      for (const [id, n] of Object.entries(nodes)) {
        const w = `${where} node ${id}`;
        if (!n.text?.trim()) err(w, 'empty text');
        const hasOpts = !!n.options?.length;
        if (!hasOpts && !n.next && !n.end) err(w, 'dead end: no options, next or end');
        if (n.next && !nodes[n.next]) err(w, `next "${n.next}" missing`);
        if (hasOpts) {
          decisions++;
          for (const o of n.options!) {
            if (!nodes[o.next]) err(w, `option next "${o.next}" missing`);
            if (o.quality < 0 || o.quality > 1) err(w, `quality ${o.quality} out of 0..1`);
          }
        }
      }
      // Reachability.
      const seen = new Set<string>();
      const stack = [c.start];
      while (stack.length) {
        const id = stack.pop()!;
        if (seen.has(id) || !nodes[id]) continue;
        seen.add(id);
        const n = nodes[id];
        if (n.next) stack.push(n.next);
        for (const o of n.options ?? []) stack.push(o.next);
      }
      for (const id of ids) if (!seen.has(id)) err(where, `node "${id}" is unreachable`);
      if (!ids.some((id) => nodes[id].end)) err(where, 'no end node');
      if (decisions < 3) warn(where, `only ${decisions} decision points (expected 3+)`);
      break;
    }
    case 'password': {
      addSkill(c.skill, where);
      if (c.minScore < 0 || c.minScore > 4) err(where, `minScore ${c.minScore} out of 0..4`);
      break;
    }
    case 'dilemma': {
      if (c.steps.length < 3 || c.steps.length > 4) warn(where, `${c.steps.length} steps (expected 3–4)`);
      for (const s of c.steps) {
        const w = `${where} step ${s.id}`;
        dilemmaSteps++;
        addSkill(s.skill, w);
        if (s.speaker && !speakerOk(s.speaker)) warn(w, `display-only speaker "${s.speaker}"`);
        if (s.options.length < 2 || s.options.length > 4) err(w, `${s.options.length} options (expected 2–4)`);
        for (const o of s.options) {
          if (o.quality < 0 || o.quality > 1) err(w, `quality ${o.quality} out of 0..1`);
          if (!o.feedback?.trim()) err(w, 'option without feedback');
        }
      }
      break;
    }
    case 'planner': {
      const acts = new Set(c.activities.map((a) => a.id));
      for (const [h, a] of Object.entries(c.fixed)) {
        const hour = Number(h);
        const off = (hour - c.startHour + 24) % 24;
        if (!Number.isInteger(hour) || hour < 0 || hour > 23 || off >= c.slots) err(where, `fixed hour ${h} outside the slots`);
        if (!acts.has(a)) err(where, `fixed activity "${a}" is not an activity`);
      }
      if (!c.activities.some((a) => a.sleep)) warn(where, 'no sleep activity');
      // The planner engine (apps/web Engines.tsx) only knows how to grade these rule ids.
      const KNOWN_RULES = new Set(['sleep9', 'screen2', 'nobedscreen', 'active1', 'homework1']);
      for (const r of c.rules) if (!KNOWN_RULES.has(r.id)) err(where, `rule "${r.id}" is not graded by the planner engine`);
      if (c.rules.some((r) => r.id === 'homework1') && !acts.has('homework')) err(where, 'rule homework1 needs an activity with id "homework"');
      break;
    }
  }
}

function checkCommon(kind: string, e: Chapter | HomeMission) {
  const w = `${kind} ${e.id}`;
  if (!e.summary?.trim()) err(w, 'empty summary');
  if (!e.objective?.trim()) err(w, 'empty objective');
  (e.takeaways ?? []).forEach((t, i) => { if (!t?.trim()) err(w, `empty takeaway ${i + 1}`); });
  for (const l of LANGS) if (!e.title?.[l]?.trim()) err(w, `title missing "${l}"`);
  addSkill(e.skill, w);
  if (!NPC_IDS.has(e.npc)) err(w, `unknown npc "${e.npc}"`);
  if (!LOCATIONS.has(e.location)) err(w, `unknown location "${e.location}"`);
  if (!e.summary?.trim()) err(w, 'empty summary');
  if (!e.objective?.trim()) err(w, 'empty objective');
  if (!e.journal?.trim()) err(w, 'empty journal');
  if (!e.takeaways?.length) err(w, 'no takeaways');
  else if (e.takeaways.length !== 3) warn(w, `${e.takeaways.length} takeaways (expected 3)`);
  checkLines(`${w} intro`, e.intro, 4, 8);
  checkLines(`${w} outro`, e.outro, 2, 5);
  if (!e.stages?.length) err(w, 'no stages');
  else if (e.stages.length > 2) warn(w, `${e.stages.length} stages (expected 1–2)`);
  e.stages?.forEach((s, i) => checkChallenge(`${w} stage ${i}`, s));
  if (e.hook) {
    if (!e.hook.text?.trim()) err(w, 'empty hook text');
    if (PHONE_THREADS) { if (!(e.hook.thread in PHONE_THREADS)) err(w, `unknown hook thread "${e.hook.thread}"`); }
    else warn(w, `PHONE_THREADS not exported; cannot check hook thread "${e.hook.thread}"`);
  }
  // Player-facing text must never say "Chapter N".
  const blob = JSON.stringify(e);
  const m = blob.match(/chapter \d/i);
  if (m) err(w, `player-facing text contains "${m[0]}"`);
}

// ---- Chapters ----
// Ids are stable for saves (s01..s34) but the array order is the story order, so ids need not be sequential.
if (CHAPTERS.length < 27) err('CHAPTERS', `expected at least 27 beats, found ${CHAPTERS.length}`);
const seenBeat = new Set<string>();
const beatIndex = new Map<string, number>();
CHAPTERS.forEach((c, i) => {
  const n = i + 1;
  if (!/^s\d\d$/.test(c.id)) err(`CHAPTERS[${i}]`, `id "${c.id}" is not sNN`);
  if (seenBeat.has(c.id)) err(`CHAPTERS[${i}]`, `duplicate id "${c.id}"`);
  seenBeat.add(c.id); beatIndex.set(c.id, i);
  if (c.number !== n) err(`chapter ${c.id}`, `number ${c.number}, expected ${n}`);
  if (![1, 2, 3].includes(c.act)) err(`chapter ${c.id}`, `act ${c.act} not 1..3`);
  if (i > 0 && c.act < CHAPTERS[i - 1].act) err(`chapter ${c.id}`, 'act goes backwards');
  checkCommon('chapter', c);
});
for (let k = 1; k <= CHAPTERS.length; k++) { const id = `s${String(k).padStart(2, '0')}`; if (!seenBeat.has(id)) err('CHAPTERS', `missing beat ${id}`); }

// ---- Side stories ----
const beatIds = new Set(CHAPTERS.map((c) => c.id));
if (SIDE_MISSIONS.length < 18) err('SIDE_MISSIONS', `expected at least 18 side stories, found ${SIDE_MISSIONS.length}`);
SIDE_MISSIONS.forEach((q, i) => {
  const id = `q${String(i + 1).padStart(2, '0')}`;
  if (q.id !== id) err(`SIDE_MISSIONS[${i}]`, `id "${q.id}", expected "${id}"`);
  if (!beatIds.has(q.unlockAfter)) err(`side ${q.id}`, `unlockAfter "${q.unlockAfter}" is not a beat`);
  checkCommon('side', q);
});
const sideIds = new Set(SIDE_MISSIONS.map((q) => q.id));

// ---- Phone scripts ----
const scripts = All.PHONE_SCRIPTS;
const scriptIds = new Set<string>();
for (const sc of scripts) {
  const w = `phone ${sc.id}`;
  if (scriptIds.has(sc.id)) err(w, 'duplicate id');
  scriptIds.add(sc.id);
  if (!(sc.thread in All.PHONE_THREADS)) err(w, `unknown thread "${sc.thread}"`);
  if (sc.after !== 'start' && sc.after !== '@then' && !beatIds.has(sc.after) && !sideIds.has(sc.after)) err(w, `after "${sc.after}" is not a beat or side story`);
  if (!sc.text.trim()) err(w, 'empty text');
  if (sc.skill) addSkill(sc.skill, w);
  if (sc.choices) {
    if (!sc.choices.some((c) => c.good)) err(w, 'no good choice');
    for (const c of sc.choices) if (!c.feedback.trim()) err(w, `choice ${c.id} without feedback`);
  }
}
for (const sc of scripts) for (const c of sc.choices ?? []) {
  if (!c.then) continue;
  const f = scripts.find((x) => x.id === c.then);
  if (!f) err(`phone ${sc.id}`, `choice ${c.id}: then "${c.then}" missing`);
  else if (f.after !== '@then') err(`phone ${sc.id}`, `choice ${c.id}: follow-up "${c.then}" must have after: '@then'`);
  else if (f.thread !== sc.thread) warn(`phone ${sc.id}`, `follow-up "${c.then}" is on another thread`);
  if (c.good && c.pay) err(`phone ${sc.id}`, `choice ${c.id}: a good choice never pays`);
}
for (const sc of scripts) if (sc.after === '@then' && !scripts.some((x) => x.choices?.some((c) => c.then === sc.id))) err(`phone ${sc.id}`, 'follow-up that no choice leads to');

// ---- Case Board ----
// When is a card earned, as a story position (index in the beat order)? Side stories count from their unlockAfter.
const pos = (from: { beat?: string; side?: string; msg?: string }): number => {
  if (from.beat) return beatIndex.get(from.beat) ?? Infinity;
  if (from.side) { const q = SIDE_MISSIONS.find((x) => x.id === from.side); return q ? (beatIndex.get(q.unlockAfter) ?? Infinity) + 0.5 : Infinity; }
  if (from.msg) { const m = scripts.find((x) => x.id === from.msg); if (!m) return Infinity; return m.after === 'start' ? -1 : beatIndex.get(m.after) ?? (sideIds.has(m.after) ? pos({ side: m.after }) : Infinity); }
  return Infinity;
};
const cards = new Map(All.CASE_CARDS.map((c) => [c.id, c]));
if (cards.size !== All.CASE_CARDS.length) err('CASE_CARDS', 'duplicate card id');
for (const c of All.CASE_CARDS) {
  const w = `card ${c.id}`;
  const f = c.from;
  if ([f.beat, f.side, f.msg].filter(Boolean).length !== 1) err(w, 'needs exactly one of from.beat / from.side / from.msg');
  if (f.beat && !beatIds.has(f.beat)) err(w, `unknown beat "${f.beat}"`);
  if (f.side && !sideIds.has(f.side)) err(w, `unknown side story "${f.side}"`);
  if (f.msg && !scriptIds.has(f.msg)) err(w, `unknown phone script "${f.msg}"`);
  if (c.x < 0 || c.x > 100 || c.y < 0 || c.y > 100) err(w, 'position outside 0..100');
  if (!c.title.trim() || !c.text.trim() || !c.big.trim()) err(w, 'empty title, text or big');
}
const links = new Map(All.CASE_LINKS.map((l) => [l.id, l]));
const pairs = new Set<string>();
for (const l of All.CASE_LINKS) {
  const w = `link ${l.id}`;
  if (!cards.has(l.a) || !cards.has(l.b)) err(w, 'unknown card');
  if (l.a === l.b) err(w, 'links a card to itself');
  const k = [l.a, l.b].sort().join('|');
  if (pairs.has(k)) err(w, 'duplicate pair'); pairs.add(k);
  if (cards.get(l.a)?.herring || cards.get(l.b)?.herring) err(w, 'a red herring cannot be part of a real link');
  if (!l.insight.title.trim() || !l.insight.text.trim() || !l.hint.trim()) err(w, 'empty insight or hint');
}
for (const g of All.GANG) for (const id of g.by) if (!links.has(id)) err(`gang ${g.id}`, `unknown link "${id}"`);
for (const g of All.CASE_GATES) {
  const w = `gate ${g.beat}`;
  const at = beatIndex.get(g.beat);
  if (at === undefined) { err(w, 'unknown beat'); continue; }
  for (const id of g.links) {
    const l = links.get(id);
    if (!l) { err(w, `unknown link "${id}"`); continue; }
    for (const cid of [l.a, l.b]) { const c = cards.get(cid); if (c && !(pos(c.from) < at)) err(w, `card ${cid} is not earned before ${g.beat}`); }
  }
}

// ---- Safe City ----
const hot = new Set<string>();
for (const h of All.CITY_HOTSPOTS) {
  const w = `hotspot ${h.id}`;
  if (hot.has(h.id)) err(w, 'duplicate id'); hot.add(h.id);
  if (!LOCATIONS.has(h.location)) err(w, `unknown location "${h.location}"`);
  if (!beatIds.has(h.clearedBy) && !sideIds.has(h.clearedBy)) err(w, `clearedBy "${h.clearedBy}" is not a beat or side story`);
  if (beatIds.has(h.clearedBy) && (beatIndex.get(h.clearedBy)! >= (beatIndex.get(All.AWARD_BEAT) ?? Infinity))) err(w, 'cleared after the award beat');
}
if (!beatIds.has(All.AWARD_BEAT)) err('AWARD_BEAT', 'unknown beat');
else if (beatIndex.get(All.AWARD_BEAT) !== CHAPTERS.length - 1) err('AWARD_BEAT', 'the award must be the last beat');

// ---- Summary ----
const total = Object.values(counts).reduce((a, b) => a + b, 0);
// ---------- chats never loop: every conversation must be able to end ----------
for (const c of [...CHAPTERS, ...SIDE_MISSIONS] as (Chapter | HomeMission)[]) {
  for (const st of c.stages) {
    if (st.engine !== 'chat') continue;
    const nexts = (id: string) => { const n = st.nodes[id]; return n ? [...(n.options ?? []).map((o) => o.next), ...(n.next ? [n.next] : [])] : []; };
    const state = new Map<string, 1 | 2>();
    const walk = (id: string, path: string[]): void => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) { err(c.id, `chat loops: ${[...path.slice(path.indexOf(id)), id].join(' -> ')}`); return; }
      state.set(id, 1);
      for (const n of nexts(id)) walk(n, [...path, id]);
      state.set(id, 2);
    };
    walk(st.start, []);
  }
}

// ---------- choices the story remembers, and licences with a story reason ----------
{
  const known = new Set(Object.keys(All.CHOICES));
  const setIds = new Set<string>(), used = new Set<string>();
  const LIC = new Set(['lic_cycle', 'lic_scooter', 'lic_car', 'lic_pilot', 'ext_caught']);
  const lineFlag = (where: string, f?: string) => {
    if (!f) return;
    if (f.startsWith('ch:')) { if (!known.has(f.slice(3))) err(where, `line reacts to unknown choice "${f}"`); else used.add(f.slice(3)); }
    else if (!LIC.has(f)) err(where, `line condition "${f}" is not a choice or licence flag`);
  };
  for (const c of [...CHAPTERS, ...SIDE_MISSIONS] as (Chapter | HomeMission)[]) {
    for (const l of [...c.intro, ...c.outro]) { lineFlag(c.id, l.if); lineFlag(c.id, l.unless); }
    for (const st of c.stages) {
      const opts = st.engine === 'chat' ? Object.values(st.nodes).flatMap((n) => n.options ?? []) : st.engine === 'dilemma' ? st.steps.flatMap((x) => x.options) : [];
      for (const o of opts as { sets?: string }[]) if (o.sets) { if (!known.has(o.sets)) err(c.id, `option sets unknown choice "${o.sets}"`); setIds.add(o.sets); }
    }
    const ch = c as Chapter;
    for (const r of ch.recalls ?? []) { if (!known.has(r)) err(c.id, `recalls unknown choice "${r}"`); used.add(r); }
  }
  for (const id of known) {
    if (!setIds.has(id)) err('CHOICES', `"${id}" is never set by any option`);
    if (!used.has(id)) warn('CHOICES', `"${id}" is set but nothing in the story reacts to it`);
  }
  for (const cls of ['cycle', 'scooter', 'car', 'pilot']) if (!CHAPTERS.some((c) => c.needs?.lic === cls)) err('LICENCES', `no story beat needs the ${cls} licence`);
}

console.log('SAJAG content check');
console.log(`  NPCs: ${NPCS.length}`);
console.log(`  Beats: ${CHAPTERS.length} (act 1: ${CHAPTERS.filter((c) => c.act === 1).length}, act 2: ${CHAPTERS.filter((c) => c.act === 2).length}, act 3: ${CHAPTERS.filter((c) => c.act === 3).length})`);
console.log(`  Side stories: ${SIDE_MISSIONS.length}`);
console.log(`  Phone scripts: ${All.PHONE_SCRIPTS.length} (${All.PHONE_SCRIPTS.filter((x) => x.choices).length} with choices)`);
console.log(`  Case Board: ${All.CASE_CARDS.length} cards, ${All.CASE_LINKS.length} links, ${All.GANG.length} gang entries, ${All.CASE_GATES.length} gates; Safe City: ${All.CITY_HOTSPOTS.length} hotspots`);
console.log(`  Challenges: ${total} (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
console.log(`  Classify items: ${classifyItems}, dilemma steps: ${dilemmaSteps}, chat nodes: ${chatNodes}`);
console.log(`  Skills covered: ${SKILLS.map((s) => `${s} ${skillsCovered.get(s) ?? 0}`).join(', ')}`);
const missing = SKILLS.filter((s) => !skillsCovered.get(s));
if (missing.length) warn('skills', `not covered: ${missing.join(', ')}`);

if (warnings.length) {
  console.log(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  ! ${w}`);
}
if (errors.length) {
  console.log(`\n${errors.length} error(s):`);
  for (const e of errors) console.log(`  x ${e}`);
  process.exit(1);
}
console.log('\nAll checks passed.');
