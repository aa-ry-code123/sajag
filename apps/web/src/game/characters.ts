// Stylised humanoid characters with procedural walk / idle / talk animation.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'bun' | 'curly' | 'bald';
  top: string;
  bottom: string;
  height?: number;
  shoes?: string;
  /** Character details: accessories and features drawn on top of the base body. */
  extras?: Extra[];
}

export type Extra = 'glasses' | 'bindi' | 'dupatta' | 'earrings' | 'bangles' | 'mustache' | 'beard' | 'turban' | 'watch'
  | 'tie' | 'idcard' | 'apron' | 'whistle' | 'labcoat' | 'visor' | 'bag' | 'stick';

/** Each character's own details (glasses, bindi, turban, ...), drawn on the shared body. */
export const NPC_EXTRAS: Record<string, Extra[]> = {
  maa: ['bindi', 'dupatta', 'bangles', 'earrings'], papa: ['mustache', 'watch'], didi: ['earrings', 'watch'],
  dadaji: ['glasses', 'mustache', 'stick'], principal: ['glasses', 'bindi', 'dupatta', 'earrings', 'idcard'], deshmukh: ['mustache', 'idcard'],
  meera: ['glasses', 'mustache', 'idcard', 'watch'], arjun: ['bindi', 'earrings', 'labcoat', 'idcard'], divyesh: ['glasses', 'mustache', 'watch', 'idcard'], fatima: ['glasses', 'dupatta', 'idcard'],
  gurpreet: ['turban', 'beard', 'whistle'], lakshmi: ['bindi', 'earrings', 'idcard'], ramu: ['mustache', 'apron'],
  kabir: ['tie', 'idcard', 'bag'], ananya: ['tie', 'idcard', 'glasses'], rohan: ['tie', 'idcard', 'bag'], zoya: ['tie', 'idcard', 'watch'],
  inspector: ['idcard', 'watch'], postmaster: ['glasses', 'mustache'], gupta: ['mustache', 'apron'], manager: ['glasses', 'earrings', 'idcard'],
  salim: ['beard', 'watch'], pillai: ['mustache', 'idcard', 'whistle'],
  kavach: ['visor'],
};

const geoCache = new Map<string, THREE.BufferGeometry>();
function geo(key: string, make: () => THREE.BufferGeometry) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, rough = 0.75) {
  const k = color + rough;
  let m = matCache.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough }); matCache.set(k, m); }
  return m;
}

export class Humanoid {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  /** Head group (hats and helmets can be attached to it). */
  readonly head = new THREE.Group();
  private armL = new THREE.Group();
  private armR = new THREE.Group();
  private legL = new THREE.Group();
  private legR = new THREE.Group();
  private phase = Math.random() * 10;
  speed = 0; // current horizontal speed m/s
  talking = false;
  waving = 0;
  label?: THREE.Sprite;
  marker?: THREE.Object3D;
  /** Body pose: standing/walking, seated (hips bent, legs forward) or riding a bicycle. */
  pose: 'stand' | 'sit' | 'bike' = 'stand';
  /** What a seated person does: rest, write in a notebook, or look up at the board. */
  sitAct: 'idle' | 'write' | 'listen' = 'idle';
  /** Pedalling rate on the bicycle (radians per second of crank). */
  pedal = 0;

