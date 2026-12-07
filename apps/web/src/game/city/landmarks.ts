// Palanpur's landmarks: Kirti Stambh, Mithi Vav, Gathaman Darwaja and the old bazaar, Heera Bazaar's diamond offices,
// Chaman Bagh, Nawab's Palace, the Mahadev temple, the food street, the Kite Ground, the grand Palanpur Junction and
// the home courtyard. Exteriors are written straight into the merged cells; enterable rooms use ctx.bld().
import * as THREE from 'three';
import type { Ctx } from './ctx';
import { CIRCLE, VAV, RAIL } from './plan';
import { kiteProto, pennantProto, stoolProto, cowProto, palmProto, treeProto, bushProto, scooterProto, bollardProto } from './protos';
import { worldUV } from './streets';

export function buildLandmarks(c: Ctx) {
  const { cells, k, P, W, quality } = c;
  const low = quality === 'low';
  const plain = cells.plainMat();
  const rnd = c.rnd;
  const solid = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material, layer: 'static' | 'detail' = 'static') => {
    cells.box(x1, y1, z1, x2, y2, z2, paint, layer);
    k.colliders.push({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2), maxY: Math.max(y1, y2) });
  };
  const B = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material, layer: 'static' | 'detail' = 'static') => cells.box(x1, y1, z1, x2, y2, z2, paint, layer);
  const cyl = (x: number, y: number, z: number, rt: number, rb: number, h: number, paint: string | THREE.Material, seg = 10, layer: 'static' | 'detail' = 'static') =>
    cells.geo(new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(x, y + h / 2, z), paint, layer, [x, z]);
  const dome = (x: number, y: number, z: number, r: number, paint: string | THREE.Material, seg = 12, sy = 1) =>
    cells.geo(new THREE.SphereGeometry(r, seg, Math.max(4, seg / 2), 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y, z), paint, 'static', [x, z]);
  const mark = (id: string, name: string, x: number, z: number) => {
    c.landmarks.push({ id, name, x, z });
    c.objects.push({ id: 'postcard_' + id, x, z, radius: 2, label: 'Film: ' + name, zone: 'town' });
  };
  const flatM = (x1: number, z1: number, x2: number, z2: number, color: string, y = 0.05) => B(x1, 0, z1, x2, y, z2, color);
  const tree = (x: number, z: number, s = 1) => {
    const v = Math.floor(rnd() * 4);
    cells.instance('ltree' + v, { geo: treeGeo[v], mat: plain }, x, 0, z, rnd() * 6, s);
    k.collide(x - 0.25 * s, z - 0.25 * s, x + 0.25 * s, z + 0.25 * s);
  };
  const treeGeo = [0, 1, 2, 3].map((v) => treeProto(v, low));
  const palmGeo = palmProto(low), bushGeo = bushProto(low);
  const palm = (x: number, z: number) => { cells.instance('palm', { geo: palmGeo, mat: plain }, x, 0, z, rnd() * 6, 0.9 + rnd() * 0.3); k.collide(x - 0.2, z - 0.2, x + 0.2, z + 0.2); };
  const bush = (x: number, z: number, s = 1) => cells.instance('bush', { geo: bushGeo, mat: plain }, x, 0, z, rnd() * 6, s);
  const seatsOn = (room: string, kind: 'bench' | 'waiting' | 'canteen' | 'class', pts: [number, number, number, number?][]) => {
    for (const [x, z, yaw, y] of pts) c.seats.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +yaw.toFixed(3), y: y ?? 0.45, room, kind });
  };
  /** Garden bench (props) + its two seats. rot like props: sitters face local -z. */
  const bench = (x: number, z: number, rot: number, room: string) => {
    P.bench(x, z, rot);
    const yaw = rot + Math.PI, cs = Math.cos(rot), sn = Math.sin(rot);
    seatsOn(room, 'bench', [-0.5, 0.5].map((lx) => [x + lx * cs - 0.05 * sn, z - lx * sn - 0.05 * cs, yaw, 0.47] as [number, number, number, number]));
  };
  const cows = cowProto(true), cows2 = cowProto(false);
  const cow = (x: number, z: number, rot: number, white = true) => { cells.instance(white ? 'cow' : 'cow2', { geo: white ? cows : cows2, mat: plain }, x, 0, z, rot); k.collide(x - 0.9, z - 0.9, x + 0.9, z + 0.9); };

  // ======================================================== KIRTI STAMBH (roundabout centre)
  {
    const { x, z } = CIRCLE;
    cyl(x, 0, z, CIRCLE.island, CIRCLE.island, 0.28, '#c9c3b8', 40);              // kerb
    cyl(x, 0, z, CIRCLE.island - 0.35, CIRCLE.island - 0.35, 0.32, '#5f9a45', 40);  // lawn
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; bush(x + Math.cos(a) * 7.4, z + Math.sin(a) * 7.4, 0.8); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; cyl(x + Math.cos(a) * 5.2, 0.3, z + Math.sin(a) * 5.2, 0.9, 1.1, 0.35, '#c4653a', 12); }
    // stepped plinth
    solid(x - 3.4, 0, z - 3.4, x + 3.4, 0.6, z + 3.4, '#d9c7a6');
    B(x - 2.8, 0.6, z - 2.8, x + 2.8, 1.2, z + 2.8, '#cbb08a');
    B(x - 2.2, 1.2, z - 2.2, x + 2.2, 3.4, z + 2.2, '#d8b48a');
    B(x - 2.35, 3.4, z - 2.35, x + 2.35, 3.7, z + 2.35, '#f2ead8');
    // the tower: slender, tapering, with white bands, small balconies and a domed chhatri on top
    const H = 26;
    for (let i = 0; i < 6; i++) {
      const y0 = 3.7 + i * 3.4, r0 = 1.55 - i * 0.1, r1 = r0 - 0.1;
      cyl(x, y0, z, r1, r0, 3.1, '#d8b48a', 8);
      cyl(x, y0 + 3.1, z, r1 + 0.12, r1 + 0.12, 0.3, '#f2ead8', 8);
      if (i % 2 === 1) for (let q = 0; q < 4; q++) { const a = (q / 4) * Math.PI * 2; B(x + Math.cos(a) * (r1 + 0.05) - 0.25, y0 + 1.2, z + Math.sin(a) * (r1 + 0.05) - 0.25, x + Math.cos(a) * (r1 + 0.05) + 0.25, y0 + 2.2, z + Math.sin(a) * (r1 + 0.05) + 0.25, '#7a5a3a'); }
    }
    const yt = 3.7 + 6 * 3.4;
    cyl(x, yt, z, 1.4, 1.1, 0.35, '#f2ead8', 8);
    for (let q = 0; q < 4; q++) { const a = (q / 4) * Math.PI * 2 + Math.PI / 4; cyl(x + Math.cos(a) * 0.85, yt + 0.35, z + Math.sin(a) * 0.85, 0.09, 0.09, 1.6, '#f2ead8', 6); }
    cyl(x, yt + 1.95, z, 1.25, 1.25, 0.2, '#d8b48a', 8);
    dome(x, yt + 2.15, z, 1.05, '#f2ead8', 10, 1.1);
    cyl(x, yt + 3.2, z, 0.05, 0.12, 1.2, W.gold, 6);
    void H;
    // clock faces on the plinth and the name plaques
    for (const [dx, dz, rot] of [[0, 2.21, 0], [0, -2.21, Math.PI], [2.21, 0, Math.PI / 2], [-2.21, 0, -Math.PI / 2]] as const) {
      cells.geo(new THREE.CircleGeometry(0.7, 16).rotateY(rot).translate(x + dx * 1.0 + Math.sin(rot) * 0.02, 2.6, z + dz * 1.0 + Math.cos(rot) * 0.02), '#fbf6e6', 'static', [x, z], false);
    }
    c.plate('કીર્તિ સ્તંભ · KIRTI STAMBH', x, 0.95, z + 2.82, 0, 4.4, '#fff4d6', '#8f3f2b');
    c.plate('કીર્તિ સ્તંભ · KIRTI STAMBH', x, 0.95, z - 2.82, Math.PI, 4.4, '#fff4d6', '#8f3f2b');
    for (const [dx, dz] of [[3.9, 3.9], [-3.9, 3.9], [3.9, -3.9], [-3.9, -3.9]]) { cyl(x + dx, 0.3, z + dz, 0.08, 0.1, 3, '#2a2d33', 6); cells.geo(new THREE.SphereGeometry(0.25, 8, 6).translate(x + dx, 3.45, z + dz), W.lamp, 'static', [x, z], false); k.collide(x + dx - 0.15, z + dz - 0.15, x + dx + 0.15, z + dz + 0.15); }
    c.reserved.push({ minX: x - CIRCLE.outer - 2.4, maxX: x + CIRCLE.outer + 2.4, minZ: z - CIRCLE.outer - 2.4, maxZ: z + CIRCLE.outer + 2.4, noFoot: false });
    c.mm.top.push({ box: { minX: x - CIRCLE.island, maxX: x + CIRCLE.island, minZ: z - CIRCLE.island, maxZ: z + CIRCLE.island }, color: '#5f9a45' });
    c.loc('kirti_stambh', 'Kirti Stambh', 64, -56);
    mark('kirti_stambh', 'Kirti Stambh', 63.5, -55.5);
    c.crowd.push({ x: 66, z: -52, radius: 3, count: 4, zone: 'town', activity: 'chat' });
  }

  // ======================================================== MITHI VAV (stepwell)
  {
    const { pit, gallery: g } = VAV;
    const stone = '#c8ad84', dark = '#a98f68', deep = '#8f7656';
    // gallery paving and the parapet around the pit (one collider covers the whole pit)
    B(g.x1, 0, g.z1, g.x2, 0.08, pit.z1, '#d9c7a6'); B(g.x1, 0, pit.z2, g.x2, 0.08, g.z2, '#d9c7a6');
    B(g.x1, 0, pit.z1, pit.x1, 0.08, pit.z2, '#d9c7a6'); B(pit.x2, 0, pit.z1, g.x2, 0.08, pit.z2, '#d9c7a6');
    k.colliders.push({ minX: pit.x1 - 0.3, maxX: pit.x2 + 0.3, minZ: pit.z1 - 0.3, maxZ: pit.z2 - 0.6, maxY: 0.9 });
    for (const [x1, z1, x2, z2] of [[pit.x1 - 0.4, pit.z1, pit.x1, pit.z2], [pit.x2, pit.z1, pit.x2 + 0.4, pit.z2], [pit.x1 - 0.4, pit.z1 - 0.4, pit.x2 + 0.4, pit.z1]]) B(x1, 0, z1, x2, 0.8, z2, stone);
    for (let z = pit.z1; z <= pit.z2; z += 4) for (const x of [pit.x1 - 0.2, pit.x2 + 0.2]) B(x - 0.3, 0, z - 0.3, x + 0.3, 1.1, z + 0.3, dark);
    // pit walls with carved niches
    B(pit.x1 - 0.5, -10, pit.z1, pit.x1, 0, pit.z2, stone); B(pit.x2, -10, pit.z1, pit.x2 + 0.5, 0, pit.z2, stone); B(pit.x1, -10, pit.z1 - 0.5, pit.x2, 0, pit.z1, stone);
    for (let z = pit.z2 - 3; z > pit.z1 + 2; z -= 3) for (const [x, s] of [[pit.x1, 1], [pit.x2, -1]] as const) {
      const lvl = Math.max(-8.4, -Math.floor((pit.z2 - z) / 4) * 1.2);
      B(x, lvl + 0.8, z - 0.6, x + s * 0.12, lvl + 2.2, z + 0.6, deep);
      B(x, lvl + 2.2, z - 0.8, x + s * 0.25, lvl + 2.4, z + 0.8, dark);
    }
    // descending terraces (each 4 m, 1.2 m lower), with steps and pillared pavilions every other landing
    const nT = 7;
    for (let i = 0; i < nT; i++) {
      const zTop = pit.z2 - i * 4, zEnd = zTop - 4, y = -(i + 1) * 1.2;
      B(pit.x1, -10, zEnd, pit.x2, y, zTop - 1.5, i % 2 ? stone : dark);                                   // landing
      for (let s = 0; s < 3; s++) B(pit.x1 + 2.5, -10, zTop - 1.5 + s * 0.5, pit.x2 - 2.5, y + 0.4 * (3 - s), zTop - 1.0 + s * 0.5, stone); // steps
      B(pit.x1, -10, zTop - 1.5, pit.x1 + 2.5, y + 1.2, zTop, dark); B(pit.x2 - 2.5, -10, zTop - 1.5, pit.x2, y + 1.2, zTop, dark);
      if (i % 2 === 1) {
        for (const x of [pit.x1 + 0.6, pit.x1 + 4.8, pit.x2 - 4.8, pit.x2 - 0.6]) { B(x - 0.3, y, zEnd + 0.5, x + 0.3, -0.4, zEnd + 1.1, '#d9c7a6'); B(x - 0.45, y, zEnd + 0.35, x + 0.45, y + 0.3, zEnd + 1.25, dark); }
        B(pit.x1, -0.4, zEnd + 0.3, pit.x2, 0, zEnd + 1.3, '#d9c7a6');                                    // beam at ground level
        B(pit.x1, -1.2, zEnd + 0.45, pit.x2, -0.4, zEnd + 1.15, dark);
      }
    }
    // the well shaft and water at the bottom
    const wz = pit.z1 + 2.5;
    B(pit.x1, -10, pit.z1, pit.x2, -9.0, pit.z2 - nT * 4, deep);
    cells.geo(new THREE.CircleGeometry(4.2, 20).rotateX(-Math.PI / 2).translate((pit.x1 + pit.x2) / 2, -8.8, wz), c.mats.water, 'static', [(pit.x1 + pit.x2) / 2, wz], false);
    cells.geo(new THREE.CylinderGeometry(4.6, 4.6, 8.8, 20, 1, true).translate((pit.x1 + pit.x2) / 2, -4.4, wz), deep, 'static', [(pit.x1 + pit.x2) / 2, wz], false);
    // entrance pavilion (chhatri) at the top of the steps, on the gallery
    const ex = (pit.x1 + pit.x2) / 2;
    for (const x of [pit.x1 + 0.5, pit.x2 - 0.5]) for (const z of [pit.z2 + 0.6, pit.z2 + 4.4]) solid(x - 0.25, 0, z - 0.25, x + 0.25, 3.6, z + 0.25, '#d9c7a6');
    B(pit.x1, 3.6, pit.z2 + 0.2, pit.x2, 4.0, pit.z2 + 4.8, dark);
    for (const x of [pit.x1 + 3, ex, pit.x2 - 3]) dome(x, 4.0, pit.z2 + 2.5, 1.3, stone, 10);
    for (const x of [pit.x1 + 3, ex, pit.x2 - 3]) cyl(x, 5.2, pit.z2 + 2.5, 0.03, 0.08, 0.6, W.gold, 6);
    c.board('મીઠી વાવ · MITHI VAV · c. 1320', ex, 2.2, pit.z2 + 5.4, 0, 4.2, '#5b2a12', '#f2e3c2');
    c.board('Please do not litter · કચરો ન નાખો', g.x2 + 1.2, 1.4, pit.z2 - 6, Math.PI / 2, 2.4, '#fff', '#2e7d32');
    for (const [x, z] of [[g.x1 - 3, g.z2 + 2], [g.x2 + 3, g.z2 + 2], [g.x1 - 4, g.z1 + 8], [g.x2 + 4, g.z1 + 8], [g.x2 + 4, -160]]) tree(x, z, 1.1);
    // footpath from Heera Bazaar Road
    B(g.x2, 0, -139.5, -135.6, 0.07, -137, '#d9c7a6');
    c.walkways.push({ points: [[-136.5, -138.2], [-170, -138.2], [-186, -138.6], [g.x1 + 1, -141.5], [g.x1 + 1, g.z1 + 1], [g.x2 - 1, g.z1 + 1], [g.x2 - 1, -141.5], [-186, -141.5]], loop: false, zone: 'town', busy: 0.15 });
    bench(g.x2 + 1.4, -150, Math.PI / 2, 'mithi_vav'); bench(g.x1 - 1.4, -150, -Math.PI / 2, 'mithi_vav');
    c.reserved.push({ minX: g.x1 - 2, maxX: g.x2 + 2, minZ: g.z1 - 2, maxZ: g.z2 + 2 });
    c.mm.top.push({ box: { minX: g.x1, maxX: g.x2, minZ: g.z1, maxZ: g.z2 }, color: '#d9c7a6' }, { box: { minX: pit.x1, maxX: pit.x2, minZ: pit.z1, maxZ: pit.z2 }, color: '#8f7656' });
    c.loc('mithi_vav', 'Mithi Vav (stepwell)', ex + 3, pit.z2 + 3.2);
    mark('mithi_vav', 'Mithi Vav', ex - 3, pit.z2 + 3.2);
    c.crowd.push({ x: ex, z: pit.z2 + 6, radius: 2.5, count: 2, zone: 'town', activity: 'chat' });
  }

  // ======================================================== GATHAMAN DARWAJA + the old city wall
  {
    const gx = -148, stone = '#bda57f', dark = '#9c8462', z1 = -73, z2 = -67;
    for (const [a, b] of [[-81, z1], [z2, -59]]) {
      solid(gx - 3, 0, a, gx + 3, 9.5, b, stone);
      for (let i = 0; i < 4; i++) B(gx - 3.2, 9.5, a + i * ((b - a) / 4), gx + 3.2, 10.6, a + i * ((b - a) / 4) + (b - a) / 8, dark); // merlons
      for (const s of [-1, 1]) { B(gx + s * 3 - 0.05, 4.5, (a + b) / 2 - 0.8, gx + s * 3 + s * 0.4, 6.5, (a + b) / 2 + 0.8, dark); B(gx + s * 3, 6.5, (a + b) / 2 - 1.1, gx + s * 3 + s * 0.7, 6.8, (a + b) / 2 + 1.1, '#7a5a3a'); } // jharokha
    }
    B(gx - 3, 6.2, z1, gx + 3, 9.5, z2, stone);                                       // over the opening
    for (let i = 0; i < 3; i++) B(gx - 3.2, 9.5, z1 + i * 2, gx + 3.2, 10.6, z1 + i * 2 + 1, dark);
    for (const s of [-1, 1]) {
      const arch = new THREE.RingGeometry(2.6, 3.2, 14, 1, 0, Math.PI).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).translate(gx + s * 3.02, 3.6, (z1 + z2) / 2);
      cells.geo(arch, '#e4d3b0', 'static', [gx, (z1 + z2) / 2], false);
      const fill = new THREE.RingGeometry(3.0, 6, 4, 1, 0, Math.PI).rotateY(s > 0 ? Math.PI / 2 : -Math.PI / 2).translate(gx + s * 3.0, 3.6, (z1 + z2) / 2);
      void fill;
    }
    // wooden studded gate leaves, open
    for (const [z, s] of [[z1 + 0.1, 1], [z2 - 0.1, -1]] as const) { B(gx - 2.6, 0, z, gx - 1.0, 5.6, z + s * 0.25, '#5b3a22'); for (let i = 0; i < 4; i++) B(gx - 2.5, 0.8 + i * 1.2, z + s * 0.25, gx - 1.1, 0.88 + i * 1.2, z + s * 0.32, '#3a3a3a'); }
    c.board('ગઠામણ દરવાજો · GATHAMAN DARWAJA', gx + 3.2, 7.6, (z1 + z2) / 2, Math.PI / 2, 5.6, '#fff4d6', '#7a3b1f');
    // city wall stubs north and south
    for (const [a, b] of [[-112, -81], [-59, -26]]) {
      solid(gx - 1, 0, a, gx + 1, 5.5, b, stone);
      for (let z = a; z < b - 1; z += 2.2) B(gx - 1.15, 5.5, z, gx + 1.15, 6.3, z + 1.1, dark);
      B(gx - 1.6, 0, a - 1.6, gx + 1.6, 7, a + 1.6, dark); k.collide(gx - 1.6, a - 1.6, gx + 1.6, a + 1.6);
    }
    B(gx - 1.6, 0, -27.6, gx + 1.6, 7, -24.4, dark); k.collide(gx - 1.6, -27.6, gx + 1.6, -24.4);
    // plaza between the gate and the road
    B(-145, 0, -82, -135.7, 0.06, -58, '#cdb991');
    c.reserved.push({ minX: gx - 3.5, maxX: -135.8, minZ: -83, maxZ: -57 }, { minX: gx - 2, maxX: gx + 2, minZ: -114, maxZ: -24 });
    c.mm.top.push({ box: { minX: gx - 3, maxX: gx + 3, minZ: -81, maxZ: -59 }, color: '#9c8462' }, { box: { minX: gx - 1, maxX: gx + 1, minZ: -112, maxZ: -24 }, color: '#9c8462' });
    c.loc('old_city_gate', 'Gathaman Darwaja (old city gate)', -140, -64);
    mark('old_city_gate', 'Gathaman Darwaja', -139, -75);
    cow(-141, -78.5, 0.4); cow(-160, -69.5, 2.2, false); cow(-198, -62, -1.1);
    c.crowd.push({ x: -140, z: -70, radius: 3, count: 4, zone: 'town', activity: 'chat' });
  }

  // ======================================================== OLD BAZAAR LANES (pedestrian only)
  {
    const lane = { z1: -73, z2: -67, x1: -236, x2: -151 }, cross = { x1: -196, x2: -190, z1: -118, z2: -24 };
    B(lane.x1, 0, lane.z1, lane.x2 + 3, 0.05, lane.z2, '#b9a98c'); B(cross.x1, 0, cross.z1, cross.x2, 0.05, cross.z2, '#b9a98c');
    c.mm.roads.push({ box: { minX: lane.x1, maxX: lane.x2, minZ: lane.z1, maxZ: lane.z2 }, color: '#b9a98c' }, { box: { minX: cross.x1, maxX: cross.x2, minZ: cross.z1, maxZ: cross.z2 }, color: '#b9a98c' });
    const walls = ['#d9b77a', '#e8d5b0', '#c97b4a', '#7a9cc4', '#e9e1cf', '#d98c6a', '#b5c9a0', '#efe0b8'];
    const awn = ['#c0392b', '#2f6f8f', '#d9a13b', '#2f8f83', '#7e57c2', '#e67e22'];
    const shops = [['મસાલા ભંડાર', 'Masala Bhandar'], ['કાપડ બજાર', 'Kapad Bazaar'], ['વાસણ ઘર', 'Vasan Ghar'], ['ચાંદી જ્વેલર્સ', 'Chandi Jewellers'], ['મીઠાઈ', 'Mithai'], ['ચંપલ સ્ટોર', 'Chappal Store'], ['પતંગ ભંડાર', 'Patang Bhandar'], ['બાંધણી', 'Bandhani Saree'], ['અત્તર', 'Attar House'], ['પૂજા સામગ્રી', 'Puja Samagri']];
    let si = 0;
    const tailor = { x1: -181, x2: -171 };
    /** One old-city house with a shop on the ground floor, its front on the lane (front = the lane side). */
    const oldHouse = (x1: number, x2: number, zf: number, zb: number) => {
      const out = zb < zf ? 1 : -1, h = 6 + Math.floor(rnd() * 3) * 2.6, wc = walls[Math.floor(rnd() * walls.length)], ac = awn[Math.floor(rnd() * awn.length)];
      const zmin = Math.min(zf, zb), zmax = Math.max(zf, zb);
      solid(x1, 0, zmin, x2, h, zmax, wc);
      B(x1 - 0.1, h, zmin - 0.1, x2 + 0.1, h + 0.5, zmax + 0.1, '#f2ead8');                     // parapet
      B(x1 - 0.1, 2.9, zf - out * 0.05, x2 + 0.1, 3.1, zf + out * 0.25, '#f2ead8');               // floor band
      // shop opening (dark recess) with goods
      const w = x2 - x1;
      B(x1 + 0.4, 0, zf + out * 0.02, x2 - 0.4, 2.5, zf + out * 0.06, '#2a2119');
      B(x1 + 0.3, 2.5, zf + out * 0.02, x2 - 0.3, 2.75, zf + out * 0.3, '#8a8a88');               // rolled shutter
      // awning (sloped cloth) on two posts
      const ay = 2.8, a2 = 2.3, d = 1.6;
      cells.geo(new THREE.PlaneGeometry(w - 0.4, d + 0.1).rotateX(-Math.PI / 2 - out * 0.32).translate((x1 + x2) / 2, (ay + a2) / 2, zf + out * d / 2), new THREE.MeshStandardMaterial({ color: ac, side: THREE.DoubleSide, roughness: 1 }), 'static', [(x1 + x2) / 2, zf]);
      for (const x of [x1 + 0.35, x2 - 0.35]) B(x - 0.04, 0, zf + out * (d - 0.05), x + 0.04, a2, zf + out * (d + 0.03), '#5b3a22', 'detail');
      // goods: sacks of spices, hanging cloth, pots
      const kind = Math.floor(rnd() * 3);
      if (kind === 0) for (let i = 0; i < Math.floor(w / 0.8); i++) { const sx = x1 + 0.6 + i * 0.8; cyl(sx, 0, zf + out * 0.6, 0.28, 0.3, 0.55, '#b89b6a', 8, 'detail'); cyl(sx, 0.55, zf + out * 0.6, 0.26, 0.26, 0.05, ['#d62f2f', '#f2c230', '#8d5a2b', '#e67e22', '#3f8f3a'][i % 5], 8, 'detail'); }
      else if (kind === 1) for (let i = 0; i < Math.floor(w / 0.6); i++) B(x1 + 0.4 + i * 0.6, 0.9, zf + out * (d - 0.15), x1 + 0.85 + i * 0.6, 2.3, zf + out * (d - 0.1), awn[(i + si) % awn.length], 'detail');
      else for (let i = 0; i < Math.floor(w / 0.9); i++) cyl(x1 + 0.6 + i * 0.9, 0.0, zf + out * 0.5, 0.25, 0.18, 0.4, '#c9a24a', 8, 'detail');
      // jharokha balcony on the upper floor
      const mx = (x1 + x2) / 2;
      B(mx - 1.1, 3.6, zf, mx + 1.1, 3.75, zf + out * 0.8, '#7a5a3a'); B(mx - 1.1, 3.75, zf + out * 0.7, mx + 1.1, 4.4, zf + out * 0.8, '#7a5a3a');
      B(mx - 0.7, 3.9, zf - out * 0.02, mx + 0.7, 5.3, zf + out * 0.04, c.mats.winLit ?? W.window);
      B(mx - 1.2, 5.6, zf, mx + 1.2, 5.75, zf + out * 0.9, '#a8573a');
      if (h > 7) B(mx - 0.6, 6.4, zf - out * 0.02, mx + 0.6, 7.6, zf + out * 0.04, c.mats.winDark ?? W.window);
      // shop sign from the atlas
      const [gu, en] = shops[si++ % shops.length];
      const s = c.atlasSign(gu, en, '#fff4d6', ac);
      c.atlasQuad(s, mx, 3.35, zf + out * 0.08, out > 0 ? 0 : Math.PI, Math.min(3.2, w - 0.6));
      return h;
    };
    // north (low z) and south side of the main lane
    for (const [zf, zb] of [[lane.z1, lane.z1 - 10], [lane.z2, lane.z2 + 10]] as const) {
      let x = lane.x2 - 1;
      while (x > lane.x1 + 4) {
        const w = 5 + Math.floor(rnd() * 3);
        const x1 = x - w;
        if (x1 < cross.x2 + 0.2 && x > cross.x1 - 0.2) { x = cross.x1 - 0.2; continue; }
        if (zf === lane.z1 && x1 < tailor.x2 + 0.2 && x > tailor.x1 - 0.2) { x = tailor.x1 - 0.2; continue; }
        oldHouse(x1, x, zf, zb); x = x1 - 0.15;
      }
    }
    for (const [xf, xb] of [[cross.x1, cross.x1 - 9], [cross.x2, cross.x2 + 9]] as const) {
      let z = cross.z1 + 1;
      while (z < cross.z2 - 4) {
        const w = 5 + Math.floor(rnd() * 3), z2 = z + w;
        if (z2 > lane.z1 - 10.2 && z < lane.z2 + 10.2) { z = lane.z2 + 10.4; continue; }
        // houses facing the cross lane: build as rotated (front on x)
        const out = xb < xf ? 1 : -1, h = 6 + Math.floor(rnd() * 2) * 2.6, wc = walls[Math.floor(rnd() * walls.length)], ac = awn[Math.floor(rnd() * awn.length)];
        solid(Math.min(xf, xb), 0, z, Math.max(xf, xb), h, z2, wc);
        B(Math.min(xf, xb) - 0.1, h, z - 0.1, Math.max(xf, xb) + 0.1, h + 0.5, z2 + 0.1, '#f2ead8');
        B(xf - out * 0.06, 0, z + 0.4, xf - out * 0.02, 2.5, z2 - 0.4, '#2a2119');
        B(xf - out * 0.3, 2.5, z + 0.3, xf, 2.75, z2 - 0.3, '#8a8a88');
        B(xf - out * 0.8, 3.6, (z + z2) / 2 - 1, xf, 3.75, (z + z2) / 2 + 1, '#7a5a3a');
        B(xf - out * 0.06, 3.9, (z + z2) / 2 - 0.7, xf - out * 0.02, 5.3, (z + z2) / 2 + 0.7, c.mats.winLit ?? W.window);
        cells.geo(new THREE.PlaneGeometry(1.6, w - 0.4).rotateX(-Math.PI / 2).rotateZ(-out * 0.32).translate(xf - out * 0.8, 2.55, (z + z2) / 2), new THREE.MeshStandardMaterial({ color: ac, side: THREE.DoubleSide, roughness: 1 }), 'static', [xf, z]);
        z = z2 + 0.15;
      }
    }
    // hanging bunting across the lane
    const pen = ['#c0392b', '#f2c230', '#2f8f83', '#e67e22', '#7e57c2'].map((cc) => pennantProto(cc));
    for (let x = lane.x2 - 8; x > lane.x1 + 4; x -= 12) c.pools.push([x, (lane.z1 + lane.z2) / 2]);
    for (let z = cross.z1 + 6; z < cross.z2; z += 12) c.pools.push([(cross.x1 + cross.x2) / 2, z]);
    for (let x = lane.x2 - 6; x > lane.x1 + 4; x -= 9) {
      B(x - 0.01, 5.0, lane.z1 - 0.2, x + 0.01, 5.02, lane.z2 + 0.2, '#333', 'detail');
      for (let z = lane.z1 + 0.3; z < lane.z2; z += 0.6) cells.instance('pen' + (Math.round(z * 10) % 5), { geo: pen[Math.abs(Math.round(z * 10)) % 5], mat: plain, shadow: false }, x, 5.0, z, Math.PI / 2);
    }
    // Ismail Chacha's tailor shop (enterable)
    const T = { x1: tailor.x1, z1: lane.z1 - 10, x2: tailor.x2, z2: lane.z1 };
    c.bld('Ismail tailor shop', T, 3.4, k.mat('#e8d5b0'), k.mat('#a8573a'), k.mat('#cdb991'), { s: [{ c: -176, w: 2.4 }] }, '#c97b4a', k.mat('#7a5a3a'));
    c.wins(T, 's', [-179.5, -172.5], 1.0, 2.2, 1.4, k.mat('#2f6f8f'));
    c.sign('ઇસ્માઇલ ટેલર્સ · ISMAIL TAILORS', T, 's', -176, 2.95, 6, '#fff4d6', '#2f6f8f', c.GL.sign);
    P.counter(-176, -79, 0, 4, k.mat('#7a5a3a'), k.mat('#d9c7a6'));
    for (const x of [-179.6, -172.4]) {
      k.model('Sewing machine table', 'Town furniture', () => {
        k.box(x - 0.6, 0.72, -81.6, x + 0.6, 0.76, -80.9, c.wood); for (const [a, b] of [[-0.55, -81.5], [0.55, -81.5], [-0.55, -81], [0.55, -81]]) k.box(x + a - 0.03, 0, b - 0.03, x + a + 0.03, 0.72, b + 0.03, W.black);
        k.box(x - 0.3, 0.76, -81.4, x + 0.2, 0.86, -81.15, W.black); k.box(x - 0.3, 0.86, -81.4, x - 0.18, 1.1, -81.15, W.black); k.box(x - 0.3, 1.1, -81.4, x + 0.15, 1.18, -81.15, W.black);
        k.cyl(x + 0.25, 0.86, -81.28, 0.08, 0.08, 0.04, W.metal, 10);
        k.colliders.push({ minX: x - 0.6, maxX: x + 0.6, minZ: -81.6, maxZ: -80.9, maxY: 0.8 });
      });
      P.chair(x, -80.2, Math.PI, c.wood);
      seatsOn('old_bazaar', 'waiting', [[x, -80.2, 0, 0.47]]);
    }
    k.model('Cloth roll shelf', 'Town furniture', () => {
      k.box(-180.6, 0, -83.7, -171.4, 2.2, -83.3, c.darkWood);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) k.cyl(-180.2 + i * 0.75, 0.3 + r * 0.7, -83.1, 0.14, 0.14, 0.5, k.mat(['#c0392b', '#1d3a8a', '#f2c230', '#2f8f83', '#ffffff', '#7e57c2', '#e67e22'][(i + r * 3) % 7]), 8).rotation.z = Math.PI / 2;
      k.collide(-180.6, -83.9, -171.4, -82.8);
    });
    k.model('Mannequin', 'Town furniture', () => { k.cyl(-180, 0, -76, 0.2, 0.25, 0.05, W.black, 10); k.cyl(-180, 0.05, -76, 0.03, 0.03, 0.9, W.black, 6); k.box(-180.25, 0.95, -76.15, -179.75, 1.65, -75.85, k.mat('#c0392b')); k.sphere(-180, 1.8, -76, 0.13, k.mat('#e0c8a8')); k.collide(-180.3, -76.3, -179.7, -75.7); });
    P.framedArt(-171.12, 1.7, -78, -Math.PI / 2, 1.2, 1.6, c.chart('Rates', ['Shirt ₹350', 'Kurta ₹450', 'Blouse ₹300', 'Alteration ₹50'], '#fbf6e6', '#2f6f8f', 300, 400));
    k.box(-171.18, 0.5, -82, -171.1, 2.2, -80.6, k.mat('#cfe9f5', { rough: 0.05, metal: 0.6 })); // mirror
    c.loc('old_bazaar', "Old bazaar · Ismail Chacha's tailor shop", -176, -77);
    c.walkways.push({ points: [[-152, -70], [-175, -70], [-193, -70], [-215, -70], [-234, -70]], loop: false, zone: 'town', busy: 0.9 });
    c.walkways.push({ points: [[-193, -116], [-193, -95], [-193, -70], [-193, -45], [-193, -26]], loop: false, zone: 'town', busy: 0.7 });
    c.crowd.push({ x: -200, z: -70, radius: 3, count: 6, zone: 'town', activity: 'shop' }, { x: -165, z: -70, radius: 2.5, count: 4, zone: 'town', activity: 'shop' });
    c.reserved.push({ minX: lane.x1 - 2, maxX: lane.x2, minZ: -118, maxZ: -24 });
    c.mm.top.push({ box: { minX: lane.x1, maxX: lane.x2, minZ: lane.z1 - 10, maxZ: lane.z1 }, color: '#c9a77a' }, { box: { minX: lane.x1, maxX: lane.x2, minZ: lane.z2, maxZ: lane.z2 + 10 }, color: '#c9a77a' },
      { box: { minX: cross.x1 - 9, maxX: cross.x1, minZ: cross.z1, maxZ: cross.z2 }, color: '#c9a77a' }, { box: { minX: cross.x2, maxX: cross.x2 + 9, minZ: cross.z1, maxZ: cross.z2 }, color: '#c9a77a' });
  }

  // ======================================================== CHAMAN BAGH (garden and lake)
  {
    const gz = 171, lx = 120, lz = 214, rx = 30, rz = 17;
    flatM(58, gz, 166, 248, '#6aa84f', 0.04);
    // compound railing with a gate
    for (const [x1, x2] of [[58, 93], [99, 166]]) { B(x1, 0, gz - 0.2, x2, 0.6, gz + 0.2, '#e8e2d0'); for (let x = x1; x <= x2; x += 2.5) B(x - 0.15, 0, gz - 0.25, x + 0.15, 1.3, gz + 0.25, '#e8e2d0'); B(x1, 1.1, gz - 0.05, x2, 1.15, gz + 0.05, '#2a2d33'); k.colliders.push({ minX: x1, maxX: x2, minZ: gz - 0.25, maxZ: gz + 0.25, maxY: 1.3 }); }
    for (const x of [92.5, 99.5]) solid(x - 0.5, 0, gz - 0.5, x + 0.5, 3.2, gz + 0.5, '#c4653a');
    B(92, 3.2, gz - 0.6, 100, 3.9, gz + 0.6, '#8f3f2b');
    c.board('ચમન બાગ · CHAMAN BAGH', 96, 3.55, gz - 0.65, Math.PI, 7, '#fff4d6', '#2e7d32');
    // paths
    B(94, 0, gz, 98, 0.06, 196, '#d9c18f');
    const lakeLoop: [number, number][] = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; lakeLoop.push([+(lx + Math.cos(a) * (rx + 3.2)).toFixed(2), +(lz + Math.sin(a) * (rz + 3.2)).toFixed(2)]); }
    for (let i = 0; i < 28; i++) { const [x1, z1] = lakeLoop[i], [x2, z2] = lakeLoop[(i + 1) % 28]; const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz), nx = -dz / L * 1.3, nz = dx / L * 1.3; cells.poly([[x1 - nx, z1 - nz], [x2 - nx, z2 - nz], [x2 + nx, z2 + nz], [x1 + nx, z1 + nz]], 0.06, '#d9c18f'); }
    c.walkways.push({ points: lakeLoop, loop: true, zone: 'town', busy: 0.5 });
    c.walkways.push({ points: [[96, 169.5], [93, 176.5], [93, 187.5], [96, 196]], loop: false, zone: 'town', busy: 0.4 });
    // the lake: water ellipse with a stone rim, and colliders in strips
    const water = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(lx, 0.05, lz);
    cells.geo(water, c.mats.water, 'static', [lx, lz], false);
    const rim = new THREE.RingGeometry(1, 1.06, 40, 1).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(lx, 0.2, lz);
    cells.geo(rim, '#c9c3b8', 'static', [lx, lz], false);
    cells.geo(new THREE.CylinderGeometry(1, 1, 0.2, 40, 1, true).scale(rx * 1.06, 1, rz * 1.06).translate(lx, 0.1, lz), '#c9c3b8', 'static', [lx, lz], false);
    for (let i = 0; i < 9; i++) { const zz = lz - rz + (i + 0.5) * (2 * rz / 9), hw = rx * Math.sqrt(Math.max(0, 1 - ((zz - lz) / rz) ** 2)); k.colliders.push({ minX: lx - hw, maxX: lx + hw, minZ: zz - rz / 9, maxZ: zz + rz / 9, maxY: 0.2 }); }
    // little island with a chhatri and a boat
    cyl(lx + 8, 0, lz + 2, 3, 3.2, 0.35, '#b9a98c', 16);
    for (let q = 0; q < 4; q++) { const a = (q / 4) * Math.PI * 2 + 0.6; cyl(lx + 8 + Math.cos(a) * 1.4, 0.35, lz + 2 + Math.sin(a) * 1.4, 0.1, 0.1, 2.2, '#f2ead8', 6); }
    dome(lx + 8, 2.55, lz + 2, 1.8, '#f2ead8', 10); cyl(lx + 8, 2.5, lz + 2, 1.9, 1.9, 0.12, '#c4653a', 10);
    B(lx - 12, 0.05, lz + 5, lx - 9, 0.5, lz + 6.2, '#c0392b'); B(lx - 11.8, 0.5, lz + 5.2, lx - 9.2, 0.55, lz + 6, '#f2c230');
    // bandstand
    const bx = 76, bz = 202;
    cyl(bx, 0, bz, 4.4, 4.6, 0.6, '#d9c7a6', 8); k.colliders.push({ minX: bx - 3.6, maxX: bx + 3.6, minZ: bz - 3.6, maxZ: bz + 3.6, maxY: 0.6 });
    for (let q = 0; q < 8; q++) { const a = (q / 8) * Math.PI * 2; cyl(bx + Math.cos(a) * 3.9, 0.6, bz + Math.sin(a) * 3.9, 0.12, 0.14, 3, '#f2ead8', 6); }
    cyl(bx, 3.6, bz, 4.6, 4.4, 0.35, '#2f6f8f', 8); cells.geo(new THREE.ConeGeometry(4.6, 2.2, 8).translate(bx, 5.05, bz), '#2f6f8f', 'static', [bx, bz]); cyl(bx, 6.1, bz, 0.05, 0.1, 0.8, W.gold, 6);
    // benches around the lake facing the water (Rohan's bench is the one at the south shore)
    const benchPts: [number, number][] = [-1.86, -1.28, -0.75, -0.1, 0.6, 1.57, 2.4, 3.05, 3.6].map((a) => [lx + Math.cos(a) * (rx + 5.2), lz + Math.sin(a) * (rz + 5.2)]);
    for (const [x, z] of benchPts) { const rot = Math.atan2(x - lx, z - lz); bench(x, z, rot, 'chaman_bagh'); }
    // trees, palms, flower beds
    for (const [x, z] of [[64, 178], [64, 192], [64, 214], [66, 236], [84, 244], [104, 244], [130, 244], [150, 243], [162, 232], [162, 210], [162, 188], [150, 178], [130, 178], [110, 178], [84, 182], [72, 226], [84, 236]]) tree(x, z, 1.1 + rnd() * 0.3);
    for (const [x, z] of [[90, 176], [102, 176], [90, 188], [102, 188]]) palm(x, z);
    for (const [x, z] of [[80, 186], [112, 184], [148, 188]]) { cyl(x, 0, z, 2, 2.1, 0.35, '#c4653a', 16); for (let i = 0; i < 6; i++) bush(x + Math.cos(i) * 1.2, z + Math.sin(i) * 1.2, 0.6); k.collide(x - 2, z - 2, x + 2, z + 2); }
    P.fountain(96, 182);
    c.reserved.push({ minX: 56, maxX: 168, minZ: gz - 0.6, maxZ: 250 });
    c.mm.base.push({ box: { minX: 58, maxX: 166, minZ: gz, maxZ: 248 }, color: '#5f9a45' });
    c.mm.top.push({ box: { minX: lx - rx * 0.85, maxX: lx + rx * 0.85, minZ: lz - rz * 0.85, maxZ: lz + rz * 0.85 }, color: '#4f9fc4' }, { box: { minX: lx - rx * 0.6, maxX: lx + rx * 0.6, minZ: lz - rz, maxZ: lz + rz }, color: '#4f9fc4' }, { box: { minX: lx - rx, maxX: lx + rx, minZ: lz - rz * 0.55, maxZ: lz + rz * 0.55 }, color: '#4f9fc4' });
    c.loc('chaman_bagh', 'Chaman Bagh (lakeside)', 110.5, 190.4);
    mark('chaman_bagh', 'Chaman Bagh', 103, 194);
    c.crowd.push({ x: 92, z: 190, radius: 3, count: 4, zone: 'town', activity: 'chat' }, { x: 78, z: 196, radius: 2.5, count: 3, zone: 'town', activity: 'play' });
  }

  // ======================================================== NAWAB'S PALACE (museum)
  {
    const gz = 171, cream = '#efe3c8', ochre = '#c98a3a', red = '#b5603c';
    flatM(-116, gz, -24, 248, '#79ae5a', 0.02);
    for (const [x1, x2] of [[-116, -74.5], [-65.5, -24]]) { solid(x1, 0, gz - 0.3, x2, 2.2, gz + 0.3, red); for (let x = x1; x < x2 - 0.5; x += 3) B(x, 2.2, gz - 0.35, x + 1.5, 2.6, gz + 0.35, cream); }
    for (const x of [-75.5, -64.5]) { solid(x - 1, 0, gz - 1, x + 1, 6.5, gz + 1, red); dome(x, 6.5, gz, 1.0, cream, 10); }
    B(-76.5, 5.2, gz - 0.8, -63.5, 6.2, gz + 0.8, red);
    const gateArch = new THREE.RingGeometry(3.6, 4.2, 14, 1, 0, Math.PI).translate(-70, 1.4, gz - 0.82);
    cells.geo(gateArch, cream, 'static', [-70, gz], false);
    c.board("નવાબી મહેલ · NAWAB'S PALACE MUSEUM", -70, 5.7, gz - 0.85, Math.PI, 8, '#fff4d6', '#7a1f2b');
    // garden: central path, lawns, fountains, hedges, palms
    B(-73, 0, gz, -67, 0.06, 202, '#e0cfa6');
    B(-110, 0, 190, -30, 0.06, 193, '#e0cfa6');
    P.fountain(-70, 184);
    for (const x of [-100, -88, -52, -40]) { B(x - 4, 0, 178, x + 4, 0.7, 179, '#2f6b2b'); B(x - 4, 0, 196, x + 4, 0.7, 197, '#2f6b2b'); k.colliders.push({ minX: x - 4, maxX: x + 4, minZ: 178, maxZ: 179, maxY: 0.7 }, { minX: x - 4, maxX: x + 4, minZ: 196, maxZ: 197, maxY: 0.7 }); }
    for (const [x, z] of [[-78, 176], [-62, 176], [-78, 198], [-62, 198], [-108, 184], [-32, 184], [-108, 230], [-32, 230], [-108, 244], [-32, 244]]) palm(x, z);
    for (const [x, z] of [[-112, 200], [-28, 200], [-112, 214], [-28, 214], [-70, 244], [-90, 244], [-50, 244]]) tree(x, z, 1.2);
    // main building: wings (solid) + the central hall (enterable) + arcade and domes
    const H = { x1: -82, z1: 204, x2: -58, z2: 224 };
    for (const [x1, x2] of [[-96, -82], [-58, -44]]) {
      solid(x1, 0, 206, x2, 8, 224, cream);
      B(x1 - 0.2, 0, 205.8, x2 + 0.2, 0.6, 224.2, red);
      B(x1 - 0.3, 3.9, 205.7, x2 + 0.3, 4.2, 224.3, ochre); B(x1 - 0.3, 7.8, 205.7, x2 + 0.3, 8.4, 224.3, ochre);
      for (let x = x1 + 1.8; x < x2 - 1; x += 3.2) for (const y of [1.2, 5.0]) {
        B(x - 0.7, y, 205.94, x + 0.7, y + 2.2, 206.0, c.mats.winLit ?? W.window);
        cells.geo(new THREE.RingGeometry(0.62, 0.82, 10, 1, 0, Math.PI).translate(x, y + 2.2, 205.92), ochre, 'static', [x, 206], false);
      }
      for (const [cx, cz] of [[x1 + 1.5, 207.5], [x2 - 1.5, 207.5], [x1 + 1.5, 222.5], [x2 - 1.5, 222.5]]) { for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) cyl(cx + a, 8.4, cz + b, 0.1, 0.1, 1.8, cream, 6); B(cx - 1.2, 10.2, cz - 1.2, cx + 1.2, 10.45, cz + 1.2, ochre); dome(cx, 10.45, cz, 1.05, cream, 10, 1.15); cyl(cx, 11.6, cz, 0.03, 0.08, 0.6, W.gold, 6); }
    }
    const hall = c.bld('Palace hall', H, 8, k.mat(cream), k.mat('#c9b79a'), c.mats.marble, { n: [{ c: -70, w: 3, h: 3.6 }] }, '#e0b860', k.mat(red));
    // big dome over the hall (part of the roof: hides when you are inside)
    k.cyl(-70, 8.3, 214, 5.2, 5.2, 1.6, k.mat(cream), 16, hall);
    const bigDome = new THREE.Mesh(new THREE.SphereGeometry(5.0, low ? 14 : 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.2, 1), k.mat(cream)); bigDome.position.set(-70, 9.9, 214); hall.add(bigDome);
    k.cyl(-70, 15.8, 214, 0.06, 0.25, 1.6, W.gold, 8, hall);
    for (const [x, z] of [[-80.5, 205.5], [-59.5, 205.5], [-80.5, 222.5], [-59.5, 222.5]]) { k.cyl(x, 8.3, z, 1.1, 1.1, 1.4, k.mat(cream), 10, hall); const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.3, 1), k.mat(cream)); d.position.set(x, 9.7, z); hall.add(d); }
    c.wins(H, 'n', [-78, -74, -66, -62], 1.4, 3.4, 1.4); c.wins(H, 'n', [-78, -74, -70, -66, -62], 4.8, 6.6, 1.4);
    // arcade in front of the hall
    for (let x = -81; x <= -59; x += 2.75) { k.cyl(x, 0, 201.5, 0.22, 0.26, 4.2, k.mat(cream), 10); k.collide(x - 0.25, 201.25, x + 0.25, 201.75); }
    k.box(-82, 4.2, 200.8, -58, 4.7, 204, k.mat(ochre), { fade: false });
    k.box(-82, 4.7, 200.8, -58, 5.6, 201.2, k.mat(cream));
    B(-82.5, 0, 200.6, -57.5, 0.25, 204, red);
    c.plate('નવાબી મહેલ · Nawab Palace · 1913', -70, 4.45, 200.75, Math.PI, 6, '#7a1f2b', '#f2e3c2');
    // the hall inside: red carpet, portraits of the Nawabs, display cases, chandeliers, a guide desk
    k.box(-72, 0.05, 204.5, -68, 0.08, 223, k.mat('#8b1e2d'));
    const portrait = (name: string, hue: string) => c.paint(256, 340, (g, w, h) => {
      g.fillStyle = '#3a2a1a'; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h * 0.4, 10, w / 2, h * 0.4, w * 0.7); gr.addColorStop(0, '#6b5038'); gr.addColorStop(1, '#2a1e12'); g.fillStyle = gr; g.fillRect(8, 8, w - 16, h - 16);
      g.fillStyle = hue; g.beginPath(); g.ellipse(w / 2, h * 0.82, w * 0.36, h * 0.3, 0, Math.PI, 0); g.fill();       // robe
      g.fillStyle = '#c99a6e'; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.15, h * 0.13, 0, 0, Math.PI * 2); g.fill(); // face
      g.fillStyle = '#e2b84a'; g.beginPath(); g.ellipse(w / 2, h * 0.3, w * 0.2, h * 0.08, 0, Math.PI, 0); g.fill();   // turban
      g.fillStyle = '#e8e0d0'; g.fillRect(w * 0.43, h * 0.47, w * 0.14, h * 0.06);                                    // beard
      g.fillStyle = '#e2b84a'; g.font = '700 20px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.fillText(name, w / 2, h - 18);
    });
    [['Nawab Sher Khan', '#7a1f2b'], ['Nawab Taley Muhammad', '#1d3a8a'], ['Nawab Iqbal Muhammad', '#2f6b2b'], ['Begum Sahiba', '#7e57c2']].forEach(([n, h], i) => P.framedArt(-81.88, 2.6, 208 + i * 4.4, Math.PI / 2, 1.8, 2.4, portrait(n, h), W.gold));
    [['Diwan-e-Khas', '#8b1e2d'], ['Palanpur State 1370', '#5b3a22'], ['Nawab and the railway', '#2f5d8f']].forEach(([n, h], i) => P.framedArt(-58.12, 2.6, 209 + i * 5, -Math.PI / 2, 2.2, 2.6, portrait(n, h), W.gold));
    for (const [x, z] of [[-77, 212], [-77, 218], [-63, 212], [-63, 218]]) k.model('Museum display case', 'Museum', () => {
      k.box(x - 0.8, 0, z - 0.6, x + 0.8, 0.9, z + 0.6, c.darkWood); k.box(x - 0.75, 0.9, z - 0.55, x + 0.75, 1.6, z + 0.55, W.glass);
      k.sphere(x - 0.3, 1.05, z, 0.14, W.gold); k.box(x + 0.1, 0.9, z - 0.25, x + 0.5, 1.0, z + 0.25, k.mat('#8b1e2d')); k.cyl(x + 0.3, 1.0, z, 0.05, 0.08, 0.3, k.mat('#c0c0c0', { metal: 0.8, rough: 0.3 }), 8);
      k.colliders.push({ minX: x - 0.8, maxX: x + 0.8, minZ: z - 0.6, maxZ: z + 0.6, maxY: 1.6 });
    });
    for (const z of [209, 215, 221]) { k.cyl(-70, 5.6, z, 0.012, 0.012, 2.2, W.gold, 4); k.sphere(-70, 5.5, z, 0.45, k.mat('#fff4d6', { emissive: '#ffd98a', emissiveIntensity: 0.8 })); }
    for (const x of [-72.6, -67.4]) for (let z = 207; z < 222; z += 2.5) { k.cyl(x, 0, z, 0.03, 0.03, 0.9, W.gold, 6); }
    P.counter(-76.5, 206.2, 0, 2.4, c.darkWood, W.stone);
    c.plate('Guide · ગાઈડ · Firoz Bhai', -76.5, 1.35, 206.65, 0, 1.6, '#fff', '#7a1f2b', 96);
    for (const x of [-79.8, -60.2]) { k.box(x - 0.6, 0, 221.6, x + 0.6, 1.1, 222.4, k.mat(red)); k.sphere(x, 1.4, 222, 0.35, k.mat('#c0c0c0', { metal: 0.7, rough: 0.35 })); k.colliders.push({ minX: x - 0.6, maxX: x + 0.6, minZ: 221.6, maxZ: 222.4, maxY: 1.5 }); }
    c.reserved.push({ minX: -118, maxX: -22, minZ: gz - 1.2, maxZ: 250 });
    c.mm.base.push({ box: { minX: -116, maxX: -24, minZ: gz, maxZ: 248 }, color: '#79ae5a' });
    c.mm.top.push({ box: { minX: -96, maxX: -82, minZ: 206, maxZ: 224 }, color: '#e0b860' }, { box: { minX: -58, maxX: -44, minZ: 206, maxZ: 224 }, color: '#e0b860' });
    c.loc('palace', "Nawab's Palace (museum hall)", -70, 207.6);
    mark('palace', "Nawab's Palace", -70, 190);
    c.walkways.push({ points: [[-70, 169.5], [-70, 180], [-70, 191.5], [-90, 191.5], [-105, 191.5], [-70, 191.5], [-50, 191.5], [-35, 191.5]], loop: false, zone: 'town', busy: 0.3 });
    c.crowd.push({ x: -70, z: 196, radius: 3, count: 3, zone: 'town', activity: 'chat' });
    bench(-84, 188, Math.PI, 'palace'); bench(-56, 188, Math.PI, 'palace');
  }

  // ======================================================== MAHADEV TEMPLE
  {
    const tStone = k.mat('#efe2c8'), tSaff = k.mat('#e8742a'), tRed = k.mat('#b5352a'), tOchre = k.mat('#d9a13b');
    B(-82, 0, -32, -68, 0.3, -16, '#d8cfbd');
    for (let s = 0; s < 3; s++) B(-78 + s * 0.2, 0, -16 + s * 0.45, -72 - s * 0.2, 0.3 - s * 0.1, -15.55 + s * 0.45, '#cfc6b5');
    seatsOn('temple', 'bench', [[-77.4, -14.9, 0, 0.2], [-76.4, -14.9, 0, 0.2], [-73.4, -14.9, 0, 0.2], [-72.6, -14.9, 0, 0.2]]);
    // sanctum (garbhagriha) with the shivling
    k.model('Mahadev temple sanctum', 'Building', () => {
      k.wall(-77, -30, -73, -30, 3.2, tStone); k.wall(-77, -30, -77, -26, 3.2, tStone); k.wall(-73, -30, -73, -26, 3.2, tStone);
      k.wall(-77, -26, -73, -26, 3.2, tStone, [{ at: 2, w: 1.4 }]);
      const sr = k.roof(-77, -30, -73, -26, 3.2, tStone, 0.25);
      // curvilinear shikhara: tapering, ribbed tiers with an amalaka and a kalash
      const tiers = 11;
      for (let i = 0; i < tiers; i++) {
        const r = 2.3 - i * 0.18, y = 3.5 + i * 0.85;
        k.cyl(-75, y, -28, r * 0.92, r, 0.85, i % 3 === 2 ? tSaff : tStone, 8, sr);
        if (i < tiers - 2) for (let q = 0; q < 4; q++) { const a = (q / 4) * Math.PI * 2 + Math.PI / 4; k.box(-75 + Math.cos(a) * r * 0.75 - 0.18, y, -28 + Math.sin(a) * r * 0.75 - 0.18, -75 + Math.cos(a) * r * 0.75 + 0.18, y + 0.75, -28 + Math.sin(a) * r * 0.75 + 0.18, tStone, { parent: sr }); }
      }
      const yTop = 3.5 + tiers * 0.85;
      const am = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 6, 14), tStone); am.rotation.x = Math.PI / 2; am.position.set(-75, yTop + 0.1, -28); sr.add(am);
      k.cyl(-75, yTop + 0.25, -28, 0.15, 0.35, 0.5, W.gold, 10, sr); k.sphere(-75, yTop + 0.9, -28, 0.18, W.gold, sr);
      k.cyl(-75, yTop + 0.9, -28, 0.025, 0.025, 2.2, W.metal, 6, sr);
      const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(1.2, -0.3); shape.lineTo(0, -0.6);
      const fl = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: '#ff8a1e', side: THREE.DoubleSide })); fl.position.set(-75, yTop + 3.0, -28); sr.add(fl);
      c.roofs.push(sr);
      k.cyl(-75, 0.3, -28.6, 0.55, 0.6, 0.18, k.mat('#3a3a3a'), 14); k.cyl(-75, 0.48, -28.6, 0.22, 0.25, 0.5, k.mat('#2a2a2a'), 14); k.sphere(-75, 0.98, -28.6, 0.22, k.mat('#2a2a2a'));
      k.box(-75.1, 0.4, -28.1, -74.9, 0.45, -27.4, k.mat('#2a2a2a'));
      const garland = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 14), k.mat('#ff9800')); garland.position.set(-75, 0.85, -28.6); garland.rotation.x = Math.PI / 2; k.root.add(garland);
      k.sphere(-74.2, 0.62, -27.5, 0.05, W.lamp); k.cyl(-74.2, 0.3, -27.5, 0.08, 0.06, 0.3, W.gold, 8);
      // trident
      k.cyl(-76.4, 0.3, -29.5, 0.025, 0.025, 2.2, W.metal, 6); k.box(-76.65, 2.3, -29.52, -76.15, 2.36, -29.48, W.metal); for (const dx of [-0.25, 0, 0.25]) k.box(-76.4 + dx - 0.025, 2.36, -29.52, -76.4 + dx + 0.025, 2.7, -29.48, W.metal);
    });
    // mandapa: pillared hall with a flat roof, small domes, bells and Nandi
    k.model('Mahadev temple mandapa', 'Building', () => {
      for (const x of [-79, -76.3, -73.7, -71]) for (const z of [-25.4, -21.7, -18]) { if ((x === -76.3 || x === -73.7) && z !== -18) continue; k.cyl(x, 0.3, z, 0.17, 0.2, 3.1, tStone, 10); k.box(x - 0.28, 0.3, z - 0.28, x + 0.28, 0.6, z + 0.28, tRed); k.collide(x - 0.22, z - 0.22, x + 0.22, z + 0.22); }
      const mr = k.roof(-79.6, -26, -70.4, -17.4, 3.4, tStone, 0.3);
      for (const x of [-77.5, -72.5]) { const d = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), tSaff); d.position.set(x, 3.7, -21.7); mr.add(d); }
      k.box(-79.9, 3.7, -26.3, -70.1, 3.95, -17.1, tOchre, { parent: mr });
      c.roofs.push(mr);
      for (const x of [-76.3, -75, -73.7]) { k.cyl(x, 2.6, -18, 0.012, 0.012, 0.8, W.metal, 4); const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.32, 12), W.gold); bell.position.set(x, 2.45, -18); k.root.add(bell); k.sphere(x, 2.27, -18, 0.04, W.gold); }
      k.box(-77, 3.0, -18.1, -73, 3.1, -17.9, c.darkWood);
      // Nandi, facing the sanctum
      const nandi = k.mat('#3b3b3b');
      k.box(-75.45, 0.3, -24.2, -74.55, 0.9, -22.7, nandi); k.box(-75.3, 0.6, -24.75, -74.7, 1.15, -24.15, nandi); k.box(-75.35, 0.9, -23.2, -74.65, 1.15, -22.8, nandi);
      k.box(-75.32, 1.15, -24.6, -75.25, 1.35, -24.5, nandi); k.box(-74.75, 1.15, -24.6, -74.68, 1.35, -24.5, nandi);
      k.box(-75.47, 0.88, -24.3, -74.53, 0.95, -22.6, k.mat('#b5352a'));
      k.colliders.push({ minX: -75.5, maxX: -74.5, minZ: -24.8, maxZ: -22.6, maxY: 1.2 });
    });
    // deepmala lamp tower and flags
    cyl(-80.8, 0.3, -17.2, 0.35, 0.45, 3.2, '#d8cfbd', 8);
    for (let i = 0; i < 6; i++) cyl(-80.8, 0.8 + i * 0.45, -17.2, 0.55, 0.55, 0.08, '#c9b38f', 8);
    k.collide(-81.3, -17.7, -80.3, -16.7);
    for (const x of [-81.4, -68.6]) { cyl(x, 0.3, -31.4, 0.04, 0.04, 6, '#5b3a22', 5); cells.geo(new THREE.PlaneGeometry(1.2, 0.7).translate(x + 0.6, 5.8, -31.4), new THREE.MeshStandardMaterial({ color: '#ff8a1e', side: THREE.DoubleSide }), 'static', [x, -31.4], false); }
    c.board('મહાદેવ મંદિર · MAHADEV MANDIR', -75, 4.6, -15.6, 0, 5.4, '#fff4d6', '#b5352a');
    for (const [x1, x2] of [[-82.2, -77.5], [-72.5, -67.8]]) { B(x1, 0, -16.1, x2, 0.9, -15.9, '#d8cfbd'); k.collide(x1, -16.1, x2, -15.9); }
    c.reserved.push({ minX: -83, maxX: -67, minZ: -33, maxZ: -15.5 }, { minX: -76, maxX: -72, minZ: -15.5, maxZ: 10, noFoot: false });
    c.mm.top.push({ box: { minX: -80, maxX: -70, minZ: -30, maxZ: -16 }, color: '#e8742a' });
    c.loc('temple', 'Mahadev temple', -75, -14.2);
    mark('temple', 'Mahadev temple', -71, -13);
    c.crowd.push({ x: -75, z: -20, radius: 2, count: 4, zone: 'town', activity: 'pray' });
  }

  // ======================================================== FOOD STREET (Khau Gali) by Gathaman Road
  {
    const z0 = -63.6, z1 = -51;
    B(-24, 0, z0, 30, 0.07, z1, '#cbb68c');
    c.mm.top.push({ box: { minX: -24, maxX: 30, minZ: z0, maxZ: z1 }, color: '#e0b860' });
    // stalls along the road side, customers on the north
    P.chaiStall(-14, -61.2); P.chaiStall(2, -61.2);
    c.board('રાજુ ચા-દાબેલી · RAJU CHAI & DABELI', 2, 3.55, -60.6, 0, 3.6, '#fff4d6', '#c0392b');
    P.qrStand(3.4, -60.9);
    // dabeli and pani-puri carts
    for (const [x, col, label] of [[-6, '#2f6f8f', 'દાબેલી · DABELI'], [10, '#7e57c2', 'પાણીપુરી · PANI PURI']] as const) {
      k.model('Food cart', 'Town', () => {
        k.box(x - 1.1, 0.5, -61.6, x + 1.1, 1.0, -60.6, k.mat(col)); k.box(x - 1.0, 1.0, -61.5, x + 1.0, 1.5, -60.7, W.glass); k.box(x - 1.15, 1.0, -61.65, x + 1.15, 1.03, -60.55, W.steel);
        for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 14), W.black); w.rotation.x = Math.PI / 2; w.position.set(x + s * 0.6, 0.4, -61.68); k.root.add(w); }
        for (const [a, b] of [[-1, -61.5], [1, -61.5], [-1, -60.7], [1, -60.7]]) k.box(x + a - 0.03, 1.0, b - 0.03, x + a + 0.03, 2.2, b + 0.03, W.metal);
        k.box(x - 1.3, 2.2, -61.9, x + 1.3, 2.26, -60.4, k.mat('#ffb000'));
        for (let i = 0; i < 6; i++) k.sphere(x - 0.7 + i * 0.28, 1.12, -61.1, 0.08, k.mat(i % 2 ? '#d9a13b' : '#8d5a2b'));
        k.colliders.push({ minX: x - 1.15, maxX: x + 1.15, minZ: -61.7, maxZ: -60.5, maxY: 1.5 });
      });
      c.board(label, x, 2.6, -60.35, 0, 2.2, '#fff', col);
    }
    // khaman shop (small shop with an open counter)
    {
      const x1 = 16, x2 = 26, zz1 = -63, zz2 = -57.5;
      B(x1, 0, zz1, x2, 3.2, zz1 + 1.6, '#f5e1a8'); for (const x of [x1, x2 - 0.3]) solid(x, 0, zz1, x + 0.3, 3.2, zz2, '#f5e1a8');
      B(x1, 3.2, zz1, x2, 3.45, zz2 + 0.4, '#2f8f83'); solid(x1 + 0.3, 0, zz2 - 1.1, x2 - 0.3, 1.0, zz2 - 0.5, '#c9a24a'); B(x1 + 0.3, 1.0, zz2 - 1.15, x2 - 0.3, 1.05, zz2 - 0.45, '#e8e2d0');
      for (let i = 0; i < 6; i++) B(x1 + 1 + i * 1.4, 1.05, zz2 - 1.0, x1 + 1.9 + i * 1.4, 1.2, zz2 - 0.6, i % 2 ? '#f2d43b' : '#e9c74a', 'detail');
      c.board('ખમણ ઢોકળા · KHAMAN DHOKLA', (x1 + x2) / 2, 2.75, zz2 + 0.42, 0, 5.4, '#fff4d6', '#2f8f83');
    }
    // plastic stools and tables, string lights
    const st = ['#c0392b', '#2f6f8f', '#f2c230', '#2f8f83'].map((cc) => stoolProto(cc));
    const tables: [number, number][] = [[-16, -56], [-10, -55.6], [-2, -56.2], [6, -55.8], [13, -56.2], [-20, -55.4]];
    for (const [x, z] of tables) {
      cells.box(x - 0.45, 0.68, z - 0.45, x + 0.45, 0.72, z + 0.45, '#e9eef2', 'detail'); cells.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.68, z + 0.04, '#e9eef2', 'detail');
      k.colliders.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45, maxY: 0.72 });
      for (const [dx, dz, yaw] of [[-0.85, 0, Math.PI / 2], [0.85, 0, -Math.PI / 2], [0, 0.85, Math.PI]] as const) {
        const i = Math.floor(rnd() * 4);
        cells.instance('stool' + i, { geo: st[i], mat: plain }, x + dx, 0, z + dz, 0);
        c.seats.push({ x: x + dx, z: z + dz, yaw, y: 0.47, room: 'food_street', kind: 'canteen' });
      }
    }
    for (const x of [-22, -4, 14, 28]) { cyl(x, 0, -52, 0.06, 0.08, 4.6, '#2a2d33', 6); k.collide(x - 0.12, -52.12, x + 0.12, -51.88); }
    const bulbs: [number, number][] = [];
    for (let x = -22; x < 28; x += 1.2) bulbs.push([x, -52 - 0.0]);
    for (const [x, z] of bulbs) cells.box(x - 0.07, 4.2, z - 0.07, x + 0.07, 4.34, z + 0.07, W.lamp, 'detail', { shadow: false });
    cells.box(-22, 4.4, -52.02, 28, 4.42, -51.98, '#333', 'detail', { shadow: false });
    for (let x = -21; x < 27; x += 4) c.pools.push([x + 1, -55]);
    c.reserved.push({ minX: -24, maxX: 30, minZ: -63.4, maxZ: -50.5, noFoot: false });
    c.loc('food_street', 'Food street (Raju chai & dabeli)', 2, -58.4);
    mark('food_street', 'Food street', -8, -53.5);
    c.walkways.push({ points: [[-23, -58], [-10, -58.2], [0, -58], [14, -58.4], [29, -58]], loop: false, zone: 'town', busy: 0.9 });
    c.crowd.push({ x: 0, z: -57, radius: 3, count: 6, zone: 'town', activity: 'eat' }, { x: 18, z: -55, radius: 2.5, count: 4, zone: 'town', activity: 'eat' });
  }

  // ======================================================== KITE GROUND (Uttarayan finale)
  {
    const x1 = 56, x2 = 164, z1 = -198, z2 = -137.5;
    flatM(x1, z1, x2, z2, '#b9ad6e', 0.04);
    c.mm.base.push({ box: { minX: x1, maxX: x2, minZ: z1, maxZ: z2 }, color: '#c9b97a' });
    // boundary: low wall with gaps
    for (const [a, b] of [[x1, 95], [105, x2]]) { B(a, 0, z2 - 0.2, b, 0.6, z2, '#e8e2d0'); }
    B(x1, 0, z1, x1 + 0.2, 0.6, z2, '#e8e2d0'); B(x2 - 0.2, 0, z1, x2, 0.6, z2, '#e8e2d0');
    for (const x of [94.5, 105.5]) solid(x - 0.4, 0, z2 - 0.6, x + 0.4, 2.6, z2 + 0.2, '#c4653a');
    c.board('પતંગ મેદાન · KITE GROUND', 100, 2.9, z2 + 0.25, 0, 7, '#fff4d6', '#c0392b');
    // stage + giant screen on scaffolding
    solid(92, 0, z1 + 2, 128, 1.3, z1 + 11, '#5b3a22');
    for (const s of [0, 1, 2]) B(104 + s * 0.1, 0, z1 + 11 + s * 0.5, 116 - s * 0.1, 1.3 - s * 0.43, z1 + 11.5 + s * 0.5, '#7a5a3a');
    for (const x of [95, 100, 105, 110, 115, 120, 125]) B(x - 0.1, 1.3, z1 + 3, x + 0.1, 15, z1 + 3.2, '#8a9096');
    B(94, 14.8, z1 + 2.8, 126, 15.2, z1 + 3.4, '#8a9096');
    const screen = c.paint(1024, 448, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1b2a6b'); gr.addColorStop(0.5, '#7e1f6b'); gr.addColorStop(1, '#ff8a3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const x = 60 + (i * 137) % (w - 120), y = 40 + (i * 89) % 160, s = 18 + (i % 4) * 8; g.save(); g.translate(x, y); g.rotate(0.6); g.fillStyle = ['#ffd23d', '#ff5d8f', '#45e0c0', '#ffffff'][i % 4]; g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }
      c.write(g, [['DIGITAL YUVA UTSAV', 70, '#ffffff'], ['ઉત્તરાયણ પતંગ મહોત્સવ · Uttarayan 2027', 48, '#ffd23d'], ['"Show us your Palanpur"', 40, '#fff4d6']], w / 2, 210, w * 0.92);
    }, true);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(26, 11.4), screen); sc.position.set(110, 8.6, z1 + 3.35); k.root.add(sc);
    B(96.6, 2.7, z1 + 3.2, 123.4, 14.5, z1 + 3.3, '#111');
    for (const x of [93, 127]) { B(x - 1, 1.3, z1 + 4, x + 1, 4.5, z1 + 6, '#222'); }   // speakers
    // spectator chairs facing the stage
    for (let r = 0; r < (low ? 3 : 4); r++) for (const [a1, a2] of [[98.7, 104.3], [106.7, 112.3]]) k.colliders.push({ minX: a1, maxX: a2, minZ: z1 + 17 + r * 1.5 - 0.25, maxZ: z1 + 17 + r * 1.5 + 0.25, maxY: 0.5 });
    for (let r = 0; r < (low ? 3 : 4); r++) for (let i = 0; i < 12; i++) {
      const x = 99 + i * 1.0 + (i >= 6 ? 2 : 0), z = z1 + 17 + r * 1.5;
      // plastic chair (merged boxes), facing the stage (-z)
      B(x - 0.22, 0.42, z - 0.22, x + 0.22, 0.47, z + 0.22, '#c0392b', 'detail'); B(x - 0.22, 0.47, z + 0.18, x + 0.22, 0.95, z + 0.23, '#c0392b', 'detail');
      for (const [a, b2] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) B(x + a - 0.02, 0, z + b2 - 0.02, x + a + 0.02, 0.42, z + b2 + 0.02, '#a93226', 'detail');
      c.seats.push({ x, z: z - 0.05, yaw: Math.PI, y: 0.47, room: 'ground', kind: 'bench' });
    }
    // stalls on both sides, kites and food
    // light stalls (merged boxes): counter, canopy on four poles, goods; open side toward the field
    const stallB = (x: number, z: number, s: number, canopy: string, goods: string[]) => {
      B(x - 0.6, 0, z - 1.3, x + 0.6, 0.9, z + 1.3, '#8a5a33'); k.colliders.push({ minX: x - 0.6, maxX: x + 0.6, minZ: z - 1.3, maxZ: z + 1.3, maxY: 0.9 });
      for (const dx of [-0.9, 0.9]) for (const dz of [-1.4, 1.4]) B(x + dx - 0.04, 0, z + dz - 0.04, x + dx + 0.04, 2.4, z + dz + 0.04, '#5b3a22', 'detail');
      B(x - 1.1, 2.4, z - 1.6, x + 1.1, 2.55, z + 1.6, canopy); B(x + s * 1.1 - 0.02, 2.1, z - 1.6, x + s * 1.1 + 0.02, 2.4, z + 1.6, canopy);
      for (let i = 0; i < 6; i++) B(x - 0.4 + (i % 2) * 0.4, 0.9, z - 1.1 + Math.floor(i / 2) * 0.8, x - 0.1 + (i % 2) * 0.4, 1.15, z - 0.7 + Math.floor(i / 2) * 0.8, goods[i % goods.length], 'detail');
    };
    for (let i = 0; i < 5; i++) { stallB(x1 + 4, z1 + 16 + i * 8, 1, ['#c0392b', '#2f8f83', '#d9a13b', '#7e57c2', '#e67e22'][i], ['#f2c230', '#c0392b', '#2f8f83']); stallB(x2 - 4, z1 + 16 + i * 8, -1, ['#2f6f8f', '#c0392b', '#2f8f83', '#d9a13b', '#7e57c2'][i], ['#e67e22', '#7e57c2', '#ffffff']); }
    // bunting between poles, kites hanging on strings, kites in the sky
    const pen = ['#c0392b', '#f2c230', '#2f8f83', '#e67e22', '#7e57c2', '#1d3a8a'].map((cc) => pennantProto(cc));
    const poles: [number, number][] = [[70, -145], [90, -145], [110, -145], [130, -145], [150, -145], [70, -170], [150, -170], [90, -185], [130, -185]];
    for (const [x, z] of poles) { cyl(x, 0, z, 0.07, 0.09, 7, '#5b3a22', 6); k.collide(x - 0.12, z - 0.12, x + 0.12, z + 0.12); }
    const line = (a: [number, number], b: [number, number]) => {
      const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.7);
      for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = 6.6 - Math.sin(t * Math.PI) * 1.2; cells.instance('kpen' + (i % 6), { geo: pen[i % 6], mat: plain, shadow: false }, x, y, z, Math.atan2(b[0] - a[0], b[1] - a[1]) + Math.PI / 2); }
    };
    for (let i = 0; i < 4; i++) line(poles[i], poles[i + 1]);
    line(poles[0], poles[5]); line(poles[4], poles[6]); line(poles[5], poles[7]); line(poles[6], poles[8]); line(poles[7], poles[8]);
    const kites = [['#c0392b', '#f2c230'], ['#2f8f83', '#ffffff'], ['#7e57c2', '#ff8a3d'], ['#1d3a8a', '#f2c230'], ['#e67e22', '#2f6f8f']].map(([a, b]) => kiteProto(a, b));
    for (let i = 0; i < (low ? 14 : 26); i++) {
      const x = x1 + 10 + rnd() * (x2 - x1 - 20), z = z1 + 10 + rnd() * (z2 - z1 - 20), y = 16 + rnd() * 22;
      cells.instance('kite' + (i % 5), { geo: kites[i % 5], mat: plain, shadow: false }, x, y, z, rnd() * 6, 1.4);
    }
    for (let i = 0; i < 8; i++) { const [x, z] = poles[i]; cells.instance('kite' + ((i + 2) % 5), { geo: kites[(i + 2) % 5], mat: plain, shadow: false }, x + 0.5, 5.4, z, 0.3, 1); }
    c.reserved.push({ minX: x1 - 1, maxX: x2 + 1, minZ: z1 - 1, maxZ: z2 + 0.5 });
    c.loc('ground', 'Kite Ground (Uttarayan)', 110, -165);
    mark('ground', 'Kite Ground', 100, -147);
    c.walkways.push({ points: [[100, -136.5], [100, -150], [72, -160], [72, -185], [148, -185], [148, -160], [100, -150]], loop: false, zone: 'town', busy: 0.5 });
    c.crowd.push({ x: 110, z: -165, radius: 6, count: 8, zone: 'town', activity: 'play' }, { x: 80, z: -160, radius: 3, count: 4, zone: 'town', activity: 'shop' });
  }

  // ======================================================== PALANPUR JUNCTION: portico, clock tower, long platforms, footbridge, train
  {
    const cream = '#f1d9b5', maroon = '#8b1e2d';
    // portico on the road side of the station building (x 102..120, z -6..2)
    for (const x of [104, 108.5, 113.5, 118]) solid(x - 0.35, 0, 4.2, x + 0.35, 4.6, 4.9, cream);
    B(103, 4.6, 2, 119, 5.3, 5.2, maroon); B(103.2, 5.3, 2.2, 118.8, 6.6, 2.6, cream);
    cells.geo(new THREE.ConeGeometry(4.5, 1.8, 4, 1).rotateY(Math.PI / 4).scale(1.8, 1, 0.25).translate(111, 7.5, 2.5), maroon, 'static', [111, 2.5]);
    c.board('પાલનપુર જંક્શન · PALANPUR JUNCTION', 111, 5.95, 2.66, 0, 10, '#fff4d6', maroon);
    // clock tower
    solid(120.4, 0, -5.5, 124.4, 15, -1.5, cream);
    B(120.2, 15, -5.7, 124.6, 15.5, -1.3, maroon);
    cells.geo(new THREE.ConeGeometry(2.9, 3.2, 4).rotateY(Math.PI / 4).translate(122.4, 17.1, -3.5), maroon, 'static', [122.4, -3.5]);
    for (const [dx, dz, rot] of [[0, 2.02, 0], [0, -2.02, Math.PI], [2.02, 0, Math.PI / 2], [-2.02, 0, -Math.PI / 2]] as const) {
      cells.geo(new THREE.CircleGeometry(1.1, 18).rotateY(rot).translate(122.4 + dx, 12.6, -3.5 + dz), '#fbf6e6', 'static', [122.4, -3.5], false);
      cells.geo(new THREE.PlaneGeometry(0.08, 0.9).translate(0, 0.35, 0).rotateY(rot).translate(122.4 + dx * 1.01, 12.6, -3.5 + dz * 1.01), '#111', 'static', [122.4, -3.5], false);
      cells.geo(new THREE.PlaneGeometry(0.6, 0.08).translate(0.25, 0, 0).rotateY(rot).translate(122.4 + dx * 1.01, 12.6, -3.5 + dz * 1.01), '#111', 'static', [122.4, -3.5], false);
    }
    for (let y = 2; y < 14; y += 3.2) B(120.36, y, -4.2, 124.44, y + 1.4, -2.8, c.mats.winLit ?? W.window);
    // long platform 1 + island platform 2, sheds (roofs that hide when you stand under them)
    const p1 = RAIL.platform1, p2 = RAIL.platform2;
    B(66, 0, p1.z1, 98, 0.15, p1.z2, '#bdb4a4'); B(130, 0, p1.z1, 168, 0.15, p1.z2, '#bdb4a4');
    B(66, 0.15, p1.z1 + 0.05, 168, 0.16, p1.z1 + 0.3, '#f2c230', 'static');
    B(80, 0, p2.z1, 160, 0.15, p2.z2, '#bdb4a4');
    for (const z of [p2.z1 + 0.05, p2.z2 - 0.3]) B(80, 0.15, z, 160, 0.16, z + 0.25, '#f2c230');
    c.mm.base.push({ box: { minX: 66, maxX: 168, minZ: p1.z1, maxZ: p1.z2 }, color: '#bdb4a4' }, { box: { minX: 80, maxX: 160, minZ: p2.z1, maxZ: p2.z2 }, color: '#bdb4a4' });
    // footbridge over the tracks (x = fx): stairs climb from platform 1 (foot at z -7.2) and platform 2 (foot at z -21.2)
    // to a deck at 6 m, which crosses above the train. The sheds' roofs leave a gap for the stairs.
    const fx = 134, fw = 1.35, DECK = 6;
    k.model('Platform 2 shed', 'Town', () => {
      for (let x = 86; x <= 154; x += 6) { if (Math.abs(x - fx) < 2) continue; k.box(x - 0.12, 0.15, -18.62, x + 0.12, 3.6, -18.38, k.mat('#2f6f8f', { metal: 0.4 })); k.collide(x - 0.14, -18.64, x + 0.14, -18.36); }
      for (const [a, b] of [[84, fx - fw - 0.3], [fx + fw + 0.3, 156]]) c.roofs.push(k.roof(a, -21, b, -16, 3.6, k.mat('#7f8c8d', { metal: 0.5, rough: 0.5 }), 0.2));
    });
    k.model('Platform 1 shed extension', 'Town', () => {
      for (let x = 132; x <= 162; x += 5) { k.box(x - 0.12, 0.15, -9.12, x + 0.12, 3.4, -8.88, k.mat('#2f6f8f', { metal: 0.4 })); k.collide(x - 0.14, -9.14, x + 0.14, -8.86); }
      for (const [a, b] of [[128, fx - fw - 0.3], [fx + fw + 0.3, 164]]) c.roofs.push(k.roof(a, -11.2, b, -6.6, 3.4, k.mat('#7f8c8d', { metal: 0.5, rough: 0.5 }), 0.2));
    });
    for (const x of [92, 100, 140, 148]) { P.seatRow(x, -17.2, Math.PI, 6); seatsOn('bus_stand', 'waiting', Array.from({ length: 6 }, (_, i) => [x + 1.5 - i * 0.6, -17.15, Math.PI, 0.45] as [number, number, number, number])); }
    for (const [x, z] of [[96, -18.5], [144, -18.5]]) c.board('પાલનપુર · PALANPUR JN. · 2', x, 2.6, z, 0, 3.4, '#111', '#f2c230');
    {
      const steps = 10, rise = DECK / steps;
      // [foot z, top z]
      for (const [zf, zt] of [[-7.2, -11.6], [-21.2, -16.8]] as const) {
        const run = (zt - zf) / steps;
        for (let s = 0; s < steps; s++) {
          const za = zf + s * run, zb = zf + (s + 1) * run;
          B(fx - fw, 0, Math.min(za, zb), fx + fw, (s + 1) * rise, Math.max(za, zb), s % 2 ? '#aeb5bd' : '#c9ced4');
        }
        k.ramps.push({ minX: fx - fw, maxX: fx + fw, minZ: Math.min(zf, zt), maxZ: Math.max(zf, zt), axis: 'z', a0: zf, a1: zt, y0: 0, y1: DECK });
        B(fx - 0.5, 0, zf + (zf > zt ? 0.05 : -0.05), fx + 0.5, 0.02, zf + (zf > zt ? 0.65 : -0.65), '#f2c230', 'detail');   // yellow mark at the foot
      }
      B(fx - fw, DECK - 0.4, -16.8, fx + fw, DECK, -11.6, '#9aa3ad');
      k.ramps.push({ minX: fx - fw, maxX: fx + fw, minZ: -16.8, maxZ: -11.6, axis: 'z', a0: -16.8, a1: -11.6, y0: DECK, y1: DECK });
      // piers under the deck between the tracks
      for (const z of [-16.2, -12.2]) for (const sx of [-1, 1]) solid(fx + sx * (fw - 0.2) - 0.15, 0, z - 0.15, fx + sx * (fw - 0.2) + 0.15, DECK - 0.4, z + 0.15, '#7f8890');
      // hand rails the whole length (they also keep you on the stairs); railings drawn above the stairs and deck
      for (const sx of [-1, 1]) {
        const x0 = fx + sx * fw;
        k.colliders.push({ minX: Math.min(x0, x0 + sx * 0.15), maxX: Math.max(x0, x0 + sx * 0.15), minZ: -21.2, maxZ: -7.2 });
        B(x0 - 0.04 + sx * 0.06, DECK, -16.8, x0 + 0.04 + sx * 0.06, DECK + 1.05, -11.6, '#2f6f8f');
        for (const [zf, zt] of [[-7.2, -11.6], [-21.2, -16.8]] as const) {
          const len = Math.abs(zt - zf), ang = Math.atan2(DECK, len) * (zt < zf ? 1 : -1);
          cells.geo(new THREE.BoxGeometry(0.08, 0.08, Math.hypot(len, DECK)).rotateX(ang).translate(x0 + sx * 0.06, DECK / 2 + 1.0, (zf + zt) / 2), '#2f6f8f', 'static', [fx, (zf + zt) / 2]);
          for (let i = 0; i <= 4; i++) { const z = zf + (zt - zf) * i / 4, y = DECK * i / 4; B(x0 + sx * 0.06 - 0.03, y, z - 0.03, x0 + sx * 0.06 + 0.03, y + 1.0, z + 0.03, '#2f6f8f'); }
        }
      }
      // under the high part of the stairs and the deck you can't walk at street level (walls of the stair mass)
      k.colliders.push({ minX: fx - fw, maxX: fx + fw, minZ: -20.1, maxZ: -8.3, maxY: 1 });
      c.mm.base.push({ box: { minX: fx - fw, maxX: fx + fw, minZ: -21.2, maxZ: -7.2 }, color: '#9aa3ad' });
    }
    // a train standing at platform 1: engine + coaches (colliders so you walk around its ends)
    const tz = RAIL.tracks[0];
    const coach = (xa: number, xb: number, body: string, stripe: string, engine = false) => {
      B(xa, 0.6, tz - 1.5, xb, 3.9, tz + 1.5, body);
      B(xa, 3.9, tz - 1.35, xb, 4.25, tz + 1.35, engine ? '#2a2d33' : '#8a9096');
      B(xa - 0.02, 2.0, tz - 1.52, xb + 0.02, 2.3, tz + 1.52, stripe);
      if (!engine) for (let x = xa + 1.2; x < xb - 1.5; x += 1.6) for (const s of [-1, 1]) B(x, 2.4, tz + s * 1.5 - 0.02, x + 1.0, 3.2, tz + s * 1.5 + 0.02, c.mats.winLit ?? W.window);
      else { B(xb - 0.02, 2.4, tz - 1.2, xb + 0.03, 3.4, tz + 1.2, '#25323a'); B(xa + 0.5, 4.25, tz - 0.6, xa + 3, 4.7, tz + 0.6, '#2a2d33'); }
      for (const x of [xa + 1.6, xb - 1.6]) B(x - 1.0, 0.2, tz - 1.1, x + 1.0, 0.7, tz + 1.1, '#1c1c20');
      k.colliders.push({ minX: xa, maxX: xb, minZ: tz - 1.55, maxZ: tz + 1.55, maxY: 4 });
    };
    coach(147, 163, '#2f5d8f', '#f2c230', true);
    for (let i = 0; i < 3; i++) coach(100 + i * 15.6, 114.8 + i * 15.6, '#8b2a2a', '#f2e3c2');
    c.board('૧૨૯૧૫ આશ્રમ એક્સપ્રેસ · ASHRAM EXP.', 108, 4.0, tz + 1.56, 0, 6, '#ffd23d', '#1c1c20');
    c.walkways.push({ points: [[70, -9], [90, -9], [110, -9], [130, -9], [150, -9], [166, -9]], loop: false, zone: 'town', busy: 0.8 });
    c.walkways.push({ points: [[82, -19.7], [100, -19.7], [120, -19.7], [131, -19.7]], loop: false, zone: 'town', busy: 0.5 });
    c.walkways.push({ points: [[137, -19.7], [148, -19.7], [158, -19.7]], loop: false, zone: 'town', busy: 0.3 });
    c.walkways.push({ points: [[95, 9.6], [105, 9.6], [115, 9.6], [128, 9.4], [138, 9.4]], loop: false, zone: 'town', busy: 0.9 });
    c.crowd.push({ x: 112, z: -9.2, radius: 4, count: 7, zone: 'town', activity: 'wait' }, { x: 120, z: -18.6, radius: 3, count: 4, zone: 'town', activity: 'wait' }, { x: 99, z: 5.5, radius: 2.5, count: 4, zone: 'town', activity: 'wait' });
    c.reserved.push({ minX: 60, maxX: 252, minZ: -27, maxZ: -5.5, noFoot: false }, { minX: 94, maxX: 141, minZ: -8, maxZ: 9.8 });
    mark('bus_stand', 'Palanpur Junction', 121, 7.5);
  }

  // ======================================================== HOME COURTYARD with the bicycle stand
  {
    B(13, 0, -9.8, 22, 0.05, 9.4, '#d8cfbd');
    for (let i = 0; i < 3; i++) B(15.6 + i * 0.6, 0, 5.3, 15.66 + i * 0.6, 0.75, 7.8, '#5f6870', 'detail');   // bicycle stand hoops
    B(15.5, 0.7, 5.3, 16.9, 0.76, 5.36, '#5f6870', 'detail'); B(15.5, 0.7, 7.74, 16.9, 0.76, 7.8, '#5f6870', 'detail');
    const sc = scooterProto('#2f6f8f');
    cells.instance('scooter_home', { geo: sc, mat: plain }, 19.6, 0, 2.5, Math.PI / 2); k.collide(19.2, 1.6, 20.0, 3.4);
    for (const z of [-8.6, -4]) { P.plant(21.2, z); }
    k.model('Clothesline', 'Home', () => { for (const z of [-8, -1]) k.cyl(14, 0, z, 0.03, 0.03, 1.9, W.metal, 6); k.box(13.99, 1.86, -8, 14.01, 1.88, -1, W.black); for (let i = 0; i < 5; i++) k.box(13.95, 1.2, -7.4 + i * 1.3, 14.05, 1.85, -6.6 + i * 1.3, k.mat(['#c0392b', '#f2c230', '#1d3a8a', '#ffffff', '#2f8f83'][i])); k.collide(13.9, -8.1, 14.1, -7.9); k.collide(13.9, -1.1, 14.1, -0.9); });
    c.loc('courtyard', 'Home courtyard (bicycle)', 17.5, 2, 'home');
    c.objects.push({ id: 'bike', x: 19.5, z: 5.6, radius: 1.5, label: 'Bicycle', zone: 'home' });
    c.walkways.push({ points: [[0.5, 9], [6, 8.8], [12, 8.8], [17.5, 8.4], [17.5, 2], [17.5, -6]], loop: false, zone: 'home', busy: 0.1 });
    c.mm.top.push({ box: { minX: 13, maxX: 22, minZ: -9.8, maxZ: 9.4 }, color: '#d8cfbd' });
  }

  // ======================================================== Shri Ram Vidyalaya gate postcard and the auto-stand signs
  mark('school', 'Shri Ram Vidyalaya', 6.5, 18.7);
  mark('mall', 'Palanpur Mall', 128, 21.2);
  mark('heera_bazaar', 'Heera Bazaar', -125.3, 66);
  void bollardProto;
}
