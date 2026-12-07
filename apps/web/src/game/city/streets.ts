// Streets: asphalt, the Kirti Stambh roundabout, lane markings, zebra crossings, speed breakers, raised footpaths,
// street lights, electric poles with wires, traffic signals and the roadside trees. Also the footpath walkways.
import * as THREE from 'three';
import type { Ctx } from './ctx';
import { ROADS, CIRCLE, RAIL, STANDS, hit, type Rect, type Road } from './plan';
import { lampPostProto, lampHeadProto, polePrototype, signalProto, treeProto } from './protos';
import type { Proto } from './cells';

const FOOT = 2.2;

export function buildStreets(c: Ctx) {
  const { cells, k, quality } = c;
  const low = quality === 'low';
  const asphalt = c.mats.asphalt, foot = c.mats.footpath, mark = c.mats.marking;
  const plain = cells.plainMat();
  const P: Record<string, Proto> = {
    post: { geo: lampPostProto(), mat: plain }, head: { geo: lampHeadProto(), mat: c.W.lamp, shadow: false },
    pole: { geo: polePrototype(), mat: plain }, signal: { geo: signalProto(), mat: plain },
    tree0: { geo: treeProto(0, low), mat: plain }, tree1: { geo: treeProto(1, low), mat: plain }, tree2: { geo: treeProto(2, low), mat: plain }, tree3: { geo: treeProto(3, low), mat: plain },
  };
  const horiz = (r: Road) => r.a[1] === r.b[1];
  /** Junction points (where another road meets or crosses r), as distance along r, with the crossing half width. */
  const junctions = (r: Road) => {
    const out: { t: number; hw: number }[] = [];
    const [ax, az] = r.a, len = Math.hypot(r.b[0] - ax, r.b[1] - az), dx = (r.b[0] - ax) / len, dz = (r.b[1] - az) / len;
    for (const o of ROADS) {
      if (o === r || horiz(o) === horiz(r)) continue;
      const x = horiz(r) ? o.a[0] : ax, z = horiz(r) ? az : o.a[1];
      const oMin = horiz(o) ? Math.min(o.a[0], o.b[0]) : Math.min(o.a[1], o.b[1]), oMax = horiz(o) ? Math.max(o.a[0], o.b[0]) : Math.max(o.a[1], o.b[1]);
      const v = horiz(o) ? x : z;
      if (v < oMin - 0.5 || v > oMax + 0.5) continue;
      const t = (x - ax) * dx + (z - az) * dz;
      if (t < -0.5 || t > len + 0.5) continue;
      out.push({ t, hw: o.w / 2 });
    }
    // roads ending on the roundabout: the ring is a junction at t = 0 or len
    for (const t of [0, len]) { const x = ax + dx * t, z = az + dz * t; if (Math.abs(Math.hypot(x - CIRCLE.x, z - CIRCLE.z) - CIRCLE.r) < 0.6) out.push({ t: t === 0 ? -4 : len + 4, hw: 8 }); }
    return out.sort((p, q) => p.t - q.t);
  };
  const at = (r: Road, t: number, off: number): [number, number] => {
    const [ax, az] = r.a, len = Math.hypot(r.b[0] - ax, r.b[1] - az), dx = (r.b[0] - ax) / len, dz = (r.b[1] - az) / len;
    // left normal of direction (dx,dz) is (dz,-dx)... use n = (-dz, dx)
    return [ax + dx * t - dz * off, az + dz * t + dx * off];
  };
  const nearJunction = (js: { t: number; hw: number }[], t: number, pad: number) => js.some((j) => Math.abs(j.t - t) < j.hw + pad);
  const reservedHit = (x: number, z: number, r = 0.6) => c.reserved.some((b) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
  const standNear = (x: number, z: number, d: number) => STANDS.some((s) => Math.hypot(s.x - x, s.z - z) < d);

  let lampSide = 0;
  for (const r of ROADS) {
    const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    const js = junctions(r);
    const hw = r.w / 2;
    const ringStart = js.length && js[0].t < 0, ringEnd = js.length && js[js.length - 1].t > len;
    // ---- asphalt in ≤ 32 m pieces (so every piece lands in the right cell)
    const t0 = ringStart ? 0 : -hw, t1 = ringEnd ? len : len + hw;
    for (let t = t0; t < t1 - 0.01; t += 32) {
      const e = Math.min(t1, t + 32);
      const p = [at(r, t, -hw), at(r, e, -hw), at(r, e, hw), at(r, t, hw)];
      cells.poly(p as [number, number][], 0.03, asphalt, 'static', 7);
    }
    c.mm.roads.push({ box: rectOf(at(r, t0, -hw), at(r, t1, hw)), color: '#4a4c55' });
    // ---- centre dashes (skip junctions) and edge lines
    for (let t = 2; t < len - 2; t += 6) {
      if (nearJunction(js, t, 2) || nearJunction(js, t + 3, 2)) continue;
      cells.poly([at(r, t, -0.08), at(r, t + 3, -0.08), at(r, t + 3, 0.08), at(r, t, 0.08)], 0.04, mark, 'detail');
    }
    // ---- footpaths both sides, between junctions; clipped by reserved footprints on the outer edge
    for (const side of [-1, 1]) {
      const cuts = js.map((j) => [j.t - j.hw, j.t + j.hw]);
      let segs: [number, number][] = [[ringStart ? Math.sqrt(19.2 ** 2 - (hw + 1) ** 2) - CIRCLE.r : -hw, ringEnd ? len - (Math.sqrt(19.2 ** 2 - (hw + 1) ** 2) - CIRCLE.r) : len + hw]];
      for (const [a, b] of cuts) segs = segs.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > 0.3)) as [number, number][]);
      for (const [p, q] of segs) for (let t = p; t < q - 0.01; t += 16) {
        const e = Math.min(q, t + 16);
        let outer = FOOT;
        // narrow the footpath where a building/compound wall stands close to the road
        for (let o = FOOT; o > 0.6; o -= 0.2) {
          const [x1, z1] = at(r, t + 0.3, side * (hw + o)), [x2, z2] = at(r, e - 0.3, side * (hw + o));
          const box: Rect = { minX: Math.min(x1, x2) - 0.05, maxX: Math.max(x1, x2) + 0.05, minZ: Math.min(z1, z2) - 0.05, maxZ: Math.max(z1, z2) + 0.05 };
          if (!c.reserved.some((b) => b.noFoot !== false && hit(b, box))) break;
          outer = o - 0.2;
        }
        const [ax1, az1] = at(r, t, side * hw), [ax2, az2] = at(r, e, side * (hw + outer));
        cells.box(ax1, 0, az1, ax2, 0.15, az2, foot, 'static', { uv: 0.5, shadow: false });
        cells.box(...edge(at(r, t, side * hw), at(r, e, side * (hw + 0.18)), 0.17), '#c9c3b8', 'static', { shadow: false });
      }
    }
    // ---- street lights: alternate sides every 28 m; electric poles on one side every 36 m with wires
    for (let t = 10; t < len - 6; t += 28) {
      if (nearJunction(js, t, 4)) continue;
      const side = (lampSide++ % 2) ? 1 : -1;
      const [x, z] = at(r, t, side * (hw + 0.45));
      if (standNear(x, z, 4) || c.reserved.some((b) => b.noFoot !== false && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ)) continue;
      const [rx, rz] = at(r, t, 0), rot = Math.atan2(rx - x, rz - z); // the arm reaches over the road
      cells.instance('post', P.post, x, 0, z, rot); cells.instance('head', P.head, x, 0, z, rot);
      c.pools.push([x + Math.sin(rot) * 1.2, z + Math.cos(rot) * 1.2]);
      k.collide(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
    }
    {
      let prev: [number, number] | null = null;
      const pside = r.id.charCodeAt(0) % 2 ? 1 : -1;
      for (let t = 4; t < len - 2; t += 36) {
        if (nearJunction(js, t, 3)) { prev = null; continue; }
        const [x, z] = at(r, t, pside * (hw + FOOT - 0.25));
        if (reservedHit(x, z, 0.2) || standNear(x, z, 3)) { prev = null; continue; }
        const rot = horiz(r) ? 0 : Math.PI / 2;
        cells.instance('pole', P.pole, x, 0, z, rot);
        k.collide(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
        if (prev) for (const [o, y] of [[-0.7, 7.08], [0.7, 7.08], [0, 7.58]] as const) {
          const ox = horiz(r) ? o : 0, oz = horiz(r) ? 0 : o;
          cells.box(...edge([prev[0] + ox, prev[1] + oz], [x + ox, z + oz], 0.03, y, y + 0.03), '#1c1c20', 'detail', { shadow: false });
        }
        prev = [x, z];
      }
    }
    // ---- roadside trees (neem / peepal) on the footpath edge
    const treeStep = low ? 30 : 20;
    for (let t = 15; t < len - 6; t += treeStep) {
      if (nearJunction(js, t, 6)) continue;
      for (const side of [-1, 1]) {
        if (c.rnd() < (low ? 0.45 : 0.3)) continue;
        const [x, z] = at(r, t + side * 5, side * (hw + FOOT - 0.5));
        if (reservedHit(x, z, 1) || standNear(x, z, 6) || c.pools.some(([px, pz]) => Math.abs(px - x) + Math.abs(pz - z) < 3)) continue;
        const v = Math.floor(c.rnd() * 4), s = 0.8 + c.rnd() * 0.45;
        cells.instance('tree' + v, P['tree' + v], x, 0, z, c.rnd() * 6, s);
        k.collide(x - 0.25 * s, z - 0.25 * s, x + 0.25 * s, z + 0.25 * s);
      }
    }
    // ---- walkways along both footpaths (points every 8 m so they can be nudged around obstacles later)
    for (const side of [-1, 1]) {
      const pts: [number, number][] = [];
      const s0 = ringStart ? 5 : -hw - 1, s1 = ringEnd ? len - 5 : len + hw + 1;
      for (let t = s0; t < s1; t += 8) pts.push(at(r, t, side * (hw + 1.15)));
      pts.push(at(r, s1, side * (hw + 1.15)));
      c.walkways.push({ points: pts.map(([x, z]) => [+x.toFixed(2), +z.toFixed(2)]), loop: false, zone: 'town', busy: r.busy ?? 0.35 });
    }
    // ---- zebra crossings next to each junction on the busier roads, and at the roundabout arms
    for (const j of js) {
      if ((r.busy ?? 0) < 0.6 && j.hw < 7) continue;
      for (const dir of [-1, 1]) {
        const tc = j.t + dir * (j.hw + 2.6);
        if (tc < 1 || tc > len - 1 || nearJunction(js.filter((q) => q !== j), tc, 3)) continue;
        zebra(r, tc, hw);
      }
    }
  }
  function zebra(r: Road, t: number, hw: number) {
    for (let o = -hw + 0.5; o < hw - 0.3; o += 0.9) cells.poly([at(r, t - 1.4, o), at(r, t + 1.4, o), at(r, t + 1.4, o + 0.45), at(r, t - 1.4, o + 0.45)], 0.041, mark, 'detail');
  }
  // school gate, hospital and market crossings + speed breakers
  const A = ROADS.find((r) => r.id === 'A')!, C2 = ROADS.find((r) => r.id === 'C2')!, D = ROADS.find((r) => r.id === 'D')!;
  zebra(A, 130, 3.5); zebra(A, 192, 3.5); zebra(C2, 38, 4); zebra(D, 200, 3.5);
  for (const [r, t] of [[A, 116], [A, 145], [C2, 26], [C2, 52], [D, 175], [D, 230]] as const) breakerFix(r, t);
  function breakerFix(r: Road, t: number) {
    const hw = r.w / 2, n = Math.round(r.w / 0.5);
    for (let i = 0; i < n; i++) {
      const o = -hw + i * 0.5;
      const [x1, z1] = at(r, t - 0.35, o), [x2, z2] = at(r, t + 0.35, o + 0.5);
      cells.box(x1, 0.02, z1, x2, 0.09, z2, i % 2 ? '#f2c230' : '#1c1c20', 'static', { shadow: false });
    }
  }

  // ---------- Kirti Stambh roundabout surface, footpath ring and signals ----------
  const ring = new THREE.RingGeometry(CIRCLE.inner, CIRCLE.outer, low ? 40 : 64, 1).rotateX(-Math.PI / 2).translate(CIRCLE.x, 0.031, CIRCLE.z);
  worldUV(ring, 7); cells.geo(ring, asphalt, 'static', [CIRCLE.x, CIRCLE.z], false);
  for (const rr of [12.6, 15.4]) for (let i = 0; i < 24; i++) { // dashed lane rings
    const a0 = (i / 24) * Math.PI * 2, a1 = a0 + Math.PI / 48;
    cells.poly([[CIRCLE.x + Math.cos(a0) * (rr - 0.08), CIRCLE.z + Math.sin(a0) * (rr - 0.08)], [CIRCLE.x + Math.cos(a1) * (rr - 0.08), CIRCLE.z + Math.sin(a1) * (rr - 0.08)], [CIRCLE.x + Math.cos(a1) * (rr + 0.08), CIRCLE.z + Math.sin(a1) * (rr + 0.08)], [CIRCLE.x + Math.cos(a0) * (rr + 0.08), CIRCLE.z + Math.sin(a0) * (rr + 0.08)]], 0.04, mark, 'detail');
  }
  // outer footpath ring with gaps for the four arms
  const ringFoot = (a0: number, a1: number) => {
    const g = new THREE.RingGeometry(CIRCLE.outer, CIRCLE.outer + FOOT, 12, 1, a0, a1 - a0).rotateX(-Math.PI / 2).translate(CIRCLE.x, 0.15, CIRCLE.z);
    worldUV(g, 0.5); cells.geo(g, foot, 'static', [CIRCLE.x, CIRCLE.z], false);
    const sk = new THREE.CylinderGeometry(CIRCLE.outer, CIRCLE.outer, 0.15, 12, 1, true, Math.PI / 2 - a1, a1 - a0).translate(CIRCLE.x, 0.075, CIRCLE.z);
    cells.geo(sk, '#c9c3b8', 'static', [CIRCLE.x, CIRCLE.z], false);
  };
  for (let q = 0; q < 4; q++) { const base = (q * Math.PI) / 2, gap = Math.asin(4.4 / (CIRCLE.outer + 1)); ringFoot(base + gap, base + Math.PI / 2 - gap); }
  c.walkways.push({ points: Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [+(CIRCLE.x + Math.cos(a) * 19.3).toFixed(2), +(CIRCLE.z + Math.sin(a) * 19.3).toFixed(2)] as [number, number]; }), loop: true, zone: 'town', busy: 0.7 });
  c.mm.roads.push({ box: { minX: CIRCLE.x - CIRCLE.outer, maxX: CIRCLE.x + CIRCLE.outer, minZ: CIRCLE.z - CIRCLE.outer, maxZ: CIRCLE.z + CIRCLE.outer }, color: '#4a4c55' });
  // traffic signals on each approach (left kerb of incoming traffic), lamps facing the oncoming cars
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2, dx = Math.cos(a), dz = Math.sin(a);      // arm direction (outwards)
    const dist = CIRCLE.outer + 3.5, hw = q % 2 ? 3.5 : 4;
    // traffic coming in travels -d; its left is... keep left => incoming lane is on the left of -d
    const lx = -dz, lz = dx; // left normal of the outward direction is the incoming traffic's left kerb (mirrored)
    const x = CIRCLE.x + dx * dist + lx * (hw + 0.4) * -1, z = CIRCLE.z + dz * dist + lz * (hw + 0.4) * -1;
    cells.instance('signal', P.signal, x, 0.15, z, Math.atan2(dx, dz));
    k.collide(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
    const x2 = CIRCLE.x + dx * dist + lx * (hw + 0.4), z2 = CIRCLE.z + dz * dist + lz * (hw + 0.4);
    cells.instance('signal', P.signal, x2, 0.15, z2, Math.atan2(dx, dz));
    k.collide(x2 - 0.15, z2 - 0.15, x2 + 0.15, z2 + 0.15);
  }
  // street lights around the circle
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, x = CIRCLE.x + Math.cos(a) * (CIRCLE.outer + 0.5), z = CIRCLE.z + Math.sin(a) * (CIRCLE.outer + 0.5);
    const rot = Math.atan2(CIRCLE.x - x, CIRCLE.z - z);
    cells.instance('post', P.post, x, 0, z, rot); cells.instance('head', P.head, x, 0, z, rot);
    c.pools.push([x + Math.sin(rot) * 1.2, z + Math.cos(rot) * 1.2]);
    k.collide(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
  }

  // ---------- railway: two tracks with sleepers, crossing Ambaji Road ----------
  const rail = c.mats.rail;
  for (const tz of RAIL.tracks) {
    for (let x = RAIL.x1; x < RAIL.x2; x += 32) {
      const e = Math.min(RAIL.x2, x + 32);
      cells.box(x, 0, tz - 1.4, e, 0.08, tz + 1.4, '#8f8579', 'static', { shadow: false });           // ballast
      for (const o of [-0.72, 0.72]) cells.box(x, 0.08, tz + o - 0.04, e, 0.22, tz + o + 0.04, rail, 'static', { shadow: false });
      for (let s = x + 0.3; s < e; s += low ? 1.4 : 0.7) cells.box(s, 0.06, tz - 1.1, s + 0.24, 0.12, tz + 1.1, '#5b4636', 'detail', { shadow: false });
    }
    c.mm.base.push({ box: { minX: RAIL.x1, maxX: RAIL.x2, minZ: tz - 1.4, maxZ: tz + 1.4 }, color: '#7d756b' });
  }
  // buffer stops at the west end
  for (const tz of RAIL.tracks) { cells.box(RAIL.x1 - 0.6, 0, tz - 1.0, RAIL.x1, 1.0, tz + 1.0, '#b5352a'); k.collide(RAIL.x1 - 0.6, tz - 1, RAIL.x1, tz + 1); }
  // level crossing booms on Ambaji Road
  const E = ROADS.find((r) => r.id === 'E')!;
  for (const [s, zz] of [[-1, -8.5], [1, -28.5]] as const) {
    const x = E.a[0] + s * (E.w / 2 + 0.6);
    cells.box(x - 0.2, 0, zz - 0.2, x + 0.2, 1.1, zz + 0.2, '#e8e2d0'); k.collide(x - 0.2, zz - 0.2, x + 0.2, zz + 0.2);
    for (let i = 0; i < 6; i++) cells.box(x + s * 0.2 - 0.06, 1.1 + i * 1.0, zz - 0.06, x + s * 0.2 + 0.06, 2.1 + i * 1.0, zz + 0.06, i % 2 ? '#cc3b30' : '#f4f4f2', 'static'); // raised boom
  }
  c.board('રેલવે ફાટક · RAILWAY CROSSING', E.a[0] + 7.5, 2.4, -4, 0, 2.6, '#111', '#f2c230');
}

