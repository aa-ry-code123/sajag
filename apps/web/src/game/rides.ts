// Rides: an auto-rickshaw, a bike taxi ("moto"), a taxi ("cab") or a black sedan comes to the player (an auto can
// also wait at a stand), the player climbs in (or onto the pillion seat), and it drives the shortest road path
// to the destination. Nobody teleports. Every ride vehicle carries a Gujarat number plate the player can check.
import * as THREE from 'three';
import type { Traffic, Vehicle, VType } from './vehicles';

export type RidePhase = 'coming' | 'boarding' | 'riding' | 'arrived';
export type RideKind = 'auto' | 'moto' | 'cab' | 'black';
export const RIDE_KINDS: RideKind[] = ['auto', 'moto', 'cab', 'black'];
export interface RideState {
  phase: RidePhase; dest: string; etaSec: number;
  kind: RideKind;
  /** Number plate on the vehicle, e.g. "GJ 08 AB 1234" (Palanpur is GJ-08). */
  plate: string;
  driver: string;
  /** Body colour of the vehicle as a CSS hex colour. */
  vehicleColor: string;
}
export type RideEvent = { type: 'arrived' | 'cancelled' | 'boarding'; dest: string; kind?: RideKind };
export interface RideQuote { dest: string; distance: number; options: { kind: RideKind; pickupSec: number; tripSec: number }[] }

