// Detailed props for the town. Every model is built in local coordinates (origin on the floor at its
// centre, front facing +z) inside a Group, then placed. All of it is procedural: boxes, cylinders,
// spheres, tori and rounded boxes. Static parts are merged by optimize() in world.ts, so extra detail
// costs triangles, not draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WorldKit } from './builders';

export interface PropMats {
  W: Record<string, THREE.MeshStandardMaterial>;
  wood: THREE.Material;
  darkWood: THREE.Material;
  rnd: () => number;
  animated: ((t: number) => void)[];
}

type G = THREE.Object3D;
type V3 = [number, number, number];

export function makeProps(k: WorldKit, { W, wood, darkWood, rnd, animated }: PropMats) {
  // ---------- tiny geometry helpers (local coordinates, parent group first) ----------
  const B = (g: G, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, m: THREE.Material, shadow = true) =>
    k.box(x1, y1, z1, x2, y2, z2, m, { parent: g, shadow });
  /** Box by centre and size. */
  const Bc = (g: G, x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, shadow = true) =>
    B(g, x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, m, shadow);
  const C = (g: G, x: number, y: number, z: number, rt: number, rb: number, h: number, m: THREE.Material, seg = 14) => k.cyl(x, y, z, rt, rb, h, m, seg, g);
  const mesh = (g: G, geo: THREE.BufferGeometry, m: THREE.Material, p: V3, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], shadow = true) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p); o.rotation.set(...r); o.scale.set(...s);
    o.castShadow = shadow; o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const S = (g: G, x: number, y: number, z: number, r: number, m: THREE.Material, s: V3 = [1, 1, 1], seg = 14) =>
    mesh(g, new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75))), m, [x, y, z], [0, 0, 0], s);
  /** Rounded box by min/max corners. */
  const R = (g: G, x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, rad: number, m: THREE.Material) => {
    const w = x2 - x1, h = y2 - y1, d = z2 - z1;
    return mesh(g, new RoundedBoxGeometry(w, h, d, 2, Math.min(rad, w / 2, h / 2, d / 2) * 0.999), m, [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2]);
  };
  const T = (g: G, p: V3, radius: number, tube: number, m: THREE.Material, r: V3 = [0, 0, 0], arc = Math.PI * 2, seg = 20) =>
    mesh(g, new THREE.TorusGeometry(radius, tube, 8, seg, arc), m, p, r);
  /** A thin box from point a to point b (rails, braces, chains). */
  const bar = (g: G, a: V3, b: V3, t: number, m: THREE.Material) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const o = mesh(g, new THREE.BoxGeometry(t, len, t), m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    return o;
  };
  const dyn = (o: THREE.Object3D) => { o.userData.dynamic = true; return o; };

  /** Put a group into the world. */
  const put = (g: THREE.Group, x: number, z: number, rot = 0, y = 0) => {
    g.position.set(x, y, z); g.rotation.y = rot; k.root.add(g);
    g.updateMatrixWorld(true);
    return g;
  };
  /** Add a collider from the placed group's footprint (optionally shrunk). */
  const solid = (g: THREE.Object3D, shrink = 0, maxY?: number) => {
    const b = new THREE.Box3().setFromObject(g);
    k.colliders.push({ minX: b.min.x + shrink, maxX: b.max.x - shrink, minZ: b.min.z + shrink, maxZ: b.max.z - shrink, maxY: maxY ?? b.max.y });
  };
  const grp = () => new THREE.Group();

  const M = {
    steel: W.steel, metal: W.metal, black: W.black, white: W.white,
    chrome: k.mat('#dfe4e8', { metal: 0.85, rough: 0.2 }),
    brass: k.mat('#c9a24a', { metal: 0.7, rough: 0.35 }),
    rubber: k.mat('#222226', { rough: 0.9 }),
    plastic: k.mat('#e9eef2', { rough: 0.5 }),
    darkPlastic: k.mat('#2a2d33', { rough: 0.5 }),
    soil: k.mat('#4a3423', { rough: 1 }),
    cream: k.mat('#efe6d2'),
    red: k.mat('#c0392b'),
    water: k.mat('#7cc6e8', { transparent: true, opacity: 0.75, rough: 0.05 }),
    paper: k.mat('#fbfaf4', { rough: 0.9 }),
    clay: k.mat('#b5603c', { rough: 0.9 }),
    terracotta: k.mat('#c4653a', { rough: 0.85 }),
    glassClear: k.mat('#cfe9f5', { transparent: true, opacity: 0.28, rough: 0.05 }),
  };

  // =================================================================== TOWN
  function streetLight(x: number, z: number, dir: number, rot?: number) {
    k.model('Street light', 'Town', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.2, 0.24, 0.35, W.stone, 10);           // plinth
      C(g, 0, 0.35, 0, 0.12, 0.14, 0.18, W.black, 12);        // base flare
      C(g, 0, 0.5, 0, 0.065, 0.1, 5.0, W.black, 12);          // pole
      T(g, [0, 1.6, 0], 0.085, 0.02, W.black, [Math.PI / 2, 0, 0]); // collar
      B(g, -0.04, 5.35, 0, 0.04, 5.43, 1.25, W.black, false);  // arm
      bar(g, [0, 4.7, 0], [0, 5.37, 0.75], 0.04, W.black);     // brace
      R(g, -0.22, 5.24, 0.95, 0.22, 5.42, 1.5, 0.05, W.black); // lamp housing
      dyn(B(g, -0.18, 5.22, 1.0, 0.18, 5.26, 1.45, W.lamp, false)); // glowing panel
      C(g, 0, 5.5, 0, 0.0, 0.06, 0.12, W.black, 8);            // finial
      put(g, x, z, rot ?? (dir > 0 ? 0 : Math.PI));
      k.collide(x - 0.2, z - 0.2, x + 0.2, z + 0.2);
    });
  }

  function autoRickshaw(x: number, z: number) {
    k.model('Auto-rickshaw', 'Town', () => {
      const g = grp();
      const yel = k.mat('#f2c230', { rough: 0.4 }), grn = k.mat('#2b6e3a', { rough: 0.4 }), canvas = k.mat('#1d1f22', { rough: 0.8 });
      R(g, -1.3, 0.35, -0.65, 0.9, 1.15, 0.65, 0.12, grn);       // rear body
      R(g, 0.85, 0.35, -0.32, 1.55, 1.1, 0.32, 0.1, grn);        // nose
      B(g, -1.32, 1.12, -0.67, 0.92, 1.2, 0.67, yel);            // waist band
      mesh(g, new THREE.CylinderGeometry(0.72, 0.72, 2.2, 18, 1, false, 0, Math.PI), canvas, [-0.2, 1.75, 0], [0, 0, Math.PI / 2], [1, 0.65, 1]); // canopy
      B(g, -1.3, 1.2, -0.69, -1.24, 1.8, 0.69, canvas);         // canopy back
      B(g, 0.86, 1.2, -0.66, 0.92, 2.05, 0.66, yel);             // windscreen frame
      B(g, 0.88, 1.28, -0.58, 0.9, 1.95, 0.58, M.glassClear, false); // windscreen
      B(g, -0.4, 0.75, -0.6, 0.3, 0.95, 0.6, k.mat('#3b2a1f'));  // passenger seat
      B(g, -0.42, 0.95, -0.6, -0.32, 1.35, 0.6, k.mat('#3b2a1f')); // seat back
      bar(g, [1.1, 1.25, -0.35], [1.1, 1.25, 0.35], 0.04, M.chrome); // handlebar
      C(g, 1.56, 0.85, 0, 0.09, 0.09, 0.06, M.chrome, 12).rotation.z = Math.PI / 2; // headlight
      B(g, 1.5, 0.45, -0.18, 1.57, 0.6, 0.18, M.white);          // number plate
      for (const [a, b] of [[-0.9, -0.68], [-0.9, 0.68], [1.3, 0]] as const) {
        mesh(g, new THREE.CylinderGeometry(0.3, 0.3, 0.16, 18), M.rubber, [a, 0.3, b], [Math.PI / 2, 0, 0]);
        mesh(g, new THREE.CylinderGeometry(0.13, 0.13, 0.18, 12), M.chrome, [a, 0.3, b], [Math.PI / 2, 0, 0]);
      }
      B(g, 1.1, 0.62, -0.2, 1.5, 0.68, 0.2, grn);                // front mudguard
      put(g, x, z, 0.2);
      k.collide(x - 1.4, z - 0.8, x + 1.6, z + 0.8);
    });
  }

  function chaiStall(x: number, z: number) {
    k.model('Chai stall', 'Town', () => {
      const g = grp();
      const ply = k.mat('#e9c28f'), blue = k.mat('#2f6f8f');
      B(g, -2, 0, -0.7, 2, 0.95, 0.7, ply);                     // counter
      B(g, -2.05, 0.95, -0.75, 2.05, 1.02, 0.75, darkWood);     // counter top
      B(g, -2, 0.25, 0.7, 2, 0.75, 0.72, blue);                 // painted front panel
      for (const [a, b] of [[-1.9, -0.6], [1.9, -0.6], [-1.9, 0.6], [1.9, 0.6]]) B(g, a - 0.05, 1, b - 0.05, a + 0.05, 2.6, b + 0.05, darkWood);
      B(g, -2.4, 2.6, -1.2, 2.4, 2.7, 1.2, W.saffron);          // canopy
      for (let i = 0; i < 8; i++) B(g, -2.4 + i * 0.6, 2.45, 1.15, -2.1 + i * 0.6, 2.6, 1.2, i % 2 ? W.white : W.saffron, false); // scalloped edge
      const sign = k.text('चाय · CHAI', { size: 1.6, color: '#fff4d6', bg: '#8f3f2b', width: 512, height: 160 });
      sign.position.set(0, 2.95, 0.6); g.add(sign);
      C(g, -1, 1.02, -0.2, 0.2, 0.22, 0.32, M.steel);           // kettle
      bar(g, [-0.78, 1.25, -0.2], [-0.62, 1.38, -0.2], 0.04, M.steel); // spout
      T(g, [-1, 1.42, -0.2], 0.12, 0.015, M.steel, [0, 0, 0], Math.PI);
      B(g, -1.3, 0.75, -0.5, -0.7, 0.95, 0.1, M.black);         // burner
      for (let i = 0; i < 3; i++) { C(g, 0.4 + i * 0.4, 1.02, -0.3, 0.12, 0.12, 0.35, M.glassClear); C(g, 0.4 + i * 0.4, 1.37, -0.3, 0.13, 0.13, 0.04, M.red); C(g, 0.4 + i * 0.4, 1.02, -0.3, 0.1, 0.1, 0.18, [k.mat('#d9a13b'), k.mat('#8d5a3b'), k.mat('#f5e6c8')][i]); } // biscuit jars
      for (let i = 0; i < 4; i++) C(g, 1.4 + i * 0.12, 1.02, 0.3, 0.035, 0.03, 0.09, M.glassClear, 8); // cutting-chai glasses
      for (const sx of [-1.2, 1.2]) { C(g, sx, 0, 1.4, 0.2, 0.2, 0.05, M.red, 12).position.y = 0.45; C(g, sx, 0, 1.4, 0.03, 0.05, 0.45, M.steel, 8); } // stools
      put(g, x, z, 0);
      solid(g.children[0]);
    });
  }

  function fence(x: number, z1: number, z2: number, gapFrom: number, gapTo: number) {
    k.model('Metal fence', 'Town', () => {
      const g = grp();
      for (let z = z1; z <= z2; z += 2) {
        if (z > gapFrom && z < gapTo) continue;
        C(g, 0, 0, z, 0.05, 0.06, 1.2, W.metal, 8);
        S(g, 0, 1.25, z, 0.07, W.metal, [1, 1, 1], 8);
        C(g, 0, 0, z, 0.1, 0.12, 0.12, W.stone, 8);            // footing
      }
      for (const [a, b] of [[z1, gapFrom], [gapTo, z2]]) {
        B(g, -0.03, 0.95, a, 0.03, 1.02, b, W.metal);
        B(g, -0.03, 0.45, a, 0.03, 0.52, b, W.metal);
        for (let z = a + 0.5; z < b; z += 0.5) B(g, -0.012, 0.5, z - 0.012, 0.012, 0.97, z + 0.012, W.metal, false); // pickets
      }
      put(g, x, 0);
      k.collide(x - 0.2, z1, x + 0.2, gapFrom); k.collide(x - 0.2, gapTo, x + 0.2, z2);
    });
  }

  // =================================================================== NATURE
  function bush(x: number, y: number, z: number, r: number) {
    k.model('Bush', 'Nature', () => {
      const g = grp();
      const ico = (rr: number) => new THREE.IcosahedronGeometry(rr, 1);
      mesh(g, ico(r), W.leaf, [0, r * 0.8, 0], [rnd(), rnd(), 0], [1, 0.85, 1]);
      mesh(g, ico(r * 0.7), W.leafDark, [r * 0.55, r * 0.6, r * 0.2], [rnd(), rnd(), 0]);
      mesh(g, ico(r * 0.65), W.leaf, [-r * 0.5, r * 0.55, -r * 0.25], [rnd(), rnd(), 0]);
      mesh(g, ico(r * 0.5), W.leafDark, [r * 0.1, r * 1.25, -r * 0.1], [rnd(), rnd(), 0]);
      for (let i = 0; i < 3; i++) S(g, Math.cos(i * 2.1) * r * 0.8, r * (0.7 + 0.2 * i), Math.sin(i * 2.1) * r * 0.8, r * 0.09, k.mat(['#ff8a3d', '#ffd23d', '#ff5d8f'][i]), [1, 1, 1], 6);
      put(g, x, z, 0, y);
    });
  }

  function flower(x: number, y: number, z: number) {
    k.model('Flower', 'Nature', () => {
      const g = grp();
      const petal = k.mat(['#ff8a3d', '#ffd23d', '#ff5d8f', '#ffffff'][Math.floor(rnd() * 4)]);
      C(g, 0, 0, 0, 0.012, 0.016, 0.32, W.green, 6);
      for (const s of [-1, 1]) S(g, s * 0.05, 0.12 + (s > 0 ? 0.05 : 0), 0, 0.045, W.leaf, [1.2, 0.25, 0.6], 8).rotation.z = s * 0.5;
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; S(g, Math.cos(a) * 0.05, 0.34, Math.sin(a) * 0.05, 0.04, petal, [1.1, 0.35, 0.75], 12).rotation.y = -a; }
      mesh(g, new THREE.ConeGeometry(0.03, 0.04, 8), W.green, [0, 0.31, 0], [Math.PI, 0, 0]); // sepal cup
      S(g, 0, 0.35, 0, 0.025, k.mat('#7a4a12'), [1, 0.6, 1], 8);
      put(g, x, z, rnd() * 6, y);
    });
  }

  function tree(x: number, z: number, s: number) {
    k.model('Tree', 'Nature', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.13 * s, 0.26 * s, 2.5 * s, W.trunk, 9);
      C(g, 0, 0, 0, 0.3 * s, 0.36 * s, 0.25 * s, W.trunk, 9);            // root flare
      bar(g, [0, 1.8 * s, 0], [0.75 * s, 2.9 * s, -0.3 * s], 0.1 * s, W.trunk);
      bar(g, [0, 2.0 * s, 0], [-0.6 * s, 3.0 * s, 0.35 * s], 0.09 * s, W.trunk);
      bar(g, [0, 1.6 * s, 0], [0.1 * s, 2.7 * s, 0.75 * s], 0.08 * s, W.trunk);
      const leafM = rnd() > 0.5 ? W.leaf : W.leafDark;
      const ico = (r: number) => new THREE.IcosahedronGeometry(r, 1);
      mesh(g, ico(1.45 * s), leafM, [0, 3.3 * s, 0], [rnd(), rnd(), 0], [1, 0.85, 1]);
      mesh(g, ico(1.0 * s), W.leaf, [0.8 * s, 3.85 * s, -0.3 * s], [rnd(), rnd(), 0]);
      mesh(g, ico(0.95 * s), W.leafDark, [-0.75 * s, 3.6 * s, 0.4 * s], [rnd(), rnd(), 0]);
      mesh(g, ico(0.8 * s), leafM, [0.1 * s, 4.35 * s, 0.2 * s], [rnd(), rnd(), 0]);
      mesh(g, ico(0.85 * s), W.leafDark, [0.2 * s, 3.4 * s, 0.95 * s], [rnd(), rnd(), 0]);
      mesh(g, ico(0.7 * s), W.leaf, [-0.4 * s, 3.1 * s, -0.9 * s], [rnd(), rnd(), 0]);
      put(g, x, z, rnd() * 6);
      k.collide(x - 0.3 * s, z - 0.3 * s, x + 0.3 * s, z + 0.3 * s);
    });
  }

  function banyan(x: number, z: number) {
    k.model('Banyan tree', 'Nature', () => {
      const g = grp();
      C(g, 0, 0, 0, 2.1, 2.2, 0.3, W.stone, 20);              // chabutra platform
      C(g, 0, 0.3, 0, 1.95, 2.0, 0.2, k.mat('#d8cfbd'), 20);
      C(g, 0, 0.5, 0, 0.75, 1.15, 3.8, W.trunk, 12);           // main trunk
      for (let i = 0; i < 3; i++) { const a = i * 2.1; C(g, Math.cos(a) * 0.5, 0.5, Math.sin(a) * 0.5, 0.25, 0.45, 3.2, W.trunk, 8); } // buttress trunks
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; bar(g, [0, 3.6, 0], [Math.cos(a) * 3, 5.2, Math.sin(a) * 3], 0.28, W.trunk); } // main boughs
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.2; const r = 2.4 + (i % 3) * 0.5; C(g, Math.cos(a) * r, 0, Math.sin(a) * r, 0.04, 0.07, 5 - (i % 3) * 0.4, W.trunk, 6); } // aerial roots
      for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; mesh(g, new THREE.IcosahedronGeometry(2.4 + (i % 3) * 0.3, 1), i % 2 ? W.leafDark : W.leaf, [Math.cos(a) * 2.8, 5.1 + (i % 3) * 0.5, Math.sin(a) * 2.8], [rnd(), rnd(), 0]); }
      mesh(g, new THREE.IcosahedronGeometry(2.8, 1), W.leafDark, [0, 6.2, 0]);
      B(g, -0.25, 0.5, -2.15, 0.25, 0.85, -1.95, W.stone);          // small shrine niche
      S(g, 0, 0.95, -2.05, 0.06, W.lamp, [1, 1, 1], 8);           // diya flame
      T(g, [0, 1.6, 0], 0.95, 0.03, W.red, [Math.PI / 2, 0, 0]); // sacred thread (kalava)
      T(g, [0, 1.75, 0], 0.93, 0.025, k.mat('#f2c230'), [Math.PI / 2, 0, 0]);
      put(g, x, z);
      k.collide(x - 2, z - 2, x + 2, z + 2);
    });
  }

  function hill(x: number, z: number, h: number, r: number, color: THREE.Material) {
    k.model('Distant hill', 'Terrain', () => {
      const g = grp();
      mesh(g, new THREE.ConeGeometry(r, h, 9), color, [0, h / 2 - 2, 0], [0, rnd(), 0], [1, 1, 0.8], false);
      mesh(g, new THREE.ConeGeometry(r * 0.6, h * 0.65, 8), color, [r * 0.55, h * 0.32 - 2, r * 0.15], [0, rnd(), 0], [1, 1, 0.9], false);
      mesh(g, new THREE.ConeGeometry(r * 0.55, h * 0.55, 8), color, [-r * 0.5, h * 0.27 - 2, -r * 0.1], [0, rnd(), 0], [1, 1, 0.9], false);
      put(g, x, z);
    });
  }

  // =================================================================== FURNITURE
  function sofaShape(x: number, z: number, rot: number, m: THREE.Material, len: number, seats: number) {
    const g = grp();
    const legM = darkWood;
    R(g, -len / 2, 0.12, -0.45, len / 2, 0.38, 0.45, 0.06, m);                   // frame
    const w = (len - 0.4) / seats;
    for (let i = 0; i < seats; i++) {
      const x0 = -len / 2 + 0.2 + i * w;
      R(g, x0 + 0.01, 0.38, -0.42, x0 + w - 0.01, 0.55, 0.22, 0.07, m);      // seat cushion
      R(g, x0 + 0.02, 0.5, 0.18, x0 + w - 0.02, 1.0, 0.42, 0.08, m);         // back cushion
    }
    for (const s of [-1, 1]) R(g, s * len / 2 - (s > 0 ? 0.2 : 0), 0.12, -0.45, s * len / 2 + (s > 0 ? 0 : 0.2), 0.72, 0.45, 0.07, m); // arms
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(g, a * (len / 2 - 0.08), 0, b * 0.37, 0.03, 0.025, 0.12, legM, 8);
    const pillow = k.mat('#f0d9a8');
    R(g, -len / 2 + 0.22, 0.52, 0.0, -len / 2 + 0.6, 0.86, 0.14, 0.06, pillow).rotation.z = 0.25;
    if (seats > 1) R(g, len / 2 - 0.6, 0.52, 0.0, len / 2 - 0.22, 0.86, 0.14, 0.06, pillow).rotation.z = -0.25;
    put(g, x, z, rot);
    const horiz = Math.abs(Math.sin(rot)) < 0.5;
    const hw = horiz ? len / 2 : 0.45, hd = horiz ? 0.45 : len / 2;
    k.colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: 1 });
  }
  const sofa = (x: number, z: number, rot: number, m: THREE.Material, len: number) => k.model('Sofa', 'Furniture', () => sofaShape(x, z, rot, m, len, len > 2.6 ? 3 : 2));
  const armchair = (x: number, z: number, rot: number) => k.model('Armchair', 'Home furniture', () => sofaShape(x, z, rot, W.fabricMustard, 1.1, 1));

  function chair(x: number, z: number, rot: number, m: THREE.Material) {
    k.model('Chair', 'Furniture', () => {
      const g = grp();
      B(g, -0.23, 0.42, -0.23, 0.23, 0.47, 0.22, m);                 // seat
      for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2]]) B(g, a - 0.02, 0, b - 0.02, a + 0.02, 0.42, b + 0.02, m); // front legs
      for (const a of [-0.2, 0.2]) B(g, a - 0.022, 0, 0.18, a + 0.022, 0.98, 0.22, m); // back legs run up into the back
      B(g, -0.22, 0.86, 0.18, 0.22, 0.96, 0.22, m);                  // top rail
      for (const a of [-0.08, 0.08]) B(g, a - 0.025, 0.47, 0.19, a + 0.025, 0.86, 0.21, m); // slats
      for (const a of [-0.2, 0.2]) B(g, a - 0.012, 0.14, -0.2, a + 0.012, 0.17, 0.2, m, false); // side stretchers
      B(g, -0.2, 0.14, -0.012, 0.2, 0.17, 0.012, m, false);           // cross stretcher
      R(g, -0.2, 0.47, -0.2, 0.2, 0.52, 0.17, 0.02, m);               // seat pad
      for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) C(g, a, 0, b, 0.022, 0.022, 0.012, M.rubber, 8); // feet caps
      put(g, x, z, rot);
    });
  }

  function desk(x: number, z: number, rot: number, m: THREE.Material, clutter = true) {
    k.model('Study desk', 'Home furniture', () => {
      const g = grp();
      B(g, -0.9, 0.72, -0.4, 0.9, 0.78, 0.4, m);
      for (const [a, b] of [[-0.85, -0.35], [-0.85, 0.3]]) B(g, a, 0, b, a + 0.05, 0.72, b + 0.05, m);
      B(g, 0.35, 0, -0.38, 0.88, 0.72, 0.38, m);                      // drawer pedestal
      for (let i = 0; i < 3; i++) { B(g, 0.37, 0.05 + i * 0.22, -0.4, 0.86, 0.24 + i * 0.22, -0.38, darkWood); B(g, 0.56, 0.13 + i * 0.22, -0.42, 0.68, 0.16 + i * 0.22, -0.4, M.brass, false); }
      B(g, -0.85, 0.35, 0.3, 0.35, 0.72, 0.35, m);                    // modesty panel
      // desk lamp
      C(g, -0.75, 0.78, -0.25, 0.08, 0.09, 0.03, M.darkPlastic);
      bar(g, [-0.75, 0.8, -0.25], [-0.78, 1.15, -0.2], 0.025, M.darkPlastic);
      bar(g, [-0.78, 1.15, -0.2], [-0.7, 1.2, 0.0], 0.025, M.darkPlastic);
      mesh(g, new THREE.ConeGeometry(0.09, 0.12, 12, 1, true), k.mat('#2f8f83'), [-0.68, 1.16, 0.03], [-0.6, 0, 0]);
      C(g, 0.7, 0.78, -0.25, 0.04, 0.035, 0.11, k.mat('#d9a13b'), 10);   // pen stand
      for (let i = 0; i < 3; i++) bar(g, [0.69 + i * 0.01, 0.82, -0.25], [0.67 + i * 0.025, 0.97, -0.26 + i * 0.01], 0.008, [W.red, W.fabricBlue, M.black][i]);
      if (clutter) B(g, -0.2, 0.78, -0.2, 0.15, 0.8, 0.05, M.paper, false); // notebook
      put(g, x, z, rot);
      k.colliders.push({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.4, maxZ: z + 0.4, maxY: 0.78 });
    });
  }

  function bed(x: number, z: number, cover: THREE.Material) {
    k.model('Bed', 'Home furniture', () => {
      const g = grp();
      B(g, -1, 0.18, -1.2, 1, 0.42, 1.2, darkWood);                     // frame
      for (const [a, b] of [[-0.95, -1.15], [0.95, -1.15], [-0.95, 1.15], [0.95, 1.15]]) B(g, a - 0.05, 0, b - 0.05, a + 0.05, 0.18, b + 0.05, darkWood);
      R(g, -0.95, 0.42, -1.15, 0.95, 0.6, 1.15, 0.06, M.paper);          // mattress
      R(g, -0.97, 0.44, -0.55, 0.97, 0.64, 1.17, 0.05, cover);          // bedsheet
      R(g, -0.97, 0.6, 0.7, 0.97, 0.7, 1.0, 0.04, k.mat('#f0d9a8'));    // folded blanket
      for (const s of [-1, 1]) R(g, s * 0.45 - 0.35, 0.6, -1.1, s * 0.45 + 0.35, 0.76, -0.68, 0.07, M.white); // pillows
      B(g, -1, 0, -1.32, 1, 1.15, -1.2, darkWood);                      // headboard
      B(g, -0.85, 0.65, -1.34, 0.85, 1.0, -1.32, wood, false);          // carved inset
      for (const s of [-1, 1]) { C(g, s * 0.98, 0, -1.26, 0.06, 0.06, 1.25, darkWood, 10); S(g, s * 0.98, 1.28, -1.26, 0.075, darkWood); } // posts
      B(g, -1, 0, 1.2, 1, 0.68, 1.3, darkWood);                         // footboard
      put(g, x, z);
      k.colliders.push({ minX: x - 1, maxX: x + 1, minZ: z - 1.3, maxZ: z + 1.3, maxY: 0.64 });
    });
  }

  function bookshelf(x: number, z: number, rot: number, len: number) {
    k.model('Bookshelf', 'Furniture', () => {
      const g = grp();
      for (const s of [-1, 1]) B(g, s * len / 2 - (s > 0 ? 0.04 : 0), 0, -0.18, s * len / 2 + (s > 0 ? 0 : 0.04), 2.2, 0.18, darkWood); // sides
      B(g, -len / 2, 0, -0.18, len / 2, 2.2, -0.15, darkWood);          // back
      B(g, -len / 2 - 0.03, 2.2, -0.2, len / 2 + 0.03, 2.27, 0.21, darkWood); // cornice
      B(g, -len / 2, 0, 0.12, len / 2, 0.1, 0.18, darkWood);            // plinth
      for (let s = 0; s < 4; s++) B(g, -len / 2, 0.1 + s * 0.52, -0.15, len / 2, 0.14 + s * 0.52, 0.18, wood, false); // shelves
      const cols = ['#b33a3a', '#3d5a99', '#d9a13b', '#2f8f83', '#7e57c2', '#e0e0d0'];
      for (let s = 0; s < 4; s++) {
        let bx = -len / 2 + 0.08;
        while (bx < len / 2 - 0.15) {
          const w = 0.06 + rnd() * 0.08, h = 0.3 + rnd() * 0.15, y0 = 0.14 + s * 0.52;
          const c = cols[Math.floor(rnd() * cols.length)];
          B(g, bx, y0, -0.12, bx + w, y0 + h, 0.16, k.mat(c), false);              // book
          B(g, bx + 0.005, y0 + h * 0.7, 0.16, bx + w - 0.005, y0 + h * 0.8, 0.165, M.paper, false); // spine label
          bx += w + 0.01;
        }
        B(g, len / 2 - 0.14, 0.14 + s * 0.52, -0.05, len / 2 - 0.1, 0.32 + s * 0.52, 0.05, darkWood, false); // bookend
      }
      put(g, x, z, rot);
      const horiz = Math.abs(Math.sin(rot)) < 0.5;
      k.collide(x - (horiz ? len / 2 : 0.25), z - (horiz ? 0.25 : len / 2), x + (horiz ? len / 2 : 0.25), z + (horiz ? 0.3 : len / 2));
    });
  }

  function poster(x: number, y: number, z: number, color: string, text: string) {
    k.model('Wall poster', 'Decor', () => {
      const g = grp();
      B(g, -0.56, -0.68, -0.02, 0.56, 0.68, 0.0, M.cream, false);      // backing board
      const p = k.text(text, { size: 1.0, color: '#fff', bg: color, width: 256, height: 320 });
      p.position.z = 0.005; g.add(p);
      for (const [a, b, w, h] of [[0, 0.66, 1.12, 0.04], [0, -0.66, 1.12, 0.04], [-0.54, 0, 0.04, 1.36], [0.54, 0, 0.04, 1.36]]) Bc(g, a, b, 0.01, w, h, 0.03, darkWood, false); // frame
      for (const s of [-1, 1]) S(g, s * 0.42, 0.55, 0.03, 0.025, W.red, [1, 1, 1], 8); // pins
      put(g, x, z, 0, y);
    });
  }

  function plant(x: number, z: number) {
    k.model('Potted plant', 'Decor', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.3, 0.28, 0.04, M.clay, 16);                     // saucer
      C(g, 0, 0.04, 0, 0.26, 0.18, 0.42, M.terracotta, 16);           // pot
      T(g, [0, 0.46, 0], 0.26, 0.03, M.terracotta, [Math.PI / 2, 0, 0], Math.PI * 2, 24); // rim
      C(g, 0, 0.4, 0, 0.23, 0.23, 0.04, M.soil, 16);                  // soil
      for (let i = 0; i < 3; i++) bar(g, [0, 0.44, 0], [Math.cos(i * 2.1) * 0.15, 0.85, Math.sin(i * 2.1) * 0.15], 0.025, W.trunk);
      for (let i = 0; i < 5; i++) { const a = i * 1.26; mesh(g, new THREE.IcosahedronGeometry(0.2, 1), i % 2 ? W.leaf : W.leafDark, [Math.cos(a) * 0.17, 0.8 + (i % 2) * 0.18, Math.sin(a) * 0.17]); }
      put(g, x, z);
      k.collide(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    });
  }

  function bench(x: number, z: number, rot: number) {
    k.model('Garden bench', 'Outdoor', () => {
      const g = grp();
      const iron = k.mat('#2d3136', { metal: 0.6, rough: 0.5 });
      for (let i = 0; i < 4; i++) B(g, -1, 0.42, -0.25 + i * 0.12, 1, 0.47, -0.16 + i * 0.12, wood);   // seat slats
      for (let i = 0; i < 3; i++) B(g, -1, 0.55 + i * 0.13, 0.2, 1, 0.65 + i * 0.13, 0.24, wood);     // back slats
      for (const a of [-0.85, 0.85]) {
        bar(g, [a, 0, -0.22], [a, 0.45, -0.2], 0.05, iron);           // front leg
        bar(g, [a, 0, 0.22], [a, 0.95, 0.25], 0.05, iron);            // back leg + back support
        bar(g, [a, 0.65, -0.25], [a, 0.65, 0.22], 0.045, iron);       // armrest
        bar(g, [a, 0.45, -0.22], [a, 0.65, -0.25], 0.04, iron);       // arm post
      }
      put(g, x, z, rot);
      k.collide(x - 0.3, z - 1, x + 0.3, z + 1);
    });
  }

  function rug(x1: number, z1: number, x2: number, z2: number, tex: THREE.Texture) {
    k.model('Rug', 'Home furniture', () => {
      const g = grp();
      const w = Math.abs(x2 - x1), d = Math.abs(z2 - z1);
      const top = mesh(g, new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }), [0, 0.07, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
      top.receiveShadow = true;
      B(g, -w / 2, 0.045, -d / 2, w / 2, 0.065, d / 2, k.mat('#6b2a1f'), false);   // pile thickness
      const fringe = k.mat('#efe0c0');
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const fx = -w / 2 + 0.15 + (i * (w - 0.3)) / 8; B(g, fx - 0.02, 0.05, s * d / 2, fx + 0.02, 0.06, s * (d / 2 + 0.12), fringe, false); }
      put(g, (x1 + x2) / 2, (z1 + z2) / 2);
    });
  }

  // =================================================================== HOME
  function tulsi(x: number, z: number) {
    k.model('Tulsi planter', 'Home furniture', () => {
      const g = grp();
      const lime = k.mat('#e9dcc0'), ochre = k.mat('#c98a3a');
      B(g, -0.5, 0, -0.25, 0.5, 0.15, 0.25, lime);                    // plinth
      B(g, -0.42, 0.15, -0.21, 0.42, 0.6, 0.21, W.brick);             // body
      B(g, -0.3, 0.25, 0.21, 0.3, 0.5, 0.22, ochre, false);           // painted panel
      B(g, -0.48, 0.6, -0.25, 0.48, 0.68, 0.25, lime);                // ledge
      for (const [a, b] of [[-0.42, -0.19], [0.42, -0.19], [-0.42, 0.19], [0.42, 0.19]]) mesh(g, new THREE.ConeGeometry(0.06, 0.18, 4), ochre, [a, 0.77, b]); // corner spires
      C(g, 0, 0.6, 0, 0.18, 0.18, 0.1, M.soil, 12);
      C(g, 0, 0.68, 0, 0.015, 0.02, 0.35, W.trunk, 6);
      for (let i = 0; i < 4; i++) mesh(g, new THREE.IcosahedronGeometry(0.11, 1), W.leafDark, [Math.cos(i * 1.6) * 0.08, 0.92 + (i % 2) * 0.1, Math.sin(i * 1.6) * 0.08]);
      C(g, 0.3, 0.68, 0.12, 0.05, 0.03, 0.03, M.clay, 10);            // diya
      S(g, 0.3, 0.74, 0.12, 0.018, W.lamp, [1, 1.6, 1], 6);
      put(g, x, z);
      solid(g, 0, 0.8);
    });
  }

  function coffeeTable(x: number, z: number) {
    k.model('Coffee table', 'Home furniture', () => {
      const g = grp();
      R(g, -1.1, 0.4, -0.6, 1.1, 0.46, 0.6, 0.02, wood);               // top
      B(g, -1.0, 0.12, -0.5, 1.0, 0.15, 0.5, wood);                    // lower shelf
      for (const [a, b] of [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]) C(g, a, 0, b, 0.04, 0.03, 0.4, darkWood, 10);
      B(g, -0.7, 0.15, -0.3, -0.2, 0.2, 0.1, k.mat('#d9d4c4'), false); // newspapers
      for (const [a, b] of [[0.3, 0.1], [0.6, -0.15]]) { C(g, a, 0.46, b, 0.08, 0.08, 0.01, M.white, 14); C(g, a, 0.47, b, 0.04, 0.032, 0.07, M.white, 12); T(g, [a + 0.05, 0.51, b], 0.02, 0.006, M.white, [0, 0, 0], Math.PI * 2, 10); } // cups
      B(g, -0.4, 0.46, 0.2, -0.25, 0.48, 0.25, M.black, false);         // TV remote
      put(g, x, z);
      solid(g, 0, 0.46);
    });
  }

  function tvUnit(x: number, z: number) {
    return k.model('TV and TV unit', 'Home appliance', () => {
      const g = grp();
      B(g, -1.7, 0.08, -0.27, 1.7, 0.55, 0.27, darkWood);              // cabinet
      for (const a of [-1.6, 1.55]) C(g, a, 0, 0, 0.03, 0.03, 0.08, M.chrome, 8);
      for (let i = 0; i < 3; i++) { B(g, -1.6 + i * 1.08, 0.13, 0.27, -0.6 + i * 1.08, 0.5, 0.29, wood); B(g, -1.15 + i * 1.08, 0.3, 0.29, -1.05 + i * 1.08, 0.33, 0.31, M.brass, false); }
      const screen = dyn(B(g, -1.0, 0.95, 0.03, 1.0, 2.05, 0.06, W.screen)) as THREE.Mesh;
      B(g, -1.05, 0.9, -0.0, 1.05, 2.1, 0.03, M.black);                // bezel
      B(g, -0.05, 0.55, -0.05, 0.05, 0.92, 0.05, M.black);             // neck
      B(g, -0.35, 0.55, -0.15, 0.35, 0.58, 0.15, M.black);             // foot
      B(g, -0.6, 0.58, 0.12, 0.6, 0.66, 0.22, M.darkPlastic);          // soundbar
      B(g, 1.1, 0.55, -0.1, 1.45, 0.62, 0.15, M.darkPlastic);          // set-top box
      B(g, 1.38, 0.59, 0.151, 1.42, 0.6, 0.152, W.teal, false);
      for (const a of [-1.5, 1.6]) { C(g, a, 0.55, 0, 0.06, 0.08, 0.2, M.terracotta, 10); mesh(g, new THREE.IcosahedronGeometry(0.1, 1), W.leaf, [a, 0.82, 0]); } // small plants
      put(g, x, z);
      solid(g.children[0], 0, 0.55);
      return screen;
    });
  }

  function router(x: number, z: number) {
    k.model('Wi-Fi router on shelf', 'Home appliance', () => {
      const g = grp();
      B(g, -0.5, 0, -0.25, 0.5, 0.9, 0.25, wood);                       // cabinet
      B(g, -0.46, 0.06, 0.25, 0.46, 0.84, 0.27, darkWood);              // door
      S(g, 0.36, 0.45, 0.29, 0.025, M.brass, [1, 1, 1], 8);             // knob
      R(g, -0.3, 0.9, -0.15, 0.3, 0.98, 0.15, 0.02, M.white);           // router
      for (let i = 0; i < 3; i++) { C(g, -0.2 + i * 0.2, 0.96, -0.12, 0.02, 0.02, 0.04, M.darkPlastic, 8); C(g, -0.2 + i * 0.2, 1.0, -0.12, 0.012, 0.016, 0.32, M.white, 8); }
      for (let i = 0; i < 4; i++) { const led = dyn(B(g, -0.2 + i * 0.1, 0.95, 0.15, -0.17 + i * 0.1, 0.965, 0.152, W.teal, false)) as THREE.Mesh; const ph = i * 1.3; animated.push((t) => { led.visible = Math.sin(t * (4 + i) + ph) > -0.4; }); }
      bar(g, [0.3, 0.92, 0], [0.48, 0.9, -0.2], 0.012, M.black);       // cable
      B(g, 0.38, 0.9, -0.22, 0.48, 0.96, -0.15, M.black);               // adapter
      put(g, x, z);
      solid(g.children[0]);
    });
  }

  function jhula(x: number, z: number) {
    k.model('Jhula (swing)', 'Home furniture', () => {
      const g = grp();
      B(g, -1.1, 2.9, -0.12, 1.1, 2.98, 0.12, darkWood);                // ceiling beam
      for (const s of [-1, 1]) B(g, s * 0.9 - 0.06, 2.75, -0.1, s * 0.9 + 0.06, 2.9, 0.1, M.brass); // hooks
      R(g, -0.9, 0.55, -0.35, 0.9, 0.65, 0.35, 0.03, darkWood);         // seat plank
      for (let i = 0; i < 5; i++) Bc(g, -0.8 + i * 0.4, 0.54, 0.36, 0.25, 0.08, 0.02, M.brass, false); // brass trim
      R(g, -0.85, 0.65, -0.3, 0.85, 0.72, 0.3, 0.03, W.fabricRed);      // gaddi cushion
      for (const s of [-1, 1]) for (const zz of [-0.3, 0.3]) bar(g, [s * 0.85, 0.65, zz], [s * 0.9, 2.78, 0], 0.025, W.metal); // chains
      put(g, x, z, 0);
      k.colliders.push({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.35, maxZ: z + 0.35, maxY: 0.72 });
    });
  }

  function kitchenCounter() {
    k.model('Kitchen counter (L-shaped)', 'Home furniture', () => {
      const g = grp();
      const cab = k.mat('#e6e0d2'), top = k.mat('#3a3a40', { rough: 0.3 }), handle = M.chrome, tile = k.mat('#cfe3ea', { rough: 0.3 });
      // long run along the east wall (x 10.3..11, z 0.2..6.5) and short run along the north (z 0.2..0.85)
      B(g, 10.3, 0.1, 0.2, 11, 0.95, 6.5, cab); B(g, 10.35, 0, 0.2, 11, 0.1, 6.5, M.black);
      B(g, 10.25, 0.95, 0.2, 11, 1.0, 6.5, top);
      B(g, 5.2, 0.1, 0.2, 10.3, 0.95, 0.85, cab); B(g, 5.2, 0, 0.25, 10.3, 0.1, 0.85, M.black);
      B(g, 5.2, 0.95, 0.15, 10.3, 1.0, 0.85, top);
      for (let i = 0; i < 6; i++) { const z0 = 0.9 + i * 0.93; B(g, 10.28, 0.15, z0, 10.3, 0.9, z0 + 0.88, k.mat('#d8cfbd'), false); B(g, 10.26, 0.75, z0 + 0.35, 10.28, 0.78, z0 + 0.55, handle, false); }
      for (let i = 0; i < 5; i++) { const x0 = 5.3 + i * 1.0; B(g, x0, 0.15, 0.85, x0 + 0.95, 0.9, 0.87, k.mat('#d8cfbd'), false); B(g, x0 + 0.35, 0.75, 0.87, x0 + 0.6, 0.78, 0.89, handle, false); }
      B(g, 10.95, 1.0, 0.2, 11, 1.6, 6.5, tile, false);                 // backsplash
      B(g, 5.2, 1.0, 0.15, 10.3, 1.6, 0.2, tile, false);
      B(g, 7.2, 0.97, 0.3, 8.0, 1.0, 0.75, M.chrome, false);           // steel sink
      B(g, 7.3, 0.9, 0.38, 7.9, 0.98, 0.68, k.mat('#9aa3ad', { metal: 0.7 }), false);
      C(g, 7.6, 1.0, 0.25, 0.02, 0.02, 0.3, M.chrome, 8); bar(g, [7.6, 1.3, 0.25], [7.6, 1.28, 0.45], 0.025, M.chrome); // tap
      put(g, 0, 0);
      k.colliders.push({ minX: 10.3, maxX: 11, minZ: 0.2, maxZ: 6.5, maxY: 1 }, { minX: 5.2, maxX: 10.3, minZ: 0.2, maxZ: 0.85, maxY: 1 });
    });
  }

  function stove(x: number, z: number) {
    k.model('Gas stove with pots', 'Home appliance', () => {
      const g = grp();
      B(g, -0.2, 0, -0.5, 0.2, 0.07, 0.5, M.black);                     // stove body
      B(g, -0.21, 0.0, -0.5, 0.21, 0.02, 0.5, M.chrome, false);
      for (const zz of [-0.22, 0.22]) { T(g, [0, 0.08, zz], 0.09, 0.012, M.black, [Math.PI / 2, 0, 0]); C(g, 0, 0.07, zz, 0.05, 0.05, 0.02, k.mat('#6b5a3a'), 10); C(g, -0.21, 0.035, zz, 0.025, 0.025, 0.03, M.chrome, 8).rotation.z = Math.PI / 2; }
      // pressure cooker
      C(g, 0, 0.09, -0.22, 0.16, 0.15, 0.22, M.chrome, 18);
      C(g, 0, 0.31, -0.22, 0.13, 0.15, 0.03, M.chrome, 18);
      C(g, 0, 0.34, -0.22, 0.02, 0.025, 0.07, M.black, 8);
      B(g, -0.42, 0.29, -0.25, -0.12, 0.32, -0.19, M.black);
      // kadai
      mesh(g, new THREE.SphereGeometry(0.17, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), k.mat('#3b3b40', { metal: 0.5 }), [0, 0.25, 0.22]);
      for (const s of [-1, 1]) T(g, [0, 0.24, 0.22 + s * 0.18], 0.035, 0.008, k.mat('#3b3b40'), [0, Math.PI / 2, 0]);
      put(g, x, z, 0, 1.0);
    });
  }

  function fridge(x: number, z: number) {
    k.model('Fridge', 'Home appliance', () => {
      const g = grp();
      const body = k.mat('#d9dde2', { metal: 0.4, rough: 0.35 });
      R(g, -0.5, 0.05, -0.55, 0.5, 2.1, 0.5, 0.04, body);
      B(g, -0.48, 1.45, 0.5, 0.48, 2.06, 0.53, body);                   // freezer door
      B(g, -0.48, 0.1, 0.5, 0.48, 1.42, 0.53, body);                    // main door
      for (const [y1, y2] of [[1.55, 1.95], [0.9, 1.35]]) B(g, 0.38, y1, 0.53, 0.42, y2, 0.57, M.chrome);
      B(g, -0.45, 0.08, 0.5, 0.45, 0.13, 0.52, M.black, false);         // grille
      for (const [a, b, c] of [[-0.3, 1.2, '#ff8a3d'], [-0.1, 1.05, '#45e0c0'], [-0.25, 0.85, '#ffd23d']] as const) B(g, a, b, 0.53, a + 0.08, b + 0.08, 0.545, k.mat(c), false); // magnets
      B(g, -0.35, 0.7, 0.53, -0.05, 1.0, 0.535, M.paper, false);       // note on the door
      for (const a of [-0.4, 0.4]) B(g, a - 0.04, 0, -0.4, a + 0.04, 0.05, 0.4, M.black);
      put(g, x, z, Math.PI);
      solid(g);
    });
  }

  function diningTable(x: number, z: number) {
    k.model('Dining table', 'Home furniture', () => {
      const g = grp();
      R(g, -1, 0.72, -0.7, 1, 0.78, 0.7, 0.02, wood);
      for (const [a, b] of [[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.6], [0.9, 0.6]]) C(g, a, 0, b, 0.045, 0.035, 0.72, darkWood, 10);
      for (const s of [-1, 1]) { B(g, -0.9, 0.62, s * 0.6 - 0.02, 0.9, 0.72, s * 0.6 + 0.02, darkWood, false); B(g, s * 0.9 - 0.02, 0.62, -0.6, s * 0.9 + 0.02, 0.72, 0.6, darkWood, false); } // aprons
      mesh(g, new THREE.SphereGeometry(0.2, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.white, [0, 0.95, 0], [Math.PI, 0, 0]); // fruit bowl
      for (const [a, b, c] of [[-0.06, 0.03, '#d63a2f'], [0.07, -0.04, '#f2a62a'], [0.0, 0.08, '#7bb342']] as const) S(g, a, 0.85, b, 0.07, k.mat(c), [1, 1, 1], 10);
      C(g, 0.6, 0.78, 0.3, 0.07, 0.08, 0.25, M.chrome, 12);              // steel jug
      for (const [a, b] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4]]) C(g, a, 0.78, b, 0.15, 0.15, 0.012, M.chrome, 18); // thalis
      put(g, x, z);
      solid(g, 0, 0.78);
    });
  }

  function dabbas(x: number, z: number) {
    k.model('Steel dabba set', 'Decor', () => {
      const g = grp();
      B(g, -0.95, 0, -0.12, 0.95, 0.03, 0.12, wood);                    // little rack
      B(g, -0.95, 0, -0.14, 0.95, 0.12, -0.12, wood, false);
      for (let i = 0; i < 4; i++) {
        const a = -0.75 + i * 0.5;
        C(g, a, 0.03, 0, 0.12, 0.11, 0.16, M.steel, 16);
        C(g, a, 0.19, 0, 0.125, 0.125, 0.025, M.chrome, 16);
        C(g, a, 0.215, 0, 0.025, 0.03, 0.025, M.black, 8);
      }
      put(g, x, z, 0, 1.0);
    });
  }

  function homeComputer(x: number, z: number) {
    return k.model('Family computer monitor', 'Computer', () => {
      const g = grp();
      const screen = dyn(B(g, -0.58, 0.05, 0.03, 0.58, 0.73, 0.05, W.screen)) as THREE.Mesh;
      R(g, -0.62, 0.0, -0.02, 0.62, 0.78, 0.03, 0.02, M.black);           // bezel
      B(g, -0.04, -0.18, -0.06, 0.04, 0.05, -0.02, M.darkPlastic);        // neck
      B(g, -0.2, -0.2, -0.14, 0.2, -0.18, 0.05, M.darkPlastic);           // foot
      B(g, -0.35, -0.2, 0.18, 0.35, -0.17, 0.38, M.darkPlastic);          // keyboard
      for (let r = 0; r < 3; r++) B(g, -0.32, -0.17, 0.21 + r * 0.055, 0.32, -0.16, 0.25 + r * 0.055, k.mat('#4a4e57'), false); // key rows
      R(g, 0.45, -0.2, 0.22, 0.53, -0.16, 0.34, 0.02, M.darkPlastic);    // mouse
      B(g, 1.0, -0.95, -0.15, 1.22, -0.45, 0.3, M.darkPlastic);           // CPU tower beside the desk
      B(g, 1.15, -0.55, 0.3, 1.18, -0.52, 0.305, W.teal, false);
      R(g, 0.68, -0.2, -0.05, 0.82, 0.07, 0.08, 0.02, M.black);           // speaker
      B(g, -0.06, 0.78, -0.02, 0.06, 0.82, 0.03, M.black); S(g, 0, 0.8, 0.032, 0.008, W.teal, [1, 1, 1], 6); // webcam
      put(g, x, z, 0, 0.98);
      return screen;
    });
  }

  function globe(x: number, z: number) {
    k.model('Globe', 'Decor', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.14, 0.17, 0.04, darkWood, 16);
      C(g, 0, 0.04, 0, 0.025, 0.035, 0.75, M.brass, 10);
      T(g, [0, 1.15, 0], 0.33, 0.012, M.brass, [0, 0, 0.41], Math.PI * 1.2);       // meridian arc
      const ball = S(g, 0, 1.15, 0, 0.28, k.mat('#3d74b5'), [1, 1, 1], 20);
      ball.rotation.z = 0.41;
      for (const [a, b, s] of [[0.3, 0.5, 0.12], [-0.6, 2.2, 0.15], [0.8, 3.6, 0.1], [-0.2, 4.6, 0.09]]) { // continents
        const p = new THREE.Vector3().setFromSphericalCoords(0.275, Math.PI / 2 - a, b);
        S(g, p.x, 1.15 + p.y, p.z, s, k.mat('#6aa84f'), [1, 0.5, 1], 10).lookAt(0, 1.15, 0);
      }
      put(g, x, z);
    });
  }

  function wardrobe(x: number, z: number) {
    k.model('Wardrobe', 'Home furniture', () => {
      const g = grp();
      B(g, -0.6, 0.08, -0.3, 0.6, 2.2, 0.3, darkWood);
      B(g, -0.62, 2.2, -0.32, 0.62, 2.3, 0.32, darkWood);                // cornice
      B(g, -0.58, 0, -0.28, 0.58, 0.08, 0.28, M.black);                   // plinth
      for (const s of [-1, 1]) { B(g, s > 0 ? 0.01 : -0.57, 0.15, 0.3, s > 0 ? 0.57 : -0.01, 2.12, 0.32, wood); B(g, s * 0.06 - 0.012, 0.95, 0.32, s * 0.06 + 0.012, 1.35, 0.35, M.brass); }
      B(g, 0.08, 0.5, 0.321, 0.5, 1.9, 0.33, k.mat('#cfe3ea', { rough: 0.05, metal: 0.3 }), false); // mirror
      R(g, -0.45, 2.3, -0.25, 0.35, 2.62, 0.2, 0.04, W.fabricRed);        // suitcase on top
      B(g, -0.15, 2.62, -0.03, 0.05, 2.66, 0.0, M.black, false);
      put(g, x, z, Math.PI / 2);
      solid(g);
    });
  }

  function dressingTable(x: number, z: number) {
    k.model('Dressing table with mirror', 'Home furniture', () => {
      const g = grp();
      const pink = k.mat('#f0e6ef');
      B(g, -0.65, 0.08, -0.35, 0.65, 0.78, 0.0, pink);
      B(g, -0.68, 0.78, -0.37, 0.68, 0.82, 0.02, pink);
      for (let i = 0; i < 3; i++) { B(g, -0.6 + i * 0.41, 0.15, 0.0, -0.22 + i * 0.41, 0.7, 0.02, k.mat('#e8d6e4'), false); S(g, -0.41 + i * 0.41, 0.45, 0.04, 0.025, M.brass, [1, 1, 1], 8); }
      mesh(g, new THREE.CircleGeometry(0.42, 28), k.mat('#cfe3ea', { rough: 0.05, metal: 0.3 }), [0, 1.35, -0.33], [0, 0, 0], [0.85, 1.15, 1], false); // mirror
      T(g, [0, 1.35, -0.33], 0.42, 0.03, pink, [0, 0, 0], Math.PI * 2, 28).scale.set(0.85, 1.15, 1);
      for (const [a, c] of [[-0.45, '#d46a92'], [-0.3, '#7e57c2'], [0.4, '#ffd23d']] as const) { C(g, a, 0.82, -0.15, 0.04, 0.04, 0.14, k.mat(c), 10); C(g, a, 0.96, -0.15, 0.02, 0.02, 0.04, M.brass, 8); } // bottles
      C(g, 0, 0, 0.45, 0.2, 0.2, 0.42, pink, 14); C(g, 0, 0.42, 0.45, 0.22, 0.22, 0.06, W.fabricPink, 14); // stool
      put(g, x, z);
      solid(g.children[0], 0, 0.82);
    });
  }

  function ringLight(x: number, z: number) {
    k.model('Ring light', 'Decor', () => {
      const g = grp();
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(g, [Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [0, 0.55, 0], 0.025, M.black); }
      C(g, 0, 0.5, 0, 0.022, 0.03, 1.1, M.black, 8);
      dyn(T(g, [0, 1.75, 0], 0.24, 0.035, W.lamp, [0, 0, 0], Math.PI * 2, 28));
      B(g, -0.04, 1.6, -0.01, 0.04, 1.75, 0.01, M.black);                // phone clamp
      R(g, -0.04, 1.68, -0.005, 0.04, 1.84, 0.012, 0.01, M.darkPlastic); // phone
      put(g, x, z);
    });
  }

  function beanbag(x: number, z: number) {
    k.model('Beanbag', 'Home furniture', () => {
      const g = grp();
      S(g, 0, 0.32, 0, 0.5, W.fabricMustard, [1, 0.68, 1], 20);
      S(g, 0, 0.42, 0.12, 0.36, W.fabricMustard, [1, 0.55, 0.9], 18);   // seat hollow lip
      S(g, 0, 0.55, -0.22, 0.32, W.fabricMustard, [1.1, 0.8, 0.6], 16); // backrest bulge
      T(g, [0, 0.3, 0], 0.48, 0.015, k.mat('#a87a22'), [Math.PI / 2, 0, 0], Math.PI * 2, 28); // seam
      T(g, [0, 0.62, -0.42], 0.06, 0.012, k.mat('#a87a22'), [0, 0, 0], Math.PI);           // handle loop
      put(g, x, z, 0.6);
    });
  }

  function radioCabinet(x: number, z: number) {
    k.model('Cabinet with radio', 'Home furniture', () => {
      const g = grp();
      B(g, -0.65, 0.06, -0.27, 0.65, 1.4, 0.27, darkWood);
      B(g, -0.68, 1.4, -0.29, 0.68, 1.44, 0.29, darkWood);
      B(g, -0.62, 0, -0.25, 0.62, 0.06, 0.25, M.black);
      for (const s of [-1, 1]) { B(g, s > 0 ? 0.01 : -0.6, 0.12, 0.27, s > 0 ? 0.6 : -0.01, 1.32, 0.29, wood, false); S(g, s * 0.07, 0.7, 0.31, 0.025, M.brass, [1, 1, 1], 8); }
      const r = k.mat('#6b4a2a');
      R(g, -0.25, 1.44, -0.12, 0.25, 1.68, 0.12, 0.03, r);                 // radio body
      mesh(g, new THREE.CircleGeometry(0.08, 18), k.mat('#c9b38a'), [-0.1, 1.56, 0.121], [0, 0, 0], [1, 1, 1], false); // speaker cloth
      B(g, 0.04, 1.58, 0.12, 0.2, 1.62, 0.125, k.mat('#f0e2b6'), false); // dial window
      for (const a of [0.07, 0.17]) C(g, a, 1.5, 0.12, 0.018, 0.018, 0.02, M.black, 8).rotation.x = Math.PI / 2;
      bar(g, [0.2, 1.68, -0.05], [0.35, 2.1, -0.1], 0.008, M.chrome);     // antenna
      R(g, -0.55, 1.44, -0.15, -0.33, 1.72, 0.0, 0.02, k.mat('#d9c9a0')); // framed photo
      put(g, x, z, -Math.PI / 2);
      solid(g.children[0]);
    });
  }

  function washbasin(x: number, z: number) {
    k.model('Washbasin', 'Home furniture', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.12, 0.16, 0.7, W.ceramic, 14);                    // pedestal
      mesh(g, new THREE.CylinderGeometry(0.32, 0.22, 0.18, 20, 1, true), W.ceramic, [0, 0.8, 0], [0, 0, 0], [1.1, 1, 0.8]); // bowl
      T(g, [0, 0.89, 0], 0.33, 0.025, W.ceramic, [Math.PI / 2, 0, 0], Math.PI * 2, 24).scale.set(1.1, 0.8, 1);
      C(g, 0, 0.72, 0, 0.2, 0.2, 0.02, k.mat('#cfd8dc'), 16);            // basin floor
      C(g, 0, 0.88, -0.24, 0.02, 0.025, 0.18, M.chrome, 8); bar(g, [0, 1.05, -0.24], [0, 1.03, -0.12], 0.025, M.chrome); // tap
      B(g, -0.3, 1.3, -0.34, 0.3, 1.9, -0.32, k.mat('#cfe3ea', { rough: 0.05, metal: 0.3 }), false); // mirror
      B(g, -0.32, 1.28, -0.35, 0.32, 1.92, -0.34, M.white, false);
      B(g, 0.2, 0.9, -0.28, 0.32, 0.93, -0.2, M.white); B(g, 0.22, 0.93, -0.27, 0.3, 0.96, -0.21, k.mat('#ff9fbf')); // soap dish + soap
      put(g, x, z);
      k.colliders.push({ minX: x - 0.35, maxX: x + 0.35, minZ: z - 0.35, maxZ: z + 0.35, maxY: 0.9 });
    });
  }

  function bucket(x: number, z: number) {
    k.model('Bucket', 'Decor', () => {
      const g = grp();
      mesh(g, new THREE.CylinderGeometry(0.25, 0.2, 0.45, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#3d5a99', roughness: 0.6, side: THREE.DoubleSide }), [0, 0.225, 0]);
      C(g, 0, 0, 0, 0.2, 0.2, 0.02, W.fabricBlue, 20);
      T(g, [0, 0.45, 0], 0.25, 0.015, W.fabricBlue, [Math.PI / 2, 0, 0], Math.PI * 2, 24);
      mesh(g, new THREE.CircleGeometry(0.235, 20), M.water, [0, 0.36, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
      T(g, [0, 0.45, 0], 0.25, 0.008, M.steel, [0, 0, 0], Math.PI);       // handle
      C(g, 0.38, 0, 0.05, 0.07, 0.07, 0.16, W.fabricRed, 12);            // mug
      T(g, [0.47, 0.09, 0.05], 0.04, 0.012, W.fabricRed, [0, 0, 0], Math.PI * 2, 10);
      put(g, x, z);
    });
  }

  // =================================================================== DATA CENTER
  function dcDoor(x: number, z: number) {
    return k.model('Data Center door', 'Data Center', () => {
      const g = grp();
      const panel = k.mat('#6d8c96', { metal: 0.3, rough: 0.35 });
      const door = B(g, -0.11, 0, -1.1, 0.11, 2.8, 1.1, panel);          // the door itself (hidden when unlocked)
      door.userData.dynamic = true;
      const inGroup = (o: THREE.Mesh) => { door.add(o); o.position.sub(door.position); o.userData.dynamic = true; return o; };
      inGroup(B(g, 0.11, 1.4, -0.9, 0.13, 2.4, -0.15, M.glassClear, false));
      inGroup(B(g, 0.11, 1.4, 0.15, 0.13, 2.4, 0.9, M.glassClear, false));
      inGroup(B(g, 0.11, 0.0, -0.02, 0.14, 2.8, 0.02, M.black, false));   // centre seam
      inGroup(B(g, 0.12, 1.1, -0.25, 0.17, 1.2, -0.05, M.chrome, false)); // handles
      inGroup(B(g, 0.12, 1.1, 0.05, 0.17, 1.2, 0.25, M.chrome, false));
      inGroup(B(g, 0.11, 0.15, -1.05, 0.13, 0.3, 1.05, k.mat('#f2c230'), false)); // hazard stripe
      B(g, -0.15, 2.8, -1.25, 0.18, 3.0, 1.25, M.darkPlastic);            // frame
      for (const s of [-1, 1]) B(g, -0.15, 0, s * 1.1 - (s > 0 ? 0 : 0.15), 0.18, 2.8, s * 1.1 + (s > 0 ? 0.15 : 0), M.darkPlastic);
      put(g, x, z);
      return door;
    });
  }

  function keypad(x: number, z: number) {
    k.model('Door keypad', 'Data Center', () => {
      const g = grp();
      R(g, -0.03, 1.2, -0.17, 0.05, 1.75, 0.17, 0.02, M.darkPlastic);
      B(g, 0.05, 1.58, -0.12, 0.06, 1.7, 0.12, W.teal, false);       // screen
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) B(g, 0.05, 1.3 + r * 0.08, -0.1 + c * 0.08, 0.065, 1.36 + r * 0.08, -0.05 + c * 0.08, k.mat('#c9ced4'), false);
      C(g, 0.06, 1.24, 0, 0.03, 0.03, 0.01, k.mat('#45e0c0', { emissive: '#45e0c0', emissiveIntensity: 0.4 }), 14).rotation.z = Math.PI / 2; // fingerprint pad
      put(g, x, z);
    });
  }

  function serverRack(x: number, z: number, idx: number) {
    k.model('Server rack', 'Data Center', () => {
      const g = grp();
      B(g, 0, 0.05, 0, 1.2, 2.4, 0.9, k.mat('#14191d', { metal: 0.6, rough: 0.4 }));
      B(g, 0.02, 0, 0.02, 1.18, 0.05, 0.88, M.black);
      B(g, 0, 2.4, 0, 1.2, 2.46, 0.9, k.mat('#1e252a', { metal: 0.6 }));
      for (let i = 0; i < 6; i++) {
        const y = 0.25 + i * 0.35;
        B(g, 0.08, y, 0.9, 1.12, y + 0.26, 0.92, k.mat('#2a323a', { metal: 0.5 }), false); // server unit
        for (let v = 0; v < 4; v++) B(g, 0.45 + v * 0.14, y + 0.06, 0.92, 0.55 + v * 0.14, y + 0.2, 0.925, M.black, false); // vents
        for (const s of [0.1, 1.06]) B(g, s, y + 0.08, 0.92, s + 0.04, y + 0.18, 0.95, M.chrome, false); // pull handles
        const ledM = (i + idx) % 3 === 0 ? W.teal : k.mat('#ff8a3d', { emissive: '#ff8a3d', emissiveIntensity: 1 });
        const m = B(g, 0.15, y + 0.05, 0.92, 0.3, y + 0.11, 0.94, ledM, false);
        m.userData.dynamic = true;
        const ph = rnd() * 6;
        animated.push((t) => { m.visible = Math.sin(t * (2 + i) + ph) > -0.3; });
      }
      B(g, 0.0, 0.05, 0.92, 0.02, 2.4, 0.96, M.chrome, false); B(g, 1.18, 0.05, 0.92, 1.2, 2.4, 0.96, M.chrome, false); // door hinges/frame
      C(g, 0.6, 2.46, 0.45, 0.2, 0.2, 0.03, M.black, 16);                  // roof fan
      put(g, x, z);
      k.colliders.push({ minX: x, maxX: x + 1.2, minZ: z, maxZ: z + 0.9, maxY: 2.4 });
    });
  }

  function guardianConsole(x: number, z: number) {
    k.model('Guardian console', 'Data Center', () => {
      const g = grp();
      R(g, -0.85, 0, -1.8, 0.85, 0.9, 1.8, 0.06, W.dcWall);
      B(g, -0.9, 0.9, -1.85, 0.95, 0.96, 1.85, M.darkPlastic);            // desk top
      B(g, 0.9, 0.905, -1.8, 0.96, 0.915, 1.8, k.mat('#45e0c0', { emissive: '#45e0c0', emissiveIntensity: 0.25 }), false); // edge glow
      dyn(B(g, -0.75, 1.2, -1.6, -0.7, 2.6, 1.6, W.screen, false));      // main screen, facing the guardian (+x)
      B(g, -0.82, 1.15, -1.65, -0.75, 2.65, 1.65, M.black);               // its bezel
      for (const s of [-1, 1]) B(g, -0.82, 0.96, s * 1.2 - 0.05, -0.76, 1.15, s * 1.2 + 0.05, M.black); // screen legs
      for (const s of [-1, 1]) { const sm = dyn(B(g, -0.45, 1.0, s * 1.2 - 0.4, -0.41, 1.45, s * 1.2 + 0.4, W.screen)); sm.rotation.y = -s * 0.4; }
      B(g, 0.25, 0.96, -0.35, 0.45, 0.99, 0.35, M.darkPlastic);            // keyboard
      C(g, -0.1, 0.96, 0, 0.12, 0.15, 0.05, M.chrome, 18);                 // holo emitter
      const holo = dyn(mesh(g, new THREE.ConeGeometry(0.22, 0.5, 18, 1, true), k.mat('#45e0c0', { emissive: '#45e0c0', emissiveIntensity: 0.8, transparent: true, opacity: 0.35 }), [-0.1, 1.28, 0], [Math.PI, 0, 0], [1, 1, 1], false));
      animated.push((t) => { holo.rotation.y = t * 0.8; });
      put(g, x, z);
      k.colliders.push({ minX: x - 0.85, maxX: x + 0.85, minZ: z - 1.8, maxZ: z + 1.8, maxY: 1 });
    });
  }

  // =================================================================== SCHOOL
  function gateArch() {
    k.model('School gate arch', 'School', () => {
      const g = grp();
      for (const s of [-1, 1]) {
        const cx = s * 3.6;
        B(g, cx - 0.32, 0, 19.52, cx + 0.32, 0.3, 20.48, W.stone);        // base
        B(g, cx - 0.2, 0.3, 19.6, cx + 0.2, 4.2, 20.4, W.schoolBand);     // pillar
        for (let i = 0; i < 3; i++) B(g, cx - 0.22, 1 + i * 1.05, 19.58, cx + 0.22, 1.06 + i * 1.05, 20.42, k.mat('#e8c9a8'), false); // pillar bands
        B(g, cx - 0.3, 4.8, 19.55, cx + 0.3, 4.95, 20.45, k.mat('#e8c9a8')); // cap
        mesh(g, new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), k.mat('#e2b84a', { metal: 0.6, rough: 0.3 }), [cx, 4.95, 20]); // dome finial
        // open gate leaf, swung back against the boundary wall
        const leaf = grp();
        const iron = k.mat('#2d3136', { metal: 0.6, rough: 0.5 });
        B(leaf, 0, 0.1, -0.03, 2.6, 0.18, 0.03, iron); B(leaf, 0, 1.8, -0.03, 2.6, 1.88, 0.03, iron); B(leaf, 2.52, 0.1, -0.03, 2.6, 1.88, 0.03, iron);
        for (let i = 0; i < 8; i++) { B(leaf, 0.15 + i * 0.3, 0.18, -0.015, 0.18 + i * 0.3, 1.95, 0.015, iron, false); mesh(leaf, new THREE.ConeGeometry(0.04, 0.12, 4), k.mat('#e2b84a', { metal: 0.6 }), [0.165 + i * 0.3, 2.0, 0]); }
        leaf.position.set(cx + s * 0.2, 0, 20.75); leaf.rotation.y = s > 0 ? 0 : Math.PI;
        g.add(leaf);
      }
      B(g, -3.8, 4.2, 19.7, 3.8, 4.8, 20.3, W.schoolBand);                 // lintel beam
      B(g, -3.95, 4.8, 19.62, 3.95, 4.9, 20.38, k.mat('#e8c9a8'));         // cornice
      put(g, 0, 0);
      for (const s of [-1, 1]) k.colliders.push({ minX: s * 3.6 - 0.32, maxX: s * 3.6 + 0.32, minZ: 19.52, maxZ: 20.48, maxY: 4.2 });
    });
  }

  function flagpole(x: number, z: number) {
    k.model('Flagpole with Indian flag', 'School', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.9, 0.95, 0.2, W.stone, 8); C(g, 0, 0.2, 0, 0.6, 0.65, 0.2, k.mat('#d8cfbd'), 8); C(g, 0, 0.4, 0, 0.35, 0.4, 0.2, W.stone, 8); // 3-step platform
      C(g, 0, 0.6, 0, 0.05, 0.08, 8.6, W.steel, 12);
      S(g, 0, 9.25, 0, 0.1, k.mat('#e2b84a', { metal: 0.7, rough: 0.3 }));
      bar(g, [0.08, 1.4, 0], [0.08, 8.7, 0], 0.012, M.white);              // halyard rope
      B(g, 0.06, 1.3, -0.05, 0.12, 1.5, 0.05, M.chrome);                   // cleat
      const flag = new THREE.Group();
      ['#ff9933', '#ffffff', '#138808'].forEach((c, i) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.4), new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); b.position.set(0.9, -i * 0.4, 0); flag.add(b); });
      const navy = new THREE.MeshBasicMaterial({ color: '#000080', side: THREE.DoubleSide });
      // Ashoka chakra: ring + 24 spokes merged into one mesh (one draw call)
      const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.09, 0.12, 24).translate(0, 0, -0.002)];
      for (let i = 0; i < 12; i++) parts.push(new THREE.PlaneGeometry(0.012, 0.2).rotateZ((i / 12) * Math.PI));
      const chakra = new THREE.Mesh(mergeGeometries(parts.map((p) => p.toNonIndexed()), false)!, navy); chakra.position.set(0.9, -0.4, 0.012); flag.add(chakra); // 24 spokes
      flag.position.set(0, 8.7, 0);
      g.add(flag);
      g.traverse((o) => { if (o === flag || flag.children.includes(o)) o.userData.dynamic = true; });
      animated.push((t) => { flag.rotation.y = Math.sin(t * 1.3) * 0.25; });
      put(g, x, z);
      k.collide(x - 0.9, z - 0.9, x + 0.9, z + 0.9);
    });
  }

  function lawn(x: number) {
    k.model('Lawn patch', 'Outdoor', () => {
      const g = grp();
      B(g, -10, 0, -1.5, 10, 0.08, 1.5, W.green, false);
      for (const s of [-1, 1]) { B(g, -10.1, 0, s * 1.5 - 0.08, 10.1, 0.14, s * 1.5 + 0.08, W.stone, false); B(g, s * 10 - 0.08, 0, -1.5, s * 10 + 0.08, 0.14, 1.5, W.stone, false); } // kerbs
      for (let i = 0; i < 10; i++) mesh(g, new THREE.ConeGeometry(0.08, 0.25, 5), W.leaf, [-9 + i * 2 + rnd(), 0.2, (rnd() - 0.5) * 2], [0, 0, 0], [1, 1, 1], false); // grass tufts
      put(g, x, 22);
    });
  }

  /** Reception counter, len m long. rot = the way its front (visitor side) faces: π = -z (the default), ±π/2 = ∓x. */
  function receptionDesk(x: number, z: number, rot = Math.PI, len = 6) {
    k.model('Reception desk', 'School furniture', () => {
      const g = grp(), h = len / 2;
      B(g, -h, 0, -0.4, h, 1.05, 0.4, darkWood);
      B(g, -h - 0.1, 1.05, -0.5, h + 0.1, 1.12, 0.5, k.mat('#e8dcc4'));     // counter top
      B(g, -h, 0.1, 0.4, h, 0.95, 0.43, wood, false);                       // front panel
      const n = Math.max(2, Math.round(len / 1.2));
      for (let i = 0; i < n; i++) B(g, -h + 0.2 + i * (len / n), 0.15, 0.43, -h + (i + 1) * (len / n) - 0.2, 0.9, 0.45, darkWood, false); // panel insets
      const plaque = k.text('Reception · स्वागत', { size: 1.4, color: '#fff4d6', bg: '#8f3f2b', width: 512, height: 96 }); plaque.position.set(0, 0.7, 0.46); g.add(plaque);
      const e = h / 3;
      C(g, -e * 2.2, 1.12, 0, 0.07, 0.08, 0.05, M.chrome, 14); S(g, -e * 2.2, 1.18, 0, 0.02, M.chrome, [1, 1, 1], 8); // service bell
      B(g, -e * 1.2, 1.12, -0.25, -e * 1.2 + 0.6, 1.16, 0.15, k.mat('#1d3a8a'), false); B(g, -e * 1.2 + 0.02, 1.16, -0.23, -e * 1.2 + 0.58, 1.17, 0.13, M.paper, false); // visitor register
      R(g, e * 0.8 - 0.15, 1.12, -0.2, e * 0.8 + 0.15, 1.2, 0.05, 0.02, M.darkPlastic); bar(g, [e * 0.8 - 0.15, 1.22, -0.08], [e * 0.8 + 0.15, 1.22, -0.08], 0.04, M.darkPlastic); // phone
      B(g, e * 1.8, 1.12, -0.35, e * 1.8 + 0.7, 1.6, -0.3, M.black); dyn(B(g, e * 1.8 + 0.04, 1.16, -0.3, e * 1.8 + 0.66, 1.56, -0.29, W.screen, false)); B(g, e * 1.8 + 0.3, 1.12, -0.45, e * 1.8 + 0.4, 1.14, -0.3, M.black);
      put(g, x, z, rot);
      const across = Math.abs(Math.sin(rot)) > 0.5;
      k.colliders.push(across ? { minX: x - 0.4, maxX: x + 0.4, minZ: z - h, maxZ: z + h, maxY: 1.12 } : { minX: x - h, maxX: x + h, minZ: z - 0.4, maxZ: z + 0.4, maxY: 1.12 });
    });
  }

  function noticeBoard(x: number, z: number) {
    k.model('Notice board', 'School', () => {
      const g = grp();
      const nb = B(g, -1.2, 1.0, -0.05, 1.2, 2.4, 0.05, k.mat('#a07a4a')); nb.userData.dynamic = true;
      for (const [a, b, w, h] of [[0, 2.42, 2.5, 0.06], [0, 0.98, 2.5, 0.06], [-1.22, 1.7, 0.06, 1.5], [1.22, 1.7, 0.06, 1.5]]) Bc(g, a, b, 0.04, w, h, 0.06, darkWood, false);
      const papers = [W.white, W.fabricMustard, W.tileBlue, M.paper, k.mat('#ffd6e0'), W.white];
      for (let i = 0; i < 6; i++) {
        const px = -1.0 + (i % 3) * 0.72, py = 1.25 + Math.floor(i / 3) * 0.6;
        const p = B(g, px, py, 0.06, px + 0.5, py + 0.45, 0.07, papers[i], false); p.rotation.z = (rnd() - 0.5) * 0.12;
        S(g, px + 0.25, py + 0.42, 0.08, 0.02, [W.red, W.fabricBlue, k.mat('#2e7d32')][i % 3], [1, 1, 1], 8); // pins
        B(g, px + 0.05, py + 0.25, 0.07, px + 0.45, py + 0.28, 0.071, M.black, false); // headline line
      }
      put(g, x, z, Math.PI);
    });
  }

  function labDesk(x: number, z: number) {
    k.model('Computer lab desk', 'School furniture', () => {
      const g = grp();
      const lam = k.mat('#d8d2c8'), side = k.mat('#9aa3ad', { metal: 0.4 });
      B(g, 0, 0.72, 0, 3, 0.76, 0.8, lam);
      for (const a of [0.02, 1.48, 2.94]) B(g, a, 0, 0.05, a + 0.04, 0.72, 0.75, side);
      B(g, 0.06, 0.35, 0.02, 2.94, 0.7, 0.05, lam, false);                 // modesty panel
      B(g, 0.1, 0.6, 0.06, 2.9, 0.63, 0.2, M.black, false);                 // cable tray
      for (let s = 0; s < 2; s++) {
        const sx = 0.4 + s * 1.5;
        B(g, sx, 0.76, 0.42, sx + 0.8, 0.785, 0.62, M.darkPlastic, false);  // keyboard
        R(g, sx + 0.9, 0.76, 0.45, sx + 0.98, 0.8, 0.57, 0.02, M.darkPlastic); // mouse
        B(g, sx + 0.1, 0.0, 0.1, sx + 0.32, 0.45, 0.55, M.darkPlastic);     // CPU under the desk
        B(g, sx + 0.27, 0.38, 0.55, sx + 0.3, 0.41, 0.552, W.teal, false);
      }
      put(g, x, z);
      k.colliders.push({ minX: x, maxX: x + 3, minZ: z, maxZ: z + 0.8, maxY: 0.76 });
    });
  }

  function labMonitor(sx: number, z: number) {
    k.model('Lab computer monitor', 'Computer', () => {
      const g = grp();
      R(g, 0, 0.82, 0.15, 0.8, 1.32, 0.2, 0.015, W.black);                 // bezel
      dyn(B(g, 0.04, 0.85, 0.2, 0.76, 1.29, 0.205, W.screen, false));
      B(g, 0.37, 0.76, 0.1, 0.43, 0.86, 0.14, M.darkPlastic);              // neck
      B(g, 0.25, 0.76, 0.03, 0.55, 0.775, 0.22, M.darkPlastic);            // foot
      B(g, 0.36, 1.32, 0.17, 0.44, 1.35, 0.2, M.black); S(g, 0.4, 1.335, 0.205, 0.006, W.teal, [1, 1, 1], 6); // webcam
      put(g, sx, z);
    });
  }

  function board(kind: 'Whiteboard' | 'Blackboard', p1: [number, number], len: number, along: 'x' | 'z', facing: number, y1 = 1.0, y2 = 2.6) {
    k.model(kind, 'School', () => {
      const g = grp();
      const surf = kind === 'Whiteboard' ? W.whiteboard : W.board;
      const frame = kind === 'Whiteboard' ? M.chrome : wood;
      B(g, -len / 2, y1, -0.025, len / 2, y2, 0.025, surf);
      Bc(g, 0, y2 + 0.03, 0.01, len + 0.08, 0.06, 0.06, frame, false); Bc(g, 0, y1 - 0.03, 0.01, len + 0.08, 0.06, 0.06, frame, false);
      for (const s of [-1, 1]) Bc(g, s * (len / 2 + 0.01), (y1 + y2) / 2, 0.01, 0.06, y2 - y1 + 0.1, 0.06, frame, false);
      B(g, -len / 2, y1 - 0.08, 0.02, len / 2, y1 - 0.05, 0.12, frame, false);   // tray
      const c1 = kind === 'Whiteboard' ? W.red : M.white, c2 = kind === 'Whiteboard' ? W.fabricBlue : k.mat('#ffd23d');
      bar(g, [-0.3, y1 - 0.03, 0.07], [-0.1, y1 - 0.03, 0.08], 0.02, c1); bar(g, [0.0, y1 - 0.03, 0.07], [0.18, y1 - 0.03, 0.06], 0.02, c2);
      B(g, 0.4, y1 - 0.05, 0.04, 0.6, y1 + 0.0, 0.1, k.mat('#5b3a22')); B(g, 0.4, y1 - 0.05, 0.08, 0.6, y1 - 0.02, 0.1, k.mat('#cfcfcf'), false); // duster
      if (kind === 'Blackboard') for (let i = 0; i < 3; i++) B(g, -len / 2 + 0.3, y2 - 0.35 - i * 0.25, 0.026, -len / 2 + 1.2 + i * 0.3, y2 - 0.32 - i * 0.25, 0.027, k.mat('#cfd8cf', { rough: 1 }), false); // chalk writing
      const [px, pz] = p1;
      put(g, px, pz, along === 'x' ? (facing > 0 ? 0 : Math.PI) : (facing > 0 ? Math.PI / 2 : -Math.PI / 2));
    });
  }

  function serverCabinet(x: number, z: number) {
    k.model('Lab server cabinet', 'Computer', () => {
      const g = grp();
      B(g, -0.8, 0.06, -0.5, 0.8, 2.0, 0.5, k.mat('#14191d', { metal: 0.6, rough: 0.4 }));
      for (const [a, b] of [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]]) B(g, a - 0.05, 0, b - 0.05, a + 0.05, 0.06, b + 0.05, M.black);
      B(g, -0.75, 0.1, 0.5, 0.75, 1.95, 0.52, k.mat('#1e252a', { metal: 0.5 }), false); // door
      for (let i = 0; i < 6; i++) B(g, -0.6, 0.4 + i * 0.22, 0.52, 0.5, 0.45 + i * 0.22, 0.525, M.black, false); // vents
      B(g, 0.6, 0.9, 0.52, 0.65, 1.2, 0.56, M.chrome, false);              // handle
      for (let i = 0; i < 3; i++) { const l = dyn(B(g, -0.6 + i * 0.1, 1.82, 0.52, -0.55 + i * 0.1, 1.86, 0.53, i === 2 ? k.mat('#ff8a3d', { emissive: '#ff8a3d', emissiveIntensity: 1 }) : W.teal, false)); const ph = i; animated.push((t) => { l.visible = Math.sin(t * 3 + ph) > -0.5; }); }
      put(g, x, z, Math.PI);
      solid(g);
    });
  }

  function readingTable(x: number, z: number) {
    k.model('Library reading table', 'School furniture', () => {
      const g = grp();
      R(g, -2, 0.72, -0.75, 2, 0.78, 0.75, 0.02, wood);
      for (const [a, b] of [[-1.85, -0.6], [1.85, -0.6], [-1.85, 0.6], [1.85, 0.6]]) B(g, a - 0.05, 0, b - 0.05, a + 0.05, 0.72, b + 0.05, darkWood);
      for (const s of [-1, 1]) B(g, s * 1.85 - 0.02, 0.15, -0.6, s * 1.85 + 0.02, 0.2, 0.6, darkWood, false);
      B(g, -1.85, 0.15, -0.02, 1.85, 0.2, 0.02, darkWood, false);
      const green = k.mat('#2e7d4f', { rough: 0.3 });
      for (const a of [-1, 1]) { C(g, a, 0.78, 0, 0.08, 0.1, 0.03, M.brass, 12); C(g, a, 0.81, 0, 0.012, 0.012, 0.3, M.brass, 6); mesh(g, new THREE.CylinderGeometry(0.09, 0.09, 0.3, 14, 1, false, 0, Math.PI), green, [a, 1.12, 0], [0, 0, Math.PI / 2]); } // banker's lamps
      for (const [a, b] of [[-0.3, -0.35], [0.4, 0.35]]) { B(g, a - 0.18, 0.78, b - 0.12, a, 0.8, b + 0.12, M.paper, false); B(g, a, 0.78, b - 0.12, a + 0.18, 0.8, b + 0.12, M.paper, false); B(g, a - 0.005, 0.78, b - 0.12, a + 0.005, 0.79, b + 0.12, W.red, false); } // open books
      put(g, x, z);
      k.colliders.push({ minX: x - 2, maxX: x + 2, minZ: z - 0.75, maxZ: z + 0.75, maxY: 0.78 });
    });
  }

  function staffTable(x: number, z: number) {
    k.model('Staff meeting table', 'School furniture', () => {
      const g = grp();
      R(g, -4, 0.72, -1.2, 4, 0.78, 1.2, 0.03, darkWood);
      for (const a of [-3.6, 0, 3.6]) for (const b of [-0.95, 0.95]) B(g, a - 0.06, 0, b - 0.06, a + 0.06, 0.72, b + 0.06, darkWood);
      B(g, -3.7, 0.62, -0.97, 3.7, 0.72, -0.93, darkWood, false); B(g, -3.7, 0.62, 0.93, 3.7, 0.72, 0.97, darkWood, false);
      for (const [a, b, c] of [[-2.8, -0.6, '#3d5a99'], [-0.8, 0.6, '#d9a13b'], [1.3, -0.6, '#2f8f83'], [3, 0.6, '#b33a3a']] as const) B(g, a, 0.78, b - 0.15, a + 0.35, 0.82, b + 0.15, k.mat(c), false); // files
      for (const a of [-1.8, 2.2]) { C(g, a, 0.78, 0, 0.04, 0.04, 0.24, k.mat('#cfe9f5', { transparent: true, opacity: 0.6 }), 10); C(g, a, 1.02, 0, 0.025, 0.025, 0.03, k.mat('#1d3a8a'), 8); } // bottles
      B(g, -0.4, 0.78, -0.2, 0.4, 0.8, 0.2, M.steel); for (let i = 0; i < 4; i++) C(g, -0.25 + i * 0.17, 0.8, 0, 0.04, 0.032, 0.08, M.white, 10); // tea tray + cups
      put(g, x, z);
      k.colliders.push({ minX: x - 4, maxX: x + 4, minZ: z - 1.2, maxZ: z + 1.2, maxY: 0.78 });
    });
  }

  function almirah(x: number, z: number) {
    k.model('Steel almirah', 'School furniture', () => {
      const g = grp();
      const grey = k.mat('#7f8c8d', { metal: 0.5 });
      B(g, -1.1, 0.08, -0.45, 1.1, 2.2, 0.45, grey);
      B(g, -1.12, 2.2, -0.47, 1.12, 2.26, 0.47, grey);
      B(g, -1.08, 0, -0.43, 1.08, 0.08, 0.43, M.black);
      for (const s of [-1, 1]) B(g, s > 0 ? 0.01 : -1.06, 0.12, 0.45, s > 0 ? 1.06 : -0.01, 2.15, 0.47, k.mat('#8c9a9b', { metal: 0.5 }), false);
      B(g, -0.03, 0.9, 0.47, 0.03, 1.4, 0.52, M.chrome); C(g, 0.12, 1.15, 0.48, 0.03, 0.03, 0.03, M.brass, 10).rotation.x = Math.PI / 2; // handle + lock
      for (let i = 0; i < 4; i++) B(g, -0.8, 1.7 + i * 0.07, 0.47, -0.3, 1.72 + i * 0.07, 0.475, M.black, false); // vents
      put(g, x, z, -Math.PI / 2);
      solid(g);
    });
  }

  function waterCooler(x: number, z: number) {
    k.model('Water cooler', 'School', () => {
      const g = grp();
      const st = k.mat('#b9c2c8', { metal: 0.7, rough: 0.3 });
      B(g, -0.4, 0.1, -0.3, 0.4, 1.2, 0.3, st);
      B(g, -0.38, 0, -0.28, 0.38, 0.1, 0.28, M.black);
      B(g, -0.42, 1.2, -0.32, 0.42, 1.25, 0.32, st);
      for (let i = 0; i < 3; i++) { C(g, -0.22 + i * 0.22, 0.85, 0.3, 0.02, 0.02, 0.06, M.chrome, 8).rotation.x = Math.PI / 2; B(g, -0.24 + i * 0.22, 0.82, 0.33, -0.2 + i * 0.22, 0.86, 0.36, k.mat('#1d3a8a'), false); }
      B(g, -0.36, 0.45, 0.3, 0.36, 0.5, 0.45, st);                         // drip tray
      for (let i = 0; i < 5; i++) B(g, -0.3, 0.2 + i * 0.04, 0.3, 0.3, 0.215 + i * 0.04, 0.305, M.black, false); // grille
      const sign = k.text('पीने का पानी · Drinking water', { size: 0.7, color: '#fff', bg: '#1d6e78', width: 512, height: 96 }); sign.position.set(0, 1.05, 0.305); g.add(sign);
      put(g, x, z, Math.PI);
      solid(g);
    });
  }

  function scienceBench(z: number) {
    k.model('Science lab bench with flasks', 'School furniture', () => {
      const g = grp();
      const slate = k.mat('#2e3b3f');
      B(g, 24, 0.85, z, 34, 0.9, z + 1.2, slate);                          // worktop
      B(g, 24.1, 0.08, z + 0.05, 33.9, 0.85, z + 1.15, k.mat('#d8d2c4'));   // base cabinets
      for (let i = 0; i < 8; i++) { B(g, 24.2 + i * 1.22, 0.15, z + 1.15, 25.3 + i * 1.22, 0.8, z + 1.17, k.mat('#c9c0ae'), false); B(g, 24.7 + i * 1.22, 0.6, z + 1.17, 24.8 + i * 1.22, 0.63, z + 1.19, M.chrome, false); }
      B(g, 28.6, 0.88, z + 0.35, 29.4, 0.91, z + 0.85, M.black, false);   // sink
      bar(g, [29, 0.9, z + 0.25], [29, 1.25, z + 0.25], 0.03, M.chrome); bar(g, [29, 1.25, z + 0.25], [29, 1.22, z + 0.45], 0.03, M.chrome);
      for (const a of [26, 32]) { C(g, a, 0.9, z + 0.15, 0.02, 0.025, 0.12, M.brass, 8); C(g, a + 0.1, 0.9, z + 0.15, 0.02, 0.025, 0.12, M.brass, 8); } // gas taps
      for (let i = 0; i < 8; i++) {
        const fx = 24.6 + i * 1.2, liquid = k.mat(['#7bdc5b', '#ff5d8f', '#3dd6ff'][i % 3], { transparent: true, opacity: 0.75, rough: 0.1 });
        if (i % 2) { mesh(g, new THREE.ConeGeometry(0.11, 0.22, 14, 1, true), M.glassClear, [fx, 1.01, z + 0.6], [0, 0, 0], [1, 1, 1], false); C(g, fx, 1.12, z + 0.6, 0.025, 0.025, 0.1, M.glassClear, 8); mesh(g, new THREE.ConeGeometry(0.08, 0.1, 14), liquid, [fx, 0.96, z + 0.6], [0, 0, 0], [1, 1, 1], false); } // conical flask
        else { C(g, fx, 0.9, z + 0.6, 0.07, 0.07, 0.26, M.glassClear, 12); C(g, fx, 0.9, z + 0.6, 0.065, 0.065, 0.12 + (i % 3) * 0.04, liquid, 12); } // beaker
      }
      B(g, 30.7, 0.9, z + 0.4, 31.3, 0.95, z + 0.55, wood);                // test-tube rack
      for (let i = 0; i < 5; i++) C(g, 30.8 + i * 0.1, 0.92, z + 0.47, 0.018, 0.018, 0.22, k.mat(['#ff5d8f', '#3dd6ff', '#ffd23d'][i % 3], { transparent: true, opacity: 0.8 }), 6);
      put(g, 0, 0);
      k.colliders.push({ minX: 24, maxX: 34, minZ: z, maxZ: z + 1.2, maxY: 0.9 });
    });
  }

  function teacherDesk(x: number, z: number) {
    k.model("Teacher's desk", 'School furniture', () => {
      const g = grp();
      R(g, -1, 0.74, -0.6, 1, 0.8, 0.6, 0.02, darkWood);
      for (const s of [-1, 1]) { B(g, s * 0.95 - 0.25, 0, -0.55, s * 0.95 + 0.25, 0.74, 0.55, darkWood); for (let i = 0; i < 3; i++) { B(g, s * 0.95 - 0.22, 0.07 + i * 0.22, 0.55, s * 0.95 + 0.22, 0.26 + i * 0.22, 0.57, wood, false); B(g, s * 0.95 - 0.05, 0.16 + i * 0.22, 0.57, s * 0.95 + 0.05, 0.18 + i * 0.22, 0.59, M.brass, false); } }
      B(g, -0.5, 0.8, -0.2, 0.0, 0.85, 0.2, k.mat('#8b1e2d'), false);       // attendance register
      B(g, 0.3, 0.8, -0.1, 0.5, 0.86, 0.05, M.white, false);                 // chalk box
      C(g, 0.75, 0.8, 0.2, 0.05, 0.05, 0.25, k.mat('#ffd23d'), 8).rotation.z = Math.PI / 2; // ruler-ish pointer
      put(g, x, z);
      k.colliders.push({ minX: x - 1, maxX: x + 1, minZ: z - 0.6, maxZ: z + 0.6, maxY: 0.8 });
    });
  }

  function studentDesk(dx: number, dz: number, withBag: boolean) {
    k.model('Student desk and bench', 'School furniture', () => {
      const g = grp();
      studentDeskShape(g, withBag);
      put(g, dx, dz);
      k.colliders.push({ minX: dx, maxX: dx + 1.6, minZ: dz, maxZ: dz + 0.6, maxY: 0.72 });
    });
  }

  /** Desk + bench in local coordinates (desk z 0..0.6, bench z 0.8..1.2: the pupil faces -z). */
  function studentDeskShape(g: G, withBag: boolean) {
    {
      const top = B(g, 0, 0.66, 0, 1.6, 0.72, 0.6, wood); top.rotation.x = -0.06;   // slanted top
      B(g, 0, 0.72, -0.02, 1.6, 0.75, 0.12, wood, false);                    // pen ledge
      for (const a of [0.02, 1.54]) B(g, a, 0, 0.05, a + 0.04, 0.66, 0.55, darkWood);
      B(g, 0.06, 0.4, 0.06, 1.54, 0.43, 0.55, darkWood, false);              // book shelf
      B(g, 0, 0.42, 0.8, 1.6, 0.46, 1.2, darkWood);                          // bench seat
      for (const a of [0.05, 1.5]) B(g, a, 0, 0.85, a + 0.05, 0.42, 1.15, darkWood);
      B(g, 0.1, 0.12, 0.98, 1.5, 0.15, 1.02, darkWood, false);               // footrest bar
      if (withBag) { R(g, 0.2, 0.46, 0.85, 0.6, 0.8, 1.05, 0.05, k.mat(['#c0392b', '#2f6f8f', '#7e57c2'][Math.floor(rnd() * 3)])); }
      B(g, 1.0, 0.75, 0.15, 1.3, 0.77, 0.45, M.paper, false);                // notebook
    }
  }

  /**
   * A whole row of desks + benches as ONE model (one occluder per material instead of one per desk).
   * facing -1: pupils face -z (north); +1: pupils face +z (south). Each desk spans x0+i*step .. +1.6, z0 .. z0+1.2.
   */
  function deskRow(x0: number, z0: number, n: number, step: number, facing: 1 | -1, bagAt = -1) {
    k.model('Row of student desks', 'School furniture', () => {
      const row = grp();
      for (let i = 0; i < n; i++) {
        const g = grp();
        studentDeskShape(g, i === bagAt || rnd() < 0.3);
        if (facing < 0) g.position.set(x0 + i * step, 0, z0); else { g.position.set(x0 + i * step + 1.6, 0, z0 + 1.2); g.rotation.y = Math.PI; }
        row.add(g);
        const dz = facing < 0 ? z0 : z0 + 0.6;
        k.colliders.push({ minX: x0 + i * step, maxX: x0 + i * step + 1.6, minZ: dz, maxZ: dz + 0.6, maxY: 0.72 });
      }
      put(row, 0, 0);
    });
  }

  function locker(x: number, z0: number, color: string, n: number) {
    k.model('Locker', 'School', () => {
      const g = grp();
      const body = k.mat(color, { metal: 0.3 });
      B(g, -0.42, 0, -0.3, 0.42, 2, 0.3, body);
      B(g, -0.4, 0.05, 0.3, 0.4, 1.95, 0.32, k.mat(color, { metal: 0.3, rough: 0.6 }), false); // door
      for (let i = 0; i < 4; i++) B(g, -0.2, 1.6 + i * 0.06, 0.32, 0.2, 1.62 + i * 0.06, 0.325, M.black, false); // vents
      B(g, 0.28, 0.9, 0.32, 0.32, 1.2, 0.36, M.chrome, false);              // handle
      B(g, -0.12, 1.3, 0.32, 0.12, 1.42, 0.325, M.white, false);            // number plate
      C(g, 0.3, 0.8, 0.35, 0.03, 0.03, 0.03, M.brass, 10).rotation.x = Math.PI / 2; // lock
      put(g, x, z0, Math.PI / 2);
      k.colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z0 - 0.42, maxZ: z0 + 0.42, maxY: 2 });
      void n;
    });
  }

  function trophyCabinet(x: number, z: number) {
    k.model('Trophy cabinet', 'School', () => {
      const g = grp();
      B(g, -1, 0, -1, 1, 0.6, 1, darkWood);
      B(g, -1, 0.6, -1, 1, 2.1, 1, W.glass);
      B(g, -1.03, 2.1, -1.03, 1.03, 2.2, 1.03, darkWood);
      for (const y of [1.1, 1.6]) B(g, -0.95, y, -0.95, 0.95, y + 0.02, 0.95, M.glassClear, false);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, a - 0.03, 0.6, b - 0.03, a + 0.03, 2.1, b + 0.03, darkWood, false);
      const gold = W.gold;
      for (let i = 0; i < 3; i++) { const tx = -0.6 + i * 0.6; C(g, tx, 0.6, 0, 0.1, 0.12, 0.06, darkWood, 10); C(g, tx, 0.66, 0, 0.02, 0.03, 0.15, gold, 8); mesh(g, new THREE.CylinderGeometry(0.1, 0.05, 0.16, 14, 1, true), gold, [tx, 0.89, 0]); for (const s of [-1, 1]) T(g, [tx + s * 0.11, 0.9, 0], 0.035, 0.008, gold, [0, 0, 0], Math.PI * 2, 10); } // cups
      for (let i = 0; i < 2; i++) { C(g, -0.3 + i * 0.6, 1.12, 0, 0.08, 0.08, 0.04, darkWood, 8); S(g, -0.3 + i * 0.6, 1.3, 0, 0.11, gold, [1, 1, 0.25], 14); } // shields
      for (let i = 0; i < 3; i++) { mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.01, 14), [gold, k.mat('#c0c0c0', { metal: 0.8 }), k.mat('#cd7f32', { metal: 0.8 })][i], [-0.4 + i * 0.4, 1.75, 0.5], [Math.PI / 2, 0, 0]); B(g, -0.42 + i * 0.4, 1.8, 0.495, -0.38 + i * 0.4, 1.95, 0.5, W.red, false); } // medals
      put(g, x, z);
      solid(g.children[0], 0, 2.2);
      k.colliders[k.colliders.length - 1].maxY = 2.2;
    });
  }

  function corridorBench(x: number, z: number) {
    k.model('Corridor bench', 'School furniture', () => {
      const g = grp();
      R(g, -3, 0.4, -0.3, 3, 0.46, 0.3, 0.02, wood);
      for (const a of [-2.7, 0, 2.7]) { B(g, a - 0.05, 0, -0.25, a + 0.05, 0.4, -0.18, k.mat('#3b3f45', { metal: 0.5 })); B(g, a - 0.05, 0, 0.18, a + 0.05, 0.4, 0.25, k.mat('#3b3f45', { metal: 0.5 })); B(g, a - 0.04, 0.08, -0.2, a + 0.04, 0.12, 0.2, k.mat('#3b3f45', { metal: 0.5 }), false); }
      put(g, x, z);
      k.colliders.push({ minX: x - 3, maxX: x + 3, minZ: z - 0.3, maxZ: z + 0.3, maxY: 0.46 });
    });
  }

  function canteenCounter(x: number, z: number) {
    k.model('Canteen counter', 'School furniture', () => {
      const g = grp();
      B(g, -2.9, 0, -0.6, 2.9, 1.0, 0.6, k.mat('#e9c28f'));
      B(g, -2.95, 1.0, -0.65, 2.95, 1.05, 0.65, W.steel);
      B(g, -2.9, 0.1, 0.6, 2.9, 0.9, 0.62, k.mat('#c4653a'), false);       // painted front
      B(g, -2.8, 1.45, 0.35, 2.8, 1.48, 0.62, M.glassClear, false);       // sneeze guard
      for (const s of [-2.75, 2.75]) bar(g, [s, 1.05, 0.5], [s, 1.47, 0.5], 0.03, M.chrome);
      for (let i = 0; i < 5; i++) { C(g, -2.2 + i * 1.0, 1.05, 0.1, 0.3, 0.25, 0.08, M.steel, 16); C(g, -2.2 + i * 1.0, 1.08, 0.1, 0.27, 0.27, 0.02, k.mat(['#e0a030', '#c75a2a', '#f3e3b0', '#7bb342', '#b5651d'][i]), 16); } // food trays
      for (let i = 0; i < 6; i++) mesh(g, new THREE.ConeGeometry(0.06, 0.09, 3), k.mat('#d99a3a'), [-2.3 + (i % 3) * 0.1, 1.14 + Math.floor(i / 3) * 0.05, 0.05 + (i % 2) * 0.08], [Math.PI / 2, 0, i]); // samosas
      C(g, 2.3, 1.05, -0.3, 0.15, 0.17, 0.3, M.steel, 14); bar(g, [2.45, 1.25, -0.3], [2.6, 1.33, -0.3], 0.035, M.steel); // chai kettle
      for (let i = 0; i < 4; i++) C(g, 1.6 + i * 0.12, 1.05, -0.35, 0.035, 0.03, 0.09, M.glassClear, 8);
      put(g, x, z);
      k.colliders.push({ minX: x - 2.9, maxX: x + 2.9, minZ: z - 0.6, maxZ: z + 0.6, maxY: 1.05 });
    });
  }

  function qrStand(x: number, z: number, rot = 0) {
    k.model('UPI QR stand', 'School', () => {
      const g = grp();
      B(g, -0.15, 0, -0.08, 0.15, 0.03, 0.08, M.darkPlastic);              // base
      B(g, -0.21, 0.03, -0.02, 0.21, 0.5, 0.0, k.mat('#5b2d8f'));          // acrylic back
      const card = dyn(B(g, -0.18, 0.08, 0.0, 0.18, 0.42, 0.01, W.white, false));
      for (let i = 0; i < 25; i++) if (rnd() > 0.45 || i % 6 === 0) B(g, -0.14 + (i % 5) * 0.06, 0.14 + Math.floor(i / 5) * 0.05, 0.011, -0.1 + (i % 5) * 0.06, 0.18 + Math.floor(i / 5) * 0.05, 0.012, M.black, false); // QR pattern
      const lbl = k.text('Scan & Pay', { size: 0.34, color: '#fff', bg: '#5b2d8f', width: 256, height: 64 }); lbl.position.set(0, 0.46, 0.005); g.add(lbl);
      void card;
      put(g, x, z, rot, 1.05);
    });
  }

  function canteenTable(x: number, z: number) {
    k.model('Canteen table with benches', 'School furniture', () => {
      const g = grp();
      R(g, 0, 0.72, 0, 3.6, 0.76, 1.2, 0.02, wood);
      for (const a of [0.4, 3.2]) { B(g, a - 0.05, 0, 0.2, a + 0.05, 0.72, 1.0, k.mat('#3b3f45', { metal: 0.5 })); B(g, a - 0.25, 0, 0.55, a + 0.25, 0.05, 0.65, k.mat('#3b3f45', { metal: 0.5 })); } // trestles
      for (const bz of [-0.7, 1.5]) { B(g, 0, 0.41, bz, 3.6, 0.45, bz + 0.4, darkWood); for (const a of [0.3, 3.3]) B(g, a - 0.04, 0, bz + 0.05, a + 0.04, 0.41, bz + 0.35, darkWood); }
      for (const [a, b] of [[0.8, 0.35], [2.2, 0.85], [2.9, 0.35]]) { C(g, a, 0.76, b, 0.15, 0.15, 0.012, M.chrome, 16); C(g, a + 0.25, 0.76, b, 0.035, 0.03, 0.1, M.chrome, 8); } // thali + steel glass
      put(g, x, z);
      k.colliders.push({ minX: x, maxX: x + 3.6, minZ: z, maxZ: z + 1.2, maxY: 0.76 });
      k.colliders.push({ minX: x, maxX: x + 3.6, minZ: z - 0.7, maxZ: z - 0.3, maxY: 0.45 }, { minX: x, maxX: x + 3.6, minZ: z + 1.5, maxZ: z + 1.9, maxY: 0.45 });
    });
  }

  function stage() {
    k.model('Stage with curtain', 'School', () => {
      const g = grp();
      const maroon = k.mat('#8b1e2d'), maroon2 = k.mat('#a3263a');
      B(g, -40, 0, 56, -34, 1.0, 72, darkWood);                             // platform
      B(g, -34.05, 0.1, 56, -34.0, 0.9, 72, k.mat('#5b3a22'), false);        // fascia
      for (let i = 0; i < 2; i++) B(g, -34 + i * 0.35, 0, 62.5, -33.6 + i * 0.35, 0.66 - i * 0.33, 65.5, wood); // steps
      B(g, -39.9, 1.0, 55, -39.6, 6, 73, maroon);                            // backdrop
      for (const s of [56.2, 70.2]) for (let i = 0; i < 4; i++) B(g, -39.4 + i * 0.12, 1.0, s + i * 0.4, -39.25 + i * 0.12, 6, s + i * 0.4 + 0.35, i % 2 ? maroon : maroon2); // side curtain folds
      B(g, -40, 5.6, 55, -34.6, 6.0, 73, maroon2);                           // pelmet
      // lectern + mic
      B(g, -36, 1.0, 66.5, -35.4, 2.1, 67.3, darkWood); B(g, -36.1, 2.1, 66.4, -35.3, 2.15, 67.4, darkWood);
      C(g, -35.2, 1.0, 64, 0.12, 0.12, 0.02, M.black, 12); C(g, -35.2, 1.0, 64, 0.012, 0.012, 1.4, M.black, 6); S(g, -35.2, 2.45, 64, 0.04, M.darkPlastic, [1, 1.4, 1], 10);
      for (let i = 0; i < 6; i++) B(g, -34.2, 1.0, 57.5 + i * 2.6, -34.05, 1.08, 58.1 + i * 2.6, W.lamp, false); // footlights
      put(g, 0, 0);
      k.colliders.push({ minX: -40, maxX: -34, minZ: 56, maxZ: 72, maxY: 1 });
    });
  }

  function fountain(x: number, z: number) {
    k.model('Fountain', 'Outdoor', () => {
      const g = grp();
      C(g, 0, 0, 0, 2.2, 2.4, 0.5, W.stone, 24);
      T(g, [0, 0.5, 0], 2.05, 0.15, k.mat('#d8cfbd'), [Math.PI / 2, 0, 0], Math.PI * 2, 32); // rim
      mesh(g, new THREE.CircleGeometry(1.95, 28), M.water, [0, 0.47, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
      C(g, 0, 0.5, 0, 0.22, 0.3, 1.2, W.stone, 12);                         // column
      mesh(g, new THREE.CylinderGeometry(0.8, 0.3, 0.3, 20), k.mat('#d8cfbd'), [0, 1.8, 0]); // upper bowl
      mesh(g, new THREE.CircleGeometry(0.72, 20), M.water, [0, 1.94, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
      C(g, 0, 1.95, 0, 0.06, 0.1, 0.4, W.stone, 10); S(g, 0, 2.4, 0, 0.12, k.mat('#d8cfbd'), [1, 1.3, 1], 12); // finial bud
      const jet = k.mat('#bfe6f5', { transparent: true, opacity: 0.55, rough: 0.05 });
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const j = mesh(g, new THREE.ConeGeometry(0.06, 0.9, 8, 1, true), jet, [Math.cos(a) * 0.7, 1.5, Math.sin(a) * 0.7], [0, 0, 0], [1, 1, 1], false); j.lookAt(Math.cos(a) * 1.6, 0.3, Math.sin(a) * 1.6); }
      put(g, x, z);
      k.collide(x - 2.4, z - 2.4, x + 2.4, z + 2.4);
    });
  }

  function flowerBed(x: number, z: number) {
    k.model('Flower bed', 'Outdoor', () => {
      const g = grp();
      for (const s of [-1, 1]) { B(g, -2.5, 0, s * 1 - 0.1, 2.5, 0.38, s * 1 + 0.1, W.brick); B(g, s * 2.5 - 0.1, 0, -1, s * 2.5 + 0.1, 0.38, 1, W.brick); }
      for (const s of [-1, 1]) { B(g, -2.55, 0.38, s * 1 - 0.12, 2.55, 0.42, s * 1 + 0.12, W.stone, false); B(g, s * 2.5 - 0.12, 0.38, -1, s * 2.5 + 0.12, 0.42, 1, W.stone, false); } // coping
      B(g, -2.4, 0, -0.9, 2.4, 0.33, 0.9, M.soil);
      put(g, x, z);
      k.colliders.push({ minX: x - 2.5, maxX: x + 2.5, minZ: z - 1, maxZ: z + 1, maxY: 0.42 });
      for (let i = 0; i < 6; i++) flower(x - 2 + i * 0.8, 0.33, z + (i % 2 ? 0.4 : -0.4));
      for (let i = 0; i < 3; i++) flower(x - 1.6 + i * 1.6, 0.33, z);
    });
  }

  function goalpost(z: number, facing: number) {
    k.model('Football goalpost', 'Outdoor', () => {
      const g = grp();
      for (const s of [-1, 1]) { C(g, s * 3, 0, 0, 0.07, 0.07, 2.44, W.white, 12); C(g, s * 3, 0, -1.2, 0.04, 0.04, 1.4, W.white, 8); bar(g, [s * 3, 2.44, 0], [s * 3, 1.4, -1.2], 0.05, W.white); }
      mesh(g, new THREE.CylinderGeometry(0.07, 0.07, 6.14, 12), W.white, [0, 2.44, 0], [0, 0, Math.PI / 2]);
      B(g, -3, 0, -1.22, 3, 0.04, -1.18, W.white);                           // ground bar
      const net = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.3, side: THREE.DoubleSide, wireframe: true });
      mesh(g, new THREE.PlaneGeometry(6, 2.44, 24, 10), net, [0, 1.22, -1.2], [0, 0, 0], [1, 1, 1], false);
      for (const s of [-1, 1]) mesh(g, new THREE.PlaneGeometry(1.2, 2.44, 5, 10), net, [s * 3, 1.22, -0.6], [0, Math.PI / 2, 0], [1, 1, 1], false);
      put(g, 17, z, facing);
      for (const s of [-1, 1]) k.collide(17 + s * 3 - 0.15, z - 0.15, 17 + s * 3 + 0.15, z + 0.15);
    });
  }

  function hoop(x: number, z: number) {
    k.model('Basketball hoop', 'Outdoor', () => {
      const g = grp();
      C(g, 0, 0, 0, 0.3, 0.3, 0.15, W.stone, 14);                           // base
      C(g, 0, 0.15, 0, 0.1, 0.11, 3.1, k.mat('#2f6f8f', { metal: 0.5 }), 12);
      C(g, 0, 0.15, 0, 0.16, 0.16, 1.4, W.fabricRed, 12);                   // safety padding
      bar(g, [0, 3.0, 0], [-0.75, 3.25, 0], 0.08, k.mat('#2f6f8f', { metal: 0.5 }));
      B(g, -0.85, 2.85, -0.9, -0.8, 3.95, 0.9, W.white);                     // backboard
      for (const zz of [-0.29, 0.29]) Bc(g, -0.865, 3.25, zz, 0.01, 0.42, 0.03, W.red, false);  // target square
      for (const yy of [3.05, 3.45]) Bc(g, -0.865, yy, 0, 0.01, 0.03, 0.61, W.red, false);
      T(g, [-1.1, 3.05, 0], 0.23, 0.015, k.mat('#ff6a00'), [Math.PI / 2, 0, 0], Math.PI * 2, 24); // rim
      mesh(g, new THREE.CylinderGeometry(0.23, 0.15, 0.4, 12, 3, true), new THREE.MeshStandardMaterial({ color: '#ffffff', wireframe: true, transparent: true, opacity: 0.8 }), [-1.1, 2.85, 0], [0, 0, 0], [1, 1, 1], false); // net
      put(g, x, z);
      k.collide(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
    });
  }

  function neighbourHouse(x: number, z: number, i: number, cols: string[], roofMat: THREE.Material, mm: { box: { minX: number; maxX: number; minZ: number; maxZ: number }; color: string }[], rot = 0) {
    k.model("Neighbour's house", 'Building', () => {
      const g = grp();
      const w = 8 + (i % 3), d = 7 + ((i + 1) % 3);
      const wall = k.mat(cols[i % cols.length]);
      B(g, -w / 2, 0.3, -d / 2, w / 2, 3.4, d / 2, wall);
      B(g, -w / 2 - 0.1, 0, -d / 2 - 0.1, w / 2 + 0.1, 0.3, d / 2 + 0.1, W.stone);     // plinth
      B(g, -w / 2 - 0.05, 3.1, -d / 2 - 0.05, w / 2 + 0.05, 3.4, d / 2 + 0.05, k.mat('#ffffff'), false); // band
      const roofM = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.2, 4), roofMat);
      roofM.position.set(0, 4.5, 0); roofM.rotation.y = Math.PI / 4; roofM.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d)); roofM.castShadow = true;
      g.add(roofM);
      B(g, -0.7, 0.3, d / 2, 0.7, 2.3, d / 2 + 0.06, k.mat('#efe6d2'), false); B(g, -0.6, 0.3, d / 2 + 0.04, 0.6, 2.2, d / 2 + 0.08, darkWood); // door + frame
      for (const s of [-1, 1]) { B(g, s * w / 4 - 0.6, 1.3, d / 2, s * w / 4 + 0.6, 2.4, d / 2 + 0.05, W.window, false); B(g, s * w / 4 - 0.7, 1.2, d / 2, s * w / 4 + 0.7, 1.28, d / 2 + 0.15, k.mat('#ffffff'), false); B(g, s * w / 4 - 0.02, 1.3, d / 2 + 0.05, s * w / 4 + 0.02, 2.4, d / 2 + 0.07, k.mat('#ffffff'), false); }
      for (let st = 0; st < 2; st++) B(g, -0.9, 0, d / 2 + 0.1 + st * 0.3, 0.9, 0.3 - st * 0.15, d / 2 + 0.4 + st * 0.3, W.stone); // steps
      C(g, w / 2 - 1.2, 3.4, -d / 2 + 1.2, 0.6, 0.6, 1.0, M.black, 14);          // water tank
      C(g, w / 2 - 1.2, 4.4, -d / 2 + 1.2, 0.3, 0.6, 0.15, M.black, 14);
      put(g, x, z, rot);
      const sw = Math.abs(Math.sin(rot)) > 0.5, hw = sw ? d / 2 : w / 2, hd = sw ? w / 2 : d / 2;
      k.colliders.push({ minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd, maxY: 3.4 });
      mm.push({ box: { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd }, color: '#b9a48c' });
    });
  }

  // =================================================================== TOWN BUILDINGS, SHOPS AND TRANSPORT
  const palette = ['#c0392b', '#2f6f8f', '#d9a13b', '#2f8f83', '#7e57c2', '#e67e22', '#27ae60', '#f5e6c8', '#d46a92', '#1d3a8a'];
  const pick = () => k.mat(palette[Math.floor(rnd() * palette.length)]);
  const burlap = k.mat('#b89b6a', { rough: 1 });

  /** One shared "desktop" texture (wallpaper, icons, taskbar) for every lit computer monitor. */
  let desktopMat: THREE.MeshBasicMaterial | null = null;
  function desktop() {
    if (desktopMat) return desktopMat;
    const c = document.createElement('canvas'); c.width = 256; c.height = 160;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 256, 160); grd.addColorStop(0, '#1e6fd9'); grd.addColorStop(0.6, '#38b6c9'); grd.addColorStop(1, '#7be0a8');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 160);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(190, 70, 46, 0, Math.PI * 2); g.fill();     // wallpaper sun
    g.fillStyle = 'rgba(20,60,40,0.35)'; g.beginPath(); g.moveTo(0, 140); g.lineTo(80, 90); g.lineTo(150, 140); g.fill(); // hills
    const icons = ['#ffd23d', '#ff8a3d', '#ffffff', '#7bdc5b', '#ff5d8f'];
    icons.forEach((col, i) => { g.fillStyle = col; g.fillRect(12, 10 + i * 24, 16, 14); g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(8, 26 + i * 24, 24, 3); });
    g.fillStyle = '#ffffff'; g.fillRect(70, 30, 90, 60); g.fillStyle = '#1e6fd9'; g.fillRect(70, 30, 90, 10);   // an open window
    g.fillStyle = '#c9d6e3'; for (let i = 0; i < 4; i++) g.fillRect(76, 46 + i * 10, 60 - i * 8, 4);
    g.fillStyle = 'rgba(10,20,40,0.85)'; g.fillRect(0, 146, 256, 14);                                         // taskbar
    g.fillStyle = '#45e0c0'; g.fillRect(4, 149, 10, 8); g.fillStyle = '#fff'; g.fillRect(226, 150, 24, 6);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    desktopMat = new THREE.MeshBasicMaterial({ map: t });
    return desktopMat;
  }

  /** Flat monitor with a lit desktop, local front +z, standing on a surface at y. */
  function monitorShape(g: G, x: number, y: number, z: number, w = 0.62) {
    R(g, x - w / 2, y + 0.08, z - 0.03, x + w / 2, y + 0.08 + w * 0.62, z + 0.02, 0.012, W.black);
    mesh(g, new THREE.PlaneGeometry(w - 0.05, w * 0.62 - 0.05), desktop(), [x, y + 0.08 + w * 0.31, z + 0.021], [0, 0, 0], [1, 1, 1], false);
    B(g, x - 0.03, y, z - 0.08, x + 0.03, y + 0.1, z - 0.03, M.darkPlastic);
    B(g, x - 0.14, y, z - 0.16, x + 0.14, y + 0.015, z + 0.02, M.darkPlastic);
  }

  /** Computer-lab workstation: a 3 m desk with two lit PCs; the pupils sit on the local +z side. */
  function labStation(x: number, z: number, rot: number) {
    k.model('Computer lab workstation', 'School furniture', () => {
      const g = grp();
      const lam = k.mat('#d8d2c8'), side = k.mat('#9aa3ad', { metal: 0.4 });
      B(g, -1.5, 0.72, -0.4, 1.5, 0.76, 0.4, lam);
      for (const a of [-1.48, -0.02, 1.44]) B(g, a, 0, -0.35, a + 0.04, 0.72, 0.35, side);
      B(g, -1.44, 0.35, -0.38, 1.44, 0.7, -0.35, lam, false);
      for (const s of [-0.75, 0.75]) {
        monitorShape(g, s, 0.76, -0.15);
        B(g, s - 0.35, 0.76, 0.05, s + 0.35, 0.785, 0.22, M.darkPlastic, false);     // keyboard
        R(g, s + 0.42, 0.76, 0.08, s + 0.5, 0.8, 0.2, 0.02, M.darkPlastic);          // mouse
        B(g, s - 0.6, 0, -0.3, s - 0.38, 0.45, 0.15, M.darkPlastic);                 // CPU tower
        B(g, s - 0.42, 0.38, 0.15, s - 0.39, 0.41, 0.152, W.teal, false);
      }
      put(g, x, z, rot);
      solid(g, 0, 0.76);
    });
  }

  /** Service counter (shop, post office, bank, ticket window). Customer side is local +z. */
  function counter(x: number, z: number, rot: number, len: number, body: THREE.Material, top: THREE.Material = W.stone, glass = false) {
    k.model('Service counter', 'Town furniture', () => {
      const g = grp();
      B(g, -len / 2, 0, -0.4, len / 2, 1.0, 0.4, body);
      B(g, -len / 2 - 0.04, 1.0, -0.45, len / 2 + 0.04, 1.05, 0.45, top);
      B(g, -len / 2 + 0.05, 0, 0.4, len / 2 - 0.05, 0.1, 0.43, M.black, false);  // kick plate
      const n = Math.max(1, Math.round(len / 1.4));
      for (let i = 0; i < n; i++) { const a = -len / 2 + (i + 0.5) * (len / n); B(g, a - len / n / 2 + 0.1, 0.22, 0.4, a + len / n / 2 - 0.1, 0.88, 0.42, darkWood, false); }
      if (glass) {
        B(g, -len / 2, 1.05, -0.04, len / 2, 2.15, 0.0, M.glassClear, false);    // glass partition
        for (let i = 0; i <= n; i++) { const a = -len / 2 + i * (len / n); B(g, a - 0.03, 1.05, -0.06, a + 0.03, 2.2, 0.02, M.chrome, false); }
        B(g, -len / 2, 2.15, -0.07, len / 2 + 0.0, 2.25, 0.03, M.chrome, false);
        for (let i = 0; i < n; i++) { const a = -len / 2 + (i + 0.5) * (len / n); B(g, a - 0.25, 1.05, -0.1, a + 0.25, 1.1, 0.25, M.steel, false); } // cash trays
      }
      put(g, x, z, rot);
      solid(g, 0, 1.05);
    });
  }

  /** Shelf rack full of goods: 'kirana' (packets and jars), 'parcel' (brown boxes) or 'phone' (phone boxes). Front is local +z. */
  function goodsShelf(x: number, z: number, rot: number, len: number, kind: 'kirana' | 'parcel' | 'phone' = 'kirana') {
    k.model('Goods shelf', 'Town furniture', () => {
      const g = grp();
      const frame = kind === 'kirana' ? darkWood : k.mat('#7f8c8d', { metal: 0.5 });
      for (const s of [-1, 1]) B(g, s * len / 2 - 0.03, 0, -0.25, s * len / 2 + 0.03, 2.1, 0.25, frame);
      B(g, -len / 2, 0, -0.25, len / 2, 2.1, -0.22, frame);
      for (let s = 0; s < 5; s++) {
        const y = 0.08 + s * 0.48;
        B(g, -len / 2, y, -0.22, len / 2, y + 0.03, 0.25, frame, false);
        if (s === 4) break;
        let bx = -len / 2 + 0.06;
        while (bx < len / 2 - 0.25) {
          if (kind === 'parcel') {
            const w = 0.25 + rnd() * 0.25, h = 0.15 + rnd() * 0.25;
            B(g, bx, y + 0.03, -0.18, bx + w, y + 0.03 + h, 0.18, k.mat(rnd() > 0.5 ? '#c8a06a' : '#b88a52'), false);
            B(g, bx + w * 0.3, y + 0.03 + h, -0.18, bx + w * 0.42, y + 0.035 + h, 0.18, k.mat('#d9c18f'), false); // tape
            bx += w + 0.05;
          } else if (kind === 'phone') {
            B(g, bx, y + 0.03, -0.1, bx + 0.16, y + 0.06, 0.18, rnd() > 0.5 ? M.white : M.black, false);
            B(g, bx, y + 0.06, -0.1, bx + 0.16, y + 0.09, 0.18, rnd() > 0.5 ? M.white : k.mat('#1d3a8a'), false);
            bx += 0.2;
          } else if (rnd() < 0.35) {
            C(g, bx + 0.08, y + 0.03, 0, 0.07, 0.07, 0.24, M.glassClear, 10);
            C(g, bx + 0.08, y + 0.03, 0, 0.064, 0.064, 0.15, pick(), 10);
            C(g, bx + 0.08, y + 0.27, 0, 0.075, 0.075, 0.03, M.red, 10);
            bx += 0.18;
          } else {
            const w = 0.12 + rnd() * 0.16, h = 0.18 + rnd() * 0.2;
            B(g, bx, y + 0.03, -0.12, bx + w, y + 0.03 + h, 0.14, pick(), false);
            bx += w + 0.02;
          }
        }
      }
      put(g, x, z, rot);
      solid(g);
    });
  }

  /** Open sacks of rice, dal and wheat with a steel scoop. */
  function sacks(x: number, z: number) {
    k.model('Grain sacks', 'Town furniture', () => {
      const g = grp();
      ['#f3efe4', '#e6b333', '#d9b36a'].forEach((c, i) => {
        const sx = (i - 1) * 0.62;
        C(g, sx, 0, 0, 0.27, 0.3, 0.6, burlap, 12);
        T(g, [sx, 0.6, 0], 0.27, 0.04, burlap, [Math.PI / 2, 0, 0], Math.PI * 2, 14);
        S(g, sx, 0.58, 0, 0.25, k.mat(c, { rough: 1 }), [1, 0.35, 1], 12);
      });
      bar(g, [0.05, 0.66, 0], [0.2, 0.75, 0.1], 0.04, M.steel);
      put(g, x, z);
      solid(g);
    });
  }

  /** A bazaar stall: wooden takht, poles, striped canopy and goods. Seller side is local -z. */
  function stall(x: number, z: number, rot: number, kind: 'veg' | 'fruit' | 'bangle' | 'toy', canopy: string) {
    k.model('Market stall', 'Town', () => {
      const g = grp();
      const ply = k.mat('#a8794a'), cloth = k.mat(canopy, { rough: 0.9 });
      const table = B(g, -1.3, 0, -0.6, 1.3, 0.8, 0.6, ply);
      B(g, -1.35, 0.8, -0.65, 1.35, 0.84, 0.65, burlap);
      for (const [a, b, h] of [[-1.25, 0.55, 2.3], [1.25, 0.55, 2.3], [-1.25, -0.55, 2.6], [1.25, -0.55, 2.6]] as const) C(g, a, 0, b, 0.035, 0.04, h, k.mat('#6b4a2a'), 6);
      const cp = B(g, -1.6, -0.03, -1.0, 1.6, 0.03, 1.0, cloth); cp.position.set(0, 2.5, 0); cp.rotation.x = 0.16;
      for (let i = 0; i < 8; i++) B(g, -1.6 + i * 0.4, 2.15, 0.98, -1.4 + i * 0.4, 2.35, 1.0, i % 2 ? M.white : cloth, false); // valance
      C(g, 0, 0, -1.05, 0.18, 0.2, 0.42, M.red, 10);                          // seller's stool
      const pile = (cx: number, cz: number, r: number, m: THREE.Material, n: number, s: V3 = [1, 1, 1]) => {
        for (let i = 0; i < n; i++) { const a = i * 2.4, rr = (i % 5) * r * 0.9; S(g, cx + Math.cos(a) * rr, 0.84 + r + Math.floor(i / 5) * r * 1.4, cz + Math.sin(a) * rr * 0.7, r, m, s, 8); }
      };
      const basket = (cx: number, cz: number) => { C(g, cx, 0.84, cz, 0.32, 0.25, 0.14, k.mat('#8a6a3a', { rough: 1 }), 12); };
      if (kind === 'veg') {
        for (const cx of [-0.85, 0, 0.85]) basket(cx, 0.15);
        pile(-0.85, 0.15, 0.07, k.mat('#d62f2f', { rough: 0.4 }), 12);        // tomatoes
        pile(0, 0.15, 0.08, k.mat('#a8794a'), 10);                            // potatoes
        pile(0.85, 0.15, 0.075, k.mat('#8e3b6b', { rough: 0.5 }), 11);        // onions
        for (let i = 0; i < 4; i++) S(g, -0.9 + i * 0.6, 0.95, -0.35, 0.13, i % 2 ? k.mat('#3f8f3a') : M.white, [1, 0.8, 1], 10); // cabbage / cauliflower
        for (let i = 0; i < 8; i++) bar(g, [-0.3 + i * 0.07, 0.86, 0.45], [-0.25 + i * 0.07, 0.86, 0.6], 0.025, k.mat('#2e9e3a')); // chillies
      } else if (kind === 'fruit') {
        for (const cx of [-0.85, 0, 0.85]) basket(cx, 0.15);
        pile(-0.85, 0.15, 0.08, k.mat('#c0392b', { rough: 0.35 }), 12);       // apples
        pile(0, 0.15, 0.085, k.mat('#f39c12', { rough: 0.6 }), 11);           // oranges
        pile(0.85, 0.15, 0.04, k.mat('#9acd32', { rough: 0.4 }), 20);         // grapes
        S(g, 0.6, 1.0, -0.35, 0.2, k.mat('#2e7d32'), [1.4, 1, 1], 12);        // watermelon
        for (let h = 0; h < 2; h++) for (let i = 0; i < 6; i++) T(g, [-0.9 + h * 1.6 + i * 0.04, 2.0, 0.5], 0.18, 0.025, k.mat('#f2d43b'), [0, 0.3 * i, -0.4], Math.PI * 0.6, 8); // banana bunches
        for (const a of [-0.9, 0.7]) bar(g, [a + 0.1, 2.3, 0.5], [a + 0.1, 2.0, 0.5], 0.015, M.black);
      } else if (kind === 'bangle') {
        const cols = ['#e2b84a', '#c0392b', '#27ae60', '#1d3a8a', '#d46a92', '#7e57c2'];
        for (let p = 0; p < 6; p++) {
          const px = -1.0 + p * 0.4;
          C(g, px, 0.84, 0, 0.012, 0.012, 0.6, M.chrome, 6);
          for (let i = 0; i < 9; i++) T(g, [px, 0.9 + i * 0.05, 0], 0.045, 0.008, k.mat(cols[(p + i) % cols.length], { metal: 0.5, rough: 0.3 }), [Math.PI / 2, 0, 0], Math.PI * 2, 12);
        }
        B(g, -1.1, 0.84, 0.3, 1.1, 0.9, 0.55, k.mat('#8b1e2d'));             // velvet tray
        for (let i = 0; i < 10; i++) T(g, [-1.0 + i * 0.22, 0.92, 0.42], 0.05, 0.01, k.mat(cols[i % cols.length], { metal: 0.5, rough: 0.3 }), [Math.PI / 2, 0, 0], Math.PI * 2, 12);
        B(g, 0.8, 0.84, -0.4, 1.1, 1.3, -0.38, M.chrome, false);              // mirror
      } else {
        for (let i = 0; i < 6; i++) S(g, -1.0 + i * 0.4, 0.97, 0.3, 0.12, pick(), [1, 1, 1], 10);   // balls
        for (let i = 0; i < 5; i++) mesh(g, new THREE.ConeGeometry(0.06, 0.12, 10), pick(), [-0.9 + i * 0.45, 0.9, -0.1], [Math.PI, 0, 0]); // lattu tops
        for (let i = 0; i < 3; i++) { R(g, -0.9 + i * 0.7, 0.84, -0.45, -0.55 + i * 0.7, 1.0, -0.25, 0.04, pick()); for (const w of [-0.82, -0.63]) C(g, w + i * 0.7, 0.84, -0.25, 0.04, 0.04, 0.02, M.black, 8); } // toy cars
        for (let i = 0; i < 4; i++) { const kite = mesh(g, new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ color: palette[i * 2], side: THREE.DoubleSide }), [-1.0 + i * 0.65, 1.9, 0.55], [0, 0, Math.PI / 4]); kite.castShadow = false; } // kites
      }
      put(g, x, z, rot);
      solid(table);
    });
  }

  /** Bus (local length along x, front at +x). */
  function bus(x: number, z: number, rot: number, body: string, stripe: string, label: string, side?: string) {
    k.model('Bus', 'Town', () => {
      const g = grp();
      const bm = k.mat(body, { rough: 0.5 }), sm = k.mat(stripe, { rough: 0.5 }), dark = k.mat('#25323a', { rough: 0.15, metal: 0.3 });
      R(g, -5, 0.45, -1.25, 5, 3.0, 1.25, 0.15, bm);
      B(g, -5.02, 0.9, -1.27, 5.02, 1.15, 1.27, sm);
      B(g, -5.02, 2.75, -1.27, 5.02, 2.85, 1.27, sm);
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) B(g, -4.5 + i * 1.2, 1.55, s * 1.25 - 0.02, -3.55 + i * 1.2, 2.5, s * 1.25 + 0.02, dark, false);
      B(g, 4.99, 1.4, -1.1, 5.03, 2.6, 1.1, dark, false);                    // windscreen
      B(g, -5.03, 1.6, -1.0, -4.99, 2.5, 1.0, dark, false);
      B(g, 3.7, 0.5, 1.24, 4.6, 2.6, 1.28, dark, false);                      // door
      for (const a of [-3.3, 3.2]) for (const s of [-1, 1]) {
        mesh(g, new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), M.rubber, [a, 0.5, s * 1.1], [Math.PI / 2, 0, 0]);
        mesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.32, 10), M.chrome, [a, 0.5, s * 1.1], [Math.PI / 2, 0, 0]);
      }
      for (const s of [-0.8, 0.8]) B(g, 5.0, 0.8, s - 0.18, 5.05, 1.0, s + 0.18, k.mat('#fff4d6', { emissive: '#ffe9b0', emissiveIntensity: 0.6 }), false);
      B(g, 5.0, 0.45, -1.2, 5.15, 0.7, 1.2, M.black);                         // bumper
      B(g, -3, 3.0, -0.8, 0, 3.3, 0.8, bm);                                    // roof box
      const board = k.text(label, { size: 2.0, color: '#ffd23d', bg: '#111', width: 512, height: 64 });
      board.position.set(5.035, 2.68, 0); board.rotation.y = Math.PI / 2; g.add(board);
      if (side) for (const s of [-1, 1]) { const t = k.text(side, { size: 4.5, color: stripe, bg: body, width: 1024, height: 96 }); t.position.set(-0.5, 1.3, s * 1.275); if (s < 0) t.rotation.y = Math.PI; g.add(t); }
      put(g, x, z, rot);
      solid(g, 0.05);
    });
  }

  /** Police jeep (white with a blue stripe and a light bar), local length along x. */
  function policeJeep(x: number, z: number, rot: number) {
    k.model('Police jeep', 'Town', () => {
      const g = grp();
      const wh = k.mat('#f2f2f0', { rough: 0.4 }), bl = k.mat('#1d3a8a', { rough: 0.4 }), dark = k.mat('#25323a', { rough: 0.15, metal: 0.3 });
      R(g, -2.1, 0.45, -0.95, 2.1, 1.35, 0.95, 0.12, wh);
      R(g, -2.0, 1.3, -0.9, 0.7, 2.15, 0.9, 0.1, wh);
      B(g, -2.12, 0.95, -0.97, 2.12, 1.1, 0.97, bl);
      for (const s of [-1, 1]) { B(g, -1.8, 1.45, s * 0.9 - 0.02, -0.9, 1.95, s * 0.9 + 0.02, dark, false); B(g, -0.7, 1.45, s * 0.9 - 0.02, 0.5, 1.95, s * 0.9 + 0.02, dark, false); }
      B(g, 0.7, 1.4, -0.8, 0.74, 2.0, 0.8, dark, false);                      // windscreen
      B(g, 2.1, 0.5, -0.9, 2.25, 0.75, 0.9, M.black);
      B(g, 2.1, 0.75, -0.75, 2.14, 1.25, 0.75, M.black, false);               // grille
      for (const s of [-0.6, 0.6]) C(g, 2.12, 1.0, s, 0.1, 0.1, 0.05, k.mat('#fff4d6', { emissive: '#ffe9b0', emissiveIntensity: 0.5 }), 12).rotation.z = Math.PI / 2;
      B(g, -1.0, 2.15, -0.5, 0.2, 2.3, 0, k.mat('#e53935', { emissive: '#e53935', emissiveIntensity: 0.8 }));
      B(g, -1.0, 2.15, 0, 0.2, 2.3, 0.5, k.mat('#1e5bff', { emissive: '#1e5bff', emissiveIntensity: 0.8 }));
      for (const a of [-1.35, 1.35]) for (const s of [-1, 1]) mesh(g, new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), M.rubber, [a, 0.42, s * 0.92], [Math.PI / 2, 0, 0]);
      C(g, -2.25, 0.9, 0, 0.38, 0.38, 0.2, M.rubber, 14).rotation.z = Math.PI / 2; // spare wheel
      for (const s of [-1, 1]) { const t = k.text('POLICE · पुलिस', { size: 1.6, color: '#1d3a8a', bg: '#f2f2f0', width: 512, height: 96 }); t.position.set(0.3, 1.02, s * 0.975); if (s < 0) t.rotation.y = Math.PI; g.add(t); }
      put(g, x, z, rot);
      solid(g, 0.05);
    });
  }

  /** Red cylindrical post box. */
  function postBox(x: number, z: number, rot = 0) {
    k.model('Post box', 'Town', () => {
      const g = grp();
      const red = k.mat('#c8102e', { rough: 0.45 });
      C(g, 0, 0, 0, 0.32, 0.34, 0.12, W.stone, 16);
      C(g, 0, 0.12, 0, 0.26, 0.26, 1.15, red, 18);
      S(g, 0, 1.27, 0, 0.27, red, [1, 0.55, 1], 18);
      T(g, [0, 1.2, 0], 0.265, 0.025, k.mat('#f2c230'), [Math.PI / 2, 0, 0], Math.PI * 2, 20);
      B(g, -0.12, 1.0, 0.22, 0.12, 1.04, 0.27, M.black);                     // slot
      B(g, -0.11, 0.55, 0.245, 0.11, 0.8, 0.262, k.mat('#f2c230'), false);    // collection plate
      put(g, x, z, rot);
      k.collide(x - 0.34, z - 0.34, x + 0.34, z + 0.34);
    });
  }

  /** ATM machine, local front +z. */
  function atmMachine(x: number, z: number, rot: number) {
    k.model('ATM machine', 'Town', () => {
      const g = grp();
      const body = k.mat('#2b3e66', { rough: 0.4, metal: 0.3 });
      B(g, -0.45, 0, -0.35, 0.45, 1.8, 0.3, body);
      B(g, -0.42, 0.95, 0.3, 0.42, 1.05, 0.5, M.darkPlastic);                // keypad shelf
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) B(g, -0.12 + c * 0.09, 1.05, 0.33 + r * 0.035, -0.06 + c * 0.09, 1.06, 0.36 + r * 0.035, r === 3 && c === 2 ? k.mat('#2e9e3a') : M.chrome, false);
      const scr = B(g, -0.24, 1.15, 0.3, 0.24, 1.5, 0.32, W.screen, false); scr.rotation.x = -0.15;
      B(g, 0.22, 1.08, 0.3, 0.34, 1.11, 0.34, M.black, false);               // card slot
      B(g, -0.3, 0.75, 0.3, 0.3, 0.82, 0.33, M.black, false);                // cash slot
      const head = k.text('ATM', { size: 0.8, color: '#fff', bg: '#c4653a', width: 256, height: 96 }); head.position.set(0, 1.65, 0.305); g.add(head);
      B(g, -0.5, 1.6, 0.0, 0.5, 1.63, 0.55, M.darkPlastic);                  // privacy hood
      put(g, x, z, rot);
      solid(g);
    });
  }

  /** Round steel vault door on a wall, local front +z, centre at height y. */
  function vaultDoor(x: number, y: number, z: number, rot: number) {
    k.model('Bank vault door', 'Town', () => {
      const g = grp();
      const st = k.mat('#aab3bb', { metal: 0.8, rough: 0.3 });
      B(g, -1.1, -1.1, 0, 1.1, 1.1, 0.1, k.mat('#6d767e', { metal: 0.6 }));
      C(g, 0, 0.1, 0, 0.95, 0.95, 0.15, st, 28).rotation.x = Math.PI / 2;
      g.children[g.children.length - 1].position.set(0, 0, 0.18);
      C(g, 0, 0, 0, 0.2, 0.2, 0.1, M.chrome, 16).rotation.x = Math.PI / 2;
      g.children[g.children.length - 1].position.set(0, 0, 0.3);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; bar(g, [0, 0, 0.33], [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.33], 0.05, M.chrome); }
      put(g, x, z, rot, y);
    });
  }

  /** Painting easel with a canvas, local front +z. */
  function easel(x: number, z: number, rot: number, art: THREE.Material) {
    k.model('Easel', 'School furniture', () => {
      const g = grp();
      for (const s of [-1, 1]) bar(g, [s * 0.4, 0, 0.25], [s * 0.08, 1.75, 0], 0.04, wood);
      bar(g, [0, 0, -0.45], [0, 1.6, 0], 0.04, wood);
      B(g, -0.42, 0.78, 0.08, 0.42, 0.82, 0.22, wood);                        // ledge
      const cv = B(g, -0.4, 0.82, 0.1, 0.4, 1.62, 0.13, M.paper); cv.rotation.x = -0.12;
      const p = mesh(g, new THREE.PlaneGeometry(0.74, 0.74), art, [0, 1.22, 0.17], [-0.12, 0, 0], [1, 1, 1], false); void p;
      put(g, x, z, rot);
      k.collide(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
    });
  }

  /** Harmonium on a dari with a pair of tabla. Player faces local +z. */
  function musicCorner(x: number, z: number, rot: number) {
    k.model('Harmonium and tabla', 'School furniture', () => {
      const g = grp();
      B(g, -1.2, 0, -0.9, 1.2, 0.03, 0.9, k.mat('#8b1e2d', { rough: 1 }));    // dari
      for (let i = 0; i < 5; i++) B(g, -1.2, 0.031, -0.8 + i * 0.4, 1.2, 0.034, -0.72 + i * 0.4, k.mat('#e2b84a', { rough: 1 }), false);
      // harmonium
      B(g, -0.7, 0.03, -0.45, 0.1, 0.3, -0.05, darkWood);
      B(g, -0.68, 0.3, -0.2, 0.08, 0.32, -0.05, M.white, false);              // keys
      for (let i = 0; i < 9; i++) if (i % 7 !== 2 && i % 7 !== 6) B(g, -0.66 + i * 0.085, 0.32, -0.2, -0.63 + i * 0.085, 0.345, -0.12, M.black, false);
      for (let i = 0; i < 6; i++) B(g, -0.68, 0.06 + i * 0.04, -0.47, 0.08, 0.09 + i * 0.04, -0.44, i % 2 ? darkWood : k.mat('#3b2a1f'), false); // bellows
      for (let i = 0; i < 6; i++) C(g, -0.6 + i * 0.1, 0.3, -0.35, 0.015, 0.015, 0.04, M.brass, 6);  // stops
      // tabla (dayan) and baya
      C(g, 0.55, 0.03, -0.1, 0.1, 0.12, 0.26, wood, 14);
      C(g, 0.55, 0.29, -0.1, 0.1, 0.1, 0.01, k.mat('#efe6d2'), 14); C(g, 0.55, 0.3, -0.1, 0.035, 0.035, 0.005, M.black, 10);
      S(g, 0.85, 0.15, -0.1, 0.15, k.mat('#b5603c', { metal: 0.5, rough: 0.4 }), [1, 0.85, 1], 14);
      C(g, 0.85, 0.26, -0.1, 0.12, 0.12, 0.01, k.mat('#efe6d2'), 14);
      for (const a of [0.55, 0.85]) T(g, [a, 0.04, -0.1], 0.12, 0.03, k.mat('#c0392b'), [Math.PI / 2, 0, 0], Math.PI * 2, 12); // cushion rings
      for (const a of [-0.3, 0.7]) R(g, a - 0.25, 0.03, 0.2, a + 0.25, 0.12, 0.65, 0.04, k.mat('#2f8f83'));  // floor cushions
      put(g, x, z, rot);
    });
  }

  /** Indian flag on an office stand. */
  let flagMats: THREE.Material[] | null = null;
  function indoorFlag(x: number, z: number, rot = 0) {
    k.model('Indoor flag stand', 'Decor', () => {
      const g = grp();
      flagMats ??= ['#ff9933', '#ffffff', '#138808'].map((c) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.9 }));
      C(g, 0, 0, 0, 0.22, 0.25, 0.06, M.brass, 14);
      C(g, 0, 0.06, 0, 0.02, 0.025, 2.2, M.brass, 8);
      S(g, 0, 2.3, 0, 0.05, M.brass);
      flagMats.forEach((m, i) => mesh(g, new THREE.PlaneGeometry(0.9, 0.2), m, [0.47, 2.15 - i * 0.2, 0], [0, 0, 0], [1, 1, 1], false));
      T(g, [0.47, 1.95, 0.003], 0.06, 0.008, k.mat('#000080'), [0, 0, 0], Math.PI * 2, 16);
      put(g, x, z, rot);
      k.collide(x - 0.25, z - 0.25, x + 0.25, z + 0.25);
    });
  }

  /** Bicycle along local x (no collider: callers add one for the whole stand). */
  function bicycleShape(g: G, x: number, z: number, rot: number) {
    const b = grp();
    const fm = pick();
    for (const a of [-0.5, 0.5]) { T(b, [a, 0.34, 0], 0.32, 0.025, M.rubber, [0, 0, 0], Math.PI * 2, 18); bar(b, [a, 0.34, -0.02], [a, 0.34, 0.02], 0.03, M.chrome); }
    bar(b, [-0.5, 0.34, 0], [0, 0.36, 0], 0.03, fm); bar(b, [0, 0.36, 0], [-0.15, 0.85, 0], 0.035, fm); bar(b, [-0.5, 0.34, 0], [-0.15, 0.85, 0], 0.03, fm);
    bar(b, [-0.15, 0.85, 0], [0.38, 0.85, 0], 0.035, fm); bar(b, [0, 0.36, 0], [0.38, 0.82, 0], 0.035, fm); bar(b, [0.38, 0.95, 0], [0.5, 0.34, 0], 0.03, fm);
    R(b, -0.28, 0.88, -0.07, -0.06, 0.94, 0.07, 0.02, M.black);              // seat
    bar(b, [0.38, 1.0, -0.28], [0.38, 1.0, 0.28], 0.025, M.chrome);           // handlebar
    B(b, -0.75, 0.6, -0.12, -0.45, 0.62, 0.12, M.chrome, false);              // carrier
    b.position.set(x, 0, z); b.rotation.y = rot; g.add(b);
  }

  /** Cyber-café cubicle: desk, partitions, lit PC. The user sits on local +z. */
  function cafeDesk(x: number, z: number, rot: number) {
    k.model('Cyber café cubicle', 'Computer', () => {
      const g = grp();
      const lam = k.mat('#e8dcc4');
      B(g, -0.6, 0.72, -0.35, 0.6, 0.76, 0.35, lam);
      for (const s of [-1, 1]) B(g, s * 0.62 - 0.02, 0, -0.38, s * 0.62 + 0.02, 1.4, 0.4, k.mat('#2f6f8f'));
      B(g, -0.6, 0, -0.38, 0.6, 1.4, -0.35, k.mat('#2f6f8f'));
      monitorShape(g, 0, 0.76, -0.12, 0.56);
      B(g, -0.25, 0.76, 0.08, 0.25, 0.78, 0.22, M.darkPlastic, false);
      B(g, 0.32, 0, -0.3, 0.52, 0.42, 0.15, M.darkPlastic);
      C(g, -0.45, 0.76, 0.0, 0.05, 0.05, 0.02, M.darkPlastic, 10);           // headphones base
      T(g, [-0.45, 0.88, 0.0], 0.09, 0.015, M.black, [0, 0, 0], Math.PI, 12);
      put(g, x, z, rot);
      solid(g, 0, 0.76);
    });
  }

  /** Free phone-charging kiosk: tall cabinet with lockers, cables and a small screen. Front local +z. */
  function chargingKiosk(x: number, z: number, rot: number) {
    k.model('Phone charging kiosk', 'Town', () => {
      const g = grp();
      const body = k.mat('#e67e22', { rough: 0.5 });
      B(g, -0.55, 0, -0.3, 0.55, 2.0, 0.3, body);
      B(g, -0.5, 0.25, 0.3, 0.5, 1.45, 0.32, k.mat('#2a2d33'), false);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        const cx = -0.24 + c * 0.48, cy = 0.35 + r * 0.38;
        B(g, cx - 0.2, cy, 0.32, cx + 0.2, cy + 0.32, 0.34, M.glassClear, false);
        B(g, cx - 0.06, cy + 0.05, 0.27, cx + 0.06, cy + 0.27, 0.3, M.black, false); // phone
        bar(g, [cx + 0.1, cy + 0.3, 0.33], [cx + 0.02, cy + 0.04, 0.34], 0.012, M.white); // cable
      }
      for (let i = 0; i < 4; i++) bar(g, [-0.35 + i * 0.22, 1.55, 0.31], [-0.4 + i * 0.22, 1.2, 0.5], 0.015, i % 2 ? M.white : M.black); // loose cables
      B(g, -0.3, 1.55, 0.3, 0.3, 1.8, 0.32, W.screen, false);
      const t = k.text('FREE CHARGING · मुफ़्त चार्जिंग', { size: 1.05, color: '#fff', bg: '#c4501a', width: 512, height: 80 }); t.position.set(0, 1.9, 0.305); g.add(t);
      put(g, x, z, rot);
      solid(g);
    });
  }

  /** Row of steel waiting-room seats (station, bank, police station). Sitters face local +z. */
  function seatRow(x: number, z: number, rot: number, n: number) {
    k.model('Row of waiting seats', 'Town furniture', () => {
      const g = grp();
      const st = k.mat('#9aa3ad', { metal: 0.7, rough: 0.35 });
      const len = n * 0.6;
      B(g, -len / 2, 0.3, -0.05, len / 2, 0.36, 0.05, st);
      for (const a of [-len / 2 + 0.2, len / 2 - 0.2]) { B(g, a - 0.03, 0, -0.25, a + 0.03, 0.33, 0.25, st); B(g, a - 0.2, 0, -0.25, a + 0.2, 0.03, 0.25, st, false); }
      for (let i = 0; i < n; i++) {
        const a = -len / 2 + 0.3 + i * 0.6;
        B(g, a - 0.26, 0.4, -0.22, a + 0.26, 0.46, 0.22, st);
        B(g, a - 0.26, 0.46, -0.27, a + 0.26, 0.9, -0.21, st);
      }
      put(g, x, z, rot);
      solid(g, 0, 0.9);
    });
  }

  /** Wall clock, front local +z, mounted at height y. */
  function wallClock(x: number, y: number, z: number, rot: number) {
    k.model('Wall clock', 'Decor', () => {
      const g = grp();
      mesh(g, new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24), M.white, [0, 0, 0.03], [Math.PI / 2, 0, 0], [1, 1, 1], false);
      T(g, [0, 0, 0.05], 0.28, 0.025, darkWood, [0, 0, 0], Math.PI * 2, 24);
      bar(g, [0, 0, 0.065], [0, 0.18, 0.065], 0.02, M.black); bar(g, [0, 0, 0.07], [0.13, -0.05, 0.07], 0.025, M.black);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; B(g, Math.cos(a) * 0.22 - 0.01, Math.sin(a) * 0.22 - 0.01, 0.06, Math.cos(a) * 0.22 + 0.01, Math.sin(a) * 0.22 + 0.01, 0.062, M.black, false); }
      put(g, x, z, rot, y);
    });
  }

  /** Executive desk with a glass top, files, phone and a name plate; the officer sits at local -z. */
  function officeDesk(x: number, z: number, rot: number, plate: string) {
    k.model('Office desk', 'Furniture', () => {
      const g = grp();
      B(g, -1.2, 0.72, -0.55, 1.2, 0.78, 0.55, darkWood);
      B(g, -1.18, 0.78, -0.53, 1.18, 0.79, 0.53, M.glassClear, false);
      for (const s of [-1, 1]) B(g, s * 0.95 - 0.25, 0, -0.5, s * 0.95 + 0.25, 0.72, 0.5, darkWood);
      B(g, -0.7, 0.2, 0.45, 0.7, 0.72, 0.5, wood, false);                      // modesty panel
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B(g, s * 0.95 - 0.22, 0.08 + i * 0.22, -0.52, s * 0.95 + 0.22, 0.26 + i * 0.22, -0.5, wood, false);
      for (const [a, c] of [[-0.9, '#c0392b'], [-0.75, '#1d3a8a'], [-0.6, '#d9a13b']] as const) B(g, a, 0.79, -0.25, a + 0.12, 0.84 + rnd() * 0.06, 0.15, k.mat(c), false); // files
      R(g, 0.6, 0.79, -0.3, 0.9, 0.87, -0.05, 0.02, M.darkPlastic);           // phone
      C(g, 0.3, 0.79, -0.25, 0.05, 0.04, 0.12, M.brass, 10);                   // pen stand
      C(g, -0.2, 0.79, -0.3, 0.07, 0.08, 0.04, M.chrome, 14);                  // bell
      const np = k.text(plate, { size: 0.7, color: '#fff4d6', bg: '#5b2a12', width: 512, height: 96 }); np.position.set(0, 0.88, 0.3); np.rotation.x = -0.4; g.add(np);
      B(g, -0.35, 0.79, 0.24, 0.35, 0.82, 0.36, darkWood, false);
      put(g, x, z, rot);
      solid(g, 0, 0.79);
    });
  }

  /** Letter-sorting pigeonholes on a wall, front local +z. */
  function pigeonholes(x: number, z: number, rot: number, len: number) {
    k.model('Letter pigeonholes', 'Town furniture', () => {
      const g = grp();
      B(g, -len / 2, 0.9, -0.2, len / 2, 2.2, 0.2, wood);
      for (let r = 0; r < 4; r++) for (let c = 0; c < Math.floor(len / 0.3); c++) {
        const x0 = -len / 2 + 0.04 + c * 0.3, y0 = 0.95 + r * 0.31;
        B(g, x0, y0, 0.0, x0 + 0.26, y0 + 0.27, 0.205, k.mat('#3b2a1f'), false);
        if (rnd() > 0.35) B(g, x0 + 0.03, y0, 0.08, x0 + 0.23, y0 + 0.08 + rnd() * 0.12, 0.22, rnd() > 0.5 ? M.white : k.mat('#f5e6c8'), false);
      }
      B(g, -len / 2, 0, -0.2, len / 2, 0.9, 0.2, darkWood);
      put(g, x, z, rot);
      solid(g);
    });
  }

  /** Railway track along x from x1 to x2 at z (ballast, sleepers, two rails). */
  function railTrack(x1: number, x2: number, z: number) {
    k.model('Railway track', 'Town', () => {
      const g = grp();
      B(g, x1, 0, z - 1.6, x2, 0.12, z + 1.6, k.mat('#7d756b', { rough: 1 }), false);
      for (let x = x1 + 0.3; x < x2; x += 0.65) B(g, x - 0.12, 0.12, z - 1.3, x + 0.12, 0.2, z + 1.3, k.mat('#6b5a45'), false);
      for (const s of [-0.84, 0.84]) { B(g, x1, 0.2, z + s - 0.04, x2, 0.34, z + s + 0.04, k.mat('#8c8f94', { metal: 0.8, rough: 0.3 }), false); }
      put(g, 0, 0);
    });
  }

  /** Swing set for the park (frame along x). */
  function swingSet(x: number, z: number) {
    k.model('Swing set', 'Outdoor', () => {
      const g = grp();
      const fr = k.mat('#c0392b', { metal: 0.4, rough: 0.5 });
      for (const s of [-1.6, 1.6]) { bar(g, [s, 0, -0.9], [s, 2.4, 0], 0.08, fr); bar(g, [s, 0, 0.9], [s, 2.4, 0], 0.08, fr); }
      bar(g, [-1.7, 2.4, 0], [1.7, 2.4, 0], 0.09, fr);
      for (const s of [-0.75, 0.75]) {
        for (const a of [-0.22, 0.22]) bar(g, [s + a, 2.4, 0], [s + a, 0.5, 0], 0.02, M.chrome);
        B(g, s - 0.27, 0.45, -0.15, s + 0.27, 0.5, 0.15, k.mat('#f2c230'));
      }
      put(g, x, z);
      k.collide(x - 1.7, z - 0.95, x - 1.5, z + 0.95); k.collide(x + 1.5, z - 0.95, x + 1.7, z + 0.95);
    });
  }

  /**
   * A framed painting or chart on a wall: material `art` on a plane, front local +z. The frame is one merged mesh and
   * both pieces hide together with the wall they hang on when the camera cuts that wall away (2 draw calls).
   */
  function framedArt(x: number, y: number, z: number, rot: number, w: number, h: number, art: THREE.Material, frame: THREE.Material = darkWood) {
    k.model('Framed picture', 'Decor', () => {
      const g = grp();
      const geos = [[0, h / 2, w + 0.1, 0.05], [0, -h / 2, w + 0.1, 0.05], [-w / 2, 0, 0.05, h], [w / 2, 0, 0.05, h]].map(([a, b, ww, hh]) => new THREE.BoxGeometry(ww, hh, 0.04).translate(a, b, 0.02));
      const fr = mesh(g, mergeGeometries(geos, false), frame, [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
      const pic = mesh(g, new THREE.PlaneGeometry(w, h), art, [0, 0, 0.012], [0, 0, 0], [1, 1, 1], false);
      put(g, x, z, rot, y);
      const bb = new THREE.Box3().setFromObject(g);
      const box = { minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z };
      k.fadeWithWall(fr, box); k.fadeWithWall(pic, box);
    });
  }

  /** Several boxes merged into one mesh that fades with the wall it is mounted on (one draw call). */
  function fadeBoxes(list: number[][], m: THREE.Material) {
    if (!list.length) return;
    const geos = list.map(([x1, y1, z1, x2, y2, z2]) => new THREE.BoxGeometry(Math.abs(x2 - x1), Math.abs(y2 - y1), Math.abs(z2 - z1)).translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
    const o = new THREE.Mesh(mergeGeometries(geos, false), m);
    o.receiveShadow = true;
    k.root.add(o);
    const box = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const [x1, , z1, x2, , z2] of list) { box.minX = Math.min(box.minX, x1, x2); box.maxX = Math.max(box.maxX, x1, x2); box.minZ = Math.min(box.minZ, z1, z2); box.maxZ = Math.max(box.maxZ, z1, z2); }
    k.fadeWithWall(o, box);
    return o;
  }

  /** Window frame, sill, mullion, optional pane and open shutters on an outside wall (fades with the wall). */
  function windowDressing(cx: number, cz: number, along: 'x' | 'z', out: number, y1: number, y2: number, w: number, frameM: THREE.Material, shutterM?: THREE.Material, pane?: THREE.Material) {
    const byMat = new Map<THREE.Material, number[][]>();
    const f = (a1: number, b1: number, c1: number, a2: number, b2: number, c2: number, m: THREE.Material) => {
      const l = byMat.get(m) ?? []; byMat.set(m, l);
      if (along === 'x') l.push([cx + a1, b1, cz + out * c1, cx + a2, b2, cz + out * c2]);
      else l.push([cx + out * c1, b1, cz + a1, cx + out * c2, b2, cz + a2]);
    };
    const z1 = 0.11, z2 = 0.2;
    f(-w / 2 - 0.1, y2, z1, w / 2 + 0.1, y2 + 0.1, z2, frameM);             // head
    f(-w / 2 - 0.15, y1 - 0.12, z1, w / 2 + 0.15, y1, z2 + 0.08, frameM);    // sill
    f(-w / 2 - 0.1, y1, z1, -w / 2, y2, z2, frameM);
    f(w / 2, y1, z1, w / 2 + 0.1, y2, z2, frameM);
    f(-0.03, y1, z1, 0.03, y2, z2 - 0.02, frameM);                           // mullion
    if (pane) f(-w / 2, y1, 0.1, w / 2, y2, 0.12, pane);
    if (shutterM) { f(-w / 2 - 0.55, y1, z1, -w / 2 - 0.12, y2, z1 + 0.04, shutterM); f(w / 2 + 0.12, y1, z1, w / 2 + 0.55, y2, z1 + 0.04, shutterM); }
    for (const [m, l] of byMat) fadeBoxes(l, m);
  }

  return {
    streetLight, autoRickshaw, chaiStall, fence, bush, flower, tree, banyan, hill,
    sofa, armchair, chair, desk, bed, bookshelf, poster, plant, bench, rug,
    tulsi, coffeeTable, tvUnit, router, jhula, kitchenCounter, stove, fridge, diningTable, dabbas, homeComputer, globe, wardrobe,
    dressingTable, ringLight, beanbag, radioCabinet, washbasin, bucket,
    dcDoor, keypad, serverRack, guardianConsole,
    gateArch, flagpole, lawn, receptionDesk, noticeBoard, labDesk, labMonitor, board, serverCabinet, readingTable, staffTable, almirah,
    waterCooler, scienceBench, teacherDesk, studentDesk, locker, trophyCabinet, corridorBench, canteenCounter, qrStand, canteenTable,
    stage, fountain, flowerBed, goalpost, hoop, neighbourHouse, windowDressing, fadeBoxes,
    deskRow, desktop, labStation, counter, goodsShelf, sacks, stall, bus, policeJeep, postBox, atmMachine, vaultDoor, easel, musicCorner,
    indoorFlag, bicycleShape, cafeDesk, chargingKiosk, seatRow, wallClock, officeDesk, pigeonholes, railTrack, swingSet, framedArt,
    helpers: { B, C, S, R, T, bar, mesh, grp, put, dyn },
  };
}
