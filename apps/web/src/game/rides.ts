// Auto-rickshaw rides: an auto comes to the player (or waits at a stand), the player climbs in the back,
// and it drives the shortest road path to the destination. Nobody teleports.
import * as THREE from 'three';
import type { Traffic, Vehicle } from './vehicles';

export type RidePhase = 'coming' | 'boarding' | 'riding' | 'arrived';
export interface RideState { phase: RidePhase; dest: string; etaSec: number }
export type RideEvent = { type: 'arrived' | 'cancelled' | 'boarding'; dest: string };

/** Passenger bench in the auto's local frame: metres behind the centre, and bench-top height. */
const SEAT_Z = -0.6, SEAT_Y = 0.72;
/** Average speeds used for ETAs (m/s at 1x). */
const AVG_COMING = 9, AVG_RIDE = 10;
/** Top speed of the auto you ride in (m/s): a cross-city ride takes about half a minute. */
const RIDE_VMAX = 14;

export interface RidePose {
  /** Player body is controlled by the ride (input ignored). */
  locked: boolean;
  /** Where to put the player root, its yaw, pose and walking speed (for the walk animation). */
  x: number; y: number; z: number; yaw: number; pose: 'stand' | 'sit'; speed: number;
}

export class Rides {
  ride: RideState | null = null;
  auto: Vehicle | null = null;
  fast = false;
  private t = 0;
  private from = new THREE.Vector3();
  private door = new THREE.Vector3();
  private out = new THREE.Vector3();
  private destPos = { x: 0, z: 0 };
  private pickup = { x: 0, z: 0 };
  private lastOdo = 0;
  private waitFar = 0;
  private pendingStand: { v: Vehicle; at: number } | null = null;
  private now = 0;

  constructor(private traffic: Traffic, private emit: (e: RideEvent) => void) {}

  get active() { return !!this.ride; }
  /** The player's body belongs to the ride (boarding, riding, stepping out). */
  get locked() { return !!this.ride && this.ride.phase !== 'coming'; }

  /** E pressed at a parked auto: remember it, the UI then asks for a destination and calls request(). */
  standInteract(v: Vehicle) { this.pendingStand = { v, at: this.now }; }

  /**
   * Start a ride to a destination. Uses a parked auto right next to the player (or the one they just chose
   * at a stand); otherwise calls one, which spawns out of sight and drives to the nearest road point.
   */
  request(dest: string, destPos: { x: number; z: number }, player: THREE.Vector3, camera: THREE.Camera): boolean {
    if (this.ride) return false;
    const nav = this.traffic.nav;
    if (!nav || nav.empty) return false;
    const target = nav.nearestEdgePoint(destPos.x, destPos.z);
    if (target.a < 0) return false;
    this.destPos = { x: destPos.x, z: destPos.z };
    let v: Vehicle | null = null;
    if (this.pendingStand && this.now - this.pendingStand.at < 120 && this.pendingStand.v.mode === 'parked' && Math.hypot(this.pendingStand.v.x - player.x, this.pendingStand.v.z - player.z) < 10) v = this.pendingStand.v;
    v ??= this.traffic.parkedNear(player.x, player.z, 6);
    this.pendingStand = null;
    if (v) {
      // check the route exists before committing
      if (!this.traffic.routeTo(v, target.x, target.z, this.destPos)) return false;
      if (v.standId) this.traffic.refillStand(v.standId);
      v.mode = 'ride';
      v.vmax = RIDE_VMAX;
      this.auto = v;
      this.ride = { phase: 'boarding', dest, etaSec: 0 };
      this.beginBoarding(player);
      this.emit({ type: 'boarding', dest });
      return true;
    }
    const near = nav.nearestEdgePoint(player.x, player.z);
    if (near.a < 0) return false;
    const a = this.traffic.spawnRideAuto(player.x, player.z, camera);
    if (!a) return false;
    const c = this.traffic.routeTo(a, near.x, near.z, { x: player.x, z: player.z });
    if (!c) { this.traffic.vehicles.splice(this.traffic.vehicles.indexOf(a), 1); return false; }
    this.traffic.setPath(a, c);
    a.vmax = RIDE_VMAX;
    this.pickup = { x: near.x, z: near.z };
    a.mult = this.fast ? 4 : 1;
    this.auto = a;
    this.ride = { phase: 'coming', dest, etaSec: this.traffic.remaining(a) / (AVG_COMING * a.mult) };
    return true;
  }

  /** Only before the ride starts moving with the player in it. */
  cancel(): boolean {
    if (!this.ride || this.ride.phase === 'riding' || this.ride.phase === 'arrived') return false;
    const dest = this.ride.dest;
    this.finish();
    this.emit({ type: 'cancelled', dest });
    return true;
  }
  /** Drop the ride at once (teleport, sleep). */
  abort() { if (this.ride) this.finish(); }

  private finish() {
    const v = this.auto;
    this.ride = null; this.auto = null;
    if (v && this.traffic.vehicles.includes(v)) this.traffic.release(v);
  }

  /** The auto has arrived and waits: the player can get in when close (or with E). */
  get waiting() { return this.ride?.phase === 'coming' && !!this.auto?.arrived; }
  board(player: THREE.Vector3) {
    if (!this.ride || this.ride.phase !== 'coming' || !this.auto) return false;
    if (Math.hypot(this.auto.x - player.x, this.auto.z - player.z) > 6) return false;
    this.auto.speed = 0;
    this.ride.phase = 'boarding';
    this.beginBoarding(player);
    this.emit({ type: 'boarding', dest: this.ride.dest });
    return true;
  }

