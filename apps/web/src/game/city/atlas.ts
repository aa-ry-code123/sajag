// Sign atlas: many small signboards share one canvas texture (and so one material), which lets the cell merger
// put every shop sign of a cell into a single draw call. Signs glow softly at night through the emissive map.
import * as THREE from 'three';

const PW = 2048, PH = 2048, CW = 512, CH = 128, COLS = PW / CW, ROWS = PH / CH;

export class SignAtlas {
  private pages: { canvas: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture; mat: THREE.MeshStandardMaterial; used: number }[] = [];
  private cache = new Map<string, { mat: THREE.MeshStandardMaterial; u0: number; v0: number; u1: number; v1: number }>();
  readonly materials: THREE.MeshStandardMaterial[] = [];

  private page() {
    let p = this.pages[this.pages.length - 1];
    if (!p || p.used >= COLS * ROWS) {
      const canvas = document.createElement('canvas'); canvas.width = PW; canvas.height = PH;
      const g = canvas.getContext('2d')!;
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.12, roughness: 0.8 });
      mat.userData.keepMat = true;
      p = { canvas, g, tex, mat, used: 0 };
      this.pages.push(p); this.materials.push(mat);
    }
    return p;
  }

  /** Draws a sign (1-2 lines) and returns its material and UV rectangle. */
  sign(top: string, bottom: string | null, fg: string, bg: string, accent?: string) {
    const key = [top, bottom, fg, bg, accent].join('|');
    const hit = this.cache.get(key);
    if (hit) return hit;
    const p = this.page();
    const i = p.used++, cx = (i % COLS) * CW, cy = Math.floor(i / COLS) * CH;
    const g = p.g;
    g.fillStyle = bg; g.fillRect(cx, cy, CW, CH);
    if (accent) { g.fillStyle = accent; g.fillRect(cx, cy + CH - 12, CW, 12); g.fillRect(cx, cy, CW, 6); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
    const fit = (s: string, px: number, y: number) => {
      g.font = `700 ${px}px "Baloo 2", "Noto Sans Gujarati", "Noto Sans", system-ui, sans-serif`;
      const w = g.measureText(s).width, f = Math.min(1, (CW * 0.92) / Math.max(1, w));
      g.font = `700 ${Math.floor(px * f)}px "Baloo 2", "Noto Sans Gujarati", "Noto Sans", system-ui, sans-serif`;
      g.fillText(s, cx + CW / 2, cy + y);
    };
    if (bottom) { fit(top, 50, CH * 0.34); fit(bottom, 36, CH * 0.74); } else fit(top, 62, CH * 0.52);
    p.tex.needsUpdate = true;
    const out = { mat: p.mat, u0: cx / PW, u1: (cx + CW) / PW, v0: 1 - (cy + CH) / PH, v1: 1 - cy / PH };
    this.cache.set(key, out);
    return out;
  }

  /** A sign quad (world space) of width w at centre (x,y,z), facing direction rot (0 = +z). */
  quad(s: { u0: number; v0: number; u1: number; v1: number }, x: number, y: number, z: number, rot: number, w: number, h = w / 4) {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) ? s.u1 : s.u0, uv.getY(i) ? s.v1 : s.v0);
    g.rotateY(rot); g.translate(x, y, z);
    return g;
  }

  night(f: number) { for (const m of this.materials) m.emissiveIntensity = 0.12 + 0.75 * f; }
}
