// Ambient people: seated students in classes, teachers at the board, canteen / bench / waiting-hall sitters,
// pedestrians on walkways and standing groups (chat, shop, wait, pray, eat, play).
// Everyone is drawn with a few InstancedMeshes (one per body part / variant), so 60 people cost ~15 draw calls.
import * as THREE from 'three';
import type { CityData, Seat, Walkway, CrowdSpot } from './cityTypes';
import { PartBuilder, SLOT, InstPart, slotMaterial, hash01 } from './parts';

type BodyKind = 'uniform' | 'uniformGirl' | 'shirt' | 'kurta' | 'saree' | 'apron';
type HeadKind = 'short' | 'curly' | 'long' | 'bun' | 'bald' | 'turban';
const BODIES: BodyKind[] = ['uniform', 'uniformGirl', 'shirt', 'kurta', 'saree', 'apron'];
const HEADS: HeadKind[] = ['short', 'curly', 'long', 'bun', 'bald', 'turban'];

/** Look of an ambient person: body and head variants, 4 colours (skin, top, bottom, hair) and scale. */
export interface PLook { body: BodyKind; head: HeadKind; c: THREE.Color[]; s: number; stick?: boolean; kid?: boolean }

export type Act = 'write' | 'listen' | 'eat' | 'chat' | 'shop' | 'wait' | 'pray' | 'play' | 'teach' | 'walk';

interface Way { pts: [number, number][]; cum: number[]; len: number; loop: boolean; zone: Walkway['zone'] }

interface Agent {
  look: PLook;
  kind: 'seat' | 'teacher' | 'walker' | 'group';
  x: number; y: number; z: number; yaw: number;
  sit: boolean; act: Act; speed: number; phase: number;
  present: boolean;
  rank: number;
  seat?: Seat;
  room?: string;
  way?: Way; s?: number; dir?: 1 | -1; lane?: number; dodge?: number; base?: number;
  spot?: CrowdSpot; hx?: number; hz?: number; ang?: number;
  lineAt: number;
  /** Visible this frame (index into the selection) */
  sel: boolean;
  frame: number;
}

const SKINS = ['#f1c9a5', '#e2b48c', '#d9a47a', '#c68c63', '#b97d55', '#8d5a3b'];
const col = (h: string) => new THREE.Color(h);
const pick = <T,>(a: readonly T[], r: number) => a[Math.floor(r * a.length) % a.length];

function studentLook(seed: number, maroon: boolean): PLook {
  const girl = hash01(seed * 3 + 1) < 0.5;
  const bottom = maroon ? '#6b1f2a' : '#1f2c55';
  return {
    body: girl ? 'uniformGirl' : 'uniform',
    head: girl ? (hash01(seed * 7) < 0.6 ? 'long' : 'bun') : (hash01(seed * 7) < 0.75 ? 'short' : 'curly'),
    c: [col(pick(SKINS, hash01(seed * 5))), col('#f4f6fb'), col(bottom), col(pick(['#1b1512', '#2a1d16', '#140f0c'], hash01(seed * 11)))],
    s: 0.8 + hash01(seed * 13) * 0.1, kid: true,
  };
}

function teacherLook(seed: number): PLook {
  const woman = hash01(seed * 17) < 0.6;
  if (woman) {
    const saree = pick(['#b0306a', '#2e7d6b', '#c46a1b', '#5a3d9a', '#1e6fa8', '#a02c2c'], hash01(seed * 19));
    return { body: 'saree', head: 'bun', c: [col(pick(SKINS, hash01(seed * 23))), col(saree).multiplyScalar(0.7), col(saree), col('#1b1512')], s: 0.98 };
  }
  return { body: 'shirt', head: 'short', c: [col(pick(SKINS, hash01(seed * 23))), col(pick(['#cfe0f5', '#f2efe6', '#d8e8d0'], hash01(seed * 29))), col(pick(['#4a4f5a', '#2f3440', '#6b5a48'], hash01(seed * 31))), col('#1b1512')], s: 1.02 };
}

/** Townsfolk: kurtas, sarees, shopkeepers, elders with a stick, kids. */
function townLook(seed: number, opts: { kidsOk?: boolean; seated?: boolean } = {}): PLook {
  const r = hash01(seed * 37);
  const skin = col(pick(SKINS, hash01(seed * 41)));
  const hair = col(pick(['#1b1512', '#2a1d16', '#3a2a20'], hash01(seed * 43)));
  const bright = ['#e0a458', '#c0392b', '#2e86c1', '#16a085', '#8e44ad', '#d35400', '#f4d03f', '#e84393'];
  if (r < 0.2) // man in kurta-pyjama
    return { body: 'kurta', head: hash01(seed * 47) < 0.2 ? 'turban' : 'short', c: [skin, col(pick(['#f4f1e8', '#f2e3c6', '#e8b04a', '#9cc3d5', '#c9d6a3'], hash01(seed * 53))), col('#f4f1e8'), hash01(seed * 47) < 0.2 ? col(pick(['#d35400', '#f4f1e8', '#c0392b'], hash01(seed * 59))) : hair], s: 1.0 };
  if (r < 0.38 && !opts.seated) // woman in saree
    return { body: 'saree', head: 'bun', c: [skin, col(pick(bright, hash01(seed * 61))).multiplyScalar(0.75), col(pick(bright, hash01(seed * 61))), hair], s: 0.95 };
  if (r < 0.52) // woman in salwar-kurta
    return { body: 'kurta', head: 'long', c: [skin, col(pick(['#e84393', '#f4d03f', '#16a085', '#e0a458', '#af7ac5'], hash01(seed * 67))), col('#f4f1e8'), hair], s: 0.95 };
  if (r < 0.62) // elder with a walking stick
    return { body: 'kurta', head: 'bald', c: [skin, col('#f4f1e8'), col('#f4f1e8'), col('#d8d8d8')], s: 0.97, stick: !opts.seated };
  if (r < 0.72) // shopkeeper
    return { body: 'apron', head: 'short', c: [skin, col(pick(['#9cc3d5', '#e8d5a8', '#c9d6a3'], hash01(seed * 71))), col('#4a4f5a'), hair], s: 1.0 };
  if (r < 0.84 && opts.kidsOk !== false) // kid
    return { body: 'shirt', head: hash01(seed * 73) < 0.5 ? 'short' : 'long', c: [skin, col(pick(bright, hash01(seed * 79))), col(pick(['#1f2c55', '#4a4f5a', '#6b4f2a'], hash01(seed * 83))), hair], s: 0.7 + hash01(seed * 89) * 0.08, kid: true };
  return { body: 'shirt', head: 'short', c: [skin, col(pick(['#cfe0f5', '#f2efe6', '#a3c4bc', '#e6b89c', '#bcc6dd'], hash01(seed * 97))), col(pick(['#2f3440', '#4a4f5a', '#3d3a33'], hash01(seed * 101))), hair], s: 1.0 };
}