  constructor(public look: Look) {
    const s = look.height ?? 1;
    const skin = mat(look.skin, 0.6);
    const top = mat(look.top);
    const bottom = mat(look.bottom);
    const hair = mat(look.hair, 0.9);
    const shoe = mat(look.shoes ?? '#2b2b30', 0.5);

    this.root.add(this.body);
    this.body.scale.setScalar(s);

    // Legs (pivot at hip, y = 0.9)
    for (const [leg, x] of [[this.legL, -0.11], [this.legR, 0.11]] as const) {
      leg.position.set(x, 0.9, 0);
      const thigh = new THREE.Mesh(geo('leg', () => new THREE.CapsuleGeometry(0.085, 0.62, 6, 16)), bottom);
      thigh.position.y = -0.4;
      const foot = new THREE.Mesh(geo('foot', () => new THREE.BoxGeometry(0.15, 0.08, 0.26)), shoe);
      foot.position.set(0, -0.84, 0.05);
      leg.add(thigh, foot);
      this.body.add(leg);
    }
    // Torso
    const torso = new THREE.Mesh(geo('torso', () => new THREE.CapsuleGeometry(0.2, 0.42, 8, 22)), top);
    torso.position.y = 1.2;
    torso.scale.set(1.05, 1, 0.72);
    const hips = new THREE.Mesh(geo('hips', () => new THREE.CapsuleGeometry(0.19, 0.08, 8, 20)), bottom);
    hips.position.y = 0.94;
    hips.scale.set(1.05, 1, 0.75);
    this.body.add(torso, hips);
    // Arms (pivot at shoulder)
    for (const [arm, x] of [[this.armL, -0.29], [this.armR, 0.29]] as const) {
      arm.position.set(x, 1.45, 0);
      const sleeve = new THREE.Mesh(geo('sleeve', () => new THREE.CapsuleGeometry(0.07, 0.28, 6, 14)), top);
      sleeve.position.y = -0.18;
      const fore = new THREE.Mesh(geo('fore', () => new THREE.CapsuleGeometry(0.058, 0.26, 6, 14)), skin);
      fore.position.y = -0.48;
      arm.add(sleeve, fore);
      this.body.add(arm);
    }
    // Neck + head
    const neck = new THREE.Mesh(geo('neck', () => new THREE.CylinderGeometry(0.06, 0.07, 0.12, 14)), skin);
    neck.position.y = 1.63;
    this.body.add(neck);
    this.head.position.y = 1.83;
    const skull = new THREE.Mesh(geo('head', () => new THREE.SphereGeometry(0.19, 32, 24)), skin);
    skull.scale.set(0.95, 1.05, 1);
    // Face: eyes with whites, pupils and a catch-light; brows, nose, mouth, ears.
    const white = mat('#fbfaf6', 0.4), pupilM = mat('#1a1410', 0.25), shine = mat('#ffffff', 0.1);
    const browM = mat(look.hair === '#f4f4f4' ? '#bdbdbd' : look.hair, 0.9);
    for (const sx of [-1, 1]) {
      const ew = new THREE.Mesh(geo('eyewhite', () => new THREE.SphereGeometry(0.032, 12, 8)), white);
      ew.position.set(sx * 0.066, 0.02, 0.158); ew.scale.set(1, 1.15, 0.6);
      const pu = new THREE.Mesh(geo('pupil', () => new THREE.SphereGeometry(0.019, 10, 8)), pupilM);
      pu.position.set(sx * 0.066, 0.018, 0.176);
      const hl = new THREE.Mesh(geo('glint', () => new THREE.SphereGeometry(0.006, 6, 4)), shine);
      hl.position.set(sx * 0.066 + 0.008, 0.028, 0.193);
      const brow = new THREE.Mesh(geo('brow', () => new THREE.BoxGeometry(0.06, 0.012, 0.02)), browM);
      brow.position.set(sx * 0.068, 0.072, 0.168); brow.rotation.z = sx * -0.12;
      const ear = new THREE.Mesh(geo('ear', () => new THREE.SphereGeometry(0.04, 12, 10)), skin);
      ear.position.set(sx * 0.18, 0, 0); ear.scale.set(0.45, 1, 0.75);
      this.head.add(ew, pu, hl, brow, ear);
    }
    const nose = new THREE.Mesh(geo('nose', () => new THREE.ConeGeometry(0.026, 0.07, 8)), skin);
    nose.position.set(0, -0.025, 0.19); nose.rotation.x = Math.PI / 2 - 0.25; nose.scale.set(1, 1, 0.8);
    const mouth = new THREE.Mesh(geo('mouth', () => new THREE.TorusGeometry(0.035, 0.008, 6, 12, Math.PI)), mat('#8a3b3b', 0.6));
    mouth.position.set(0, -0.085, 0.165); mouth.rotation.z = Math.PI;
    this.head.add(skull, nose, mouth);
    this.addHair(look.hairStyle, hair);
    this.body.add(this.head);

    // Clothing details: collar, buttons, belt, cuffs, hands, shoe soles.
    const trim = mat(shade(look.top, look.top === '#ffffff' || look.top === '#f4f6fb' ? -0.05 : 0.18));
    for (const sx of [-1, 1]) {
      const collar = new THREE.Mesh(geo('collar', () => new THREE.BoxGeometry(0.1, 0.035, 0.012)), trim);
      collar.position.set(sx * 0.05, 1.555, 0.128); collar.rotation.set(-0.35, sx * 0.35, sx * -0.75);
      this.body.add(collar);
    }
    const btnM = mat(shade(look.top, -0.35), 0.4);
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(geo('button', () => new THREE.SphereGeometry(0.012, 6, 4)), btnM);
      b.position.set(0, 1.44 - i * 0.12, 0.148);
      this.body.add(b);
    }
    const belt = new THREE.Mesh(geo('belt', () => new THREE.CylinderGeometry(0.205, 0.205, 0.045, 18)), mat('#2a201a', 0.5));
    belt.position.y = 1.0; belt.scale.set(1.05, 1, 0.75);
    const buckle = new THREE.Mesh(geo('buckle', () => new THREE.BoxGeometry(0.05, 0.035, 0.015)), mat('#c9a24a', 0.3));
    buckle.position.set(0, 1.0, 0.155);
    this.body.add(belt, buckle);
    const sole = mat('#e9e4da', 0.8);
    for (const [arm] of [[this.armL], [this.armR]] as const) {
      const cuff = new THREE.Mesh(geo('cuff', () => new THREE.CylinderGeometry(0.074, 0.074, 0.04, 10)), trim);
      cuff.position.y = -0.33;
      const hand = new THREE.Mesh(geo('hand', () => new THREE.SphereGeometry(0.058, 14, 10)), skin);
      hand.position.y = -0.66; hand.scale.set(0.9, 1.1, 0.7);
      arm.add(cuff, hand);
    }
    for (const leg of [this.legL, this.legR]) {
      const so = new THREE.Mesh(geo('sole', () => new THREE.BoxGeometry(0.16, 0.025, 0.28)), sole);
      so.position.set(0, -0.89, 0.05);
      leg.add(so);
    }
    for (const e of look.extras ?? []) this.addExtra(e, look);