interface KindSpec {
  vtype: VType;
  /** Passenger seat in the vehicle's local frame: x (+ = left side), z (behind the centre), seat-top height. */
  seat: { x: number; z: number; y: number };
  pose: 'sit' | 'bike';
  /** Closed car with a roof: the seated passenger is not drawn (the cartoon body would poke through the roof). */
  closed?: boolean;
  /** Top speed with the player aboard, and average speeds used for ETAs (m/s at 1x). */
  vmax: number; avgComing: number; avgRide: number;
  /** Typical wait before a called vehicle sets off (seconds), added to pickup ETAs. */
  dispatch: number;
  label: string;
  colors: () => string[];
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** Palette slot colours per kind: [C0, C1, C2, C3]; the body colour is reported to the UI. */
const KINDS: Record<RideKind, KindSpec> = {
  auto: { vtype: 'auto', seat: { x: 0, z: -0.6, y: 0.72 }, pose: 'sit', vmax: 14, avgComing: 9, avgRide: 10, dispatch: 6, label: 'Get in the auto', colors: () => ['#000000', '#f4c20d', pick(['#1d1d1f', '#2e8b3d']), '#000000'] },
  moto: { vtype: 'scooter', seat: { x: 0, z: -0.62, y: 0.8 }, pose: 'bike', vmax: 16, avgComing: 11.5, avgRide: 12.5, dispatch: 4, label: 'Hop on the bike taxi', colors: () => [pick(['#c68c63', '#8d5a3b', '#e2b48c']), pick(['#f2f2f0', '#c0392b', '#2e86c1', '#1d1d1f']), '#f4c20d', '#f4c20d'] },
  cab: { vtype: 'taxi', seat: { x: 0.42, z: -0.55, y: 0.5 }, pose: 'sit', closed: true, vmax: 15, avgComing: 9.5, avgRide: 11, dispatch: 9, label: 'Get in the cab', colors: () => ['#000000', '#f2f2f0', '#f4c20d', '#000000'] },
  black: { vtype: 'sedan', seat: { x: 0.42, z: -0.6, y: 0.5 }, pose: 'sit', closed: true, vmax: 17, avgComing: 10.5, avgRide: 12.5, dispatch: 12, label: 'Get in the car', colors: () => ['#000000', '#101114', '#16181c', '#000000'] },
};
/** Where the number board sits on each vehicle type (local frame): rear plate, front plate. */
const PLATE_AT: Record<RideKind, { back: [number, number, number]; front: [number, number, number] | null; w: number }> = {
  auto: { back: [0, 0.5, -1.19], front: [0, 0.46, 1.32], w: 0.5 },
  moto: { back: [0, 0.6, -0.97], front: null, w: 0.34 },
  cab: { back: [0, 0.5, -2.03], front: [0, 0.42, 2.03], w: 0.56 },
  black: { back: [0, 0.5, -2.28], front: [0, 0.42, 2.28], w: 0.56 },
};
const DRIVERS = ['Bhavesh Patel', 'Mahesh Chaudhary', 'Imran Shaikh', 'Kiran Desai', 'Ramesh Thakor', 'Jignesh Modi', 'Salim Ghanchi',
  'Dinesh Prajapati', 'Harsh Joshi', 'Pravin Rabari', 'Meena Parmar', 'Asha Solanki', 'Vikram Rajput', 'Nilesh Darji', 'Farhan Memon'];
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
/** A Palanpur registration: GJ 08 + two letters + four digits. */
export function makePlate() {
  const l = () => LETTERS[Math.floor(Math.random() * LETTERS.length)];
  return `GJ 08 ${l()}${l()} ${String(1000 + Math.floor(Math.random() * 9000))}`;
}
const hex = (c: THREE.Color) => '#' + c.getHexString();

/** Pickup distances used in quotes when a vehicle has to be called (it spawns ~70 m away). */
const CALL_DIST = 75;

export interface RidePose {
  /** Player body is controlled by the ride (input ignored). */
  locked: boolean;
  /** Where to put the player root, its yaw, pose and walking speed (for the walk animation). 'bike' = pillion. */
  x: number; y: number; z: number; yaw: number; pose: 'stand' | 'sit' | 'bike'; speed: number;
  /** Seated inside a closed car: hide the player's body. */
  hidden?: boolean;
}

/** The number board shown on the ride vehicle (front and back, one draw call) and a plate tag above it while it comes. */
class PlateBoard {
  readonly mesh: THREE.Mesh;
  readonly tag: THREE.Sprite;
  private canvas = document.createElement('canvas');
  private tex: THREE.CanvasTexture;
  private tagTex: THREE.CanvasTexture;
  private tagCanvas = document.createElement('canvas');
  private text = '';
  constructor(scene: THREE.Scene) {
    this.canvas.width = 256; this.canvas.height = 64;
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = new THREE.BufferGeometry();
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: this.tex, side: THREE.DoubleSide }));
    this.mesh.visible = false; this.mesh.frustumCulled = false;
    this.tagCanvas.width = 512; this.tagCanvas.height = 112;
    this.tagTex = new THREE.CanvasTexture(this.tagCanvas); this.tagTex.colorSpace = THREE.SRGBColorSpace;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tagTex, depthTest: false, depthWrite: false, transparent: true }));
    this.tag.scale.set(2.3, 0.5, 1); this.tag.visible = false; this.tag.renderOrder = 12;
    scene.add(this.mesh, this.tag);
  }
  set(plate: string, kind: RideKind) {
    if (plate !== this.text) {
      this.text = plate;
      // commercial vehicles in India carry yellow plates with black letters
      const g = this.canvas.getContext('2d')!;
      g.fillStyle = '#111'; g.fillRect(0, 0, 256, 64);
      g.fillStyle = '#f7d21e'; g.fillRect(3, 3, 250, 58);
      g.fillStyle = '#1d3a8a'; g.fillRect(3, 3, 26, 58);
      g.fillStyle = '#fff'; g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IND', 16, 50);
      g.fillStyle = '#111'; g.font = '800 36px "Baloo 2", system-ui, sans-serif'; g.fillText(plate, 142, 34, 214);
      this.tex.needsUpdate = true;
      const t = this.tagCanvas.getContext('2d')!;
      t.clearRect(0, 0, 512, 112);
      t.fillStyle = 'rgba(8,24,28,0.78)'; t.beginPath(); t.roundRect(4, 8, 504, 96, 30); t.fill();
      t.fillStyle = '#f7d21e'; t.beginPath(); t.roundRect(22, 22, 468, 68, 12); t.fill();
      t.fillStyle = '#111'; t.font = '800 50px "Baloo 2", system-ui, sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(plate, 256, 58, 440);
      this.tagTex.needsUpdate = true;
    }
    const at = PLATE_AT[kind], w = at.w, h = w * 0.25;
    const quads = [at.back, ...(at.front ? [at.front] : [])];
    const pos: number[] = [], uv: number[] = [];
    for (const [x, y, z] of quads) {
      pos.push(x - w / 2, y - h / 2, z, x + w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y - h / 2, z, x + w / 2, y + h / 2, z, x - w / 2, y + h / 2, z);
      // the back plate is read from behind (looking along +z), so mirror its u
      const back = z < 0;
      const u0 = back ? 1 : 0, u1 = back ? 0 : 1;
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    }
    this.mesh.geometry.dispose();
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.mesh.geometry = g2;
  }
  follow(v: Vehicle | null, showTag: boolean, playerX: number, playerZ: number) {
    if (!v) { this.mesh.visible = false; this.tag.visible = false; return; }
    this.mesh.visible = true;
    this.mesh.position.set(v.x, 0, v.z); this.mesh.rotation.set(0, v.yaw, 0);
    const d = Math.hypot(v.x - playerX, v.z - playerZ);
    this.tag.visible = showTag && d < 45;
    this.tag.position.set(v.x, v.type === 'bus' ? 3.6 : v.type === 'scooter' ? 2.5 : 2.6, v.z);
  }
}

