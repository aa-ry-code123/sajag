// Road traffic for Palanpur: auto-rickshaws, cars, taxis, scooters, buses and the odd cow, driving on the left
// along the city's road graph. Also the road navigation (shortest paths) used by auto rides, and the player's bicycle.
import * as THREE from 'three';
import type { RoadGraph, Stand } from './cityTypes';
import { PartBuilder, SLOT, InstPart, slotMaterial, hash01 } from './parts';

export type VType = 'auto' | 'car' | 'taxi' | 'scooter' | 'bus' | 'cow' | 'sedan';
type P = { x: number; z: number };

// ---------------- Road navigation ----------------
export class RoadNav {
  readonly adj: number[][];
  constructor(readonly g: RoadGraph) {
    this.adj = g.nodes.map(() => []);
    const idx = new Map(g.nodes.map((n, i) => [n.id, i]));
    this.edges = [];
    for (const [a0, b0] of g.edges) {
      const a = idx.get(a0), b = idx.get(b0);
      if (a === undefined || b === undefined || a === b) continue;
      if (!this.adj[a].includes(b)) this.adj[a].push(b);
      if (!this.adj[b].includes(a)) this.adj[b].push(a);
      this.edges.push([a, b]);
    }
    this.idIndex = idx;
  }
  /** Edges as pairs of node indices (not ids). */
  readonly edges: [number, number][];
  private idIndex: Map<number, number>;
  get empty() { return this.edges.length === 0; }
  node(i: number): P { return this.g.nodes[i]; }
  /** Index of a node from its id (stands reference node ids). */
  indexOf(id: number) { return this.idIndex.get(id) ?? -1; }
  nearestNode(x: number, z: number) {
    let best = -1, bd = Infinity;
    this.g.nodes.forEach((n, i) => { if (!this.adj[i].length) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  }
  /** Closest point on any road centre line. */
  nearestEdgePoint(x: number, z: number) {
    let best = { a: -1, b: -1, t: 0, x: 0, z: 0, d: Infinity };
    for (const [a, b] of this.edges) {
      const A = this.g.nodes[a], B = this.g.nodes[b];
      const dx = B.x - A.x, dz = B.z - A.z, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / L2));
      const px = A.x + dx * t, pz = A.z + dz * t;
      const d = Math.hypot(px - x, pz - z);
      if (d < best.d) best = { a, b, t, x: px, z: pz, d };
    }
    return best;
  }
  /** Dijkstra from one node: distances and predecessors. */
  dijkstra(from: number) {
    const n = this.g.nodes.length;
    const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    dist[from] = 0;
    for (;;) {
      let u = -1, bd = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      const U = this.g.nodes[u];
      for (const v of this.adj[u]) {
        const V = this.g.nodes[v];
        const nd = dist[u] + Math.hypot(V.x - U.x, V.z - U.z);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
      }
    }
    return { dist, prev };
  }
  pathTo(prev: Int32Array, to: number) {
    const out: number[] = [];
    for (let v = to; v >= 0; v = prev[v]) out.unshift(v);
    return out;
  }
}

/**
 * Lane polyline for a centre line: offset to the left of travel (India drives on the left), with corners
 * rounded so vehicles turn smoothly, and U-turns at dead ends.
 */
export function lanePath(c: P[], off: number): P[] {
  const out: P[] = [];
  const n = c.length;
  if (n < 2) return c.slice();
  const dir = (i: number) => { const dx = c[i + 1].x - c[i].x, dz = c[i + 1].z - c[i].z, l = Math.hypot(dx, dz) || 1; return { x: dx / l, z: dz / l, l }; };
  const left = (d: P) => ({ x: d.z, z: -d.x });
  for (let i = 0; i < n; i++) {
    if (i === 0) { const d = dir(0), l = left(d); out.push({ x: c[0].x + l.x * off, z: c[0].z + l.z * off }); continue; }
    if (i === n - 1) { const d = dir(n - 2), l = left(d); out.push({ x: c[i].x + l.x * off, z: c[i].z + l.z * off }); continue; }
    const d0 = dir(i - 1), d1 = dir(i);
    const l0 = left(d0), l1 = left(d1);
    const a = { x: c[i].x + l0.x * off, z: c[i].z + l0.z * off }, b = { x: c[i].x + l1.x * off, z: c[i].z + l1.z * off };
    const cross = d0.x * d1.z - d0.z * d1.x, dot = d0.x * d1.x + d0.z * d1.z;
    if (dot < -0.7) { // U-turn: swing out round the node
      out.push(a);
      const steps = 6;
      for (let k = 1; k < steps; k++) {
        const ang = (k / steps) * Math.PI;
        // rotate from l0 (the left side) through the forward direction to l1
        const ca = Math.cos(ang), sa = Math.sin(ang);
        out.push({ x: c[i].x + (l0.x * ca + d0.x * sa) * off + d0.x * 1.2 * sa, z: c[i].z + (l0.z * ca + d0.z * sa) * off + d0.z * 1.2 * sa });
      }
      out.push(b);
      continue;
    }
    if (Math.abs(cross) < 0.02) { out.push(a); continue; }
    // corner = intersection of the two offset lines
    const bax = b.x - a.x, baz = b.z - a.z;
    const t = (bax * d1.z - baz * d1.x) / cross;
    const k = { x: a.x + d0.x * t, z: a.z + d0.z * t };
    const r = Math.min(6, d0.l * 0.45, d1.l * 0.45);
    const e0 = { x: k.x - d0.x * r, z: k.z - d0.z * r }, e1 = { x: k.x + d1.x * r, z: k.z + d1.z * r };
    const steps = 6;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u;
      out.push({ x: e0.x * w0 + k.x * w1 + e1.x * w2, z: e0.z * w0 + k.z * w1 + e1.z * w2 });
    }
  }
  // drop near-duplicates
  const clean: P[] = [out[0]];
  for (const p of out.slice(1)) { const q = clean[clean.length - 1]; if (Math.hypot(p.x - q.x, p.z - q.z) > 0.05) clean.push(p); }
  return clean;
}

function cumulative(path: P[]) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  return cum;
}

// ---------------- Meshes ----------------
const { C0, C1, C2, C3, FIXED, GLOW } = SLOT;
const PI = Math.PI;
function wheel(b: PartBuilder, x: number, y: number, z: number, r: number, w: number) {
  b.cyl(r, r, w, 12, FIXED, '#1b1b1f', [x, y, z], [0, 0, PI / 2]);
  b.cyl(r * 0.5, r * 0.5, w + 0.02, 8, FIXED, '#9aa0a8', [x, y, z], [0, 0, PI / 2]);
}
function driver(b: PartBuilder, z: number, y: number, shirt = '#b8a46a') {
  b.capsule(0.17, 0.3, FIXED, shirt, [0, y + 0.3, z], [0.1, 0, 0], [1, 1, 0.75]);
  b.sphere(0.15, 10, 8, FIXED, '#a0704a', [0, y + 0.72, z + 0.02]);
  b.add(new THREE.SphereGeometry(0.16, 10, 6, 0, PI * 2, 0, PI * 0.5), FIXED, '#1b1512', [0, y + 0.75, z]);
  for (const sx of [-1, 1]) b.capsule(0.055, 0.36, FIXED, shirt, [sx * 0.19, y + 0.42, z + 0.2], [1.15, 0, 0]);
}