// ---------- Geometry ----------
const { C0, C1, C2, C3, FIXED } = SLOT;
function bodyGeo(kind: BodyKind) {
  const b = new PartBuilder();
  b.capsule(0.2, 0.42, C1, '#fff', [0, 1.2, 0], [0, 0, 0], [1.05, 1, 0.72], 9);
  b.capsule(0.19, 0.08, C2, '#fff', [0, 0.94, 0], [0, 0, 0], [1.05, 1, 0.75], 9);
  b.cyl(0.06, 0.07, 0.14, 8, C0, '#fff', [0, 1.62, 0]);
  if (kind === 'uniform' || kind === 'uniformGirl') {
    b.box(0.045, 0.24, 0.012, FIXED, '#8b1e2d', [0, 1.39, 0.15], [-0.08, 0, 0]);
    b.box(0.28, 0.34, 0.12, FIXED, kind === 'uniform' ? '#c0392b' : '#2e5fa8', [0, 1.22, -0.2]);
    for (const sx of [-1, 1]) b.box(0.035, 0.4, 0.02, FIXED, '#1f2c55', [sx * 0.12, 1.3, 0.12]);
  }
  if (kind === 'uniformGirl') b.cyl(0.2, 0.29, 0.36, 10, C2, '#fff', [0, 0.8, 0]);
  if (kind === 'kurta') b.cyl(0.215, 0.27, 0.52, 10, C1, '#fff', [0, 0.76, 0], [0, 0, 0], [1, 1, 0.8]);
  if (kind === 'saree') {
    b.cyl(0.2, 0.3, 0.98, 12, C2, '#fff', [0, 0.5, 0], [0, 0, 0], [1, 1, 0.85]);
    b.box(0.12, 0.64, 0.02, C2, '#fff', [0, 1.25, 0.15], [0, 0, 0.62]);
    b.box(0.12, 0.64, 0.02, C2, '#fff', [0, 1.25, -0.15], [0, 0, -0.62]);
  }
  if (kind === 'apron') b.box(0.3, 0.5, 0.015, FIXED, '#f2efe6', [0, 1.08, 0.16]);
  return b.build();
}
function headGeo(kind: HeadKind) {
  // pivot at the top of the neck (y = 1.68 on the body)
  const b = new PartBuilder();
  b.sphere(0.19, 12, 9, C0, '#fff', [0, 0.15, 0], [0.95, 1.05, 1]);
  for (const sx of [-1, 1]) {
    b.sphere(0.026, 6, 4, FIXED, '#1a1410', [sx * 0.066, 0.17, 0.168], [1, 1.2, 0.6]);
    b.sphere(0.035, 6, 5, C0, '#fff', [sx * 0.18, 0.15, 0], [0.45, 1, 0.75]);
  }
  b.sphere(0.03, 6, 4, C0, '#fff', [0, 0.125, 0.19], [0.8, 1, 1]);
  b.box(0.06, 0.012, 0.01, FIXED, '#8a3b3b', [0, 0.07, 0.176]);
  const cap = () => new THREE.SphereGeometry(0.205, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  if (kind === 'bald') {
    b.add(new THREE.TorusGeometry(0.17, 0.035, 5, 12, Math.PI), C3, '#fff', [0, 0.17, -0.03], [0, 0, Math.PI]);
  } else if (kind === 'turban') {
    b.add(new THREE.SphereGeometry(0.215, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), C3, '#fff', [0, 0.19, 0], [0, 0, 0], [1, 1.15, 1.05]);
    b.add(new THREE.TorusGeometry(0.19, 0.03, 5, 14), C3, '#fff', [0, 0.21, 0], [Math.PI / 2 - 0.25, 0, 0]);
  } else {
    b.add(cap(), C3, '#fff', [0, 0.17, 0], [-0.25, 0, 0]);
    if (kind === 'long') b.capsule(0.16, 0.32, C3, '#fff', [0, -0.05, -0.1], [0, 0, 0], [1.15, 1, 0.55]);
    if (kind === 'bun') b.sphere(0.09, 8, 6, C3, '#fff', [0, 0.17, -0.22]);
    if (kind === 'curly') for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.sphere(0.07, 6, 5, C3, '#fff', [Math.cos(a) * 0.15, 0.25 + Math.sin(i) * 0.03, Math.sin(a) * 0.15 - 0.03]); }
  }
  return b.build();
}
function armGeo() {
  const b = new PartBuilder();
  b.capsule(0.07, 0.28, C1, '#fff', [0, -0.18, 0]);
  b.capsule(0.058, 0.26, C0, '#fff', [0, -0.48, 0]);
  b.sphere(0.058, 7, 5, C0, '#fff', [0, -0.66, 0], [0.9, 1.1, 0.7]);
  return b.build();
}
function thighGeo() { return new PartBuilder().capsule(0.085, 0.36, C2, '#fff', [0, -0.225, 0]).build(); }
function shinGeo() {
  const b = new PartBuilder();
  b.capsule(0.075, 0.3, C2, '#fff', [0, -0.2, 0]);
  b.box(0.14, 0.07, 0.24, FIXED, '#2b2b30', [0, -0.41, 0.05]);
  return b.build();
}
function stickGeo() { return new PartBuilder().cyl(0.018, 0.02, 0.95, 6, FIXED, '#6d4c2e', [0, -0.95, 0.05]).build(); }

