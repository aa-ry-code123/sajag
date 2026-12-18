// The Sajag game engine: renders the town, runs the third-person controller, NPCs and interactions.
// React owns all UI; the engine reports focus/interact/zone events and accepts commands.
import * as THREE from 'three';
import { NPCS, type AvatarConfig } from '@sajag/shared';
import { Humanoid, NPC_EXTRAS } from './characters';
import { buildWorld, type BuiltWorld, type Zone } from './world';
import type { AABB } from './builders';
import type { Stand } from './cityTypes';
import { Crowd, TEACHER_SPOTS } from './crowd';
import { Traffic, Bicycle, type OwnVehicle } from './vehicles';
import { Plane, type FlightEvent, type FlightView } from './plane';
import { Rides, type RideState, type RideEvent, type RideKind, type RideQuote } from './rides';
import { nightUniform } from './parts';
import { ambience, bump, sfx } from '../audio/sound';
/** Story teachers who stand at the board of their own room. */
const ROOM_TEACHER: Record<string, string> = { maths_room: 'divyesh', science_lab: 'arjun' };

export type Quality = 'low' | 'medium' | 'high';

export interface FocusTarget { id: string; kind: 'npc' | 'object'; label: string }
export type GameEvent =
  | { type: 'focus'; target: FocusTarget | null }
  | { type: 'interact'; target: FocusTarget }
  | { type: 'zone'; zone: Zone }
  | { type: 'step' }
  | { type: 'ready' };

interface NpcActor {
  id: string;
  name: string;
  actor: Humanoid;
  home: THREE.Vector3;
  target: THREE.Vector3;
  wait: number;
  facing: number;
  ambient?: boolean;
  /** Seconds spent pushing against something without getting closer to the target. */
  stuck?: number;
}

const PLAYER_RADIUS = 0.32;
/** Bicycle body against people and vehicles (handlebars, pedals). */
const BIKE_RADIUS = 0.42;
/** Bicycle against walls, gate posts and furniture: the frame is thin, so it fits wherever a walker fits. */
const BIKE_WALL_RADIUS = 0.3;
/** Walking speed, running speed and how fast A/D turn the character (rad/s). */
const WALK = 3.4, RUN = 6.2, TURN_RATE = 2.7;
/** Bicycle: about 2.2x walking. */
const BIKE_MAX = WALK * 2.2;
/** Brake strength (m/s²) and tyre grip (most sideways m/s² before sliding) for each ride. */
const BRAKE: Record<OwnVehicle, number> = { normal: 5, ecycle: 6, scooter: 7.5, car: 9 };
const GRIP: Record<OwnVehicle, number> = { normal: 6, ecycle: 6.5, scooter: 7, car: 6.2 };
/** How each of the player's own vehicles drives: top speed, pull-away, collision size, where the rider sits. */
const RIDE_SPEC: Record<OwnVehicle, { vmax: number; acc: number; r: number; wall: number; seatBack: number; seatY: number; lean: number; mount: number; hideRider?: boolean; cam?: number }> = {
  normal: { vmax: BIKE_MAX, acc: 2.6, r: BIKE_RADIUS, wall: BIKE_WALL_RADIUS, seatBack: 0.24, seatY: 0.97, lean: 0.045, mount: 3 },
  ecycle: { vmax: BIKE_MAX * 1.5, acc: 3.4, r: BIKE_RADIUS, wall: BIKE_WALL_RADIUS, seatBack: 0.24, seatY: 0.97, lean: 0.045, mount: 3 },
  scooter: { vmax: 13, acc: 4.2, r: 0.5, wall: 0.36, seatBack: 0.42, seatY: 0.84, lean: 0.03, mount: 3 },
  car: { vmax: 15, acc: 3.8, r: 1.0, wall: 0.9, seatBack: 0, seatY: 0.6, lean: 0, mount: 3.6, hideRider: true, cam: 7.5 },
};
/** Default camera pitch and distance (behind the player's back). */
const CAM_PITCH = 0.36, CAM_DIST = 6.2;
const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const NPC_RADIUS = 0.3;
/** Free space kept around an NPC's standing spot, so arms and bodies don't sink into tables. */
const NPC_CLEARANCE = 0.55;
const UP = new THREE.Vector3(0, 1, 0);

/** People beyond these distances (m) from the camera are not drawn. */
const NPC_DRAW = 60, NPC_DRAW_MARKED = 150;