function autoGeo() {
  const b = new PartBuilder();
  // lower body (C2: black / green), canopy (C1: yellow)
  b.box(1.3, 0.22, 2.2, C2, '#fff', [0, 0.46, -0.15]);
  b.box(0.82, 0.72, 0.5, C2, '#fff', [0, 0.82, 1.0]);
  b.cyl(0.3, 0.3, 0.2, 10, C2, '#fff', [0, 0.52, 1.05], [0, 0, PI / 2], [1, 1, 1.4]);
  for (const sx of [-1, 1]) {
    b.box(0.06, 0.5, 1.2, C2, '#fff', [sx * 0.63, 0.78, -0.55]);
    b.box(0.05, 1.12, 0.05, FIXED, '#111', [sx * 0.6, 1.25, 0.72]);
    b.box(0.05, 1.0, 0.05, FIXED, '#111', [sx * 0.63, 1.3, -1.08]);
  }
  b.box(1.3, 0.62, 0.08, C2, '#fff', [0, 0.78, -1.13]);
  b.box(1.4, 0.1, 2.2, C1, '#fff', [0, 1.82, -0.17]);
  b.cyl(0.7, 0.7, 2.2, 12, C1, '#fff', [0, 1.62, -0.17], [PI / 2, 0, 0], [1, 1, 0.32]);
  b.box(1.3, 0.85, 0.06, C1, '#fff', [0, 1.38, -1.12]);
  b.box(1.04, 0.62, 0.04, FIXED, '#bfe3f5', [0, 1.38, 0.74], [-0.12, 0, 0]);
  // seats
  b.box(1.16, 0.14, 0.5, FIXED, '#3a2a24', [0, 0.65, -0.62]);
  b.box(1.16, 0.5, 0.1, FIXED, '#3a2a24', [0, 0.97, -0.92]);
  b.box(0.42, 0.12, 0.36, FIXED, '#3a2a24', [0, 0.75, 0.22]);
  b.cyl(0.02, 0.02, 0.66, 6, FIXED, '#222', [0, 1.08, 0.6], [0, 0, PI / 2]);
  driver(b, 0.22, 0.75);
  wheel(b, 0, 0.24, 1.0, 0.24, 0.14);
  wheel(b, -0.6, 0.24, -0.65, 0.24, 0.14);
  wheel(b, 0.6, 0.24, -0.65, 0.24, 0.14);
  b.sphere(0.08, 8, 6, GLOW, '#fff6d0', [0, 0.98, 1.26]);
  for (const sx of [-1, 1]) b.box(0.12, 0.08, 0.03, GLOW, '#ff3020', [sx * 0.5, 0.62, -1.18]);
  b.box(0.36, 0.12, 0.02, FIXED, '#f4d03f', [0, 0.62, 1.27]);
  return b.build();
}