// ---------- Schedules ----------
// Same calendar as state/school.ts: day 1 = Fri 1 Jan 2027, Sundays and Uttarayan (day 14) off,
// bell at 8:00, lunch 10:00-10:30, home at 13:30 (Saturday 11:10).
const weekday = (day: number) => new Date(2027, 0, day).getDay();
export function isSchoolDay(day: number) { return weekday(day) !== 0 && day !== 14; }
const schoolEnd = (day: number) => (weekday(day) === 6 ? 670 : 810);
const LUNCH0 = 600, LUNCH1 = 630;
export function classInSession(day: number, m: number) { return isSchoolDay(day) && m >= 480 && m < schoolEnd(day) && !(m >= LUNCH0 && m < LUNCH1); }
function canteenOpen(day: number, m: number) { return isSchoolDay(day) && m >= LUNCH0 - 5 && m < LUNCH1 + 10; }
/** Rooms used only when 7 B is in them (see Crowd.setClassRoom); every other class room fills each period. */
export const VISIT_ROOMS = new Set(['maths_room', 'science_lab', 'computer_lab', 'art_room', 'exam_hall']);
/** Where the teacher of a room stands (also the home of that room's story teacher). */
export const TEACHER_SPOTS: Record<string, { x: number; z: number; yaw: number }> = {
  maths_room: { x: 7, z: 123.9, yaw: Math.PI },
  science_lab: { x: 23.3, z: 28.2, yaw: Math.PI / 2 },
};
function walkFactor(zone: Walkway['zone'], day: number, m: number) {
  if (zone === 'school') {
    if (!isSchoolDay(day)) return 0.05;
    const end = schoolEnd(day);
    if ((m >= 435 && m < 495) || (m >= end && m < end + 60)) return 1;
    if (m >= 495 && m < end) return m >= LUNCH0 && m < LUNCH1 ? 0.7 : 0.25;
    if (m >= end + 60 && m < 1080) return 0.35;
    return 0;
  }
  if (zone === 'home') return m >= 360 && m < 1260 ? 0.6 : 0.1;
  if (m >= 420 && m < 1260) return 1;
  if ((m >= 300 && m < 420) || (m >= 1260 && m < 1380)) return 0.35;
  return 0.08;
}
function groupFactor(s: CrowdSpot, day: number, m: number) {
  if (s.zone === 'school') {
    if (!isSchoolDay(day)) return 0.1;
    const end = schoolEnd(day);
    if ((m >= 450 && m < 480) || (m >= LUNCH0 && m < LUNCH1) || (m >= end && m < end + 120)) return 1;
    return m >= 480 && m < end ? 0.25 : 0;
  }
  const night = m < 360 || m >= 1320;
  switch (s.activity) {
    case 'play': return m >= 420 && m < 1140 ? 1 : 0;
    case 'pray': return (m >= 360 && m < 600) || (m >= 1020 && m < 1290) ? 1 : night ? 0.05 : 0.35;
    case 'shop': return m >= 540 && m < 1290 ? 1 : 0.05;
    case 'eat': return m >= 480 && m < 1350 ? 1 : 0.1;
    case 'wait': return night ? 0.25 : 1;
    default: return night ? 0.1 : 1;
  }
}

const LINES: Record<string, string[]> = {
  chat: ['Kem cho!', 'Arre, did you see the match?', 'Chalo, chai pi lein?', 'Jai Shri Krishna!', 'So hot today, baap re!'],
  shop: ['Bhaiya, how much for this?', 'Fresh sabzi, fresh!', 'Two kilo onions, please.', 'UPI chalega?'],
  wait: ['Train is late again...', 'When is the bus coming?', 'Arre, my auto is not coming!'],
  pray: ['Jai Mahadev.', 'Har Har Mahadev!'],
  eat: ['This dabeli is too good!', 'One more khaman, please!', 'Cutting chai is the best.'],
  play: ['Pass the ball!', 'My turn!', 'Catch!', 'Out! You are out!'],
  walkTown: ['Namaste, beta.', 'Kem cho, beta?', 'Careful on the road!', 'Uttarayan is coming soon!'],
  walkSchool: ['Hi!', 'Did you finish the homework?', 'Exam kal hai!', 'Canteen samosas today!'],
  teach: ['Settle down, class.', 'Open your books, page 42.', 'Eyes on the board, please.'],
};