/** 2D segment vs. axis-aligned box (slab test); stops short of the far end so the wall the player leans on stays solid. */
function segmentHitsBox(x1: number, z1: number, x2: number, z2: number, b: AABB, endTrim: number) {
  const dx = x2 - x1, dz = z2 - z1;
  let t0 = 0, t1 = 1 - endTrim / Math.max(0.001, Math.hypot(dx, dz));
  for (const [p, d, lo, hi] of [[x1, dx, b.minX, b.maxX], [z1, dz, b.minZ, b.maxZ]] as const) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let a = (lo - p) / d, c = (hi - p) / d;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return false;
  }
  return true;
}

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(55, 1, 0.1, 900);
  private clock = new THREE.Clock();
  private world!: BuiltWorld;
  private sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  private player!: Humanoid;
  private pos = new THREE.Vector3();
  private vel = new THREE.Vector3();
  /** Feet on the street, a stair or a deck (false mid-jump). */
  private grounded = true;
  private yaw = 0; // player facing
  private camYaw = Math.PI; // camera orbit angle around player (camera sits at yaw + PI: behind the back)
  private camPitch = CAM_PITCH;
  private camDist = CAM_DIST;
  /** The player orbited the camera by dragging; it stays put until they move again. */
  private camHold = false;
  private camInit = false;
  private camDistEff = CAM_DIST;
  private camFocus = new THREE.Vector3();
  private tmpV = new THREE.Vector3();
  private camPitchEff = CAM_PITCH;
  /** Establishing move after load: starts close behind the player and settles (seconds since 'ready'). */
  private introT = 0;
  private frames = 0;
  private readySent = false;
  /** Movement input this frame (keys or stick): the camera swings back behind the player. */
  private moving = false;
  private joyActive = false;
  private crowd!: Crowd;
  private traffic!: Traffic;
  private rides!: Rides;
  private bike!: Bicycle;
  private bikeOn = false;
  private bikeSpeed = 0;
  private soundAcc = 0;
  /** Vehicle physics: sideways slide speed, last forward acceleration, rider pitch, crash jolt. */
  private slip = 0;
  private bikeAccel = 0;
  private pitchLag = 0;
  private shake = 0;
  private lastCrash = -9;
  private bikeYawRate = 0;
  private crank = 0;
  private energy = 1;
  private vignette!: THREE.Mesh;
  private dcBox: AABB | null = null;
  /** Fired on ride milestones (arrived, cancelled, boarding; dest '' = boarding at a stand, ask for a destination). */
  onRideEvent?: (e: RideEvent) => void;
  /** Fired when E is pressed next to an auto waiting at a stand. */
  onStandInteract?: (standId: string) => void;
  private keys = new Set<string>();
  private joy = { x: 0, y: 0 };
  private inputEnabled = true;
  private npcs: NpcActor[] = [];
  private focus: FocusTarget | null = null;
  private zone: Zone = 'home';
  private dcUnlocked = false;
  private objectiveBeam: THREE.Mesh;
  private stepAcc = 0;
  private raf = 0;
  private disposed = false;
  private cut = new Set<THREE.Mesh>();
  private playerHidden = false;
  private silhouette = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.55, depthWrite: false, depthFunc: THREE.GreaterDepth });
  private decorWalls?: Map<THREE.Mesh, THREE.Mesh[]>;
  private ray = new THREE.Ray();
  private hit = new THREE.Vector3();
  private dragging: { id: number; x: number; y: number } | null = null;
  private ro: ResizeObserver;
  private t = 0;
  private flags: Record<string, unknown> = {};

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: { quality: Quality; avatar: AvatarConfig; playerName: string; onEvent: (e: GameEvent) => void },
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: opts.quality !== 'low', powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.objectiveBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 40, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffb020', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.objectiveBeam.visible = false;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.setup();
  }

  private setup() {
    const q = this.opts.quality;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.renderer.shadowMap.type = q === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

    // Sky: vertical gradient dome with a warm horizon.
    const skyGeo = new THREE.SphereGeometry(800, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { top: { value: new THREE.Color('#3f8fd6') }, mid: { value: new THREE.Color('#a9d4f0') }, bottom: { value: new THREE.Color('#ffd9a8') } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.6, h)) : mix(bottom, mid, smoothstep(-0.05, 0.08, h)); gl_FragColor = vec4(c,1.0); }',
    });
    this.sky = new THREE.Mesh(skyGeo, skyMat);
    this.skyMat = skyMat;
    this.scene.add(this.sky);
    // Sun and moon discs travel across the sky with the game clock; stars come out at night.
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: '#fff3cf', fog: false, transparent: true }));
    this.moonDisc = new THREE.Mesh(new THREE.CircleGeometry(16, 32), new THREE.MeshBasicMaterial({ color: '#e9eefc', fog: false, transparent: true }));
    this.scene.add(this.sunDisc, this.moonDisc);
    const starPos = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const u = Math.random(), v = Math.random() * 0.9 + 0.08;
      const a = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y);
      starPos.set([Math.cos(a) * r * 700, y * 700, Math.sin(a) * r * 700], i * 3);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    this.scene.add(this.stars);
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 });
    this.cloudMat = cloudMat;
    const clouds = new THREE.Group();
    for (let i = 0; i < 18; i++) {
      const c = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + Math.random() * 6, 1), cloudMat);
        p.position.set(j * 9 - 13, Math.random() * 3, Math.random() * 5);
        p.scale.y = 0.55;
        c.add(p);
      }
      const a = Math.random() * Math.PI * 2, r = 200 + Math.random() * 250;
      c.position.set(Math.cos(a) * r, 90 + Math.random() * 50, Math.sin(a) * r);
      clouds.add(c);
    }
    this.scene.add(clouds);
    this.clouds = clouds;

    this.scene.fog = new THREE.Fog('#cfe3ef', 80, q === 'low' ? 180 : 380);
    this.scene.add(this.hemi);
    this.sun.position.set(-40, 70, -30);
    this.sun.castShadow = q !== 'low';
    const sz = q === 'high' ? 4096 : 2048;
    this.sun.shadow.mapSize.set(sz, sz);
    const sc = this.sun.shadow.camera;
    sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);
    this.fill.position.set(50, 30, 60);
    this.scene.add(this.fill);

    this.world = buildWorld(q);
    this.scene.add(this.world.kit.root);
    this.scene.add(this.objectiveBeam);
    this.world.kit.colliders.push(this.world.dcDoor.collider);
    for (const o of this.world.kit.occluders) o.userData.baseMat = o.material;

    // Player
    const a = this.opts.avatar;
    this.player = new Humanoid({ skin: a.skin, hair: a.hair, hairStyle: a.hairStyle, top: '#f4f6fb', bottom: a.outfit, height: 0.9, shoes: '#1d1d22', extras: ['tie', 'idcard', 'bag'] });
    this.player.setLabel(this.opts.playerName, '#ffd27a');
    this.player.label!.visible = false;
    this.scene.add(this.player.root);
    // The player lives on layer 1 so it can be drawn in its own pass (outline through furniture).
    // pillion helmet (bike taxi rides)
    this.helmet = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ color: '#f4c20d', roughness: 0.35 }));
    this.helmet.position.set(0, 0.03, -0.01); this.helmet.scale.set(1, 1.05, 1.1); this.helmet.visible = false;
    this.player.head.add(this.helmet);
    this.player.root.traverse((o) => o.layers.set(1));
    this.camera.layers.enable(1);
    this.scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isLight) { l.layers.enable(1); l.shadow?.camera.layers.enable(1); } });
    this.pos.copy(this.world.spawn);
    this.yaw = Math.PI;

    // NPCs
    for (const n of NPCS) {
      const h = new Humanoid({ ...n.look, extras: NPC_EXTRAS[n.id] });
      h.setLabel(n.name.replace(/ \(.*\)/, ''));
      const loc = this.world.locations[n.location] ?? this.world.locations.reception;
      const p = new THREE.Vector3(loc.x, 0, loc.z);
      this.scene.add(h.root);
      h.root.position.copy(p);
      this.npcs.push({ id: n.id, name: n.name, actor: h, home: p.clone(), target: p.clone(), wait: Math.random() * 3, facing: Math.random() * 6 });
    }
    this.spreadNpcs();
    this.dcBox = this.world.zones.find((z) => z.zone === 'datacenter')?.box ?? null;

    // City life: ambient people, traffic, auto rides and the bicycle.
    this.crowd = new Crowd(this.scene, q);
    this.traffic = new Traffic(this.scene, q);
    this.rides = new Rides(this.traffic, (e) => this.onRideEvent?.(e), this.scene);
    this.bike = new Bicycle();
    this.scene.add(this.bike.root);
    this.plane = new Plane();
    this.scene.add(this.plane.root);
    this.resetCity();

    // Low-energy vignette: a quad in front of the camera.
    this.vignette = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        uniforms: { uStrength: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uStrength; varying vec2 vUv; void main(){ vec2 d = (vUv - 0.5) * vec2(1.0, 0.85); float r = length(d) * 2.0; float a = smoothstep(0.42, 1.12, r) * uStrength; gl_FragColor = vec4(0.03, 0.02, 0.06, a); }',
      }),
    );
    this.vignette.position.z = -0.2;
    this.vignette.renderOrder = 9999;
    this.vignette.frustumCulled = false;
    this.vignette.visible = false;
    this.camera.add(this.vignette);
    this.scene.add(this.camera);

    this.bindInput();
    this.resize();
    // The very first frame is already behind the player; 'ready' fires once it has been drawn.
    this.placeCamera(0, true);
    this.loop();
  }
  private helmet!: THREE.Mesh;
  private clouds!: THREE.Group;
  private cloudMat!: THREE.MeshStandardMaterial;
  private sky!: THREE.Mesh;
  private skyMat!: THREE.ShaderMaterial;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private stars!: THREE.Points;
  private hemi = new THREE.HemisphereLight('#cfe8ff', '#6b5a3a', 1.15);
  private fill = new THREE.DirectionalLight('#ffd7b0', 0.45);
  /** Game clock: day number and minutes since midnight. Runs only while the player is free to move. */
  private gameDay = 1;
  private gameMinutes = 7 * 60 + 30;
  private clockRunning = true;
  private lastLit = -1;
  /** Under a roof: at night the room lights are on, so interiors stay readable. */
  private indoors = false;
  /** Game minutes that pass per real second. 0.5 makes one day last 48 real minutes. */
  static readonly MINUTES_PER_SECOND = 0.5;

  /** Students who make the school feel alive. */
  private spawnAmbientStudents() {
    const skins = ['#f1c9a5', '#d9a47a', '#b97d55', '#8d5a3b'];
    const spots: [number, number][] = [[-20, 33.5], [12, 33.5], [26, 33.5], [2, 42], [-4, 38], [14, 40], [10, 62], [24, 80], [20, 58], [-26, 90], [-2, 21.5], [30, 44]];
    spots.forEach(([x, z], i) => {
      const girl = i % 2 === 0;
      const h = new Humanoid({ skin: skins[i % 4], hair: '#1b1512', hairStyle: girl ? (i % 4 ? 'long' : 'bun') : (i % 3 ? 'short' : 'curly'), top: '#f4f6fb', bottom: '#1f2c55', height: 0.84 + (i % 3) * 0.03, extras: i % 3 === 0 ? ['tie', 'idcard', 'bag'] : ['tie', 'idcard'] });
      const p = this.clearSpot(new THREE.Vector3(x, 0, z), NPC_CLEARANCE);
      h.root.position.copy(p);
      this.scene.add(h.root);
      this.npcs.push({ id: 'student_' + i, name: 'Student', actor: h, home: p.clone(), target: p.clone(), wait: Math.random() * 4, facing: Math.random() * 6, ambient: true });
    });
  }

  /**
   * (Re)build ambient people, traffic, auto stands and the bicycle from the city data (world.seats, roads,
   * stands, walkways, crowdSpots, bikeSpot). Call again after changing world data (dev / tests).
   */
  resetCity() {
    const w = this.world;
    const empty = !w.seats.length && !w.walkways.length && !w.crowdSpots.length;
    const old = this.npcs.filter((n) => n.ambient);
    if (empty && !old.length) this.spawnAmbientStudents();
    if (!empty && old.length) { for (const n of old) this.scene.remove(n.actor.root); this.npcs = this.npcs.filter((n) => !n.ambient); }
    this.rides.abort();
    this.crowd.setCity(w, (x, z, r) => this.blockedAt(x, z, r));
    this.traffic.setCity(w.roads, w.stands);
    if (this.bikeOn) this.setBikeMounted(false);
    const b = w.bikeSpot;
    this.bike.place(b.x, b.z, b.yaw);
  }

  /** NPCs sharing a location stand side by side instead of on top of each other. */
  private spreadNpcs() {
    const byLoc = new Map<string, NpcActor[]>();
    for (const n of this.npcs) {
      if (n.ambient) continue;
      const key = `${Math.round(n.home.x)},${Math.round(n.home.z)}`;
      byLoc.set(key, [...(byLoc.get(key) ?? []), n]);
    }
    for (const list of byLoc.values()) {
      list.forEach((n, i) => {
        const off = (i - (list.length - 1) / 2) * 1.7;
        n.home.x += off;
        this.clearSpot(n.home, NPC_CLEARANCE);
        n.actor.setLabelLift(list.length > 1 && i % 2 ? 0.34 : 0);
        n.target.copy(n.home);
        n.actor.root.position.copy(n.home);
      });
    }
  }

  setNpcLocations(map: Record<string, string>) {
    for (const n of this.npcs) {
      if (n.ambient) continue;
      const npc = NPCS.find((x) => x.id === n.id)!;
      const id = map[n.id] ?? npc.location;
      const loc = this.world.locations[id];
      if (!loc) continue;
      // a subject teacher waiting in their own room stands at the board, not among the benches
      const spot = TEACHER_SPOTS[id];
      if (spot && ROOM_TEACHER[id] === n.id) n.home.set(spot.x, 0, spot.z);
      else n.home.set(loc.x, 0, loc.z);
    }
    this.spreadNpcs();
  }

  /** Which vehicle the player's ride is: the family bicycle ('normal', alias 'bicycle') or a rental (e-cycle, scooter, car). */
  setBikeKind(kind: OwnVehicle | 'bicycle') { this.bike.setKind(kind === 'bicycle' ? 'normal' : kind); }
  get bikeKind(): OwnVehicle { return this.bike.kind; }
  // ---------- a friend who walks with the player ----------
  private companionId: string | null = null;
  private companion: Humanoid | null = null;
  /** A friend (one of the cast) follows the player around town; null sends them home. */
  setCompanion(id: string | null) {
    if (this.companion) { this.scene.remove(this.companion.root); this.companion = null; }
    this.companionId = null;
    const n = id ? NPCS.find((x) => x.id === id) : null;
    if (!n) return;
    this.companionId = n.id;
    this.companion = new Humanoid({ ...n.look, extras: NPC_EXTRAS[n.id] });
    const f = this.freeSpot(this.pos.x - Math.sin(this.yaw) * 1.6, this.pos.z - Math.cos(this.yaw) * 1.6);
    this.companion.root.position.set(f.x, 0, f.z);
    this.scene.add(this.companion.root);
  }
  get companionWith() { return this.companionId; }
  /** Touch buttons hold a key while pressed (run, brake, climb, dive). */
  holdKey(key: 'shift' | 's' | ' ' | 'arrowdown', on: boolean) { if (on) this.keys.add(key); else this.keys.delete(key); }
  /** What the player is doing, so touch controls can change with it. */
  get mode(): 'walk' | 'ride' | 'fly' { return this.flying ? 'fly' : this.bikeOn ? 'ride' : 'walk'; }
  private updateCompanion(dt: number) {
    const c = this.companion; if (!c) return;
    const away = this.bikeOn || this.flying || this.rides.locked;
    c.root.visible = !away;
    const p = c.root.position;
    // a spot just behind and beside the player
    const tx = this.pos.x - Math.sin(this.yaw) * 1.5 + Math.cos(this.yaw) * 0.7, tz = this.pos.z - Math.cos(this.yaw) * 1.5 - Math.sin(this.yaw) * 0.7;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (away || d > 22) { if (!away) { const f = this.freeSpot(tx, tz); p.set(f.x, 0, f.z); } c.speed = 0; c.update(dt, this.t); return; }
    const sp = d > 0.4 ? Math.min(d * 2.2, 6) : 0;
    if (sp) { p.x += (dx / d) * sp * dt; p.z += (dz / d) * sp * dt; c.root.rotation.y = Math.atan2(dx, dz); }
    else c.root.rotation.y += (Math.atan2(Math.sin(this.yaw - c.root.rotation.y), Math.cos(this.yaw - c.root.rotation.y))) * Math.min(1, dt * 3);
    c.speed = sp;
    c.update(dt, this.t);
  }

  // ---------- flying (the trainer plane at the airstrip) ----------
  private plane!: Plane;
  private flying = false;
  /** Take-off, landings and the safety nets, for messages and rewards. */
  onFlight?: (e: FlightEvent) => void;
  get flight(): FlightView | null { return this.flying ? this.plane.view : null; }
  /** Climb into the plane (the player must be standing next to it). */
  boardPlane() {
    if (this.flying || this.bikeOn || this.rides.locked) return false;
    if (Math.hypot(this.plane.x - this.pos.x, this.plane.z - this.pos.z) > 6) return false;
    this.flying = true;
    this.player.root.visible = false;
    this.pos.set(this.plane.x, 0, this.plane.z); this.yaw = this.plane.yaw;
    this.vel.set(0, 0, 0); this.camHold = false; this.focus = null;
    return true;
  }
  /** Get out once stopped on the ground; the ground crew takes the plane back to its spot. */
  leavePlane() {
    if (!this.flying || !this.plane.canExit) return false;
    this.flying = false;
    const f = this.freeSpot(this.plane.x + Math.cos(this.plane.yaw) * 3, this.plane.z - Math.sin(this.plane.yaw) * 3);
    this.pos.set(f.x, 0, f.z);
    this.player.root.visible = true; this.player.pose = 'stand';
    this.player.root.position.set(f.x, 0, f.z);
    this.plane.park();
    this.focus = null;
    return true;
  }
  /** Where the family bicycle waits while the player uses a rental. */
  private familyBike: { x: number; z: number; yaw: number } | null = null;
  /**
   * Rent a vehicle at a stand: it appears right next to the player, who gets straight on. The family bicycle stays
   * where it was (or, if the player arrived on it, parked here at the stand).
   */
  rentVehicle(kind: Exclude<OwnVehicle, 'normal'>) {
    if (this.rides.locked || this.indoors) return false;
    if (this.bike.kind === 'normal') {
      if (this.bikeOn) this.setBikeMounted(false);
      this.familyBike = { x: this.bike.x, z: this.bike.z, yaw: this.bike.yaw };
    } else if (this.bikeOn) this.setBikeMounted(false);
    this.bike.setKind(kind);
    const ahead = RIDE_SPEC[kind].r + 1.2;
    const p = this.freeSpot(this.pos.x + Math.sin(this.yaw) * ahead, this.pos.z + Math.cos(this.yaw) * ahead);
    this.bike.place(p.x, p.z, this.yaw);
    this.setBikeMounted(true);
    return true;
  }
  /** The rental goes back: the player gets off where they are, and the family bicycle is theirs again. */
  endRental() {
    if (this.bike.kind === 'normal') return;
    if (this.bikeOn) this.setBikeMounted(false);
    this.bike.setKind('normal');
    const b = this.familyBike ?? this.world.bikeSpot;
    this.bike.place(b.x, b.z, b.yaw);
    this.familyBike = null;
  }

  /** The room 7 B is in this period (null = its own classroom): the crowd fills it with seated students. */
  setClassRoom(room: string | null) { this.crowd.setClassRoom(room); }
  get classRoom() { return this.crowd.classRoom; }

  setNpcMarkers(map: Record<string, 'quest' | 'side' | null>) {
    for (const n of this.npcs) if (!n.ambient) n.actor.setMarker(map[n.id] ?? null);
  }

  setObjective(p: { x: number; z: number } | null) {
    this.objectiveBeam.visible = !!p;
    if (p) this.objectiveBeam.position.set(p.x, 20, p.z);
    this.objective = p;
  }
  objective: { x: number; z: number } | null = null;

  setDcUnlocked(b: boolean) {
    this.dcUnlocked = b;
    this.world.dcDoor.mesh.visible = !b;
    const cols = this.world.kit.colliders;
    const i = cols.indexOf(this.world.dcDoor.collider);
    if (b && i >= 0) cols.splice(i, 1);
    if (!b && i < 0) cols.push(this.world.dcDoor.collider);
  }

  setFlags(flags: Record<string, unknown>) {
    this.flags = flags;
    const m = this.world.computerScreens.home.material as THREE.MeshStandardMaterial;
    const infected = !!flags.pc_infected;
    this.world.computerScreens.home.material = infected
      ? new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff2020', emissiveIntensity: 1 })
      : m.color.getHex() === 0xff3b3b ? new THREE.MeshStandardMaterial({ color: '#7fe7ff', emissive: '#3fb4d8', emissiveIntensity: 0.9 }) : m;
  }

  setInputEnabled(b: boolean) {
    this.inputEnabled = b;
    if (!b) { this.keys.clear(); this.joy = { x: 0, y: 0 }; }
  }
  setJoystick(x: number, y: number) { this.joy = { x, y }; }
  jump() { if (this.grounded && this.inputEnabled && !this.bikeOn && !this.flying && !this.rides.locked) this.vel.y = 4.6; }
  interact() {
    if (!this.inputEnabled || this.rides.locked) return;
    const f = this.focus;
    if (this.flying) { this.leavePlane(); return; }
    if (this.bikeOn && (!f || f.id === 'bike')) { this.dismountBike(); return; }
    if (!f) return;
    if (f.id === 'bike') { this.mountBike(); return; }
    if (f.id === 'ride_auto') { this.rides.board(this.pos); return; }
    if (f.id.startsWith('stand_auto:')) {
      const v = this.traffic.vehicles.find((x) => 'stand_auto:' + x.id === f.id);
      if (v && v.mode === 'parked') {
        this.rides.standInteract(v);
        this.onStandInteract?.(v.standId ?? '');
        this.onRideEvent?.({ type: 'boarding', dest: '' });
      }
      return;
    }
    this.opts.onEvent({ type: 'interact', target: f });
  }
  /** Instant move (dev tests, sleep). Not how players travel: they walk, cycle or take an auto. */
  teleport(x: number, z: number, yaw?: number) {
    this.rides.abort();
    if (this.flying) { this.flying = false; this.plane.park(); this.player.root.visible = true; }
    if (this.bike.kind !== 'normal') this.endRental();
    if (this.bikeOn) { this.setBikeMounted(false); const b = this.world.bikeSpot; this.bike.place(b.x, b.z, b.yaw); }
    this.player.pose = 'stand';
    const p = this.freeSpot(x, z);
    this.pos.set(p.x, 0, p.z);
    this.vel.set(0, 0, 0);
    if (yaw !== undefined) { this.yaw = yaw; this.camYaw = yaw + Math.PI; }
    this.camHold = false;
    this.camInit = false; // snap the camera behind the player next frame
  }
  /** Inside the Data Center while it's locked. */
  private inLockedDc(x: number, z: number) {
    const b = this.dcBox;
    return !this.dcUnlocked && !!b && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
  }
  /** Nearest spot to (x, z) where the player fits without overlapping furniture, walls or people. */
  private freeSpot(x: number, z: number) {
    const r = PLAYER_RADIUS + 0.05;
    const fits = (px: number, pz: number) =>
      this.world.kit.colliders.every((b) => {
        const cx = Math.max(b.minX, Math.min(px, b.maxX)), cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
        return (px - cx) ** 2 + (pz - cz) ** 2 >= r * r;
      }) && this.npcs.every((n) => (n.actor.root.position.x - px) ** 2 + (n.actor.root.position.z - pz) ** 2 >= (r + 0.32) ** 2)
      && !this.inLockedDc(px, pz);
    if (fits(x, z)) return { x, z };
    for (let ring = 1; ring <= 12; ring++) {
      const rad = ring * 0.35;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
        if (fits(px, pz)) return { x: px, z: pz };
      }
    }
    return { x, z };
  }
  npcPosition(id: string) { const n = this.npcs.find((x) => x.id === id); return n ? { x: n.actor.root.position.x, z: n.actor.root.position.z } : null; }
  getPose() { return { x: this.pos.x, z: this.pos.z, yaw: this.yaw, camYaw: this.camYaw }; }
  get locations() { return this.world.locations; }
  /** People in the crowd within 12 m, outdoors (0 indoors). */
  peopleAround() { return this.indoors ? 0 : this.crowd.peopleNear(this.pos.x, this.pos.z, 12); }
  get minimap() { return this.world.minimap; }
  get currentZone() { return this.zone; }

  /** Turn the player and an NPC to face each other for a conversation. */
  faceNpc(id: string, talking: boolean) {
    const n = this.npcs.find((x) => x.id === id);
    if (!n) return;
    n.actor.talking = talking;
    if (talking) {
      const d = new THREE.Vector3().subVectors(this.pos, n.actor.root.position);
      n.facing = Math.atan2(d.x, d.z);
      this.yaw = Math.atan2(-d.x, -d.z);
      n.target.copy(n.actor.root.position);
      n.wait = 6;
    }
  }
  wave(id: string) { const n = this.npcs.find((x) => x.id === id); if (n) n.actor.waving = 1.2; }

  // ---------------- Rides, bicycle, energy ----------------
  /** Current ride (auto, moto, cab or black), or null. */
  get ride(): RideState | null { return this.rides?.ride ? { ...this.rides.ride } : null; }
  /**
   * Take a ride to a location. An auto uses one parked right here (or the one just chosen at a stand); otherwise
   * a vehicle of that kind is called and drives through traffic to the nearest road. False if there is no route
   * or a ride is on.
   */
  requestRide(destLocationId: string, kind: RideKind = 'auto'): boolean {
    const l = this.world.locations[destLocationId];
    if (!l || this.rides.active) return false;
    if (this.bikeOn) this.setBikeMounted(false);
    return this.rides.request(destLocationId, l, this.pos, this.camera, kind);
  }
  /** Road distance to a location and pickup / trip times (seconds) for every ride kind; null without a route. */
  rideQuote(destLocationId: string): RideQuote | null {
    const l = this.world.locations[destLocationId];
    if (!l) return null;
    return this.rides.quote(destLocationId, l, this.pos);
  }
  /** 4x driving speed (the "Fast" button; holding Space while riding does the same). */
  setRideFast(on: boolean) { this.rides.fast = on; }
  /** Cancel a ride that hasn't started driving with the player in it. */
  cancelRide() { return this.rides.cancel(); }
  /** The auto stand nearest the player (any distance), or null when the city has none. */
  nearestStand(): Stand | null {
    let best: Stand | null = null, bd = Infinity;
    for (const st of this.world.stands) { const d = Math.hypot(st.x - this.pos.x, st.z - this.pos.z); if (d < bd) { bd = d; best = st; } }
    return best;
  }
  get onBike() { return this.bikeOn; }
  /** Get on the bicycle (the player must be next to it, outdoors). */
  mountBike() {
    if (this.bikeOn || this.rides.locked || this.indoors) return false;
    if (Math.hypot(this.bike.x - this.pos.x, this.bike.z - this.pos.z) > RIDE_SPEC[this.bike.kind].mount) return false;
    this.setBikeMounted(true);
    return true;
  }
  /** Get off and leave the bicycle where you are. */
  dismountBike() {
    if (!this.bikeOn) return false;
    this.setBikeMounted(false);
    return true;
  }
  private setBikeMounted(on: boolean) {
    if (on) {
      this.bikeOn = true;
      this.pos.set(this.bike.x, 0, this.bike.z);
      this.yaw = this.bike.yaw;
      this.bikeSpeed = 0; this.bikeYawRate = 0; this.slip = 0;
      this.player.pose = 'bike';
      this.player.root.visible = !RIDE_SPEC[this.bike.kind].hideRider;
      this.helmet.visible = this.bike.kind === 'scooter' || this.bike.kind === 'ecycle';
      this.vel.set(0, 0, 0);
    } else {
      this.bikeOn = false;
      this.bike.place(this.pos.x, this.pos.z, this.yaw);
      this.bike.animate(0, 0, this.crank);
      // step off to the left (out of the driver's door for the car)
      const side = this.bike.kind === 'car' ? 1.4 : 0.7;
      const f = this.freeSpot(this.pos.x + Math.cos(this.yaw) * side, this.pos.z - Math.sin(this.yaw) * side);
      this.player.root.visible = true;
      this.helmet.visible = false;
      this.pos.set(f.x, 0, f.z);
      this.player.pose = 'stand';
      this.player.root.rotation.set(0, this.yaw, 0);
      this.bikeSpeed = 0;
    }
    this.focus = null;
  }
  /** Energy 0..1. Below 0.3 the player can't sprint, walks a little slower and the view darkens at the edges. */
  setEnergy(f: number) { this.energy = Math.max(0, Math.min(1, f)); }
  /** Smoothed CPU time of the simulation part of a frame (ms). */
  private cpuMs = 0;
  /** Debug / perf numbers for tests: draw calls and triangles of the last frame (all passes, incl. shadows). */
  stats() {
    const r = this.renderer.info.render;
    return { calls: r.calls, triangles: r.triangles, simMs: +this.cpuMs.toFixed(2), crowd: this.crowd.stats(), traffic: this.traffic.stats() };
  }

  setQuality(q: Quality) {
    this.opts.quality = q;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.sun.castShadow = q !== 'low';
    this.crowd?.setQuality(q);
    this.traffic?.setQuality(q);
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  }

  // ---------------- Input ----------------
  private onKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
    if (!this.inputEnabled) return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (e.repeat) return;
    if (k === 'e' || k === 'enter') this.interact();
    if (k === 'b' && !this.rides.locked) { if (this.bikeOn) this.dismountBike(); else this.mountBike(); }
    if (k === ' ') { e.preventDefault(); this.jump(); }
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase());
  private onBlur = () => this.keys.clear();
  private onPointerDown = (e: PointerEvent) => {
    if (this.dragging) return;
    this.dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
    this.canvas.setPointerCapture(e.pointerId);
  };
  private onPointerMove = (e: PointerEvent) => {
    if (!this.dragging || this.dragging.id !== e.pointerId) return;
    const dx = e.clientX - this.dragging.x, dy = e.clientY - this.dragging.y;
    this.dragging.x = e.clientX; this.dragging.y = e.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0) this.camHold = true;
    this.camYaw -= dx * 0.006;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004, 0.08, 1.25);
  };
  private onPointerUp = (e: PointerEvent) => { if (this.dragging?.id === e.pointerId) this.dragging = null; };
  private onWheel = (e: WheelEvent) => { e.preventDefault(); this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.006, 2.6, 14); };

  private bindInput() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 68 : 55;
    this.camera.updateProjectionMatrix();
    if (this.vignette) {
      const vh = 2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * 0.2 * 1.02;
      this.vignette.scale.set(vh * this.camera.aspect, vh, 1);
    }
  }

  // ---------------- Simulation ----------------
  /** Height of the walkable surface under (x, z) for feet at height y: stairs and decks within a step's reach, else the street. */
  private groundAt(x: number, z: number, y: number) {
    let g = 0;
    for (const r of this.world.kit.ramps) {
      if (x < r.minX || x > r.maxX || z < r.minZ || z > r.maxZ) continue;
      const a = r.axis === 'x' ? x : z;
      const t = r.a1 === r.a0 ? 0 : THREE.MathUtils.clamp((a - r.a0) / (r.a1 - r.a0), 0, 1);
      const h = r.y0 + (r.y1 - r.y0) * t;
      if (h <= y + 0.6 && h > g) g = h;
    }
    return g;
  }

  private collide(p: THREE.Vector3, r: number, colliders: AABB[]) {
    for (let iter = 0; iter < 2; iter++) {
      for (const b of colliders) {
        if (b.maxY !== undefined && b.maxY < 0.35 && p.y > 0.2) continue; // low objects can be jumped onto/over
        if (b.maxY !== undefined && p.y >= 1 && p.y > b.maxY) continue;   // up on a stair or deck: walk over what is below
        const cx = THREE.MathUtils.clamp(p.x, b.minX, b.maxX);
        const cz = THREE.MathUtils.clamp(p.z, b.minZ, b.maxZ);
        const dx = p.x - cx, dz = p.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) {
            const d = Math.sqrt(d2);
            p.x = cx + (dx / d) * r;
            p.z = cz + (dz / d) * r;
          } else {
            // inside the box: push out along the smallest axis
            const pushes = [p.x - b.minX + r, b.maxX - p.x + r, p.z - b.minZ + r, b.maxZ - p.z + r];
            const m = Math.min(...pushes);
            if (m === pushes[0]) p.x = b.minX - r; else if (m === pushes[1]) p.x = b.maxX + r; else if (m === pushes[2]) p.z = b.minZ - r; else p.z = b.maxZ + r;
          }
        }
      }
    }
  }

  /** True when a body of radius r at (x, z) would overlap any solid object. */
  private blockedAt(x: number, z: number, r: number) {
    for (const b of this.world.kit.colliders) {
      const cx = THREE.MathUtils.clamp(x, b.minX, b.maxX), cz = THREE.MathUtils.clamp(z, b.minZ, b.maxZ);
      if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
    }
    return false;
  }

  /** True when a body of radius r can walk in a straight line from a to b. */
  private pathClear(ax: number, az: number, bx: number, bz: number, r: number) {
    const len = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(1, Math.ceil(len / 0.2));
    for (let i = 1; i <= steps; i++) if (this.blockedAt(ax + ((bx - ax) * i) / steps, az + ((bz - az) * i) / steps, r)) return false;
    return true;
  }

  /** Moves v to the nearest spot (within 3 m) where a body of radius r stands clear of furniture and walls. */
  private clearSpot(v: THREE.Vector3, r: number) {
    if (!this.blockedAt(v.x, v.z, r)) return v;
    for (let d = 0.2; d <= 3; d += 0.2) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
        const x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
        if (!this.blockedAt(x, z, r)) { v.x = x; v.z = z; return v; } // nearest first, so it stays in the same room
      }
    }
    return v;
  }

  /** Next wander target: open floor near home that the NPC can reach in a straight line, else home, else stay. */
  private pickTarget(n: NpcActor) {
    const p = n.actor.root.position;
    const r = n.ambient ? 4 : 1.4;
    for (let i = 0; i < 12; i++) {
      const x = n.home.x + (Math.random() - 0.5) * r * 2, z = n.home.z + (Math.random() - 0.5) * r * 2;
      if (!this.blockedAt(x, z, NPC_CLEARANCE) && this.pathClear(p.x, p.z, x, z, NPC_RADIUS + 0.05)) { n.target.set(x, 0, z); return; }
    }
    if (this.pathClear(p.x, p.z, n.home.x, n.home.z, NPC_RADIUS)) n.target.copy(n.home); else n.target.copy(p);
  }

  private updatePlayer(dt: number) {
    // An auto ride owns the body while boarding, riding and stepping out.
    const ride = this.rides.update(dt, this.pos, this.keys.has(' '), (x, z) => this.freeSpot(x, z));
    if (ride.minutes) this.advanceClock(ride.minutes);
    if (ride.pose) {
      const p = ride.pose, h = this.player.look.height ?? 1;
      this.pos.set(p.x, 0, p.z);
      this.yaw = p.yaw;
      this.vel.set(0, 0, 0);
      this.player.pose = p.pose;
      this.player.sitAct = 'idle';
      this.player.speed = p.speed;
      this.player.root.position.set(p.x, p.pose === 'sit' ? p.y + 0.085 * h - 0.9 * h : p.pose === 'bike' ? p.y + 0.03 - 0.9 * h : p.y, p.z);
      if (p.pose === 'bike') this.player.pedal = 0;
      this.helmet.visible = p.pose === 'bike';
      this.player.root.visible = !p.hidden;
      this.player.root.rotation.set(0, p.yaw, 0);
      this.moving = false;
      if (p.locked) return;
      this.helmet.visible = false;
      this.player.root.visible = true;
      // just stepped out: keep the camera where it was (behind the auto, looking along the road) until the player moves
      this.camHold = true;
    } else if (!this.player.root.visible && !this.flying && !(this.bikeOn && RIDE_SPEC[this.bike.kind].hideRider)) this.player.root.visible = true;   // a ride was cancelled mid-way

    // Input: keyboard (W/S along the facing, A/D turn) or the touch stick (direction relative to the camera).
    let fwdIn = 0, turnIn = 0;
    const joyLen = Math.min(1, Math.hypot(this.joy.x, this.joy.y));
    const useJoy = this.inputEnabled && joyLen > 0.08;
    if (this.inputEnabled) {
      if (this.keys.has('w') || this.keys.has('arrowup')) fwdIn += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) fwdIn -= 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) turnIn += 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) turnIn -= 1;
    }
    this.joyActive = useJoy;
    this.moving = useJoy || fwdIn !== 0 || turnIn !== 0;
    // stick direction in the world: camera forward (from camera towards player) and camera right
    let stickYaw = this.yaw;
    if (useJoy) {
      const cfx = -Math.sin(this.camYaw), cfz = -Math.cos(this.camYaw);
      const crx = -cfz, crz = cfx;
      const dx = cfx * this.joy.y + crx * this.joy.x, dz = cfz * this.joy.y + crz * this.joy.x;
      stickYaw = Math.atan2(dx, dz);
    }
    const tired = this.energy < 0.3;

    if (this.flying) { this.updateFlight(dt, useJoy); return; }
    if (this.bikeOn) { this.updateBike(dt, fwdIn, turnIn, useJoy, joyLen, stickYaw, tired); return; }

    const sprint = !tired && (this.keys.has('shift') || joyLen > 0.95);
    const base = (sprint ? RUN : WALK) * (tired ? 0.82 : 1);
    let speed = 0;
    if (useJoy) {
      const d = angDiff(stickYaw, this.yaw);
      this.yaw += d * Math.min(1, dt * 8);
      // don't slide sideways while turning round
      speed = base * joyLen * Math.max(0.15, Math.cos(Math.min(Math.abs(d), Math.PI / 2)));
    } else {
      this.yaw += turnIn * TURN_RATE * dt;
      speed = fwdIn > 0 ? base : fwdIn < 0 ? -WALK * 0.55 : 0;
    }
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const accel = this.grounded ? 14 : 4;
    this.vel.x += (fx * speed - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (fz * speed - this.vel.z) * Math.min(1, dt * accel);
    this.vel.y -= 13 * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.solve(PLAYER_RADIUS);
    // ground: the street (0) or a stair / deck under the feet; stick to it walking down unless jumping
    const gy = this.groundAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.pos.y <= gy || (this.grounded && this.vel.y <= 0 && this.pos.y - gy < 0.7)) { this.pos.y = gy; this.vel.y = 0; this.grounded = true; }
    else this.grounded = false;

    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.player.pose = 'stand';
    this.player.speed = this.grounded ? hs : 0;
    this.player.root.position.copy(this.pos);
    this.player.root.rotation.set(0, this.yaw, 0);
    if (hs > 0.5 && this.grounded) {
      this.stepAcc += dt * hs;
      if (this.stepAcc > 1.15) { this.stepAcc = 0; this.opts.onEvent({ type: 'step' }); }
    }
  }

  /** Collisions for the player body: walls and furniture, people, ambient crowd, vehicles, world bounds, the DC gate. */
  private solve(r: number, wallR = r) {
    this.collide(this.pos, wallR, this.world.kit.colliders);
    // People are solid too: slide around them instead of walking through.
    for (const n of this.npcs) {
      const q = n.actor.root.position;
      const dx = this.pos.x - q.x, dz = this.pos.z - q.z;
      const min = r + 0.32;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && this.pos.y < 1.2) {
        const d = Math.sqrt(d2) || 1e-3;
        this.pos.x = q.x + (dx / d) * min;
        this.pos.z = q.z + (dz / d) * min;
      }
    }
    if (this.pos.y < 1.2) { this.crowd.pushPlayer(this.pos, r); this.traffic.pushOut(this.pos, r, this.rides.auto); }
    this.collide(this.pos, wallR, this.world.kit.colliders);
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -340, 340);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -340, 340);
    // Data Center: children cannot walk in unless a guardian unlocked it this session.
    if (this.inLockedDc(this.pos.x, this.pos.z)) {
      const b = this.dcBox!;
      const opts = [[this.pos.x - b.minX, b.minX - 0.4, this.pos.z], [b.maxX - this.pos.x, b.maxX + 0.4, this.pos.z], [this.pos.z - b.minZ, this.pos.x, b.minZ - 0.4], [b.maxZ - this.pos.z, this.pos.x, b.maxZ + 0.4]];
      opts.sort((p, q) => p[0] - q[0]);
      this.pos.x = opts[0][1]; this.pos.z = opts[0][2];
    }
  }

  /** Riding: bicycle ~2.2x walking speed (e-cycle, scooter and car faster), turning with inertia, the vehicle under the player. */
  private updateBike(dt: number, fwdIn: number, turnIn: number, useJoy: boolean, joyLen: number, stickYaw: number, tired: boolean) {
    const spec = RIDE_SPEC[this.bike.kind];
    const pedal = this.bike.kind === 'normal';
    const vmax = spec.vmax * (tired && pedal ? 0.8 : 1);
    let throttle = 0, steer = 0;
    if (useJoy) {
      const d = angDiff(stickYaw, this.yaw);
      steer = THREE.MathUtils.clamp(d * 1.6, -1, 1);
      throttle = joyLen * (0.35 + 0.65 * Math.max(0, Math.cos(Math.min(Math.abs(d), Math.PI / 2))));
    } else {
      throttle = fwdIn > 0 ? 1 : fwdIn < 0 ? -0.3 : 0;
      steer = turnIn;
    }
    // Forces, not targets: the engine (or legs) pull less as speed nears the top, air drag grows with speed²,
    // the tyres roll with a little resistance (so a vehicle coasts and slows by itself), and pressing against
    // the direction of travel is a brake, much stronger than the engine. Reverse is slow.
    const v0 = this.bikeSpeed;
    const drag = (0.25 * spec.acc) / (vmax * vmax);
    let a = -Math.sign(v0) * ((pedal ? 0.35 : 0.5) + drag * v0 * v0);
    if (throttle > 0 && v0 > -0.2) a += spec.acc * 1.35 * throttle * Math.max(0, 1 - (v0 / vmax) ** 2);
    else if (throttle < 0 && v0 < 0.2) a += spec.acc * 0.6 * Math.sign(throttle) * Math.max(0, 1 - (-v0 / (vmax * 0.3)) ** 2);
    else if (throttle !== 0) a -= Math.sign(v0) * BRAKE[this.bike.kind];
    let ns = v0 + a * dt;
    // friction and brakes stop a vehicle, they never push it backwards
    if (throttle === 0 || Math.sign(throttle) !== Math.sign(v0)) { if (v0 !== 0 && Math.sign(ns) !== Math.sign(v0)) ns = 0; }
    this.bikeSpeed = Math.abs(ns) < 0.02 && !throttle ? 0 : ns;
    this.bikeAccel = (this.bikeSpeed - v0) / Math.max(dt, 1e-4);
    // turning: rate builds up and dies down (inertia); tighter when slow, but you can't spin on the spot
    const grip = THREE.MathUtils.clamp(0.25 + Math.abs(this.bikeSpeed) / 3, 0, 1) * (1 - Math.min(0.45, Math.abs(this.bikeSpeed) / vmax * 0.45));
    this.bikeYawRate = THREE.MathUtils.damp(this.bikeYawRate, steer * 2.1 * grip * (this.bikeSpeed < -0.05 ? -1 : 1), 4.5, dt);
    this.yaw += this.bikeYawRate * dt;
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
    // Gate posts and door frames: when the way straight ahead is blocked but a slightly different heading is
    // clear, the handlebars turn into the gap by themselves (like a real rider lining up with a gate).
    if (Math.abs(this.bikeSpeed) > 0.4) this.bikeAssist(dt, steer);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const ox = this.pos.x, oz = this.pos.z;
    // Grip: the tyres can only pull the vehicle round a bend so hard. Past that, it slides sideways (a drift)
    // until the tyres catch it again.
    const latAcc = this.bikeYawRate * this.bikeSpeed, maxLat = GRIP[this.bike.kind];
    if (Math.abs(latAcc) > maxLat) this.slip += (latAcc - Math.sign(latAcc) * maxLat) * dt;
    this.slip = THREE.MathUtils.damp(this.slip, 0, Math.abs(this.bikeSpeed) < 2 ? 8 : 2.6, dt);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    this.pos.x += (fx * this.bikeSpeed + rx * this.slip) * dt; this.pos.z += (fz * this.bikeSpeed + rz * this.slip) * dt;
    this.pos.y = 0;
    this.solve(spec.r, spec.wall);
    // bumped into something: keep only the speed that still carries the bike forward (sliding along a wall
    // keeps rolling; riding straight into it stops)
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz), expect = Math.hypot(this.bikeSpeed, this.slip) * dt;
    const impact = expect > 1e-4 ? (expect - moved) / dt : 0;
    // A real crash: a thud, a jolt of the camera, and the vehicle bounces back a little.
    if (impact > 3.2 && this.t - this.lastCrash > 0.5) {
      this.lastCrash = this.t;
      bump(Math.min(4, impact / 3));
      this.shake = Math.min(0.5, impact * 0.04);
      this.bikeSpeed = -Math.sign(this.bikeSpeed) * Math.min(2.5, impact * 0.18);
      this.slip *= -0.3;
    } else if (expect > 1e-4 && moved < expect * 0.95) {
      const along = ((this.pos.x - ox) * fx + (this.pos.z - oz) * fz) / dt * Math.sign(this.bikeSpeed);
      const keep = Math.max(0, Math.min(Math.abs(this.bikeSpeed), along * 1.05 + 0.3));
      this.bikeSpeed = Math.sign(this.bikeSpeed) * (Math.abs(this.bikeSpeed) + (keep - Math.abs(this.bikeSpeed)) * Math.min(1, dt * 12));
    }
    const dist = moved * Math.sign(this.bikeSpeed || 1);
    this.crank += dist / 0.33 * 0.45;
    const lean = THREE.MathUtils.clamp(-this.bikeYawRate * Math.abs(this.bikeSpeed) * spec.lean, -0.3, 0.3);
    this.bike.place(this.pos.x, this.pos.z, this.yaw);
    this.bike.animate(dist, lean, this.crank);
    // rider on the saddle (hips over the seat, 0.22 m behind the bike's centre)
    const h = this.player.look.height ?? 1;
    this.player.pose = 'bike';
    this.player.pedal = this.bike.kind === 'normal' || this.bike.kind === 'ecycle' ? Math.abs(this.bikeSpeed) / 0.33 * 0.45 : 0;
    this.player.speed = 0;
    this.player.root.position.set(this.pos.x - fx * spec.seatBack, spec.seatY - 0.9 * h, this.pos.z - fz * spec.seatBack);
    this.player.root.rotation.set(0, this.yaw, 0);
    this.player.root.rotateZ(lean);
    // weight shifts back when pulling away, forward under braking
    this.pitchLag = THREE.MathUtils.damp(this.pitchLag, THREE.MathUtils.clamp(-this.bikeAccel * 0.012, -0.08, 0.08), 6, dt);
    this.player.root.rotateX(this.pitchLag);
    this.vel.set(fx * this.bikeSpeed + rx * this.slip, 0, fz * this.bikeSpeed + rz * this.slip);
  }

  /** Flying: W/S throttle, A/D turn, ↑/Space climb, ↓/Shift descend (touch: stick turns and climbs, throttle opens). */
  private updateFlight(dt: number, useJoy: boolean) {
    const k = this.keys, on = this.inputEnabled;
    let throttle = on ? (k.has('w') ? 1 : 0) - (k.has('s') ? 1 : 0) : 0;
    let turn = on ? (k.has('a') ? 1 : 0) - (k.has('d') ? 1 : 0) : 0;
    let climb = on ? ((k.has('arrowup') || k.has(' ')) ? 1 : 0) - ((k.has('arrowdown') || k.has('shift')) ? 1 : 0) : 0;
    if (useJoy) { throttle = k.has('s') ? -1 : 1; turn = -this.joy.x; climb = climb || (this.joy.y > 0.3 ? 1 : this.joy.y < -0.3 ? -1 : 0); }
    const ev = this.plane.update(dt, { throttle, turn, climb });
    if (ev) this.onFlight?.(ev);
    this.pos.set(this.plane.x, this.plane.y, this.plane.z);
    this.yaw = this.plane.yaw;
    this.vel.set(0, 0, 0);
    this.moving = this.plane.speed > 0.5;
    if (this.moving) this.camHold = false;
  }

  /** True when the bicycle (wall radius) can roll from (x, z) along heading a for len metres (only `near` colliders). */
  private bikeClear(near: AABB[], x: number, z: number, a: number, len: number) {
    const dx = Math.sin(a), dz = Math.cos(a), r = BIKE_WALL_RADIUS + 0.02;
    for (let d = len ? 0.25 : 0; d <= len + 1e-6; d += 0.25) {
      const px = x + dx * d, pz = z + dz * d;
      for (const b of near) {
        const cx = Math.max(b.minX, Math.min(px, b.maxX)), cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
        if ((px - cx) ** 2 + (pz - cz) ** 2 < r * r) return false;
      }
    }
    return true;
  }
  /** Steer gently round a post or into a gateway that the current heading would just clip. */
  private bikeAssist(dt: number, steer: number) {
    const dir = Math.sign(this.bikeSpeed), look = Math.min(2.2, 0.8 + Math.abs(this.bikeSpeed) * 0.25);
    const head = this.yaw + (dir < 0 ? Math.PI : 0);
    const { x, z } = this.pos, R = look + 0.5;
    const near = this.world.kit.colliders.filter((b) => b.minX < x + R && b.maxX > x - R && b.minZ < z + R && b.maxZ > z - R);
    if (!near.length || !this.bikeClear(near, x, z, head, 0) || this.bikeClear(near, x, z, head, look)) return;
    for (const off of [0.12, 0.25, 0.4, 0.55]) {
      for (const s of [1, -1]) {
        // don't fight the rider: only turn the way they steer, or either way when they don't
        if (steer && Math.sign(steer) !== s) continue;
        if (!this.bikeClear(near, x, z, head + s * off, look)) continue;
        this.yaw += s * Math.min(off, 1.6 * dt) * dir;
        return;
      }
    }
  }

  private updateNpcs(dt: number) {
    const cam = this.camera.position;
    for (const n of this.npcs) {
      const a = n.actor;
      if (n.id === this.companionId) { a.root.visible = false; continue; }   // walking with the player instead
      const p = a.root.position;
      const distPlayer = p.distanceTo(this.pos);
      // distance culling: far-away people cost ~6 draw calls each; marked (quest) people stay visible further out
      const dc = Math.hypot(p.x - cam.x, p.z - cam.z);
      a.root.visible = dc < (a.marker ? NPC_DRAW_MARKED : NPC_DRAW);
      if (a.talking) {
        a.speed = 0;
      } else if (n.wait > 0) {
        n.wait -= dt;
        a.speed = 0;
        // look at the player when close
        if (distPlayer < 3.5) {
          const want = Math.atan2(this.pos.x - p.x, this.pos.z - p.z);
          let d = want - n.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
          n.facing += d * Math.min(1, dt * 4);
        }
      } else {
        const d = new THREE.Vector3().subVectors(n.target, p);
        d.y = 0;
        const dist = d.length();
        if (dist < 0.2 || distPlayer < 1.6) {
          n.wait = 2 + Math.random() * 5;
          // if the NPC has been moved to a new location far away, walk there directly (teleport if very far)
          if (p.distanceTo(n.home) > 25) { p.copy(n.home); n.target.copy(n.home); } else this.pickTarget(n);
        } else {
          const sp = n.ambient ? 1.1 : 1.3;
          d.normalize();
          const before = dist;
          p.addScaledVector(d, sp * dt);
          this.collide(p, NPC_RADIUS, this.world.kit.colliders);
          // Blocked (a wall, furniture, a closed door): stop and choose somewhere else instead of walking on the spot.
          const gained = before - Math.hypot(n.target.x - p.x, n.target.z - p.z);
          n.stuck = gained < sp * dt * 0.5 ? (n.stuck ?? 0) + dt : 0;
          if (n.stuck > 0.35) { n.stuck = 0; n.target.copy(p); n.wait = 0.8 + Math.random() * 1.5; }
          const want = Math.atan2(d.x, d.z);
          let dd = want - n.facing; dd = Math.atan2(Math.sin(dd), Math.cos(dd));
          n.facing += dd * Math.min(1, dt * 6);
          a.speed = sp;
        }
      }
      a.root.rotation.y = n.facing;
      if (a.label) a.label.visible = !n.ambient && distPlayer < 9;
      if (n.ambient && a.label) a.label.visible = false;
      a.update(dt, this.t);
    }
  }

  private updateFocus() {
    let best: FocusTarget | null = null;
    let bestD = Infinity;
    if (this.rides.locked) best = null;
    else if (this.flying) best = this.plane.canExit ? { id: 'plane', kind: 'object', label: 'Get out of the plane' } : null;
    else if (this.bikeOn) best = { id: 'bike', kind: 'object', label: { normal: 'Get off bicycle', ecycle: 'Get off e-cycle', scooter: 'Get off scooter', car: 'Get out of car' }[this.bike.kind] };
    else {
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      for (const n of this.npcs) {
        if (n.ambient || n.id === this.companionId) continue;
        const d = n.actor.root.position.distanceTo(this.pos);
        if (d < 2.4) {
          const dir = new THREE.Vector3().subVectors(n.actor.root.position, this.pos).normalize();
          const score = d - dir.dot(fwd) * 0.8;
          if (score < bestD) { bestD = score; best = { id: n.id, kind: 'npc', label: n.name }; }
        }
      }
      for (const o of this.world.objects) {
        if (o.id === 'bike') continue; // the engine owns the bicycle
        const d = Math.hypot(o.x - this.pos.x, o.z - this.pos.z);
        if (d < o.radius) {
          const score = d + 0.3;
          if (score < bestD) { bestD = score; best = { id: o.id, kind: 'object', label: o.label }; }
        }
      }
      // someone in the crowd to say hello to (only when nothing else is in reach)
      if (!best) {
        const pp = this.crowd.nearestPerson(this.pos.x, this.pos.z, 1.7);
        if (pp) { bestD = pp.d + 0.5; best = { id: pp.kid ? 'crowd:kid' : 'crowd:adult', kind: 'object', label: 'Say hello' }; }
      }
      // the plane, the bicycle, the auto that came for you, autos waiting at stands
      const dp = Math.hypot(this.plane.x - this.pos.x, this.plane.z - this.pos.z) - 2;
      if (dp < 3 && dp < bestD) { bestD = dp; best = { id: 'plane', kind: 'object', label: 'Board the plane' }; }
      const db = Math.hypot(this.bike.x - this.pos.x, this.bike.z - this.pos.z);
      if (db < 1.9 && !this.indoors && db + 0.1 < bestD) { bestD = db + 0.1; best = { id: 'bike', kind: 'object', label: 'Ride bicycle' }; }
      const ra = this.rides.auto;
      if (ra && this.rides.waiting) {
        const d = Math.hypot(ra.x - this.pos.x, ra.z - this.pos.z) - 1;
        if (d < 3.5 && d < bestD) { bestD = d; best = { id: 'ride_auto', kind: 'object', label: this.rides.boardLabel }; }
      }
      if (!this.rides.active) {
        const v = this.traffic.parkedNear(this.pos.x, this.pos.z, 3.4);
        if (v) {
          const d = Math.hypot(v.x - this.pos.x, v.z - this.pos.z) - 0.8;
          if (d < bestD) { bestD = d; best = { id: 'stand_auto:' + v.id, kind: 'object', label: 'Take an auto' }; }
        }
      }
    }
    if (best?.id !== this.focus?.id || best?.label !== this.focus?.label) {
      this.focus = best;
      this.opts.onEvent({ type: 'focus', target: best });
    }
  }

  private updateZone() {
    let z: Zone = 'town';
    for (const zz of this.world.zones) {
      const b = zz.box;
      if (this.pos.x > b.minX && this.pos.x < b.maxX && this.pos.z > b.minZ && this.pos.z < b.maxZ) { z = zz.zone; break; }
    }
    if (z !== this.zone) { this.zone = z; this.opts.onEvent({ type: 'zone', zone: z }); }
    // A roof hides while the player is under it, and also while it sits between the camera and the player
    // (just outside a door the camera is still above the house and the roof would fill the screen).
    const target = new THREE.Vector3(this.pos.x, this.pos.y + 1.2, this.pos.z);
    let indoors = false;
    for (const r of this.world.roofs) {
      const f = r.userData.footprint as AABB;
      const inside = this.pos.y < 8 && this.pos.x > f.minX - 0.3 && this.pos.x < f.maxX + 0.3 && this.pos.z > f.minZ - 0.3 && this.pos.z < f.maxZ + 0.3;
      let box = r.userData.bounds as THREE.Box3 | undefined;
      if (!box) { const v = r.visible; r.visible = true; box = r.userData.bounds = new THREE.Box3().setFromObject(r).expandByScalar(0.2); r.visible = v; }
      r.visible = !inside && !segmentHitsBox3D(this.camera.position, target, box);
      if (inside) indoors = true;
    }
    if (indoors !== this.indoors) { this.indoors = indoors; this.lastLit = -1; }
    // No cycling indoors: get off at the door.
    if (indoors && this.bikeOn) this.setBikeMounted(false);
  }

  /**
   * Third-person camera behind the player's back. It swings behind the character as they turn (with a little lag),
   * stays where a drag left it until the player moves again, follows the auto during a ride, pulls in to stay
   * inside the building indoors, and does a short establishing move after loading.
   */
  private placeCamera(dt: number, snap = false) {
    const ra = this.rides.locked ? this.rides.auto : null;
    let fx: number, fy: number, fz: number, followYaw: number, wantDist: number, wantPitch: number, k: number;
    if (ra) {
      fx = ra.x; fy = 1.3; fz = ra.z; followYaw = ra.yaw;
      wantDist = 7.2; wantPitch = 0.5; k = 3.2;
      this.camHold = false;
    } else {
      fx = this.pos.x; fy = this.pos.y + 1.45; fz = this.pos.z; followYaw = this.yaw;
      wantDist = this.flying ? Math.max(this.camDist, 14) : this.bikeOn && RIDE_SPEC[this.bike.kind].cam ? Math.max(this.camDist, RIDE_SPEC[this.bike.kind].cam!) : this.camDist; wantPitch = this.camPitch;
      // stick: a softer follow, so pushing sideways curves the path; keys: quick swing behind
      k = this.joyActive ? 2.4 : this.bikeOn ? 3.5 : 5;
      if (this.moving || (this.bikeOn && Math.abs(this.bikeSpeed) > 0.5)) this.camHold = false;
      if (this.dragging) this.camHold = true;
    }
    if (!this.camHold) {
      const want = followYaw + Math.PI;
      this.camYaw += angDiff(want, this.camYaw) * (snap ? 1 : 1 - Math.exp(-k * dt));
      // pitch eases back to the default too
      if (this.moving || ra) this.camPitch += (CAM_PITCH - this.camPitch) * (1 - Math.exp(-1.5 * dt));
    }
    // Indoors: keep the camera inside the building's footprint (no peeking at the void), looking down more if tight.
    if (this.indoors && !ra) {
      const dx = Math.sin(this.camYaw), dz = Math.cos(this.camYaw);
      let room = Infinity;
      for (const r of this.world.roofs) {
        const f = r.userData.footprint as AABB;
        if (fx < f.minX || fx > f.maxX || fz < f.minZ || fz > f.maxZ) continue;
        const tx = dx > 1e-4 ? (f.maxX - 0.25 - fx) / dx : dx < -1e-4 ? (f.minX + 0.25 - fx) / dx : Infinity;
        const tz = dz > 1e-4 ? (f.maxZ - 0.25 - fz) / dz : dz < -1e-4 ? (f.minZ + 0.25 - fz) / dz : Infinity;
        room = Math.min(room, Math.max(0, Math.min(tx, tz)));
      }
      if (room < Infinity) {
        wantPitch = Math.max(wantPitch, 0.5);
        if (room / Math.cos(wantPitch) < 3.2) wantPitch = Math.max(wantPitch, 0.82);
        wantDist = Math.min(wantDist, Math.max(2.6, room / Math.cos(wantPitch)));
      }
    }
    // Establishing move: starts close behind the player and settles over ~1.8 s.
    if (this.introT < 2.2 && !ra) {
      const e = THREE.MathUtils.smootherstep(this.introT / 2.2, 0, 1);
      wantDist = 2.8 + (wantDist - 2.8) * e;
      wantPitch = 0.16 + (wantPitch - 0.16) * e;
    }
    if (snap || !this.camInit) { this.camDistEff = wantDist; this.camPitchEff = wantPitch; }
    else {
      // pull in fast, ease out slowly
      this.camDistEff += (wantDist - this.camDistEff) * (1 - Math.exp(-(wantDist < this.camDistEff ? 10 : 3) * dt));
      this.camPitchEff += (wantPitch - this.camPitchEff) * (1 - Math.exp(-6 * dt));
    }
    // the point the camera looks at glides (no jump when the view hands over from the auto to the player)
    if (snap || !this.camInit) this.camFocus.set(fx, fy, fz);
    else this.camFocus.lerp(this.tmpV.set(fx, fy, fz), 1 - Math.exp(-(ra ? 30 : 14) * dt));
    fx = this.camFocus.x; fy = this.camFocus.y; fz = this.camFocus.z;
    const target = this.camFocus;
    const cp = Math.cos(this.camPitchEff);
    this.camera.position.set(fx + Math.sin(this.camYaw) * cp * this.camDistEff, fy + Math.sin(this.camPitchEff) * this.camDistEff, fz + Math.cos(this.camYaw) * cp * this.camDistEff);
    if (this.camera.position.y < 0.4) this.camera.position.y = 0.4;
    // stay above stair masses and decks (they are solid blocks, not fading walls)
    const top = this.groundAt(this.camera.position.x, this.camera.position.z, Infinity);
    if (top > 0 && this.camera.position.y < top + 0.8) this.camera.position.y = top + 0.8;
    this.camera.lookAt(target);
    if (this.shake > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake; this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.exp(-dt * 7);
    }
    this.camera.updateMatrixWorld();
    this.camInit = true;
  }

  private updateCamera(dt: number) {
    this.placeCamera(dt, !this.camInit);

    // Cut-away interiors, like a dollhouse: a wall between the camera and the player drops to a solid
    // knee-high stub (lintels and things mounted on it are hidden). Nothing turns see-through.
    for (const m of this.cut) { m.visible = true; m.scale.y = 1; m.position.y = m.userData.cutY0; }
    this.cut.clear();
    const cx = this.camera.position.x, cz = this.camera.position.z;
    const px = this.pos.x, pz = this.pos.z;
    for (const m of this.world.kit.fadeables) {
      const b = m.userData.box as AABB | undefined;
      if (!b || !m.userData.wall) continue; // wall decorations follow their wall (below)
      if (segmentHitsBox(cx, cz, px, pz, b, 0.12) || (Math.abs(cx - (b.minX + b.maxX) / 2) < (b.maxX - b.minX) / 2 + 0.6 && Math.abs(cz - (b.minZ + b.maxZ) / 2) < (b.maxZ - b.minZ) / 2 + 0.6)) this.cutWall(m);
    }
    if (!this.decorWalls) {
      const walls = this.world.kit.fadeables.filter((w) => w.userData.wall);
      const near = (a: AABB, b: AABB) => a.minX < b.maxX + 0.3 && a.maxX > b.minX - 0.3 && a.minZ < b.maxZ + 0.3 && a.maxZ > b.minZ - 0.3;
      this.decorWalls = new Map(this.world.kit.fadeables.filter((d) => !d.userData.wall).map((d) => [d, walls.filter((w) => near(d.userData.box, w.userData.box))]));
    }
    for (const [d, ws] of this.decorWalls) if (ws.some((w) => this.cut.has(w))) this.cutWall(d, true);
    // Furniture stays solid. When some of it hides the player, the player is drawn as an outline through it.
    const cam = this.camera.position;
    this.playerHidden = false;
    for (const m of this.world.kit.occluders) {
      if (this.playerHidden) break;
      const b = m.userData.occBox as THREE.Box3;
      if (Math.abs(b.min.x - px) > 16 || Math.abs(b.min.z - pz) > 16) continue;
      for (const h of [1.5, 0.8]) {
        const tx = px - cam.x, ty = this.pos.y + h - cam.y, tz = pz - cam.z;
        const len = Math.hypot(tx, ty, tz);
        this.ray.origin.copy(cam);
        this.ray.direction.set(tx / len, ty / len, tz / len);
        if (this.ray.intersectBox(b, this.hit) && this.hit.distanceTo(cam) < len - 0.35) { this.playerHidden = true; break; }
      }
    }
    this.sun.position.set(this.pos.x - 40, 70, this.pos.z - 30);
    this.sun.target.position.set(this.pos.x, 0, this.pos.z);
  }

  // ---------- Day and night ----------
  getClock() { return { day: this.gameDay, minutes: Math.floor(this.gameMinutes) }; }
  setClock(day: number, minutes: number) {
    this.gameDay = Math.max(1, Math.floor(day));
    this.gameMinutes = ((minutes % 1440) + 1440) % 1440;
    this.lastLit = -1;
  }
  /** Moves time forward; crossing midnight starts the next day. */
  advanceClock(minutes: number) {
    this.gameMinutes += minutes;
    while (this.gameMinutes >= 1440) { this.gameMinutes -= 1440; this.gameDay++; }
  }
  setClockRunning(on: boolean) { this.clockRunning = on; }
  /** 0 at noon-bright daylight, 1 deep night. */
  nightness() {
    const el = Math.sin(((this.gameMinutes - 360) / 1440) * Math.PI * 2);
    return 1 - THREE.MathUtils.smoothstep(el, -0.18, 0.22);
  }

  private applyDaylight() {
    const m = this.gameMinutes;
    if (Math.abs(m - this.lastLit) < 0.25) return;
    this.lastLit = m;
    const ang = ((m - 360) / 1440) * Math.PI * 2; // 0 at sunrise (6:00), PI/2 at noon, PI at sunset (18:00)
    const el = Math.sin(ang);
    const day = THREE.MathUtils.smoothstep(el, -0.18, 0.22);
    const dusk = Math.max(0, 1 - Math.abs(el) / 0.3) * (1 - Math.abs(el) * 0.5);
    const mix = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    const u = this.skyMat.uniforms;
    (u.top.value as THREE.Color).copy(mix('#0a1430', '#3f8fd6', day));
    (u.mid.value as THREE.Color).copy(mix('#1b2a4c', '#a9d4f0', day)).lerp(new THREE.Color('#f0a878'), dusk * 0.55);
    (u.bottom.value as THREE.Color).copy(mix('#26324d', '#ffd9a8', day)).lerp(new THREE.Color('#ff8a4a'), dusk * 0.7);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(mix('#141d33', '#cfe3ef', day)).lerp(new THREE.Color('#e7a982'), dusk * 0.35);
    const lamp = this.indoors ? 1 - day : 0; // warm room lights after dark
    this.hemi.intensity = 0.32 + 0.83 * day + 0.75 * lamp;
    this.hemi.color.copy(mix('#7184c9', '#cfe8ff', day)).lerp(new THREE.Color('#ffe2b8'), lamp * 0.8);
    this.hemi.groundColor.copy(mix('#1d1a24', '#6b5a3a', day)).lerp(new THREE.Color('#8a6a48'), lamp * 0.6);
    this.sun.intensity = 0.28 + 2.32 * day;
    this.sun.color.copy(mix('#9fb4ff', '#fff1d6', day)).lerp(new THREE.Color('#ffae6b'), dusk * 0.6);
    this.fill.intensity = 0.06 + 0.39 * day + 0.35 * lamp;
    this.fill.color.copy(mix('#9fb4ff', '#ffd7b0', Math.max(day, lamp)));
    this.cloudMat.emissiveIntensity = 0.03 + 0.32 * day;
    this.cloudMat.color.copy(mix('#4a5675', '#ffffff', day)).lerp(new THREE.Color('#ffc29a'), dusk * 0.5);
    this.renderer.toneMappingExposure = 0.95 + 0.1 * day;
    // Sun and moon discs on opposite sides of a tilted arc.
    const R = 520;
    this.sunDisc.position.set(-Math.cos(ang) * R, Math.sin(ang) * R * 0.85 + 20, -R * 0.55);
    this.sunDisc.lookAt(0, 0, 0);
    (this.sunDisc.material as THREE.MeshBasicMaterial).color.copy(mix('#ff9a4a', '#fff3cf', Math.min(1, Math.max(0, el * 3))));
    this.sunDisc.visible = el > -0.12;
    this.moonDisc.position.set(Math.cos(ang) * R, -Math.sin(ang) * R * 0.85 + 20, -R * 0.55);
    this.moonDisc.lookAt(0, 0, 0);
    this.moonDisc.visible = el < 0.12;
    (this.stars.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - day * 1.6);
    this.stars.visible = day < 0.6;
    const w = this.world as BuiltWorld & { night?: (f: number) => void };
    w.night?.(1 - day);
  }

  /** Lowers a wall to a knee-high stub, or hides it (lintels above doors, and decorations when asked). */
  private cutWall(m: THREE.Mesh, hide = false) {
    if (m.userData.cutY0 === undefined) {
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox!;
      m.userData.cutY0 = m.position.y;
      m.userData.cutBase = m.position.y + bb.min.y;
      m.userData.cutH = bb.max.y - bb.min.y;
    }
    const base = m.userData.cutBase as number, h = m.userData.cutH as number;
    if (hide || base > 0.05 || h < 0.6) m.visible = false;
    else { m.scale.y = 0.45 / h; m.position.y = base + 0.225; }
    this.cut.add(m);
  }

  private loop = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.t += dt;
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    const t0 = performance.now();
    if (this.readySent) this.introT += dt;
    this.updatePlayer(dt);
    this.player.update(dt, this.t);
    this.updateNpcs(dt);
    this.updateCompanion(dt);
    this.crowd.update(dt, {
      player: this.pos, day: this.gameDay, minutes: this.gameMinutes, camera: this.camera,
      namedNear: (x, z, r) => this.npcs.some((n) => !n.ambient && (n.home.x - x) ** 2 + (n.home.z - z) ** 2 < r * r),
    });
    this.traffic.update(dt, {
      player: this.pos, playerOnRoad: !this.rides.locked, minutes: this.gameMinutes, camera: this.camera,
      personNear: (x, z, r) => this.crowd.personNear(x, z, r),
      honk: (v) => sfx.honk?.(v),
    });
    this.updateFocus();
    this.updateZone();
    this.updateCamera(dt);
    // The town's sound: people talking nearby, the player's own engine.
    this.soundAcc += dt;
    if (this.soundAcc > 0.35) {
      this.soundAcc = 0;
      const k = this.bike.kind;
      ambience({
        people: this.crowd.peopleNear(this.pos.x, this.pos.z, 14) + this.npcs.filter((n) => (n.actor.root.position.x - this.pos.x) ** 2 + (n.actor.root.position.z - this.pos.z) ** 2 < 100).length,
        indoors: this.indoors,
        engine: this.flying ? 'plane' : this.bikeOn && k !== 'normal' ? k : 'none',
        speed: this.flying ? 12 : this.bikeSpeed,
      });
    }
    for (const f of this.world.animated) f(this.t);
    this.clouds.rotation.y += dt * 0.004;
    // During a ride the clock moves with the distance driven instead (about 1 game minute per 100 m).
    if (this.clockRunning && this.inputEnabled && !this.rides.locked) this.advanceClock(dt * Game.MINUTES_PER_SECOND);
    this.applyDaylight();
    nightUniform.value = this.nightness();
    const vs = this.energy < 0.3 ? 0.5 + (0.3 - this.energy) / 0.3 * 0.4 : 0;
    const vm = this.vignette.material as THREE.ShaderMaterial;
    vm.uniforms.uStrength.value += (vs - vm.uniforms.uStrength.value) * Math.min(1, dt * 2);
    this.vignette.visible = vm.uniforms.uStrength.value > 0.01;
    this.frames++;
    if (!this.readySent && this.frames >= 2) { this.readySent = true; this.opts.onEvent({ type: 'ready' }); }
    // While an auto is on its way or waiting for the player, the beam marks the auto, not the destination.
    const comingAuto = this.rides?.ride?.phase === 'coming' ? this.rides.auto : null;
    if (comingAuto) { this.objectiveBeam.visible = true; this.objectiveBeam.position.set(comingAuto.x, 20, comingAuto.z); }
    else if (this.objective) { this.objectiveBeam.visible = true; this.objectiveBeam.position.set(this.objective.x, 20, this.objective.z); }
    else this.objectiveBeam.visible = false;
    if (this.objectiveBeam.visible) {
      const mat = this.objectiveBeam.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(this.t * 3) * 0.06;
    }
    this.cpuMs = this.cpuMs * 0.9 + (performance.now() - t0) * 0.1;
    if (!this.playerHidden) { this.renderer.render(this.scene, this.camera); return; }
    // The player (layer 1) is partly behind furniture: draw the world, then an outline of the player only
    // where the world is in front of them, then the player normally on top.
    const bg = this.scene.background, auto = this.renderer.autoClear;
    this.camera.layers.set(0);
    this.renderer.render(this.scene, this.camera);
    this.scene.background = null; this.renderer.autoClear = false;
    this.camera.layers.set(1);
    this.scene.overrideMaterial = this.silhouette;
    this.renderer.render(this.scene, this.camera);
    this.scene.overrideMaterial = null;
    this.renderer.render(this.scene, this.camera);
    this.camera.layers.enable(0);
    this.scene.background = bg; this.renderer.autoClear = auto;
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.rides.abort();
    this.crowd.dispose();
    this.traffic.dispose();
    this.renderer.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.geometry.dispose(); }
    });
  }
}

/** True when the straight segment from a to b passes through box. */
function segmentHitsBox3D(a: THREE.Vector3, b: THREE.Vector3, box: THREE.Box3) {
  let t0 = 0, t1 = 1;
  for (const k of ['x', 'y', 'z'] as const) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) { if (a[k] < box.min[k] || a[k] > box.max[k]) return false; continue; }
    let lo = (box.min[k] - a[k]) / d, hi = (box.max[k] - a[k]) / d;
    if (lo > hi) [lo, hi] = [hi, lo];
    t0 = Math.max(t0, lo); t1 = Math.min(t1, hi);
    if (t0 > t1) return false;
  }
  return true;
}