function carGeo(taxi: boolean) {
  const b = new PartBuilder();
  b.box(1.66, 0.56, 3.9, C1, '#fff', [0, 0.58, 0]);
  b.box(1.46, 0.5, 2.0, C2, '#fff', [0, 1.1, -0.2]);
  b.box(1.48, 0.34, 1.7, FIXED, '#26323c', [0, 1.1, -0.2]);
  b.box(1.36, 0.46, 0.05, FIXED, '#2c3a46', [0, 1.08, 0.83], [-0.55, 0, 0]);
  b.box(1.36, 0.42, 0.05, FIXED, '#2c3a46', [0, 1.08, -1.22], [0.5, 0, 0]);
  b.box(1.7, 0.16, 0.12, FIXED, '#8d949c', [0, 0.38, 1.96]);
  b.box(1.7, 0.16, 0.12, FIXED, '#8d949c', [0, 0.38, -1.96]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(b, sx * 0.76, 0.3, sz * 1.25, 0.3, 0.2);
  for (const sx of [-1, 1]) {
    b.box(0.32, 0.12, 0.04, GLOW, '#fff6d0', [sx * 0.55, 0.68, 1.95]);
    b.box(0.3, 0.12, 0.04, GLOW, '#ff2a1a', [sx * 0.6, 0.7, -1.95]);
  }
  if (taxi) b.box(0.5, 0.14, 0.24, GLOW, '#ffd23a', [0, 1.42, -0.2]);
  // driver on the right (India), seen through the windscreen
  b.sphere(0.13, 8, 6, FIXED, '#a0704a', [-0.38, 1.12, 0.25]);
  b.capsule(0.16, 0.2, FIXED, '#e9e4d8', [-0.38, 0.78, 0.2], [0, 0, 0], [1, 1, 0.75]);
  return b.build();
}

/** Premium black sedan (ride "Black"): long, low, tinted glass and a chrome line. */
function sedanGeo() {
  const b = new PartBuilder();
  b.box(1.74, 0.5, 4.4, C1, '#fff', [0, 0.56, 0]);
  b.box(1.7, 0.16, 1.2, C1, '#fff', [0, 0.86, 1.45], [-0.06, 0, 0]);
  b.box(1.52, 0.46, 2.2, C2, '#fff', [0, 1.04, -0.25]);
  b.box(1.54, 0.32, 1.9, FIXED, '#141a20', [0, 1.05, -0.25]);
  b.box(1.4, 0.44, 0.05, FIXED, '#1b232b', [0, 1.02, 0.9], [-0.62, 0, 0]);
  b.box(1.4, 0.4, 0.05, FIXED, '#1b232b', [0, 1.02, -1.42], [0.6, 0, 0]);
  for (const sx of [-1, 1]) b.box(0.03, 0.04, 4.1, FIXED, '#d8dde2', [sx * 0.875, 0.72, 0]);
  b.box(1.76, 0.14, 0.12, FIXED, '#2a2e33', [0, 0.36, 2.2]);
  b.box(1.76, 0.14, 0.12, FIXED, '#2a2e33', [0, 0.36, -2.2]);
  b.box(0.9, 0.12, 0.03, FIXED, '#c9ced4', [0, 0.62, 2.21]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { wheel(b, sx * 0.78, 0.31, sz * 1.38, 0.31, 0.22); b.cyl(0.2, 0.2, 0.24, 10, FIXED, '#c9ced4', [sx * 0.78, 0.31, sz * 1.38], [0, 0, PI / 2]); }
  for (const sx of [-1, 1]) {
    b.box(0.42, 0.08, 0.04, GLOW, '#eaf4ff', [sx * 0.58, 0.7, 2.2]);
    b.box(0.5, 0.08, 0.04, GLOW, '#ff2a1a', [sx * 0.55, 0.74, -2.2]);
  }
  b.sphere(0.13, 8, 6, FIXED, '#a0704a', [-0.38, 1.08, 0.25]);
  b.capsule(0.16, 0.2, FIXED, '#1d1d22', [-0.38, 0.74, 0.2], [0, 0, 0], [1, 1, 0.75]);
  return b.build();
}

function scooterGeo() {
  const b = new PartBuilder();
  b.box(0.36, 0.38, 0.95, C1, '#fff', [0, 0.52, -0.25]);
  b.box(0.42, 0.72, 0.1, C1, '#fff', [0, 0.7, 0.42], [-0.2, 0, 0]);
  b.box(0.34, 0.05, 0.5, FIXED, '#2a2a2a', [0, 0.32, 0.12]);
  b.box(0.3, 0.1, 0.78, FIXED, '#222', [0, 0.76, -0.42]);
  b.box(0.3, 0.03, 0.18, FIXED, '#555', [0, 0.69, -0.86]); // grab rail / rack
  b.cyl(0.02, 0.02, 0.6, 6, FIXED, '#222', [0, 1.07, 0.5], [0, 0, PI / 2]);
  b.sphere(0.07, 8, 6, GLOW, '#fff6d0', [0, 1.0, 0.55]);
  b.box(0.12, 0.06, 0.03, GLOW, '#ff2a1a', [0, 0.62, -0.74]);
  wheel(b, 0, 0.22, 0.6, 0.22, 0.1);
  wheel(b, 0, 0.22, -0.55, 0.22, 0.1);
  // rider: C2 shirt, C0 skin, C3 helmet
  b.capsule(0.18, 0.3, C2, '#fff', [0, 1.25, -0.25], [0.15, 0, 0], [1, 1, 0.75]);
  b.sphere(0.15, 10, 8, C0, '#fff', [0, 1.7, -0.2]);
  b.add(new THREE.SphereGeometry(0.18, 10, 6, 0, PI * 2, 0, PI * 0.55), C3, '#fff', [0, 1.72, -0.21]);
  for (const sx of [-1, 1]) {
    b.capsule(0.08, 0.32, FIXED, '#2f3440', [sx * 0.13, 0.9, -0.05], [PI / 2, 0, 0]);
    b.capsule(0.07, 0.36, FIXED, '#2f3440', [sx * 0.13, 0.6, 0.15], [0.15, 0, 0]);
    b.capsule(0.055, 0.42, C2, '#fff', [sx * 0.22, 1.22, 0.12], [1.05, 0, 0]);
  }
  return b.build();
}

function busGeo() {
  const b = new PartBuilder();
  b.box(2.5, 2.4, 10, C1, '#fff', [0, 1.65, 0]);
  b.box(2.46, 0.14, 9.8, FIXED, '#eeeeea', [0, 2.92, 0]);
  b.box(2.53, 0.26, 9.9, C2, '#fff', [0, 1.25, 0]);
  b.box(2.54, 0.8, 8.4, FIXED, '#24303a', [0, 2.15, -0.5]);
  b.box(2.2, 1.1, 0.05, FIXED, '#2c3a46', [0, 2.1, 5.01]);
  b.box(1.6, 0.24, 0.05, GLOW, '#ffb020', [0, 2.72, 5.03]);
  b.box(0.9, 1.6, 0.04, FIXED, '#2c3a46', [1.25, 1.5, 3.9]);
  for (const sx of [-1, 1]) {
    wheel(b, sx * 1.1, 0.5, 3.2, 0.5, 0.32);
    wheel(b, sx * 1.1, 0.5, -3.0, 0.5, 0.32);
    b.box(0.35, 0.2, 0.05, GLOW, '#fff6d0', [sx * 0.85, 0.75, 5.02]);
    b.box(0.3, 0.22, 0.05, GLOW, '#ff2a1a', [sx * 0.95, 0.85, -5.02]);
  }
  return b.build();
}

function cowGeo() {
  const b = new PartBuilder();
  b.capsule(0.34, 0.95, C1, '#fff', [0, 0.98, 0], [PI / 2, 0, 0], [0.9, 1, 1.05]);
  b.sphere(0.24, 8, 6, C1, '#fff', [0, 1.2, 0.45]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cyl(0.075, 0.06, 0.78, 6, C1, '#fff', [sx * 0.2, 0.4, sz * 0.48]);
    b.box(0.1, 0.06, 0.12, FIXED, '#2a2420', [sx * 0.2, 0.03, sz * 0.48]);
  }
  b.box(0.3, 0.32, 0.46, C1, '#fff', [0, 1.22, 0.92], [0.5, 0, 0]);
  b.box(0.24, 0.2, 0.16, FIXED, '#c9a39a', [0, 1.04, 1.12], [0.5, 0, 0]);
  for (const sx of [-1, 1]) {
    b.add(new THREE.ConeGeometry(0.04, 0.22, 6), FIXED, '#e9dfc5', [sx * 0.12, 1.48, 0.86], [0, 0, sx * -0.5]);
    b.box(0.14, 0.06, 0.08, C1, '#fff', [sx * 0.2, 1.33, 0.82]);
    b.sphere(0.022, 5, 4, FIXED, '#111', [sx * 0.12, 1.34, 1.03]);
  }
  b.cyl(0.025, 0.02, 0.7, 5, C1, '#fff', [0, 0.75, -0.66], [0.25, 0, 0]);
  return b.build();
}

/** Half extents (x = width, z = length) used for collisions and spacing. */
const SIZE: Record<VType, { hw: number; hl: number; vmax: number }> = {
  auto: { hw: 0.7, hl: 1.3, vmax: 10 },
  car: { hw: 0.85, hl: 1.98, vmax: 11.5 },
  taxi: { hw: 0.85, hl: 1.98, vmax: 11 },
  scooter: { hw: 0.35, hl: 0.85, vmax: 10.5 },
  bus: { hw: 1.27, hl: 5.05, vmax: 8.5 },
  cow: { hw: 0.4, hl: 1.0, vmax: 0.5 },
  sedan: { hw: 0.87, hl: 2.2, vmax: 12 },
};

const col = (h: string) => new THREE.Color(h);
function vehicleColors(type: VType, seed: number): THREE.Color[] {
  const r = hash01(seed);
  switch (type) {
    case 'auto': return r < 0.7 ? [col('#000'), col('#f4c20d'), col('#1d1d1f'), col('#000')] : [col('#000'), col('#f4c20d'), col('#2e8b3d'), col('#000')];
    case 'taxi': return [col('#000'), col('#141416'), col('#f4c20d'), col('#000')];
    case 'car': { const c = col(['#f2f2f0', '#c0392b', '#9aa3ad', '#2e5fa8', '#1d1d1f', '#e0e0d8', '#7a1f2b', '#3b6e4f'][Math.floor(r * 8)]); return [col('#000'), c, c, col('#000')]; }
    case 'scooter': return [col(['#e2b48c', '#c68c63', '#8d5a3b'][Math.floor(hash01(seed * 3) * 3)]), col(['#c0392b', '#2e86c1', '#f2f2f0', '#16a085', '#1d1d1f', '#8e44ad'][Math.floor(r * 6)]), col(['#cfe0f5', '#f2efe6', '#e8b04a', '#e84393', '#5d6d7e'][Math.floor(hash01(seed * 5) * 5)]), col(['#1d1d1f', '#c0392b', '#f2f2f0', '#2e5fa8'][Math.floor(hash01(seed * 7) * 4)])];
    case 'bus': return r < 0.6 ? [col('#000'), col('#c0392b'), col('#f4d03f'), col('#000')] : [col('#000'), col('#2e5fa8'), col('#f2f2f0'), col('#000')];
    case 'cow': return [col('#000'), col(['#efe9dc', '#e6dccb', '#8a5a3a', '#cfc6b8'][Math.floor(r * 4)]), col('#000'), col('#000')];
    case 'sedan': return [col('#000'), col('#101114'), col('#16181c'), col('#000')];
  }
}

// ---------------- Vehicles ----------------
export interface Vehicle {
  id: number;
  type: VType;
  x: number; z: number; yaw: number;
  speed: number;
  mode: 'ambient' | 'parked' | 'ride' | 'leaving';
  path: P[]; cum: number[]; s: number;
  /** Ambient vehicles: node indices of the route being driven (path is built from it). */
  route: number[];
  colors: THREE.Color[];
  hw: number; hl: number; vmax: number;
  /** Speed multiplier (ride "Fast" button). */
  mult: number;
  stopAtEnd: boolean;
  arrived: boolean;
  blockedT: number; ghostT: number; honkT: number; playerT: number;
  standId?: string;
  /** Metres driven (rides advance the clock with it). */
  odo: number;
  /** Rendered this frame. */
  shown: boolean;
}

export interface TrafficCtx {
  player: THREE.Vector3;
  /** The player is on foot or on the bike (vehicles stop for them). */
  playerOnRoad: boolean;
  minutes: number;
  camera: THREE.Camera;
  personNear(x: number, z: number, r: number): boolean;
  honk(volume: number): void;
}

interface Cow { x: number; z: number; yaw: number; a: P; b: P; t: number; dir: number; wait: number; colors: THREE.Color[] }

export class Traffic {
  readonly group = new THREE.Group();
  nav: RoadNav | null = null;
  readonly vehicles: Vehicle[] = [];
  private parts = new Map<VType, InstPart>();
  private cows: Cow[] = [];
  private seq = 1;
  private maxAmbient: number;
  private spawnT = 0;
  private frustum = new THREE.Frustum();
  private stands: Stand[] = [];
  private laneOff = 1.8;
  private honkT = 8;
  private _m = new THREE.Matrix4();
  private _q = new THREE.Quaternion();
  private _v = new THREE.Vector3();
  private _one = new THREE.Vector3(1, 1, 1);

  constructor(scene: THREE.Scene, quality: 'low' | 'medium' | 'high') {
    this.maxAmbient = quality === 'high' ? 36 : quality === 'medium' ? 26 : 16;
    const shadow = quality !== 'low';
    const mat = slotMaterial(0.55, 0.05);
    const cap = this.maxAmbient + 16;
    this.parts.set('auto', new InstPart(autoGeo(), cap, mat, shadow));
    this.parts.set('car', new InstPart(carGeo(false), cap, mat, shadow));
    this.parts.set('taxi', new InstPart(carGeo(true), cap, mat, shadow));
    this.parts.set('scooter', new InstPart(scooterGeo(), cap, mat, shadow));
    this.parts.set('bus', new InstPart(busGeo(), 12, mat, shadow));
    this.parts.set('cow', new InstPart(cowGeo(), 16, slotMaterial(0.9), shadow));
    this.parts.set('sedan', new InstPart(sedanGeo(), 4, slotMaterial(0.25, 0.35), shadow));
    for (const p of this.parts.values()) this.group.add(p.mesh);
    scene.add(this.group);
  }

  setCity(roads: RoadGraph, stands: Stand[]) {
    this.vehicles.length = 0; this.cows = [];
    this.nav = new RoadNav(roads);
    this.laneOff = roads.laneOffset || 1.8;
    this.stands = stands;
    if (this.nav.empty) return;
    for (const st of stands) this.fillStand(st);
    // a few cows resting on the roadside
    const edges = this.nav.edges.filter(([a, b]) => { const A = this.nav!.node(a), B = this.nav!.node(b); return Math.hypot(B.x - A.x, B.z - A.z) > 20; });
    const nCows = Math.min(6, Math.floor(edges.length / 6));
    for (let i = 0; i < nCows; i++) {
      const [a, b] = edges[Math.floor(hash01(i * 31 + 5) * edges.length)];
      const A = this.nav.node(a), B = this.nav.node(b);
      const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
      const side = hash01(i * 7) < 0.5 ? 1 : -1;
      const o = (this.laneOff + 2.6) * side;
      const lx = (dz / L) * o, lz = (-dx / L) * o;
      const t0 = 0.3 + hash01(i * 13) * 0.4;
      const cow: Cow = { a: { x: A.x + lx, z: A.z + lz }, b: { x: B.x + lx, z: B.z + lz }, t: t0, dir: 1, wait: 0, x: 0, z: 0, yaw: Math.atan2(dx, dz), colors: vehicleColors('cow', i + 3) };
      cow.x = cow.a.x + (cow.b.x - cow.a.x) * t0; cow.z = cow.a.z + (cow.b.z - cow.a.z) * t0;
      this.cows.push(cow);
    }
  }

  /** Parked autos waiting at a stand (1-2 each). */
  private fillStand(st: Stand, only?: number) {
    const parked = this.vehicles.filter((v) => v.mode === 'parked' && v.standId === st.id).length;
    const want = only ?? (hash01(st.id.length * 17 + st.x) < 0.5 ? 2 : 1);
    // keep waiting autos out of the traffic lane: at least laneOffset + 1.75 m from the road centre
    let sx = st.x, sz = st.z;
    const e = this.nav?.nearestEdgePoint(st.x, st.z);
    if (e && e.a >= 0 && e.d > 0.05 && e.d < this.laneOff + 1.75) { const k = (this.laneOff + 1.75) / e.d; sx = e.x + (st.x - e.x) * k; sz = e.z + (st.z - e.z) * k; }
    for (let i = parked; i < want; i++) {
      const fx = Math.sin(st.yaw), fz = Math.cos(st.yaw);
      const v = this.make('auto', sx + fx * i * 3.1, sz + fz * i * 3.1, st.yaw, 'parked');
      v.standId = st.id;
      this.vehicles.push(v);
    }
  }

  private make(type: VType, x: number, z: number, yaw: number, mode: Vehicle['mode']): Vehicle {
    const id = this.seq++;
    const S = SIZE[type];
    return {
      id, type, x, z, yaw, speed: 0, mode, path: [], cum: [0], s: 0, route: [], colors: vehicleColors(type, id * 13 + 7),
      hw: S.hw, hl: S.hl, vmax: S.vmax * (0.9 + hash01(id) * 0.2), mult: 1, stopAtEnd: false, arrived: false,
      blockedT: 0, ghostT: 0, honkT: 0, playerT: 0, odo: 0, shown: false,
    };
  }

  /** Target number of ambient vehicles for the time of day: busy 8-20 h, a few at night. */
  private target(minutes: number) {
    const h = minutes / 60;
    const f = h >= 8 && h < 20 ? 1 : (h >= 6 && h < 8) || (h >= 20 && h < 22) ? 0.55 : 0.18;
    return Math.round(this.maxAmbient * f);
  }

  private randomType(i: number): VType {
    const r = hash01(i * 97 + 11);
    return r < 0.34 ? 'auto' : r < 0.58 ? 'scooter' : r < 0.82 ? 'car' : r < 0.93 ? 'taxi' : 'bus';
  }

  /** Spawn an ambient vehicle on a road 45-110 m away, preferably out of view. */
  private spawnAmbient(ctx: TrafficCtx) {
    const nav = this.nav!;
    const P = ctx.player;
    // candidate points every ~15 m along every edge (long edges count several times)
    const cands: [number, number, number][] = [];
    const sphere = new THREE.Sphere(new THREE.Vector3(), 3);
    for (const [a, b] of nav.edges) {
      const A = nav.node(a), B = nav.node(b);
      const len = Math.hypot(B.x - A.x, B.z - A.z);
      const n = Math.max(1, Math.floor(len / 15));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        if (len * t < 6 || len * (1 - t) < 6) continue;
        const mx = A.x + (B.x - A.x) * t, mz = A.z + (B.z - A.z) * t;
        const d = Math.hypot(mx - P.x, mz - P.z);
        if (d < 40 || d > 110) continue;
        sphere.center.set(mx, 1, mz);
        if (this.frustum.intersectsSphere(sphere) && d < 80) continue;
        cands.push([a, b, t]);
      }
    }
    if (!cands.length) return false;
    const [a0, b0, t0] = cands[Math.floor(Math.random() * cands.length)];
    const flip = Math.random() < 0.5;
    const [a, b] = flip ? [b0, a0] : [a0, b0];
    const t = flip ? 1 - t0 : t0;
    const type = this.randomType(this.seq);
    const A = nav.node(a), B = nav.node(b);
    // don't spawn on top of another vehicle
    const x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t;
    if (this.vehicles.some((v) => Math.hypot(v.x - x, v.z - z) < 12)) return false;
    const v = this.make(type, x, z, Math.atan2(B.x - A.x, B.z - A.z), 'ambient');
    v.route = [a, b];
    this.extendRoute(v, 4);
    this.rebuild(v);
    v.s = this.project(v, x, z);
    const p = this.at(v, v.s); v.x = p.x; v.z = p.z; v.yaw = Math.atan2(p.dx, p.dz);
    v.speed = v.vmax * 0.7;
    this.vehicles.push(v);
    return true;
  }

  /** Add random next nodes (no U-turns unless at a dead end). */
  private extendRoute(v: Vehicle, n: number) {
    const nav = this.nav!;
    for (let i = 0; i < n; i++) {
      const cur = v.route[v.route.length - 1], prev = v.route[v.route.length - 2];
      const opts = nav.adj[cur].filter((x) => x !== prev);
      v.route.push(opts.length ? opts[Math.floor(Math.random() * opts.length)] : prev);
    }
  }
  private rebuild(v: Vehicle) {
    v.path = lanePath(v.route.map((i) => this.nav!.node(i)), this.laneOff);
    v.cum = cumulative(v.path);
  }
  /** Distance along v's path closest to (x, z), preferring segments heading the way v faces. */
  private project(v: Vehicle, x: number, z: number) {
    let best = 0, bd = Infinity;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    for (let i = 1; i < v.path.length; i++) {
      const A = v.path[i - 1], B = v.path[i];
      const dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz) || 1;
      const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (z - A.z) * dz) / (L * L)));
      const d = Math.hypot(A.x + dx * t - x, A.z + dz * t - z) + ((dx * fx + dz * fz) / L < 0 ? 5 : 0);
      if (d < bd) { bd = d; best = v.cum[i - 1] + t * L; }
    }
    return best;
  }
  /** Position and unit direction at distance s along the path. */
  at(v: Vehicle, s: number) {
    const { path, cum } = v;
    if (path.length < 2) return { x: v.x, z: v.z, dx: Math.sin(v.yaw), dz: Math.cos(v.yaw) };
    s = Math.max(0, Math.min(cum[cum.length - 1], s));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const A = path[i - 1], B = path[i], L = cum[i] - cum[i - 1] || 1;
    const t = (s - cum[i - 1]) / L;
    return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, dx: (B.x - A.x) / L, dz: (B.z - A.z) / L };
  }

  /** Drive v along an explicit centre line (rides); it stops at the end. Starts from where it stands. */
  setPath(v: Vehicle, centre: P[], opts: { prependSelf?: boolean } = {}) {
    let lane = lanePath(centre, this.laneOff);
    if (opts.prependSelf !== false) {
      // drop lane points just behind the vehicle so it doesn't turn back for them
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      while (lane.length > 2 && ((lane[0].x - v.x) * fx + (lane[0].z - v.z) * fz) < 1.5 && Math.hypot(lane[0].x - v.x, lane[0].z - v.z) < 8) lane = lane.slice(1);
      lane = [{ x: v.x, z: v.z }, ...lane];
    }
    v.path = lane; v.cum = cumulative(lane); v.s = 0; v.stopAtEnd = true; v.arrived = false;
  }
  remaining(v: Vehicle) { return Math.max(0, v.cum[v.cum.length - 1] - v.s); }

  /**
   * Centre line from a vehicle's position to a target point on the road, via the shortest road path.
   * Allows a U-turn when the target lies behind.
   */
  routeTo(v: Vehicle, tx: number, tz: number, side?: { x: number; z: number }): P[] | null {
    const nav = this.nav;
    if (!nav || nav.empty) return null;
    const from = nav.nearestEdgePoint(v.x, v.z), to = nav.nearestEdgePoint(tx, tz);
    if (from.a < 0 || to.a < 0) return null;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    const A = nav.node(from.a), B = nav.node(from.b);
    // the end of the current edge the vehicle is heading to
    const towardB = (B.x - A.x) * fx + (B.z - A.z) * fz >= 0;
    const ahead = towardB ? from.b : from.a, behind = towardB ? from.a : from.b;
    const here = { x: from.x, z: from.z };
    const best: { cost: number; centre: P[] }[] = [];
    // same edge, target ahead: straight there
    const sameEdge = (to.a === from.a && to.b === from.b) || (to.a === from.b && to.b === from.a);
    // Stop with the kerb (our left) towards `side` (the player / the destination), else it's across the road.
    const wrongSide = (ax: number, az: number) => {
      if (!side) return 0;
      const dx = to.x - ax, dz = to.z - az, l = Math.hypot(dx, dz);
      if (l < 0.5) return 0;
      return ((dz / l) * (side.x - to.x) + (-dx / l) * (side.z - to.z)) < 0 ? 60 : 0;
    };
    if (sameEdge && ((to.x - here.x) * fx + (to.z - here.z) * fz) > 2 && !wrongSide(here.x, here.z)) best.push({ cost: Math.hypot(to.x - here.x, to.z - here.z), centre: [here, { x: to.x, z: to.z }] });
    for (const [start, uturn] of [[ahead, false], [behind, true]] as const) {
      const { dist, prev } = nav.dijkstra(start);
      const S = nav.node(start);
      for (const end of [to.a, to.b]) {
        if (!isFinite(dist[end])) continue;
        const E = nav.node(end);
        const cost = Math.hypot(S.x - here.x, S.z - here.z) + dist[end] + Math.hypot(E.x - to.x, E.z - to.z) + (uturn ? 25 : 0);
        const nodes = nav.pathTo(prev, end).map((i) => nav.node(i));
        // reaching `end` then doubling back along the target edge isn't needed when the target edge is the last hop
        if (nodes.length >= 2) { const last = nodes[nodes.length - 2]; const other = end === to.a ? to.b : to.a; if (last === nav.node(other)) nodes.pop(); }
        let centre: P[] = [here, ...nodes, { x: to.x, z: to.z }];
        const last = centre[centre.length - 2];
        let sidePenalty = 0;
        if (wrongSide(last.x, last.z)) {
          // drive a little past, U-turn and pull up on the near kerb
          const dx = to.x - last.x, dz = to.z - last.z, l = Math.hypot(dx, dz) || 1;
          centre = [...centre.slice(0, -1), { x: to.x + (dx / l) * 7, z: to.z + (dz / l) * 7 }, { x: to.x, z: to.z }];
          sidePenalty = 22;
        }
        if (uturn) {
          const turn = { x: here.x + fx * 3, z: here.z + fz * 3 };
          centre = [{ x: here.x - fx * 2, z: here.z - fz * 2 }, turn, ...nodes, { x: to.x, z: to.z }];
        }
        best.push({ cost: cost + sidePenalty, centre });
      }
    }
    if (!best.length) return null;
    best.sort((p, q) => p.cost - q.cost);
    // remove consecutive duplicates
    const c = best[0].centre.filter((p, i, arr) => i === 0 || Math.hypot(p.x - arr[i - 1].x, p.z - arr[i - 1].z) > 0.3);
    return c.length >= 2 ? c : null;
  }

  /** A fresh auto out of sight, 50-100 m from (x, z) along the roads, for a ride pickup. */
  spawnRideAuto(x: number, z: number, camera: THREE.Camera): Vehicle | null { return this.spawnRide('auto', x, z, camera); }
  /** A fresh ride vehicle of any type (auto, scooter, taxi, sedan) out of sight, 50-100 m from (x, z) along the roads. */
  spawnRide(type: VType, x: number, z: number, camera: THREE.Camera, colors?: THREE.Color[]): Vehicle | null {
    const nav = this.nav;
    if (!nav || nav.empty) return null;
    this.updateFrustum(camera);
    const sphere = new THREE.Sphere(new THREE.Vector3(), 3);
    let best: { e: [number, number]; score: number } | null = null;
    for (const e of nav.edges) {
      const A = nav.node(e[0]), B = nav.node(e[1]);
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
      const d = Math.hypot(mx - x, mz - z);
      sphere.center.set(mx, 1, mz);
      const seen = this.frustum.intersectsSphere(sphere) && d < 90;
      const score = Math.abs(d - 70) + (seen ? 60 : 0) + (d < 25 ? 200 : 0);
      if (!best || score < best.score) best = { e, score };
    }
    if (!best) return null;
    const [a, b] = best.e;
    const A = nav.node(a), B = nav.node(b);
    const v = this.make(type, (A.x + B.x) / 2, (A.z + B.z) / 2, 0, 'ride');
    if (colors) v.colors = colors;
    // face along the edge towards the end nearer the player
    const toB = Math.hypot(B.x - x, B.z - z) < Math.hypot(A.x - x, A.z - z);
    v.yaw = toB ? Math.atan2(B.x - A.x, B.z - A.z) : Math.atan2(A.x - B.x, A.z - B.z);
    const L = this.laneOff, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    v.x += fz * L; v.z += -fx * L;
    this.vehicles.push(v);
    return v;
  }

  /** The parked auto nearest (x, z) within r. */
  parkedNear(x: number, z: number, r: number) {
    let best: Vehicle | null = null, bd = r;
    for (const v of this.vehicles) if (v.mode === 'parked') { const d = Math.hypot(v.x - x, v.z - z); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  standOf(v: Vehicle) { return this.stands.find((s) => s.id === v.standId) ?? null; }
  /** Refill a stand some time after its auto left. */
  refillStand(id: string, delay = 25) {
    setTimeout(() => { const st = this.stands.find((s) => s.id === id); if (st && this.nav) this.fillStand(st); }, delay * 1000);
  }
  /** Let a ride auto join ordinary traffic. */
  release(v: Vehicle) {
    const nav = this.nav!;
    v.mode = 'ambient'; v.stopAtEnd = false; v.mult = 1; v.arrived = false; v.standId = undefined;
    const e = nav.nearestEdgePoint(v.x, v.z);
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    const A = nav.node(e.a), B = nav.node(e.b);
    v.route = (B.x - A.x) * fx + (B.z - A.z) * fz >= 0 ? [e.a, e.b] : [e.b, e.a];
    this.extendRoute(v, 4);
    this.rebuild(v);
    v.s = this.project(v, v.x, v.z);
  }

  private updateFrustum(camera: THREE.Camera) {
    camera.updateMatrixWorld();
    this._m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this._m);
  }

  update(dt: number, ctx: TrafficCtx) {
    const nav = this.nav;
    for (const p of this.parts.values()) p.reset();
    if (!nav || nav.empty) { for (const p of this.parts.values()) p.commit(); return; }
    const P = ctx.player;
    this.updateFrustum(ctx.camera);
    // population
    const ambient = this.vehicles.filter((v) => v.mode === 'ambient');
    const target = this.target(ctx.minutes);
    this.spawnT -= dt;
    if (ambient.length < target && this.spawnT <= 0) {
      // fill quickly when well below target (after a teleport or at dawn), then trickle
      this.spawnT = ambient.length < target * 0.6 ? 0 : 0.25;
      for (let k = 0, made = 0; k < 6 && made < (this.spawnT ? 1 : 3); k++) if (this.spawnAmbient(ctx)) made++;
    }
    const sphere = new THREE.Sphere(new THREE.Vector3(), 4);
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.mode !== 'ambient') continue;
      const d = Math.hypot(v.x - P.x, v.z - P.z);
      sphere.center.set(v.x, 1, v.z);
      // recycle far vehicles, and surplus ones once they're out of view
      if (d > 125 || (ambient.length > target && d > 45 && !this.frustum.intersectsSphere(sphere))) { this.vehicles.splice(i, 1); if (ambient.length > target) ambient.pop(); }
    }
    for (const v of this.vehicles) this.drive(v, dt, ctx);
    for (const c of this.cows) this.moveCow(c, dt);
    // random honks nearby, now and then
    this.honkT -= dt;
    if (this.honkT <= 0) {
      this.honkT = 12 + Math.random() * 18;
      const near = this.vehicles.filter((v) => v.mode === 'ambient' && v.speed > 2 && Math.hypot(v.x - P.x, v.z - P.z) < 45);
      if (near.length) { const v = near[Math.floor(Math.random() * near.length)]; ctx.honk(0.4 * (1 - Math.hypot(v.x - P.x, v.z - P.z) / 50)); }
    }
    // draw what's within 120 m
    for (const v of this.vehicles) {
      v.shown = false;
      if (v.mode !== 'ride' && Math.hypot(v.x - P.x, v.z - P.z) > 120) continue;
      this._q.setFromAxisAngle(UP, v.yaw);
      this._m.compose(this._v.set(v.x, 0, v.z), this._q, this._one);
      v.shown = this.parts.get(v.type)!.push(this._m, v.colors) >= 0;
    }
    for (const c of this.cows) {
      if (Math.hypot(c.x - P.x, c.z - P.z) > 120) continue;
      this._q.setFromAxisAngle(UP, c.yaw);
      this._m.compose(this._v.set(c.x, 0, c.z), this._q, this._one);
      this.parts.get('cow')!.push(this._m, c.colors);
    }
    for (const p of this.parts.values()) p.commit();
  }

  private drive(v: Vehicle, dt: number, ctx: TrafficCtx) {
    if (v.mode === 'parked' || v.path.length < 2) { v.speed = 0; return; }
    const P = ctx.player;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    // curve ahead: slow down for turns
    const here = this.at(v, v.s), ahead = this.at(v, v.s + 5 + v.speed * 0.7);
    const turn = Math.acos(Math.max(-1, Math.min(1, here.dx * ahead.dx + here.dz * ahead.dz)));
    let want = v.vmax * Math.max(0.28, 1 - turn / 1.5);
    if (v.stopAtEnd) want = Math.min(want, Math.max(0.9, Math.sqrt(2 * 4 * Math.max(0, this.remaining(v) - 0.2))) / Math.max(1, v.mult));
    // obstacles: the player, other vehicles, cows, people on the road
    let blockedBy: 'player' | 'vehicle' | null = null;
    const lookA = v.hl + 6;
    if (ctx.playerOnRoad && v.mode !== 'ride') {
      const rx = P.x - v.x, rz = P.z - v.z, a = rx * fx + rz * fz, lat = Math.abs(rx * fz - rz * fx);
      if (a > 0 && a < lookA && lat < v.hw + 0.9) { want = a < v.hl + 2.2 ? 0 : Math.min(want, (a - v.hl - 2) * 1.2); blockedBy = 'player'; }
    }
    if (v.ghostT > 0) v.ghostT -= dt;
    else {
      for (const o of this.vehicles) {
        if (o === v || o.mode === 'parked') continue; // autos at a stand wait at the kerb
        const rx = o.x - v.x, rz = o.z - v.z;
        if (Math.abs(rx) > 20 || Math.abs(rz) > 20) continue;
        const a = rx * fx + rz * fz;
        if (a <= 0) continue;
        const lat = Math.abs(rx * fz - rz * fx);
        const gap = v.hl + o.hl + 1.6 + v.speed * 0.8;
        if (a < gap && lat < v.hw + o.hw + 0.35) {
          // a vehicle coming the other way in the same spot (a junction) also counts
          const ofx = Math.sin(o.yaw), ofz = Math.cos(o.yaw), same = ofx * fx + ofz * fz;
          const free = a - v.hl - o.hl - 1.0;
          want = Math.min(want, free <= 0 ? 0 : Math.max(0, free * 1.2 + (same > 0.5 ? o.speed * same : 0)));
          if (want < 0.5) blockedBy ??= 'vehicle';
        }
      }
      for (const c of this.cows) {
        const rx = c.x - v.x, rz = c.z - v.z, a = rx * fx + rz * fz, lat = Math.abs(rx * fz - rz * fx);
        if (a > 0 && a < v.hl + 4 && lat < v.hw + 0.6) want = 0;
      }
    }
    if (v.speed < 6 && ctx.personNear(v.x + fx * (v.hl + 1.2), v.z + fz * (v.hl + 1.2), 1.0)) want = Math.min(want, 0.5);
    // deadlocks at junctions: after a while, squeeze past
    if (blockedBy === 'vehicle' && v.speed < 0.4) { v.blockedT += dt; if (v.blockedT > (v.mode === 'ride' ? (v.type === 'scooter' ? 0.5 : 1.5) : 4)) { v.ghostT = 2.5; v.blockedT = 0; } } else v.blockedT = 0;
    // a bike taxi filters past slow traffic instead of queueing
    if (v.mode === 'ride' && v.type === 'scooter' && blockedBy === 'vehicle' && want < v.vmax * 0.5 && this.remaining(v) > 15) { v.ghostT = Math.max(v.ghostT, 1.2); want = Math.max(want, v.vmax * 0.45); }
    if (blockedBy === 'player' && v.speed < 0.5) {
      v.playerT += dt;
      v.honkT -= dt;
      if (v.playerT > 1.2 && v.honkT <= 0) { v.honkT = 3.5 + Math.random() * 3; ctx.honk(0.8); }
    } else v.playerT = 0;
    const accel = v.type === 'sedan' ? (want > v.speed ? 2.6 : 6) : want > v.speed ? (v.type === 'scooter' ? 4 : 3.2) : 9;
    v.speed += Math.max(-accel * dt, Math.min(accel * dt, want - v.speed));
    if (v.speed < 0.01 && want <= 0) v.speed = 0;
    const step = v.speed * v.mult * dt;
    v.s += step; v.odo += step;
    const total = v.cum[v.cum.length - 1];
    if (v.stopAtEnd && v.s >= total - 0.05) { v.s = total; v.speed = 0; v.arrived = true; }
    if (v.mode === 'ambient' && total - v.s < 35) {
      // extend: drop passed nodes, add new ones, rebuild and re-project
      if (v.route.length > 6) v.route = v.route.slice(v.route.length - 4);
      this.extendRoute(v, 3);
      this.rebuild(v);
      v.s = this.project(v, v.x, v.z);
    }
    const p = this.at(v, v.s);
    v.x = p.x; v.z = p.z;
    if (step > 1e-4 || v.speed > 0.05) {
      const wantYaw = Math.atan2(p.dx, p.dz);
      let d = wantYaw - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      v.yaw += d * Math.min(1, dt * (3 + v.speed * v.mult * 0.9));
    }
  }

  private moveCow(c: Cow, dt: number) {
    if (c.wait > 0) { c.wait -= dt; return; }
    const L = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z) || 1;
    c.t += (c.dir * 0.35 * dt) / L;
    if (c.t > 0.85 || c.t < 0.15) { c.dir = -c.dir; c.t = Math.max(0.15, Math.min(0.85, c.t)); c.wait = 4 + Math.random() * 8; }
    if (Math.random() < dt * 0.05) c.wait = 3 + Math.random() * 6;
    c.x = c.a.x + (c.b.x - c.a.x) * c.t; c.z = c.a.z + (c.b.z - c.a.z) * c.t;
    const want = Math.atan2((c.b.x - c.a.x) * c.dir, (c.b.z - c.a.z) * c.dir);
    let d = want - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    c.yaw += d * Math.min(1, dt * 1.5);
  }

  /** Push a body of radius r out of every vehicle and cow (they're solid). */
  pushOut(p: THREE.Vector3, r: number, skip?: Vehicle | null) {
    for (const v of this.vehicles) {
      if (v === skip) continue;
      if (Math.abs(v.x - p.x) > 7 || Math.abs(v.z - p.z) > 7) continue;
      pushFromBox(p, r, v.x, v.z, v.yaw, v.hw, v.hl);
    }
    for (const c of this.cows) if (Math.abs(c.x - p.x) < 4 && Math.abs(c.z - p.z) < 4) pushFromBox(p, r, c.x, c.z, c.yaw, 0.38, 0.95);
  }

  stats() {
    const n = this.vehicles.length;
    return { vehicles: n, ambient: this.vehicles.filter((v) => v.mode === 'ambient').length, parked: this.vehicles.filter((v) => v.mode === 'parked').length, shown: this.vehicles.filter((v) => v.shown).length, cows: this.cows.length };
  }

  setQuality(q: 'low' | 'medium' | 'high') {
    this.maxAmbient = q === 'high' ? 36 : q === 'medium' ? 26 : 16;
    for (const p of this.parts.values()) p.mesh.castShadow = q !== 'low';
  }

  dispose() { for (const p of this.parts.values()) p.dispose(); this.group.removeFromParent(); }
}

