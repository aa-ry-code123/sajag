// Low-poly prototype geometries with baked vertex colours, for instancing/stamping across the city
// (trees, street lights, electric poles, parked scooters, cows, plastic stools, kites, bunting).
import * as THREE from 'three';

type Part = [THREE.BufferGeometry, string];

/** Merge parts into one non-indexed geometry with a per-vertex colour attribute. */
export function bake(parts: Part[]) {
  const geos = parts.map(([g, c]) => {
    const ng = g.index ? g.toNonIndexed() : g;
    for (const a of Object.keys(ng.attributes)) if (a !== 'position' && a !== 'normal') ng.deleteAttribute(a);
    if (!ng.attributes.normal) ng.computeVertexNormals();
    const cc = new THREE.Color(c), n = ng.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = cc.r; arr[i * 3 + 1] = cc.g; arr[i * 3 + 2] = cc.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return ng;
  });
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [a, s] of [['position', 3], ['normal', 3], ['color', 3]] as const) {
    const arr = new Float32Array(n * s); let o = 0;
    for (const g of geos) { arr.set(g.attributes[a].array as Float32Array, o); o += g.attributes[a].array.length; }
    out.setAttribute(a, new THREE.BufferAttribute(arr, s));
  }
  // dummy uv so prototypes can be stamped into merged buckets
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  out.computeBoundingSphere();
  return out;
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(x, y + h / 2, z);
const ico = (r: number, d: number, x: number, y: number, z: number, sy = 1) => new THREE.IcosahedronGeometry(r, d).scale(1, sy, 1).translate(x, y, z);

/** Neem / peepal style tree, ~6 m tall at scale 1. */
export function treeProto(variant: number, low: boolean) {
  const d = low ? 0 : 1, seg = low ? 5 : 7;
  const leaf = ['#4e8f3a', '#3f7f35', '#5a9a42', '#2f6b2b'][variant % 4], leaf2 = ['#2f6b2b', '#4e8f3a', '#3a7a32', '#4a8a3c'][variant % 4];
  const parts: Part[] = [[cyl(0.14, 0.26, 2.6, seg), '#5b3b26']];
  if (variant % 2 === 0) { // neem: wide round crown
    parts.push([ico(1.7, d, 0, 3.4, 0, 0.8), leaf], [ico(1.15, d, 0.9, 3.9, -0.3), leaf2], [ico(1.1, d, -0.85, 3.7, 0.45), leaf2]);
    if (!low) parts.push([ico(0.9, d, 0.1, 4.5, 0.2), leaf], [ico(0.8, d, -0.3, 3.2, -0.9), leaf2]);
  } else { // peepal: taller, layered
    parts.push([ico(1.45, d, 0, 3.6, 0, 1.1), leaf], [ico(1.1, d, 0.2, 4.9, 0.1), leaf2], [ico(0.95, d, -0.8, 3.3, 0.6), leaf]);
    if (!low) parts.push([ico(0.7, d, 0.6, 5.6, -0.2), leaf2]);
  }
  return bake(parts);
}

/** Palm (for the garden and palace). */
export function palmProto(low: boolean) {
  const parts: Part[] = [[cyl(0.13, 0.2, 5.5, low ? 5 : 7), '#7a5a3a']];
  const n = low ? 6 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const g = new THREE.BoxGeometry(2.6, 0.05, 0.45).translate(1.3, 0, 0).rotateZ(-0.45).rotateY(a).translate(0, 5.5, 0);
    parts.push([g, i % 2 ? '#3f8f3a' : '#4e9f42']);
  }
  return bake(parts);
}

export function bushProto(low: boolean) {
  const d = low ? 0 : 1;
  return bake([[ico(0.7, d, 0, 0.55, 0, 0.8), '#4e8f3a'], [ico(0.5, d, 0.45, 0.5, 0.2), '#2f6b2b'], [ico(0.45, d, -0.4, 0.45, -0.2), '#5a9a42']]);
}

/** Street light without its lamp (the lamp is a separate glowing prototype). Arm points to local +z. */
export function lampPostProto() {
  return bake([
    [cyl(0.2, 0.24, 0.35, 6), '#b9b2a5'],
    [cyl(0.06, 0.1, 5.2, 6, 0, 0.35), '#2a2d33'],
    [box(0.08, 0.08, 1.3, 0, 5.3, 0.6), '#2a2d33'],
    [box(0.44, 0.16, 0.6, 0, 5.2, 1.2), '#2a2d33'],
  ]);
}
export function lampHeadProto() {
  const g = new THREE.BoxGeometry(0.36, 0.04, 0.48).translate(0, 5.18, 1.2);
  g.deleteAttribute('uv');
  return g;
}