    for (const g of [this.body, this.head, this.armL, this.armR, this.legL, this.legR]) mergeParts(g);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    // Blob shadow keeps characters grounded on low quality where shadows are off.
    const blob = new THREE.Mesh(
      geo('blob', () => new THREE.CircleGeometry(0.35, 20)),
      new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }),
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    this.root.add(blob);
  }

  private addExtra(e: Extra, look: Look) {
    const H = this.head, B = this.body;
    switch (e) {
      case 'glasses': {
        const fm = mat('#2a2a30', 0.3), lens = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.35, roughness: 0.05 });
        for (const sx of [-1, 1]) {
          const rim = new THREE.Mesh(geo('rim', () => new THREE.TorusGeometry(0.038, 0.006, 6, 16)), fm); rim.position.set(sx * 0.066, 0.02, 0.19);
          const gl = new THREE.Mesh(geo('lens', () => new THREE.CircleGeometry(0.036, 14)), lens); gl.position.set(sx * 0.066, 0.02, 0.191);
          const arm = new THREE.Mesh(geo('temple', () => new THREE.BoxGeometry(0.006, 0.006, 0.17)), fm); arm.position.set(sx * 0.16, 0.025, 0.06); arm.rotation.y = sx * 0.22; arm.scale.z = 0.75;
          H.add(rim, gl, arm);
        }
        const bridge = new THREE.Mesh(geo('bridge', () => new THREE.BoxGeometry(0.05, 0.006, 0.006)), fm); bridge.position.set(0, 0.03, 0.195); H.add(bridge);
        break;
      }
      case 'bindi': { const b = new THREE.Mesh(geo('bindi', () => new THREE.CircleGeometry(0.012, 10)), mat('#c62828', 0.4)); b.position.set(0, 0.075, 0.188); H.add(b); break; }
      case 'earrings': for (const sx of [-1, 1]) { const r = new THREE.Mesh(geo('earring', () => new THREE.TorusGeometry(0.018, 0.005, 6, 12)), mat('#e2b84a', 0.25)); r.position.set(sx * 0.185, -0.055, 0.01); r.rotation.y = Math.PI / 2; H.add(r); } break;
      case 'bangles': for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(geo('bangle', () => new THREE.TorusGeometry(0.068, 0.009, 6, 16)), mat(['#e2b84a', '#c62828', '#2e7d32'][i], 0.3)); r.rotation.x = Math.PI / 2; r.position.y = -0.56 - i * 0.025; this.armL.add(r); } break;
      case 'watch': { const w = new THREE.Mesh(geo('watch', () => new THREE.TorusGeometry(0.066, 0.012, 6, 16)), mat('#3b3b40', 0.3)); w.rotation.x = Math.PI / 2; w.position.y = -0.58; const f = new THREE.Mesh(geo('watchface', () => new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12)), mat('#e0e6ea', 0.1)); f.rotation.z = Math.PI / 2; f.position.set(-0.07, -0.58, 0); this.armL.add(w, f); break; }
      case 'mustache': { const m = new THREE.Mesh(geo('mustache', () => new THREE.CapsuleGeometry(0.014, 0.07, 4, 8)), mat(look.hair, 0.9)); m.rotation.z = Math.PI / 2; m.position.set(0, -0.062, 0.18); H.add(m); break; }
      case 'beard': { const b = new THREE.Mesh(geo('beard', () => new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.4)), mat(look.hair, 0.95)); b.position.set(0, -0.02, 0.03); b.scale.set(1.05, 1.2, 1.05); H.add(b); break; }
      case 'turban': {
        const tm = mat('#1e3a8a', 0.8);
        const t = new THREE.Mesh(geo('turban', () => new THREE.SphereGeometry(0.215, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), tm); t.position.y = 0.04; t.scale.set(1, 1.15, 1.05);
        const fold = new THREE.Mesh(geo('turbanfold', () => new THREE.TorusGeometry(0.19, 0.03, 8, 20)), tm); fold.position.y = 0.06; fold.rotation.x = Math.PI / 2 - 0.25;
        H.add(t, fold);
        break;
      }
      case 'dupatta': {
        const dm = mat(shade(look.bottom, 0.15), 0.9);
        const front = new THREE.Mesh(geo('dupattaF', () => new THREE.BoxGeometry(0.1, 0.62, 0.015)), dm); front.position.set(0.0, 1.25, 0.152); front.rotation.z = 0.62;
        const back = new THREE.Mesh(geo('dupattaB', () => new THREE.BoxGeometry(0.1, 0.62, 0.015)), dm); back.position.set(0.0, 1.25, -0.152); back.rotation.z = -0.62;
        const sh = new THREE.Mesh(geo('dupattaS', () => new THREE.BoxGeometry(0.11, 0.02, 0.3)), dm); sh.position.set(-0.17, 1.56, 0);
        B.add(front, back, sh); break;
      }
      case 'tie': { const tm = mat('#8b1e2d', 0.6); const k = new THREE.Mesh(geo('tieknot', () => new THREE.BoxGeometry(0.04, 0.035, 0.02)), tm); k.position.set(0, 1.53, 0.14); const t = new THREE.Mesh(geo('tie', () => new THREE.BoxGeometry(0.045, 0.24, 0.012)), tm); t.position.set(0, 1.39, 0.152); t.rotation.x = -0.08; B.add(k, t); break; }
      case 'idcard': {
        const strap = new THREE.Mesh(geo('lanyard', () => new THREE.TorusGeometry(0.13, 0.006, 4, 20, Math.PI)), mat('#1565c0', 0.6)); strap.position.set(0, 1.42, 0.08); strap.rotation.set(-0.3, 0, Math.PI);
        const card = new THREE.Mesh(geo('idcard', () => new THREE.BoxGeometry(0.06, 0.08, 0.008)), mat('#fafafa', 0.5)); card.position.set(0, 1.28, 0.155);
        B.add(strap, card); break;
      }
      case 'apron': { const a = new THREE.Mesh(geo('apron', () => new THREE.BoxGeometry(0.3, 0.5, 0.015)), mat('#f2efe6', 0.9)); a.position.set(0, 1.08, 0.16); B.add(a); break; }
      case 'whistle': { const c = new THREE.Mesh(geo('lanyard', () => new THREE.TorusGeometry(0.13, 0.006, 4, 20, Math.PI)), mat('#ffb300', 0.6)); c.position.set(0, 1.42, 0.08); c.rotation.set(-0.3, 0, Math.PI); const w = new THREE.Mesh(geo('whistle', () => new THREE.CylinderGeometry(0.018, 0.018, 0.06, 10)), mat('#b0bec5', 0.2)); w.rotation.z = Math.PI / 2; w.position.set(0, 1.3, 0.16); B.add(c, w); break; }
      case 'labcoat': {
        const cm = new THREE.MeshStandardMaterial({ color: '#f7f7f4', roughness: 0.8, side: THREE.DoubleSide });
        const coat = new THREE.Mesh(geo('coat', () => new THREE.CylinderGeometry(0.215, 0.235, 0.78, 20, 1, true, 0.45, Math.PI * 2 - 0.9)), cm);
        coat.position.y = 1.17; coat.scale.set(1.08, 1, 0.8);
        const lapelM = mat('#e8e8e2', 0.8);
        const pocket = new THREE.Mesh(geo('coatpocket', () => new THREE.BoxGeometry(0.07, 0.06, 0.01)), lapelM); pocket.position.set(-0.13, 1.36, 0.165);
        const pen = new THREE.Mesh(geo('pen', () => new THREE.CylinderGeometry(0.006, 0.006, 0.07, 6)), mat('#1d3a8a', 0.4)); pen.position.set(-0.12, 1.39, 0.172);
        B.add(coat, pocket, pen); break;
      }
      case 'visor': { const v = new THREE.Mesh(geo('visor', () => new THREE.BoxGeometry(0.3, 0.05, 0.05)), new THREE.MeshStandardMaterial({ color: '#45e0c0', emissive: '#45e0c0', emissiveIntensity: 1.2 })); v.position.set(0, 0.02, 0.17); const an = new THREE.Mesh(geo('antenna', () => new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), mat('#9fe8ff')); an.position.set(0, 0.26, 0); const tip = new THREE.Mesh(geo('antennatip', () => new THREE.SphereGeometry(0.025, 8, 6)), v.material as THREE.Material); tip.position.set(0, 0.35, 0); H.add(v, an, tip); break; }
      case 'bag': { const bm = mat('#c0392b', 0.7); const b = new THREE.Mesh(geo('bag', () => new THREE.BoxGeometry(0.3, 0.36, 0.13)), bm); b.position.set(0, 1.22, -0.2); const p = new THREE.Mesh(geo('bagpocket', () => new THREE.BoxGeometry(0.22, 0.14, 0.05)), mat('#1f2c55', 0.7)); p.position.set(0, 1.12, -0.285); B.add(b, p); for (const sx of [-1, 1]) { const st = new THREE.Mesh(geo('strap', () => new THREE.BoxGeometry(0.035, 0.4, 0.02)), mat('#1f2c55', 0.7)); st.position.set(sx * 0.12, 1.3, 0.12); B.add(st); } break; }
      case 'stick': { const st = new THREE.Mesh(geo('stick', () => new THREE.CylinderGeometry(0.018, 0.02, 0.95, 8)), mat('#6d4c2e', 0.7)); st.position.set(0, -0.95, 0.05); const h = new THREE.Mesh(geo('stickhandle', () => new THREE.TorusGeometry(0.05, 0.016, 6, 10, Math.PI)), mat('#6d4c2e', 0.7)); h.position.set(0.05, -0.48, 0.05); this.armR.add(st, h); break; }
    }
  }

  private addHair(style: Look['hairStyle'], m: THREE.Material) {
    if (style === 'bald') {
      const fringe = new THREE.Mesh(geo('fringe', () => new THREE.TorusGeometry(0.17, 0.035, 6, 16, Math.PI)), m);
      fringe.rotation.set(0, 0, Math.PI);
      fringe.position.set(0, 0.02, -0.03);
      this.head.add(fringe);
      return;
    }
    const cap = new THREE.Mesh(geo('cap', () => new THREE.SphereGeometry(0.205, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55)), m);
    cap.position.y = 0.02;
    cap.rotation.x = -0.25;
    this.head.add(cap);
    for (const sx of [-1, 1]) {
      const side = new THREE.Mesh(geo('sideburn', () => new THREE.SphereGeometry(0.06, 10, 8)), m);
      side.position.set(sx * 0.16, 0.04, -0.02); side.scale.set(0.5, 1.1, 0.9);
      this.head.add(side);
    }
    const fringe = new THREE.Mesh(geo('fringe2', () => new THREE.CapsuleGeometry(0.035, 0.18, 4, 8)), m);
    fringe.rotation.z = Math.PI / 2; fringe.position.set(0, 0.135, 0.13); fringe.rotation.x = 0.3; fringe.scale.set(0.55, 1, 0.6);
    this.head.add(fringe);
    if (style === 'long') {
      const braid = new THREE.Mesh(geo('braid', () => new THREE.CapsuleGeometry(0.045, 0.3, 4, 8)), m);
      braid.position.set(0.09, -0.42, -0.14); braid.rotation.z = 0.15;
      this.head.add(braid);
      const back = new THREE.Mesh(geo('longhair', () => new THREE.CapsuleGeometry(0.16, 0.32, 6, 16)), m);
      back.position.set(0, -0.2, -0.1);
      back.scale.set(1.15, 1, 0.55);
      this.head.add(back);
    } else if (style === 'bun') {
      const bun = new THREE.Mesh(geo('bun', () => new THREE.SphereGeometry(0.09, 12, 10)), m);
      bun.position.set(0, 0.02, -0.22);
      this.head.add(bun);
    } else if (style === 'curly') {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const c = new THREE.Mesh(geo('curl', () => new THREE.SphereGeometry(0.07, 8, 6)), m);
        c.position.set(Math.cos(a) * 0.15, 0.1 + Math.sin(i) * 0.03, Math.sin(a) * 0.15 - 0.03);
        this.head.add(c);
      }
    }
  }

  /** Seated and cycling poses. The caller places the root so the hips sit on the seat / saddle. */
  private updateSeated(dt: number, t: number) {
    this.body.position.y = 0;
    if (this.pose === 'bike') {
      this.phase += dt * this.pedal;
      const c = Math.sin(this.phase);
      // thighs forward-down to the pedals, alternating
      this.legL.rotation.x = -0.72 + c * 0.36;
      this.legR.rotation.x = -0.72 - c * 0.36;
      this.armL.rotation.x = -1.05; this.armR.rotation.x = -1.05;
      this.armL.rotation.z = -0.12; this.armR.rotation.z = 0.12;
      this.body.rotation.x = 0.16;
      this.head.rotation.x = -0.12; this.head.rotation.y = 0;
      return;
    }
    this.body.rotation.x = 0;
    this.legL.rotation.x = -1.45; this.legR.rotation.x = -1.38;
    if (this.sitAct === 'write') {
      const look = Math.sin(t * 0.35 + this.phase) > 0.6;
      this.head.rotation.x = look ? 0 : 0.38;
      this.armR.rotation.x = -0.95 + Math.sin(t * 7) * 0.06; this.armR.rotation.z = -0.12;
      this.armL.rotation.x = -0.9; this.armL.rotation.z = 0.14;
    } else if (this.sitAct === 'listen') {
      this.head.rotation.x = Math.sin(t * 0.5 + this.phase) * 0.06;
      this.armR.rotation.x = -0.85; this.armL.rotation.x = -0.85; this.armR.rotation.z = -0.1; this.armL.rotation.z = 0.1;
    } else {
      this.head.rotation.x = 0;
      this.head.rotation.y = Math.sin(t * 0.25 + this.phase) * 0.35;
      this.armL.rotation.x = -0.45; this.armR.rotation.x = -0.45;
      this.armL.rotation.z = -0.1; this.armR.rotation.z = 0.1;
    }
  }

    setLabel(text: string, color = '#ffffff') {
    const c = document.createElement('canvas');
    const g0 = c.getContext('2d')!;
    const font = '700 46px "Baloo 2", "Noto Sans", system-ui, sans-serif';
    g0.font = font;
    const w = Math.ceil(Math.min(760, g0.measureText(text).width + 48));
    c.width = w + 8; c.height = 96;
    const g = c.getContext('2d')!;
    g.font = font;
    g.fillStyle = 'rgba(8,24,28,0.72)';
    g.beginPath(); g.roundRect(4, 12, w, 70, 35); g.fill();
    g.fillStyle = color;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    // depthTest on: walls hide the names of people standing behind them.
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, depthWrite: false, transparent: true }));
    const H = 0.34;
    sp.scale.set((H * c.width) / c.height, H, 1);
    this.labelBaseY = 2.35 * (this.look.height ?? 1);
    sp.position.y = this.labelBaseY;
    sp.renderOrder = 10;
    this.label = sp;
    this.root.add(sp);
  }
  labelBaseY = 2.35;
  /** Raise the name tag (used when several people stand together so tags don't overlap). */
  setLabelLift(lift: number) { this.lift = lift; if (this.label) this.label.position.y = this.labelBaseY + lift; }
  private lift = 0;

  setMarker(kind: 'quest' | 'side' | null) {
    if (this.marker) { this.root.remove(this.marker); this.marker = undefined; }
    if (!kind) return;
    const color = kind === 'quest' ? '#ffb020' : '#45e0c0';
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.3 });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), m);
    gem.scale.y = 1.6;
    g.add(gem);
    g.position.y = 2.75 * (this.look.height ?? 1) + this.lift;
    this.marker = g;
    this.root.add(g);
  }

  update(dt: number, t: number) {
    if (this.pose !== 'stand') this.updateSeated(dt, t);
    else {
      this.body.rotation.x = 0;
      const moving = this.speed > 0.2;
      const rate = moving ? 2.2 + this.speed * 1.4 : 1.2;
      this.phase += dt * rate;
      const swing = moving ? Math.min(0.75, 0.25 + this.speed * 0.12) : 0;
      const s = Math.sin(this.phase * 2);
      this.legL.rotation.x = s * swing;
      this.legR.rotation.x = -s * swing;
      this.armL.rotation.x = -s * swing * 0.8;
      this.armR.rotation.x = s * swing * 0.8;
      this.armL.rotation.z = -0.08;
      this.armR.rotation.z = 0.08;
      this.body.position.y = moving ? Math.abs(Math.cos(this.phase * 2)) * 0.05 * swing : Math.sin(t * 1.6 + this.phase) * 0.008;
      this.head.rotation.x = this.talking ? Math.sin(t * 9) * 0.05 : 0;
      this.head.rotation.y = 0;
      if (this.talking && !moving) {
        this.armR.rotation.x = -0.4 + Math.sin(t * 3) * 0.25;
        this.armR.rotation.z = 0.25;
      }
    }
    if (this.waving > 0) {
      this.waving -= dt;
      this.armR.rotation.x = -2.6;
      this.armR.rotation.z = 0.4 + Math.sin(t * 12) * 0.35;
    }
    if (this.marker) {
      this.marker.rotation.y += dt * 2;
      this.marker.position.y = 2.75 * (this.look.height ?? 1) + this.lift + Math.sin(t * 3) * 0.08;
    }
  }
}

