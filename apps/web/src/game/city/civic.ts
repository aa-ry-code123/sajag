// Civic places added for the jobs / licence update: the RTO office with its practice yard on Civil Lines,
// e-cycle rental docks (station, Kirti Stambh, school gate) and the five part-time job spots.
// Almost everything is written into the merged cells (no extra draw calls); the few canvas boards are
// separate meshes (token display, charts).
import * as THREE from 'three';
import type { Ctx, Bx } from './ctx';
import { bake, signalProto, scooterProto } from './protos';

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(x, y + h / 2, z);
const tubeG = (a: [number, number, number], b: [number, number, number], r: number) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r, r, len, 5);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};

/** Rental e-cycle (teal step-through frame, battery, basket), length along local z. */
export function ecycleProto() {
  const wheel = (z: number) => new THREE.TorusGeometry(0.31, 0.03, 5, 16).rotateY(Math.PI / 2).translate(0, 0.33, z);
  const teal = '#11a58a';
  return bake([
    [wheel(-0.52), '#1b1b1f'], [wheel(0.52), '#1b1b1f'],
    [cyl(0.09, 0.09, 0.1, 8, 0, 0.28, -0.52).rotateZ(0), '#2b2f36'],
    [tubeG([0, 0.33, 0], [0, 0.82, -0.2], 0.03), teal], [tubeG([0, 0.33, 0], [0, 0.86, 0.42], 0.045), teal],
    [tubeG([0, 0.33, -0.52], [0, 0.33, 0], 0.02), teal], [tubeG([0, 0.33, -0.52], [0, 0.8, -0.18], 0.02), teal],
    [tubeG([0, 0.33, 0.52], [0, 0.9, 0.42], 0.025), '#2b2f36'], [tubeG([0, 0.86, 0.42], [0, 1.02, 0.4], 0.025), '#2b2f36'],
    [tubeG([-0.28, 1.02, 0.38], [0.28, 1.02, 0.38], 0.02), '#2b2f36'],
    [box(0.16, 0.06, 0.26, 0, 0.9, -0.24), '#1d1d1f'],
    [box(0.13, 0.13, 0.34, 0, 0.5, 0.2).rotateX(0), '#1f2329'], [box(0.135, 0.03, 0.1, 0, 0.6, 0.12), '#45e0c0'],
    [box(0.3, 0.2, 0.24, 0, 0.92, 0.62), '#2b2f36'],
    [box(0.22, 0.03, 0.32, 0, 0.72, -0.48), teal],
  ]);
}
function coneProto() {
  return bake([[box(0.34, 0.03, 0.34), '#ff6a13'], [cyl(0.02, 0.14, 0.55, 8), '#ff6a13'], [cyl(0.075, 0.1, 0.1, 8, 0, 0.22), '#f4f4f2']]);
}

