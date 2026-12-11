// Palanpur Airstrip, east of town at the end of Airport Road: a 320 m runway (north-south), an apron, the
// Palanpur Flying School (pilot licence counter), an open hangar with two trainer planes and a windsock.
// The flyable plane is the Game's own (game/plane.ts); it parks at AIRSTRIP.park.
import * as THREE from 'three';
import type { Ctx } from './ctx';

export const AIRSTRIP = {
  runway: { x1: 300, x2: 318, z1: -160, z2: 160 },
  apron: { x1: 262, x2: 300, z1: -12, z2: 44 },
  /** Where the trainer plane waits, nose to the north at the south end of the runway. */
  park: { x: 309, z: 142, yaw: Math.PI },
  /** Flying below this height away from the airstrip makes the plane pull itself up (there are buildings). */
  safeAlt: 26,
};

export function buildAirport(c: Ctx) {
  const { cells, k, P } = c;
  const B = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string, layer: 'static' | 'detail' = 'static') => cells.box(x1, y1, z1, x2, y2, z2, paint, layer);
  const solid = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: string) => {
    B(x1, y1, z1, x2, y2, z2, paint);
    k.colliders.push({ minX: x1, maxX: x2, minZ: z1, maxZ: z2, maxY: y2 });
  };
  const R = AIRSTRIP.runway, A = AIRSTRIP.apron;

  // ---- runway: asphalt, white edge lines, centre dashes, threshold bars and numbers
  B(R.x1, 0, R.z1, R.x2, 0.05, R.z2, '#4a4e54', 'detail');
  B(R.x1 + 0.4, 0.05, R.z1, R.x1 + 0.7, 0.06, R.z2, '#f4f4f2', 'detail');
  B(R.x2 - 0.7, 0.05, R.z1, R.x2 - 0.4, 0.06, R.z2, '#f4f4f2', 'detail');
  for (let z = R.z1 + 20; z < R.z2 - 20; z += 12) B(308.7, 0.05, z, 309.3, 0.06, z + 6, '#f4f4f2', 'detail');
  for (const zEnd of [R.z1 + 4, R.z2 - 10]) for (let x = R.x1 + 1.5; x < R.x2 - 1.5; x += 1.6) B(x, 0.05, zEnd, x + 0.9, 0.06, zEnd + 6, '#f4f4f2', 'detail');
  const num = c.atlasSign('36', null, '#f4f4f2', '#4a4e54');
  c.atlasQuad(num, 309, 0.07, R.z2 - 16, 0, 4, 4);
  c.mm.base.push({ box: { minX: R.x1, maxX: R.x2, minZ: R.z1, maxZ: R.z2 }, color: '#4a4e54' });
  // runway edge lights
  for (let z = R.z1; z <= R.z2; z += 16) for (const x of [R.x1 - 0.6, R.x2 + 0.6]) B(x - 0.12, 0, z - 0.12, x + 0.12, 0.35, z + 0.12, '#f6e27a', 'detail');

  // ---- apron (concrete) joined to the runway by a taxiway
  B(A.x1, 0, A.z1, A.x2, 0.04, A.z2, '#c9c3b8', 'detail');
  B(A.x2, 0, 0, R.x1, 0.04, 10, '#c9c3b8', 'detail');
  c.mm.base.push({ box: { minX: A.x1, maxX: R.x1, minZ: A.z1, maxZ: A.z2 }, color: '#c9c3b8' });
  for (let x = A.x1 + 4; x < R.x1; x += 6) B(x, 0.04, 4.8, x + 3, 0.05, 5.2, '#f2c230', 'detail');

  // ---- Palanpur Flying School (door on the west side, facing Airport Road's turn-in)
  const b = { x1: 266, z1: 22, x2: 284, z2: 38 };
  const off = (m: string) => k.mat(m);
  c.bld('Palanpur Flying School', b, 4.4, off('#eef3f7'), off('#7d8a96'), new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.5 }), { n: [{ c: 275, w: 2.6 }] }, '#c9d8e8', off('#1d4e89'));
  c.wins(b, 'n', [269, 272, 278, 281]); c.wins(b, 'e', [26, 30, 34]);
  c.sign('Palanpur Flying School ✈', b, 'n', 275, 3.6, 12, '#fff', '#1d4e89', c.GL.sign);
  // the counter inside, a briefing board and the waiting bench
  solid(270, 0, 33, 280, 1.05, 34, '#c9b48a');
  B(269.9, 1.05, 32.9, 280.1, 1.1, 34.1, '#e9e4da', 'detail');
  P.framedArt(266.12, 1.8, 30, Math.PI / 2, 2.4, 1.6, c.chart('Before every flight', ['Walk around the plane', 'Fuel and oil checked', 'Seatbelts on', 'Weather and wind checked', 'Tell the tower'], '#fbf6e6', '#1d4e89'));
  P.plant(267, 23); P.plant(283, 23);
  c.loc('airstrip', 'Palanpur Airstrip', 275, 18);
  c.loc('flight_school', 'Palanpur Flying School', 275, 31);
  c.objects.push({ id: 'flight_school', x: 275, z: 32.2, radius: 2, label: 'Flying school counter · Pilot licence', zone: 'town' });
  c.mm.top.push({ box: { minX: b.x1, maxX: b.x2, minZ: b.z1, maxZ: b.z2 }, color: '#8fa9c9' });

  // ---- open hangar with two parked trainers (decoration)
  const h = { x1: 266, z1: -10, x2: 290, z2: 8 };
  for (const [x, z] of [[h.x1, h.z1], [h.x2 - 0.4, h.z1], [h.x1, h.z2 - 0.4], [h.x2 - 0.4, h.z2 - 0.4]]) solid(x, 0, z, x + 0.4, 6, z + 0.4, '#8d949c');
  B(h.x1 - 0.5, 6, h.z1 - 0.5, h.x2 + 0.5, 6.4, h.z2 + 0.5, '#b8c2cc');
  solid(h.x1, 0, h.z1, h.x1 + 0.3, 6, h.z2, '#a9b3bd');
  c.loc('hangar', 'Airstrip hangar', 282, 0);
  c.mm.top.push({ box: { minX: h.x1, maxX: h.x2, minZ: h.z1, maxZ: h.z2 }, color: '#b8c2cc' });
  for (const [x, z, col] of [[273, -2, '#e8eef5'], [284, 1, '#f4d03f']] as const) {
    const m = new THREE.Mesh(trainerGeo(col), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
    m.position.set(x, 0, z); m.rotation.y = Math.PI / 2; m.castShadow = true;
    k.root.add(m);
    k.colliders.push({ minX: x - 1.4, maxX: x + 1.4, minZ: z - 4, maxZ: z + 4, maxY: 2 });
  }

  // ---- windsock and a small control tower
  B(296.9, 0, 40, 297.1, 6, 40.2, '#8d949c', 'detail');
  B(297, 5.2, 40, 299.6, 5.9, 40.6, '#ff7a1a', 'detail');
  solid(286, 0, 38, 292, 9, 44, '#eef3f7');
  B(285.6, 9, 37.6, 292.4, 11, 44.4, '#2c3a46');
  B(285.4, 11, 37.4, 292.6, 11.4, 44.6, '#7d8a96');

  // ---- fences along the runway so people don't wander onto it (gaps at the taxiway)
  for (const [x1, z1, x2, z2] of [[R.x1 - 3, R.z1, R.x1 - 2.8, -2], [R.x1 - 3, 12, R.x1 - 2.8, R.z2]]) {
    B(x1, 0, z1, x2, 1.2, z2, '#8d949c', 'detail');
    k.collide(x1, z1, x2, z2);
  }
  c.reserved.push({ minX: 258, maxX: 330, minZ: -170, maxZ: 170 });
  for (const z of [-120, -60, 60, 120]) P.tree(256, z, 1);
}