/** Lighten (amount > 0) or darken (amount < 0) a hex colour. */
function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  if (amount >= 0) c.lerp(new THREE.Color('#ffffff'), amount); else c.lerp(new THREE.Color('#000000'), -amount);
  return '#' + c.getHexString();
}

/** One shared vertex-coloured material for all plain character parts. */
const partsMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });

/**
 * Merge a body part's plain meshes (direct children) into one vertex-coloured mesh, so a detailed
 * character costs about six draw calls. Transparent or glowing parts stay separate.
 */
function mergeParts(group: THREE.Object3D) {
  const geos: THREE.BufferGeometry[] = [];
  const parts = group.children.filter((c): c is THREE.Mesh => {
    const m = c as THREE.Mesh;
    const mm = m.material as THREE.MeshStandardMaterial;
    return !!m.isMesh && !Array.isArray(mm) && !mm.transparent && !(mm.emissiveIntensity > 0 && mm.emissive?.getHex());
  });
  if (parts.length < 2) return;
  for (const m of parts) {
    m.updateMatrix();
    const g = m.geometry.clone().applyMatrix4(m.matrix);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a);
    const g2 = g.index ? g.toNonIndexed() : g;
    const col = (m.material as THREE.MeshStandardMaterial).color;
    const n = g2.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    g2.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    geos.push(g2);
    group.remove(m);
  }
  const merged = mergeGeometries(geos, false);
  if (merged) { const mesh = new THREE.Mesh(merged, partsMat); mesh.userData.parts = parts.length; group.add(mesh); }
}
