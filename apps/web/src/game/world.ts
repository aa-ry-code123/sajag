// Builds the whole explorable city (a Palanpur-inspired town, see city/):  Gruham (home), the road, Shri Ram Vidyalaya campus (main block, auditorium,
// playground and the Middle School block), the Data Center, and the town: police station & cyber cell, post office,
// market, Nagar Bank, Mobile Point cyber café, bus stand & railway halt, temple and park.
import { weekSubjects } from '../state/school';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeProps } from './props';
import type { CityData, Seat, Walkway, CrowdSpot, Landmark } from './cityTypes';
import { Cells } from './city/cells';
import { SignAtlas } from './city/atlas';
import { worldUV } from './city/streets';
import { VAV, EXTENT, STANDS, buildGraph, nearestNode } from './city/plan';
import type { Ctx } from './city/ctx';
import { buildLandmarks } from './city/landmarks';
import { buildPlaces } from './city/places';
import { buildStreets } from './city/streets';
import { buildFill } from './city/fill';
import { buildCivic } from './city/civic';
import { buildAirport } from './city/airport';
import { WorldKit, tileTexture, woodTexture, noiseTexture, canvasTexture, type AABB } from './builders';

export type Zone = 'home' | 'school' | 'datacenter' | 'town';

export interface Location { id: string; name: string; x: number; z: number; zone: Zone }
export interface WorldObject { id: string; x: number; z: number; radius: number; label: string; zone: Zone }

export interface BuiltWorld extends CityData {
  kit: WorldKit;
  locations: Record<string, Location>;
  objects: WorldObject[];
  roofs: THREE.Group[];
  zones: { zone: Zone; box: AABB }[];
  dcDoor: { mesh: THREE.Mesh; collider: AABB };
  animated: ((t: number) => void)[];
  computerScreens: { home: THREE.Mesh };
  spawn: THREE.Vector3;
  minimap: { rects: { box: AABB; color: string }[] };
  /** Night lighting: f = 0 full day .. 1 full night (cheap; only updates when f changes by > 0.01). */
  night: (f: number) => void;
  /** Build statistics: triangles written by each city builder (merged cells only). */
  cityStats?: Record<string, number>;
}

