// The Sajag game engine: renders the town, runs the third-person controller, NPCs and interactions.
// React owns all UI; the engine reports focus/interact/zone events and accepts commands.
import * as THREE from 'three';
import { NPCS, type AvatarConfig } from '@sajag/shared';
import { Humanoid, NPC_EXTRAS } from './characters';
import { buildWorld, type BuiltWorld, type Zone } from './world';
import type { AABB } from './builders';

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
const NPC_RADIUS = 0.3;
/** Free space kept around an NPC's standing spot, so arms and bodies don't sink into tables. */
const NPC_CLEARANCE = 0.55;
const UP = new THREE.Vector3(0, 1, 0);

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
  private yaw = 0; // player facing
  private camYaw = Math.PI; // camera orbit angle around player
  private camPitch = 0.42;
  private camDist = 6.5;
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

    this.scene.fog = new THREE.Fog('#cfe3ef', 90, q === 'low' ? 220 : 380);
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
    this.spawnAmbientStudents();

    this.bindInput();
    this.resize();
    this.opts.onEvent({ type: 'ready' });
    this.loop();
  }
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
      const loc = this.world.locations[map[n.id] ?? npc.location];
      if (!loc) continue;
      n.home.set(loc.x, 0, loc.z);
    }
    this.spreadNpcs();
  }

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
  jump() { if (this.pos.y <= 0.001 && this.inputEnabled) this.vel.y = 4.6; }
  interact() {
    if (this.focus && this.inputEnabled) this.opts.onEvent({ type: 'interact', target: this.focus });
  }
  teleport(x: number, z: number, yaw?: number) {
    const p = this.freeSpot(x, z);
    this.pos.set(p.x, 0, p.z);
    this.vel.set(0, 0, 0);
    if (yaw !== undefined) { this.yaw = yaw; this.camYaw = yaw + Math.PI; }
  }
  /** Nearest spot to (x, z) where the player fits without overlapping furniture, walls or people. */
  private freeSpot(x: number, z: number) {
    const r = PLAYER_RADIUS + 0.05;
    const fits = (px: number, pz: number) =>
      this.world.kit.colliders.every((b) => {
        const cx = Math.max(b.minX, Math.min(px, b.maxX)), cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
        return (px - cx) ** 2 + (pz - cz) ** 2 >= r * r;
      }) && this.npcs.every((n) => (n.actor.root.position.x - px) ** 2 + (n.actor.root.position.z - pz) ** 2 >= (r + 0.32) ** 2)
      && (this.dcUnlocked || !(px < -44 && px > -62 && pz > -12 && pz < 4));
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

  setQuality(q: Quality) {
    this.opts.quality = q;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    this.renderer.shadowMap.enabled = q !== 'low';
    this.sun.castShadow = q !== 'low';
    this.scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; });
  }

  // ---------------- Input ----------------
  private onKeyDown = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement)?.closest?.('input,textarea,select')) return;
    if (!this.inputEnabled) return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (k === 'e' || k === 'enter') this.interact();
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
  }

  // ---------------- Simulation ----------------
  private collide(p: THREE.Vector3, r: number, colliders: AABB[]) {
    for (let iter = 0; iter < 2; iter++) {
      for (const b of colliders) {
        if (b.maxY !== undefined && b.maxY < 0.35 && p.y > 0.2) continue; // low objects can be jumped onto/over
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
    let ix = 0, iz = 0;
    if (this.inputEnabled) {
      if (this.keys.has('w') || this.keys.has('arrowup')) iz += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) iz -= 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) ix -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) ix += 1;
      ix += this.joy.x; iz += this.joy.y;
    }
    const len = Math.hypot(ix, iz);
    if (len > 1) { ix /= len; iz /= len; }
    const sprint = this.keys.has('shift') || Math.hypot(this.joy.x, this.joy.y) > 0.95;
    const speed = (sprint ? 6.2 : 3.4) * Math.min(1, len);
    // camera-relative direction: forward = from camera towards player
    const fwd = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
    const move = fwd.multiplyScalar(iz).add(right.multiplyScalar(ix));
    if (move.lengthSq() > 1e-4) {
      move.normalize();
      const targetYaw = Math.atan2(move.x, move.z);
      let d = targetYaw - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * Math.min(1, dt * 12);
    }
    const desired = move.multiplyScalar(speed);
    const accel = this.pos.y > 0.01 ? 4 : 14;
    this.vel.x += (desired.x - this.vel.x) * Math.min(1, dt * accel);
    this.vel.z += (desired.z - this.vel.z) * Math.min(1, dt * accel);
    this.vel.y -= 13 * dt;
    this.pos.addScaledVector(this.vel, dt);
    if (this.pos.y < 0) { this.pos.y = 0; this.vel.y = 0; }
    this.collide(this.pos, PLAYER_RADIUS, this.world.kit.colliders);
    // People are solid too: slide around them instead of walking through.
    for (const n of this.npcs) {
      const q = n.actor.root.position;
      const dx = this.pos.x - q.x, dz = this.pos.z - q.z;
      const min = PLAYER_RADIUS + 0.32;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && this.pos.y < 1.2) {
        const d = Math.sqrt(d2) || 1e-3;
        this.pos.x = q.x + (dx / d) * min;
        this.pos.z = q.z + (dz / d) * min;
      }
    }
    this.collide(this.pos, PLAYER_RADIUS, this.world.kit.colliders);
    // keep inside the world
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -180, 180);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -180, 180);
    // Data Center: children cannot walk in unless a guardian unlocked it this session.
    if (!this.dcUnlocked && this.pos.x < -44 && this.pos.x > -62 && this.pos.z > -12 && this.pos.z < 4) this.pos.x = -43.4;

    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.player.speed = this.pos.y > 0.05 ? 0 : hs;
    this.player.root.position.copy(this.pos);
    this.player.root.rotation.y = this.yaw;
    if (hs > 0.5 && this.pos.y < 0.01) {
      this.stepAcc += dt * hs;
      if (this.stepAcc > 1.15) { this.stepAcc = 0; this.opts.onEvent({ type: 'step' }); }
    }
  }

  private updateNpcs(dt: number) {
    for (const n of this.npcs) {
      const a = n.actor;
      const p = a.root.position;
      const distPlayer = p.distanceTo(this.pos);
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
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    for (const n of this.npcs) {
      if (n.ambient) continue;
      const d = n.actor.root.position.distanceTo(this.pos);
      if (d < 2.4) {
        const dir = new THREE.Vector3().subVectors(n.actor.root.position, this.pos).normalize();
        const score = d - dir.dot(fwd) * 0.8;
        if (score < bestD) { bestD = score; best = { id: n.id, kind: 'npc', label: n.name }; }
      }
    }
    for (const o of this.world.objects) {
      const d = Math.hypot(o.x - this.pos.x, o.z - this.pos.z);
      if (d < o.radius) {
        const score = d + 0.3;
        if (score < bestD) { bestD = score; best = { id: o.id, kind: 'object', label: o.label }; }
      }
    }
    if (best?.id !== this.focus?.id) {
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
      const inside = this.pos.x > f.minX - 0.3 && this.pos.x < f.maxX + 0.3 && this.pos.z > f.minZ - 0.3 && this.pos.z < f.maxZ + 0.3;
      let box = r.userData.bounds as THREE.Box3 | undefined;
      if (!box) { const v = r.visible; r.visible = true; box = r.userData.bounds = new THREE.Box3().setFromObject(r).expandByScalar(0.2); r.visible = v; }
      r.visible = !inside && !segmentHitsBox3D(this.camera.position, target, box);
      if (inside) indoors = true;
    }
    if (indoors !== this.indoors) { this.indoors = indoors; this.lastLit = -1; }
  }

  private updateCamera(dt: number) {
    const target = new THREE.Vector3(this.pos.x, this.pos.y + 1.45, this.pos.z);
    const off = new THREE.Vector3(
      Math.sin(this.camYaw) * Math.cos(this.camPitch),
      Math.sin(this.camPitch),
      Math.cos(this.camYaw) * Math.cos(this.camPitch),
    ).multiplyScalar(this.camDist);
    const desired = target.clone().add(off);
    if (desired.y < 0.4) desired.y = 0.4;
    this.camera.position.lerp(desired, Math.min(1, dt * 10));
    this.camera.lookAt(target);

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
    this.updatePlayer(dt);
    this.player.update(dt, this.t);
    this.updateNpcs(dt);
    this.updateFocus();
    this.updateZone();
    this.updateCamera(dt);
    for (const f of this.world.animated) f(this.t);
    this.clouds.rotation.y += dt * 0.004;
    if (this.clockRunning && this.inputEnabled) this.advanceClock(dt * Game.MINUTES_PER_SECOND);
    this.applyDaylight();
    if (this.objectiveBeam.visible) {
      const mat = this.objectiveBeam.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.16 + Math.sin(this.t * 3) * 0.06;
    }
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