/** Concrete electric pole with a cross arm and insulators (wires are added separately). */
export function polePrototype() {
  return bake([
    [box(0.22, 7.5, 0.22), '#a7a29a'],
    [box(1.6, 0.12, 0.12, 0, 6.9), '#6a6a6a'],
    [box(0.1, 0.16, 0.1, -0.7, 7.02), '#e8e2d0'], [box(0.1, 0.16, 0.1, 0.7, 7.02), '#e8e2d0'], [box(0.1, 0.2, 0.1, 0, 7.5), '#e8e2d0'],
    [box(0.4, 0.5, 0.3, 0, 5.2, 0.2), '#6f7a80'], // transformer box
  ]);
}

/** Parked scooter, length along local x. */
export function scooterProto(color: string) {
  const w = (x: number) => new THREE.CylinderGeometry(0.22, 0.22, 0.1, 8).rotateX(Math.PI / 2).translate(x, 0.22, 0);
  return bake([
    [w(-0.6), '#222226'], [w(0.6), '#222226'],
    [box(1.2, 0.25, 0.42, -0.05, 0.3), color], [box(0.5, 0.12, 0.34, -0.25, 0.6), '#2a2a2a'],
    [box(0.18, 0.6, 0.36, 0.55, 0.35), color], [box(0.06, 0.06, 0.6, 0.62, 1.0), '#333'],
    [box(0.1, 0.1, 0.1, 0.68, 0.85), '#f4f1d0'],
  ]);
}

/** Cow (sitting or standing), length along local x. */
export function cowProto(white: boolean) {
  const c = white ? '#f1ede4' : '#8a6a4a', d = white ? '#d8d0c2' : '#6b4f36';
  const parts: Part[] = [[box(1.6, 0.75, 0.6, 0, 0.7), c], [box(0.5, 0.42, 0.36, 0.95, 1.1), c], [box(0.2, 0.2, 0.3, 1.25, 1.05), d],
    [box(0.04, 0.25, 0.04, 0.95, 1.5, 0.14), '#d9c7a0'], [box(0.04, 0.25, 0.04, 0.95, 1.5, -0.14), '#d9c7a0'], [box(0.35, 0.3, 0.62, 0.4, 1.4), '#b5352a']];
  for (const [x, z] of [[-0.6, -0.2], [-0.6, 0.2], [0.6, -0.2], [0.6, 0.2]]) parts.push([box(0.13, 0.7, 0.13, x, 0, z), d]);
  parts.push([box(0.06, 0.6, 0.06, -0.83, 0.55), d]);
  return bake(parts);
}

/** Plastic stool (food street). */
export function stoolProto(color: string) {
  return bake([[cyl(0.2, 0.17, 0.05, 8, 0, 0.42), color], [cyl(0.15, 0.2, 0.42, 8), color]]);
}

/** Diamond kite with tail (hangs on strings / sits in the sky). */
export function kiteProto(color: string, color2: string) {
  const s = new THREE.Shape(); s.moveTo(0, 0.5); s.lineTo(0.38, 0); s.lineTo(0, -0.5); s.lineTo(-0.38, 0); s.closePath();
  const g = new THREE.ShapeGeometry(s); const g2 = g.clone().rotateY(Math.PI);
  const half = new THREE.Shape(); half.moveTo(0, 0.5); half.lineTo(0.38, 0); half.lineTo(0, -0.5); half.closePath();
  const h1 = new THREE.ShapeGeometry(half).translate(0, 0, 0.005), h2 = h1.clone().rotateY(Math.PI);
  return bake([[g, color], [g2, color], [h1, color2], [h2, color2], [box(0.04, 0.5, 0.01, 0, -0.95), color2]]);
}

/** Small triangular pennant for bunting (hangs down from y=0). */
export function pennantProto(color: string) {
  const s = new THREE.Shape(); s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0, -0.38); s.closePath();
  const g = new THREE.ShapeGeometry(s); const g2 = g.clone().rotateY(Math.PI);
  return bake([[g, color], [g2, color]]);
}

/** Traffic signal on a pole; the lamps face local +z. */
export function signalProto() {
  return bake([
    [cyl(0.07, 0.08, 3.2, 6), '#2a2d33'], [box(0.36, 1.0, 0.3, 0, 3.1), '#1c1c20'],
    [box(0.2, 0.2, 0.04, 0, 3.85, 0.16), '#ff3b30'], [box(0.2, 0.2, 0.04, 0, 3.55, 0.16), '#ffb000'], [box(0.2, 0.2, 0.04, 0, 3.25, 0.16), '#3bd16f'],
    [box(0.5, 0.12, 0.06, 0, 2.6, 0.02), '#f2f2f2'],
  ]);
}

/** Bollard / low post. */
export function bollardProto() { return bake([[cyl(0.1, 0.12, 0.8, 6), '#e8e2d0'], [cyl(0.105, 0.105, 0.12, 6, 0, 0.55), '#cc3b30']]); }