const UP = new THREE.Vector3(0, 1, 0);

/** Push point p (radius r) out of an oriented box centred at (x, z). */
function pushFromBox(p: THREE.Vector3, r: number, x: number, z: number, yaw: number, hw: number, hl: number) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const dx = p.x - x, dz = p.z - z;
  // local: lx along the vehicle's right (-x when facing +z), lz forward
  const lz = dx * s + dz * c, lx = dx * c - dz * s;
  const cx = Math.max(-hw, Math.min(hw, lx)), cz = Math.max(-hl, Math.min(hl, lz));
  let ox = lx - cx, oz = lz - cz;
  const d2 = ox * ox + oz * oz;
  if (d2 >= r * r) return false;
  let nx: number, nz: number;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); ox = (ox / d) * r; oz = (oz / d) * r; nx = cx + ox; nz = cz + oz; }
  else { // inside: leave by the nearest side
    const px = hw - Math.abs(lx), pz = hl - Math.abs(lz);
    if (px < pz) { nx = Math.sign(lx || 1) * (hw + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (hl + r); }
  }
  p.x = x + nx * c + nz * s;
  p.z = z - nx * s + nz * c;
  return true;
}

// ---------------- The player's own ride: bicycle, rental e-cycle, scooter or car ----------------
/** What the player is riding: the family bicycle, or a vehicle rented at an e-cycle / vehicle stand. */
export type OwnVehicle = 'normal' | 'ecycle' | 'scooter' | 'car';
export class Bicycle {
  readonly root = new THREE.Group();
  private wheels: THREE.Mesh[] = [];
  private crank: THREE.Mesh;
  x = 0; z = 0; yaw = 0;
  /** Frames: the family's red bicycle and the teal rental e-cycle (battery box, hub motor, display). */
  private frames: Record<'normal' | 'ecycle', THREE.Mesh>;
  /** Scooter and car bodies (wheels included; they don't need a spinning crank). */
  private motors: Record<'scooter' | 'car', THREE.Mesh>;
  kind: OwnVehicle = 'normal';
  constructor() {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
    const frameMesh = (eco: boolean) => {
      const b = new PartBuilder();
      const red = eco ? '#11a58a' : '#c0392b', steel = eco ? '#2b2f36' : '#8d949c';
      const tube = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, c: string) => {
        const dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz);
        const g = new THREE.CylinderGeometry(r, r, len, 6);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
        g.applyQuaternion(q);
        b.add(g, FIXED, c, [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]);
      };
      tube(0, 0.33, 0.0, 0, 0.82, -0.2, 0.025, red); // seat tube
      tube(0, 0.33, 0.0, 0, 0.86, 0.42, eco ? 0.04 : 0.027, red); // down tube
      if (!eco) tube(0, 0.8, -0.18, 0, 0.88, 0.4, 0.025, red); // top tube (the e-cycle is step-through)
      for (const sx of [-1, 1]) {
        tube(sx * 0.05, 0.33, -0.52, 0, 0.33, 0.0, 0.016, red); // chain stays
        tube(sx * 0.05, 0.33, -0.52, 0, 0.8, -0.18, 0.016, red); // seat stays
        tube(sx * 0.04, 0.33, 0.52, 0, 0.9, 0.42, 0.02, steel); // fork
      }
      tube(0, 0.82, -0.2, 0, 0.9, -0.22, 0.02, steel);
      b.box(0.16, 0.06, 0.26, FIXED, '#1d1d1f', [0, 0.92, -0.24]);
      tube(0, 0.86, 0.42, 0, 1.02, 0.4, 0.02, steel);
      tube(-0.28, 1.02, 0.38, 0.28, 1.02, 0.38, 0.018, steel);
      for (const sx of [-1, 1]) b.cyl(0.03, 0.03, 0.1, 6, FIXED, '#1d1d1f', [sx * 0.3, 1.02, 0.38], [0, 0, PI / 2]);
      b.box(0.2, 0.03, 0.3, FIXED, '#444', [0, 0.72, -0.48]); // carrier
      if (eco) {
        // battery on the down tube, hub motor in the rear wheel, a small display and a headlight
        b.box(0.12, 0.12, 0.34, FIXED, '#1f2329', [0, 0.62, 0.22], [-0.62, 0, 0]);
        b.box(0.125, 0.03, 0.1, FIXED, '#45e0c0', [0, 0.68, 0.18], [-0.62, 0, 0]);
        b.cyl(0.09, 0.09, 0.1, 10, FIXED, '#2b2f36', [0, 0.33, -0.52], [0, 0, PI / 2]);
        b.box(0.08, 0.05, 0.03, FIXED, '#7fe7ff', [0, 1.06, 0.36]);
        b.box(0.07, 0.06, 0.05, FIXED, '#fff6c8', [0, 0.95, 0.47]);
        b.box(0.22, 0.03, 0.34, FIXED, '#11a58a', [0, 0.75, -0.48]);
      }
      const m = new THREE.Mesh(b.build(), mat);
      m.castShadow = true; m.visible = !eco;
      this.root.add(m);
      return m;
    };
    this.frames = { normal: frameMesh(false), ecycle: frameMesh(true) };
    for (const z of [-0.52, 0.52]) {
      const w = new PartBuilder();
      w.add(new THREE.TorusGeometry(0.31, 0.025, 6, 22), FIXED, '#1b1b1f', [0, 0, 0], [0, PI / 2, 0]);
      for (let k = 0; k < 4; k++) w.cyl(0.005, 0.005, 0.6, 3, FIXED, '#c0c4c8', [0, 0, 0], [(k / 4) * PI, 0, 0]);
      w.cyl(0.03, 0.03, 0.08, 6, FIXED, '#c0c4c8', [0, 0, 0], [0, 0, PI / 2]);
      const m = new THREE.Mesh(w.build(), mat);
      m.position.set(0, 0.33, z);
      m.castShadow = true;
      this.wheels.push(m);
      this.root.add(m);
    }
    const cr = new PartBuilder();
    cr.cyl(0.08, 0.08, 0.02, 10, FIXED, '#555', [0, 0, 0], [0, 0, PI / 2]);
    cr.box(0.02, 0.32, 0.03, FIXED, '#333', [0.09, 0, 0]);
    cr.box(0.02, 0.32, 0.03, FIXED, '#333', [-0.09, 0, 0], [PI, 0, 0]);
    for (const sx of [-1, 1]) cr.box(0.1, 0.025, 0.06, FIXED, '#222', [sx * 0.14, sx * 0.16, 0]);
    this.crank = new THREE.Mesh(cr.build(), mat);
    this.crank.position.set(0, 0.33, 0);
    this.root.add(this.crank);
    this.motors = { scooter: this.motorMesh(scooterBody(), mat), car: this.motorMesh(smallCarBody(), mat) };
  }
  private motorMesh(g: THREE.BufferGeometry, mat: THREE.Material) {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true; m.visible = false;
    this.root.add(m);
    return m;
  }
  setKind(kind: OwnVehicle) {
    this.kind = kind;
    const cycle = kind === 'normal' || kind === 'ecycle';
    this.frames.normal.visible = kind === 'normal'; this.frames.ecycle.visible = kind === 'ecycle';
    for (const w of this.wheels) w.visible = cycle;
    this.crank.visible = cycle;
    this.motors.scooter.visible = kind === 'scooter'; this.motors.car.visible = kind === 'car';
  }
  place(x: number, z: number, yaw: number) { this.x = x; this.z = z; this.yaw = yaw; this.root.position.set(x, 0, z); this.root.rotation.set(0, yaw, 0); }
  /** Lean into turns, spin wheels with distance travelled. */
  animate(dist: number, lean: number, crankPhase: number) {
    if (this.kind === 'car') lean = 0;
    for (const w of this.wheels) w.rotation.x += dist / 0.33;
    this.crank.rotation.x = crankPhase;
    this.root.rotation.set(0, this.yaw, 0);
    this.root.rotateZ(lean);
  }
}

