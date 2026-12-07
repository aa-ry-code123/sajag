// Low-level helpers for building the procedural world: materials, walls with doorways, furniture.
import * as THREE from 'three';

export interface AABB { minX: number; maxX: number; minZ: number; maxZ: number; maxY?: number }
/** A walkable slope or raised floor: height runs linearly from y0 at z0 to y1 at z1 (along x when axis is 'x'). */
export interface Ramp { minX: number; maxX: number; minZ: number; maxZ: number; axis: 'x' | 'z'; a0: number; a1: number; y0: number; y1: number }

export class WorldKit {
  readonly root = new THREE.Group();
  readonly colliders: AABB[] = [];
  /** Stairs, ramps and raised decks the player can walk up onto (e.g. the station footbridge). */
  readonly ramps: Ramp[] = [];
  /** Wall meshes that fade when they hide the player from the camera. */
  readonly fadeables: THREE.Mesh[] = [];
  readonly shadowCasters: THREE.Object3D[] = [];
  /** Indoor furniture that fades when it sits between the camera and the player (filled by optimize()). */
  readonly occluders: THREE.Mesh[] = [];
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  quality: 'low' | 'medium' | 'high' = 'high';
  /** Inventory of named 3D models placed in the world (name → category, instance count, optional sample). */
  readonly models = new Map<string, { category: string; count: number; sample: THREE.Group | null }>();
  /** When true, a copy of the first instance of every model is kept (used by the dev model gallery). */
  captureSamples = false;
  private instSeq = 0;

  /** Build one named model with `fn`; everything it adds to the root is counted as one instance of `name`. */
  model<T>(name: string, category: string, fn: () => T): T {
    const before = this.root.children.length;
    const out = fn();
    // Tag the meshes of this instance so optimize() can merge its indoor parts into one occluder.
    const inst = ++this.instSeq;
    for (const c of this.root.children.slice(before)) c.traverse((o) => { if (o.userData.inst === undefined) o.userData.inst = inst; });
    const e = this.models.get(name) ?? { category, count: 0, sample: null };
    e.count++;
    if (!e.sample && this.captureSamples) {
      const g = new THREE.Group();
      for (const c of this.root.children.slice(before)) g.add(c.clone(true));
      e.sample = g;
    }
    this.models.set(name, e);
    return out;
  }