/** Polyline helpers */
function makeWay(w: Walkway): Way | null {
  const pts = w.points.slice();
  if (pts.length < 2) return null;
  if (w.loop) pts.push(pts[0]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1];
  return len > 1 ? { pts, cum, len, loop: w.loop, zone: w.zone } : null;
}
function wayAt(w: Way, s: number, out: { x: number; z: number; dx: number; dz: number }) {
  let i = 1;
  while (i < w.cum.length - 1 && w.cum[i] < s) i++;
  const a = w.pts[i - 1], b = w.pts[i];
  const segLen = w.cum[i] - w.cum[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (s - w.cum[i - 1]) / segLen));
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t;
  out.dx = (b[0] - a[0]) / segLen; out.dz = (b[1] - a[1]) / segLen;
  return out;
}

export interface CrowdCtx {
  player: THREE.Vector3;
  day: number; minutes: number;
  camera: THREE.Camera;
  /** A named story NPC is within r of (x, z); a generic teacher then steps aside. */
  namedNear(x: number, z: number, r: number): boolean;
}

const _m = new THREE.Matrix4(), _root = new THREE.Matrix4(), _body = new THREE.Matrix4(), _loc = new THREE.Matrix4(), _thigh = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const UPV = new THREE.Vector3(0, 1, 0);
function local(out: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry = 0, rz = 0) {
  out.makeRotationFromEuler(_e.set(rx, ry, rz));
  out.elements[12] = x; out.elements[13] = y; out.elements[14] = z;
  return out;
}

export class Crowd {
  readonly group = new THREE.Group();
  private bodies = new Map<BodyKind, InstPart>();
  private heads = new Map<HeadKind, InstPart>();
  private arms!: InstPart;
  private thighs!: InstPart;
  private shins!: InstPart;
  private sticks!: InstPart;
  private agents: Agent[] = [];
  private selected: Agent[] = [];
  private selectT = 0;
  private scheduleT = 0;
  private lastClock = -1;
  private frame = 0;
  private cap: number;
  private radius: number;
  private frustum = new THREE.Frustum();
  private bubbles: { sp: THREE.Sprite; agent: Agent | null; until: number; text: string }[] = [];
  private lineCooldown = 0;
  private t = 0;
  /** Teachers' spots per class room. */
  private teachers: Agent[] = [];