/** The rental scooter (no rider: the player sits on it). Teal and cream, like the e-cycles at the stands. */
function scooterBody() {
  const b = new PartBuilder();
  b.box(0.36, 0.36, 0.95, FIXED, '#11a58a', [0, 0.52, -0.25]);
  b.box(0.42, 0.72, 0.1, FIXED, '#11a58a', [0, 0.7, 0.42], [-0.2, 0, 0]);
  b.box(0.4, 0.06, 0.12, FIXED, '#f2efe6', [0, 0.95, 0.4], [-0.2, 0, 0]);
  b.box(0.34, 0.05, 0.5, FIXED, '#2a2a2a', [0, 0.32, 0.12]);
  b.box(0.3, 0.1, 0.72, FIXED, '#222', [0, 0.75, -0.4]);
  b.box(0.3, 0.03, 0.18, FIXED, '#555', [0, 0.69, -0.86]);
  b.cyl(0.02, 0.02, 0.6, 6, FIXED, '#222', [0, 1.07, 0.5], [0, 0, PI / 2]);
  for (const sx of [-1, 1]) b.box(0.06, 0.08, 0.02, FIXED, '#9fd3ff', [sx * 0.24, 1.18, 0.5]);
  b.sphere(0.07, 8, 6, FIXED, '#fff6d0', [0, 1.0, 0.55]);
  b.box(0.12, 0.06, 0.03, FIXED, '#ff2a1a', [0, 0.62, -0.74]);
  b.box(0.22, 0.07, 0.01, FIXED, '#f4d03f', [0, 0.5, -0.74]);
  wheel(b, 0, 0.22, 0.6, 0.22, 0.1);
  wheel(b, 0, 0.22, -0.55, 0.22, 0.1);
  return b.build();
}

