// Builds the whole explorable town: Gruham (home), the road, Shri Ram Vidyalaya campus and the Data Center.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeProps } from './props';
import { WorldKit, tileTexture, woodTexture, noiseTexture, canvasTexture, type AABB } from './builders';

export type Zone = 'home' | 'school' | 'datacenter' | 'town';

export interface Location { id: string; name: string; x: number; z: number; zone: Zone }
export interface WorldObject { id: string; x: number; z: number; radius: number; label: string; zone: Zone }

export interface BuiltWorld {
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
  const { streetLight, autoRickshaw, chaiStall, bush, tree, banyan, sofa, armchair, chair, desk, bed, bookshelf, poster, plant, bench } = P;

  // ---------- Ground, sky-side terrain ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), grass);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  k.root.add(ground);
  // distant hills
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 210 + rnd() * 60;
    const h = 25 + rnd() * 45;
    P.hill(Math.cos(a) * r, Math.sin(a) * r, h, 40 + rnd() * 40, k.mat(i % 2 ? '#5f8a56' : '#6d9660', { rough: 1 }));
  }

  // ---------- Road ----------
  const road = new THREE.Mesh(new THREE.PlaneGeometry(400, 6), asphalt);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, 14); road.receiveShadow = true;
  k.root.add(road);
  for (let x = -195; x < 200; x += 6) k.box(x, 0.035, 13.92, x + 3, 0.045, 14.08, W.white, { shadow: false });
  for (let s = 0; s < 6; s++) k.box(-2.2 + s * 0.8, 0.04, 11.2, -1.8 + s * 0.8, 0.05, 16.8, W.white, { shadow: false }); // zebra crossing
  k.box(-200, 0, 9.8, 200, 0.12, 11, W.stone, { shadow: false });
  k.box(-200, 0, 17, 200, 0.12, 18.2, W.stone, { shadow: false });
  for (let x = -90; x <= 90; x += 22) streetLight(x, 10.4, 1);
  for (let x = -79; x <= 90; x += 22) streetLight(x, 17.6, -1);
  mm.push({ box: { minX: -200, maxX: 200, minZ: 11, maxZ: 17 }, color: '#4a4c55' });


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
  const plate = k.text('गृहम · GRUHAM', { size: 2.4, color: '#5b2a12', bg: '#f6e7c8' });
  plate.position.set(-3.9, 2.25, 8.22); k.root.add(plate); k.fadeWithWall(plate, { minX: -5.1, maxX: -2.7, minZ: 8.15, maxZ: 8.25 });
  k.box(-1.2, 0, 8, 2.2, 0.15, 10, W.stone, { shadow: false });
  k.box(-1.0, 0, 10, 2.0, 0.08, 10.35, W.stone, { shadow: false });
  for (const [x1, x2] of [[-13, -1.5], [2.5, 13]]) k.box(x1, 0, 9.4, x2, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, -12.8, 0.9, 9.6, W.brick, { collide: true });
  k.box(12.8, 0, -10, 13, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, 13, 0.9, -9.8, W.brick, { collide: true });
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
  k.box(-46, 0, 100, 46, 1.4, 100.4, W.schoolBand, { collide: true });
  k.box(-46.2, 0, 20, -45.8, 1.4, 100, W.schoolBand, { collide: true });
  k.box(45.8, 0, 20, 46.2, 1.4, 100, W.schoolBand, { collide: true });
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
  k.box(-36.1, 3.0, 23.85, 36.1, 3.3, 23.95, W.schoolBand, { shadow: false });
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
  k.box(-2.4, 3.4, 22.1, 2.4, 3.65, 23.9, W.schoolBand);
  k.box(-2.5, 3.65, 22.0, 2.5, 3.75, 23.95, k.mat('#e8c9a8'));
  k.box(-1.8, 0, 23.3, 1.8, 0.1, 23.9, W.stone, { shadow: false });
  });
  mm.push({ box: { minX: -36, maxX: 36, minZ: 24, maxZ: 46 }, color: '#d9a27a' });
  const schoolSign = k.text('Shri Ram Vidyalaya · Est. 1987', { size: 6, color: '#8f3f2b', bg: '#f5ecd9', width: 1024, height: 128 });
  schoolSign.position.set(0, 3.0, 23.8); schoolSign.rotation.y = Math.PI; k.root.add(schoolSign);

  // Reception (-8..8, 24..32)
  P.receptionDesk(0, 29);
  sofa(-6.5, 25.2, 0, W.fabricRed, 2.4);
  plant(7.3, 24.7); plant(-7.3, 31.3);
  P.noticeBoard(6.4, 31.8);
  objects.push({ id: 'notice_board', x: 6.4, z: 30.8, radius: 1.4, label: 'Notice board', zone: 'school' });
  const emblem = k.text('ज्ञानं परमं बलम्', { size: 3, color: '#8f3f2b', bg: '#f5ecd9' }); emblem.position.set(0, 2.5, 31.88); emblem.rotation.y = Math.PI; k.root.add(emblem);

  // Computer lab (-36..-22, 24..32)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = -34 + c * 3.8, z = 25.4 + r * 2.1;
    P.labDesk(x, z);
    for (let s = 0; s < 2; s++) P.labMonitor(x + 0.4 + s * 1.5, z);
  }
  P.board('Whiteboard', [-35.85, 28.25], 4.5, 'z', 1);
  P.serverCabinet(-23.2, 31.1);
  objects.push({ id: 'lab_computer', x: -32.4, z: 27.3, radius: 1.3, label: 'Lab computer', zone: 'school' });
  // Library (-22..-8, 24..32)
  for (let i = 0; i < 4; i++) bookshelf(-20.8 + i * 3.4, 24.35, 0, 2.8);
  for (let i = 0; i < 2; i++) P.readingTable(-17 + i * 6, 29.25);
  for (let i = 0; i < 3; i++) bookshelf(-21.85, 26 + i * 2, Math.PI / 2, 1.6);
  objects.push({ id: 'library_shelf', x: -15, z: 25.6, radius: 1.5, label: 'Prahari notebook shelf', zone: 'school' });
  // Teachers' room (8..22, 24..32)
  P.staffTable(15, 28.2);
  for (let i = 0; i < 4; i++) { chair(11.8 + i * 2, 26.4, 0, W.fabricBlue); chair(11.8 + i * 2, 30, Math.PI, W.fabricBlue); }
  P.almirah(21.45, 25.4);
  P.waterCooler(9, 31.55);
  // Science lab (22..36, 24..32)
  for (let r = 0; r < 2; r++) {
    const z = 25.6 + r * 3.2;
    P.scienceBench(z);
  }
  const periodic = k.text('H He Li Be B C N O F Ne', { size: 4, color: '#22423a', bg: '#e8f4ef' }); periodic.position.set(29, 2.4, 31.88); periodic.rotation.y = Math.PI; k.root.add(periodic);
  // Classrooms (-36..-22 and -22..-8, 35..46)
  for (const [x0, label] of [[-36, '8 A'], [-22, '8 B']] as const) {
    P.board('Blackboard', [x0 + 0.125, 40.5], 7, 'z', 1);
    P.board('Blackboard', [x0 + 7, 45.875], 13.8, 'x', -1);
    const cl = k.text(label, { size: 1.4, color: '#fff', bg: '#c4653a' }); cl.position.set(x0 + 7, 3.1, 35.12); k.root.add(cl);
    P.teacherDesk(x0 + 2.5, 44);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const dx = x0 + 3.4 + c * 2.6, dz = 37.2 + r * 2;
      P.studentDesk(dx, dz, rnd() < 0.3);
    }
  }
  // Corridor / atrium (-8..8, 35..46): lockers, trophies, benches
  for (let i = 0; i < 6; i++) P.locker(-7.5, 36.425 + i * 0.9, ['#3d5a99', '#2f8f83'][i % 2], i + 1);
  P.trophyCabinet(6.8, 37);
  P.corridorBench(0, 44.3);
  // Cafeteria (8..36, 35..46)
  P.canteenCounter(32.9, 36.6);
  P.qrStand(35.45, 36.85);
  const menu = k.text('Samosa ₹15 · Chai ₹10 · Poha ₹25', { size: 5, color: '#fff4d6', bg: '#22423a', width: 1024, height: 128 }); menu.position.set(32.8, 2.6, 45.85); menu.rotation.y = Math.PI; k.root.add(menu);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = 11 + c * 6, z = 38.4 + r * 4;
    P.canteenTable(x, z);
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
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { if (c === 4) continue; chair(-30 + r * 2.3, 57 + c * 2, -Math.PI / 2, W.fabricRed); }
  mm.push({ box: { minX: -40, maxX: -16, minZ: 54, maxZ: 74 }, color: '#c98a6a' });
  const audSign = k.text('Auditorium', { size: 3, color: '#fff', bg: '#8f3f2b' }); audSign.position.set(-15.85, 4.4, 64); audSign.rotation.y = Math.PI / 2; k.root.add(audSign);

  // Garden (-40..-16, 78..96)
  k.box(-40, 0, 78, -16, 0.06, 96, W.green, { shadow: false });
  k.box(-29, 0, 78, -27, 0.08, 96, W.sand, { shadow: false });
  P.fountain(-28, 87);
  for (const [x, z] of [[-35, 81], [-21, 81], [-35, 93], [-21, 93]]) P.flowerBed(x, z);
  for (const z of [84, 90]) bench(-24.5, z, Math.PI / 2);
  tree(-38, 89, 1.2); tree(-18, 85, 1.0); tree(-33, 96, 0.9);
  mm.push({ box: { minX: -40, maxX: -16, minZ: 78, maxZ: 96 }, color: '#4f8f3f' });

  // Playground (-6..40, 52..96)
  k.box(-6, 0, 52, 40, 0.05, 96, k.mat('#7cab55', { rough: 1 }), { shadow: false });
  const trackGeo = new THREE.RingGeometry(14, 17, 48, 1);
  const trackM = new THREE.Mesh(trackGeo, W.track); trackM.rotation.x = -Math.PI / 2; trackM.scale.set(1, 1.35, 1); trackM.position.set(17, 0.07, 74); trackM.receiveShadow = true; trackM.userData.dynamic = true; k.root.add(trackM);
  P.goalpost(56, 0); P.goalpost(92, Math.PI);
  P.hoop(36, 74);
  mm.push({ box: { minX: -6, maxX: 40, minZ: 52, maxZ: 96 }, color: '#86b562' });

  // ---------- Town dressing ----------
  // neighbours' houses north of road
  const houseCols = ['#f2d0a4', '#cfe3c4', '#f0c3c3', '#c9d8ef', '#f5e1a8'];
  const houses: [number, number][] = [[24, -2], [38, -4], [52, 0], [-26, -26], [24, -26], [66, -3], [-80, -2], [-96, 0]];
  houses.forEach(([x, z], i) => P.neighbourHouse(x, z, i, houseCols, W.roofHome, mm));
  // chai stall + auto rickshaw by the road
  chaiStall(17, 7.9);
  autoRickshaw(24, 15.4);
  // banyan tree near the gate
  banyan(-14, 18.8);
  // scattered trees
  const avoid: AABB[] = [
    { minX: -16, maxX: 16, minZ: -12, maxZ: 12 }, { minX: -200, maxX: 200, minZ: 8, maxZ: 20 }, { minX: -48, maxX: 48, minZ: 18, maxZ: 102 },
    { minX: -66, maxX: -38, minZ: -16, maxZ: 8 }, ...houses.map(([x, z]) => ({ minX: x - 7, maxX: x + 7, minZ: z - 7, maxZ: z + 7 })),
  ];
  let placed = 0;
  for (let i = 0; i < 400 && placed < (quality === 'low' ? 40 : 90); i++) {
    const x = (rnd() - 0.5) * 260, z = (rnd() - 0.5) * 260;
    if (avoid.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)) continue;
    tree(x, z, 0.8 + rnd() * 0.7);
    placed++;
  }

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

  // ---------- Locations ----------
  const L = (id: string, name: string, x: number, z: number, zone: Zone): [string, Location] => [id, { id, name, x, z, zone }];
  const locations: Record<string, Location> = Object.fromEntries([
    L('living', 'Living room', 0.5, 4.5, 'home'), L('kitchen', 'Kitchen', 9.5, 1.8, 'home'), L('study', 'Study', -7.5, 4, 'home'),
    L('bedroom', 'Your bedroom', -7.5, -4.5, 'home'), L('didi_room', "Priya Didi's room", -0.5, -4.6, 'home'), L('dadaji_room', "Dadaji's room", 5.5, -4.6, 'home'),
    L('reception', 'Reception', 0, 27.4, 'school'), L('computer_lab', 'Computer lab', -29, 33.2, 'school'), L('library', 'Library', -15, 27.2, 'school'),
    L('teachers_room', "Teachers' room", 15, 25.6, 'school'), L('science_lab', 'Science lab', 29, 28.2, 'school'), L('classroom_a', 'Classroom 8 A', -29, 42.5, 'school'),
    L('classroom_b', 'Classroom 8 B', -15, 42.5, 'school'), L('corridor', 'Corridor', 0, 40, 'school'), L('cafeteria', 'Cafeteria', 31, 38.8, 'school'),
    L('auditorium', 'Auditorium', -31, 64, 'school'), L('garden', 'School garden', -24.5, 87, 'school'), L('playground', 'Playground', 17, 66, 'school'),
    L('datacenter', 'Data Center', -50, -4, 'datacenter'),
  ]);

  // ---------- Merge static meshes by material (big draw-call saving) ----------
  optimize(k.root, new Set<THREE.Object3D>([...k.fadeables, ...roofs]), roofs.map((r) => r.userData.footprint as AABB), k.occluders);

  return {
    kit: k, locations, objects, roofs, animated,
    zones: [
      { zone: 'home', box: { minX: -13.5, maxX: 13.5, minZ: -10.5, maxZ: 10 } },
      { zone: 'school', box: { minX: -46, maxX: 46, minZ: 20, maxZ: 100 } },
      { zone: 'datacenter', box: { minX: -62, maxX: -44, minZ: -12, maxZ: 4 } },
    ],
    dcDoor: { mesh: dcDoorMesh, collider: dcCollider },
    computerScreens: { home: homeScreen },
    spawn: new THREE.Vector3(-7.5, 0, -4.2),
    minimap: { rects: mm },
  };
}

