// Spatial cells for the city. Static geometry is merged per 64 m cell and per material (so frustum and distance
// culling work), small props live in a "detail" layer that is only drawn near the camera, and walls (the kit's
// fadeables, which the camera cuts away one by one) stay individual inside 32 m "fade cells" near the camera and
// are swapped for one merged copy per fade cell further away. Repeated things (trees, lamps, poles) are instanced.
import * as THREE from 'three';
import type { AABB, WorldKit } from '../builders';

export type Quality = 'low' | 'medium' | 'high';
export type Layer = 'static' | 'detail';
/** A plain colour (merged with vertex colours), a colour with roughness/metalness, or a real material. */
export type Paint = string | { c: string; r?: number; m?: number } | THREE.Material;

const BIG = 64, SMALL = 32;
const DIST: Record<Quality, { cull: number; detail: number; signs: number; near: number }> = {
  low: { cull: 235, detail: 75, signs: 95, near: 24 },
  medium: { cull: 400, detail: 120, signs: 150, near: 24 },
  high: { cull: 700, detail: 190, signs: 240, near: 26 },
};

interface Bucket { mat: THREE.Material; plain: boolean; pos: number[]; nor: number[]; uv: number[]; col: number[]; cast: boolean }
interface Cell { group: THREE.Group; stat: THREE.Group; detail: THREE.Group; signs: THREE.Group; box: THREE.Box3 }
interface FCell { near: THREE.Group; far: THREE.Group; box: THREE.Box3 }
export interface Proto { geo: THREE.BufferGeometry; mat: THREE.Material; shadow?: boolean }

const colorCache = new Map<string, THREE.Color>();
const col = (hex: string) => { let c = colorCache.get(hex); if (!c) { c = new THREE.Color(hex); colorCache.set(hex, c); } return c; };

export class Cells {
  readonly cells = new Map<string, Cell>();
  readonly fcells = new Map<string, FCell>();
  private buckets = new Map<string, Bucket>();
  private plainMats = new Map<string, THREE.MeshStandardMaterial>();
  private matIds = new Map<THREE.Material, number>();
  private inst = new Map<string, { proto: Proto; mats: THREE.Matrix4[]; cell: string }>();
  readonly root = new THREE.Group();
  readonly dist: { cull: number; detail: number; signs: number; near: number };
  /** Additive light-pool meshes (one per cell), toggled by the night hook. */
  readonly pools: THREE.Mesh[] = [];

  constructor(readonly quality: Quality) {
    this.dist = DIST[quality];
    this.root.name = 'cells';
  }

  // ------------------------------------------------------------------ cells
  /** Triangles written so far (merged buckets + instances), for build statistics. */
  tris() { let n = 0; for (const b of this.buckets.values()) n += b.pos.length / 9; for (const e of this.inst.values()) n += (e.proto.geo.index ? e.proto.geo.index.count : e.proto.geo.attributes.position.count) / 3 * e.mats.length; return Math.round(n); }
  private key(x: number, z: number, s = BIG) { return `${Math.floor(x / s)},${Math.floor(z / s)}`; }
  cell(x: number, z: number): Cell {
    const k = this.key(x, z);
    let c = this.cells.get(k);
    if (!c) {
      const group = new THREE.Group(), stat = new THREE.Group(), detail = new THREE.Group(), signs = new THREE.Group();
      group.name = 'cell ' + k; group.add(stat, detail, signs);
      c = { group, stat, detail, signs, box: new THREE.Box3() };
      this.cells.set(k, c); this.root.add(group);
    }
    return c;
  }
  fcell(x: number, z: number): FCell {
    const k = this.key(x, z, SMALL);
    let f = this.fcells.get(k);
    if (!f) {
      const near = new THREE.Group(), far = new THREE.Group();
      near.name = 'near ' + k; far.name = 'far ' + k;
      f = { near, far, box: new THREE.Box3() };
      this.fcells.set(k, f);
      this.cell(x, z).group.add(near, far);
    }
    return f;
  }