export function buildCivic(c: Ctx) {
  const { cells, k, P } = c;
  const plain = cells.plainMat();
  const B = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material, layer: 'static' | 'detail' = 'static') => cells.box(x1, y1, z1, x2, y2, z2, paint, layer);
  const solid = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string | THREE.Material, layer: 'static' | 'detail' = 'static') => {
    B(x1, y1, z1, x2, y2, z2, paint, layer);
    k.colliders.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2, maxY: y2 });
  };
  const seat = (room: string, kind: 'class' | 'canteen' | 'bench' | 'waiting', x: number, z: number, yaw: number, y = 0.45) =>
    c.seats.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw: +Math.atan2(Math.sin(yaw), Math.cos(yaw)).toFixed(3), y, room, kind });
  /** props seatRow: n seats 0.6 apart along local x, sitters face rot. */
  const rowS = (room: string, x: number, z: number, rot: number, n: number) => {
    P.seatRow(x, z, rot, n);
    for (let i = 0; i < n; i++) { const a = -n * 0.3 + 0.3 + i * 0.6; seat(room, 'waiting', x + a * Math.cos(rot), z - a * Math.sin(rot), rot, 0.46); }
  };
  const off = (m: string) => k.mat(m);
  const obj = (id: string, x: number, z: number, radius: number, label: string, zone: 'home' | 'school' | 'town' = 'town') => c.objects.push({ id, x, z, radius, label, zone });
  const signal = { geo: signalProto(), mat: plain };
  const cone = { geo: coneProto(), mat: plain };
  const ecycle = { geo: ecycleProto(), mat: plain };

  // ======================================================== RTO PALANPUR (Civil Lines, south side)
  {
    c.reserved.push({ minX: 54, maxX: 108, minZ: 86, maxZ: 126 });
    // forecourt paving from the footpath to the building and the yard gate
    B(56, 0, 86.2, 106, 0.04, 92, '#cfc6b4', 'detail');
    c.mm.base.push({ box: { minX: 56, maxX: 106, minZ: 86, maxZ: 92 }, color: '#cfc6b4' });
    // ---- office building
    const b: Bx = { x1: 58, z1: 92, x2: 80, z2: 106 };
    c.bld('RTO office', b, 4.2, off('#f1ead9'), off('#8d8478'), new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.5 }), { n: [{ c: 69, w: 2.6 }] }, '#c9b48a', off('#1d4e89'));
    c.wins(b, 'n', [62, 65.5, 72.5, 76]); c.wins(b, 'w', [96, 101]); c.wins(b, 'e', [96, 101]);
    c.sign('RTO Palanpur · આર.ટી.ઓ.', b, 'n', 69, 3.45, 11, '#fff', '#1d4e89', c.GL.sign);
    c.atlasQuad(c.atlasSign('પ્રાદેશિક વાહનવ્યવહાર કચેરી', 'Regional Transport Office · Palanpur', '#fff', '#1d4e89'), 69, 5.0, 91.85, Math.PI, 9, 1.1);
    // counter: a long desk with a glass screen and three windows, staff desks behind
    solid(60.4, 0, 101.4, 67.4, 1.05, 102.2, '#c9b48a', 'detail');
    solid(70.6, 0, 101.4, 77.6, 1.05, 102.2, '#c9b48a', 'detail');
    B(60.3, 1.05, 101.3, 67.5, 1.1, 102.3, '#e9e4da', 'detail'); B(70.5, 1.05, 101.3, 77.7, 1.1, 102.3, '#e9e4da', 'detail');
    B(67.4, 0, 101.7, 70.6, 1.05, 101.9, '#a89a7c', 'detail'); k.collide(67.4, 101.6, 70.6, 102);   // low door (staff only)
    for (const x of [60.4, 64, 67.4, 70.6, 74.1, 77.6]) B(x - 0.04, 1.1, 101.76, x + 0.04, 2.3, 101.84, '#6d737a', 'detail');
    B(60.4, 2.25, 101.7, 77.6, 2.35, 101.9, '#1d4e89', 'detail');
    const glass = off('#bfe3ff'); (glass as THREE.MeshStandardMaterial).transparent = true; (glass as THREE.MeshStandardMaterial).opacity = 0.28;
    k.box(60.4, 1.1, 101.78, 77.6, 2.25, 101.82, glass);
    const win = [['1', 'Learner licence · લર્નિંગ લાયસન્સ'], ['2', 'Driving test · ડ્રાઇવિંગ ટેસ્ટ'], ['3', 'Fees · ફી'], ['4', 'Enquiry · પૂછપરછ']];
    win.forEach(([n, t], i) => {
      const x = [62.2, 65.7, 72.4, 75.9][i];
      c.atlasQuad(c.atlasSign(`Window ${n}`, t, '#fff', '#1d4e89'), x, 2.6, 101.66, Math.PI, 2.6, 0.5);
      B(x - 0.25, 1.1, 101.3, x + 0.25, 1.13, 101.6, '#f4f4f2', 'detail');   // forms on the counter
      // clerk's desk with a monitor behind each window
      solid(x - 0.7, 0, 103.6, x + 0.7, 0.76, 104.3, '#8a5a33', 'detail');
      B(x - 0.3, 0.76, 104.0, x + 0.3, 1.15, 104.06, '#1c1c20', 'detail'); B(x - 0.27, 0.8, 103.97, x + 0.27, 1.12, 104.0, '#3fb4d8', 'detail');
      P.chair(x, 103.0, Math.PI, k.mat('#1c1c20'));
    });
    seat('rto', 'waiting', 62.2, 103.0, Math.PI, 0.47); seat('rto', 'waiting', 75.9, 103.0, Math.PI, 0.47);
    for (const x of [59.6, 61.6, 63.6]) solid(x - 0.5, 0, 105.2, x + 0.5, 2, 105.9, '#6d6a62', 'detail');   // file racks
    for (const x of [59.6, 61.6, 63.6]) for (let y = 0.3; y < 2; y += 0.42) B(x - 0.45, y, 105.1, x + 0.45, y + 0.3, 105.2, ['#e9d8a6', '#c9d6e3', '#e3c9c9'][Math.floor(y * 3) % 3], 'detail');
    // waiting hall: rows of steel seats facing the counter, an aisle from the door
    for (const z of [95.4, 97.2, 99.0]) { rowS('rto', 63.4, z, 0, 7); rowS('rto', 74.6, z, 0, 7); }
    // token display above the counter (lit)
    const tok = c.paint(512, 192, (g, w, h) => {
      g.fillStyle = '#0d1117'; g.fillRect(0, 0, w, h);
      g.font = '700 34px "Baloo 2", system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffb000';
      g.fillText('TOKEN · ટોકન      COUNTER', w / 2, 44);
      const rows = [['A-042', '1'], ['B-017', '2'], ['A-043', '3']];
      rows.forEach(([t, n], i) => { g.fillStyle = i === 0 ? '#ff4040' : '#3bd16f'; g.font = '700 40px monospace'; g.fillText(t, w * 0.32, 92 + i * 38); g.fillText('→  ' + n, w * 0.72, 92 + i * 38); });
    }, true);
    c.plane(tok, 2.6, 0.98, 69, 3.0, 101.62, Math.PI);
    B(68.0, 3.48, 101.6, 70.0, 4.2, 101.66, '#2a2d33', 'detail');
    // notice boards on the west wall
    P.framedArt(58.12, 1.8, 96.5, Math.PI / 2, 2.2, 1.6, c.chart('Learner licence · લર્નિંગ', ['Age 16+ (gearless 50cc)', 'Age 18+ (car, motorcycle)', 'Aadhaar + photo + fee', 'Road-sign test on screen'], '#fbf6e6', '#1d4e89'));
    P.framedArt(58.12, 1.8, 100.2, Math.PI / 2, 2.2, 1.6, c.chart('Road signs · ચિહ્નો', ['STOP · થોભો', 'No entry · પ્રવેશ નિષેધ', 'School ahead · શાળા', 'Zebra: walkers first'], '#fbf6e6', '#b23a2e'));
    P.wallClock(79.88, 2.9, 99, -Math.PI / 2);
    P.waterCooler(79.3, 93.2);
    P.plant(59, 92.8); P.plant(78.9, 104.6);
    c.loc('rto', 'RTO Palanpur', 69, 96.4);
    obj('rto_counter', 69, 100.6, 1.8, 'RTO counter · Learner licence');
    c.mm.top.push({ box: { minX: 58, maxX: 80, minZ: 92, maxZ: 106 }, color: '#8fa9c9' });
    c.crowd.push({ x: 69, z: 89.5, radius: 2.5, count: 3, zone: 'town', activity: 'wait' });
    // scooters parked in the forecourt
    const sc = ['#c0392b', '#2f6f8f', '#e9eef2', '#3a3a3a'].map((col) => ({ geo: scooterProto(col), mat: plain }));
    for (let i = 0; i < 4; i++) cells.instance('rto_scooter' + i, sc[i], 74 + i * 1.3, 0, 90.2, Math.PI / 2);

    // ---- practice yard (fenced): asphalt loop around a grass island, zebra crossing, stop line, signal, cone slalom
    const Y = { x1: 84, z1: 92, x2: 106, z2: 122 };
    B(Y.x1, 0, Y.z1, Y.x2, 0.03, Y.z2, '#54585e', 'detail');
    B(90.5, 0, 99.5, 99.5, 0.2, 114.5, '#5f9a45', 'detail'); B(90.3, 0, 99.3, 99.7, 0.16, 114.7, '#c9c3b8', 'detail');
    k.colliders.push({ minX: 90.3, maxX: 99.7, minZ: 99.3, maxZ: 114.7, maxY: 0.2 });
    // centre lane dashes
    for (let z = 96; z < 120; z += 2.4) { B(87.2, 0.03, z, 87.35, 0.045, z + 1.2, '#f4f4f2', 'detail'); B(102.65, 0.03, z, 102.8, 0.045, z + 1.2, '#f4f4f2', 'detail'); }
    for (let x = 92; x < 99; x += 2.4) { B(x, 0.03, 96.2, x + 1.2, 0.045, 96.35, '#f4f4f2', 'detail'); B(x, 0.03, 117.65, x + 1.2, 0.045, 117.8, '#f4f4f2', 'detail'); }
    // zebra crossing across the west leg, a stop line before it and a signal at the kerb
    for (let x = 84.5; x < 90.3; x += 1.0) B(x, 0.03, 104.5, x + 0.55, 0.05, 107.5, '#f4f4f2', 'detail');
    B(84.2, 0.03, 102.9, 90.2, 0.05, 103.25, '#f4f4f2', 'detail');
    B(84.55, 0, 101.95, 84.65, 2.0, 102.05, '#5d6670', 'detail'); k.collide(84.5, 101.9, 84.7, 102.1);
    c.atlasQuad(c.atlasSign('STOP', 'થોભો', '#fff', '#cc3b30'), 84.6, 2.2, 101.93, Math.PI, 0.9, 0.6);
    cells.instance('signal', signal, 90.0, 0.2, 102.6, Math.PI);
    // painted "pedestrian" bollards at the zebra ends
    for (const x of [84.3, 90.1]) for (const z of [104.3, 107.7]) { B(x - 0.08, 0, z - 0.08, x + 0.08, 0.7, z + 0.08, '#f2c230', 'detail'); k.collide(x - 0.08, z - 0.08, x + 0.08, z + 0.08); }
    // cone slalom on the east leg, a parking box with cones at the south-east corner
    for (let i = 0; i < 7; i++) cells.instance('cone', cone, 103.2 + (i % 2 ? 1.2 : -1.2) * 0.8, 0.03, 97 + i * 2.8);
    for (const [x, z] of [[100.6, 118.2], [104.6, 118.2], [100.6, 121.2], [104.6, 121.2]]) cells.instance('cone', cone, x, 0.03, z);
    B(100.6, 0.03, 118.2, 104.6, 0.045, 118.35, '#f2c230', 'detail'); B(100.6, 0.03, 118.2, 100.75, 0.045, 121.2, '#f2c230', 'detail'); B(104.45, 0.03, 118.2, 104.6, 0.045, 121.2, '#f2c230', 'detail');
    // fence: posts and two rails; gate in the north side (x 92..96)
    const fence = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 2.5));
      for (let i = 0; i <= n; i++) { const x = x1 + ((x2 - x1) * i) / n, z = z1 + ((z2 - z1) * i) / n; B(x - 0.06, 0, z - 0.06, x + 0.06, 1.5, z + 0.06, '#5d6670', 'detail'); }
      for (const y of [0.55, 1.3]) B(Math.min(x1, x2) - 0.03, y, Math.min(z1, z2) - 0.03, Math.max(x1, x2) + 0.03, y + 0.06, Math.max(z1, z2) + 0.03, '#8d949c', 'detail');
      k.collide(Math.min(x1, x2) - 0.06, Math.min(z1, z2) - 0.06, Math.max(x1, x2) + 0.06, Math.max(z1, z2) + 0.06);
    };
    fence(Y.x1, Y.z1, 92, Y.z1); fence(96, Y.z1, Y.x2, Y.z1); fence(Y.x1, Y.z2, Y.x2, Y.z2); fence(Y.x1, Y.z1, Y.x1, Y.z2); fence(Y.x2, Y.z1, Y.x2, Y.z2);
    for (const x of [92, 96]) { B(x - 0.15, 0, Y.z1 - 0.15, x + 0.15, 2.2, Y.z1 + 0.15, '#1d4e89', 'detail'); k.collide(x - 0.15, Y.z1 - 0.15, x + 0.15, Y.z1 + 0.15); }
    B(91.85, 2.2, Y.z1 - 0.1, 96.15, 2.9, Y.z1 + 0.1, '#1d4e89', 'detail');
    const ys = c.atlasSign('Driving Test Track', 'ડ્રાઇવિંગ ટેસ્ટ ટ્રેક', '#fff', '#1d4e89');
    c.atlasQuad(ys, 94, 2.55, Y.z1 - 0.12, Math.PI, 4.1, 0.65); c.atlasQuad(ys, 94, 2.55, Y.z1 + 0.12, 0, 4.1, 0.65);
    // examiner's booth with a chair under an umbrella by the gate
    solid(85, 0, 93, 87.4, 2.4, 95, '#f1ead9', 'detail'); B(84.8, 2.4, 92.8, 87.6, 2.55, 95.2, '#1d4e89', 'detail');
    B(87.4, 0.9, 93.4, 87.45, 1.9, 94.6, '#9fd8ff', 'detail');
    c.loc('rto_yard', 'RTO driving test track', 94, 95.2);
    obj('rto_course', 94, 94.6, 2.0, 'Driving test track');
    c.mm.base.push({ box: { minX: Y.x1, maxX: Y.x2, minZ: Y.z1, maxZ: Y.z2 }, color: '#6b7078' }, { box: { minX: 90.5, maxX: 99.5, minZ: 99.5, maxZ: 114.5 }, color: '#5f9a45' });
    // a few trees on the plot's south strip
    for (const x of [62, 70, 78]) P.tree(x, 112, 0.9);
  }

  // ======================================================== E-CYCLE RENTAL DOCKS
  const docks: { id: string; x: number; z: number; along: 'x' | 'z'; face: 1 | -1; name: string }[] = [
    { id: 'ecycle_1', x: 123.6, z: 8.2, along: 'x', face: 1, name: 'Palanpur Junction' },
    { id: 'ecycle_2', x: 55.3, z: -36.6, along: 'z', face: -1, name: 'Kirti Stambh' },
    { id: 'ecycle_3', x: 9.4, z: 18.75, along: 'x', face: -1, name: 'Shri Ram Vidyalaya' },
  ];
  const ds = c.atlasSign('ઈ-સાયકલ · E-CYCLE', 'Scan · Ride · Return', '#fff', '#0b8a6f');
  for (const d of docks) {
    // dock rail with 4 slots, 3 e-cycles parked (wheel in the slot, pointing toward the road `face`)
    const ax = d.along === 'x', ux = ax ? 1 : 0, uz = ax ? 0 : 1, nx = ax ? 0 : d.face, nz = ax ? d.face : 0;
    const rail = (t1: number, t2: number, w: number, y1: number, y2: number, col: string) =>
      B(d.x + ux * t1 - Math.abs(nx) * w, y1, d.z + uz * t1 - Math.abs(nz) * w, d.x + ux * t2 + Math.abs(nx) * w, y2, d.z + uz * t2 + Math.abs(nz) * w, col, 'detail');
    rail(-2.2, 2.2, 0.12, 0, 0.06, '#2b2f36');
    for (let i = 0; i < 4; i++) {
      const t = -1.65 + i * 1.1, px = d.x + ux * t, pz = d.z + uz * t;
      B(px - 0.05, 0, pz - 0.05, px + 0.05, 0.55, pz + 0.05, '#0b8a6f', 'detail');
      B(px - 0.06, 0.4, pz - 0.06, px + 0.06, 0.48, pz + 0.06, i < 3 ? '#3bd16f' : '#ffb000', 'detail');
      if (i < 3) cells.instance('ecycle', ecycle, px + nx * 0.1, 0, pz + nz * 0.1, Math.atan2(nx, nz));
    }
    // kiosk pillar with a screen and the sign on top
    const kx = d.x + ux * 2.75, kz = d.z + uz * 2.75;
    solid(kx - 0.25, 0, kz - 0.25, kx + 0.25, 1.6, kz + 0.25, '#0b8a6f', 'detail');
    B(kx + nx * 0.26 - (ax ? 0.18 : 0.01), 0.9, kz + nz * 0.26 - (ax ? 0.01 : 0.18), kx + nx * 0.26 + (ax ? 0.18 : 0.01), 1.35, kz + nz * 0.26 + (ax ? 0.01 : 0.18), '#7fe7ff', 'detail');
    B(kx - 0.04, 1.6, kz - 0.04, kx + 0.04, 2.5, kz + 0.04, '#2b2f36', 'detail');
    const rot = Math.atan2(nx, nz);
    c.atlasQuad(ds, kx + nx * 0.03, 2.75, kz + nz * 0.03, rot, 1.8, 0.55);
    c.atlasQuad(ds, kx - nx * 0.03, 2.75, kz - nz * 0.03, rot + Math.PI, 1.8, 0.55);
    k.collide(d.x + ux * -2.2 - Math.abs(nx) * 0.6, d.z + uz * -2.2 - Math.abs(nz) * 0.6, d.x + ux * 1.3 + Math.abs(nx) * 0.6, d.z + uz * 1.3 + Math.abs(nz) * 0.6);
    obj(d.id, d.x + ux * 1.2 + nx * 1.1, d.z + uz * 1.2 + nz * 1.1, 1.8, `E-cycle rental · ${d.name}`);
  }

  // ======================================================== JOB SPOTS (a prop + an object to interact with)
  const help = c.atlasSign('Help wanted · મદદ જોઈએ', null, '#111', '#f2c230');
  // Gupta Uncle's kirana: crates of stock to stack by the door
  {
    const x = 72.6, z = 20.4;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2 - (i === 2 ? 1 : 0); j++) solid(x - 0.9 + i * 0.62, j * 0.42, z - 0.3, x - 0.34 + i * 0.62, j * 0.42 + 0.4, z + 0.3, ['#b88a4a', '#a8743c', '#c79a5a'][(i + j) % 3], 'detail');
    B(x - 0.85, 0.82, z - 0.2, x - 0.4, 0.9, z + 0.2, '#e9d8a6', 'detail');
    c.atlasQuad(help, x + 0.9, 1.35, z - 0.02, Math.PI, 1.6, 0.4); B(x + 0.85, 0, z, x + 0.95, 1.2, z + 0.06, '#5b3a22', 'detail');
    obj('job_kirana', x, z - 0.9, 1.5, 'Kirana helper job · Gupta Uncle');
  }
  // Heera Bazaar: tiffin carrier bicycle with a rack of steel dabbas
  {
    const x = -119, z = 84.6;
    cells.instance('bike_t', { geo: bicycleProtoPlain(), mat: plain }, x - 1.5, 0, z, Math.PI / 2);
    solid(x - 0.6, 0, z - 0.45, x + 0.9, 0.75, z + 0.45, '#6d4c2e', 'detail');
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const tx = x - 0.4 + i * 0.3, tz = z - 0.18 + j * 0.36; for (let s = 0; s < 3; s++) B(tx - 0.11, 0.75 + s * 0.12, tz - 0.11, tx + 0.11, 0.86 + s * 0.12, tz + 0.11, '#c9ced4', 'detail'); }
    c.atlasQuad(c.atlasSign('ટિફિન સેવા · TIFFIN', 'Delivery boys wanted', '#fff', '#c65a12'), x + 0.15, 1.6, z + 0.47, 0, 1.6, 0.45);
    B(x + 0.1, 0.75, z + 0.44, x + 0.2, 1.4, z + 0.47, '#5b3a22', 'detail');
    obj('job_tiffin', x + 0.2, z + 1.2, 1.6, 'Tiffin delivery job');
  }
  // Papa's workshop: a packing table with parcels and a weighing scale
  {
    const x = -119.6, z = 105.1;
    solid(x - 1, 0, z - 0.45, x + 1, 0.8, z + 0.45, '#8a5a33', 'detail');
    for (let i = 0; i < 4; i++) B(x - 0.85 + i * 0.4, 0.8, z - 0.3, x - 0.55 + i * 0.4, 0.95 + (i % 2) * 0.08, z, ['#c79a5a', '#e9d8a6'][i % 2], 'detail');
    B(x + 0.5, 0.8, z - 0.1, x + 0.85, 0.86, z + 0.25, '#9aa3ad', 'detail'); B(x + 0.6, 0.86, z + 0.2, x + 0.75, 1.0, z + 0.25, '#3fb4d8', 'detail');
    B(x - 0.9, 0.8, z + 0.1, x - 0.2, 0.82, z + 0.35, '#f4f4f2', 'detail');
    obj('job_workshop', x, z - 1.0, 1.4, 'Workshop packing job', 'home');
  }
  // Home courtyard: a clothesline, a bucket of washing and a broom
  {
    const x = 14.6, z = 3.2;
    for (const px of [12.6, 16.6]) { B(px - 0.04, 0, z - 1.24, px + 0.04, 1.9, z - 1.16, '#6d737a', 'detail'); k.collide(px - 0.06, z - 1.26, px + 0.06, z - 1.14); }
    B(12.6, 1.84, z - 1.21, 16.6, 1.86, z - 1.19, '#e9e4da', 'detail');
    for (const [cx, w, col] of [[13.2, 0.5, '#3d5a99'], [14.1, 0.6, '#d46a92'], [15.0, 0.45, '#f4f4f2'], [15.9, 0.55, '#d9a13b']] as const) B(cx - w / 2, 1.2, z - 1.22, cx + w / 2, 1.85, z - 1.18, col, 'detail');
    B(x - 0.28, 0, z - 0.28, x + 0.28, 0.36, z + 0.28, '#2f8f83', 'detail'); B(x - 0.24, 0.36, z - 0.24, x + 0.24, 0.38, z + 0.24, '#9fd8ff', 'detail');
    k.collide(x - 0.28, z - 0.28, x + 0.28, z + 0.28);
    B(x + 0.6, 0, z - 0.1, x + 0.66, 1.1, z - 0.04, '#c79a5a', 'detail'); B(x + 0.5, 0, z - 0.16, x + 0.76, 0.25, z + 0.02, '#d9c18f', 'detail');
    obj('job_chores', x, z + 0.9, 1.6, 'Household chores', 'home');
  }
  // Banas Samachar: the morning route desk with tied bundles and a delivery bicycle
  {
    const x = 141, z = -49.6;
    solid(x - 1.2, 0, z - 0.4, x + 1.2, 0.78, z + 0.4, '#5b5f66', 'detail');
    for (let i = 0; i < 5; i++) B(x - 1.05 + i * 0.45, 0.78, z - 0.25, x - 0.7 + i * 0.45, 0.98, z + 0.25, i % 2 ? '#e9e4da' : '#f4efe4', 'detail');
    for (let i = 0; i < 5; i++) B(x - 0.9 + i * 0.45, 0.98, z - 0.27, x - 0.86 + i * 0.45, 0.99, z + 0.27, '#b23a2e', 'detail');
    cells.instance('bike_n', { geo: bicycleProtoPlain(), mat: plain }, x + 2.2, 0, z + 0.2, 0);
    P.framedArt(x, 1.9, -44.12, Math.PI, 1.8, 1.2, c.chart('Route · રૂટ', ['5:30 pick up bundles', 'Civil Lines → Station', '42 houses · 6:45 done'], '#fbf6e6', '#8b1e2d', 384, 256));
    obj('job_newspaper', x, z - 1.0, 1.5, 'Newspaper delivery job');
  }
}

