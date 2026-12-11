// The flyable trainer plane: an arcade flight model made for children. No crashes: too low over town the plane
// pulls itself up, too far out it turns back, and a hard landing just resets to the runway with a tip.
//   W / S   speed up / slow down (throttle)      A / D   turn (the plane banks)
//   ↑ / Space   climb (nose up)                  ↓ / Shift   descend (nose down)
import * as THREE from 'three';
import { AIRSTRIP, trainerGeo } from './city/airport';

export interface FlightInput { throttle: number; turn: number; climb: number }
export type FlightEvent = 'takeoff' | 'landed' | 'hard' | 'low' | 'far';
export interface FlightView { alt: number; kmh: number; throttle: number; onGround: boolean }

const TAKEOFF = 22;      // m/s (~80 km/h): fast enough to lift off
const VMAX = 48;         // m/s at full throttle
const CEILING = 160;
const RANGE = 380;       // turn back beyond this distance from the town centre
const near = (x: number, z: number) => { const R = AIRSTRIP.runway, A = AIRSTRIP.apron; return x > A.x1 - 10 && x < R.x2 + 10 && z > R.z1 - 30 && z < R.z2 + 30; };

export class Plane {
  readonly root = new THREE.Group();
  private body: THREE.Mesh;
  private prop: THREE.Mesh;
  x = AIRSTRIP.park.x; y = 0; z = AIRSTRIP.park.z;
  yaw = AIRSTRIP.park.yaw; pitch = 0; roll = 0;
  speed = 0; throttle = 0; vy = 0;
  onGround = true;
  /** Seconds left of the automatic pull-up / turn-back (so the message is not repeated every frame). */
  private warnT = 0;

  constructor() {
    this.body = new THREE.Mesh(trainerGeo('#ffffff', '#11a58a'), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
    this.body.castShadow = true;
    this.root.add(this.body);
    this.prop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: '#2b2f36' }));
    this.prop.position.set(0, 1.5, 2.95);
    this.root.add(this.prop);
    this.park();
  }

  /** Back to its parking spot at the south end of the runway, engine off. */
  park() {
    Object.assign(this, { x: AIRSTRIP.park.x, y: 0, z: AIRSTRIP.park.z, yaw: AIRSTRIP.park.yaw, pitch: 0, roll: 0, speed: 0, throttle: 0, vy: 0, onGround: true });
    this.sync();
  }

  get view(): FlightView { return { alt: Math.round(this.y), kmh: Math.round(this.speed * 3.6), throttle: Math.round(this.throttle * 100), onGround: this.onGround }; }
  /** Stopped on the ground: the pilot can get out. */
  get canExit() { return this.onGround && this.speed < 3; }

  /** One step of flight. Returns an event worth telling the player about, if any. */
  update(dt: number, inp: FlightInput): FlightEvent | null {
    let ev: FlightEvent | null = null;
    this.warnT = Math.max(0, this.warnT - dt);
    this.throttle = THREE.MathUtils.clamp(this.throttle + inp.throttle * 0.5 * dt, 0, 1);
    // speed follows the throttle (drag pulls it down; braking on the ground)
    const want = this.throttle * VMAX;
    const acc = want > this.speed ? 6 : this.onGround ? 8 : 3;
    this.speed += THREE.MathUtils.clamp(want - this.speed, -acc * dt, acc * dt);

    if (this.onGround) {
      // taxi and take-off roll: steer gently with the nose wheel, lift off when fast enough and pulling up
      this.yaw += inp.turn * 0.6 * Math.min(1, this.speed / 8) * dt;
      this.roll = THREE.MathUtils.damp(this.roll, 0, 6, dt);
      this.pitch = THREE.MathUtils.damp(this.pitch, this.speed > TAKEOFF && inp.climb > 0 ? 0.18 : 0, 3, dt);
      if (this.speed > TAKEOFF && inp.climb > 0) { this.onGround = false; this.vy = 1.5; ev = 'takeoff'; }
      this.vy = this.onGround ? 0 : this.vy;
    } else {
      // banking turns; nose up/down from the climb input, gently levelling itself when left alone
      this.roll = THREE.MathUtils.damp(this.roll, -inp.turn * 0.65, 2.5, dt);
      this.yaw += -this.roll * 0.9 * dt * THREE.MathUtils.clamp(this.speed / 30, 0.4, 1.2);
      const target = inp.climb > 0 ? 0.45 : inp.climb < 0 ? -0.4 : 0;
      this.pitch = THREE.MathUtils.damp(this.pitch, target, inp.climb ? 1.6 : 0.8, dt);
      // too slow: the nose drops and the plane sinks (a gentle stall)
      const sink = this.speed < TAKEOFF ? Math.min(3, (TAKEOFF - this.speed) * 0.5) : 0;
      this.vy = this.speed * Math.sin(this.pitch) - sink;
      // ground effect: the last few metres over the runway cushion a gentle descent
      if (this.y < 6 && near(this.x, this.z) && this.pitch > -0.25) this.vy = Math.max(this.vy, -2.5);
      // safety nets: pull up over town, turn back at the edge of the map, ceiling
      if (this.y < AIRSTRIP.safeAlt && !near(this.x, this.z) && this.vy < 2) {
        this.pitch = THREE.MathUtils.damp(this.pitch, 0.35, 3, dt); this.vy = Math.max(this.vy, 4);
        if (!this.warnT) { ev = 'low'; this.warnT = 6; }
      }
      const dc = Math.hypot(this.x, this.z - 25);
      if (dc > RANGE) {
        const home = Math.atan2(-this.x, 25 - this.z), d = Math.atan2(Math.sin(home - this.yaw), Math.cos(home - this.yaw));
        this.yaw += THREE.MathUtils.clamp(d, -0.8, 0.8) * dt;
        this.roll = THREE.MathUtils.damp(this.roll, -Math.sign(d) * 0.5, 2, dt);
        if (!this.warnT) { ev = 'far'; this.warnT = 6; }
      }
      if (this.y > CEILING) this.vy = Math.min(this.vy, 0);
    }
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    const h = this.speed * Math.cos(this.pitch);
    this.x += Math.sin(this.yaw) * h * dt;
    this.z += Math.cos(this.yaw) * h * dt;
    this.y += this.vy * dt;

    // touchdown: soft (level, slow descent, not too fast) or hard (back to the runway start, no harm done)
    if (!this.onGround && this.y <= 0) {
      const soft = this.vy > -6 && this.pitch > -0.25 && Math.abs(this.roll) < 0.4 && this.speed < 42;
      this.y = 0; this.vy = 0; this.onGround = true; this.pitch = 0; this.roll = 0;
      if (soft) ev = 'landed';
      else { this.park(); ev = 'hard'; }
    }
    if (this.onGround) this.y = 0;
    this.prop.rotation.z += (5 + this.throttle * 60) * dt;
    this.sync();
    return ev;
  }

  private sync() {
    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.set(0, 0, 0);
    this.root.rotateY(this.yaw);
    this.root.rotateX(-this.pitch);
    this.root.rotateZ(this.roll);
  }
}