/** A small high-wing trainer (like a Cessna 172), facing +z. Used for the hangar and the flyable plane. */
export function trainerGeo(body = '#e8eef5', trim = '#1d4e89') {
  const parts: THREE.BufferGeometry[] = [];
  const box = (w: number, hgt: number, d: number, x: number, y: number, z: number, col: string, rx = 0) => {
    const g = new THREE.BoxGeometry(w, hgt, d);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    const c = new THREE.Color(col), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    parts.push(g.toNonIndexed());
  };
  box(1.2, 1.3, 4.6, 0, 1.5, 0.2, body);            // fuselage
  box(0.7, 0.7, 2.2, 0, 1.4, -3.2, body);           // tail boom
  box(1.0, 0.6, 1.2, 0, 2.05, 0.8, '#26323c');      // cabin windows
  box(10.4, 0.16, 1.6, 0, 2.3, 0.6, body);          // high wing
  for (const sx of [-1, 1]) box(1.2, 0.17, 1.62, sx * 4.6, 2.31, 0.6, trim);
  box(3.6, 0.12, 1.0, 0, 1.6, -4.0, body);          // tailplane
  box(0.12, 1.5, 1.2, 0, 2.3, -4.0, trim);          // fin
  box(1.21, 0.2, 4.62, 0, 1.2, 0.2, trim);          // stripe
  box(0.5, 0.5, 0.4, 0, 1.5, 2.65, '#8d949c');      // nose
  box(2.2, 0.12, 0.06, 0, 1.5, 2.9, '#2b2f36');     // propeller
  for (const sx of [-1, 1]) { box(0.1, 0.9, 0.1, sx * 1.0, 0.75, 0.9, '#2b2f36'); box(0.16, 0.5, 0.5, sx * 1.1, 0.25, 0.9, '#1b1b1f'); }
  box(0.1, 0.8, 0.1, 0, 0.7, 2.2, '#2b2f36'); box(0.14, 0.45, 0.45, 0, 0.23, 2.2, '#1b1b1f');
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array as Float32Array, o * 3); col.set(p.attributes.color.array as Float32Array, o * 3); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}