  plainMat(rough = 0.8, metal = 0) {
    if (this.quality === 'low') { rough = metal > 0.5 ? 0.5 : 0.8; metal = metal > 0.5 ? 0.5 : 0; } // fewer material buckets per cell
    const key = `${Math.round(rough * 4)}:${Math.round(metal * 2)}`;
    let pm = this.plainMats.get(key);
    if (!pm) { pm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: Math.round(rough * 4) / 4, metalness: Math.round(metal * 2) / 2 }); this.plainMats.set(key, pm); }
    return pm;
  }
  /** Material usable for vertex-colour merging, or null (textured, transparent, glowing...). */
  static plainOf(mt: THREE.Material): { c: THREE.Color; r: number; m: number } | null {
    const s = mt as THREE.MeshStandardMaterial;
    if (!s.isMeshStandardMaterial || s.map || s.transparent || s.vertexColors || s.side !== THREE.FrontSide || s.polygonOffset || s.userData.keepMat) return null;
    if (s.emissive && (s.emissive.r + s.emissive.g + s.emissive.b) * s.emissiveIntensity > 0.01) return null;
    return { c: s.color, r: s.roughness, m: s.metalness };
  }
  private bucket(where: string, paint: Paint): { b: Bucket; c: THREE.Color | null } {
    let mat: THREE.Material, c: THREE.Color | null = null;
    if (typeof paint === 'string') { mat = this.plainMat(); c = col(paint); }
    else if (paint instanceof THREE.Material) {
      const p = Cells.plainOf(paint);
      if (p) { mat = this.plainMat(p.r, p.m); c = p.c; } else mat = paint;
    } else { mat = this.plainMat(paint.r ?? 0.8, paint.m ?? 0); c = col(paint.c); }
    if (!this.matIds.has(mat)) this.matIds.set(mat, this.matIds.size);
    const key = where + '|' + this.matIds.get(mat);
    let b = this.buckets.get(key);
    if (!b) { b = { mat, plain: !!c, pos: [], nor: [], uv: [], col: [], cast: false }; this.buckets.set(key, b); }
    return { b, c };
  }
  private where(layer: Layer | 'far', x: number, z: number) {
    if (layer === 'far') return 'F' + this.key(x, z, SMALL);
    return (layer === 'static' ? 'S' : 'D') + this.key(x, z);
  }

  // ------------------------------------------------------------------ fast geometry writers (world space)
  /** Axis-aligned box. uvScale > 0 gives world-scaled UVs (for textured materials). Faces: skip bottom by default. */
  box(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, paint: Paint, layer: Layer = 'static', o: { uv?: number; bottom?: boolean; shadow?: boolean; top?: boolean; only?: 'px' | 'nx' | 'pz' | 'nz' } = {}) {
    if (x1 > x2) [x1, x2] = [x2, x1];
    if (y1 > y2) [y1, y2] = [y2, y1];
    if (z1 > z2) [z1, z2] = [z2, z1];
    const { b, c } = this.bucket(this.where(layer, (x1 + x2) / 2, (z1 + z2) / 2), paint);
    b.cast ||= o.shadow ?? (y2 - y1 > 0.3);
    const s = o.uv ?? 1;
    const f = (p: number[][], n: number[], uvs: number[][]) => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        b.pos.push(p[i][0], p[i][1], p[i][2]); b.nor.push(n[0], n[1], n[2]); b.uv.push(uvs[i][0] * s, uvs[i][1] * s);
        if (c) b.col.push(c.r, c.g, c.b);
      }
    };
    // +x, -x, +y, -y, +z, -z (counter-clockwise seen from outside)
    if (o.only) { // a single outward face (windows and doors flush on a wall)
      if (o.only === 'px') f([[x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2]], [1, 0, 0], [[z2, y1], [z1, y1], [z1, y2], [z2, y2]]);
      else if (o.only === 'nx') f([[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]], [-1, 0, 0], [[z1, y1], [z2, y1], [z2, y2], [z1, y2]]);
      else if (o.only === 'pz') f([[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]], [0, 0, 1], [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
      else f([[x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1]], [0, 0, -1], [[x2, y1], [x1, y1], [x1, y2], [x2, y2]]);
      return;
    }
    f([[x2, y1, z2], [x2, y1, z1], [x2, y2, z1], [x2, y2, z2]], [1, 0, 0], [[z2, y1], [z1, y1], [z1, y2], [z2, y2]]);
    f([[x1, y1, z1], [x1, y1, z2], [x1, y2, z2], [x1, y2, z1]], [-1, 0, 0], [[z1, y1], [z2, y1], [z2, y2], [z1, y2]]);
    if (o.top !== false) f([[x1, y2, z2], [x2, y2, z2], [x2, y2, z1], [x1, y2, z1]], [0, 1, 0], [[x1, z2], [x2, z2], [x2, z1], [x1, z1]]);
    if (o.bottom) f([[x1, y1, z1], [x2, y1, z1], [x2, y1, z2], [x1, y1, z2]], [0, -1, 0], [[x1, z1], [x2, z1], [x2, z2], [x1, z2]]);
    f([[x1, y1, z2], [x2, y1, z2], [x2, y2, z2], [x1, y2, z2]], [0, 0, 1], [[x1, y1], [x2, y1], [x2, y2], [x1, y2]]);
    f([[x2, y1, z1], [x1, y1, z1], [x1, y2, z1], [x2, y2, z1]], [0, 0, -1], [[x2, y1], [x1, y1], [x1, y2], [x2, y2]]);
  }
  /** Horizontal rectangle at height y (world-scaled UVs: 1 unit = uv metres). */
  flat(x1: number, z1: number, x2: number, z2: number, y: number, paint: Paint, layer: Layer = 'static', uv = 1) {
    if (x1 > x2) [x1, x2] = [x2, x1];
    if (z1 > z2) [z1, z2] = [z2, z1];
    this.poly([[x1, z2], [x2, z2], [x2, z1], [x1, z1]], y, paint, layer, uv);
  }
  /** Convex horizontal polygon (counter-clockwise seen from above = listed with +z first) at height y. */
  poly(pts: [number, number][], y: number, paint: Paint, layer: Layer = 'static', uv = 1) {
    let cx = 0, cz = 0; for (const [x, z] of pts) { cx += x; cz += z; }
    const { b, c } = this.bucket(this.where(layer, cx / pts.length, cz / pts.length), paint);
    // orientation: make the normal point up
    let area = 0; for (let i = 0; i < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length]; area += ax * bz - bx * az; }
    const P = area > 0 ? [...pts].reverse() : pts;
    for (let i = 1; i < P.length - 1; i++) for (const q of [P[0], P[i], P[i + 1]]) {
      b.pos.push(q[0], y, q[1]); b.nor.push(0, 1, 0); b.uv.push(q[0] / uv, q[1] / uv);
      if (c) b.col.push(c.r, c.g, c.b);
    }
  }
  /** Any world-space geometry (indexed or not). */
  geo(g: THREE.BufferGeometry, paint: Paint, layer: Layer | 'far' = 'static', at?: [number, number], cast = true) {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!at) { ng.computeBoundingBox(); const bb = ng.boundingBox!; at = [(bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2]; }
    const { b, c } = this.bucket(this.where(layer, at[0], at[1]), paint);
    b.cast ||= cast;
    const p = ng.attributes.position, n = ng.attributes.normal, u = ng.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      b.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) b.nor.push(n.getX(i), n.getY(i), n.getZ(i)); else b.nor.push(0, 1, 0);
      if (u) b.uv.push(u.getX(i), u.getY(i)); else b.uv.push(0, 0);
      if (c) b.col.push(c.r, c.g, c.b);
    }
    if (ng !== g) ng.dispose();
  }
  /** Geometry with its own per-vertex colours (a prototype), placed with a matrix into the plain bucket. */
  stamp(proto: THREE.BufferGeometry, m: THREE.Matrix4, layer: Layer = 'static', rough = 0.8) {
    const e = m.elements, x = e[12], z = e[14];
    const { b } = this.bucket(this.where(layer, x, z), { c: '#ffffff', r: rough });
    b.cast = true;
    const p = proto.attributes.position, n = proto.attributes.normal, cc = proto.attributes.color;
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m); b.pos.push(v.x, v.y, v.z);
      v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(nm).normalize(); b.nor.push(v.x, v.y, v.z);
      b.uv.push(0, 0); b.col.push(cc.getX(i), cc.getY(i), cc.getZ(i));
    }
  }
  /** One instance of a prototype (instanced per 64 m cell). */
  instance(name: string, proto: Proto, x: number, y: number, z: number, rotY = 0, scale = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(scale, scale, scale));
    // vertex-coloured prototypes on the shared plain material are baked into the cell's merged mesh instead:
    // same triangles, but no extra draw call per prototype per cell
    if ((proto.mat as THREE.MeshStandardMaterial).vertexColors && proto.geo.attributes.color) {
      if (!proto.geo.boundingBox) proto.geo.computeBoundingBox();
      const bb = proto.geo.boundingBox!, big = (bb.max.y - bb.min.y) * scale > 2.8 && y < 1;
      this.stamp(proto.geo, m, big ? 'static' : 'detail', (proto.mat as THREE.MeshStandardMaterial).roughness);
      return;
    }
    const ck = this.key(x, z), key = name + '@' + ck;
    let e = this.inst.get(key);
    if (!e) { e = { proto, mats: [], cell: ck }; this.inst.set(key, e); }
    e.mats.push(m);
  }
  /** Put an existing object into a cell layer (keeps its world transform). */
  place(o: THREE.Object3D, layer: 'static' | 'detail' | 'signs' | 'near', x?: number, z?: number) {
    if (x === undefined || z === undefined) { const b = new THREE.Box3().setFromObject(o); x = (b.min.x + b.max.x) / 2; z = (b.min.z + b.max.z) / 2; }
    if (layer === 'near') this.fcell(x, z).near.attach(o);
    else { const c = this.cell(x, z); (layer === 'static' ? c.stat : layer === 'detail' ? c.detail : c.signs).attach(o); }
  }

  // ------------------------------------------------------------------ ingest the kit's loose meshes
  /**
   * Moves every static mesh under kit.root into the cells. Fadeable walls and indoor furniture (occluders) stay
   * individual (near layer) with a merged far copy; roofs are merged within their group; signs stay separate.
   */
  ingest(k: WorldKit, keep: Set<THREE.Object3D>, roofs: THREE.Group[], indoor: AABB[]) {
    const root = k.root;
    root.updateMatrixWorld(true);
    const tmp = new THREE.Box3();
    const roofSet = new Set<THREE.Object3D>(roofs);
    const fadeSet = new Set<THREE.Object3D>(k.fadeables);
    const underKeep = (o: THREE.Object3D) => { let p: THREE.Object3D | null = o; while (p && p !== root) { if (keep.has(p) || p.userData.keep) return true; p = p.parent; } return false; };
    const isIndoor = (b: THREE.Box3) => {
      if (b.max.y - b.min.y < 0.45 || b.max.y < 0.6) return false;
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
      return indoor.some((f) => cx > f.minX && cx < f.maxX && cz > f.minZ && cz < f.maxZ);
    };
    const inFoot = (x: number, z: number) => indoor.some((f) => x > f.minX && x < f.maxX && z > f.minZ && z < f.maxZ);
    // 1. roofs: merge each roof's meshes per material inside the roof group, then file the group into its cell.
    for (const r of roofs) {
      const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
      const rm: THREE.Mesh[] = [];
      r.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || Array.isArray(m.material) || m.userData.dynamic) return;
        const g = prep(m); if (!g) return;
        let mat = m.material as THREE.Material;
        const pk = Cells.plainOf(mat);
        if (pk) { // plain colours of one roof share a vertex-coloured material
          const n = g.attributes.position.count, arr = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) { arr[i * 3] = pk.c.r; arr[i * 3 + 1] = pk.c.g; arr[i * 3 + 2] = pk.c.b; }
          g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); mat = this.plainMat(pk.r, pk.m);
        }
        const l = byMat.get(mat) ?? []; l.push(g); byMat.set(mat, l); rm.push(m);
      });
      for (const m of rm) m.parent?.remove(m);
      for (const [mat, gs] of byMat) { const mm = new THREE.Mesh(concat(gs), mat); mm.castShadow = true; mm.receiveShadow = true; r.add(mm); }
      r.position.set(0, 0, 0); r.rotation.set(0, 0, 0); r.scale.set(1, 1, 1);
      const f = r.userData.footprint as AABB;
      this.cell((f.minX + f.maxX) / 2, (f.minZ + f.maxZ) / 2).stat.add(r);
    }
    // 2. instance boxes (a piece of furniture is handled as a whole)
    const instBox = new Map<number, THREE.Box3>();
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || o === root) return;
      let p: THREE.Object3D | null = m; let skip = false;
      while (p && p !== root) { if (roofSet.has(p) || p === this.root) { skip = true; break; } p = p.parent; }
      if (skip || underKeep(m)) return;
      meshes.push(m);
      if (m.userData.inst !== undefined && !fadeSet.has(m) && !m.userData.dynamic) {
        const b = instBox.get(m.userData.inst) ?? new THREE.Box3();
        instBox.set(m.userData.inst, b.union(tmp.setFromObject(m)));
      }
    });
    const occBuckets = new Map<string, { geos: THREE.BufferGeometry[]; mat: THREE.Material; occ: THREE.Box3; cast: boolean }>();
    const lowFar = this.quality === 'low';
    for (const m of meshes) {
      const mat = m.material as THREE.Material;
      const own = new THREE.Box3().setFromObject(m);
      const cx = (own.min.x + own.max.x) / 2, cz = (own.min.z + own.max.z) / 2;
      if (Array.isArray(m.material)) { this.place(m, 'static', cx, cz); continue; }
      if (fadeSet.has(m)) {
        // walls and wall decorations: individual near the camera; merged copy far away (signs stay separate)
        const mp = (mat as THREE.MeshStandardMaterial).map;
        if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial || (mp && mp.wrapS !== THREE.RepeatWrapping)) { this.place(m, 'signs', cx, cz); continue; }
        const g = prep(m);
        if (g) this.geo(g, mat, 'far', [cx, cz], m.castShadow);
        this.place(m, 'near', cx, cz);
        continue;
      }
      if (m.userData.dynamic) { this.place(m, inFoot(cx, cz) ? 'near' : 'static', cx, cz); continue; }
      if ((mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) { this.place(m, 'signs', cx, cz); continue; }
      const ib = m.userData.inst !== undefined ? instBox.get(m.userData.inst) ?? null : null;
      const box = ib ?? own;
      let occ: THREE.Box3 | null = isIndoor(box) ? box : null;
      if (occ && ib && own.max.y - own.min.y < 0.5 && Math.max(own.max.x - own.min.x, own.max.z - own.min.z) < 0.7) occ = null;
      const bx = (box.min.x + box.max.x) / 2, bz = (box.min.z + box.max.z) / 2;
      const g = prep(m);
      if (!g) { m.parent?.remove(m); continue; }
      if (occ) {
        if (!lowFar) this.geo(g.clone(), mat, 'far', [bx, bz], false);
        const key = (ib ? 'i' + m.userData.inst : 'm' + m.id) + ':' + mat.uuid;
        const ob = occBuckets.get(key) ?? { geos: [], mat, occ: occ.clone(), cast: false };
        ob.geos.push(g); ob.cast ||= m.castShadow; occBuckets.set(key, ob);
        m.parent?.remove(m);
        continue;
      }
      const small = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) < 2.6 && box.max.y < 2.7;
      const indoorThing = inFoot(bx, bz);
      this.geo(g, mat, small || (indoorThing && box.max.y - box.min.y < 0.5) ? 'detail' : 'static', [bx, bz], m.castShadow);
      m.parent?.remove(m);
    }
    for (const { geos, mat, occ, cast } of occBuckets.values()) {
      const mesh = new THREE.Mesh(concat(geos), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true;
      mesh.userData.occBox = occ;
      k.occluders.push(mesh);
      this.fcell((occ.min.x + occ.max.x) / 2, (occ.min.z + occ.max.z) / 2).near.add(mesh);
    }
    // remove now-empty groups left behind under the root
    for (const c of [...root.children]) if (c !== this.root && !c.userData.keep && !keep.has(c) && countMeshes(c) === 0) root.remove(c);
  }

  // ------------------------------------------------------------------ build the merged meshes
  finalize(parent: THREE.Object3D) {
    for (const [key, b] of this.buckets) {
      if (!b.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      if (b.plain) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.computeBoundingBox(); g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, b.mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = true;
      const where = key.split('|')[0], kind = where[0], ck = where.slice(1);
      const [ix, iz] = ck.split(',').map(Number);
      if (kind === 'F') { const s = SMALL; this.fcell((ix + 0.5) * s, (iz + 0.5) * s).far.add(mesh); }
      else { const c = this.cell((ix + 0.5) * BIG, (iz + 0.5) * BIG); (kind === 'S' ? c.stat : c.detail).add(mesh); }
      b.pos = b.nor = b.uv = b.col = [];
    }
    this.buckets.clear();
    for (const { proto, mats, cell } of this.inst.values()) {
      const im = new THREE.InstancedMesh(proto.geo, proto.mat, mats.length);
      mats.forEach((m, i) => im.setMatrixAt(i, m));
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingBox(); im.computeBoundingSphere();
      im.castShadow = proto.shadow ?? true; im.receiveShadow = true;
      const [ix, iz] = cell.split(',').map(Number);
      this.cell((ix + 0.5) * BIG, (iz + 0.5) * BIG).stat.add(im);
    }
    this.inst.clear();
    // bounds per cell (for distance tests)
    this.root.updateMatrixWorld(true);
    for (const c of this.cells.values()) { c.box.makeEmpty(); c.box.expandByObject(c.group); if (c.box.isEmpty()) c.box.set(new THREE.Vector3(), new THREE.Vector3()); }
    for (const f of this.fcells.values()) { f.box.makeEmpty(); f.box.expandByObject(f.near); f.box.expandByObject(f.far); }
    parent.add(this.root);
    // Distance culling runs from a tiny always-drawn helper (one frame late, which is invisible).
    const hook = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, -50, 0, 0, -50, 0, 0, -50, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    hook.frustumCulled = false; hook.name = 'cell-culler';
    hook.onBeforeRender = (_r, _s, cam) => this.update(cam);
    parent.add(hook);
  }

  private lastCam = new THREE.Vector3(1e9, 0, 0);
  /** Show/hide cells and layers by their distance from the camera. */
  update(cam: THREE.Camera) {
    const p = cam.position;
    if (p.distanceToSquared(this.lastCam) < 0.25) return;
    this.lastCam.copy(p);
    const d2 = (b: THREE.Box3) => { const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z); return Math.hypot(dx, dz); };
    const D = this.dist;
    for (const c of this.cells.values()) {
      const d = d2(c.box);
      c.group.visible = d < D.cull;
      c.detail.visible = d < D.detail;
      c.signs.visible = d < D.signs;
    }
    for (const f of this.fcells.values()) {
      const near = d2(f.box) < D.near;
      f.near.visible = near; f.far.visible = !near;
    }
  }
}

function countMeshes(o: THREE.Object3D) { let n = 0; o.traverse((c) => { if ((c as THREE.Mesh).isMesh) n++; }); return n; }

/** World-space, non-indexed copy with only position/normal/uv. */
export function prep(m: THREE.Mesh) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
  g.applyMatrix4(m.matrixWorld);
  for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/** Concatenate non-indexed geometries with position/normal/uv. */
export function concat(gs: THREE.BufferGeometry[]) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of gs) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    uv.set(g.attributes.uv.array as Float32Array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (gs.length && gs.every((g) => g.attributes.color)) {
    const col = new Float32Array(n * 3); let q = 0;
    for (const g of gs) { col.set(g.attributes.color.array as Float32Array, q * 3); q += g.attributes.position.count; }
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return out;
}