  constructor(scene: THREE.Scene, quality: 'low' | 'medium' | 'high') {
    this.cap = quality === 'high' ? 90 : quality === 'medium' ? 68 : 45;   // busier streets
    this.radius = quality === 'high' ? 70 : quality === 'medium' ? 58 : 45;
    const shadow = quality === 'high';
    const mat = slotMaterial(0.75);
    for (const b of BODIES) this.bodies.set(b, new InstPart(bodyGeo(b), this.cap, mat, shadow));
    for (const h of HEADS) this.heads.set(h, new InstPart(headGeo(h), this.cap, mat, shadow));
    this.arms = new InstPart(armGeo(), this.cap * 2, mat, shadow);
    this.thighs = new InstPart(thighGeo(), this.cap * 2, mat, shadow);
    this.shins = new InstPart(shinGeo(), this.cap * 2, mat, shadow);
    this.sticks = new InstPart(stickGeo(), this.cap, mat, false);
    for (const p of this.allParts()) this.group.add(p.mesh);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: true, depthWrite: false, transparent: true }));
      sp.visible = false; sp.renderOrder = 11;
      this.group.add(sp);
      this.bubbles.push({ sp, agent: null, until: 0, text: '' });
    }
    scene.add(this.group);
  }

  private allParts() { return [...this.bodies.values(), ...this.heads.values(), this.arms, this.thighs, this.shins, this.sticks]; }

  /** (Re)build every ambient person from the city data. `blocked` says whether a person fits at a spot. */
  setCity(city: CityData, blocked: (x: number, z: number, r: number) => boolean) {
    this.agents = []; this.teachers = []; this.selected = [];
    let seed = 1;
    const roomMaroon = new Map<string, boolean>();
    // Seats
    for (const s of city.seats) {
      seed++;
      let maroon = roomMaroon.get(s.room);
      if (maroon === undefined) { maroon = hash01(s.room.length * 31 + s.room.charCodeAt(0) * 7 + (s.room.charCodeAt(s.room.length - 1) || 0)) < 0.4; roomMaroon.set(s.room, maroon); }
      const look = s.kind === 'class' || s.kind === 'canteen' ? studentLook(seed, maroon) : townLook(seed, { seated: true });
      this.agents.push({
        look, kind: 'seat', x: s.x, y: 0, z: s.z, yaw: s.yaw, sit: true, act: s.kind === 'class' ? 'listen' : s.kind === 'canteen' ? 'eat' : 'wait',
        speed: 0, phase: hash01(seed * 3) * 10, present: false, rank: hash01(seed * 977), seat: s, room: s.room, lineAt: 0, sel: false, frame: 0,
      });
    }
    // Teachers: one per class room, at the board in front of the benches.
    const rooms = new Map<string, Seat[]>();
    for (const s of city.seats) if (s.kind === 'class') rooms.set(s.room, [...(rooms.get(s.room) ?? []), s]);
    for (const [room, seats] of rooms) {
      if (seats.length < 3) continue;
      let fx = 0, fz = 0, cx = 0, cz = 0;
      for (const s of seats) { fx += Math.sin(s.yaw); fz += Math.cos(s.yaw); cx += s.x; cz += s.z; }
      const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl; cx /= seats.length; cz /= seats.length;
      let maxP = -Infinity;
      for (const s of seats) maxP = Math.max(maxP, (s.x - cx) * fx + (s.z - cz) * fz);
      let tx = cx + fx * (maxP + 1.8), tz = cz + fz * (maxP + 1.8), tyaw = Math.atan2(-fx, -fz);
      for (const d of [1.8, 1.4, 2.3, 1.1, 2.8]) {
        const x = cx + fx * (maxP + d), z = cz + fz * (maxP + d);
        if (!blocked(x, z, 0.3)) { tx = x; tz = z; break; }
      }
      const spot = TEACHER_SPOTS[room];
      if (spot) { tx = spot.x; tz = spot.z; tyaw = spot.yaw; }
      seed++;
      const a: Agent = {
        look: teacherLook(seed + room.length * 13), kind: 'teacher', x: tx, y: 0, z: tz, yaw: tyaw, sit: false, act: 'teach',
        speed: 0, phase: 0, present: false, rank: 0, room, lineAt: 0, sel: false, frame: 0,
      };
      this.agents.push(a); this.teachers.push(a);
    }
    // Pedestrians
    for (const w of city.walkways) {
      const way = makeWay(w);
      if (!way) continue;
      const n = Math.max(1, Math.min(14, Math.round(w.busy ?? way.len / 14)));
      for (let i = 0; i < n; i++) {
        seed++;
        const look = w.zone === 'school' ? studentLook(seed, hash01(seed) < 0.3) : townLook(seed);
        const base = (look.stick ? 0.7 : look.kid ? 1.25 : 1.1) + hash01(seed * 5) * 0.2;
        this.agents.push({
          look, kind: 'walker', x: 0, y: 0, z: 0, yaw: 0, sit: false, act: 'walk', speed: base, base, phase: hash01(seed) * 10,
          present: false, rank: hash01(seed * 613), way, s: (i / n) * way.len + hash01(seed * 7) * 3, dir: hash01(seed * 11) < 0.5 ? 1 : -1,
          lane: 0.3 + hash01(seed * 17) * 0.25, dodge: 0, lineAt: 0, sel: false, frame: 0,
        });
      }
    }
    // Standing groups
    for (const sp of city.crowdSpots) {
      const faceAll = hash01(Math.round(sp.x * 7 + sp.z * 13)) * Math.PI * 2;
      for (let i = 0; i < sp.count; i++) {
        seed++;
        const ang = (i / sp.count) * Math.PI * 2 + hash01(seed) * 0.6;
        const rr = sp.radius * (0.55 + hash01(seed * 3) * 0.45);
        let hx = sp.x + Math.cos(ang) * rr, hz = sp.z + Math.sin(ang) * rr;
        if (blocked(hx, hz, 0.3)) { // pull towards the centre until it fits
          for (let k = 1; k <= 4; k++) { const f = 1 - k / 5; const x = sp.x + Math.cos(ang) * rr * f, z = sp.z + Math.sin(ang) * rr * f; if (!blocked(x, z, 0.3)) { hx = x; hz = z; break; } }
        }
        const kidsSpot = sp.activity === 'play';
        const look = sp.zone === 'school' ? studentLook(seed, hash01(seed * 2) < 0.3) : kidsSpot ? { ...townLook(seed), s: 0.72 + hash01(seed) * 0.12, kid: true } : townLook(seed, { kidsOk: sp.activity !== 'pray' });
        let yaw = Math.atan2(sp.x - hx, sp.z - hz) + (hash01(seed * 9) - 0.5) * 0.5;
        if (sp.activity === 'pray') yaw = faceAll;
        if (sp.activity === 'wait') yaw = faceAll + (hash01(seed * 9) - 0.5) * 1.6;
        if (sp.activity === 'shop') yaw = Math.atan2(hx - sp.x, hz - sp.z) + (hash01(seed * 9) - 0.5) * 0.8; // facing the stalls around the spot
        this.agents.push({
          look, kind: 'group', x: hx, y: 0, z: hz, yaw, sit: false, act: sp.activity as Act, speed: 0, phase: hash01(seed) * 10,
          present: false, rank: hash01(seed * 409), spot: sp, hx, hz, ang, lineAt: 0, sel: false, frame: 0,
        });
      }
    }
    this.lastClock = -1;
    this.selectT = 0;
  }

  get count() { return this.agents.length; }
  /** People present within r metres (for the crowd murmur). */
  peopleNear(x: number, z: number, r: number) {
    let n = 0; const r2 = r * r;
    for (const a of this.agents) if (a.present && (a.x - x) ** 2 + (a.z - z) ** 2 < r2) n++;
    return n;
  }
  get visible() { return this.selected.length; }
  /** The nearest person on their feet (walking or standing in a group) within r metres, for a quick hello. */
  nearestPerson(x: number, z: number, r: number): { kid: boolean; d: number } | null {
    let best: Agent | null = null, bd = r;
    for (const a of this.selected) {
      if (a.sit || !a.present || (a.kind !== 'walker' && a.kind !== 'group')) continue;
      const d = Math.hypot(a.x - x, a.z - z);
      if (d < bd) { bd = d; best = a; }
    }
    return best ? { kid: !!best.look.kid, d: bd } : null;
  }
  /** Positions of people the player can't walk through (standing, visible). */
  get solids() { return this.selected.filter((a) => !a.sit); }

  /** The room 7 B is in this period (class_7b unless set otherwise). */
  classRoom = 'class_7b';
  /** 7 B moves to another room: it fills up and class_7b empties; the special rooms are only used by 7 B. */
  setClassRoom(room: string | null) {
    this.classRoom = room || 'class_7b';
    this.lastClock = -1; this.scheduleT = 0;
  }
  private roomInUse(room: string) {
    if (room === this.classRoom) return true;
    if (room === 'class_7b') return false;
    return !VISIT_ROOMS.has(room);
  }

  private schedule(ctx: CrowdCtx) {
    const { day, minutes: m } = ctx;
    const cls = classInSession(day, m), can = canteenOpen(day, m);
    const day7 = m >= 420 && m < 1200, eve = m >= 1200 && m < 1320;
    const roomFull = new Map<string, number>();
    for (const a of this.agents) {
      if (a.kind === 'seat') {
        const k = a.seat!.kind;
        a.present = k === 'class' ? cls && this.roomInUse(a.room!) && a.rank < (a.room === this.classRoom ? 0.97 : 0.93)
          : k === 'canteen' ? can && a.rank < 0.85
          : k === 'waiting' ? (day7 ? a.rank < 0.6 : eve ? a.rank < 0.3 : a.rank < 0.08)
          : (day7 ? a.rank < 0.45 : eve ? a.rank < 0.2 : false);
        if (k === 'class' && a.present) roomFull.set(a.room!, (roomFull.get(a.room!) ?? 0) + 1);
        // in class, some write and some look at the board; the rest of the time people just sit
        if (k === 'class') a.act = a.rank < 0.55 ? 'write' : 'listen';
      } else if (a.kind === 'walker') a.present = a.rank < walkFactor(a.way!.zone, day, m);
      else if (a.kind === 'group') a.present = a.rank < groupFactor(a.spot!, day, m);
    }
    for (const t of this.teachers) t.present = cls && (roomFull.get(t.room!) ?? 0) > 0 && !ctx.namedNear(t.x, t.z, 4.5);
  }

  update(dt: number, ctx: CrowdCtx) {
    this.t += dt; this.frame++;
    const P = ctx.player;
    // Schedules change slowly: re-check every 2 s or when the clock jumps.
    this.scheduleT -= dt;
    const abs = ctx.day * 1440 + ctx.minutes;
    if (this.scheduleT <= 0 || Math.abs(abs - this.lastClock) > 5) { this.scheduleT = 2; this.lastClock = abs; this.schedule(ctx); this.selectT = 0; }
    // Move every pedestrian (cheap), even out of view, so the town keeps flowing.
    const tmp = { x: 0, z: 0, dx: 0, dz: 0 };
    for (const a of this.agents) {
      if (!a.present) continue;
      if (a.kind === 'walker') this.walk(a, dt, P, tmp);
      else if (a.kind === 'group' && a.act === 'play') {
        a.ang! += dt * (0.5 + a.rank * 0.4);
        const r = a.spot!.radius * 0.6;
        a.x = a.spot!.x + Math.cos(a.ang!) * r; a.z = a.spot!.z + Math.sin(a.ang!) * r;
        a.yaw = Math.atan2(-Math.sin(a.ang!), Math.cos(a.ang!));
        a.speed = 2.2;
      }
    }
    // Pick who is drawn: the nearest people, favouring those in view.
    this.selectT -= dt;
    if (this.selectT <= 0) { this.selectT = 0.25; this.select(ctx); }
    this.draw(dt);
    this.updateBubbles(dt, P);
  }

  private walk(a: Agent, dt: number, P: THREE.Vector3, tmp: { x: number; z: number; dx: number; dz: number }) {
    const w = a.way!;
    // Dodge the player: step to the walker's left and slow down when the player is just ahead.
    const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
    const rx = P.x - a.x, rz = P.z - a.z;
    const ahead = rx * fx + rz * fz, side = Math.abs(rx * fz - rz * fx);
    const close = ahead > -0.3 && ahead < 2.2 && side < 1.1;
    a.dodge = THREE.MathUtils.damp(a.dodge!, close ? 0.85 : 0, 4, dt);
    const sp = close && ahead < 0.9 ? 0 : a.base! * (close ? 0.6 : 1);
    a.speed = THREE.MathUtils.damp(a.speed, sp, 6, dt);
    a.s! += a.dir! * a.speed * dt;
    if (w.loop) { a.s = ((a.s! % w.len) + w.len) % w.len; }
    else if (a.s! > w.len) { a.s = w.len; a.dir = -1; }
    else if (a.s! < 0) { a.s = 0; a.dir = 1; }
    wayAt(w, a.s!, tmp);
    const dx = tmp.dx * a.dir!, dz = tmp.dz * a.dir!;
    // keep left of the direction of travel (India): left of (dx, dz) is (dz, -dx)
    const off = a.lane! + a.dodge!;
    const nx = tmp.x + dz * off, nz = tmp.z - dx * off;
    a.x = nx; a.z = nz;
    const want = Math.atan2(dx, dz);
    let d = want - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    a.yaw += d * Math.min(1, dt * 6);
  }

  private select(ctx: CrowdCtx) {
    const P = ctx.player;
    const cam = ctx.camera;
    cam.updateMatrixWorld();
    _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(_m);
    const sphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
    const R2 = this.radius * this.radius;
    const cands: { a: Agent; d: number }[] = [];
    for (const a of this.agents) {
      a.sel = false;
      if (!a.present) continue;
      const d2 = (a.x - P.x) ** 2 + (a.z - P.z) ** 2;
      if (d2 > R2) continue;
      sphere.center.set(a.x, 1, a.z);
      const inView = this.frustum.intersectsSphere(sphere);
      if (!inView && d2 > 144) continue;
      cands.push({ a, d: Math.sqrt(d2) * (inView ? 1 : 2.5) });
    }
    cands.sort((p, q) => p.d - q.d);
    this.selected = cands.slice(0, this.cap).map((c) => c.a);
    for (const a of this.selected) a.sel = true;
  }

  private draw(dt: number) {
    for (const p of this.allParts()) p.reset();
    const t = this.t;
    for (const a of this.selected) {
      const L = a.look, s = L.s;
      a.phase += dt * (a.speed > 0.2 ? 2.2 + a.speed * 1.4 : 1.2);
      // seated: hips on the bench top
      let rootY = a.y;
      if (a.sit) rootY = (a.seat!.y ?? 0.45) + 0.085 * s - 0.9 * s;
      _q.setFromAxisAngle(UPV, a.yaw);
      _root.compose(_v.set(a.x, rootY, a.z), _q, _s.set(s, s, s));
      // pose
      let hip = 0, knee = 0, armLx = 0, armRx = 0, armLz = -0.08, armRz = 0.08, nod = 0, turn = 0, lean = 0, bob = 0;
      const moving = a.speed > 0.2;
      const ph = a.phase * 2;
      if (a.sit) {
        hip = -1.5; knee = 1.45;
        if (a.act === 'write') {
          // writing, now and then looking up at the board
          const look = Math.sin(t * 0.35 + a.rank * 20) > 0.6;
          lean = 0.18; nod = look ? 0 : 0.38;
          armRx = -0.95 + Math.sin(t * 7 + a.rank * 9) * 0.06; armRz = -0.12 + Math.sin(t * 5 + a.rank) * 0.04;
          armLx = -0.9; armLz = 0.14;
        } else if (a.act === 'listen') {
          lean = 0.05; nod = Math.sin(t * 0.5 + a.rank * 30) * 0.06;
          turn = Math.sin(t * 0.21 + a.rank * 11) * 0.25;
          armRx = -0.85; armLx = -0.85; armRz = -0.1; armLz = 0.1;
          if (a.rank > 0.88 && Math.sin(t * 0.3 + a.rank * 50) > 0.85) { armRx = -2.9; armRz = 0.1; } // hand up
        } else if (a.act === 'eat') {
          const bite = Math.max(0, Math.sin(t * 1.3 + a.rank * 7));
          armRx = -0.6 - bite * 1.4; armRz = 0.2 + bite * 0.25; armLx = -0.7; armLz = -0.2; nod = 0.1;
        } else {
          armRx = -0.35; armLx = -0.35; turn = Math.sin(t * 0.2 + a.rank * 9) * 0.5;
        }
      } else if (moving) {
        const sw = Math.min(0.75, 0.25 + a.speed * 0.12);
        const sn = Math.sin(ph);
        hip = sn * sw; knee = Math.max(0, -Math.sin(ph - 0.6)) * sw * 0.9;
        armLx = -sn * sw * 0.8; armRx = sn * sw * 0.8;
        bob = Math.abs(Math.cos(ph)) * 0.05 * sw;
      } else {
        bob = Math.sin(t * 1.6 + a.phase) * 0.006;
        switch (a.act) {
          case 'chat': {
            const g = Math.sin(t * 2.2 + a.rank * 13);
            if (g > 0.2) { armRx = -0.45 + Math.sin(t * 5 + a.rank) * 0.25; armRz = 0.3; }
            turn = Math.sin(t * 0.4 + a.rank * 7) * 0.35; nod = Math.sin(t * 3 + a.rank) * 0.04;
            break;
          }
          case 'shop': armRx = -0.55; armLx = -0.5; armRz = 0.2; armLz = -0.2; nod = 0.2 + Math.sin(t * 0.7 + a.rank * 5) * 0.1; break;
          case 'pray': armRx = -1.15; armLx = -1.15; armRz = -0.42; armLz = 0.42; nod = 0.15; break;
          case 'eat': { const bite = Math.max(0, Math.sin(t * 1.4 + a.rank * 7)); armRx = -0.4 - bite * 1.6; armRz = 0.15 + bite * 0.3; armLx = -0.5; break; }
          case 'wait': turn = Math.sin(t * 0.3 + a.rank * 17) * 0.6; armLx = 0.15; armRx = 0.15; break;
          case 'teach': {
            const point = Math.sin(t * 0.5 + a.rank * 3);
            if (point > 0.3) { armRx = -1.9; armRz = 0.35; turn = -0.5; } else { armRx = -0.5 + Math.sin(t * 3) * 0.15; armRz = 0.2; turn = Math.sin(t * 0.7) * 0.4; }
            break;
          }
          case 'play': armRx = -2.4; armLx = -2.4; bob = Math.abs(Math.sin(t * 6 + a.rank * 9)) * 0.15; break;
        }
      }
      if (L.stick) { armRx = moving ? -0.25 + Math.sin(ph) * 0.15 : -0.2; armRz = 0.12; }
      // body (with lean around the hip)
      _body.copy(_root);
      if (bob || lean) { _body.multiply(local(_loc, 0, bob + 0.9, 0, lean)); _body.multiply(local(_loc, 0, -0.9, 0, 0)); }
      this.bodies.get(L.body)!.push(_body, L.c);
      _m.multiplyMatrices(_body, local(_loc, 0, 1.68, 0, nod, turn));
      this.heads.get(L.head)!.push(_m, L.c);
      _m.multiplyMatrices(_body, local(_loc, -0.29, 1.45, 0, armLx, 0, armLz));
      this.arms.push(_m, L.c);
      _m.multiplyMatrices(_body, local(_loc, 0.29, 1.45, 0, armRx, 0, armRz));
      this.arms.push(_m, L.c);
      if (L.stick) this.sticks.push(_m, L.c);
      // legs
      const sw = moving ? Math.min(0.75, 0.25 + a.speed * 0.12) : 0;
      const kneeR = a.sit ? knee : Math.max(0, Math.sin(ph - 0.6)) * sw * 0.9;
      for (let k = 0; k < 2; k++) {
        const sx = k ? 1 : -1;
        const hp = a.sit || k === 0 ? hip : -hip;
        _thigh.multiplyMatrices(_root, local(_loc, sx * 0.11, 0.9 + bob, 0, hp));
        this.thighs.push(_thigh, L.c);
        _m.multiplyMatrices(_thigh, local(_loc, 0, -0.45, 0, k ? kneeR : knee));
        this.shins.push(_m, L.c);
      }
    }
    for (const p of this.allParts()) p.commit();
  }

  /** Ambient people near the player now and then say a short line in a speech bubble. */
  private updateBubbles(dt: number, P: THREE.Vector3) {
    this.lineCooldown -= dt;
    for (const b of this.bubbles) {
      if (!b.agent) continue;
      if (this.t > b.until || !b.agent.sel) { b.agent = null; b.sp.visible = false; continue; }
      const a = b.agent;
      b.sp.position.set(a.x, (a.sit ? 1.75 : 2.25) * a.look.s + (a.sit ? (a.seat!.y ?? 0.45) - 0.45 : 0), a.z);
    }
    if (this.lineCooldown > 0) return;
    let best: Agent | null = null, bd = 3.2;
    for (const a of this.selected) {
      if (a.sit && a.act !== 'eat' && a.act !== 'wait') continue;
      if (this.t < a.lineAt) continue;
      const d = Math.hypot(a.x - P.x, a.z - P.z);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best) return;
    const key = best.kind === 'walker' ? (best.way!.zone === 'school' ? 'walkSchool' : 'walkTown') : best.act === 'write' || best.act === 'listen' ? 'walkSchool' : best.act;
    const lines = LINES[key] ?? LINES.chat;
    const text = lines[Math.floor(Math.random() * lines.length)];
    const slot = this.bubbles.find((b) => !b.agent) ?? this.bubbles[0];
    this.setBubble(slot, text);
    slot.agent = best; slot.until = this.t + 3.2;
    best.lineAt = this.t + 40;
    this.lineCooldown = 5 + Math.random() * 4;
  }

  private setBubble(b: { sp: THREE.Sprite; text: string }, text: string) {
    const m = b.sp.material as THREE.SpriteMaterial;
    if (b.text !== text) {
      m.map?.dispose();
      const c = document.createElement('canvas');
      const g0 = c.getContext('2d')!;
      const font = '600 40px "Baloo 2", "Noto Sans", system-ui, sans-serif';
      g0.font = font;
      const w = Math.ceil(Math.min(720, g0.measureText(text).width + 44));
      c.width = w + 8; c.height = 100;
      const g = c.getContext('2d')!;
      g.font = font;
      g.fillStyle = 'rgba(255,255,255,0.94)';
      g.beginPath(); g.roundRect(4, 6, w, 66, 26); g.fill();
      g.beginPath(); g.moveTo(c.width / 2 - 12, 70); g.lineTo(c.width / 2, 92); g.lineTo(c.width / 2 + 12, 70); g.fill();
      g.fillStyle = '#1d2a30'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, c.width / 2, 40);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      m.map = tex; m.needsUpdate = true;
      const H = 0.36;
      b.sp.scale.set((H * c.width) / c.height, H, 1);
      b.text = text;
    }
    b.sp.visible = true;
  }

  /** Push the player out of standing people (they're solid). */
  pushPlayer(p: THREE.Vector3, r: number) {
    for (const a of this.selected) {
      if (a.sit) continue;
      const dx = p.x - a.x, dz = p.z - a.z;
      const min = r + 0.3 * a.look.s;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 1e-8) { const d = Math.sqrt(d2); p.x = a.x + (dx / d) * min; p.z = a.z + (dz / d) * min; }
    }
  }

  /** True when an ambient person (standing) is within r of (x, z); used by traffic. */
  personNear(x: number, z: number, r: number) {
    for (const a of this.selected) if (!a.sit && (a.x - x) ** 2 + (a.z - z) ** 2 < r * r) return true;
    return false;
  }

  setQuality(q: 'low' | 'medium' | 'high') {
    this.radius = q === 'high' ? 70 : q === 'medium' ? 58 : 45;
    const cap = q === 'high' ? 60 : q === 'medium' ? 45 : 30;
    this.cap = Math.min(cap, this.arms.cap / 2);
    for (const p of this.allParts()) p.mesh.castShadow = q === 'high' && p !== this.sticks;
  }

  stats() {
    const present = this.agents.filter((a) => a.present);
    return {
      agents: this.agents.length, present: present.length, drawn: this.selected.length,
      seated: this.selected.filter((a) => a.sit).length, teachers: this.teachers.filter((t) => t.present).length,
      walkers: present.filter((a) => a.kind === 'walker').length, groups: present.filter((a) => a.kind === 'group').length,
    };
  }

  /** Debug: where the people of one room are, and whether they're present. */
  roomInfo(room: string) {
    return this.agents.filter((a) => a.room === room).map((a) => ({ kind: a.kind, present: a.present, x: +a.x.toFixed(1), z: +a.z.toFixed(1) }));
  }

  dispose() { for (const p of this.allParts()) p.dispose(); this.group.removeFromParent(); }
}