/** The rental hatchback. The player sits inside (the driver is drawn on the right, as in India). */
function smallCarBody() {
  const b = new PartBuilder();
  b.box(1.6, 0.54, 3.5, FIXED, '#f2f2f0', [0, 0.58, 0]);
  b.box(1.42, 0.52, 1.9, FIXED, '#11a58a', [0, 1.1, -0.25]);
  b.box(1.44, 0.34, 1.6, FIXED, '#26323c', [0, 1.1, -0.25]);
  b.box(1.32, 0.46, 0.05, FIXED, '#2c3a46', [0, 1.08, 0.73], [-0.55, 0, 0]);
  b.box(1.32, 0.42, 0.05, FIXED, '#2c3a46', [0, 1.08, -1.22], [0.5, 0, 0]);
  b.box(1.64, 0.16, 0.12, FIXED, '#8d949c', [0, 0.38, 1.76]);
  b.box(1.64, 0.16, 0.12, FIXED, '#8d949c', [0, 0.38, -1.76]);
  b.box(1.62, 0.06, 0.5, FIXED, '#11a58a', [0, 0.86, 1.4]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(b, sx * 0.74, 0.3, sz * 1.12, 0.3, 0.2);
  for (const sx of [-1, 1]) {
    b.box(0.3, 0.12, 0.04, FIXED, '#fff6d0', [sx * 0.52, 0.68, 1.76]);
    b.box(0.28, 0.12, 0.04, FIXED, '#ff2a1a', [sx * 0.58, 0.7, -1.76]);
    b.box(0.04, 0.1, 0.16, FIXED, '#26323c', [sx * 0.84, 1.02, 0.55]);
  }
  b.box(0.5, 0.1, 0.02, FIXED, '#f4d03f', [0, 0.46, 1.83]);
  b.box(0.5, 0.1, 0.02, FIXED, '#f4d03f', [0, 0.46, -1.83]);
  // a big L plate on the back window: learners welcome in Sajag city
  b.box(0.22, 0.22, 0.02, FIXED, '#fff', [0.35, 1.12, -1.27], [0.5, 0, 0]);
  b.box(0.04, 0.15, 0.025, FIXED, '#d32f2f', [0.31, 1.13, -1.28], [0.5, 0, 0]);
  b.box(0.09, 0.04, 0.025, FIXED, '#d32f2f', [0.34, 1.07, -1.25], [0.5, 0, 0]);
  return b.build();
}