const rnd = mulberry32(7);
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function buildWorld(quality: 'low' | 'medium' | 'high', opts: { captureModels?: boolean } = {}): BuiltWorld {
  const k = new WorldKit();
  k.quality = quality;
  k.captureSamples = !!opts.captureModels;
  const roofs: THREE.Group[] = [];
  const objects: WorldObject[] = [];
  const animated: ((t: number) => void)[] = [];
  const mm: { box: AABB; color: string }[] = [];
  const seats: Seat[] = [], walkways: Walkway[] = [], crowdSpots: CrowdSpot[] = [], landmarks: Landmark[] = [];
  const cityLocs: Location[] = [];
  /** Seat helpers: props chair (sitter faces rot + π) and the studentDesk bench (local seats at x 0.4 / 1.2, z 1.0). */
  const seatAt = (room: string, kind: Seat['kind'], x: number, z: number, yaw: number, y = 0.47) => seats.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +Math.atan2(Math.sin(yaw), Math.cos(yaw)).toFixed(3), y, room, kind });

  // ---------- Materials ----------
  const grassTex = noiseTexture('#6f9e4a', '#3f6e2a', 9000, 256); grassTex.repeat.set(80, 80);
  const grass = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
  const asphalt = new THREE.MeshStandardMaterial({ map: noiseTexture('#3b3d44', '#1d1e22', 6000), roughness: 0.95 });
  (asphalt.map as THREE.Texture).repeat.set(60, 2);
  const paving = new THREE.MeshStandardMaterial({ map: tileTexture('#c9b9a0', '#bfae94', 4), roughness: 0.9 });
  (paving.map as THREE.Texture).repeat.set(10, 10);
  const homeFloor = new THREE.MeshStandardMaterial({ map: tileTexture('#e9dfcf', '#dccdb7', 8), roughness: 0.5 });
  (homeFloor.map as THREE.Texture).repeat.set(6, 6);
  const schoolFloor = new THREE.MeshStandardMaterial({ map: tileTexture('#d8d2c4', '#c4bba9', 6), roughness: 0.55 });
  (schoolFloor.map as THREE.Texture).repeat.set(18, 6);
  const woodFloor = new THREE.MeshStandardMaterial({ map: woodTexture('#9c6b3f'), roughness: 0.6 });
  (woodFloor.map as THREE.Texture).repeat.set(4, 4);
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture('#8a5a33'), roughness: 0.6 });
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture('#5b3a22'), roughness: 0.6 });
  const W = {
    homeWall: k.mat('#f3e3c6'), homeAccent: k.mat('#e0a458'), schoolWall: k.mat('#f5ecd9'), schoolBand: k.mat('#c4653a'),
    dcWall: k.mat('#62808b', { rough: 0.6, metal: 0.1 }), white: k.mat('#f4f4f2'), black: k.mat('#1c1c20'),
    roofHome: k.mat('#b5523b'), roofSchool: k.mat('#8f3f2b'), roofDc: k.mat('#24363e', { metal: 0.2, rough: 0.5 }),
    fabricBlue: k.mat('#3d5a99'), fabricRed: k.mat('#b33a3a'), fabricTeal: k.mat('#2f8f83'), fabricMustard: k.mat('#d9a13b'), fabricPink: k.mat('#d46a92'),
    metal: k.mat('#9aa3ad', { metal: 0.7, rough: 0.35 }), steel: k.mat('#c9ced4', { metal: 0.6, rough: 0.3 }),
    screen: k.mat('#7fe7ff', { emissive: '#3fb4d8', emissiveIntensity: 0.9 }), screenOff: k.mat('#101418', { rough: 0.2 }),
    green: k.mat('#3f8f3a'), leaf: k.mat('#4e8f3a'), leafDark: k.mat('#2f6b2b'), trunk: k.mat('#5b3b26'),
    board: k.mat('#22423a'), whiteboard: k.mat('#fbfbf6', { rough: 0.3 }), glass: k.mat('#9fd8ff', { transparent: true, opacity: 0.35, rough: 0.05 }),
    window: k.mat('#a8d4e6', { emissive: '#6aa9c4', emissiveIntensity: 0.25, rough: 0.1 }), gold: k.mat('#e2b84a', { metal: 0.8, rough: 0.3 }),
    teal: k.mat('#45e0c0', { emissive: '#45e0c0', emissiveIntensity: 1.2 }), saffron: k.mat('#ff8a3d'), lamp: k.mat('#fff4d6', { emissive: '#ffd98a', emissiveIntensity: 1.4 }),
    brick: k.mat('#a8573a'), stone: k.mat('#b9b2a5'), red: k.mat('#cc3b30'), track: k.mat('#b7573c'), sand: k.mat('#d9c18f'),
    ceramic: k.mat('#ffffff', { rough: 0.2 }), tileBlue: k.mat('#9cc7d9', { rough: 0.3 }),
  };

  const P = makeProps(k, { W, wood, darkWood, rnd, animated });
  const { bush, tree, banyan, sofa, armchair, chair, desk, bed, bookshelf, poster, plant, bench } = P;

  // ---------- Night glow: dedicated emissive materials (emissive = never vertex-colour merged into the cells) ----------
  const glowMat = (color: string, emissive: string) => new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(emissive), emissiveIntensity: 0.25, roughness: 0.5 });
  const GL = { sign: glowMat('#fff3d0', '#ffd98a'), cyan: glowMat('#c8f7ff', '#3fe0ff'), pink: glowMat('#ffd6ea', '#ff4fa0'), red: glowMat('#ffd6d0', '#ff3b30'), amber: glowMat('#ffe2b0', '#ff9d2e') };
  const pools: [number, number][] = [];
  // ---------- Canvas pictures, signs and building helpers ----------
  const F = (px: number, wt = 700) => `${wt} ${px}px "Baloo 2", system-ui, sans-serif`;
  /** Material from a canvas drawing; lit (MeshStandard) for charts, unlit (glow) for screens and lit signs. */
  function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, glow = false) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!; g.textBaseline = 'middle';
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  }
  /** Write lines of text (shrunk to fit maxW). rows: [text, px, colour]. */
  function write(g: CanvasRenderingContext2D, rows: [string, number, string][], x: number, y: number, maxW: number, align: CanvasTextAlign = 'center') {
    g.textAlign = align; let yy = y;
    for (const [s, px, col] of rows) {
      g.font = F(px); const fit = Math.min(1, maxW / Math.max(1, g.measureText(s).width)); const p2 = Math.floor(px * fit);
      g.font = F(p2); g.fillStyle = col; g.fillText(s, x, yy + px / 2); yy += px * 1.3;
    }
  }
  /** A wall-mounted picture plane (board writing, screens) that hides with its wall when the camera cuts it away. */
  function plane(m: THREE.Material, w: number, h: number, x: number, y: number, z: number, rot: number) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = rot; k.root.add(p);
    const along = Math.abs(Math.sin(rot)) < 0.5;
    k.fadeWithWall(p, along ? { minX: x - w / 2, maxX: x + w / 2, minZ: z - 0.05, maxZ: z + 0.05 } : { minX: x - 0.05, maxX: x + 0.05, minZ: z - w / 2, maxZ: z + w / 2 });
    return p;
  }
  /** Simple chart: coloured header and lines of text on paper. */
  function chart(title: string, rows: string[], bg = '#fbf6e6', head = '#8f3f2b', w = 512, h = 384) {
    return paint(w, h, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.fillStyle = head; g.fillRect(0, 0, w, h * 0.2);
      write(g, [[title, Math.round(h * 0.12), '#fff']], w / 2, h * 0.03, w * 0.92);
      write(g, rows.map((r) => [r, Math.round(h * 0.085), '#2a2a2a'] as [string, number, string]), w / 2, h * 0.26, w * 0.9);
    });
  }

  type Dr = { c: number; w: number; h?: number };
  type Bx = { x1: number; z1: number; x2: number; z2: number };
  type Side = 'n' | 's' | 'w' | 'e';
  /**
   * An enterable building: floor, four walls through k.wall (doors in world coordinates along the wall),
   * optional top band + plinth trim (skipping doorways), a roof with a parapet that hides while you are inside,
   * and a minimap rectangle. North = small z.
   */
  function bld(name: string, b: Bx, h: number, wall: THREE.Material, roofM: THREE.Material, floorM: THREE.Material, doors: Partial<Record<Side, Dr[]>>, mmColor: string, trim?: THREE.Material) {
    const conv = (ds: Dr[] | undefined, s0: number) => (ds ?? []).map((d) => ({ at: d.c - s0, w: d.w, h: d.h }));
    let roof!: THREE.Group;
    k.model(name, 'Building', () => {
      k.floor(b.x1, b.z1, b.x2, b.z2, floorM, 0.04);
      k.wall(b.x1, b.z1, b.x2, b.z1, h, wall, conv(doors.n, b.x1));
      k.wall(b.x1, b.z2, b.x2, b.z2, h, wall, conv(doors.s, b.x1));
      k.wall(b.x1, b.z1, b.x1, b.z2, h, wall, conv(doors.w, b.z1));
      k.wall(b.x2, b.z1, b.x2, b.z2, h, wall, conv(doors.e, b.z1));
      if (trim) for (const side of ['n', 's', 'w', 'e'] as Side[]) {
        const horiz = side === 'n' || side === 's';
        const a0 = (horiz ? b.x1 : b.z1) - 0.17, a1 = (horiz ? b.x2 : b.z2) + 0.17;
        const p0 = side === 'n' ? b.z1 - 0.17 : side === 's' ? b.z2 + 0.1 : side === 'w' ? b.x1 - 0.17 : b.x2 + 0.1;
        const bx = (p: number, q: number, y1: number, y2: number) => horiz ? [p, y1, p0, q, y2, p0 + 0.07] : [p0, y1, p, p0 + 0.07, y2, q];
        const list = [bx(a0, a1, h - 0.45, h - 0.2)];
        let cur = a0;
        for (const d of [...(doors[side] ?? [])].sort((u, v) => u.c - v.c)) { if (d.c - d.w / 2 - cur > 0.05) list.push(bx(cur, d.c - d.w / 2, 0, 0.4)); cur = d.c + d.w / 2; }
        if (a1 - cur > 0.05) list.push(bx(cur, a1, 0, 0.4));
        P.fadeBoxes(list, trim);
      }
      roof = k.roof(b.x1, b.z1, b.x2, b.z2, h, roofM, 0.35);
      for (const [x1, z1, x2, z2] of [[b.x1 - 0.35, b.z1 - 0.35, b.x2 + 0.35, b.z1 - 0.15], [b.x1 - 0.35, b.z2 + 0.15, b.x2 + 0.35, b.z2 + 0.35], [b.x1 - 0.35, b.z1 - 0.35, b.x1 - 0.15, b.z2 + 0.35], [b.x2 + 0.15, b.z1 - 0.35, b.x2 + 0.35, b.z2 + 0.35]]) k.box(x1, h + 0.3, z1, x2, h + 0.7, z2, wall, { parent: roof });
      roofs.push(roof);
    });
    mm.push({ box: { minX: b.x1, maxX: b.x2, minZ: b.z1, maxZ: b.z2 }, color: mmColor });
    return roof;
  }
  const frameM = k.mat('#f9f1df');
  /** Framed windows (glass that glows at night) on one outside face. */
  function wins(b: Bx, side: Side, at: number[], y1 = 1.1, y2 = 2.3, w = 1.6, shutter?: THREE.Material) {
    for (const c of at) {
      if (side === 'n') P.windowDressing(c, b.z1, 'x', -1, y1, y2, w, frameM, shutter, W.window);
      else if (side === 's') P.windowDressing(c, b.z2, 'x', 1, y1, y2, w, frameM, shutter, W.window);
      else if (side === 'w') P.windowDressing(b.x1, c, 'z', -1, y1, y2, w, frameM, shutter, W.window);
      else P.windowDressing(b.x2, c, 'z', 1, y1, y2, w, frameM, shutter, W.window);
    }
  }
  const signBack = k.mat('#3b2a1f');
  /** Shop/office sign on an outside face: text, a backing board and (optionally) a light bar that glows at night. */
  function sign(text: string, b: Bx, side: Side, c: number, y: number, size: number, color: string, bg: string, glow?: THREE.Material, height = 128) {
    const t = k.text(text, { size, color, bg, width: 1024, height });
    const hh = (size * height) / 1024, horiz = side === 'n' || side === 's';
    const out = side === 'n' || side === 'w' ? -1 : 1;
    const base = side === 'n' ? b.z1 : side === 's' ? b.z2 : side === 'w' ? b.x1 : b.x2;
    const at = (d: number) => base + out * d;
    if (horiz) t.position.set(c, y, at(0.2)); else t.position.set(at(0.2), y, c);
    t.rotation.y = side === 'n' ? Math.PI : side === 's' ? 0 : side === 'w' ? -Math.PI / 2 : Math.PI / 2;
    k.root.add(t);
    k.fadeWithWall(t, horiz ? { minX: c - size / 2, maxX: c + size / 2, minZ: at(0.2) - 0.05, maxZ: at(0.2) + 0.05 } : { minX: at(0.2) - 0.05, maxX: at(0.2) + 0.05, minZ: c - size / 2, maxZ: c + size / 2 });
    const slab = (d1: number, d2: number, y1: number, y2: number, ext: number) => {
      const p1 = Math.min(at(d1), at(d2)), p2 = Math.max(at(d1), at(d2));
      return horiz ? [c - size / 2 - ext, y1, p1, c + size / 2 + ext, y2, p2] : [p1, y1, c - size / 2 - ext, p2, y2, c + size / 2 + ext];
    };
    P.fadeBoxes([slab(0.17, 0.19, y - hh / 2 - 0.08, y + hh / 2 + 0.08, 0.08)], signBack);
    if (glow) P.fadeBoxes([slab(0.17, 0.34, y - hh / 2 - 0.17, y - hh / 2 - 0.1, -size * 0.05)], glow);
    return t;
  }
  /** Text plate on a wall (inside or outside), facing rot, that hides with the wall it is mounted on. */
  function plate(text: string, x: number, y: number, z: number, rot: number, size: number, color: string, bg: string, height = 128) {
    const t = k.text(text, { size, color, bg, width: 1024, height });
    t.position.set(x, y, z); t.rotation.y = rot; k.root.add(t);
    const along = Math.abs(Math.sin(rot)) < 0.5;
    k.fadeWithWall(t, along ? { minX: x - size / 2, maxX: x + size / 2, minZ: z - 0.05, maxZ: z + 0.05 } : { minX: x - 0.05, maxX: x + 0.05, minZ: z - size / 2, maxZ: z + size / 2 });
    return t;
  }
  const flat = (x1: number, z1: number, x2: number, z2: number, m: THREE.Material, y = 0.06) => k.box(x1, 0, z1, x2, y, z2, m, { shadow: false });

  // ---------- Ground (with a hole for the Mithi Vav stepwell), distant hills ----------
  const cells = new Cells(quality);
  const atlas = new SignAtlas();
  const groundGeos = [[-600, -600, VAV.pit.x1, 600], [VAV.pit.x2, -600, 600, 600], [VAV.pit.x1, -600, VAV.pit.x2, VAV.pit.z1], [VAV.pit.x1, VAV.pit.z2, VAV.pit.x2, 600]].map(([x1, z1, x2, z2]) => {
    const g = new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0, (z1 + z2) / 2);
    worldUV(g, 7.5); return g;
  });
  grassTex.repeat.set(1, 1);
  const ground = new THREE.Mesh(mergeGeometries(groundGeos, false)!, grass);
  ground.receiveShadow = true; ground.userData.keep = true;
  k.root.add(ground);
  if (quality !== 'low') for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2, r = 420 + rnd() * 60, h = 30 + rnd() * 50;
    P.hill(Math.cos(a) * r, 25 + Math.sin(a) * r, h, 50 + rnd() * 40, k.mat(i % 2 ? '#5f8a56' : '#6d9660', { rough: 1 }));
  }

  // ---------- GRUHAM (home) ----------
  const H = 3;
  k.model('Gruham house (walls, floors, roof)', 'Building', () => {
  k.floor(-11, -8, 11, 8, homeFloor, 0.04);
  k.floor(-11, -8, -4, -2, woodFloor, 0.05);
  k.floor(-4, -8, 3, -2, woodFloor, 0.05);
  const bathFloor = new THREE.MeshStandardMaterial({ map: tileTexture('#cfe3ea', '#b5d1dc', 6), roughness: 0.3 });
  k.floor(8, -8, 11, -2, bathFloor, 0.05);
  // outer walls
  k.wall(-11, -8, 11, -8, H, W.homeWall);
  k.wall(-11, 8, 11, 8, H, W.homeWall, [{ at: 11.5, w: 1.5 }]);
  k.wall(-11, -8, -11, 8, H, W.homeWall);
  k.wall(11, -8, 11, 8, H, W.homeWall);
  // inner walls
  k.wall(-11, -2, 11, -2, H, W.homeWall, [{ at: 3.5, w: 1.2 }, { at: 10.5, w: 1.2 }, { at: 16.5, w: 1.2 }, { at: 20.5, w: 1.1 }]);
  // hall doors: study (x -7.5) and living room (x -2.5); the kitchen opens off the living room, so the
  // TV wall and the kitchen counter stand against solid wall instead of across a doorway
  k.wall(-11, 0, 11, 0, H, W.homeWall, [{ at: 3.5, w: 1.3 }, { at: 8.5, w: 1.4 }]);
  for (const x of [-4, 3, 8]) k.wall(x, -8, x, -2, H, W.homeWall);
  k.wall(-4, 0, -4, 8, H, W.homeWall);
  k.wall(5, 0, 5, 8, H, W.homeWall, [{ at: 4, w: 1.4 }]); // living room ↔ kitchen
  // decorative windows on the outside + accent band
  const frameW = k.mat('#fbf6ea'), shutter = k.mat('#2f8f83');
  for (const [x, w, sh] of [[-8, 1.8, true], [-1.3, 1.6, false], [8, 1.8, true]] as const) {
    k.box(x - w / 2, 1.1, 8.11, x + w / 2, 2.2, 8.16, W.window, { shadow: false, fade: true });
    P.windowDressing(x, 8, 'x', 1, 1.1, 2.2, w, frameW, sh ? shutter : undefined);
  }
  for (const x of [-7.5, -0.5, 5.5]) {
    k.box(x - 0.8, 1.2, -8.16, x + 0.8, 2.2, -8.11, W.window, { shadow: false, fade: true });
    P.windowDressing(x, -8, 'x', -1, 1.2, 2.2, 1.6, frameW, shutter);
  }
  k.box(-11.15, 2.75, 8.08, 11.15, 3.0, 8.18, W.homeAccent, { shadow: false, fade: true });
  k.box(-11.2, 0, 8.08, 11.2, 0.35, 8.25, W.homeAccent, { shadow: false, fade: true });     // plinth band
  // front door: frame and an open leaf swung out onto the porch
  for (const x of [-0.35, 1.25]) k.box(x, 0, 8.1, x + 0.1, 2.4, 8.22, darkWood, { shadow: false, fade: true });
  k.box(-0.35, 2.3, 8.1, 1.35, 2.4, 8.22, darkWood, { shadow: false, fade: true });
  k.box(-0.36, 0.02, 8.25, -0.3, 2.25, 9.3, darkWood);
  k.box(-0.38, 1.0, 9.1, -0.36, 1.1, 9.2, W.gold, { shadow: false });
  const homeRoof = k.roof(-11, -8, 11, 8, H, W.roofHome, 0.6);
  // parapet, Sintex water tank and a solar panel on the roof (hidden with the roof)
  for (const [x1, z1, x2, z2] of [[-11.6, -8.6, 11.6, -8.4], [-11.6, 8.4, 11.6, 8.6], [-11.6, -8.6, -11.4, 8.6], [11.4, -8.6, 11.6, 8.6]]) k.box(x1, H + 0.3, z1, x2, H + 0.75, z2, W.homeWall, { parent: homeRoof });
  k.box(6.6, H + 0.3, -6.4, 9.4, H + 0.5, -3.6, W.stone, { parent: homeRoof });
  k.cyl(8, H + 0.5, -5, 0.75, 0.75, 1.3, W.black, 18, homeRoof);
  k.cyl(8, H + 1.8, -5, 0.3, 0.75, 0.2, W.black, 18, homeRoof);
  const solar = k.box(-8, H + 0.6, -5, -4, H + 0.66, -2.6, k.mat('#1f3f6a', { metal: 0.5, rough: 0.25 }), { parent: homeRoof });
  solar.rotation.x = -0.35;
  for (const x of [-7.8, -4.2]) k.box(x, H + 0.3, -4.8, x + 0.06, H + 0.9, -4.7, W.metal, { parent: homeRoof });
  roofs.push(homeRoof);
  });
  mm.push({ box: { minX: -11, maxX: 11, minZ: -8, maxZ: 8 }, color: '#e0a458' });
  // nameplate + porch + boundary
  const nameplate = k.text('गृहम · GRUHAM', { size: 2.4, color: '#5b2a12', bg: '#f6e7c8' });
  nameplate.position.set(-3.9, 2.25, 8.22); k.root.add(nameplate); k.fadeWithWall(nameplate, { minX: -5.1, maxX: -2.7, minZ: 8.15, maxZ: 8.25 });
  k.box(-1.2, 0, 8, 2.2, 0.15, 10, W.stone, { shadow: false });
  k.box(-1.0, 0, 10, 2.0, 0.08, 10.35, W.stone, { shadow: false });
  // the compound now runs east to x 22 around the courtyard (bicycle gate at x 18..21)
  for (const [x1, x2] of [[-13, -1.5], [2.5, 18], [21, 22]]) k.box(x1, 0, 9.4, x2, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, -12.8, 0.9, 9.6, W.brick, { collide: true });
  k.box(21.8, 0, -10, 22, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, 22, 0.9, -9.8, W.brick, { collide: true });
  for (const x of [17.8, 21.2]) k.box(x - 0.25, 0, 9.25, x + 0.25, 1.4, 9.75, W.brick, { collide: true });
  // tulsi planter
  P.tulsi(-5.7, 9.05);

  // Living room (x -4..5, z 0..8)
  rug(-1.5, 2.2, 3.4, 6.6, '#9b2d3a', '#e0a458');
  sofa(2.9, 6.9, 0, W.fabricTeal, 3.2); // beside the front door, not in front of it
  sofa(-3.1, 4, Math.PI / 2, W.fabricTeal, 2);
  P.coffeeTable(2.2, 4.6);
  // TV unit
  P.tvUnit(0.5, 0.425);
  objects.push({ id: 'tv', x: 0.5, z: 1.6, radius: 1.6, label: 'TV', zone: 'home' });
  // router on a small shelf
  P.router(4.1, 0.45);
  objects.push({ id: 'router', x: 4.1, z: 1.2, radius: 1.2, label: 'Wi-Fi router', zone: 'home' });
  plant(-1.7, 7.4); plant(-3.5, 7.4);
  // jhula (swing)
  P.jhula(3.6, 2.35);
  // Kitchen (x 5..11, z 0..8)
  P.kitchenCounter();
  P.stove(10.7, 2.5);
  P.fridge(5.9, 7.15);
  objects.push({ id: 'fridge', x: 6.2, z: 6.2, radius: 1.1, label: 'Fridge', zone: 'home' });
  P.diningTable(8, 4.1);
  for (const [x, z] of [[7.3, 3.1], [8.7, 3.1], [7.3, 5.1], [8.7, 5.1]]) chair(x, z, z > 4 ? Math.PI : 0, wood);
  P.dabbas(6.35, 0.45);
  // Study (x -11..-4, z 0..8)
  desk(-9, 0.6, 0, wood, false);
  const homeScreen = P.homeComputer(-9, 0.45);
  chair(-9, 1.6, Math.PI, W.black);
  objects.push({ id: 'home_computer', x: -9, z: 1.9, radius: 1.3, label: 'Family computer', zone: 'home' });
  bookshelf(-10.9, 4, Math.PI / 2, 3);
  P.globe(-5, 7.4);
  rug(-9.5, 3, -5.5, 6.5, '#2d4f7a', '#d9a13b');
  // Bedroom (x -11..-4, z -8..-2)
  bed(-9.4, -6.6, W.fabricBlue);
  desk(-5, -7.6, 0, wood);
  P.wardrobe(-10.6, -2.8);
  poster(-7.5, 2, -7.88, '#ff8a3d', 'CRICKET');
  objects.push({ id: 'bed', x: -8.6, z: -5.2, radius: 1.4, label: 'Your bed', zone: 'home' });
  // Didi's room (x -4..3)
  bed(-2.6, -6.6, W.fabricPink);
  P.dressingTable(2.25, -7.53);
  P.ringLight(0.5, -3);
  P.beanbag(1.6, -4.4);
  poster(-0.5, 2, -7.88, '#7e57c2', 'DREAM');
  // Dadaji's room (x 3..8)
  bed(4.6, -6.6, k.mat('#f5f0e1'));
  armchair(7, -3.4, Math.PI);
  P.radioCabinet(7.675, -7.25);
  plant(3.5, -2.6);
  // Bathroom
  P.washbasin(10.55, -7.55);
  P.bucket(9.3, -7.4);

  // ---------- Data Center (x -62..-44, z -12..4) ----------
  const DCH = 4.2;
  k.model('Data Center building', 'Building', () => {
  k.floor(-62, -12, -44, 4, new THREE.MeshStandardMaterial({ color: '#202a30', roughness: 0.3, metalness: 0.4 }), 0.05);
  k.wall(-62, -12, -44, -12, DCH, W.dcWall);
  k.wall(-62, 4, -44, 4, DCH, W.dcWall);
  k.wall(-62, -12, -62, 4, DCH, W.dcWall);
  k.wall(-44, -12, -44, 4, DCH, W.dcWall, [{ at: 8, w: 2.2, h: 2.8 }]);
  // glowing strips
  for (const z of [-12.12, 4.12]) k.box(-62, 3.6, z - 0.03, -44, 3.7, z + 0.03, W.teal, { shadow: false, fade: true });
  k.box(-43.86, 3.6, -12, -43.8, 3.7, 4, W.teal, { shadow: false, fade: true });
  // vertical light pilasters on the entrance facade
  for (const z of [-11.6, -8.4, -6.4, -1.6, 0.4, 3.6]) k.box(-43.88, 0.2, z - 0.08, -43.82, 3.5, z + 0.08, W.teal, { shadow: false, fade: true });
  // plinth and corner columns
  const dcTrim = k.mat('#3e5862', { rough: 0.5, metal: 0.2 });
  for (const [x1, z1, x2, z2] of [[-62.15, -12.15, -43.85, -11.9], [-62.15, 3.9, -43.85, 4.15], [-62.15, -12.15, -61.9, 4.15]]) k.box(x1, 0, z1, x2, 0.45, z2, dcTrim, { shadow: false, fade: true });
  for (const [x1, x2] of [[-12.15, -5.2], [-2.8, 4.15]]) k.box(-44.15, 0, x1, -43.85, 0.45, x2, dcTrim, { shadow: false, fade: true });
  for (const x of [-62, -44]) for (const z of [-12, 4]) k.box(x - 0.25, 0, z - 0.25, x + 0.25, DCH + 0.1, z + 0.25, dcTrim, { fade: true });
  const dcRoof = k.roof(-62, -12, -44, 4, DCH, W.roofDc, 0.3);
  const acM = k.mat('#c9ced4', { metal: 0.4, rough: 0.4 });
  for (let i = 0; i < 3; i++) {
    k.box(-59 + i * 4, DCH + 0.3, -9, -56.6 + i * 4, DCH + 1.4, -7.2, acM, { parent: dcRoof });
    k.cyl(-57.8 + i * 4, DCH + 1.4, -8.1, 0.7, 0.7, 0.06, W.black, 18, dcRoof);
  }
  for (let i = 0; i < 4; i++) k.cyl(-60 + i * 3.5, DCH + 0.3, 1.5, 0.25, 0.25, 0.7, W.metal, 12, dcRoof);   // exhaust vents
  k.cyl(-48, DCH + 0.3, -9, 0.08, 0.12, 1.2, W.metal, 10, dcRoof);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), W.white);
  dish.position.set(-48, DCH + 1.5, -9); dish.rotation.set(-0.9, 0, 0.3); dcRoof.add(dish);
  roofs.push(dcRoof);
  });
  const dcDoorMesh = P.dcDoor(-44.01, -4);
  const dcCollider: AABB = { minX: -44.3, maxX: -43.7, minZ: -5.1, maxZ: -2.9 };
  P.keypad(-43.8, -5.8);
  objects.push({ id: 'dc_door', x: -42.8, z: -4, radius: 1.8, label: 'Data Center door', zone: 'datacenter' });
  // CCTV cameras over the entrance
  for (const z of [-7, -1]) {
    k.box(-43.9, 3.0, z - 0.05, -43.55, 3.08, z + 0.05, W.white, { shadow: false, fade: true });
    k.box(-43.75, 2.85, z - 0.1, -43.35, 3.0, z + 0.1, W.white, { shadow: false, fade: true });
    k.box(-43.36, 2.89, z - 0.06, -43.34, 2.96, z + 0.06, W.black, { shadow: false, fade: true });
  }
  const dcSign = k.text('DATA CENTER · AUTHORISED GUARDIANS ONLY', { size: 7, color: '#45e0c0', bg: '#0b1a20', width: 1024, height: 96 });
  dcSign.position.set(-43.8, 3.3, -4); dcSign.rotation.y = Math.PI / 2; k.root.add(dcSign);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const x = -59 + i * 2.2, z = -9 + r * 4.4;
    P.serverRack(x, z, i + r);
  }
  P.guardianConsole(-46.65, 0);
  objects.push({ id: 'dc_console', x: -45.2, z: 0, radius: 1.6, label: 'Guardian console', zone: 'datacenter' });
  mm.push({ box: { minX: -62, maxX: -44, minZ: -12, maxZ: 4 }, color: '#2a6f73' });
  // path from home to Data Center
  k.box(-44, 0, -4.8, -13, 0.06, -3.2, W.stone, { shadow: false });
  // fence
  P.fence(-40, -16, 8, -5.5, -2.5);

  // ---------- SHRI RAM VIDYALAYA ----------
  const SH = 3.6;
  // boundary wall with gate
  k.box(-46, 0, 19.8, -3.5, 1.4, 20.2, W.schoolBand, { collide: true });
  k.box(3.5, 0, 19.8, 46, 1.4, 20.2, W.schoolBand, { collide: true });
  k.box(-46, 0, 134, 46, 1.4, 134.4, W.schoolBand, { collide: true });
  k.box(-46.2, 0, 20, -45.8, 1.4, 134, W.schoolBand, { collide: true });
  k.box(45.8, 0, 20, 46.2, 1.4, 106, W.schoolBand, { collide: true });
  k.box(45.8, 0, 116, 46.2, 1.4, 134, W.schoolBand, { collide: true });
  for (const z of [105.6, 116]) { k.box(45.6, 0, z, 46.4, 2.2, z + 0.4, W.schoolBand, { collide: true }); k.box(45.55, 2.2, z - 0.05, 46.45, 2.35, z + 0.45, k.mat('#e8c9a8')); } // service gate pillars
  P.gateArch();
  const gateSign = k.text('श्री राम विद्यालय · SHRI RAM VIDYALAYA', { size: 7.2, color: '#fff4d6', bg: '#8f3f2b', width: 1024, height: 96 });
  gateSign.position.set(0, 4.5, 19.68); gateSign.rotation.y = Math.PI; k.root.add(gateSign);
  const gateSign2 = gateSign.clone(); gateSign2.position.z = 20.32; gateSign2.rotation.y = 0; k.root.add(gateSign2);
  k.floor(-46, 20, 46, 100, paving, 0.02);
  k.floor(-3, 20, 3, 24, W.stone, 0.035);
  // flagpole + lawn patches
  P.flagpole(7, 22.2);
  for (const x of [-20, 20]) { P.lawn(x); for (let i = 0; i < 4; i++) bush(x - 7 + i * 4.6, 0.08, 22, 0.6); }

  // Main block x -36..36, z 24..46
  k.model('School main block', 'Building', () => {
  k.floor(-36, 24, 36, 46, schoolFloor, 0.04);
  k.wall(-36, 24, 36, 24, SH, W.schoolWall, [{ at: 36, w: 2.6 }]);
  k.wall(-36, 46, 36, 46, SH, W.schoolWall, [{ at: 36, w: 6 }]);
  k.wall(-36, 24, -36, 46, SH, W.schoolWall, [{ at: 9.5, w: 2.6 }]);
  k.wall(36, 24, 36, 46, SH, W.schoolWall, [{ at: 9.5, w: 2.6 }]);
  k.wall(-36, 32, 36, 32, SH, W.schoolWall, [{ at: 7, w: 1.6 }, { at: 21, w: 1.6 }, { at: 36, w: 3.2 }, { at: 51, w: 1.6 }, { at: 65, w: 1.6 }]);
  k.wall(-36, 35, 36, 35, SH, W.schoolWall, [{ at: 7, w: 1.6 }, { at: 21, w: 1.6 }, { at: 36, w: 16 }, { at: 51, w: 1.6 }, { at: 65, w: 1.6 }]);
  for (const x of [-22, -8, 8, 22]) k.wall(x, 24, x, 32, SH, W.schoolWall);
  for (const x of [-22, -8, 8]) k.wall(x, 35, x, 46, SH, W.schoolWall);
  k.box(-36.1, 3.0, 23.85, 36.1, 3.3, 23.95, W.schoolBand, { shadow: false, fade: true });
  const sFrame = k.mat('#f9f1df');
  for (let x = -33; x <= 33; x += 6) if (Math.abs(x) > 3) {
    k.box(x - 1, 1.1, 23.84, x + 1, 2.4, 23.89, W.window, { shadow: false, fade: true });
    P.windowDressing(x, 24, 'x', -1, 1.1, 2.4, 2, sFrame);
    P.fadeBoxes([1, 2, 3].map((b) => [x - 1 + b * 0.5 - 0.015, 1.1, 23.82, x - 1 + b * 0.5 + 0.015, 2.4, 23.84]), W.black); // window grille
  }
  for (let x = -36; x <= 36; x += 6) if (Math.abs(x) > 3.5) P.fadeBoxes([[x - 0.18, 0, 23.7, x + 0.18, 3.0, 23.9]], W.schoolBand); // pilasters
  k.box(-36.1, 0, 23.75, 36.1, 0.4, 23.9, k.mat('#a8573a'), { shadow: false, fade: true }); // plinth
  // east and west side windows
  for (const [x, out] of [[-36, -1], [36, 1]] as const) for (const z of [28, 41]) {
    k.box(x + out * 0.11 - 0.025, 1.1, z - 1, x + out * 0.11 + 0.025, 2.4, z + 1, W.window, { shadow: false, fade: true });
    P.windowDressing(x, z, 'z', out, 1.1, 2.4, 2, sFrame);
  }
  const schoolRoof = k.roof(-36, 24, 36, 46, SH, W.roofSchool, 0.8);
  for (const [x1, z1, x2, z2] of [[-36.8, 23.2, 36.8, 23.4], [-36.8, 46.6, 36.8, 46.8], [-36.8, 23.2, -36.6, 46.8], [36.6, 23.2, 36.8, 46.8]]) k.box(x1, SH + 0.3, z1, x2, SH + 0.8, z2, W.schoolWall, { parent: schoolRoof });
  k.cyl(28, SH + 0.3, 40, 1.0, 1.0, 1.5, W.black, 18, schoolRoof); k.cyl(31, SH + 0.3, 40, 1.0, 1.0, 1.5, W.black, 18, schoolRoof); // water tanks
  roofs.push(schoolRoof);
  // entrance portico with columns and steps
  for (const x of [-1.9, 1.9]) { k.cyl(x, 0, 22.6, 0.2, 0.24, 3.4, W.schoolWall, 16); k.box(x - 0.3, 0, 22.3, x + 0.3, 0.25, 22.9, W.stone); k.collide(x - 0.25, 22.35, x + 0.25, 22.85); }
  k.box(-2.4, 3.4, 22.1, 2.4, 3.65, 23.9, W.schoolBand, { fade: true });
  k.box(-2.5, 3.65, 22.0, 2.5, 3.75, 23.95, k.mat('#e8c9a8'), { fade: true });
  k.box(-1.8, 0, 23.3, 1.8, 0.1, 23.9, W.stone, { shadow: false });
  });
  mm.push({ box: { minX: -36, maxX: 36, minZ: 24, maxZ: 46 }, color: '#d9a27a' });
  const schoolSign = k.text('Shri Ram Vidyalaya · Est. 1987', { size: 6, color: '#8f3f2b', bg: '#f5ecd9', width: 1024, height: 128 });
  schoolSign.position.set(0, 3.0, 23.8); schoolSign.rotation.y = Math.PI; k.root.add(schoolSign);

  // Reception (-8..8, 24..32): the counter stands along the east side, so the way from the entrance (x 0, z 24)
  // to the corridor door (x 0, z 32) stays open; Mr. Deshmukh works behind it.
  P.receptionDesk(5, 27.2, -Math.PI / 2, 4);
  chair(6.5, 28.2, Math.PI / 2, W.black);
  sofa(-6.5, 25.2, 0, W.fabricRed, 2.4);
  plant(7.3, 24.7); plant(-7.3, 31.3);
  P.noticeBoard(6.4, 31.8);
  objects.push({ id: 'notice_board', x: 6.4, z: 30.8, radius: 1.4, label: 'Notice board', zone: 'school' });
  const emblem = k.text('ज्ञानं परमं बलम्', { size: 3, color: '#8f3f2b', bg: '#f5ecd9' }); emblem.position.set(0, 2.5, 31.88); emblem.rotation.y = Math.PI; k.root.add(emblem);

  // Computer lab (-36..-22, 24..32): workstations along the north and south walls, a 3 m central aisle,
  // the teacher's desk in front of the whiteboard (west wall). Every monitor shows the same lit desktop texture.
  P.board('Whiteboard', [-35.85, 28.25], 4.5, 'z', 1);
  P.teacherDesk(-33.6, 28.2);
  chair(-35.25, 28.2, -Math.PI / 2, W.black);
  for (const x of [-30, -26.9, -23.8]) { P.labStation(x, 24.55, 0); for (const s of [-0.75, 0.75]) { chair(x + s, 25.75, 0, W.fabricBlue); seatAt('computer_lab', 'class', x + s, 25.75, Math.PI); } }
  for (const x of [-32.2, -26.2]) { P.labStation(x, 31.45, Math.PI); for (const s of [-0.75, 0.75]) { chair(x + s, 30.25, Math.PI, W.fabricBlue); seatAt('computer_lab', 'class', x + s, 30.25, 0); } }
  P.serverCabinet(-23, 28.6);
  objects.push({ id: 'lab_computer', x: -30.75, z: 25.9, radius: 1.3, label: 'Lab computer', zone: 'school' });
  // Library (-22..-8, 24..32)
  for (let i = 0; i < 4; i++) bookshelf(-20.8 + i * 3.4, 24.35, 0, 2.8);
  for (let i = 0; i < 2; i++) { P.readingTable(-17 + i * 6, 29.25); for (const dx of [-1, 1]) { chair(-17 + i * 6 + dx, 28.2, Math.PI, W.fabricTeal); seatAt('library', 'class', -17 + i * 6 + dx, 28.2, 0); chair(-17 + i * 6 + dx, 30.3, 0, W.fabricTeal); seatAt('library', 'class', -17 + i * 6 + dx, 30.3, Math.PI); } }
  for (let i = 0; i < 3; i++) bookshelf(-21.85, 26 + i * 2, Math.PI / 2, 1.6);
  objects.push({ id: 'library_shelf', x: -15, z: 25.6, radius: 1.5, label: 'Prahari notebook shelf', zone: 'school' });
  // Teachers' room (8..22, 24..32)
  P.staffTable(15, 28.2);
  for (let i = 0; i < 4; i++) { chair(11.8 + i * 2, 26.4, 0, W.fabricBlue); chair(11.8 + i * 2, 30, Math.PI, W.fabricBlue); seatAt('teachers_room', 'waiting', 11.8 + i * 2, 26.4, Math.PI); seatAt('teachers_room', 'waiting', 11.8 + i * 2, 30, 0); }
  P.almirah(21.45, 25.4);
  P.waterCooler(9, 31.55);
  // Science lab (22..36, 24..32)
  for (let r = 0; r < 2; r++) {
    const z = 25.6 + r * 3.2;
    P.scienceBench(z);
    for (let i = 0; i < 6; i++) { const x = 25 + i * 1.6; k.model('Lab stool', 'School furniture', () => { k.cyl(x, 0, z + 1.7, 0.16, 0.2, 0.6, W.metal, 10); k.cyl(x, 0.6, z + 1.7, 0.2, 0.2, 0.06, k.mat('#2f6f8f'), 12); }); seatAt('science_lab', 'class', x, z + 1.7, Math.PI, 0.66); }
  }
  const periodic = k.text('H He Li Be B C N O F Ne', { size: 4, color: '#22423a', bg: '#e8f4ef' }); periodic.position.set(29, 2.4, 31.88); periodic.rotation.y = Math.PI; k.root.add(periodic);
  // the teacher's corner by the west wall: whiteboard with today's experiments, demonstration trolley
  P.board('Whiteboard', [22.15, 28], 4.2, 'z', 1);
  plane(paint(1024, 400, (g, w, h) => {
    g.fillStyle = '#fbfbf6'; g.fillRect(0, 0, w, h);
    write(g, [['Acids & Bases · अम्ल और क्षार', 46, '#1d3a8a']], w / 2, 14, w * 0.9);
    for (const [x, c, t] of [[150, '#e84a5f', 'Acid: blue → red'], [500, '#3d7fd8', 'Base: red → blue'], [850, '#7bdc5b', 'Neutral: no change']] as const) {
      g.fillStyle = c; g.fillRect(x - 40, 110, 80, 150); g.fillStyle = '#333'; g.font = F(30); g.textAlign = 'center'; g.fillText(t, x, 300);
    }
    write(g, [['Lemon juice · Soap water · Salt water', 32, '#555']], w / 2, 340, w * 0.9);
  }), 4.0, 1.5, 22.18, 1.8, 28, Math.PI / 2);
  k.model('Demonstration trolley', 'School furniture', () => {
    k.box(22.4, 0.8, 25.2, 23.2, 0.85, 26.4, k.mat('#2e3b3f')); k.box(22.45, 0.1, 25.25, 23.15, 0.14, 26.35, W.metal);
    for (const [x, z] of [[22.45, 25.25], [23.15, 25.25], [22.45, 26.35], [23.15, 26.35]]) k.box(x - 0.03, 0, z - 0.03, x + 0.03, 0.8, z + 0.03, W.metal);
    k.cyl(22.8, 0.85, 25.6, 0.07, 0.07, 0.2, W.glass, 10); k.cyl(22.8, 0.85, 26, 0.05, 0.06, 0.3, k.mat('#3dd6ff', { transparent: true, opacity: 0.8 }), 10);
    k.colliders.push({ minX: 22.4, maxX: 23.2, minZ: 25.2, maxZ: 26.4, maxY: 0.85 });
  });
  P.almirah(35.45, 26.2);
  P.framedArt(35.88, 1.7, 29.6, -Math.PI / 2, 1.4, 1.6, chart('Lab safety', ['Goggles on', 'Never taste', 'Wash hands', 'Tell the teacher'], '#fbf6e6', '#cc3b30', 360, 420));
  k.model('Fire extinguisher', 'School furniture', () => { k.cyl(35.7, 0, 31.4, 0.11, 0.11, 0.55, W.red, 10); k.box(35.66, 0.55, 31.36, 35.74, 0.66, 31.44, W.black); });
  // Classrooms (-36..-22 and -22..-8, 35..46)
  for (const [x0, label] of [[-36, '8 A'], [-22, '8 B']] as const) {
    P.board('Blackboard', [x0 + 0.125, 40.5], 7, 'z', 1);
    P.board('Blackboard', [x0 + 7, 45.875], 13.8, 'x', -1);
    const cl = k.text(label, { size: 1.4, color: '#fff', bg: '#c4653a' }); cl.position.set(x0 + 7, 3.1, 35.12); k.root.add(cl);
    P.teacherDesk(x0 + 2.5, 44);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const dx = x0 + 3.4 + c * 2.6, dz = 37.2 + r * 2;
      P.studentDesk(dx, dz, rnd() < 0.3);
      for (const a of [0.4, 1.2]) seatAt(label === '8 A' ? 'classroom_a' : 'classroom_b', 'class', dx + a, dz + 1.0, Math.PI, 0.46);
    }
  }
  // Corridor / atrium (-8..8, 35..46): lockers, trophies, benches
  for (let i = 0; i < 6; i++) P.locker(-7.5, 36.425 + i * 0.9, ['#3d5a99', '#2f8f83'][i % 2], i + 1);
  P.trophyCabinet(6.8, 37);
  P.corridorBench(0, 44.3); for (const x of [-2.2, -0.8, 0.8, 2.2]) seatAt('corridor', 'bench', x, 44.3, Math.PI, 0.46);
  // Cafeteria (8..36, 35..46)
  P.canteenCounter(32.9, 36.6);
  P.qrStand(35.45, 36.85);
  const menu = k.text('Samosa ₹15 · Chai ₹10 · Poha ₹25', { size: 5, color: '#fff4d6', bg: '#22423a', width: 1024, height: 128 }); menu.position.set(32.8, 2.6, 45.85); menu.rotation.y = Math.PI; k.root.add(menu);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = 11 + c * 6, z = 38.4 + r * 4;
    P.canteenTable(x, z);
    for (const a of [0.6, 1.8, 3.0]) { seatAt('cafeteria', 'canteen', x + a, z - 0.5, 0, 0.45); seatAt('cafeteria', 'canteen', x + a, z + 1.7, Math.PI, 0.45); }
  }

  // Auditorium (-40..-16, 54..74)
  k.model('Auditorium building', 'Building', () => {
  k.floor(-40, 54, -16, 74, woodFloor, 0.05);
  k.wall(-40, 54, -16, 54, 6, W.schoolWall);
  k.wall(-40, 74, -16, 74, 6, W.schoolWall);
  k.wall(-40, 54, -40, 74, 6, W.schoolWall);
  k.wall(-16, 54, -16, 74, 6, W.schoolWall, [{ at: 10, w: 3 }]);
  roofs.push(k.roof(-40, 54, -16, 74, 6, W.roofSchool, 0.5));
  const aFrame = k.mat('#f9f1df');
  for (const z of [57.5, 70.5]) P.windowDressing(-16, z, 'z', 1, 1.6, 4.2, 2.4, aFrame, undefined, W.window);
  for (const x of [-34, -22]) for (const z of [54, 74]) P.windowDressing(x, z, 'x', z > 60 ? 1 : -1, 1.6, 4.2, 2.4, aFrame, undefined, W.window);
  k.box(-15.9, 5.4, 54, -15.8, 5.8, 74, W.schoolBand, { shadow: false, fade: true });    // trim band
  k.box(-16, 3.2, 61.6, -14.6, 3.38, 66.4, W.schoolBand);                                // entrance canopy
  for (const z of [61.8, 66.2]) k.box(-14.75, 0, z - 0.07, -14.6, 3.2, z + 0.07, W.metal);
  k.box(-15.9, 0, 62.4, -14.9, 0.12, 65.6, W.stone, { shadow: false });
  });
  P.stage();
  const banner = k.text('ANNUAL DAY · वार्षिकोत्सव', { size: 9, color: '#fff4d6', bg: '#8b1e2d', width: 1024, height: 128 }); banner.position.set(-39.5, 4.6, 64); banner.rotation.y = Math.PI / 2; k.root.add(banner);
  // Exam hall: the auditorium floor is set out with single exam desks (one pupil each, a gap all round) facing the
  // stage, where the invigilator stands. The middle row (z 65) stays clear as the aisle.
  k.model('Exam desks', 'School furniture', () => {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
      if (c === 4) continue;
      const x = -30 + r * 2.3, z = 57 + c * 2, dx = x - 0.62;
      k.box(dx - 0.24, 0.7, z - 0.32, dx + 0.24, 0.75, z + 0.32, wood);                       // top
      for (const s of [-1, 1]) k.box(dx - 0.22, 0, z + s * 0.29 - 0.025, dx + 0.22, 0.7, z + s * 0.29 + 0.025, darkWood); // side frames
      k.box(dx - 0.2, 0.55, z - 0.27, dx + 0.2, 0.57, z + 0.27, darkWood);                     // book shelf
      k.box(dx - 0.1, 0.75, z - 0.12, dx + 0.12, 0.752, z + 0.15, W.white, { shadow: false });  // answer sheet
      k.colliders.push({ minX: dx - 0.24, maxX: dx + 0.24, minZ: z - 0.32, maxZ: z + 0.32, maxY: 0.75 });
    }
  });
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { if (c === 4) continue; chair(-30 + r * 2.3, 57 + c * 2, Math.PI / 2, W.fabricRed); seats.push({ x: -30 + r * 2.3, z: 57 + c * 2, yaw: -Math.PI / 2, y: 0.47, room: 'exam_hall', kind: 'class' }); }
  P.framedArt(-16.12, 2.2, 58, -Math.PI / 2, 2.2, 1.4, chart('Exam rules · परीक्षा नियम', ['No phones or notes', 'Write your roll no.', 'Eyes on your own paper', 'Raise hand to ask'], '#fbf6e6', '#8f3f2b'));
  P.wallClock(-16.12, 3.6, 69, -Math.PI / 2);
  mm.push({ box: { minX: -40, maxX: -16, minZ: 54, maxZ: 74 }, color: '#c98a6a' });
  const audSign = k.text('Auditorium', { size: 3, color: '#fff', bg: '#8f3f2b' }); audSign.position.set(-15.85, 4.4, 64); audSign.rotation.y = Math.PI / 2; k.root.add(audSign);

  // Garden (-40..-16, 78..96)
  k.box(-40, 0, 78, -16, 0.06, 96, W.green, { shadow: false });
  k.box(-29, 0, 78, -27, 0.08, 96, W.sand, { shadow: false });
  P.fountain(-28, 87);
  for (const [x, z] of [[-35, 81], [-21, 81], [-35, 93], [-21, 93]]) P.flowerBed(x, z);
  for (const z of [84, 90]) { bench(-24.5, z, Math.PI / 2); for (const a of [-0.5, 0.5]) seatAt('garden', 'bench', -24.45, z + a, -Math.PI / 2, 0.47); }
  tree(-38, 89, 1.2); tree(-18, 85, 1.0); tree(-33, 96, 0.9);
  mm.push({ box: { minX: -40, maxX: -16, minZ: 78, maxZ: 96 }, color: '#4f8f3f' });

  // Playground (-6..40, 52..96)
  k.box(-6, 0, 52, 40, 0.05, 96, k.mat('#7cab55', { rough: 1 }), { shadow: false });
  const trackGeo = new THREE.RingGeometry(14, 17, 48, 1);
  const trackM = new THREE.Mesh(trackGeo, W.track); trackM.rotation.x = -Math.PI / 2; trackM.scale.set(1, 1.35, 1); trackM.position.set(17, 0.07, 74); trackM.receiveShadow = true; trackM.userData.dynamic = true; k.root.add(trackM);
  P.goalpost(56, 0); P.goalpost(92, Math.PI);
  P.hoop(36, 74);
  mm.push({ box: { minX: -6, maxX: 40, minZ: 52, maxZ: 96 }, color: '#86b562' });

  // ---------- School extension: Middle School block (x -36..36, z 104..126) with a veranda on its north side ----------
  const paving2 = paving.clone(); paving2.map = (paving.map as THREE.Texture).clone(); paving2.map.repeat.set(10, 4); paving2.map.needsUpdate = true;
  k.floor(-46, 100, 46, 134, paving2, 0.02);
  const schoolFloor2 = schoolFloor.clone(); schoolFloor2.map = (schoolFloor.map as THREE.Texture).clone(); schoolFloor2.map.repeat.set(18, 6); schoolFloor2.map.needsUpdate = true;
  const MB: Bx = { x1: -36, z1: 104, x2: 36, z2: 126 };
  k.model('Middle School block', 'Building', () => {
    k.floor(-36, 104, 36, 126, schoolFloor2, 0.04);
    k.box(-36.6, 0, 100.4, 36.6, 0.1, 104, k.mat('#cfc4ae'), { shadow: false });          // veranda floor
    k.box(-36.6, 0, 100.3, 36.6, 0.06, 100.45, W.schoolBand, { shadow: false });           // veranda edge
    // doors from the veranda: principal (-29), Class 7 B (-19 and -1), maths (5), art (27)
    k.wall(-36, 104, 36, 104, SH, W.schoolWall, [{ at: 7, w: 1.6 }, { at: 17, w: 1.6 }, { at: 35, w: 1.6 }, { at: 41, w: 1.6 }, { at: 63, w: 1.6 }]);
    k.wall(-36, 126, 36, 126, SH, W.schoolWall);
    k.wall(-36, 104, -36, 126, SH, W.schoolWall);
    k.wall(36, 104, 36, 126, SH, W.schoolWall);
    for (const x of [-22, 2, 18]) k.wall(x, 104, x, 126, SH, W.schoolWall);
    for (let x = -36; x <= 36; x += 6) {
      k.cyl(x, 0.1, 100.9, 0.18, 0.22, SH - 0.1, W.schoolWall, 14);
      k.box(x - 0.28, 0.1, 100.62, x + 0.28, 0.32, 101.18, W.schoolBand);
      k.collide(x - 0.24, 100.66, x + 0.24, 101.14);
    }
    wins(MB, 'n', [-33, -25.5, -14, -8, 10.5, 14.5, 22, 32], 1.1, 2.3, 1.6);
    wins(MB, 's', [-32, -26, -19, -11, -3, 6, 14, 22, 31], 1.1, 2.4, 2);
    wins(MB, 'w', [109, 121], 1.1, 2.4, 2); wins(MB, 'e', [109, 121], 1.1, 2.4, 2);
    P.fadeBoxes([[-36.1, 3.0, 126.1, 36.1, 3.3, 126.17], [-36.1, 0, 126.1, 36.1, 0.4, 126.2]], W.schoolBand);
    const r = k.roof(-36, 100.4, 36, 126, SH, W.roofSchool, 0.6);
    for (const [x1, z1, x2, z2] of [[-36.6, 99.8, 36.6, 100.0], [-36.6, 126.4, 36.6, 126.6], [-36.6, 99.8, -36.4, 126.6], [36.4, 99.8, 36.6, 126.6]]) k.box(x1, SH + 0.3, z1, x2, SH + 0.8, z2, W.schoolWall, { parent: r });
    for (const x of [-28, -24]) k.cyl(x, SH + 0.3, 120, 1.0, 1.0, 1.5, W.black, 18, r);
    k.box(-36.6, SH - 0.4, 100.6, 36.6, SH, 101.2, W.schoolBand, { parent: r, shadow: false });   // veranda beam (hides with the roof)
    const mbSign = k.text('MIDDLE SCHOOL · माध्यमिक विभाग', { size: 6, color: '#fff4d6', bg: '#8f3f2b', width: 1024, height: 128 });
    mbSign.position.set(0, SH - 0.2, 100.58); mbSign.rotation.y = Math.PI; r.add(mbSign);
    roofs.push(r);
  });
  mm.push({ box: { minX: -36, maxX: 36, minZ: 100.4, maxZ: 126 }, color: '#d9a27a' });
  const vSign = (t: string, x: number, size = 3.2) => plate(t, x, 2.95, 103.86, Math.PI, size, '#fff', '#c4653a');
  vSign('प्रधानाचार्य · PRINCIPAL', -29); vSign('Class 7 B · कक्षा 7 ब', -19, 2.8); vSign('Class 7 B · कक्षा 7 ब', -1, 2.8);
  vSign('गणित कक्ष · MATHS ROOM', 5); vSign('कला एवं संगीत · ART & MUSIC', 27, 3.6);

  // Principal's office (x -36..-22)
  P.officeDesk(-29, 117, Math.PI, 'PRINCIPAL · प्रधानाचार्य');
  chair(-29, 118.3, 0, k.mat('#5b2a12'));
  for (const x of [-30.1, -27.9]) { chair(x, 115.5, Math.PI, W.fabricRed); seatAt('principal_office', 'waiting', x, 115.5, 0); }
  P.indoorFlag(-26.6, 118.6);
  bookshelf(-32.6, 125.65, Math.PI, 3); bookshelf(-25.4, 125.65, Math.PI, 3);
  P.framedArt(-29, 2.85, 125.88, Math.PI, 2.6, 0.7, paint(512, 138, (g, w, h) => { g.fillStyle = '#fff4d6'; g.fillRect(0, 0, w, h); write(g, [['सत्यमेव जयते', 58, '#8f3f2b'], ['Truth alone triumphs', 30, '#5b2a12']], w / 2, 8, w * 0.9); }), W.gold);
  P.almirah(-22.55, 121);
  sofa(-34.4, 109, -Math.PI / 2, W.fabricRed, 2.4);
  plant(-35.3, 104.8); plant(-22.7, 104.8);
  P.wallClock(-33, 2.7, 104.12, 0);
  rug(-32.5, 111.5, -25.5, 116.2, '#8b1e2d', '#e2b84a');
  P.readingTable(-29, 122);
  for (const x of [-30.5, -27.5]) { chair(x, 121.1, Math.PI, W.fabricRed); chair(x, 122.9, 0, W.fabricRed); }
  P.framedArt(-35.88, 1.8, 116, Math.PI / 2, 2.2, 1.4, chart('School Toppers 2026', ['Class 10 · Ananya S. · 97.4%', 'Class 12 · Rahul M. · 96.8%', 'Science Olympiad · Gold', 'Inter-school Quiz · 1st'], '#fbf6e6', '#1d3a8a'));
  objects.push({ id: 'principal_desk', x: -29, z: 115.3, radius: 1.4, label: "Principal's desk", zone: 'school' });

  // Class 7 B (x -22..2): the player's class. Desks face the blackboard on the south wall.
  P.board('Blackboard', [-10.75, 125.875], 12, 'x', -1);
  plane(paint(1536, 200, (g, w, h) => {
    g.fillStyle = '#22423a'; g.fillRect(0, 0, w, h);
    write(g, [['आज का विषय: साइबर सुरक्षा  ·  Today: Cyber Safety', 54, '#f4f4ea']], w / 2, 14, w * 0.9);
    write(g, [['1. Never share OTP or passwords    2. Think before you click    3. Tell a trusted adult', 40, '#ffe680']], w / 2, 100, w * 0.94);
    g.font = F(26); g.textAlign = 'right'; g.fillStyle = '#cfd8cf'; g.fillText('Date: 7/12', w - 20, h - 18);
  }), 11.4, 1.48, -10.75, 1.8, 125.84, Math.PI);
  const rows7b = [110, 112.7, 115.4, 118.1];
  rows7b.forEach((z0, i) => P.deskRow(-19.8, z0, 6, 3.3, 1, i === 1 ? 2 : -1));
  // seats on the benches (pupils face the blackboard, +z); the front-left seat (-2.1, 118.3) is the player's: left free
  for (const z0 of rows7b) for (let i = 0; i < 6; i++) for (const a of [1.2, 0.4]) { const x = -19.8 + i * 3.3 + a; if (z0 === 118.1 && i === 5 && a === 1.2) continue; seatAt('class_7b', 'class', x, z0 + 0.2, 0, 0.46); }
  P.teacherDesk(-10.75, 122.6); chair(-10.75, 123.8, 0, wood);
  P.framedArt(-9, 1.8, 104.14, 0, 2.6, 1.7, paint(520, 340, (g, w, h) => {
    g.fillStyle = '#fffdf3'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4653a'; g.fillRect(0, 0, w, 52); write(g, [['CLASS 7 B · TIME TABLE', 34, '#fff']], w / 2, 6, w * 0.9);
    // the real Class 7 B week (state/school.ts), so the poster matches the timetable in the HUD
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const label: Record<string, string> = { maths: 'Maths', english: 'English', science: 'Science', gujarati: 'Gujarati', social: 'SSt', computer: 'Computer', pe: 'PE', library: 'Library', art: 'Art' };
    const cols: Record<string, string> = { maths: '#ffd6a5', english: '#cde7ff', gujarati: '#ffd6e0', science: '#d4f5d0', social: '#f3e3b0', computer: '#c8f0ec', art: '#e6d4ff', pe: '#ffe3c2', library: '#e8dccb' };
    const cw = (w - 70) / 7, ch = (h - 62) / 6;
    days.forEach((d, r) => {
      g.fillStyle = '#8f3f2b'; g.font = F(20); g.textAlign = 'left'; g.fillText(d, 8, 62 + r * ch + ch / 2);
      weekSubjects(r + 1).forEach((s, c) => {
        g.fillStyle = cols[s] ?? '#eee'; g.fillRect(66 + c * cw, 58 + r * ch, cw - 3, ch - 3);
        g.fillStyle = '#333'; g.font = F(14); g.textAlign = 'center'; g.fillText(label[s] ?? s, 66 + c * cw + cw / 2, 58 + r * ch + ch / 2);
      });
    });
  }), darkWood);
  P.framedArt(-21.88, 1.8, 116, Math.PI / 2, 2.2, 1.6, chart('Cyber Safety Rules', ['Keep passwords secret', 'Never share OTP', 'Think before you click', 'Report bullying', 'Ask before you download'], '#fbf6e6', '#2f6f8f'));
  P.framedArt(-21.88, 1.8, 110, Math.PI / 2, 2.2, 1.6, paint(440, 320, (g, w, h) => {
    g.fillStyle = '#0d1530'; g.fillRect(0, 0, w, h);
    write(g, [['Our Solar System', 30, '#ffd23d']], w / 2, 6, w * 0.9);
    g.fillStyle = '#ffb300'; g.beginPath(); g.arc(-30, h / 2 + 20, 90, 0, Math.PI * 2); g.fill();
    ['#b0a090', '#e8c070', '#3d8fd8', '#d0583a', '#e0b080', '#e8d090', '#9ad8e8', '#4a70d8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(90 + i * 44, h / 2 + 20, 6 + (i === 4 ? 14 : i === 5 ? 11 : i % 4) * 2.5, 0, Math.PI * 2); g.fill(); });
  }), darkWood);
  P.noticeBoard(-19, 125.85);
  P.almirah(1.45, 121);
  P.wallClock(-3, 2.8, 125.88, Math.PI);
  plant(1.3, 104.8);
  objects.push({ id: 'my_desk', x: -2.1, z: 118.7, radius: 1.2, label: 'Your desk', zone: 'school' });
  objects.push({ id: 'timetable', x: -9, z: 105.3, radius: 1.3, label: 'Class timetable', zone: 'school' });
  objects.push({ id: 'blackboard_7b', x: -14.5, z: 124.7, radius: 1.5, label: 'Blackboard', zone: 'school' });

  // Maths room (x 2..18)
  P.board('Blackboard', [10, 125.875], 12, 'x', -1);
  plane(paint(1536, 200, (g, w, h) => {
    g.fillStyle = '#22423a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f4f4ea'; g.lineWidth = 4; g.fillStyle = '#f4f4ea';
    g.beginPath(); g.moveTo(40, 170); g.lineTo(220, 170); g.lineTo(40, 40); g.closePath(); g.stroke();     // right triangle
    g.strokeRect(40, 150, 20, 20);
    g.font = F(30); g.textAlign = 'center'; g.fillText('a', 22, 108); g.fillText('b', 130, 190); g.fillText('c', 148, 92);
    write(g, [['a² + b² = c²', 46, '#ffe680']], 360, 70, 260);
    g.beginPath(); g.arc(640, 100, 70, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(640, 100); g.lineTo(710, 100); g.stroke();
    g.font = F(28); g.fillText('r', 676, 88); write(g, [['A = πr²', 42, '#ffe680']], 800, 74, 200);
    write(g, [['2x + 3 = 11', 40, '#f4f4ea'], ['⇒ x = 4', 40, '#9fe8ff']], 1060, 40, 260);
    g.beginPath(); g.moveTo(1240, 170); g.lineTo(1500, 170); g.moveTo(1240, 170); g.lineTo(1380, 60); g.stroke();
    g.beginPath(); g.arc(1240, 170, 60, -0.67, 0); g.stroke(); g.font = F(28); g.fillText('60°', 1330, 150);
  }), 11.4, 1.48, 10, 1.8, 125.84, Math.PI);
  for (const z0 of [110, 112.7, 115.4, 118.1]) { P.deskRow(3.4, z0, 4, 3.4, 1); for (let i = 0; i < 4; i++) for (const a of [0.4, 1.2]) seatAt('maths_room', 'class', 3.4 + i * 3.4 + a, z0 + 0.2, 0, 0.46); }
  P.teacherDesk(10, 122.6); chair(10, 123.8, 0, wood);
  k.model('Geometry models table', 'School furniture', () => {
    k.box(16.2, 0.72, 116, 17.7, 0.78, 120, wood); for (const [x, z] of [[16.3, 116.1], [17.6, 116.1], [16.3, 119.9], [17.6, 119.9]]) k.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.72, z + 0.04, darkWood);
    k.box(16.7, 0.78, 116.4, 17.2, 1.28, 116.9, k.mat('#d9a13b'));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 18), k.mat('#3d5a99')); cone.position.set(16.95, 1.08, 117.7); k.root.add(cone);
    k.sphere(16.95, 1.06, 118.6, 0.28, k.mat('#c0392b')); k.cyl(16.95, 0.78, 119.5, 0.22, 0.22, 0.5, k.mat('#2f8f83'), 16);
    k.collide(16.2, 116, 17.7, 120);
  });
  P.framedArt(2.12, 1.8, 112, Math.PI / 2, 2.0, 2.0, paint(400, 400, (g, w, h) => {
    g.fillStyle = '#fffdf3'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3a8a'; g.fillRect(0, 0, w, 50); write(g, [['पहाड़े · Tables', 30, '#fff']], w / 2, 6, w * 0.9);
    g.font = F(17); g.fillStyle = '#222'; g.textAlign = 'left';
    for (let n = 2; n <= 5; n++) for (let i = 1; i <= 10; i++) g.fillText(`${n} × ${i} = ${n * i}`, 12 + (n - 2) * 98, 66 + i * 31);
  }), darkWood);
  P.framedArt(2.12, 1.8, 118.5, Math.PI / 2, 2.0, 1.5, chart('Shapes', ['Triangle · 3 sides', 'Square · 4 equal sides', 'Pentagon · 5 sides', 'Circle · no corners'], '#fbf6e6', '#7e57c2'));
  P.wallClock(16, 2.8, 104.12, 0);
  objects.push({ id: 'maths_board', x: 13.5, z: 124.6, radius: 1.5, label: 'Maths board', zone: 'school' });

  // Art & music room (x 18..36)
  const art = [
    paint(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff9a3d'); gr.addColorStop(1, '#ffd86b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5d3d'; g.beginPath(); g.arc(128, 130, 42, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3f6e2a'; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, 170); g.quadraticCurveTo(80, 120, 150, 180); g.quadraticCurveTo(210, 150, 256, 175); g.lineTo(256, 256); g.fill(); }),
    paint(256, 256, (g, w, h) => { g.fillStyle = '#fff4d6'; g.fillRect(0, 0, w, h); const cs = ['#d62f2f', '#f2c230', '#2f8f83', '#7e57c2', '#ff8a3d']; for (let r = 5; r > 0; r--) for (let i = 0; i < r * 6; i++) { const a = (i / (r * 6)) * Math.PI * 2; g.fillStyle = cs[(r + i) % 5]; g.beginPath(); g.ellipse(128 + Math.cos(a) * r * 20, 128 + Math.sin(a) * r * 20, 12, 6, a, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#d62f2f'; g.beginPath(); g.arc(128, 128, 14, 0, Math.PI * 2); g.fill(); }),
    paint(256, 256, (g, w, h) => { g.fillStyle = '#cfeaf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#7bc043'; g.fillRect(0, 190, w, 66); g.fillStyle = '#d9534f'; g.beginPath(); g.moveTo(60, 120); g.lineTo(130, 60); g.lineTo(200, 120); g.fill(); g.fillStyle = '#f5e1a8'; g.fillRect(75, 120, 110, 80); g.fillStyle = '#5b3a22'; g.fillRect(115, 150, 30, 50); g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(215, 40, 22, 0, Math.PI * 2); g.fill(); }),
    paint(256, 256, (g, w, h) => { g.fillStyle = '#123a5a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.9 + i * 0.22; g.fillStyle = i % 2 ? '#1f9e8f' : '#2fb3d8'; g.beginPath(); g.ellipse(128 + Math.cos(a) * 70, 170 + Math.sin(a) * 70, 22, 34, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(128 + Math.cos(a) * 80, 170 + Math.sin(a) * 80, 7, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#1d3a8a'; g.beginPath(); g.ellipse(128, 170, 20, 46, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(128, 116, 13, 0, Math.PI * 2); g.fill(); }),
  ];
  [21.5, 25, 28.5, 32].forEach((x, i) => P.easel(x, 114, Math.PI, art[i]));
  k.model('Art table with paints', 'School furniture', () => {
    k.box(22, 0.72, 118, 30, 0.78, 120, wood);
    for (const [x, z] of [[22.1, 118.1], [29.9, 118.1], [22.1, 119.9], [29.9, 119.9], [26, 118.1], [26, 119.9]]) k.box(x - 0.05, 0, z - 0.05, x + 0.05, 0.72, z + 0.05, darkWood);
    ['#d62f2f', '#f2c230', '#2f8f83', '#1d3a8a', '#ff8a3d', '#7e57c2', '#27ae60', '#d46a92'].forEach((c, i) => k.cyl(22.6 + i * 0.9, 0.78, 118.5, 0.09, 0.08, 0.12, k.mat(c), 10));
    for (let i = 0; i < 4; i++) k.box(23 + i * 1.8, 0.78, 119, 24.2 + i * 1.8, 0.785, 119.8, k.mat('#fbfaf4'));
    k.collide(22, 118, 30, 120);
  });
  for (let i = 0; i < 4; i++) { chair(23.6 + i * 1.8, 120.7, 0, W.fabricMustard); seatAt('art_room', 'class', 23.6 + i * 1.8, 120.7, Math.PI); chair(23.6 + i * 1.8, 117.3, Math.PI, W.fabricMustard); seatAt('art_room', 'class', 23.6 + i * 1.8, 117.3, 0); }
  // a second art table by the windows with clay work
  k.model('Art table (clay)', 'School furniture', () => {
    k.box(20, 0.72, 108.5, 24, 0.78, 110, wood); for (const [x, z] of [[20.1, 108.6], [23.9, 108.6], [20.1, 109.9], [23.9, 109.9]]) k.box(x - 0.05, 0, z - 0.05, x + 0.05, 0.72, z + 0.05, darkWood);
    for (let i = 0; i < 3; i++) k.cyl(20.8 + i * 1.2, 0.78, 109.2, 0.14, 0.18, 0.22, k.mat('#b5603c', { rough: 0.9 }), 10);
    k.colliders.push({ minX: 20, maxX: 24, minZ: 108.5, maxZ: 110, maxY: 0.8 });
  });
  for (const x of [20.9, 23.1]) { chair(x, 111, 0, W.fabricTeal); seatAt('art_room', 'class', x, 111, Math.PI); }
  P.musicCorner(32.2, 121.8, 0);
  [108, 112, 116].forEach((z, i) => P.framedArt(35.88, 1.8, z, -Math.PI / 2, 1.3, 1.3, art[(i + 1) % 4], W.gold));
  [21, 25, 29].forEach((x, i) => P.framedArt(x, 1.8, 125.88, Math.PI, 1.3, 1.3, art[(i + 2) % 4]));
  k.model('Clay pot shelf', 'School furniture', () => {
    k.box(29.5, 1.0, 104.12, 34.5, 1.05, 104.6, wood); k.box(29.5, 1.7, 104.12, 34.5, 1.75, 104.6, wood);
    for (let i = 0; i < 6; i++) { k.cyl(30 + i * 0.8, 1.05, 104.36, 0.12, 0.16, 0.28, k.mat('#b5603c', { rough: 0.9 }), 12); k.cyl(30.4 + i * 0.75, 1.75, 104.36, 0.1, 0.08, 0.2, k.mat(['#c4653a', '#d9a13b', '#2f8f83'][i % 3]), 12); }
  });
  P.framedArt(18.12, 1.9, 112, Math.PI / 2, 2.4, 1.4, chart('Ragas & Rhythm', ['सा रे गा मा पा धा नी सा', 'Teen taal · 16 beats', 'Dha Dhin Dhin Dha'], '#fbf6e6', '#8b1e2d'));

  // Bicycle stand inside the gate (x 38.5..45.5, z 22..26)
  k.model('Bicycle stand', 'School', () => {
    const tin = k.mat('#7f8c8d', { metal: 0.5, rough: 0.5 });
    for (const [x, z] of [[38.7, 22.2], [45.3, 22.2], [38.7, 25.8], [45.3, 25.8]]) k.box(x - 0.06, 0, z - 0.06, x + 0.06, 2.4, z + 0.06, tin);
    const r = k.roof(38.5, 22, 45.5, 26, 2.4, tin, 0.25); roofs.push(r);
    k.box(38.8, 0.5, 24.55, 45.2, 0.55, 24.65, W.metal);
    const g = new THREE.Group(); k.root.add(g);
    for (let i = 0; i < 6; i++) P.bicycleShape(g, 39.3 + i * 1.08, 24.1, Math.PI / 2 + (i % 2 ? 0.05 : -0.05));
    k.collide(38.8, 23.4, 45.2, 24.8);
  });

  // School bus bay by the east service gate
  for (const z of [104.5, 117.5]) k.box(39.8, 0.03, z - 0.06, 43.2, 0.04, z + 0.06, W.white, { shadow: false });
  P.bus(41.5, 111, Math.PI / 2, '#f2c230', '#8f3f2b', 'SHRI RAM VIDYALAYA', 'SCHOOL BUS · स्कूल बस');

  // Morning assembly stage + second flagpole between the auditorium and the playground
  k.model('Assembly stage', 'School', () => {
    k.box(-15.2, 0, 81, -9.8, 0.8, 89, k.mat('#c9b38f'), { collide: true });
    k.box(-9.85, 0.05, 81, -9.75, 0.75, 89, W.schoolBand, { shadow: false });
    for (let i = 0; i < 2; i++) k.box(-9.8 + i * 0.35, 0, 84, -9.4 + i * 0.35, 0.55 - i * 0.27, 86, W.stone);
    k.box(-15.45, 0.8, 80.6, -15.15, 4.2, 89.4, k.mat('#8b1e2d'));
    k.box(-14.2, 0.8, 84.6, -13.6, 1.9, 85.4, darkWood);                                // lectern
    k.cyl(-12.6, 0.8, 85, 0.012, 0.012, 1.4, W.black, 6);
  });
  plate('प्रार्थना सभा · MORNING ASSEMBLY', -15.1, 3.4, 85, Math.PI / 2, 7.6, '#fff4d6', '#8b1e2d');
  P.flagpole(-12, 93);
  // trees behind the new block
  for (const x of [-40, -20, 0, 20, 40]) tree(x, 130.5, 0.9);

  // =========================================================== TOWN BUILDINGS (zone 'town') ===========================================================
  const cream = k.mat('#f1e6cf'), forecourt = k.mat('#cfc6b5', { rough: 1 }), roofFlat = k.mat('#8d8478', { rough: 0.9 });
  const officeFloor = new THREE.MeshStandardMaterial({ map: tileTexture('#e6e0d2', '#d4ccba', 6), roughness: 0.6 });
  (officeFloor.map as THREE.Texture).repeat.set(5, 5);

  // ---------- Police Station & Cyber Cell (x -78..-58, z 22..37) ----------
  const PS: Bx = { x1: -78, z1: 22, x2: -58, z2: 37 };
  bld('Police station', PS, 3.8, cream, roofFlat, officeFloor, { n: [{ c: -68, w: 2.4 }] }, '#3d5a99', k.mat('#b23a2e'));
  k.wall(-78, 30, -58, 30, 3.8, cream, [{ at: 10, w: 1.8 }]);
  wins(PS, 'n', [-75.5, -60.5]); wins(PS, 'w', [26, 33.5]); wins(PS, 'e', [26, 33.5]); wins(PS, 's', [-73, -63]);
  sign('पुलिस थाना · POLICE STATION', PS, 'n', -69, 2.95, 7, '#fff', '#1d3a8a', GL.sign);
  sign('साइबर सेल · CYBER CELL', PS, 'n', -62, 2.95, 4.4, '#1d3a8a', '#fff4d6', GL.red);
  sign('साइबर अपराध हेल्पलाइन 1930', PS, 'e', 29.5, 2.9, 5, '#fff', '#b23a2e');
  flat(-79, 19.8, -57, 22, forecourt);
  P.counter(-68, 27, Math.PI, 8, k.mat('#6b4a2a'), W.stone);
  for (const x of [-70.5, -66.5]) chair(x, 28.3, 0, W.fabricBlue);
  k.box(-71.2, 1.05, 26.8, -70.6, 1.08, 27.2, k.mat('#1d3a8a'), { shadow: false });     // FIR register
  P.seatRow(-75, 22.55, 0, 4);
  P.framedArt(-77.88, 1.75, 26, Math.PI / 2, 2.4, 1.5, paint(512, 320, (g, w, h) => {
    g.fillStyle = '#fffdf3'; g.fillRect(0, 0, w, h); g.fillStyle = '#b23a2e'; g.fillRect(0, 0, w, 70);
    write(g, [['NOTICE · सूचना', 44, '#fff']], w / 2, 6, w * 0.9);
    write(g, [['Cyber crime helpline', 30, '#222'], ['1930', 76, '#b23a2e'], ['Report online: cybercrime.gov.in', 26, '#1d3a8a'], ['Emergency: 112', 28, '#222']], w / 2, 80, w * 0.92);
  }), k.mat('#a07a4a'));
  P.framedArt(-64, 1.8, 22.12, 0, 1.3, 1.7, chart('Stay safe', ['Do not share OTP', 'Lock your phone', 'Check before you pay', 'Report fraud: 1930'], '#fbf6e6', '#1d3a8a', 360, 460));
  P.waterCooler(-59.2, 29.4); plant(-59, 22.8);
  P.wallClock(-74, 2.7, 29.88, Math.PI);
  // Cyber Cell (back room)
  for (const x of [-74.5, -70.5]) { P.labStation(x, 36.45, Math.PI); for (const s of [-0.75, 0.75]) chair(x + s, 35.25, Math.PI, W.black); }
  P.officeDesk(-62.5, 33.2, Math.PI, 'INSPECTOR · CYBER CELL'); chair(-62.5, 34.5, 0, W.black); chair(-62.5, 32.1, Math.PI, W.fabricBlue);
  P.serverCabinet(-77, 36.4);
  P.almirah(-58.55, 31.6);
  plane(paint(768, 384, (g, w, h) => {
    g.fillStyle = '#071a24'; g.fillRect(0, 0, w, h);
    write(g, [['CYBER CELL · साइबर अपराध प्रकोष्ठ', 40, '#45e0c0']], w / 2, 10, w * 0.92);
    g.strokeStyle = '#45e0c0'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(40 + i * 28, 300 - Math.abs(Math.sin(i * 1.3)) * 140 - i * 6); g.stroke();
    g.fillStyle = '#ff8a3d'; for (let i = 0; i < 6; i++) g.fillRect(440 + i * 46, 300 - (40 + i * 26), 30, 40 + i * 26);
    write(g, [['Cases solved this month: 37', 26, '#d0f5ee']], w / 2, 320, w * 0.9);
  }, true), 3.2, 1.6, -58.12, 1.9, 33.5, -Math.PI / 2);
  P.policeJeep(-63, 20.85, 0);
  objects.push({ id: 'complaint_desk', x: -68, z: 25.7, radius: 1.4, label: 'Cyber crime complaint desk', zone: 'town' });
  objects.push({ id: 'police_board', x: -76.6, z: 26, radius: 1.4, label: 'Notice board: 1930', zone: 'town' });

  // ---------- Post Office (x -100..-84, z 22..34) ----------
  const PO: Bx = { x1: -100, z1: 22, x2: -84, z2: 34 };
  bld('Post office', PO, 3.6, k.mat('#f6ead0'), roofFlat, officeFloor, { n: [{ c: -92, w: 2 }] }, '#c8102e', k.mat('#c8102e'));
  wins(PO, 'n', [-97.5, -86.5], 1.1, 2.3, 1.6, k.mat('#c8102e')); wins(PO, 'w', [28]); wins(PO, 'e', [28]);
  sign('डाकघर · POST OFFICE', PO, 'n', -92, 2.85, 6, '#ffd23d', '#c8102e', GL.sign);
  flat(-93.2, 18.2, -90.8, 22, forecourt);
  P.postBox(-87, 20.6);
  P.counter(-90, 28.5, Math.PI, 8, k.mat('#c8102e'), W.stone, true);
  for (const [x, t] of [[-92.8, 'Speed Post'], [-90, 'Parcel · पार्सल'], [-87.2, 'Savings · बचत']] as const) plate(t, x, 2.42, 28.4, Math.PI, 1.5, '#fff', '#c8102e', 96);
  k.box(-87.9, 1.05, 28.2, -87.3, 1.12, 28.7, W.black); k.box(-87.85, 1.12, 28.25, -87.35, 1.14, 28.65, W.steel);   // parcel scale
  k.box(-88.9, 1.05, 28.2, -88.3, 1.3, 28.6, k.mat('#c8a06a'));                                                        // a parcel on the counter
  for (const x of [-92, -88]) chair(x, 29.5, 0, W.fabricBlue);
  P.pigeonholes(-90, 33.65, Math.PI, 4);
  P.goodsShelf(-84.4, 31, -Math.PI / 2, 3, 'parcel');
  P.sacks(-96, 32.6);
  desk(-97.5, 22.6, 0, wood, true);
  P.framedArt(-99.88, 1.8, 28, Math.PI / 2, 1.4, 1.8, chart('India Post', ['Speed Post', 'Registered Post', 'Money Order', 'Post Office Savings', 'Stamps · डाक टिकट'], '#fff6cc', '#c8102e', 360, 460));
  P.wallClock(-95, 2.8, 22.12, 0);
  objects.push({ id: 'parcel_counter', x: -89, z: 27.2, radius: 1.4, label: 'Parcel counter', zone: 'town' });

  // ---------- Market: open bazaar (x 56..72) + Kirana store (x 72..82, z 22..34) ----------
  flat(56, 18.2, 72, 41, k.mat('#cdb991', { rough: 1 }), 0.05);
  mm.push({ box: { minX: 56, maxX: 72, minZ: 20, maxZ: 41 }, color: '#d9b36a' });
  k.model('Bazaar gate', 'Town', () => {
    for (const x of [58.6, 69.4]) { k.box(x - 0.2, 0, 20.3, x + 0.2, 3.9, 20.7, k.mat('#c4653a')); k.collide(x - 0.2, 20.3, x + 0.2, 20.7); }
    k.box(58.4, 3.9, 20.25, 69.6, 4.1, 20.75, k.mat('#8f3f2b'));
  });
  const hat = k.text('हाट बाज़ार · MARKET', { size: 6.5, color: '#fff4d6', bg: '#c4653a', width: 1024, height: 128 }); hat.position.set(64, 3.4, 20.22); hat.rotation.y = Math.PI; k.root.add(hat);
  const hat2 = hat.clone(); hat2.position.z = 20.78; hat2.rotation.y = 0; k.root.add(hat2);
  k.box(60.75, 3.0, 20.24, 67.25, 3.04, 20.76, GL.amber, { shadow: false });
  P.stall(59.2, 25, Math.PI / 2, 'veg', '#2f8f83');
  P.stall(59.2, 30.5, Math.PI / 2, 'fruit', '#d9a13b');
  P.stall(59.2, 36, Math.PI / 2, 'bangle', '#d46a92');
  P.stall(70.6, 25.5, -Math.PI / 2, 'toy', '#3d5a99');
  P.stall(70.6, 31, -Math.PI / 2, 'veg', '#c0392b');
  P.stall(77, 38.5, Math.PI, 'fruit', '#27ae60');
  P.sacks(62.5, 39.5);
  const KS: Bx = { x1: 72, z1: 22, x2: 82, z2: 34 };
  bld('Kirana store', KS, 3.4, k.mat('#f5e1a8'), roofFlat, k.mat('#d8cfbd'), { n: [{ c: 76, w: 2.4 }] }, '#e0a458', k.mat('#2f8f83'));
  wins(KS, 'n', [79.8], 1.1, 2.2, 1.8); wins(KS, 'e', [28]);
  sign('किराना स्टोर · KIRANA STORE', KS, 'n', 77, 2.75, 6.5, '#fff', '#2f8f83', GL.sign);
  flat(74.5, 18.2, 77.5, 22, forecourt);
  P.counter(77, 25.4, Math.PI, 5, k.mat('#2f8f83'), W.stone);
  P.qrStand(78.6, 25.2, Math.PI);
  k.box(75.2, 1.05, 25.1, 75.8, 1.1, 25.6, W.white); k.box(75.25, 1.1, 25.15, 75.75, 1.12, 25.55, W.steel);   // weighing scale
  P.goodsShelf(77, 33.65, Math.PI, 8); P.goodsShelf(72.4, 29.5, Math.PI / 2, 5); P.goodsShelf(81.6, 29.5, -Math.PI / 2, 5);
  P.sacks(80.6, 23.0);
  chair(77, 26.4, 0, k.mat('#6b4a2a'));
  P.framedArt(73.6, 1.8, 22.12, 0, 1.6, 1.6, chart('आज का भाव', ['Rice ₹48/kg', 'Dal ₹110/kg', 'Sugar ₹44/kg', 'Atta ₹38/kg'], '#22423a', '#c4653a', 360, 360));
  objects.push({ id: 'shop_qr', x: 78.6, z: 24.1, radius: 1.3, label: 'Shop QR code stand', zone: 'town' });

  // ---------- Nagar Bank with ATM booth (x 86..102, z 22..35) ----------
  const BK: Bx = { x1: 86, z1: 22, x2: 102, z2: 35 };
  const bankWall = k.mat('#e8edf2');
  bld('Nagar Bank', BK, 3.8, bankWall, roofFlat, new THREE.MeshStandardMaterial({ map: tileTexture('#ece8df', '#d9d3c5', 6), roughness: 0.3 }), { n: [{ c: 88.25, w: 1.4 }, { c: 96, w: 2.2 }] }, '#1d3a8a', k.mat('#1d3a8a'));
  k.wall(90.5, 22, 90.5, 26, 3.8, bankWall); k.wall(86, 26, 90.5, 26, 3.8, bankWall);
  wins(BK, 'n', [100.6]); wins(BK, 'e', [26, 31]); wins(BK, 'w', [30]);
  P.fadeBoxes([[89.15, 0.3, 21.84, 90.3, 2.4, 21.88]], W.glass);                                                      // glass panel beside the ATM door
  sign('नगर बैंक · NAGAR BANK', BK, 'n', 96, 3.0, 7, '#fff', '#1d3a8a', GL.sign);
  sign('ATM · 24×7', BK, 'n', 88.25, 2.95, 2.4, '#fff', '#c4653a', GL.red);
  flat(94.5, 18.2, 97.5, 22, forecourt); flat(87.2, 18.2, 89.3, 22, forecourt);
  P.atmMachine(88.25, 25.55, Math.PI);
  P.framedArt(86.12, 1.7, 24, Math.PI / 2, 1.1, 1.3, chart('Safe ATM use', ['Cover the keypad', 'PIN छुपाएँ', 'Take your card', 'Nobody helps here'], '#fbf6e6', '#c4653a', 300, 360));
  P.counter(96.5, 30.2, Math.PI, 8, k.mat('#c9ced4'), W.stone, true);
  for (const x of [94, 96.5, 99]) chair(x, 31.3, 0, W.black);
  P.vaultDoor(96.5, 1.5, 34.9, Math.PI);
  P.seatRow(101.4, 26, -Math.PI / 2, 4); P.seatRow(92.4, 27, Math.PI / 2, 4);
  P.framedArt(86.12, 1.8, 30, Math.PI / 2, 2.2, 1.5, chart('सावधान · Be careful', ['Your bank NEVER asks for', 'OTP, PIN or password', 'बैंक कभी OTP नहीं माँगता', 'Fraud? Call 1930'], '#fbf6e6', '#1d3a8a'));
  plane(paint(512, 160, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); write(g, [['TOKEN  42  →  COUNTER 2', 50, '#ff3b30'], ['टोकन 42 · काउंटर 2', 34, '#ffb000']], w / 2, 18, w * 0.9); }, true), 2.0, 0.62, 101.88, 2.5, 31.5, -Math.PI / 2);
  plant(91, 22.7); plant(101.4, 22.7);
  objects.push({ id: 'atm', x: 88.25, z: 24.1, radius: 1.3, label: 'ATM', zone: 'town' });

  // ---------- Mobile Point: mobile repair shop + cyber café (x 76..92, z -10..6) ----------
  const MP: Bx = { x1: 76, z1: -10, x2: 92, z2: 6 };
  bld('Mobile Point', MP, 3.6, k.mat('#f2f2ee'), roofFlat, k.mat('#d6dde2'), { s: [{ c: 81, w: 4, h: 2.4 }] }, '#45e0c0', k.mat('#ff8a3d'));
  k.wall(76, 0, 92, 0, 3.6, k.mat('#f2f2ee'), [{ at: 14, w: 1.6 }]);
  wins(MP, 's', [77.6]); wins(MP, 'e', [-6, 2]); wins(MP, 'w', [-6, 2]);
  P.fadeBoxes([[79, 2.4, 6.12, 83, 2.62, 6.4]], W.metal);                                                             // rolled-up shutter
  sign('मोबाइल पॉइंट · MOBILE POINT', MP, 's', 84.2, 3.0, 7, '#45e0c0', '#0b1a20', GL.cyan);
  sign('Repair · Recharge · Cyber Café', MP, 's', 89.6, 1.75, 3.6, '#fff', '#d4307a', GL.pink);
  flat(79, 6, 83, 9.8, forecourt);
  P.counter(81.5, 2.2, 0, 7, k.mat('#2f6f8f'), k.mat('#cfe9f5', { rough: 0.1 }));
  k.model('Phones on display', 'Town', () => { for (let i = 0; i < 9; i++) { k.box(78.6 + i * 0.7, 1.05, 2.0, 78.9 + i * 0.7, 1.07, 2.5, W.black, { shadow: false }); k.box(78.62 + i * 0.7, 1.07, 2.03, 78.88 + i * 0.7, 1.075, 2.47, i % 3 ? W.screen : W.steel, { shadow: false }); } });
  P.goodsShelf(81.5, 0.35, 0, 6, 'phone');
  P.counter(91.4, 3.5, -Math.PI / 2, 2.5, darkWood, W.stone);
  k.model('Repair tools', 'Town', () => {
    k.box(91.2, 1.05, 2.8, 91.6, 1.25, 3.1, W.black); k.cyl(91.4, 1.25, 2.95, 0.02, 0.02, 0.4, W.steel, 6);            // soldering station
    const lens = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 16), W.black); lens.position.set(91.2, 1.55, 3.8); k.root.add(lens);
    for (let i = 0; i < 4; i++) k.box(91.0, 1.05, 3.9 + i * 0.15, 91.12, 1.06, 4.0 + i * 0.15, W.black);
  });
  chair(90.4, 3.5, Math.PI / 2, W.black);
  P.framedArt(76.12, 1.8, 3, Math.PI / 2, 1.3, 1.6, chart('Offers', ['Screen guard ₹99', 'Recharge ₹199', 'Battery check FREE', 'Data transfer ₹50'], '#fbf6e6', '#ff8a3d', 340, 420));
  // cyber café (back room)
  for (const z of [-8.2, -6.85, -5.5, -4.15]) { P.cafeDesk(76.5, z, Math.PI / 2); chair(77.5, z, -Math.PI / 2, W.fabricRed); }
  for (const x of [78.6, 79.95, 81.3, 82.65]) { P.cafeDesk(x, -9.5, 0); chair(x, -8.5, 0, W.fabricRed); }
  P.counter(89.5, -6.5, -Math.PI / 2, 3, darkWood, W.stone);
  k.box(89.2, 1.05, -7.6, 89.8, 1.35, -7.0, k.mat('#e9eef2'));                                                       // printer
  P.framedArt(91.88, 1.8, -3.5, -Math.PI / 2, 1.6, 1.6, chart('CYBER CAFÉ', ['Internet ₹20/hour', 'Print ₹5 · Xerox ₹2', 'Always LOG OUT', 'before you leave!'], '#0b1a20', '#d4307a', 360, 360));
  k.box(76.2, 3.15, -9.88, 91.8, 3.22, -9.82, GL.pink, { shadow: false, fade: true });
  objects.push({ id: 'cafe_pc', x: 79.95, z: -8.3, radius: 1.3, label: 'Cyber café computer', zone: 'town' });

  // ---------- Bus stand & railway halt (x 98..130, z -15..9.8) ----------
  const BS: Bx = { x1: 102, z1: -6, x2: 120, z2: 2 };
  bld('Bus stand & railway halt', BS, 4.0, k.mat('#f1d9b5'), k.mat('#8b1e2d'), officeFloor, { s: [{ c: 108, w: 2.4 }], n: [{ c: 114, w: 2.4 }] }, '#8b1e2d', k.mat('#8b1e2d'));
  wins(BS, 's', [104, 112, 116.5]); wins(BS, 'n', [105, 109, 118]); wins(BS, 'e', [-2]);
  sign('પાલનપુર જંક્શન · PALANPUR JUNCTION', BS, 's', 111, 3.05, 10, '#fff4d6', '#8b1e2d', GL.sign, 96);
  flat(100, 2, 129, 9.8, k.mat('#5a5c63', { rough: 0.95 }), 0.05);
  mm.push({ box: { minX: 100, maxX: 129, minZ: 2, maxZ: 9.8 }, color: '#6a6c74' });
  P.counter(103, -2, Math.PI / 2, 4, k.mat('#8b1e2d'), W.stone, true);
  plate('टिकट · TICKETS', 102.13, 2.75, -2, Math.PI / 2, 2.4, '#fff', '#8b1e2d');
  P.seatRow(111, -2.2, 0, 6); P.seatRow(111, -0.2, Math.PI, 6);
  for (let i = 0; i < 6; i++) seats.push({ x: 109.5 + i * 0.6, z: -2.2, yaw: 0, y: 0.46, room: 'bus_stand', kind: 'waiting' }, { x: 112.5 - i * 0.6, z: -0.2, yaw: Math.PI, y: 0.46, room: 'bus_stand', kind: 'waiting' });
  P.chargingKiosk(117.5, -5.6, 0);
  P.framedArt(119.88, 1.9, -1.5, -Math.PI / 2, 1.7, 1.2, paint(400, 280, (g, w, h) => {
    g.fillStyle = '#0d47a1'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineWidth = 12; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(70, 150, 25 + i * 28, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(70, 150, 9, 0, Math.PI * 2); g.fill();
    write(g, [['FREE WI-FI', 52, '#fff'], ['मुफ़्त वाई-फ़ाई', 34, '#ffd23d'], ['Station_Free_WiFi', 26, '#bfe3ff'], ['No password!', 24, '#fff']], 270, 40, 240);
  }, true), W.steel);
  plane(paint(768, 288, (g, w, h) => {
    g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
    write(g, [['DEPARTURES · प्रस्थान', 40, '#ffb000']], w / 2, 8, w * 0.9);
    g.font = F(28, 600); g.textAlign = 'left'; g.fillStyle = '#ffb000';
    ['BUS 42   Deesa          10:15', 'BUS 7    Ambaji         10:40', 'TRAIN    Ahmedabad Exp. 11:05', 'TRAIN    Abu Road Pass. 12:20'].forEach((r, i) => g.fillText(r, 40, 90 + i * 48));
  }, true), 3.2, 1.2, 109, 2.6, -5.88, 0);
  P.waterCooler(119.3, 1.4);
  P.wallClock(102.13, 3.1, -4.5, Math.PI / 2);
  // platform, shed, track and the station name board
  flat(98, -12, 130, -6, k.mat('#bdb4a4'), 0.15);
  k.box(98, 0.15, -11.85, 130, 0.16, -11.6, k.mat('#f2c230'), { shadow: false });
  mm.push({ box: { minX: 98, maxX: 130, minZ: -12, maxZ: -6 }, color: '#bdb4a4' });
  k.model('Platform shed', 'Town', () => {
    for (let x = 104; x <= 124; x += 5) { k.box(x - 0.12, 0.15, -9.12, x + 0.12, 3.4, -8.88, k.mat('#2f6f8f', { metal: 0.4 })); k.collide(x - 0.14, -9.14, x + 0.14, -8.86); }
    roofs.push(k.roof(102, -11.2, 126, -6.6, 3.4, k.mat('#7f8c8d', { metal: 0.5, rough: 0.5 }), 0.2));
  });
  bench(107, -10.6, Math.PI / 2); bench(119, -10.6, Math.PI / 2);
  k.model('Station name board', 'Town', () => {
    for (const x of [125.2, 128.8]) { k.box(x - 0.06, 0.15, -9.06, x + 0.06, 2.6, -8.94, W.black); k.collide(x - 0.1, -9.1, x + 0.1, -8.9); }
  });
  for (const [z, r] of [[-9.07, Math.PI], [-8.93, 0]] as const) { const n = k.text('પાલનપુર · PALANPUR JN.', { size: 3.8, color: '#111', bg: '#f2c230', width: 1024, height: 192 }); n.position.set(127, 2.05, z); n.rotation.y = r; k.root.add(n); }
  // bus shelter and the parked bus
  k.model('Bus shelter', 'Town', () => {
    for (const x of [94.3, 102.7]) for (const z of [3.2, 5.4]) { k.box(x - 0.06, 0, z - 0.06, x + 0.06, 2.8, z + 0.06, W.steel); k.collide(x - 0.08, z - 0.08, x + 0.08, z + 0.08); }
    k.box(94.3, 0.3, 3.05, 102.7, 2.4, 3.12, W.glass); k.collide(94.3, 3.0, 102.7, 3.15);
    roofs.push(k.roof(94, 3, 103, 5.6, 2.8, k.mat('#2f6f8f', { metal: 0.4 }), 0.25));
  });
  P.seatRow(98.5, 3.55, 0, 12); for (let i = 0; i < 12; i++) seats.push({ x: 98.5 - 3.3 + i * 0.6, z: 3.55, yaw: 0, y: 0.46, room: 'bus_stand', kind: 'waiting' });
  const stop = k.text('बस स्टॉप · BUS STOP', { size: 2.4, color: '#fff', bg: '#2f6f8f', width: 1024, height: 128 }); stop.position.set(98.5, 2.55, 3.16); k.root.add(stop);
  P.bus(110, 7.4, 0, '#e8e2d0', '#c0392b', 'પાલનપુર ↔ ડીસા · 42', 'GSRTC · ગુજરાત એસ.ટી.');
  objects.push({ id: 'charging_kiosk', x: 117.5, z: -4.4, radius: 1.4, label: 'Free phone charging kiosk', zone: 'town' });
  objects.push({ id: 'station_wifi', x: 118.6, z: -1.5, radius: 1.4, label: 'Free Wi-Fi sign', zone: 'town' });

  // ---------- Temple (x -80..-70, z -30..-16) and park (x -102..-86, z -34..-12) ----------
  flat(-75.5, -15.4, -72.5, 9.8, W.stone);   // path from the temple steps to Station Road
  banyan(-63.5, -24);
  // park
  flat(-102, -34, -86, -12, k.mat('#5fa14a', { rough: 1 }), 0.05);
  mm.push({ box: { minX: -102, maxX: -86, minZ: -34, maxZ: -12 }, color: '#4f8f3f' });
  for (const [x1, z1, x2, z2] of [[-100, -32, -88, -30.6], [-100, -15.4, -88, -14], [-100, -32, -98.6, -14], [-89.4, -32, -88, -14]]) flat(x1, z1, x2, z2, W.sand, 0.07);
  k.model('Park hedge', 'Outdoor', () => {
    for (const [x1, z1, x2, z2] of [[-102, -34, -86, -33.4], [-102, -34, -101.4, -12], [-86.6, -34, -86, -12], [-102, -12.6, -89.6, -12]]) k.box(x1, 0, z1, x2, 0.8, z2, W.leafDark, { collide: true });
  });
  flat(-89.2, -12.6, -86.6, 9.8, W.stone);
  P.fountain(-94, -23); P.swingSet(-94, -29.5); P.flowerBed(-94, -17.5);
  bench(-99.3, -22, Math.PI / 2); bench(-99.3, -26, Math.PI / 2); bench(-88.7, -24, -Math.PI / 2);
  for (const [x, z, yaw] of [[-99.25, -22, -Math.PI / 2], [-99.25, -26, -Math.PI / 2], [-88.75, -24, Math.PI / 2]]) for (const a of [-0.5, 0.5]) seatAt('park', 'bench', x, z + a, yaw);
  tree(-100.5, -32.5, 1); tree(-87.5, -32.5, 1.1); tree(-100.5, -13.5, 0.9);
  k.model('Park sign', 'Outdoor', () => { for (const x of [-92.2, -89.9]) { k.box(x - 0.05, 0, -11.85, x + 0.05, 1.8, -11.75, W.black); k.collide(x - 0.08, -11.9, x + 0.08, -11.7); } });
  const ps = k.text('सजग पार्क · SAJAG PARK', { size: 2.3, color: '#fff', bg: '#2e7d32', width: 1024, height: 160 }); ps.position.set(-91.05, 1.55, -11.72); k.root.add(ps);
  // ---------- Furniture helpers ----------
  function rug(x1: number, z1: number, x2: number, z2: number, c1: string, c2: string) {
    const tex = canvasTexture((g, s) => {
      g.fillStyle = c1; g.fillRect(0, 0, s, s);
      g.strokeStyle = c2; g.lineWidth = 10; g.strokeRect(14, 14, s - 28, s - 28);
      g.lineWidth = 4; g.strokeRect(34, 34, s - 68, s - 68);
      g.fillStyle = c2;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.ellipse(s / 2 + Math.cos(a) * 40, s / 2 + Math.sin(a) * 40, 22, 9, a, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(s / 2, s / 2, 16, 0, Math.PI * 2); g.fillStyle = '#fff4d6'; g.fill();
    });
    P.rug(x1, z1, x2, z2, tex);
  }

  // =========================================================== THE CITY (city/*.ts) ===========================================================
  // at 'low' the street surfaces are plain colours: they merge into each cell's single vertex-coloured mesh
  const asphaltC = quality === 'low' ? k.mat('#3b3d44', { rough: 0.95 }) : new THREE.MeshStandardMaterial({ map: noiseTexture('#3b3d44', '#1d1e22', 6000), roughness: 0.95 });
  const footC = quality === 'low' ? k.mat('#c9c1b0', { rough: 0.9 }) : new THREE.MeshStandardMaterial({ map: tileTexture('#c9c1b0', '#b5ab98', 4), roughness: 0.9 });
  for (const m of [asphaltC, footC] as THREE.MeshStandardMaterial[]) { const t = m.map; if (!t) continue; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); }
  const marking = k.mat('#f2f0e8');   // plain: merges into each cell's vertex-coloured mesh (lifted 1 cm, detail layer)
  const mmC = { base: [] as { box: AABB; color: string }[], roads: [] as { box: AABB; color: string }[], top: [] as { box: AABB; color: string }[] };
  const ctx: Ctx = {
    k, cells, P, W, GL, wood, darkWood, quality, rnd, objects, mm: mmC, roofs, animated,
    loc: (id, name, x, z, zone = 'town') => { cityLocs.push({ id, name, x, z, zone }); },
    seats, walkways, crowd: crowdSpots, landmarks, reserved: [], pools,
    mats: {
      asphalt: asphaltC, footpath: footC, marking, rail: k.mat('#8a8f96', { metal: 0.7, rough: 0.35 }),
      water: new THREE.MeshStandardMaterial({ color: '#3f86a8', roughness: 0.12, metalness: 0.2 }),
      winLit: W.window, winDark: k.mat('#3a4a55', { rough: 0.2 }),
      marble: new THREE.MeshStandardMaterial({ map: tileTexture('#f1ece2', '#ddd5c6', 6), roughness: 0.3 }),
    },
    bld, wins, sign, plate, paint, write, chart, plane,
    board: (text, x, y, z, rot, size, color, bg, height = 128) => {
      const sg = atlas.sign(text, null, color, bg);
      const h = Math.max(size / 4, (size * height) / 1024);
      cells.geo(atlas.quad(sg, x + Math.sin(rot) * 0.03, y, z + Math.cos(rot) * 0.03, rot, size, h), sg.mat, 'static', [x, z], false);
      cells.geo(atlas.quad(sg, x - Math.sin(rot) * 0.03, y, z - Math.cos(rot) * 0.03, rot + Math.PI, size, h), sg.mat, 'static', [x, z], false);
      const ax = Math.abs(Math.cos(rot)) * (size / 2 + 0.05) + Math.abs(Math.sin(rot)) * 0.015, az = Math.abs(Math.sin(rot)) * (size / 2 + 0.05) + Math.abs(Math.cos(rot)) * 0.015;
      cells.box(x - ax, y - h / 2 - 0.06, z - az, x + ax, y + h / 2 + 0.06, z + az, '#2a2d33');
      if (y < 3) for (const s of [-1, 1]) { const px = x + Math.cos(rot) * s * (size / 2 - 0.1), pz = z - Math.sin(rot) * s * (size / 2 - 0.1); cells.box(px - 0.05, 0, pz - 0.05, px + 0.05, y - h / 2, pz + 0.05, '#2a2d33'); k.collide(px - 0.07, pz - 0.07, px + 0.07, pz + 0.07); }
    },
    atlasSign: (top, bottom, fg, bg) => atlas.sign(top, bottom, fg, bg),
    atlasQuad: (sg, x, y, z, rot, w, h) => { cells.geo(atlas.quad(sg, x, y, z, rot, w, h), sg.mat, 'static', [x, z], false); },
  };
  // school walkways (main corridor, middle-school veranda, campus paths, the running track) and school crowds
  walkways.push(
    { points: [[-34.5, 33.5], [-21, 33.5], [-7, 33.5], [7, 33.5], [21, 33.5], [34.5, 33.5]], loop: false, zone: 'school', busy: 0.8 },
    { points: [[-35, 102.4], [-20, 102.4], [-5, 102.4], [10, 102.4], [25, 102.4], [35, 102.4]], loop: false, zone: 'school', busy: 0.7 },
    { points: [[0, 17.5], [0, 21], [0, 25], [0, 30], [0, 33.5], [0, 40], [0, 47.5], [0, 60], [-3, 80], [-3, 98], [0, 102.4]], loop: false, zone: 'school', busy: 0.6 },
    { points: Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return [+(17 + Math.cos(a) * 15.5).toFixed(2), +(74 + Math.sin(a) * 21).toFixed(2)] as [number, number]; }), loop: true, zone: 'school', busy: 0.4 },
    { points: [[-28, 79], [-28, 87], [-28, 95]], loop: false, zone: 'school', busy: 0.2 },
  );
  crowdSpots.push(
    { x: 17, z: 64, radius: 4, count: 8, zone: 'school', activity: 'play' }, { x: 6, z: 22.6, radius: 2.5, count: 4, zone: 'school', activity: 'chat' },
    { x: -10, z: 102.4, radius: 2.5, count: 4, zone: 'school', activity: 'chat' }, { x: -14, z: 33.5, radius: 1.5, count: 3, zone: 'school', activity: 'chat' },
    { x: 26, z: 40.5, radius: 2, count: 4, zone: 'school', activity: 'eat' }, { x: -34.5, z: 87, radius: 2, count: 3, zone: 'school', activity: 'chat' },
  );
  const stats: Record<string, number> = {};
  let t0 = cells.tris();
  for (const [name, fn] of [['landmarks', buildLandmarks], ['places', buildPlaces], ['civic', buildCivic], ['airport', buildAirport], ['streets', buildStreets], ['fill', buildFill]] as const) { fn(ctx); const t = cells.tris(); stats[name] = t - t0; t0 = t; }
  // nudge walkway points and crowd spots off anything solid (walls inside footpaths, posts, benches)
  {
    const solidAt = (x: number, z: number, r: number) => k.colliders.some((q) => (q.maxY ?? 9) > 0.3 && x + r > q.minX && x - r < q.maxX && z + r > q.minZ && z - r < q.maxZ);
    const nudge = (x: number, z: number): [number, number] => {
      if (!solidAt(x, z, 0.36)) return [x, z];
      for (let d = 0.4; d <= 3.2; d += 0.4) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, nx = x + Math.cos(a) * d, nz = z + Math.sin(a) * d; if (!solidAt(nx, nz, 0.36)) return [+nx.toFixed(2), +nz.toFixed(2)]; }
      return [x, z];
    };
    for (const w of walkways) w.points = w.points.map(([x, z]) => nudge(x, z));
    for (const cs of crowdSpots) [cs.x, cs.z] = nudge(cs.x, cs.z);
  }
  const graph = buildGraph();
  const stands = STANDS.map((s) => ({ ...s, node: nearestNode(graph, s.x, s.z) }));

  // ---------- Locations ----------
  const L = (id: string, name: string, x: number, z: number, zone: Zone): [string, Location] => [id, { id, name, x, z, zone }];
  const locations: Record<string, Location> = Object.fromEntries([
    L('living', 'Living room', 0.5, 4.5, 'home'), L('kitchen', 'Kitchen', 9.5, 1.8, 'home'), L('study', 'Study', -7.5, 4, 'home'),
    L('bedroom', 'Your bedroom', -7.5, -4.5, 'home'), L('didi_room', "Priya Didi's room", -0.5, -4.6, 'home'), L('dadaji_room', "Dadaji's room", 5.5, -4.6, 'home'),
    L('reception', 'Reception', 6.7, 26.2, 'school'), L('computer_lab', 'Computer lab', -28.5, 28, 'school'), L('library', 'Library', -15, 27.2, 'school'),
    L('teachers_room', "Teachers' room", 15, 25.6, 'school'), L('science_lab', 'Science lab', 29, 28.2, 'school'), L('classroom_a', 'Classroom 8 A', -29, 42.5, 'school'),
    L('classroom_b', 'Classroom 8 B', -15, 42.5, 'school'), L('corridor', 'Corridor', 0, 40, 'school'), L('cafeteria', 'Cafeteria', 31, 38.8, 'school'),
    L('auditorium', 'Auditorium', -31, 64, 'school'), L('exam_hall', 'Exam hall (auditorium)', -22.5, 65, 'school'), L('garden', 'School garden', -24.5, 87, 'school'), L('playground', 'Playground', 17, 66, 'school'),
    L('datacenter', 'Data Center', -50, -4, 'datacenter'),
    // middle school block
    L('principal_office', "Principal's office", -29, 110, 'school'), L('class_7b', 'Class 7 B', -11, 107, 'school'), L('class_7b_front', 'Class 7 B (teacher)', -11, 122, 'school'),
    L('maths_room', 'Maths room', 10, 107.5, 'school'), L('art_room', 'Art & music room', 27, 108, 'school'),
    // town
    L('police', 'Police Station & Cyber Cell', -62.5, 25, 'town'), L('post_office', 'Post Office', -96.5, 25.5, 'town'),
    L('market', 'Market', 65, 31, 'town'), L('bank', 'Nagar Bank', 96, 26.5, 'town'),
    L('mobile_shop', 'Mobile Point', 83, 4.3, 'town'), L('bus_stand', 'Palanpur Junction (station)', 110.5, -4.3, 'town'),
    L('auto_stand', 'Palanpur Junction auto stand', 131, 8.2, 'town'),
  ]);
  for (const l of cityLocs) locations[l.id] = l;

  // ---------- Night: pools of light under the street lights (one merged, additive mesh) ----------
  const poolTex = canvasTexture((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,214,140,0.9)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 128);
  poolTex.wrapS = poolTex.wrapT = THREE.ClampToEdgeWrapping;
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const poolMesh = new THREE.Mesh(mergeGeometries([[0, -100], ...pools].map(([x, z]) => new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(x, 0.15, z)), false)!, poolMat);
  poolMesh.userData.dynamic = true; poolMesh.visible = false; poolMesh.renderOrder = 2; k.root.add(poolMesh);
  const nightMats: { m: THREE.MeshStandardMaterial; day: THREE.Color; night: THREE.Color; di: number; ni: number }[] = [
    { m: W.window, day: new THREE.Color('#6aa9c4'), night: new THREE.Color('#ffbf66'), di: 0.25, ni: 1.15 },
    { m: W.lamp, day: new THREE.Color('#ffd98a'), night: new THREE.Color('#ffd98a'), di: 1.4, ni: 3.2 },
    ...Object.values(GL).map((m) => ({ m, day: m.emissive.clone(), night: m.emissive.clone(), di: 0.25, ni: 2.6 })),
  ];
  let lastNight = -1;
  /** f = 0 full day .. 1 full night: window glass glows warm, street lamps, light pools and shop sign light bars light up. */
  const night = (f: number) => {
    f = Math.min(1, Math.max(0, f));
    if (Math.abs(f - lastNight) <= 0.01 && !((f === 0 || f === 1) && f !== lastNight)) return;
    lastNight = f;
    for (const n of nightMats) { n.m.emissive.copy(n.day).lerp(n.night, f); n.m.emissiveIntensity = n.di + (n.ni - n.di) * f; }
    poolMat.opacity = 0.55 * Math.max(0, (f - 0.3) / 0.7);
    poolMesh.visible = poolMat.opacity > 0.01;
    atlas.night(f);
  };

  // ---------- File everything into the 64 m cells (merged per material, distance-culled; walls stay fadeable) ----------
  cells.ingest(k, new Set<THREE.Object3D>([ground]), roofs, roofs.map((r) => r.userData.footprint as AABB));
  cells.finalize(k.root);

  return {
    kit: k, locations, objects, roofs, animated,
    zones: [
      { zone: 'home', box: { minX: -13.5, maxX: 13.5, minZ: -10.5, maxZ: 10 } },
      { zone: 'school', box: { minX: -46, maxX: 46, minZ: 20, maxZ: 134.4 } },
      { zone: 'datacenter', box: { minX: -62, maxX: -44, minZ: -12, maxZ: 4 } },
      { zone: 'home', box: { minX: 13, maxX: 22.5, minZ: -10, maxZ: 9.6 } },
      { zone: 'town', box: { minX: EXTENT.minX, maxX: EXTENT.maxX, minZ: EXTENT.minZ, maxZ: EXTENT.maxZ } },
    ],
    dcDoor: { mesh: dcDoorMesh, collider: dcCollider },
    computerScreens: { home: homeScreen },
    spawn: new THREE.Vector3(-7.5, 0, -4.2),
    minimap: { rects: [...mmC.base, ...mmC.roads, ...mm, ...mmC.top] },
    night,
    roads: graph, seats, stands, walkways, crowdSpots, landmarks,
    bikeSpot: { x: 19.5, z: 5.6, yaw: 0 },
    cityStats: stats,
  };
}