  private beginBoarding(player: THREE.Vector3) {
    const v = this.auto!;
    this.t = 0;
    this.from.copy(player);
    const lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw); // the auto's left side (towards the footpath)
    const d = v.hw + 0.45;
    // the side nearer the player
    const side = (player.x - v.x) * lx + (player.z - v.z) * lz >= 0 ? 1 : -1;
    this.door.set(v.x + lx * d * side + Math.sin(v.yaw) * SEAT_Z, 0, v.z + lz * d * side + Math.cos(v.yaw) * SEAT_Z);
  }

  seatWorld(v: Vehicle, out: THREE.Vector3) {
    return out.set(v.x + Math.sin(v.yaw) * SEAT_Z, SEAT_Y, v.z + Math.cos(v.yaw) * SEAT_Z);
  }

  /**
   * Advance the ride. Returns the player's pose while the ride owns the body, and the game minutes to add
   * (about 1 game minute per 100 m driven).
   */
  update(dt: number, player: THREE.Vector3, fastKey: boolean, freeSpot: (x: number, z: number) => { x: number; z: number }): { pose: RidePose | null; minutes: number } {
    this.now += dt;
    const r = this.ride, v = this.auto;
    if (!r || !v) return { pose: null, minutes: 0 };
    if (!this.traffic.vehicles.includes(v)) { this.ride = null; this.auto = null; this.emit({ type: 'cancelled', dest: r.dest }); return { pose: null, minutes: 0 }; }
    const mult = this.fast || fastKey ? 4 : 1;
    v.mult = mult;
    let minutes = 0;
    const seat = new THREE.Vector3();
    switch (r.phase) {
      case 'coming': {
        r.etaSec = v.arrived ? 0 : this.traffic.remaining(v) / (AVG_COMING * mult);
        const d = Math.hypot(v.x - player.x, v.z - player.z);
        if (v.arrived && d < 5.5) { this.board(player); break; }
        // the player walked off: come to where they are now
        const moved = Math.hypot(this.pickup.x - player.x, this.pickup.z - player.z);
        this.waitFar = moved > 18 ? this.waitFar + dt : 0;
        if (this.waitFar > 2.5) {
          this.waitFar = 0;
          const near = this.traffic.nav!.nearestEdgePoint(player.x, player.z);
          const c = this.traffic.routeTo(v, near.x, near.z, { x: player.x, z: player.z });
          if (c) { this.traffic.setPath(v, c); this.pickup = { x: near.x, z: near.z }; }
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
          return { pose: { locked: true, x: this.door.x + (seat.x - this.door.x) * k, y: k > 0.4 ? SEAT_Y : 0, z: this.door.z + (seat.z - this.door.z) * k, yaw: v.yaw, pose: k > 0.4 ? 'sit' : 'stand', speed: 0 }, minutes: 0 };
        }
        // off we go
        const target = this.traffic.nav!.nearestEdgePoint(this.destPos.x, this.destPos.z);
        const c = this.traffic.routeTo(v, target.x, target.z, this.destPos);
        if (!c) { const dest = r.dest; this.finish(); this.emit({ type: 'cancelled', dest }); return { pose: null, minutes: 0 }; }
        this.traffic.setPath(v, c);
        this.lastOdo = v.odo;
        r.phase = 'riding';
        r.etaSec = this.traffic.remaining(v) / (AVG_RIDE * mult);
        return { pose: { locked: true, x: seat.x, y: SEAT_Y, z: seat.z, yaw: v.yaw, pose: 'sit', speed: 0 }, minutes: 0 };
      }
      case 'riding': {
        minutes = (v.odo - this.lastOdo) / 100;
        this.lastOdo = v.odo;
        r.etaSec = this.traffic.remaining(v) / (AVG_RIDE * mult);
        this.seatWorld(v, seat);
        if (v.arrived) {
          r.phase = 'arrived'; r.etaSec = 0; this.t = 0;
          const lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw);
          this.door.set(v.x + lx * (v.hw + 0.45) + Math.sin(v.yaw) * SEAT_Z, 0, v.z + lz * (v.hw + 0.45) + Math.cos(v.yaw) * SEAT_Z);
          const f = freeSpot(v.x + lx * (v.hw + 1.6), v.z + lz * (v.hw + 1.6));
          this.out.set(f.x, 0, f.z);
        }
        return { pose: { locked: true, x: seat.x, y: SEAT_Y, z: seat.z, yaw: v.yaw, pose: 'sit', speed: 0 }, minutes };
      }
      case 'arrived': {
        this.t += dt;
        this.seatWorld(v, seat);
        const t = this.t;
        if (t < 0.5) {
          const k = THREE.MathUtils.smoothstep(t / 0.5, 0, 1);
          return { pose: { locked: true, x: seat.x + (this.door.x - seat.x) * k, y: k < 0.5 ? SEAT_Y : 0, z: seat.z + (this.door.z - seat.z) * k, yaw: v.yaw, pose: k < 0.5 ? 'sit' : 'stand', speed: 0 }, minutes: 0 };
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
        this.emit({ type: 'arrived', dest });
        return { pose, minutes: 0 };
      }
    }
    return { pose: null, minutes };
  }
}