export class Rides {
  ride: RideState | null = null;
  /** The ride vehicle (any kind; the name is historical). */
  auto: Vehicle | null = null;
  fast = false;
  private spec: KindSpec = KINDS.auto;
  private plates: PlateBoard;
  private t = 0;
  private from = new THREE.Vector3();
  private door = new THREE.Vector3();
  private out = new THREE.Vector3();
  private destPos = { x: 0, z: 0 };
  private pickup = { x: 0, z: 0 };
  private lastOdo = 0;
  private waitT = 0;
  private pendingStand: { v: Vehicle; at: number } | null = null;
  private now = 0;

  constructor(private traffic: Traffic, private emit: (e: RideEvent) => void, scene: THREE.Scene) { this.plates = new PlateBoard(scene); }
  /** Interaction label for the waiting vehicle. */
  get boardLabel() { return this.spec.label; }
  get kind(): RideKind { return this.ride?.kind ?? 'auto'; }
  get pose(): 'sit' | 'bike' { return this.spec.pose; }

  /** Road distance (m) from the player to a destination and per-kind pickup / trip times (seconds at 1x). */
  quote(dest: string, destPos: { x: number; z: number }, player: THREE.Vector3): RideQuote | null {
    const nav = this.traffic.nav;
    if (!nav || nav.empty) return null;
    const a = nav.nearestEdgePoint(player.x, player.z), b = nav.nearestEdgePoint(destPos.x, destPos.z);
    if (a.a < 0 || b.a < 0) return null;
    let distance: number;
    if ((a.a === b.a && a.b === b.b) || (a.a === b.b && a.b === b.a)) distance = Math.hypot(a.x - b.x, a.z - b.z);
    else {
      distance = Infinity;
      for (const s of [a.a, a.b]) {
        const { dist } = nav.dijkstra(s);
        const S = nav.node(s);
        for (const e of [b.a, b.b]) { const E = nav.node(e); distance = Math.min(distance, Math.hypot(S.x - a.x, S.z - a.z) + dist[e] + Math.hypot(E.x - b.x, E.z - b.z)); }
      }
      if (!isFinite(distance)) return null;
    }
    distance = Math.round(distance + a.d + b.d);
    const parked = this.traffic.parkedNear(player.x, player.z, 6);
    const options = RIDE_KINDS.map((kind) => {
      const k = KINDS[kind];
      const pickupSec = kind === 'auto' && parked ? 3 : Math.round(k.dispatch + CALL_DIST / k.avgComing);
      return { kind, pickupSec, tripSec: Math.round(distance / k.avgRide) };
    });
    return { dest, distance, options };
  }

  get active() { return !!this.ride; }
  /** The player's body belongs to the ride (boarding, riding, stepping out). */
  get locked() { return !!this.ride && this.ride.phase !== 'coming'; }

