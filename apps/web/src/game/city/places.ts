// Enterable places of the new city (Papa's workshop, Heera Bazaar offices, Palanpur Mall + game zone, Civil Hospital,
// Banas Samachar, Zoya's bungalow, Kabir's flat), the auto-stand shelters and the footprints of the older buildings.
import * as THREE from 'three';
import type { Ctx, Bx } from './ctx';
import { STANDS, ROADS } from './plan';
import { scooterProto, stoolProto } from './protos';

export function buildPlaces(c: Ctx) {
  const { cells, k, P, W } = c;
  const rnd = c.rnd;
  const plain = cells.plainMat();
  const B = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material, layer: 'static' | 'detail' = 'static') => cells.box(x1, y1, z1, x2, y2, z2, paint, layer);
  const solid = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material) => {
    B(x1, y1, z1, x2, y2, z2, paint);
    k.colliders.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2, maxY: y2 });
  };
  const seat = (room: string, kind: 'class' | 'canteen' | 'bench' | 'waiting', x: number, z: number, yaw: number, y = 0.45) =>
    c.seats.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +Math.atan2(Math.sin(yaw), Math.cos(yaw)).toFixed(3), y, room, kind });
  /** props chair: the sitter faces rot + π. */
  const chairS = (room: string, kind: 'class' | 'canteen' | 'bench' | 'waiting', x: number, z: number, rot: number, m: THREE.Material) => { P.chair(x, z, rot, m); seat(room, kind, x, z, rot + Math.PI, 0.47); };
  /** props seatRow: n seats 0.6 apart along local x, sitters face rot. */
  const rowS = (room: string, x: number, z: number, rot: number, n: number) => {
    P.seatRow(x, z, rot, n);
    for (let i = 0; i < n; i++) { const a = -n * 0.3 + 0.3 + i * 0.6; seat(room, 'waiting', x + a * Math.cos(rot), z - a * Math.sin(rot), rot, 0.46); }
  };
  const off = (m: string) => k.mat(m);
  const floorTile = new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.5 });
  const roofFlat = off('#8d8478');
  const scooters = ['#c0392b', '#2f6f8f', '#e9eef2'].map((cc) => scooterProto(cc));
  const glow = (m: string) => new THREE.MeshStandardMaterial({ color: m, emissive: new THREE.Color(m), emissiveIntensity: 0.9 });

  // ======================================================== reserved footprints of the buildings world.ts already has
  c.reserved.push(
    { minX: -14, maxX: 23, minZ: -11, maxZ: 10.2 },        // Gruham + courtyard
    { minX: -47, maxX: 47, minZ: 19.6, maxZ: 135 },         // Shri Ram Vidyalaya
    { minX: -63, maxX: -43, minZ: -13, maxZ: 5 },           // data centre
    { minX: -103, maxX: -85, minZ: -35, maxZ: -11 },        // Sajag park
    { minX: -79, maxX: -57, minZ: 18, maxZ: 38 },           // police
    { minX: -101, maxX: -83, minZ: 18, maxZ: 35 },          // post office
    { minX: 55, maxX: 103, minZ: 18, maxZ: 42 },            // market, kirana, bank
    { minX: 75, maxX: 93, minZ: -11, maxZ: 9.8 },           // mobile point
  );

  // ======================================================== HEERA BAZAAR: diamond offices along Heera Bazaar Road
  const firms = [['શ્રી રામ ડાયમંડ્સ', 'SHREE RAM DIAMONDS'], ['કિરણ જેમ્સ', 'KIRAN GEMS'], ['હરિ કૃષ્ણ એક્સપોર્ટ્સ', 'HARI KRISHNA EXPORTS'], ['વેંકટેશ ડાયમંડ', 'VENKATESH DIAMOND'],
    ['પટેલ બ્રધર્સ', 'PATEL BROTHERS · ROUGH'], ['ધર્મનંદન', 'DHARMANANDAN'], ['સૂરજ જ્વેલ્સ', 'SURAJ JEWELS'], ['જય અંબે ડાયમંડ', 'JAI AMBE DIAMOND'], ['બનાસ જેમ્સ', 'BANAS GEMS'], ['લક્ષ્મી ડાયમંડ્સ', 'LAKSHMI DIAMONDS']];
  let fi = 0;
  const glassD = new THREE.MeshStandardMaterial({ color: '#7fa8c0', roughness: 0.08, metalness: 0.6 });
  const office = (x1: number, x2: number, z1: number, z2: number, front: number /* x of the road face */) => {
    const h = 9 + Math.floor(rnd() * 3) * 3.2, s = front > x1 ? 1 : -1, col = ['#e9e4da', '#d7dde2', '#efe3cf', '#cfd6d8'][Math.floor(rnd() * 4)];
    solid(x1, 0, z1, x2, h, z2, col);
    B(x1 - 0.1, h, z1 - 0.1, x2 + 0.1, h + 0.6, z2 + 0.1, '#bfc6cc');
    // glass curtain on the road face above the ground floor, granite ground floor with a guarded door
    B(front - s * 0.02, 3.6, z1 + 0.6, front + s * 0.06, h - 0.6, z2 - 0.6, glassD);
    for (let y = 3.6; y < h - 0.6; y += 3.2) B(front, y, z1 + 0.5, front + s * 0.12, y + 0.18, z2 - 0.5, '#9aa3ad');
    B(front, 0, z1, front + s * 0.1, 3.4, z2, '#5a5560');
    const zc = (z1 + z2) / 2;
    B(front + s * 0.1, 0, zc - 1, front + s * 0.14, 2.6, zc + 1, '#8a9096');
    B(front + s * 0.1, 0.1, zc - 0.9, front + s * 0.16, 2.4, zc + 0.9, c.mats.winLit);
    const [gu, en] = firms[fi++ % firms.length];
    c.atlasQuad(c.atlasSign(gu, en, '#fff4d6', '#1d2b4a'), front + s * 0.18, 3.0, zc, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.min(5.5, z2 - z1 - 1));
    // guard post: booth + stool + "SECURITY"
    if (fi % 2 === 0) { const gx = front + s * 1.5, gz = zc + 2.6; B(gx - 0.5, 0, gz - 0.5, gx + 0.5, 2.3, gz + 0.5, '#2f3e57'); B(gx - 0.6, 2.3, gz - 0.6, gx + 0.6, 2.45, gz + 0.6, '#1d2b4a'); k.collide(gx - 0.5, gz - 0.5, gx + 0.5, gz + 0.5); c.atlasQuad(c.atlasSign('SECURITY', 'સુરક્ષા', '#fff', '#b23a2e'), gx + s * 0.52, 1.9, gz, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.9); }
    c.mm.top.push({ box: { minX: x1, maxX: x2, minZ: z1, maxZ: z2 }, color: '#8fa3b8' });
  };
  for (const [x1, x2, front] of [[-124, -109, -124], [-154, -139, -139]] as const) {
    let z = 23;
    while (z < 158) {
      const w = 11 + Math.floor(rnd() * 4), z2 = Math.min(z + w, 159);
      const blocked = (z2 > 83 && z < 96.5) || (front === -124 && z2 > 95 && z < 109);
      if (!blocked && z2 - z > 7) office(x1, x2, z, z2, front);
      z = blocked ? (z < 96.5 && z2 > 83 ? 96.5 : 109.5) : z2 + 2.2;
      if (front === -124 && z > 95 && z < 109.5) z = 109.5;
      if (front !== -124 && z > 83 && z < 96.5) z = 96.5;
    }
    c.reserved.push({ minX: x1 - 0.5, maxX: x2 + 0.5, minZ: 22, maxZ: 160 });
  }
  c.loc('heera_bazaar', 'Heera Bazaar (diamond market)', -125.3, 72);
  c.walkways.push({ points: [[-125.2, 22], [-125.2, 50], [-125.2, 80], [-125.2, 110], [-125.2, 140], [-125.2, 160]], loop: false, zone: 'town', busy: 0.8 });
  c.crowd.push({ x: -125.5, z: 70, radius: 3, count: 5, zone: 'town', activity: 'chat' }, { x: -134.6, z: 120, radius: 2.5, count: 3, zone: 'town', activity: 'chat' });

  // ======================================================== PAPA'S DIAMOND WORKSHOP (polishing unit)
  {
    const b: Bx = { x1: -124, z1: 96, x2: -110, z2: 108 };
    c.bld('Mehta diamond workshop', b, 3.6, off('#e9e4da'), roofFlat, floorTile, { w: [{ c: 102, w: 2.2 }] }, '#8fa3b8', off('#1d2b4a'));
    c.wins(b, 'w', [98.5, 105.5], 1.2, 2.4, 1.4); c.wins(b, 'n', [-120, -114]); c.wins(b, 's', [-120, -114]);
    c.sign('મહેતા ડાયમંડ વર્ક્સ · MEHTA DIAMOND WORKS', b, 'w', 102, 3.05, 6.5, '#fff4d6', '#1d2b4a', c.GL.sign);
    // two rows of polishing wheels (ghanti) with stools for the karigars
    const steel = off('#9aa3ad');
    for (const z of [98.2, 101.2]) k.model('Diamond polishing bench', 'Workshop', () => {
      k.box(-121.5, 0.75, z - 0.45, -112.5, 0.82, z + 0.45, off('#5b5f66'));
      for (const x of [-121.3, -112.7]) k.box(x - 0.06, 0, z - 0.4, x + 0.06, 0.75, z + 0.4, steel);
      for (let i = 0; i < 4; i++) { const x = -120.5 + i * 2.3; k.cyl(x, 0.82, z, 0.32, 0.32, 0.05, steel, 18); k.cyl(x, 0.87, z, 0.04, 0.04, 0.08, W.black, 8); k.box(x - 0.08, 0.82, z + 0.35, x + 0.08, 1.25, z + 0.45, W.black); k.cyl(x + 0.25, 1.25, z + 0.4, 0.04, 0.04, 0.45, off('#d8d2c8'), 6); k.sphere(x + 0.1, 1.55, z + 0.15, 0.06, W.lamp); }
      k.colliders.push({ minX: -121.5, maxX: -112.5, minZ: z - 0.45, maxZ: z + 0.45, maxY: 0.9 });
    });
    const st = stoolProto('#2f6f8f');
    for (const z of [98.2, 101.2]) for (let i = 0; i < 4; i++) { const x = -120.5 + i * 2.3; cells.instance('wstool', { geo: st, mat: plain }, x, 0, z - 0.85, 0); seat('papa_workshop', 'waiting', x, z - 0.85, 0, 0.47); }
    // Papa's office corner: desk, chair, safe, loupe and a lamp
    P.officeDesk(-114, 105.4, Math.PI, 'MANAGER · પ્રકાશ મહેતા');
    chairS('papa_workshop', 'waiting', -114, 106.6, 0, W.black);
    chairS('papa_workshop', 'waiting', -114, 104.2, Math.PI, W.fabricBlue);
    k.model('Safe', 'Workshop', () => { k.box(-111, 0, 106.6, -110.2, 1.2, 107.8, off('#3b4a3f')); k.cyl(-110.95, 0.7, 107.2, 0.12, 0.12, 0.05, W.gold, 12).rotation.z = Math.PI / 2; k.collide(-111, 106.6, -110.2, 107.8); });
    P.almirah(-123.5, 106.5);
    P.framedArt(-117, 1.8, 107.88, Math.PI, 2.2, 1.4, c.chart('Today · આજે', ['Lot 214 · 38 ct · polish', 'Lot 215 · 22 ct · cut', 'Lot 216 · 51 ct · QC', 'Courier: Surat 6 pm'], '#fbf6e6', '#1d2b4a'));
    P.wallClock(-119, 2.8, 96.12, 0);
    c.loc('papa_workshop', "Papa's diamond workshop", -116, 103);
    c.crowd.push({ x: -117, z: 99.7, radius: 2, count: 3, zone: 'town', activity: 'chat' });
  }

  // ======================================================== PALANPUR MALL (2 storeys) + Deepak's electronics + game zone
  {
    const b: Bx = { x1: 110, z1: 24, x2: 160, z2: 56 };
    const wall = off('#e8edf2');
    const roof = c.bld('Palanpur Mall', b, 10, wall, roofFlat, new THREE.MeshStandardMaterial({ color: '#eceae4', roughness: 0.25 }), { n: [{ c: 135, w: 4, h: 3.2 }] }, '#6f8fae', off('#2f5d8f'));
    // glass front (both storeys) and a canopy
    P.fadeBoxes([[111, 0.4, 23.8, 133, 4.4, 23.86], [137, 0.4, 23.8, 159, 4.4, 23.86], [111, 5.4, 23.8, 159, 9.4, 23.86]], W.glass);
    P.fadeBoxes([[110, 4.4, 23.6, 160, 5.4, 23.9]], off('#2f5d8f'));
    k.box(128, 3.4, 21.6, 142, 3.6, 24, off('#2f5d8f'));
    for (const x of [128.3, 141.7]) { k.box(x - 0.1, 0, 21.7, x + 0.1, 3.4, 21.9, W.steel); k.collide(x - 0.12, 21.68, x + 0.12, 21.92); }
    c.sign('પાલનપુર મોલ · PALANPUR MALL', b, 'n', 135, 7.4, 14, '#ffffff', '#2f5d8f', c.GL.cyan);
    // mezzanine (2nd storey floor) hides with the roof while you are inside
    const mez = k.roof(b.x1, b.z1, b.x2, b.z2, 5, off('#d8dde2'), 0.3); c.roofs.push(mez);
    // shop partitions
    k.wall(126, 24, 126, 38, 5, wall, [{ at: 9, w: 2.4 }]); k.wall(110, 38, 126, 38, 5, wall);
    k.wall(142, 24, 142, 44, 5, wall, [{ at: 12, w: 3 }]); k.wall(142, 44, 160, 44, 5, wall);
    for (const [x1, x2] of [[110, 124], [124, 138], [138, 150], [150, 160]]) k.wall(x1, 50, x2, 50, 5, wall, [{ at: (x2 - x1) / 2, w: 3 }]);
    for (const x of [124, 138, 150]) k.wall(x, 50, x, 56, 5, wall);
    const shops = [['Bata', '#c0392b'], ['Fabindia', '#8b5a2b'], ['Big Bazaar', '#f2a900'], ['Café Chai Point', '#2f8f83']];
    shops.forEach(([n, col], i) => { const xs = [117, 131, 144, 155][i]; c.plate(n, xs, 3.8, 49.85, Math.PI, 4, '#fff', col); });
    // atrium: escalator, fountain, benches, a kiosk
    k.model('Escalator', 'Mall', () => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 9.2), off('#9aa3ad')); g.position.set(134, 2.5, 44); g.rotation.x = -0.5; k.root.add(g);
      for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.0, 9.2), W.glass); r.position.set(134 + s * 0.75, 3.1, 44); r.rotation.x = -0.5; k.root.add(r); }
      k.colliders.push({ minX: 133.1, maxX: 134.9, minZ: 39.8, maxZ: 48.2, maxY: 5 });
    });
    P.fountain(134, 31.5);
    for (const [x, z, r] of [[128.5, 30, Math.PI / 2], [139.5, 30, -Math.PI / 2], [128.5, 34, Math.PI / 2], [139.5, 34, -Math.PI / 2]] as const) rowS('mall', x, z, r, 4);
    k.model('Mall info kiosk', 'Mall', () => { k.box(136.6, 0, 26.4, 138.2, 1.1, 27.2, off('#2f5d8f')); k.box(136.8, 1.1, 26.6, 138, 1.9, 26.7, W.screen); k.collide(136.6, 26.4, 138.2, 27.2); });
    // Deepak's electronics (x 110..126, z 24..38)
    c.plate('દીપક ઇલેક્ટ્રોનિક્સ · DEEPAK ELECTRONICS', 126.2, 4.2, 31, Math.PI / 2, 5.6, '#fff', '#c0392b');
    P.counter(121, 31, Math.PI / 2, 5, off('#c0392b'), off('#cfe9f5'), true);
    chairS('mall', 'waiting', 122.4, 30, -Math.PI / 2, W.black);
    k.model('Phones on display', 'Mall', () => { for (let i = 0; i < 7; i++) { k.box(120.8, 1.05, 28.9 + i * 0.6, 121.2, 1.07, 29.2 + i * 0.6, W.black); k.box(120.82, 1.07, 28.92 + i * 0.6, 121.18, 1.075, 29.18 + i * 0.6, W.screen); } });
    k.model('TV wall', 'Mall', () => {
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const z = 27 + i * 3.4, y = 1.6 + j * 1.5; k.box(110.12, y, z - 1.4, 110.2, y + 1.2, z + 1.4, W.black); k.box(110.2, y + 0.06, z - 1.32, 110.22, y + 1.14, z + 1.32, W.screen); }
    });
    P.goodsShelf(118, 37.55, Math.PI, 6, 'phone'); P.goodsShelf(113, 24.45, 0, 4, 'phone');
    k.model('Laptop table', 'Mall', () => { k.box(114, 0.75, 30, 117, 0.8, 32, off('#e9eef2')); k.box(115.4, 0, 30.9, 115.6, 0.75, 31.1, W.steel); for (let i = 0; i < 3; i++) { k.box(114.3 + i * 0.9, 0.8, 30.6, 114.9 + i * 0.9, 0.82, 31, W.metal); const sc = k.box(114.3 + i * 0.9, 0.82, 30.98, 114.9 + i * 0.9, 1.2, 31.0, W.screen); sc.rotation.x = -0.2; } k.colliders.push({ minX: 114, maxX: 117, minZ: 30, maxZ: 32, maxY: 0.8 }); });
    // game zone (x 142..160, z 24..44)
    c.plate('GAME ZONE · ગેમ ઝોન', 141.8, 4.2, 36, -Math.PI / 2, 5, '#ffd23d', '#4a1d6b');
    k.box(142.1, 0.05, 24.1, 159.9, 0.07, 43.9, off('#2a1d4a'));
    const neonA = glow('#ff4fa0'), neonB = glow('#3fe0ff');
    for (let i = 0; i < 5; i++) for (const [z, rot] of [[25.2, 0], [42.8, Math.PI]] as const) {
      const x = 145 + i * 3; k.model('Arcade cabinet', 'Game zone', () => {
        k.box(x - 0.5, 0, z - 0.45, x + 0.5, 1.9, z + 0.45, i % 2 ? off('#4a1d6b') : off('#1d3a8a'));
        const sz = z + (rot ? -0.47 : 0.47); k.box(x - 0.38, 1.0, sz - 0.02, x + 0.38, 1.6, sz + 0.02, W.screen);
        k.box(x - 0.5, 1.9, z - 0.45, x + 0.5, 2.1, z + 0.45, i % 2 ? neonA : neonB);
        k.colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.45, maxZ: z + 0.45, maxY: 2.1 });
      });
    }
    k.model('Racing seats', 'Game zone', () => { for (const z of [31, 35]) { k.box(157.2, 0, z - 0.6, 159.4, 0.5, z + 0.6, W.black); k.box(158.7, 0.5, z - 0.5, 159.3, 1.2, z + 0.5, off('#c0392b')); k.box(156.4, 0.9, z - 0.6, 156.6, 1.8, z + 0.6, W.screen); k.colliders.push({ minX: 156.3, maxX: 159.4, minZ: z - 0.6, maxZ: z + 0.6, maxY: 1.2 }); seat('game_zone', 'waiting', 158.3, z, -Math.PI / 2, 0.55); } });
    k.model('Air hockey', 'Game zone', () => { k.box(146, 0, 32.4, 150, 0.85, 34.6, off('#1d3a8a')); k.box(146.1, 0.85, 32.5, 149.9, 0.88, 34.5, off('#e9eef2')); k.colliders.push({ minX: 146, maxX: 150, minZ: 32.4, maxZ: 34.6, maxY: 0.9 }); });
    P.counter(152, 38.6, 0, 3, off('#4a1d6b'), off('#ffd23d'));
    k.box(142.2, 4.3, 24.2, 159.8, 4.4, 24.3, neonA); k.box(142.2, 4.3, 43.7, 159.8, 4.4, 43.8, neonB);
    // upper storey dressing seen from outside (in the roof group: hidden while inside)
    for (const x of [116, 126, 144, 154]) k.box(x - 3, 5.6, 24.05, x + 3, 6.6, 24.15, off('#ffffff'), { parent: roof });
    c.loc('mall', "Palanpur Mall (Deepak's electronics)", 118, 30.5);
    c.loc('game_zone', 'Mall game zone', 151, 30);
    c.walkways.push({ points: [[135, 22.5], [135, 27.6], [130.5, 36], [131, 41], [137.5, 41], [139, 36], [135, 27.6]], loop: false, zone: 'town', busy: 0.6 });
    c.crowd.push({ x: 134, z: 36, radius: 3, count: 6, zone: 'town', activity: 'shop' }, { x: 151, z: 33, radius: 3, count: 4, zone: 'town', activity: 'play' });
    c.reserved.push({ minX: 109, maxX: 161, minZ: 21.4, maxZ: 57 });
  }

  // ======================================================== CIVIL HOSPITAL (reception enterable, wards block behind)
  {
    const b: Bx = { x1: 88, z1: -94, x2: 116, z2: -80 };
    c.bld('Civil Hospital reception', b, 4, off('#f4f4f2'), roofFlat, new THREE.MeshStandardMaterial({ color: '#dfe8ea', roughness: 0.3 }), { s: [{ c: 102, w: 3 }] }, '#e8eef0', off('#2f8f83'));
    c.wins(b, 's', [92, 97, 107, 112]);
    c.sign('સિવિલ હોસ્પિટલ · CIVIL HOSPITAL', b, 's', 102, 3.35, 10, '#ffffff', '#2f8f83', c.GL.sign);
    // red cross (glows at night) and the wards block
    const red = c.GL.red;
    k.box(101.2, 4.4, -79.7, 102.8, 6.4, -79.5, red); k.box(100.2, 5.0, -79.7, 103.8, 5.8, -79.5, red);
    k.box(100, 4, -80.2, 104, 6.8, -79.8, off('#ffffff'));
    solid(86, 0, -114, 118, 13, -94.6, '#eef1f2');
    for (let y = 1.2; y < 12; y += 4) for (let x = 88; x < 117; x += 3.5) B(x, y, -94.66, x + 2.2, y + 1.6, -94.58, c.mats.winLit);
    B(85.6, 13, -114.4, 118.4, 13.6, -94.2, '#2f8f83');
    // ambulance bay
    B(116, 0, -80, 124, 0.05, -76.5, '#d0d4d8');
    B(118, 0, -79.8, 123, 2.4, -77.4, '#ffffff'); B(118, 2.4, -79.6, 120, 2.6, -77.6, '#cc3b30'); k.collide(118, -79.8, 123, -77.4);
    c.board('૧૦૮ AMBULANCE', 120.5, 1.6, -77.36, 0, 3, '#cc3b30', '#ffffff');
    // reception: counter, benches, wheelchair, posters
    P.counter(102, -91.4, 0, 7, off('#2f8f83'), off('#e9eef2'), true);
    for (const x of [99.5, 102, 104.5]) P.chair(x, -92.6, Math.PI, W.black);
    c.plate('Reception · રિસેપ્શન · OPD', 102, 2.7, -93.85, 0, 4, '#fff', '#2f8f83');
    for (const z of [-87.8, -85.6, -83.4]) { rowS('hospital', 94, z, Math.PI, 7); rowS('hospital', 110, z, Math.PI, 7); }
    k.model('Wheelchair', 'Hospital', () => { k.box(89.4, 0.45, -82.4, 90, 0.5, -81.8, off('#1d3a8a')); k.box(89.4, 0.5, -81.85, 90, 1.0, -81.8, off('#1d3a8a')); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 6, 16), W.metal); w.rotation.y = Math.PI / 2; w.position.set(89.7 + s * 0.32, 0.3, -82.05); k.root.add(w); } k.collide(89.3, -82.5, 90.1, -81.7); });
    P.framedArt(88.12, 1.8, -87, Math.PI / 2, 1.6, 2, c.chart('OPD timings', ['Mon-Sat 9 am - 1 pm', 'Emergency 24×7', 'Ambulance 108', 'Blood bank · Room 4'], '#fbf6e6', '#2f8f83', 360, 460));
    P.framedArt(115.88, 1.8, -87, -Math.PI / 2, 1.6, 2, c.chart('સ્વચ્છ હાથ', ['Wash hands 20 sec', 'Wear a mask', 'Keep distance', 'Stay calm'], '#fbf6e6', '#cc3b30', 360, 460));
    P.waterCooler(115.4, -93.4);
    k.wall(88, -94, 116, -94, 4, off('#f4f4f2'));
    c.loc('hospital', 'Civil Hospital (reception)', 102, -82.5);
    c.crowd.push({ x: 102, z: -78, radius: 2.5, count: 3, zone: 'town', activity: 'wait' });
    c.reserved.push({ minX: 85, maxX: 125, minZ: -115, maxZ: -76.4 });
  }

  // ======================================================== BANAS SAMACHAR (newspaper office)
  {
    const b: Bx = { x1: 122, z1: -62, x2: 146, z2: -44 };
    c.bld('Banas Samachar office', b, 4, off('#efe3cf'), roofFlat, floorTile, { n: [{ c: 128, w: 2.4 }] }, '#c9a77a', off('#8b1e2d'));
    B(122, 4.4, -62, 146, 8, -44, '#e6d8bd');   // an upper storey (outside only: you stand in the ground floor)
    c.wins(b, 'n', [124.5, 133, 137, 141, 144]); c.wins(b, 'e', [-58, -50]);
    c.sign('બનાસ સમાચાર · BANAS SAMACHAR', b, 'n', 137, 3.35, 9, '#fff4d6', '#8b1e2d', c.GL.sign);
    c.atlasQuad(c.atlasSign('બનાસ સમાચાર', 'Daily since 1962', '#fff4d6', '#8b1e2d'), 134, 7.0, -62.2, Math.PI, 10);
    k.wall(122, -53, 136, -53, 4, off('#efe3cf'), [{ at: 6, w: 1.6 }]);
    k.wall(136, -62, 136, -44, 4, off('#efe3cf'), [{ at: 5, w: 1.6 }, { at: 13, w: 1.6 }]);
    // news room: desks with computers
    for (const [x, z] of [[125, -58.8], [129, -58.8], [133, -58.8]]) { P.desk(x, z, Math.PI, c.wood, true); chairS('newspaper', 'waiting', x, z + 1.0, 0, W.black); k.box(x - 0.3, 0.78, z - 0.2, x + 0.3, 1.2, z - 0.16, W.screen); }
    // editor's room (x 122..136, z -53..-44)
    P.officeDesk(129, -47.2, 0, 'EDITOR · તંત્રી');
    chairS('newspaper', 'waiting', 129, -46, Math.PI, W.black); chairS('newspaper', 'waiting', 128, -48.6, 0, W.fabricRed);
    P.bookshelf(123.4, -49, Math.PI / 2, 3);
    P.framedArt(129, 2, -44.12, Math.PI, 2.4, 1.6, c.chart('આજની હેડલાઇન', ['Palanpur gets free Wi-Fi zone', 'Uttarayan: Digital Yuva Utsav', 'Beware of fake KYC calls'], '#fbf6e6', '#8b1e2d'));
    // printing press hall (x 136..146)
    k.model('Printing press', 'Newspaper', () => {
      k.box(138, 0, -59, 144, 1.6, -55, off('#3b4a5a'));
      for (let i = 0; i < 4; i++) { const r = k.cyl(138.5 + i * 1.6, 1.0, -57, 0.35, 0.35, 4.4, off('#9aa3ad'), 14); r.rotation.x = Math.PI / 2; r.position.set(138.6 + i * 1.6, 1.85, -57); }
      k.box(138, 0, -54.6, 144, 0.9, -53.4, off('#e9eef2'));
      k.colliders.push({ minX: 138, maxX: 144, minZ: -59, maxZ: -53.4, maxY: 2 });
    });
    k.model('Newspaper bundles', 'Newspaper', () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.box(137.4 + i * 1.3, j * 0.32, -46.4, 138.5 + i * 1.3, j * 0.32 + 0.3, -45.4, off(j % 2 ? '#e9e4da' : '#f4efe4')); k.collide(137.4, -46.4, 145.3, -45.4); });
    c.loc('newspaper', 'Banas Samachar (newspaper)', 131, -55.2);
    c.reserved.push({ minX: 121, maxX: 147, minZ: -63, maxZ: -43 });
  }

  // ======================================================== ZOYA'S BUNGALOW (Gandhi Nagar Society)
  {
    const lot = { x1: -34, z1: -104, x2: -14, z2: -78 };
    const b: Bx = { x1: -30, z1: -98, x2: -18, z2: -86 };
    B(lot.x1, 0, lot.z1, lot.x2, 0.02, lot.z2, '#79ae5a');
    for (const [x1, z1, x2, z2] of [[lot.x1, lot.z2 - 0.2, -26, lot.z2], [-22, lot.z2 - 0.2, lot.x2, lot.z2], [lot.x1, lot.z1, lot.x1 + 0.2, lot.z2], [lot.x2 - 0.2, lot.z1, lot.x2, lot.z2], [lot.x1, lot.z1, lot.x2, lot.z1 + 0.2]]) solid(x1, 0, z1, x2, 1.5, z2, '#e8e2d0');
    for (const x of [-26.3, -21.7]) solid(x - 0.3, 0, lot.z2 - 0.4, x + 0.3, 2.2, lot.z2 + 0.2, '#c4653a');
    B(-25.5, 0, b.z2, -22.5, 0.06, lot.z2, '#d8cfbd');
    c.bld("Zoya's bungalow", b, 3.4, off('#fbf3e4'), off('#b5523b'), new THREE.MeshStandardMaterial({ color: '#e9dfcf', roughness: 0.4 }), { s: [{ c: -24, w: 1.6 }] }, '#e0a458', off('#7e57c2'));
    c.wins(b, 's', [-28, -20]); c.wins(b, 'w', [-92]); c.wins(b, 'e', [-92]); c.wins(b, 'n', [-27, -21]);
    c.board('ઝોયા · ZOYA · 14 Gandhi Nagar', -24, 1.8, lot.z2 + 0.25, 0, 2.4, '#fff', '#7e57c2');
    k.wall(-30, -92, -18, -92, 3.4, off('#fbf3e4'), [{ at: 3, w: 1.2 }, { at: 9, w: 1.2 }]);
    P.sofa(-24, -87, Math.PI, W.fabricTeal, 2.4); seat('zoya_home', 'waiting', -24.5, -87.1, Math.PI, 0.45); seat('zoya_home', 'waiting', -23.5, -87.1, Math.PI, 0.45);
    P.coffeeTable(-24, -88.6); P.tvUnit(-24, -91.4);
    P.desk(-19.2, -88.8, -Math.PI / 2, c.wood, true); chairS('zoya_home', 'waiting', -20.3, -88.8, Math.PI / 2, W.fabricPink);
    k.box(-19.4, 0.78, -89.1, -19.0, 0.8, -88.5, W.metal); k.box(-19.05, 0.8, -89.1, -19.0, 1.15, -88.5, W.screen);   // Zoya's laptop
    P.plant(-29.3, -86.7); P.plant(-18.7, -86.7);
    P.bed(-26.5, -96, W.fabricPink); P.wardrobe(-19.2, -97.3); P.bookshelf(-29.6, -95, Math.PI / 2, 2);
    for (const [x, z] of [[-32, -80], [-16, -80], [-32, -102], [-16, -102]]) P.tree(x, z, 0.9);
    P.tulsi(-27.5, -82);
    c.loc('zoya_home', "Zoya's home", -21.5, -90);
    c.reserved.push({ minX: lot.x1 - 0.5, maxX: lot.x2 + 0.5, minZ: lot.z1 - 0.5, maxZ: lot.z2 + 0.5 });
    c.mm.base.push({ box: { minX: lot.x1, maxX: lot.x2, minZ: lot.z1, maxZ: lot.z2 }, color: '#79ae5a' });
  }

  // ======================================================== KABIR'S FLAT (Shanti Apartments, ground floor)
  {
    const b: Bx = { x1: 136, z1: -98, x2: 150, z2: -86 };
    const wallM = off('#f0e2c8');
    const roof = c.bld("Kabir's flat (Shanti Apartments)", b, 3.2, wallM, off('#d9cbb0'), new THREE.MeshStandardMaterial({ color: '#e6dccb', roughness: 0.45 }), { s: [{ c: 143, w: 1.6 }] }, '#d9a27a', off('#c97b4a'));
    // three storeys above the flat (part of its roof group, so they hide when you are inside)
    for (let f = 1; f <= 3; f++) {
      const y = f * 3.2;
      k.box(135.8, y + 0.35, -98.2, 150.2, y + 3.2, -85.8, wallM, { parent: roof });
      for (const x of [138.5, 143, 147.5]) k.box(x - 0.8, y + 1.4, -85.79, x + 0.8, y + 2.5, -85.75, W.window, { parent: roof });
      k.box(140, y + 0.35, -85.8, 146, y + 0.5, -84.8, off('#c97b4a'), { parent: roof });     // balcony slab
      k.box(140, y + 0.5, -84.9, 146, y + 1.4, -84.8, W.metal, { parent: roof });
    }
    k.box(135.6, 12.8, -98.4, 150.4, 13.3, -85.6, off('#c97b4a'), { parent: roof });
    // the rest of the apartment block (solid)
    solid(134, 0, -118, 163, 13.2, -98.4, '#f0e2c8'); solid(150.4, 0, -98.4, 163, 13.2, -86, '#f0e2c8');
    for (let y = 1.2; y < 12.5; y += 3.2) { for (let x = 152; x < 162; x += 3.4) B(x, y, -85.98, x + 1.6, y + 1.1, -85.92, c.mats.winLit); for (let x = 135; x < 162; x += 3.4) B(x, y, -118.08, x + 1.6, y + 1.1, -118.02, c.mats.winLit); }
    B(133.6, 13.2, -118.4, 163.4, 13.7, -85.6, '#c97b4a');
    c.atlasQuad(c.atlasSign('શાંતિ એપાર્ટમેન્ટ', 'SHANTI APARTMENTS', '#fff4d6', '#c97b4a'), 156.7, 3.6, -85.9, 0, 6);
    // flat interior: living room with sofa + TV, Kabir's gaming corner, dining table
    k.wall(136, -92, 146, -92, 3.2, wallM, [{ at: 5, w: 1.2 }]);
    P.sofa(140, -87.2, Math.PI, W.fabricBlue, 2.4); seat('kabir_home', 'waiting', 139.5, -87.3, Math.PI, 0.45); seat('kabir_home', 'waiting', 140.5, -87.3, Math.PI, 0.45);
    P.tvUnit(140, -91.4); P.coffeeTable(140, -88.8);
    P.desk(148.8, -89, -Math.PI / 2, c.wood, false); chairS('kabir_home', 'waiting', 147.7, -89, Math.PI / 2, W.black);
    k.box(149.1, 0.78, -89.6, 149.5, 1.3, -88.4, W.screen); P.beanbag(146.5, -87);
    P.diningTable(147.5, -95.5); P.bed(139, -96.5, W.fabricTeal); P.fridge(149.4, -97.3);
    P.plant(136.6, -86.6);
    c.loc('kabir_home', "Kabir's flat", 143, -89.6);
    c.reserved.push({ minX: 133, maxX: 164, minZ: -119, maxZ: -83 });
    c.mm.top.push({ box: { minX: 134, maxX: 163, minZ: -118, maxZ: -86 }, color: '#d9a27a' });
    for (let i = 0; i < 5; i++) cells.instance('scooter' + (i % 3), { geo: scooters[i % 3], mat: plain }, 152 + i * 1.6, 0, -84.4, Math.PI / 2 + 0.2);
  }

  // ======================================================== AUTO STANDS: shelter + bilingual sign at every stand
  for (const s of STANDS) {
    // find the road the stand is on and its outward side
    let best = ROADS[0], bd = Infinity;
    for (const r of ROADS) { const hz = r.a[1] === r.b[1]; const d = hz ? Math.abs(s.z - r.a[1]) : Math.abs(s.x - r.a[0]); const inside = hz ? s.x >= Math.min(r.a[0], r.b[0]) && s.x <= Math.max(r.a[0], r.b[0]) : s.z >= Math.min(r.a[1], r.b[1]) && s.z <= Math.max(r.a[1], r.b[1]); if (inside && d < bd) { bd = d; best = r; } }
    const hz = best.a[1] === best.b[1], hw = best.w / 2;
    const side = hz ? Math.sign(s.z - best.a[1]) : Math.sign(s.x - best.a[0]);
    const d = hw + 2.0, along = 3.2;
    const cx = hz ? s.x : best.a[0] + side * d, cz = hz ? best.a[1] + side * d : s.z;
    const ux = hz ? 1 : 0, uz = hz ? 0 : 1;   // along the road
    const nx = hz ? 0 : side, nz = hz ? side : 0; // away from the road
    for (const t of [-along / 2, along / 2]) { const px = cx + ux * t + nx * 0.2, pz = cz + uz * t + nz * 0.2; B(px - 0.06, 0, pz - 0.06, px + 0.06, 2.6, pz + 0.06, '#f2c230'); k.collide(px - 0.08, pz - 0.08, px + 0.08, pz + 0.08); }
    const x1 = cx - ux * (along / 2 + 0.3) - Math.abs(nx) * 0.9, x2 = cx + ux * (along / 2 + 0.3) + Math.abs(nx) * 0.9;
    const z1 = cz - uz * (along / 2 + 0.3) - Math.abs(nz) * 0.9, z2 = cz + uz * (along / 2 + 0.3) + Math.abs(nz) * 0.9;
    B(x1, 2.6, z1, x2, 2.75, z2, '#2a2d33');
    const rot = Math.atan2(-nx, -nz);   // the sign faces the road
    const sg = c.atlasSign('ઓટો સ્ટેન્ડ · AUTO STAND', s.name, '#111', '#f2c230');
    c.atlasQuad(sg, cx - nx * 0.92 + 0, 3.1, cz - nz * 0.92, rot, 3.2, 0.8);
    c.atlasQuad(sg, cx - nx * 0.9, 3.1, cz - nz * 0.9, rot + Math.PI, 3.2, 0.8);
    B(cx - nx * 0.91 - (hz ? 1.6 : 0.03), 2.7, cz - nz * 0.91 - (hz ? 0.03 : 1.6), cx - nx * 0.91 + (hz ? 1.6 : 0.03), 3.5, cz - nz * 0.91 + (hz ? 0.03 : 1.6), '#2a2d33');
    // bench under the shelter (faces the road)
    const bx = cx + nx * 0.45, bz = cz + nz * 0.45;
    B(bx - ux * 1.2 - Math.abs(nx) * 0.2, 0.4, bz - uz * 1.2 - Math.abs(nz) * 0.2, bx + ux * 1.2 + Math.abs(nx) * 0.2, 0.46, bz + uz * 1.2 + Math.abs(nz) * 0.2, '#7a5a3a', 'detail');
    for (const t of [-1, 0, 1]) seat('stand', 'waiting', bx + ux * t * 0.8, bz + uz * t * 0.8, rot, 0.47);
  }

  // ======================================================== parked scooters by the shops
  for (const [x, z, n, r] of [[60, 19.2, 6, 0], [92, 19.2, 4, 0], [-90, 19.2, 4, 0], [-66, 19.2, 3, 0], [-160, -64.4, 4, Math.PI], [-136.5, 30, 5, Math.PI / 2], [-136.5, 120, 5, Math.PI / 2], [104, -77, 5, 0], [-12, -63.9, 4, Math.PI]] as const) {
    for (let i = 0; i < n; i++) { const hz = Math.abs(r) < 0.1 || Math.abs(r - Math.PI) < 0.1; const px = hz ? x + i * 1.1 : x, pz = hz ? z : z + i * 1.1; cells.instance('scooter' + (i % 3), { geo: scooters[i % 3], mat: plain }, px, 0, pz, (hz ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.3); }
  }
}
