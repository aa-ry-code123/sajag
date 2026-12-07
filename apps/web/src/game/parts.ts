// Shared helpers for crowds and traffic: geometry built from simple shapes with per-vertex "palette slots",
// drawn with one InstancedMesh per part, so a whole crowd or a whole street of traffic costs a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Palette slots. C0..C3 take a per-instance colour; FIXED uses the baked vertex colour; GLOW is FIXED and lights up at night. */
export const SLOT = { C0: 0, C1: 1, C2: 2, C3: 3, FIXED: 4, GLOW: 5 } as const;

type V3 = [number, number, number];

/** Collects transformed primitive geometries, each tagged with a slot and a colour, and merges them. */
export class PartBuilder {
  private geos: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  add(g: THREE.BufferGeometry, slot: number, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    this.q.setFromEuler(this.e.set(r[0], r[1], r[2]));
    this.m.compose(new THREE.Vector3(...p), this.q, new THREE.Vector3(...s));
    const geo = g.index ? g.toNonIndexed() : g.clone();
    geo.applyMatrix4(this.m);
    for (const a of Object.keys(geo.attributes)) if (a !== 'position' && a !== 'normal') geo.deleteAttribute(a);
    const n = geo.attributes.position.count;
    const c = new THREE.Color(color);
    const col = new Float32Array(n * 3), sl = new Float32Array(n);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; sl[i] = slot; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('slot', new THREE.BufferAttribute(sl, 1));
    this.geos.push(geo);
    g.dispose();
    return this;
  }
  box(w: number, h: number, d: number, slot: number, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) {
    return this.add(new THREE.BoxGeometry(w, h, d), slot, color, p, r);
  }
  cyl(rt: number, rb: number, h: number, seg: number, slot: number, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), slot, color, p, r, s);
  }
  sphere(rad: number, ws: number, hs: number, slot: number, color: string, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    return this.add(new THREE.SphereGeometry(rad, ws, hs), slot, color, p, [0, 0, 0], s);
  }
  capsule(rad: number, len: number, slot: number, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], seg = 7) {
    return this.add(new THREE.CapsuleGeometry(rad, len, 3, seg), slot, color, p, r, s);
  }
  build() {
    const g = mergeGeometries(this.geos, false)!;
    for (const x of this.geos) x.dispose();
    this.geos = [];
    g.computeBoundingSphere();
    return g;
  }
}

/** Shared night factor (0 day .. 1 night) for glowing lamps on vehicles. */
export const nightUniform = { value: 0 };

const slotMats = new Map<string, THREE.MeshStandardMaterial>();
/** Material that reads instance colours by slot. One per roughness value. */
export function slotMaterial(rough = 0.7, metal = 0) {
  const key = rough + ':' + metal;
  let m = slotMats.get(key);
  if (m) return m;
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = nightUniform;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float slot;\nattribute vec3 iC0;\nattribute vec3 iC1;\nattribute vec3 iC2;\nattribute vec3 iC3;\nvarying float vGlow;')
      .replace('#include <color_vertex>', [
        '#include <color_vertex>',
        'vec3 pc = color.xyz;',
        'if (slot < 0.5) pc = iC0; else if (slot < 1.5) pc = iC1; else if (slot < 2.5) pc = iC2; else if (slot < 3.5) pc = iC3;',
        'vColor.xyz = pc;',
        'vGlow = slot > 4.5 ? 1.0 : 0.0;',
      ].join('\n'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uNight * 2.5;');
  };
  m.customProgramCacheKey = () => 'sajag-slot';
  slotMats.set(key, m);
  return m;
}

/** One instanced part (e.g. "all left arms" or "all autos"), with four per-instance palette colours. */
export class InstPart {
  readonly mesh: THREE.InstancedMesh;
  private cols: THREE.InstancedBufferAttribute[] = [];
  count = 0;
  private colorsDirty = false;

  constructor(geo: THREE.BufferGeometry, readonly cap: number, material: THREE.Material, shadow: boolean) {
    const g = geo.clone();
    for (let i = 0; i < 4; i++) {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iC' + i, a);
      this.cols.push(a);
    }
    this.mesh = new THREE.InstancedMesh(g, material, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = false;
  }
  /** Start a new frame of instances (count = 0). */
  reset() { this.count = 0; }
  /** Add one instance; returns its index or -1 when full. */
  push(m: THREE.Matrix4, colors?: readonly THREE.Color[]) {
    if (this.count >= this.cap) return -1;
    const i = this.count++;
    this.mesh.setMatrixAt(i, m);
    if (colors) this.setColors(i, colors);
    return i;
  }
  setMatrix(i: number, m: THREE.Matrix4) { this.mesh.setMatrixAt(i, m); }
  setColors(i: number, colors: readonly THREE.Color[]) {
    for (let k = 0; k < 4; k++) {
      const c = colors[k] ?? colors[0];
      const arr = this.cols[k].array as Float32Array;
      if (arr[i * 3] !== c.r || arr[i * 3 + 1] !== c.g || arr[i * 3 + 2] !== c.b) {
        arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
        this.colorsDirty = true;
      }
    }
  }
  commit() {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.colorsDirty) { for (const c of this.cols) c.needsUpdate = true; this.colorsDirty = false; }
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); }
}

/** Deterministic hash in [0, 1) for stable per-seat / per-agent choices. */
export function hash01(n: number) {
  let x = (n | 0) * 374761393 + 668265263;
  x = (x ^ (x >>> 13)) * 1274126177;
  x = x ^ (x >>> 16);
  return ((x >>> 0) % 100000) / 100000;
}