  /** E pressed at a parked auto: remember it, the UI then asks for a destination and calls request(). */
  standInteract(v: Vehicle) { this.pendingStand = { v, at: this.now }; }

  /**
   * Start a ride to a destination. Uses a parked auto right next to the player (or the one they just chose
   * at a stand); otherwise calls one, which spawns out of sight and drives to the nearest road point.
   */
  request(dest: string, destPos: { x: number; z: number }, player: THREE.Vector3, camera: THREE.Camera, kind: RideKind = 'auto'): boolean {
    if (this.ride) return false;
    if (!KINDS[kind]) kind = 'auto';
    const spec = KINDS[kind];
    const nav = this.traffic.nav;
    if (!nav || nav.empty) return false;
    const target = nav.nearestEdgePoint(destPos.x, destPos.z);
    if (target.a < 0) return false;
    this.destPos = { x: destPos.x, z: destPos.z };
    let v: Vehicle | null = null;
    if (kind === 'auto' && this.pendingStand && this.now - this.pendingStand.at < 120 && this.pendingStand.v.mode === 'parked' && Math.hypot(this.pendingStand.v.x - player.x, this.pendingStand.v.z - player.z) < 10) v = this.pendingStand.v;
    if (kind === 'auto') v ??= this.traffic.parkedNear(player.x, player.z, 6);
    this.pendingStand = null;
    if (v) {
      // check the route exists before committing
      if (!this.traffic.routeTo(v, target.x, target.z, this.destPos)) return false;
      if (v.standId) this.traffic.refillStand(v.standId);
      v.mode = 'ride';
      v.vmax = spec.vmax;
      this.start(v, kind, { phase: 'boarding', dest, etaSec: 0 });
      this.beginBoarding(player);
      this.emit({ type: 'boarding', dest, kind });
      return true;
    }
    const near = nav.nearestEdgePoint(player.x, player.z);
    if (near.a < 0) return false;
    const a = this.traffic.spawnRide(spec.vtype, player.x, player.z, camera, spec.colors().map((c) => new THREE.Color(c)));
    if (!a) return false;
    const c = this.traffic.routeTo(a, near.x, near.z, { x: player.x, z: player.z });
    if (!c) { this.traffic.vehicles.splice(this.traffic.vehicles.indexOf(a), 1); return false; }
    this.traffic.setPath(a, c);
    a.vmax = spec.vmax;
    this.pickup = { x: near.x, z: near.z };
    a.mult = this.fast ? 4 : 1;
    this.start(a, kind, { phase: 'coming', dest, etaSec: this.traffic.remaining(a) / (spec.avgComing * a.mult) });
    return true;
  }

  private start(v: Vehicle, kind: RideKind, st: { phase: RidePhase; dest: string; etaSec: number }) {
    this.spec = KINDS[kind];
    this.auto = v;
    const plate = makePlate();
    this.ride = { ...st, kind, plate, driver: DRIVERS[Math.floor(Math.random() * DRIVERS.length)], vehicleColor: hex(v.colors[1]) };
    this.plates.set(plate, kind);
  }

  /** Only before the ride starts moving with the player in it. */
  cancel(): boolean {
    if (!this.ride || this.ride.phase === 'riding' || this.ride.phase === 'arrived') return false;
    const dest = this.ride.dest, kind = this.ride.kind;
    this.finish();
    this.emit({ type: 'cancelled', dest, kind });
    return true;
  }
  /** Drop the ride at once (teleport, sleep). */
  abort() { if (this.ride) this.finish(); }

  private finish() {
    const v = this.auto;
    this.ride = null; this.auto = null;
    if (v && this.traffic.vehicles.includes(v)) this.traffic.release(v);
    this.plates.follow(null, false, 0, 0);
  }

