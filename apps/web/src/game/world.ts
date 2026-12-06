// Builds the whole explorable town: Gruham (home), the road, Shri Ram Vidyalaya campus and the Data Center.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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
    k.model('Distant hill', 'Terrain', () => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(40 + rnd() * 40, h, 7), k.mat(i % 2 ? '#5f8a56' : '#6d9660', { rough: 1 }));
    hill.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
    hill.userData.dynamic = true;
    k.root.add(hill);
    });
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

  function streetLight(x: number, z: number, dir: number) { k.model('Street light', 'Town', () => {
    k.cyl(x, 0, z, 0.07, 0.1, 5.5, W.black);
    k.box(x - 0.05, 5.4, z, x + 0.05, 5.5, z + dir * 1.2, W.black, { shadow: false });
    const bulb = k.box(x - 0.2, 5.3, z + dir * 1.0, x + 0.2, 5.42, z + dir * 1.4, W.lamp, { shadow: false });
    bulb.userData.dynamic = true;
    k.collide(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
    });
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
  k.wall(-11, 0, 11, 0, H, W.homeWall, [{ at: 3.5, w: 1.3 }, { at: 11.5, w: 2.6 }, { at: 19, w: 1.3 }]);
  for (const x of [-4, 3, 8]) k.wall(x, -8, x, -2, H, W.homeWall);
  for (const x of [-4, 5]) k.wall(x, 0, x, 8, H, W.homeWall);
  // decorative windows on the outside + accent band
  for (const x of [-8, -1, 8]) k.box(x - 0.9, 1.1, 8.11, x + 0.9, 2.2, 8.16, W.window, { shadow: false, fade: true });
  for (const x of [-7.5, -0.5, 5.5]) k.box(x - 0.8, 1.2, -8.16, x + 0.8, 2.2, -8.11, W.window, { shadow: false, fade: true });
  k.box(-11.15, 2.75, 8.08, 11.15, 3.0, 8.18, W.homeAccent, { shadow: false, fade: true });
  roofs.push(k.roof(-11, -8, 11, 8, H, W.roofHome, 0.6));
  });
  mm.push({ box: { minX: -11, maxX: 11, minZ: -8, maxZ: 8 }, color: '#e0a458' });
  // nameplate + porch + boundary
  const plate = k.text('गृहम · GRUHAM', { size: 2.4, color: '#5b2a12', bg: '#f6e7c8' });
  plate.position.set(-2.2, 2.4, 8.2); k.root.add(plate); k.fadeWithWall(plate, { minX: -3.4, maxX: -1, minZ: 8.15, maxZ: 8.25 });
  k.box(-1.2, 0, 8, 2.2, 0.15, 10, W.stone, { shadow: false });
  for (const [x1, x2] of [[-13, -1.5], [2.5, 13]]) k.box(x1, 0, 9.4, x2, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, -12.8, 0.9, 9.6, W.brick, { collide: true });
  k.box(12.8, 0, -10, 13, 0.9, 9.6, W.brick, { collide: true });
  k.box(-13, 0, -10, 13, 0.9, -9.8, W.brick, { collide: true });
  // tulsi planter
  k.model('Tulsi planter', 'Home furniture', () => { k.box(-6.2, 0, 8.8, -5.2, 0.8, 9.3, W.brick, { collide: true });
  bush(-5.7, 0.8, 9.05, 0.35); });

  // Living room (x -4..5, z 0..8)
  rug(-1.5, 2.2, 3.4, 6.6, '#9b2d3a', '#e0a458');
  sofa(0.5, 6.9, 0, W.fabricTeal, 3.2);
  sofa(-3.1, 4, Math.PI / 2, W.fabricTeal, 2);
  k.model('Coffee table', 'Home furniture', () => { k.box(-0.6, 0, 3.6, 1.6, 0.45, 4.8, wood, { collide: true }); });
  // TV unit
  k.model('TV and TV unit', 'Home appliance', () => { k.box(-1.2, 0, 0.15, 2.2, 0.55, 0.7, darkWood, { collide: true });
  const tv = k.box(-0.9, 0.9, 0.3, 1.9, 2.4, 0.38, W.screen, {}); tv.userData.dynamic = true;
  k.box(-1.0, 0.8, 0.25, 2.0, 2.5, 0.3, W.black, {}); });
  objects.push({ id: 'tv', x: 0.5, z: 1.6, radius: 1.6, label: 'TV', zone: 'home' });
  // router on a small shelf
  k.model('Wi-Fi router on shelf', 'Home appliance', () => { k.box(3.6, 0, 0.2, 4.6, 0.9, 0.7, wood, { collide: true });
  k.box(3.8, 0.9, 0.3, 4.4, 1.0, 0.6, W.white);
  for (let i = 0; i < 3; i++) k.box(3.85 + i * 0.22, 1.0, 0.42, 3.88 + i * 0.22, 1.35, 0.45, W.white);
  const led = k.box(3.9, 0.95, 0.6, 4.0, 0.98, 0.62, W.teal, { shadow: false }); led.userData.dynamic = true; });
  objects.push({ id: 'router', x: 4.1, z: 1.2, radius: 1.2, label: 'Wi-Fi router', zone: 'home' });
  plant(4.4, 7.4); plant(-3.5, 7.4);
  // jhula (swing)
  k.model('Jhula (swing)', 'Home furniture', () => { k.box(2.6, 2.9, 2.2, 4.6, 2.95, 2.4, darkWood);
  k.box(2.7, 0.55, 2.0, 4.5, 0.65, 2.7, darkWood, { collide: true });
  for (const x of [2.75, 4.45]) k.box(x, 0.65, 2.28, x + 0.04, 2.9, 2.32, W.metal, { shadow: false }); });
  // Kitchen (x 5..11, z 0..8)
  k.model('Kitchen counter (L-shaped)', 'Home furniture', () => { k.box(10.3, 0, 0.2, 11, 0.95, 6.5, k.mat('#e6e0d2'), { collide: true });
  k.box(10.25, 0.95, 0.2, 11, 1.0, 6.5, k.mat('#3a3a40', { rough: 0.3 }));
  k.box(5.2, 0, 0.2, 10.3, 0.95, 0.85, k.mat('#e6e0d2'), { collide: true });
  k.box(5.2, 0.95, 0.15, 10.3, 1.0, 0.85, k.mat('#3a3a40', { rough: 0.3 })); });
  k.model('Gas stove with pots', 'Home appliance', () => { k.box(10.5, 1.0, 2, 10.9, 1.06, 3, W.black); // stove
  k.cyl(10.7, 1.06, 2.3, 0.18, 0.15, 0.22, W.steel); k.cyl(10.7, 1.06, 2.75, 0.14, 0.14, 0.3, W.steel); });
  k.model('Fridge', 'Home appliance', () => { k.box(5.4, 0, 6.6, 6.4, 2.1, 7.7, k.mat('#d9dde2', { metal: 0.4, rough: 0.35 }), { collide: true }); }); // fridge
  objects.push({ id: 'fridge', x: 6.2, z: 6.2, radius: 1.1, label: 'Fridge', zone: 'home' });
  k.model('Dining table', 'Home furniture', () => { k.box(7, 0, 3.4, 9, 0.78, 4.8, wood, { collide: true }); });
  for (const [x, z] of [[7.3, 3.1], [8.7, 3.1], [7.3, 5.1], [8.7, 5.1]]) chair(x, z, z > 4 ? Math.PI : 0, wood);
  k.model('Steel dabba set', 'Decor', () => { for (let i = 0; i < 4; i++) k.cyl(5.6 + i * 0.5, 1.0, 0.45, 0.12, 0.1, 0.18, W.steel); });
  // Study (x -11..-4, z 0..8)
  desk(-9, 0.6, 0, wood);
  const homeScreen = k.model('Family computer monitor', 'Computer', () => {
    const s = k.box(-9.6, 1.0, 0.45, -8.4, 1.75, 0.5, W.screen, {}); s.userData.dynamic = true;
    k.box(-9.7, 0.95, 0.4, -8.3, 1.8, 0.44, W.black);
    return s;
  });
  chair(-9, 1.6, Math.PI, W.black);
  objects.push({ id: 'home_computer', x: -9, z: 1.9, radius: 1.3, label: 'Family computer', zone: 'home' });
  bookshelf(-10.9, 4, Math.PI / 2, 3);
  k.model('Globe', 'Decor', () => { k.cyl(-5, 0, 7.4, 0.06, 0.06, 0.9, W.gold); k.sphere(-5, 1.15, 7.4, 0.28, W.fabricBlue); }); // globe
  rug(-9.5, 3, -5.5, 6.5, '#2d4f7a', '#d9a13b');
  // Bedroom (x -11..-4, z -8..-2)
  bed(-9.4, -6.6, W.fabricBlue);
  desk(-5, -7.6, 0, wood);
  k.model('Wardrobe', 'Home furniture', () => { k.box(-10.9, 0, -3.4, -10.3, 2.2, -2.2, darkWood, { collide: true }); }); // wardrobe
  poster(-7.5, 2, -7.88, '#ff8a3d', 'CRICKET');
  objects.push({ id: 'bed', x: -8.6, z: -5.2, radius: 1.4, label: 'Your bed', zone: 'home' });
  // Didi's room (x -4..3)
  bed(-2.6, -6.6, W.fabricPink);
  k.model('Dressing table with mirror', 'Home furniture', () => { k.box(1.6, 0, -7.9, 2.9, 0.8, -7.2, k.mat('#f0e6ef'), { collide: true });
  k.box(1.8, 0.8, -7.85, 2.7, 1.9, -7.8, W.glass); });
  k.model('Ring light', 'Decor', () => { k.cyl(0.5, 0, -3, 0.02, 0.15, 1.6, W.black); k.cyl(0.5, 1.6, -3, 0.25, 0.25, 0.05, W.lamp); }); // ring light
  k.model('Beanbag', 'Home furniture', () => { k.sphere(1.6, 0.35, -4.4, 0.5, W.fabricMustard); }); // beanbag
  poster(-0.5, 2, -7.88, '#7e57c2', 'DREAM');
  // Dadaji's room (x 3..8)
  bed(4.6, -6.6, k.mat('#f5f0e1'));
  armchair(7, -3.4, Math.PI);
  k.model('Cabinet with radio', 'Home furniture', () => { k.box(7.4, 0, -7.9, 7.95, 1.4, -6.6, darkWood, { collide: true });
  k.box(7.45, 1.4, -7.6, 7.9, 1.6, -7.2, k.mat('#6b4a2a')); }); // radio
  plant(3.5, -2.6);
  // Bathroom
  k.model('Washbasin', 'Home furniture', () => { k.box(10.2, 0, -7.9, 10.9, 0.85, -7.2, W.ceramic, { collide: true }); });
  k.model('Bucket', 'Decor', () => { k.cyl(9.3, 0, -7.4, 0.25, 0.2, 0.45, W.fabricBlue); });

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
  roofs.push(k.roof(-62, -12, -44, 4, DCH, W.roofDc, 0.3));
  });
  const dcDoorMesh = k.model('Data Center door', 'Data Center', () => k.box(-44.12, 0, -5.1, -43.9, 2.8, -2.9, k.mat('#6d8c96', { metal: 0.3, rough: 0.35 })));
  dcDoorMesh.userData.dynamic = true;
  const dcCollider: AABB = { minX: -44.3, maxX: -43.7, minZ: -5.1, maxZ: -2.9 };
  k.model('Door keypad', 'Data Center', () => { k.box(-43.8, 1.3, -6, -43.7, 1.7, -5.6, W.teal, { shadow: false }); }); // keypad glow
  objects.push({ id: 'dc_door', x: -42.8, z: -4, radius: 1.8, label: 'Data Center door', zone: 'datacenter' });
  const dcSign = k.text('DATA CENTER · AUTHORISED GUARDIANS ONLY', { size: 7, color: '#45e0c0', bg: '#0b1a20', width: 1024, height: 96 });
  dcSign.position.set(-43.8, 3.3, -4); dcSign.rotation.y = Math.PI / 2; k.root.add(dcSign);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const x = -59 + i * 2.2, z = -9 + r * 4.4;
    k.model('Server rack', 'Data Center', () => {
    k.box(x, 0, z, x + 1.2, 2.4, z + 0.9, k.mat('#14191d', { metal: 0.6, rough: 0.4 }), { collide: true });
    for (let l = 0; l < 6; l++) {
      const ledM = (l + i + r) % 3 === 0 ? W.teal : k.mat('#ff8a3d', { emissive: '#ff8a3d', emissiveIntensity: 1 });
      const m = k.box(x + 0.15, 0.3 + l * 0.35, z + 0.92, x + 0.3, 0.36 + l * 0.35, z + 0.94, ledM, { shadow: false });
      m.userData.dynamic = true;
      const ph = rnd() * 6;
      animated.push((t) => { m.visible = Math.sin(t * (2 + l) + ph) > -0.3; });
    }
    });
  }
  k.model('Guardian console', 'Data Center', () => { k.box(-47.5, 0, -1.8, -45.8, 1.0, 1.8, W.dcWall, { collide: true });
  const dcScreen = k.box(-47.4, 1.2, -1.6, -47.3, 2.6, 1.6, W.screen); dcScreen.userData.dynamic = true; });
  objects.push({ id: 'dc_console', x: -45.2, z: 0, radius: 1.6, label: 'Guardian console', zone: 'datacenter' });
  mm.push({ box: { minX: -62, maxX: -44, minZ: -12, maxZ: 4 }, color: '#2a6f73' });
  // path from home to Data Center
  k.box(-44, 0, -4.8, -13, 0.06, -3.2, W.stone, { shadow: false });
  // fence
  k.model('Metal fence', 'Town', () => { for (let z = -16; z <= 8; z += 2) k.cyl(-40, 0, z, 0.05, 0.05, 1.2, W.metal);
  k.box(-40.03, 0.9, -16, -39.97, 1.0, -5.5, W.metal); k.box(-40.03, 0.9, -2.5, -39.97, 1.0, 8, W.metal); });
  k.collide(-40.2, -16, -39.8, -5.5); k.collide(-40.2, -2.5, -39.8, 8);

  // ---------- SHRI RAM VIDYALAYA ----------
  const SH = 3.6;
  // boundary wall with gate
  k.box(-46, 0, 19.8, -3.5, 1.4, 20.2, W.schoolBand, { collide: true });
  k.box(3.5, 0, 19.8, 46, 1.4, 20.2, W.schoolBand, { collide: true });
  k.box(-46, 0, 100, 46, 1.4, 100.4, W.schoolBand, { collide: true });
  k.box(-46.2, 0, 20, -45.8, 1.4, 100, W.schoolBand, { collide: true });
  k.box(45.8, 0, 20, 46.2, 1.4, 100, W.schoolBand, { collide: true });
  k.model('School gate arch', 'School', () => { for (const x of [-3.8, 3.4]) k.box(x, 0, 19.6, x + 0.4, 4.2, 20.4, W.schoolBand, { collide: true });
  k.box(-3.8, 4.2, 19.7, 3.8, 4.8, 20.3, W.schoolBand); });
  const gateSign = k.text('श्री राम विद्यालय · SHRI RAM VIDYALAYA', { size: 7.2, color: '#fff4d6', bg: '#8f3f2b', width: 1024, height: 96 });
  gateSign.position.set(0, 4.5, 19.68); gateSign.rotation.y = Math.PI; k.root.add(gateSign);
  const gateSign2 = gateSign.clone(); gateSign2.position.z = 20.32; gateSign2.rotation.y = 0; k.root.add(gateSign2);
  k.floor(-46, 20, 46, 100, paving, 0.02);
  k.floor(-3, 20, 3, 24, W.stone, 0.035);
  // flagpole + lawn patches
  k.model('Flagpole with Indian flag', 'School', () => {
  k.cyl(7, 0, 22.2, 0.06, 0.08, 9, W.steel);
  const flag = new THREE.Group();
  const bands = ['#ff9933', '#ffffff', '#138808'];
  bands.forEach((c, i) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.4), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); b.position.set(0.9, -i * 0.4, 0); flag.add(b); });
  const chakra = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.12, 24), new THREE.MeshBasicMaterial({ color: '#000080', side: THREE.DoubleSide }));
  chakra.position.set(0.9, -0.4, 0.01); flag.add(chakra);
  flag.position.set(7, 8.7, 22.2); flag.userData.dynamic = true;
  k.root.add(flag);
  animated.push((t) => { flag.rotation.y = Math.sin(t * 1.3) * 0.25; });
  });
  for (const x of [-20, 20]) { k.model('Lawn patch', 'Outdoor', () => k.box(x - 10, 0, 20.5, x + 10, 0.08, 23.5, W.green, { shadow: false })); for (let i = 0; i < 4; i++) bush(x - 7 + i * 4.6, 0.08, 22, 0.6); }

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
  for (let x = -33; x <= 33; x += 6) if (Math.abs(x) > 3) k.box(x - 1, 1.1, 23.84, x + 1, 2.4, 23.89, W.window, { shadow: false, fade: true });
  roofs.push(k.roof(-36, 24, 36, 46, SH, W.roofSchool, 0.8));
  });
  mm.push({ box: { minX: -36, maxX: 36, minZ: 24, maxZ: 46 }, color: '#d9a27a' });
  const schoolSign = k.text('Shri Ram Vidyalaya · Est. 1987', { size: 6, color: '#8f3f2b', bg: '#f5ecd9', width: 1024, height: 128 });
  schoolSign.position.set(0, 3.0, 23.8); schoolSign.rotation.y = Math.PI; k.root.add(schoolSign);

  // Reception (-8..8, 24..32)
  k.model('Reception desk', 'School furniture', () => { k.box(-3, 0, 28.6, 3, 1.05, 29.4, darkWood, { collide: true });
  k.box(-3.1, 1.05, 28.5, 3.1, 1.12, 29.5, k.mat('#e8dcc4')); });
  sofa(-6.5, 25.2, 0, W.fabricRed, 2.4);
  plant(7.3, 24.7); plant(-7.3, 31.3);
  k.model('Notice board', 'School', () => { const nb = k.box(5.2, 1.0, 31.75, 7.6, 2.4, 31.85, k.mat('#7a5a3a')); nb.userData.dynamic = true;
  for (let i = 0; i < 5; i++) k.box(5.35 + i * 0.45, 1.3 + (i % 2) * 0.4, 31.72, 5.7 + i * 0.45, 1.75 + (i % 2) * 0.4, 31.74, [W.white, W.fabricMustard, W.tileBlue][i % 3], { shadow: false }); });
  objects.push({ id: 'notice_board', x: 6.4, z: 30.8, radius: 1.4, label: 'Notice board', zone: 'school' });
  const emblem = k.text('ज्ञानं परमं बलम्', { size: 3, color: '#8f3f2b', bg: '#f5ecd9' }); emblem.position.set(0, 2.5, 31.88); emblem.rotation.y = Math.PI; k.root.add(emblem);

  // Computer lab (-36..-22, 24..32)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = -34 + c * 3.8, z = 25.4 + r * 2.1;
    k.model('Computer lab desk', 'School furniture', () => k.box(x, 0, z, x + 3, 0.76, z + 0.8, k.mat('#d8d2c8'), { collide: true }));
    for (let s = 0; s < 2; s++) k.model('Lab computer monitor', 'Computer', () => {
      const sx = x + 0.4 + s * 1.5;
      k.box(sx, 0.76, z + 0.15, sx + 0.8, 1.3, z + 0.2, W.black);
      const sc = k.box(sx + 0.04, 0.8, z + 0.21, sx + 0.76, 1.26, z + 0.22, W.screen, { shadow: false }); sc.userData.dynamic = true;
    });
  }
  k.model('Whiteboard', 'School', () => { k.box(-35.9, 1.0, 26, -35.8, 2.6, 30.5, W.whiteboard); });
  k.model('Lab server cabinet', 'Computer', () => { k.box(-24, 0, 30.6, -22.4, 2.0, 31.6, k.mat('#14191d', { metal: 0.6, rough: 0.4 }), { collide: true }); });
  objects.push({ id: 'lab_computer', x: -32.4, z: 27.3, radius: 1.3, label: 'Lab computer', zone: 'school' });
  // Library (-22..-8, 24..32)
  for (let i = 0; i < 4; i++) bookshelf(-20.8 + i * 3.4, 24.35, 0, 2.8);
  for (let i = 0; i < 2; i++) k.model('Library reading table', 'School furniture', () => k.box(-19 + i * 6, 0, 28.5, -15 + i * 6, 0.76, 30, wood, { collide: true }));
  for (let i = 0; i < 3; i++) bookshelf(-21.85, 26 + i * 2, Math.PI / 2, 1.6);
  objects.push({ id: 'library_shelf', x: -15, z: 25.6, radius: 1.5, label: 'Prahari notebook shelf', zone: 'school' });
  // Teachers' room (8..22, 24..32)
  k.model('Staff meeting table', 'School furniture', () => { k.box(11, 0, 27, 19, 0.78, 29.4, darkWood, { collide: true }); });
  for (let i = 0; i < 4; i++) { chair(11.8 + i * 2, 26.4, 0, W.fabricBlue); chair(11.8 + i * 2, 30, Math.PI, W.fabricBlue); }
  k.model('Steel almirah', 'School furniture', () => { k.box(21, 0, 24.3, 21.9, 2.2, 26.5, k.mat('#7f8c8d', { metal: 0.5 }), { collide: true }); });
  k.model('Water cooler', 'School', () => { k.cyl(9, 0, 31, 0.3, 0.3, 1.2, W.tileBlue); });
  // Science lab (22..36, 24..32)
  for (let r = 0; r < 2; r++) {
    const z = 25.6 + r * 3.2;
    k.model('Science lab bench with flasks', 'School furniture', () => {
      k.box(24, 0, z, 34, 0.9, z + 1.2, k.mat('#2e3b3f'), { collide: true });
      for (let i = 0; i < 8; i++) k.cyl(24.6 + i * 1.2, 0.9, z + 0.6, 0.08, 0.1, 0.3 + (i % 3) * 0.1, k.mat(['#7bdc5b', '#ff5d8f', '#3dd6ff'][i % 3], { transparent: true, opacity: 0.7, rough: 0.1 }));
    });
  }
  const periodic = k.text('H He Li Be B C N O F Ne', { size: 4, color: '#22423a', bg: '#e8f4ef' }); periodic.position.set(29, 2.4, 31.88); periodic.rotation.y = Math.PI; k.root.add(periodic);
  // Classrooms (-36..-22 and -22..-8, 35..46)
  for (const [x0, label] of [[-36, '8 A'], [-22, '8 B']] as const) {
    k.model('Blackboard', 'School', () => k.box(x0 + 0.1, 1.0, 44, x0 + 0.15, 2.6, 37, W.board));
    k.model('Blackboard', 'School', () => k.box(x0 + 0.1, 1.0, 45.85, x0 + 13.9, 2.6, 45.9, W.board));
    const cl = k.text(label, { size: 1.4, color: '#fff', bg: '#c4653a' }); cl.position.set(x0 + 7, 3.1, 35.12); k.root.add(cl);
    k.model("Teacher's desk", 'School furniture', () => k.box(x0 + 1.5, 0, 43.4, x0 + 3.5, 0.78, 44.6, darkWood, { collide: true }));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const dx = x0 + 3.4 + c * 2.6, dz = 37.2 + r * 2;
      k.model('Student desk and bench', 'School furniture', () => {
        k.box(dx, 0, dz, dx + 1.6, 0.72, dz + 0.6, wood, { collide: true });
        k.box(dx, 0, dz + 0.8, dx + 1.6, 0.45, dz + 1.2, darkWood);
      });
    }
  }
  // Corridor / atrium (-8..8, 35..46): lockers, trophies, benches
  for (let i = 0; i < 6; i++) k.model('Locker', 'School', () => k.box(-7.8, 0, 36 + i * 0.9, -7.2, 2, 36.85 + i * 0.9, k.mat(['#3d5a99', '#2f8f83'][i % 2], { metal: 0.3 }), { collide: true }));
  k.model('Trophy cabinet', 'School', () => { k.box(5.8, 0, 36, 7.8, 2.2, 38, W.glass, { collide: true });
  for (let i = 0; i < 3; i++) k.cyl(6.4 + i * 0.6, 1.0, 37, 0.1, 0.06, 0.4, W.gold); });
  k.model('Corridor bench', 'School furniture', () => { k.box(-3, 0, 44, 3, 0.45, 44.6, wood, { collide: true }); });
  // Cafeteria (8..36, 35..46)
  k.model('Canteen counter', 'School furniture', () => { k.box(30, 0, 36, 35.8, 1.0, 37.2, k.mat('#e9c28f'), { collide: true });
  k.box(29.95, 1.0, 35.95, 35.85, 1.05, 37.25, W.steel);
  for (let i = 0; i < 5; i++) k.cyl(30.6 + i * 1.1, 1.05, 36.6, 0.3, 0.25, 0.08, W.steel); });
  k.model('UPI QR stand', 'School', () => { const qr = k.box(33.8, 1.05, 36.5, 34.2, 1.5, 36.55, W.white); qr.userData.dynamic = true; });
  const menu = k.text('Samosa ₹15 · Chai ₹10 · Poha ₹25', { size: 5, color: '#fff4d6', bg: '#22423a', width: 1024, height: 128 }); menu.position.set(32.8, 2.6, 45.85); menu.rotation.y = Math.PI; k.root.add(menu);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
    const x = 11 + c * 6, z = 38.4 + r * 4;
    k.model('Canteen table with benches', 'School furniture', () => {
      k.box(x, 0, z, x + 3.6, 0.76, z + 1.2, wood, { collide: true });
      k.box(x, 0, z - 0.7, x + 3.6, 0.45, z - 0.3, darkWood); k.box(x, 0, z + 1.5, x + 3.6, 0.45, z + 1.9, darkWood);
    });
  }

  // Auditorium (-40..-16, 54..74)
  k.model('Auditorium building', 'Building', () => {
  k.floor(-40, 54, -16, 74, woodFloor, 0.05);
  k.wall(-40, 54, -16, 54, 6, W.schoolWall);
  k.wall(-40, 74, -16, 74, 6, W.schoolWall);
  k.wall(-40, 54, -40, 74, 6, W.schoolWall);
  k.wall(-16, 54, -16, 74, 6, W.schoolWall, [{ at: 10, w: 3 }]);
  roofs.push(k.roof(-40, 54, -16, 74, 6, W.roofSchool, 0.5));
  });
  k.model('Stage with curtain', 'School', () => { k.box(-40, 0, 56, -34, 1.0, 72, darkWood, { collide: true });
  k.box(-39.9, 1.0, 55, -39.6, 6, 73, k.mat('#8b1e2d')); });
  const banner = k.text('ANNUAL DAY · वार्षिकोत्सव', { size: 9, color: '#fff4d6', bg: '#8b1e2d', width: 1024, height: 128 }); banner.position.set(-39.5, 4.6, 64); banner.rotation.y = Math.PI / 2; k.root.add(banner);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) { if (c === 4) continue; chair(-30 + r * 2.3, 57 + c * 2, -Math.PI / 2, W.fabricRed); }
  mm.push({ box: { minX: -40, maxX: -16, minZ: 54, maxZ: 74 }, color: '#c98a6a' });
  const audSign = k.text('Auditorium', { size: 3, color: '#fff', bg: '#8f3f2b' }); audSign.position.set(-15.85, 4.4, 64); audSign.rotation.y = Math.PI / 2; k.root.add(audSign);

  // Garden (-40..-16, 78..96)
  k.box(-40, 0, 78, -16, 0.06, 96, W.green, { shadow: false });
  k.box(-29, 0, 78, -27, 0.08, 96, W.sand, { shadow: false });
  k.model('Fountain', 'Outdoor', () => { k.cyl(-28, 0, 87, 2.2, 2.4, 0.5, W.stone); k.cyl(-28, 0.5, 87, 1.9, 1.9, 0.05, W.tileBlue); k.cyl(-28, 0.5, 87, 0.2, 0.25, 1.4, W.stone); });
  k.collide(-30.4, 84.6, -25.6, 89.4);
  for (const [x, z] of [[-35, 81], [-21, 81], [-35, 93], [-21, 93]]) k.model('Flower bed', 'Outdoor', () => { k.box(x - 2.5, 0, z - 1, x + 2.5, 0.35, z + 1, W.brick, { collide: true }); for (let i = 0; i < 6; i++) flower(x - 2 + i * 0.8, 0.35, z + (i % 2 ? 0.4 : -0.4)); });
  for (const z of [84, 90]) bench(-24.5, z, Math.PI / 2);
  tree(-38, 89, 1.2); tree(-18, 85, 1.0); tree(-33, 96, 0.9);
  mm.push({ box: { minX: -40, maxX: -16, minZ: 78, maxZ: 96 }, color: '#4f8f3f' });

  // Playground (-6..40, 52..96)
  k.box(-6, 0, 52, 40, 0.05, 96, k.mat('#7cab55', { rough: 1 }), { shadow: false });
  const trackGeo = new THREE.RingGeometry(14, 17, 48, 1);
  const trackM = new THREE.Mesh(trackGeo, W.track); trackM.rotation.x = -Math.PI / 2; trackM.scale.set(1, 1.35, 1); trackM.position.set(17, 0.07, 74); trackM.receiveShadow = true; trackM.userData.dynamic = true; k.root.add(trackM);
  for (const z of [56, 92]) { k.model('Football goalpost', 'Outdoor', () => { k.box(14, 0, z, 14.15, 2.4, z + 0.15, W.white); k.box(20, 0, z, 20.15, 2.4, z + 0.15, W.white); k.box(14, 2.3, z, 20.15, 2.45, z + 0.15, W.white); }); k.collide(13.9, z - 0.1, 14.3, z + 0.3); k.collide(19.9, z - 0.1, 20.3, z + 0.3); }
  k.model('Basketball hoop', 'Outdoor', () => { k.cyl(36, 0, 74, 0.1, 0.1, 3.2, W.steel); k.box(35.2, 3, 73.2, 35.3, 4.2, 74.8, W.white); });
  k.collide(35.8, 73.8, 36.2, 74.2);
  mm.push({ box: { minX: -6, maxX: 40, minZ: 52, maxZ: 96 }, color: '#86b562' });

  // ---------- Town dressing ----------
  // neighbours' houses north of road
  const houseCols = ['#f2d0a4', '#cfe3c4', '#f0c3c3', '#c9d8ef', '#f5e1a8'];
  const houses: [number, number][] = [[24, -2], [38, -4], [52, 0], [-26, -26], [24, -26], [66, -3], [-80, -2], [-96, 0]];
  houses.forEach(([x, z], i) => k.model("Neighbour's house", 'Building', () => {
    const w = 8 + (i % 3), d = 7 + ((i + 1) % 3);
    k.box(x - w / 2, 0, z - d / 2, x + w / 2, 3.4, z + d / 2, k.mat(houseCols[i % houseCols.length]), { collide: true });
    const roofM = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.2, 4), W.roofHome);
    roofM.position.set(x, 4.5, z); roofM.rotation.y = Math.PI / 4; roofM.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roofM.castShadow = true;
    k.root.add(roofM);
    k.box(x - 0.6, 0, z + d / 2, x + 0.6, 2.1, z + d / 2 + 0.05, darkWood);
    mm.push({ box: { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }, color: '#b9a48c' });
  }));
  // chai stall + auto rickshaw by the road
  k.model('Chai stall', 'Town', () => { k.box(15, 0, 7.2, 19, 1.0, 8.6, k.mat('#e9c28f'), { collide: true });
  for (const [x, z] of [[15.1, 7.3], [18.8, 7.3], [15.1, 8.5], [18.8, 8.5]]) k.box(x, 1, z, x + 0.1, 2.6, z + 0.1, darkWood);
  k.box(14.6, 2.6, 6.8, 19.4, 2.7, 9, W.saffron);
  k.cyl(16, 1.0, 7.9, 0.2, 0.2, 0.3, W.steel); });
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
  function rug(x1: number, z1: number, x2: number, z2: number, c1: string, c2: string) { k.model('Rug', 'Home furniture', () => {
    const tex = canvasTexture((g, s) => {
      g.fillStyle = c1; g.fillRect(0, 0, s, s);
      g.strokeStyle = c2; g.lineWidth = 10; g.strokeRect(14, 14, s - 28, s - 28);
      g.lineWidth = 4; g.strokeRect(34, 34, s - 68, s - 68);
      g.fillStyle = c2;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.ellipse(s / 2 + Math.cos(a) * 40, s / 2 + Math.sin(a) * 40, 22, 9, a, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(s / 2, s / 2, 16, 0, Math.PI * 2); g.fillStyle = '#fff4d6'; g.fill();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x2 - x1), Math.abs(z2 - z1)), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
    m.rotation.x = -Math.PI / 2; m.position.set((x1 + x2) / 2, 0.065, (z1 + z2) / 2); m.receiveShadow = true;
    k.root.add(m);
    });
  }
  function sofaShape(x: number, z: number, rot: number, m: THREE.Material, len: number) {
    const g = new THREE.Group();
    k.box(-len / 2, 0, -0.45, len / 2, 0.45, 0.45, m, { parent: g });
    k.box(-len / 2, 0.45, 0.25, len / 2, 1.0, 0.45, m, { parent: g });
    k.box(-len / 2, 0.45, -0.45, -len / 2 + 0.2, 0.7, 0.45, m, { parent: g });
    k.box(len / 2 - 0.2, 0.45, -0.45, len / 2, 0.7, 0.45, m, { parent: g });
    g.position.set(x, 0, z); g.rotation.y = rot; k.root.add(g);
    const horiz = Math.abs(Math.sin(rot)) < 0.5;
    const hw = horiz ? len / 2 : 0.45, hd = horiz ? 0.45 : len / 2;
    k.collide(x - hw, z - hd, x + hw, z + hd);
  }
  function sofa(x: number, z: number, rot: number, m: THREE.Material, len: number) { k.model('Sofa', 'Furniture', () => sofaShape(x, z, rot, m, len)); }
  function armchair(x: number, z: number, rot: number) { k.model('Armchair', 'Home furniture', () => sofaShape(x, z, rot, W.fabricMustard, 1.1)); }
  function chair(x: number, z: number, rot: number, m: THREE.Material) { k.model('Chair', 'Furniture', () => {
    const g = new THREE.Group();
    k.box(-0.22, 0.42, -0.22, 0.22, 0.47, 0.22, m, { parent: g });
    k.box(-0.22, 0.47, 0.18, 0.22, 0.95, 0.22, m, { parent: g });
    for (const [a, b] of [[-0.2, -0.2], [0.17, -0.2], [-0.2, 0.17], [0.17, 0.17]]) k.box(a, 0, b, a + 0.04, 0.42, b + 0.04, m, { parent: g });
    g.position.set(x, 0, z); g.rotation.y = rot; k.root.add(g);
    });
  }
  function desk(x: number, z: number, rot: number, m: THREE.Material) { k.model('Study desk', 'Home furniture', () => {
    const g = new THREE.Group();
    k.box(-0.9, 0.72, -0.4, 0.9, 0.78, 0.4, m, { parent: g });
    for (const [a, b] of [[-0.85, -0.35], [0.8, -0.35], [-0.85, 0.3], [0.8, 0.3]]) k.box(a, 0, b, a + 0.05, 0.72, b + 0.05, m, { parent: g });
    g.position.set(x, 0, z); g.rotation.y = rot; k.root.add(g);
    k.collide(x - 0.9, z - 0.4, x + 0.9, z + 0.4);
    });
  }
  function bed(x: number, z: number, cover: THREE.Material) { k.model('Bed', 'Home furniture', () => {
    k.box(x - 1, 0, z - 1.2, x + 1, 0.45, z + 1.2, darkWood, { collide: true });
    k.box(x - 0.95, 0.45, z - 1.15, x + 0.95, 0.62, z + 1.15, cover);
    k.box(x - 0.7, 0.62, z - 1.1, x + 0.7, 0.75, z - 0.6, W.white);
    k.box(x - 1, 0, z - 1.3, x + 1, 1.1, z - 1.2, darkWood);
    });
  }
  function bookshelf(x: number, z: number, rot: number, len: number) { k.model('Bookshelf', 'Furniture', () => {
    const g = new THREE.Group();
    k.box(-len / 2, 0, -0.18, len / 2, 2.2, 0.18, darkWood, { parent: g });
    const cols = ['#b33a3a', '#3d5a99', '#d9a13b', '#2f8f83', '#7e57c2', '#e0e0d0'];
    for (let s = 0; s < 4; s++) {
      let bx = -len / 2 + 0.08;
      while (bx < len / 2 - 0.15) {
        const w = 0.06 + rnd() * 0.08, h = 0.3 + rnd() * 0.15;
        k.box(bx, 0.15 + s * 0.52, 0.18, bx + w, 0.15 + s * 0.52 + h, 0.22, k.mat(cols[Math.floor(rnd() * cols.length)]), { parent: g, shadow: false });
        bx += w + 0.01;
      }
    }
    g.position.set(x, 0, z); g.rotation.y = rot; k.root.add(g);
    const horiz = Math.abs(Math.sin(rot)) < 0.5;
    k.collide(x - (horiz ? len / 2 : 0.25), z - (horiz ? 0.25 : len / 2), x + (horiz ? len / 2 : 0.25), z + (horiz ? 0.3 : len / 2));
    });
  }
  function poster(x: number, y: number, z: number, color: string, text: string) { k.model('Wall poster', 'Decor', () => {
    const p = k.text(text, { size: 1.0, color: '#fff', bg: color, width: 256, height: 320 });
    p.position.set(x, y, z); k.root.add(p);
    });
  }
  function plant(x: number, z: number) { k.model('Potted plant', 'Decor', () => {
    k.cyl(x, 0, z, 0.25, 0.18, 0.45, W.brick);
    bush(x, 0.45, z, 0.4);
    k.collide(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    });
  }
  function bush(x: number, y: number, z: number, r: number) { k.model('Bush', 'Nature', () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), W.leaf);
    m.position.set(x, y + r * 0.8, z); m.castShadow = true; k.root.add(m);
    });
  }
  function flower(x: number, y: number, z: number) { k.model('Flower', 'Nature', () => {
    k.cyl(x, y, z, 0.015, 0.015, 0.3, W.green);
    k.sphere(x, y + 0.33, z, 0.07, k.mat(['#ff8a3d', '#ffd23d', '#ff5d8f', '#fff'][Math.floor(rnd() * 4)]));
    });
  }
  function bench(x: number, z: number, rot: number) { k.model('Garden bench', 'Outdoor', () => {
    const g = new THREE.Group();
    k.box(-1, 0.42, -0.25, 1, 0.48, 0.25, wood, { parent: g });
    k.box(-1, 0.48, 0.2, 1, 0.9, 0.25, wood, { parent: g });
    for (const a of [-0.9, 0.85]) k.box(a, 0, -0.2, a + 0.06, 0.42, 0.2, W.black, { parent: g });
    g.position.set(x, 0, z); g.rotation.y = rot; k.root.add(g);
    k.collide(x - 0.3, z - 1, x + 0.3, z + 1);
    });
  }
  function tree(x: number, z: number, s: number) { k.model('Tree', 'Nature', () => {
    k.cyl(x, 0, z, 0.15 * s, 0.25 * s, 2.4 * s, W.trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5 * s, 1), rnd() > 0.5 ? W.leaf : W.leafDark);
    crown.position.set(x, 3.2 * s, z); crown.scale.y = 0.9; crown.castShadow = true; k.root.add(crown);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 * s, 1), W.leaf);
    c2.position.set(x + 0.7 * s, 3.9 * s, z - 0.3 * s); c2.castShadow = true; k.root.add(c2);
    k.collide(x - 0.3 * s, z - 0.3 * s, x + 0.3 * s, z + 0.3 * s);
    });
  }
  function banyan(x: number, z: number) { k.model('Banyan tree', 'Nature', () => {
    k.cyl(x, 0, z, 0.7, 1.1, 4, W.trunk);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.cyl(x + Math.cos(a) * 2.6, 0, z + Math.sin(a) * 2.6, 0.06, 0.08, 4.2, W.trunk); }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), W.leafDark); c.position.set(x + Math.cos(a) * 2.5, 5 + (i % 2) * 0.6, z + Math.sin(a) * 2.5); c.castShadow = true; k.root.add(c); }
    k.cyl(x, 0, z, 2, 2, 0.45, W.stone);
    k.collide(x - 2, z - 2, x + 2, z + 2);
    });
  }
  function autoRickshaw(x: number, z: number) { k.model('Auto-rickshaw', 'Town', () => {
    const g = new THREE.Group();
    const y = k.mat('#f2c230', { rough: 0.4 }), gr = k.mat('#2b6e3a', { rough: 0.4 });
    k.box(-1.3, 0.35, -0.65, 0.9, 1.2, 0.65, gr, { parent: g });
    k.box(-1.3, 1.2, -0.7, 0.9, 2.0, 0.7, y, { parent: g });
    k.box(0.9, 0.35, -0.3, 1.5, 1.1, 0.3, gr, { parent: g });
    for (const [a, b] of [[-0.9, -0.68], [-0.9, 0.68], [1.3, 0]]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.15, 16), W.black); wh.rotation.x = Math.PI / 2; wh.position.set(a, 0.3, b); g.add(wh); }
    g.position.set(x, 0, z); g.rotation.y = 0.2; k.root.add(g);
    k.collide(x - 1.4, z - 0.8, x + 1.6, z + 0.8);
    });
  }

  // ---------- Locations ----------
  const L = (id: string, name: string, x: number, z: number, zone: Zone): [string, Location] => [id, { id, name, x, z, zone }];
  const locations: Record<string, Location> = Object.fromEntries([
    L('living', 'Living room', 0.5, 4.5, 'home'), L('kitchen', 'Kitchen', 8, 2.2, 'home'), L('study', 'Study', -7.5, 4, 'home'),
    L('bedroom', 'Your bedroom', -7.5, -4.5, 'home'), L('didi_room', "Priya Didi's room", -0.5, -4.6, 'home'), L('dadaji_room', "Dadaji's room", 5.5, -4.6, 'home'),
    L('reception', 'Reception', 0, 27.4, 'school'), L('computer_lab', 'Computer lab', -29, 30.4, 'school'), L('library', 'Library', -15, 27.2, 'school'),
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
  const box = new THREE.Box3();
  const isIndoorFurniture = (m: THREE.Mesh) => {
    box.setFromObject(m);
    if (box.max.y - box.min.y < 0.45 || box.max.y < 0.6) return false; // rugs, floors, low clutter never block the view
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    return indoor.some((f) => cx > f.minX && cx < f.maxX && cz > f.minZ && cz < f.maxZ);
  };
  const groups = new Map<THREE.Material, { geos: THREE.BufferGeometry[]; cast: boolean }>();
  const remove: THREE.Mesh[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.dynamic || m.userData.baseMat) return;
    let p: THREE.Object3D | null = m;
    while (p) { if (keep.has(p)) return; p = p.parent; }
    if (Array.isArray(m.material)) return;
    if (isIndoorFurniture(m)) { m.userData.occBox = box.clone(); occluders.push(m); return; }
    const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
    if (!g.index) return;
    const keepAttrs = ['position', 'normal', 'uv'];
    for (const a of Object.keys(g.attributes)) if (!keepAttrs.includes(a)) g.deleteAttribute(a);
    if (!g.attributes.uv) return;
    const entry = groups.get(m.material) ?? { geos: [], cast: false };
    entry.geos.push(g); entry.cast ||= m.castShadow;
    groups.set(m.material, entry);
    remove.push(m);
  });
  for (const m of remove) m.parent?.remove(m);
  for (const [material, { geos, cast }] of groups) {
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