/** Box coordinates spanning two corner points (x,z) with height y1..y2 (or thickness t if y2 undefined). */
function edge(p: [number, number], q: [number, number], t: number, y1 = 0, y2?: number): [number, number, number, number, number, number] {
  const x1 = Math.min(p[0], q[0]), x2 = Math.max(p[0], q[0]), z1 = Math.min(p[1], q[1]), z2 = Math.max(p[1], q[1]);
  if (y2 === undefined) return [x1, y1, z1, x2, y1 + (t || 0.01), z2];
  const ex = x2 - x1 < 0.01 ? t / 2 : 0, ez = z2 - z1 < 0.01 ? t / 2 : 0;
  return [x1 - ex, Math.min(y1, y2), z1 - ez, x2 + ex, Math.max(y1, y2), z2 + ez];
}
function rectOf(p: [number, number], q: [number, number]) {
  return { minX: Math.min(p[0], q[0]), maxX: Math.max(p[0], q[0]), minZ: Math.min(p[1], q[1]), maxZ: Math.max(p[1], q[1]) };
}
/** Replace a flat geometry's UVs by world x/z divided by `scale`. */
export function worldUV(g: THREE.BufferGeometry, scale: number) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / scale; uv[i * 2 + 1] = p.getZ(i) / scale; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