/**
 * Merge static meshes by material to cut draw calls. Furniture under a roof stays separate
 * (as an occluder) so the camera can fade it when it hides the player.
 */
function optimize(root: THREE.Object3D, keep: Set<THREE.Object3D>, indoor: AABB[], occluders: THREE.Mesh[]) {
  root.updateMatrixWorld(true);
  const tmp = new THREE.Box3();
  const skip = (m: THREE.Mesh) => {
    if (!m.isMesh || m.userData.dynamic || m.userData.baseMat || Array.isArray(m.material)) return true;
    let p: THREE.Object3D | null = m;
    while (p) { if (keep.has(p)) return true; p = p.parent; }
    return false;
  };
  const isIndoor = (b: THREE.Box3) => {
    if (b.max.y - b.min.y < 0.45 || b.max.y < 0.6) return false; // rugs, floors, low clutter never block the view
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    return indoor.some((f) => cx > f.minX && cx < f.maxX && cz > f.minZ && cz < f.maxZ);
  };
  // Bounding box of every model instance: a piece of furniture fades (and is merged) as a whole.
  const instBox = new Map<number, THREE.Box3>();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (skip(m) || m.userData.inst === undefined) return;
    const b = instBox.get(m.userData.inst) ?? new THREE.Box3();
    instBox.set(m.userData.inst, b.union(tmp.setFromObject(m)));
  });
  const prep = (m: THREE.Mesh) => {
    // Everything is merged non-indexed: rounded boxes, tori and icosahedra come that way, boxes do not.
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    return g.attributes.uv ? g : null;
  };
  // Opaque, untextured, non-glowing materials can share one vertex-coloured material per roughness/metal step.
  const plainMats = new Map<string, THREE.MeshStandardMaterial>();
  const plainKey = (mt: THREE.Material) => {
    const s = mt as THREE.MeshStandardMaterial;
    if (!s.isMeshStandardMaterial || s.map || s.transparent || s.vertexColors || s.side !== THREE.FrontSide) return null;
    if (s.emissive && (s.emissive.r + s.emissive.g + s.emissive.b) * s.emissiveIntensity > 0.01) return null;
    return `${Math.round(s.roughness * 4)}:${Math.round(s.metalness * 2)}`;
  };
  const plainMat = (key: string) => {
    let pm = plainMats.get(key);
    if (!pm) { const [r, mt] = key.split(':').map(Number); pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r / 4, metalness: mt / 2 }); plainMats.set(key, pm); }
    return pm;
  };
  type Bucket = { geos: THREE.BufferGeometry[]; cast: boolean; material: THREE.Material; occ?: THREE.Box3 };
  const buckets = new Map<string, Bucket>();
  const matId = new Map<THREE.Material, number>();
  const remove: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (skip(m)) return;
    let material = m.material as THREE.Material;
    const pk = plainKey(material);
    const ib = m.userData.inst !== undefined ? instBox.get(m.userData.inst)! : null;
    const ownBox = ib ? null : tmp.setFromObject(m).clone();
    let occ = ib ? (isIndoor(ib) ? ib : null) : (isIndoor(ownBox!) ? ownBox : null);
    // Small trim (knobs, books, pins, cups) never hides the player: merge it with the static scenery
    // instead of giving every instance one more draw call per material.
    if (occ && ib) { const own = tmp.setFromObject(m); if (own.max.y - own.min.y < 0.5 && Math.max(own.max.x - own.min.x, own.max.z - own.min.z) < 0.7) occ = null; }
    if (occ && !ib) { m.userData.occBox = occ; occluders.push(m); return; } // loose indoor mesh: fade on its own
    const g = prep(m);
    if (!g) return;
    if (pk) { // bake the colour into the vertices so all plain-coloured parts share one material
      const c = (material as THREE.MeshStandardMaterial).color;
      const n = g.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      material = plainMat(pk);
    }
    if (!matId.has(material)) matId.set(material, matId.size);
    const key = occ ? `o${m.userData.inst}:${matId.get(material)}` : `s${matId.get(material)}`;
    const bucket = buckets.get(key) ?? { geos: [], cast: false, material, occ: occ ?? undefined };
    bucket.geos.push(g); bucket.cast ||= m.castShadow;
    buckets.set(key, bucket);
    remove.push(m);
  });
  for (const m of remove) m.parent?.remove(m);
  for (const { geos, cast, material, occ } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    root.add(mesh);
    if (occ) { mesh.userData.occBox = occ; occluders.push(mesh); }
  }
}