let _bike: THREE.BufferGeometry | null = null;
/** Plain black delivery bicycle with a carrier, length along local z. */
function bicycleProtoPlain() {
  if (_bike) return _bike;
  const wheel = (z: number) => new THREE.TorusGeometry(0.31, 0.025, 5, 16).rotateY(Math.PI / 2).translate(0, 0.33, z);
  _bike = bake([
    [wheel(-0.52), '#1b1b1f'], [wheel(0.52), '#1b1b1f'],
    [tubeG([0, 0.33, 0], [0, 0.82, -0.2], 0.025), '#1d1d1f'], [tubeG([0, 0.33, 0], [0, 0.86, 0.42], 0.027), '#1d1d1f'], [tubeG([0, 0.8, -0.18], [0, 0.88, 0.4], 0.025), '#1d1d1f'],
    [tubeG([0, 0.33, -0.52], [0, 0.33, 0], 0.016), '#1d1d1f'], [tubeG([0, 0.33, -0.52], [0, 0.8, -0.18], 0.016), '#1d1d1f'],
    [tubeG([0, 0.33, 0.52], [0, 0.9, 0.42], 0.02), '#8d949c'], [tubeG([-0.28, 1.02, 0.38], [0.28, 1.02, 0.38], 0.018), '#8d949c'], [tubeG([0, 0.86, 0.42], [0, 1.02, 0.4], 0.02), '#8d949c'],
    [box(0.16, 0.06, 0.26, 0, 0.9, -0.24), '#1d1d1f'], [box(0.34, 0.04, 0.4, 0, 0.72, -0.48), '#444'], [box(0.32, 0.22, 0.36, 0, 0.76, -0.48), '#e9e4da'],
  ]);
  return _bike;
}