  mat(color: string, opts: { rough?: number; metal?: number; emissive?: string; emissiveIntensity?: number; transparent?: boolean; opacity?: number } = {}) {
    const key = color + JSON.stringify(opts);
    let m = this.mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: opts.rough ?? 0.8,
        metalness: opts.metal ?? 0,
        emissive: opts.emissive ? new THREE.Color(opts.emissive) : undefined,
        emissiveIntensity: opts.emissiveIntensity ?? 1,
        transparent: opts.transparent,
        opacity: opts.opacity ?? 1,
      });
      this.mats.set(key, m);
    }
    return m;
  }

  /** Box from min corner to max corner. */
  box(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, material: THREE.Material, opts: { collide?: boolean; shadow?: boolean; parent?: THREE.Object3D; fade?: boolean } = {}) {
    const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1), d = Math.abs(z2 - z1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    m.castShadow = opts.shadow ?? true;
    m.receiveShadow = true;
    (opts.parent ?? this.root).add(m);
    if (opts.collide) this.colliders.push({ minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2), maxY: Math.max(y1, y2) });
    if (opts.fade) {
      m.userData.baseMat = material;
      m.userData.box = { minX: Math.min(x1, x2), maxX: Math.max(x1, x2), minZ: Math.min(z1, z2), maxZ: Math.max(z1, z2) };
      this.fadeables.push(m);
    }
    return m;
  }

  /** Make any mesh (e.g. a sign) fade with the walls it is mounted on. */
  fadeWithWall(m: THREE.Mesh, box: AABB) {
    m.userData.baseMat = m.material;
    m.userData.box = box;
    this.fadeables.push(m);
  }

  cyl(x: number, y: number, z: number, rTop: number, rBot: number, h: number, material: THREE.Material, seg = 16, parent?: THREE.Object3D) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent ?? this.root).add(m);
    return m;
  }

  sphere(x: number, y: number, z: number, r: number, material: THREE.Material, parent?: THREE.Object3D) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    (parent ?? this.root).add(m);
    return m;
  }

  collide(minX: number, minZ: number, maxX: number, maxZ: number) {
    this.colliders.push({ minX, maxX, minZ, maxZ });
  }

  /**
   * Axis-aligned wall from (x1,z1) to (x2,z2) with doorway gaps.
   * doors: positions along the wall measured from the start point, and widths.
   */
  wall(x1: number, z1: number, x2: number, z2: number, h: number, material: THREE.Material, doors: { at: number; w: number; h?: number }[] = [], thick = 0.2) {
    const horizontal = Math.abs(z2 - z1) < 1e-6;
    const len = horizontal ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const sx = Math.min(x1, x2), sz = Math.min(z1, z2);
    const sorted = [...doors].sort((a, b) => a.at - b.at);
    let cursor = 0;
    const seg = (a: number, b: number, y1 = 0, y2 = h, collide = true) => {
      if (b - a < 0.01) return;
      const m = horizontal
        ? this.box(sx + a, y1, sz - thick / 2, sx + b, y2, sz + thick / 2, material, { collide, fade: true })
        : this.box(sx - thick / 2, y1, sz + a, sx + thick / 2, y2, sz + b, material, { collide, fade: true });
      m.userData.wall = true;
    };
    for (const d of sorted) {
      const a = d.at - d.w / 2, b = d.at + d.w / 2;
      seg(cursor, a);
      seg(a, b, d.h ?? 2.3, h, false); // lintel
      cursor = b;
    }
    seg(cursor, len);
  }

  /** Floor slab. */
  floor(x1: number, z1: number, x2: number, z2: number, material: THREE.Material, y = 0.02) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.abs(x2 - x1), Math.abs(z2 - z1)), material);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    m.receiveShadow = true;
    this.root.add(m);
    return m;
  }

  /** A roof that hides while the player is inside the footprint. */
  roof(x1: number, z1: number, x2: number, z2: number, y: number, material: THREE.Material, overhang = 0.5) {
    const g = new THREE.Group();
    this.box(x1 - overhang, y, z1 - overhang, x2 + overhang, y + 0.3, z2 + overhang, material, { parent: g });
    this.root.add(g);
    g.userData.footprint = { minX: x1, maxX: x2, minZ: z1, maxZ: z2 };
    return g;
  }

  text(text: string, opts: { size?: number; color?: string; bg?: string; font?: string; width?: number; height?: number } = {}) {
    const w = opts.width ?? 512, h = opts.height ?? 128;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    if (opts.bg) { g.fillStyle = opts.bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = opts.color ?? '#fff';
    g.font = opts.font ?? `700 ${Math.round(h * 0.5)}px "Baloo 2", system-ui, sans-serif`;
    if (!opts.font) {
      // Shrink the text until it fits inside the sign with a small margin.
      const fit = (w * 0.9) / Math.max(1, g.measureText(text).width);
      if (fit < 1) g.font = `700 ${Math.floor(h * 0.5 * fit)}px "Baloo 2", system-ui, sans-serif`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const size = opts.size ?? 2;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, (size * h) / w), new THREE.MeshBasicMaterial({ map: tex, transparent: !opts.bg }));
    return mesh;
  }
}

/** Procedural canvas textures (tiles, wood, grass) so the build needs no image files. */
export function canvasTexture(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 256, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function tileTexture(a: string, b: string, n = 4) {
  return canvasTexture((g, s) => {
    const step = s / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? a : b;
      g.fillRect(i * step, j * step, step, step);
    }
    g.strokeStyle = 'rgba(0,0,0,0.12)';
    g.lineWidth = 2;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, s); g.stroke(); g.beginPath(); g.moveTo(0, i * step); g.lineTo(s, i * step); g.stroke(); }
  });
}

export function woodTexture(base: string) {
  return canvasTexture((g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `rgba(0,0,0,${0.04 + (i % 3) * 0.03})`;
      g.fillRect(0, (i * s) / 8, s, 2);
      for (let k = 0; k < 30; k++) {
        g.fillStyle = 'rgba(60,30,10,0.06)';
        g.fillRect(Math.random() * s, (i * s) / 8 + Math.random() * (s / 8), 20 + Math.random() * 60, 1);
      }
    }
  });
}

export function noiseTexture(base: string, speck: string, density = 4000, size = 256) {
  return canvasTexture((g, s) => {
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    g.fillStyle = speck;
    for (let i = 0; i < density; i++) {
      const r = Math.random() * 1.6;
      g.globalAlpha = Math.random() * 0.5;
      g.fillRect(Math.random() * s, Math.random() * s, r, r * 2);
    }
    g.globalAlpha = 1;
  }, size);
}