  /** The auto has arrived and waits: the player can get in when close (or with E). */
  get waiting() { return this.ride?.phase === 'coming' && !!this.auto?.arrived; }
  board(player: THREE.Vector3) {
    if (!this.ride || this.ride.phase !== 'coming' || !this.auto) return false;
    if (Math.hypot(this.auto.x - player.x, this.auto.z - player.z) > 6) return false;
    this.auto.speed = 0;
    this.ride.phase = 'boarding';
    this.beginBoarding(player);
    this.emit({ type: 'boarding', dest: this.ride.dest, kind: this.ride.kind });
    return true;
  }

  private beginBoarding(player: THREE.Vector3) {
    const v = this.auto!;
    this.t = 0;
    this.from.copy(player);
    const lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw); // the vehicle's left side (towards the footpath)
    const d = v.hw + 0.45, sz = this.spec.seat.z;
    // the side nearer the player (a car's passenger door is on the left, the kerb side)
    const side = this.spec.vtype === 'taxi' || this.spec.vtype === 'sedan' ? 1 : (player.x - v.x) * lx + (player.z - v.z) * lz >= 0 ? 1 : -1;
    this.door.set(v.x + lx * d * side + Math.sin(v.yaw) * sz, 0, v.z + lz * d * side + Math.cos(v.yaw) * sz);
  }

  seatWorld(v: Vehicle, out: THREE.Vector3) {
    const st = this.spec.seat, lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw);
    return out.set(v.x + Math.sin(v.yaw) * st.z + lx * st.x, st.y, v.z + Math.cos(v.yaw) * st.z + lz * st.x);
  }

  /**
   * Advance the ride. Returns the player's pose while the ride owns the body, and the game minutes to add
   * (about 1 game minute per 100 m driven).
   */
  update(dt: number, player: THREE.Vector3, fastKey: boolean, freeSpot: (x: number, z: number) => { x: number; z: number }): { pose: RidePose | null; minutes: number } {
    this.now += dt;
    const r = this.ride, v = this.auto;
    if (!r || !v) return { pose: null, minutes: 0 };
    if (!this.traffic.vehicles.includes(v)) { this.ride = null; this.auto = null; this.plates.follow(null, false, 0, 0); this.emit({ type: 'cancelled', dest: r.dest, kind: r.kind }); return { pose: null, minutes: 0 }; }
    const mult = this.fast || fastKey ? 4 : 1;
    v.mult = mult;
    this.plates.follow(v, r.phase === 'coming', player.x, player.z);
    let minutes = 0;
    const seat = new THREE.Vector3();
    switch (r.phase) {
      case 'coming': {
        r.etaSec = v.arrived ? 0 : this.traffic.remaining(v) / (this.spec.avgComing * mult);
        const d = Math.hypot(v.x - player.x, v.z - player.z);
        if (v.arrived && d < 5.5) { this.board(player); break; }
        // the player walked off: come to the road point nearest to where they are now (only if that point moved;
        // someone waiting indoors is far from the road but their pickup point stays the same)
        this.waitT += dt;
        if (this.waitT > 2.5) {
          this.waitT = 0;
          const near = this.traffic.nav!.nearestEdgePoint(player.x, player.z);
          if (near.a >= 0 && Math.hypot(near.x - this.pickup.x, near.z - this.pickup.z) > 18) {
            const c = this.traffic.routeTo(v, near.x, near.z, { x: player.x, z: player.z });
            if (c) { this.traffic.setPath(v, c); this.pickup = { x: near.x, z: near.z }; }
          }
        }
        return { pose: null, minutes: 0 };
      }
      case 'boarding': {
        this.t += dt;
        v.speed = 0;
        this.seatWorld(v, seat);
        const t = this.t;
        if (t < 0.7) {
          const k = t / 0.7;
          const x = this.from.x + (this.door.x - this.from.x) * k, z = this.from.z + (this.door.z - this.from.z) * k;
          const yaw = Math.atan2(this.door.x - this.from.x, this.door.z - this.from.z);
          const dist = this.from.distanceTo(this.door);
          return { pose: { locked: true, x, y: 0, z, yaw: dist > 0.2 ? yaw : v.yaw, pose: 'stand', speed: Math.min(4, dist / 0.7) }, minutes: 0 };
        }
        if (t < 1.2) {
          const k = THREE.MathUtils.smoothstep((t - 0.7) / 0.5, 0, 1);
          return { pose: { locked: true, x: this.door.x + (seat.x - this.door.x) * k, y: k > 0.4 ? this.spec.seat.y : 0, z: this.door.z + (seat.z - this.door.z) * k, yaw: v.yaw, pose: k > 0.4 ? this.spec.pose : 'stand', speed: 0, hidden: !!this.spec.closed && k > 0.85 }, minutes: 0 };
        }
        // off we go
        const target = this.traffic.nav!.nearestEdgePoint(this.destPos.x, this.destPos.z);
        const c = this.traffic.routeTo(v, target.x, target.z, this.destPos);
        if (!c) { const dest = r.dest; this.finish(); this.emit({ type: 'cancelled', dest, kind: r.kind }); return { pose: null, minutes: 0 }; }
        this.traffic.setPath(v, c);
        this.lastOdo = v.odo;
        r.phase = 'riding';
        r.etaSec = this.traffic.remaining(v) / (this.spec.avgRide * mult);
        return { pose: { locked: true, x: seat.x, y: this.spec.seat.y, z: seat.z, yaw: v.yaw, pose: this.spec.pose, speed: 0, hidden: !!this.spec.closed }, minutes: 0 };
      }
      case 'riding': {
        minutes = (v.odo - this.lastOdo) / 100;
        this.lastOdo = v.odo;
        r.etaSec = this.traffic.remaining(v) / (this.spec.avgRide * mult);
        this.seatWorld(v, seat);
        if (v.arrived) {
          r.phase = 'arrived'; r.etaSec = 0; this.t = 0;
          const lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw);
          this.door.set(v.x + lx * (v.hw + 0.45) + Math.sin(v.yaw) * this.spec.seat.z, 0, v.z + lz * (v.hw + 0.45) + Math.cos(v.yaw) * this.spec.seat.z);
          const f = freeSpot(v.x + lx * (v.hw + 1.6), v.z + lz * (v.hw + 1.6));
          this.out.set(f.x, 0, f.z);
        }
        return { pose: { locked: true, x: seat.x, y: this.spec.seat.y, z: seat.z, yaw: v.yaw, pose: this.spec.pose, speed: 0, hidden: !!this.spec.closed }, minutes };
      }
      case 'arrived': {
        this.t += dt;
        this.seatWorld(v, seat);
        const t = this.t;
        if (t < 0.5) {
          const k = THREE.MathUtils.smoothstep(t / 0.5, 0, 1);
          return { pose: { locked: true, x: seat.x + (this.door.x - seat.x) * k, y: k < 0.5 ? this.spec.seat.y : 0, z: seat.z + (this.door.z - seat.z) * k, yaw: v.yaw, pose: k < 0.5 ? this.spec.pose : 'stand', speed: 0, hidden: !!this.spec.closed && k < 0.15 }, minutes: 0 };
        }
        const face = Math.atan2(this.destPos.x - this.out.x, this.destPos.z - this.out.z);
        if (t < 1.0) {
          const k = (t - 0.5) / 0.5;
          const yaw = Math.atan2(this.out.x - this.door.x, this.out.z - this.door.z);
          return { pose: { locked: true, x: this.door.x + (this.out.x - this.door.x) * k, y: 0, z: this.door.z + (this.out.z - this.door.z) * k, yaw, pose: 'stand', speed: 2 }, minutes: 0 };
        }
        const dest = r.dest;
        const pose: RidePose = { locked: false, x: this.out.x, y: 0, z: this.out.z, yaw: face, pose: 'stand', speed: 0 };
        // the auto waits a moment, then drives off
        const auto = v;
        this.ride = null; this.auto = null;
        setTimeout(() => { if (this.traffic.vehicles.includes(auto) && auto.mode === 'ride') this.traffic.release(auto); }, 1500);
        this.plates.follow(null, false, 0, 0);
        this.emit({ type: 'arrived', dest, kind: r.kind });
        return { pose, minutes: 0 };
      }
    }
    return { pose: null, minutes };
  }
}
