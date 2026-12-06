// Stylised humanoid characters with procedural walk / idle / talk animation.
import * as THREE from 'three';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'bun' | 'curly' | 'bald';
  top: string;
  bottom: string;
  height?: number;
  shoes?: string;
}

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
  private head = new THREE.Group();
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
      const thigh = new THREE.Mesh(geo('leg', () => new THREE.CapsuleGeometry(0.085, 0.62, 4, 10)), bottom);
      thigh.position.y = -0.4;
      const foot = new THREE.Mesh(geo('foot', () => new THREE.BoxGeometry(0.15, 0.08, 0.26)), shoe);
      foot.position.set(0, -0.84, 0.05);
      leg.add(thigh, foot);
      this.body.add(leg);
    }
    // Torso
    const torso = new THREE.Mesh(geo('torso', () => new THREE.CapsuleGeometry(0.2, 0.42, 6, 14)), top);
    torso.position.y = 1.2;
    torso.scale.set(1.05, 1, 0.72);
    const hips = new THREE.Mesh(geo('hips', () => new THREE.CapsuleGeometry(0.19, 0.08, 6, 12)), bottom);
    hips.position.y = 0.94;
    hips.scale.set(1.05, 1, 0.75);
    this.body.add(torso, hips);
    // Arms (pivot at shoulder)
    for (const [arm, x] of [[this.armL, -0.29], [this.armR, 0.29]] as const) {
      arm.position.set(x, 1.45, 0);
      const sleeve = new THREE.Mesh(geo('sleeve', () => new THREE.CapsuleGeometry(0.07, 0.28, 4, 8)), top);
      sleeve.position.y = -0.18;
      const fore = new THREE.Mesh(geo('fore', () => new THREE.CapsuleGeometry(0.058, 0.26, 4, 8)), skin);
      fore.position.y = -0.48;
      arm.add(sleeve, fore);
      this.body.add(arm);
    }
    // Neck + head
    const neck = new THREE.Mesh(geo('neck', () => new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8)), skin);
    neck.position.y = 1.63;
    this.body.add(neck);
    this.head.position.y = 1.83;
    const skull = new THREE.Mesh(geo('head', () => new THREE.SphereGeometry(0.19, 20, 16)), skin);
    skull.scale.set(0.95, 1.05, 1);
    const eyeM = mat('#1a1410', 0.3);
    const eyeG = geo('eye', () => new THREE.SphereGeometry(0.025, 8, 6));
    const eL = new THREE.Mesh(eyeG, eyeM); eL.position.set(-0.065, 0.02, 0.17);
    const eR = new THREE.Mesh(eyeG, eyeM); eR.position.set(0.065, 0.02, 0.17);
    const nose = new THREE.Mesh(geo('nose', () => new THREE.SphereGeometry(0.03, 8, 6)), skin); nose.position.set(0, -0.03, 0.19);
    this.head.add(skull, eL, eR, nose);
    this.addHair(look.hairStyle, hair);
    this.body.add(this.head);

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

  private addHair(style: Look['hairStyle'], m: THREE.Material) {
    if (style === 'bald') {
      const fringe = new THREE.Mesh(geo('fringe', () => new THREE.TorusGeometry(0.17, 0.035, 6, 16, Math.PI)), m);
      fringe.rotation.set(0, 0, Math.PI);
      fringe.position.set(0, 0.02, -0.03);
      this.head.add(fringe);
      return;
    }
    const cap = new THREE.Mesh(geo('cap', () => new THREE.SphereGeometry(0.205, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), m);
    cap.position.y = 0.02;
    cap.rotation.x = -0.25;
    this.head.add(cap);
    if (style === 'long') {
      const back = new THREE.Mesh(geo('longhair', () => new THREE.CapsuleGeometry(0.16, 0.32, 4, 10)), m);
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
    if (this.talking && !moving) {
      this.armR.rotation.x = -0.4 + Math.sin(t * 3) * 0.25;
      this.armR.rotation.z = 0.25;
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
