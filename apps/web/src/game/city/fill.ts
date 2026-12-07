// City fill: rows of shops and houses along every street frontage, housing societies and apartments in the blocks
// behind them, and trees in what is left. Everything is written into the merged cells (one collider per building).
import type { Ctx } from './ctx';
import { ROADS, EXTENT, roadRects, hit, type Rect } from './plan';
import { treeProto } from './protos';

const SHOPS: [string, string][] = [
  ['જય અંબે કિરાણા', 'Jai Ambe Kirana'], ['શ્રીજી મેડિકલ', 'Shreeji Medical'], ['પટેલ હાર્ડવેર', 'Patel Hardware'], ['ગણેશ સ્વીટ્સ', 'Ganesh Sweets'],
  ['મોબાઇલ વર્લ્ડ', 'Mobile World'], ['ખોડિયાર ટી', 'Khodiyar Tea'], ['સરસ્વતી બુક સ્ટોલ', 'Saraswati Books'], ['રાધે ક્લોથ', 'Radhe Cloth Store'],
  ['ઓમ સાઇબર કાફે', 'Om Cyber Cafe'], ['ભારત ઇલેક્ટ્રિકલ', 'Bharat Electricals'], ['ઉમિયા ફરસાણ', 'Umiya Farsan'], ['ચામુંડા ટ્રાવેલ્સ', 'Chamunda Travels'],
  ['ક્રિષ્ના ડેરી', 'Krishna Dairy'], ['સાગર ફોટો સ્ટુડિયો', 'Sagar Photo Studio'], ['નિલકંઠ પાન', 'Nilkanth Pan'], ['જલારામ ખમણ', 'Jalaram Khaman'],
  ['બનાસ ડેરી પાર્લર', 'Banas Dairy Parlour'], ['અરિહંત જ્વેલર્સ', 'Arihant Jewellers'], ['દ્વારકેશ ટેલર્સ', 'Dwarkesh Tailors'], ['શિવ શક્તિ ઓટો પાર્ટ્સ', 'Shiv Shakti Auto Parts'],
  ['વિશાલ મેગા માર્ટ', 'Vishal Mega Mart'], ['અમૂલ પાર્લર', 'Amul Parlour'], ['સ્ટેટ બેંક ATM', 'SBI ATM'], ['ગાયત્રી ક્લિનિક', 'Gayatri Clinic'],
];
const HOUSE = ['#f3e3c6', '#e9d5b5', '#f6ead0', '#dfe8d8', '#f2d7c9', '#e6e0f0', '#d9e6ee', '#f5e1a8', '#efd9b8', '#e0cfa8'];
const SHOPC = ['#c0392b', '#2f6f8f', '#2f8f83', '#d9a13b', '#7e57c2', '#e67e22', '#1d3a8a', '#8b1e2d'];
const SOC: [string, string][] = [['ગાંધીનગર સોસાયટી', 'Gandhi Nagar Society'], ['શિવમ પાર્ક', 'Shivam Park'], ['ગોકુલ નગર', 'Gokul Nagar'], ['આનંદ વિહાર', 'Anand Vihar'], ['સહજાનંદ સોસાયટી', 'Sahajanand Society']];

export function buildFill(c: Ctx) {
  const { cells, k, quality } = c;
  const low = quality === 'low';
  const rnd = c.rnd;
  const roads = roadRects(2.6);
  const placed: Rect[] = [];
  const win = c.mats.winLit;
  const ok = (r: Rect, roadPad = 0) => {
    if (r.minX < EXTENT.minX + 3 || r.maxX > EXTENT.maxX - 3 || r.minZ < EXTENT.minZ + 3 || r.maxZ > EXTENT.maxZ - 3) return false;
    const g = { minX: r.minX - roadPad, maxX: r.maxX + roadPad, minZ: r.minZ - roadPad, maxZ: r.maxZ + roadPad };
    if (roads.some((q) => hit(g, q))) return false;
    if (c.reserved.some((q) => hit(r, { minX: q.minX - 0.8, maxX: q.maxX + 0.8, minZ: q.minZ - 0.8, maxZ: q.maxZ + 0.8 }))) return false;
    if (placed.some((q) => hit(r, { minX: q.minX - 1.2, maxX: q.maxX + 1.2, minZ: q.minZ - 1.2, maxZ: q.maxZ + 1.2 }))) return false;
    // the roundabout (a circle of radius 20.5 + footpath)
    const cx = Math.max(r.minX, Math.min(50, r.maxX)), cz = Math.max(r.minZ, Math.min(-70, r.maxZ));
    return Math.hypot(cx - 50, cz + 70) > 23;
  };
  let si = 0, soc = 0;
  let nB = 0;
  /** A building: body, parapet, windows on the faces (front = the face toward the street), optional shop front. */
  const building = (r: Rect, front: 'n' | 's' | 'e' | 'w', floors: number, kind: 'house' | 'shop' | 'apt' | 'old') => {
    const h = floors * 3.1 + 0.3, col = kind === 'old' ? ['#d9b77a', '#c97b4a', '#e8d5b0', '#b5c9a0'][Math.floor(rnd() * 4)] : HOUSE[Math.floor(rnd() * HOUSE.length)];
    cells.box(r.minX, 0, r.minZ, r.maxX, h, r.maxZ, col);
    k.colliders.push({ minX: r.minX, maxX: r.maxX, minZ: r.minZ, maxZ: r.maxZ, maxY: h });
    cells.box(r.minX - 0.12, h, r.minZ - 0.12, r.maxX + 0.12, h + 0.45, r.maxZ + 0.12, kind === 'apt' ? '#c97b4a' : '#f4ede0');
    if (rnd() < 0.6) { const tx = r.minX + 1 + rnd() * (r.maxX - r.minX - 2.5), tz = r.minZ + 1 + rnd() * (r.maxZ - r.minZ - 2.5); cells.box(tx, h, tz, tx + 1.3, h + 1.2, tz + 1.3, '#1c1c20', 'detail'); }
    const faces: ('n' | 's' | 'e' | 'w')[] = low ? [front] : [front, ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[front]];
    for (const f of faces) {
      const hz = f === 'n' || f === 's', a0 = hz ? r.minX : r.minZ, a1 = hz ? r.maxX : r.maxZ, p = f === 'n' ? r.minZ : f === 's' ? r.maxZ : f === 'w' ? r.minX : r.maxX, o = f === 'n' || f === 'w' ? -1 : 1;
      const n = Math.max(1, Math.floor((a1 - a0) / 3.2)), step = (a1 - a0) / n, only = ({ n: 'nz', s: 'pz', w: 'nx', e: 'px' } as const)[f];
      for (let fl = kind === 'shop' && f === front ? 1 : 0; fl < floors; fl++) {
        const y = fl * 3.1 + 1.1;
        if (low || f !== front) { // one glass band per floor (cheap), mullions are painted by the gaps of the other floors
          if (hz) cells.box(a0 + 0.6, y, Math.min(p, p + o * 0.06), a1 - 0.6, y + 1.3, Math.max(p, p + o * 0.06), win, 'static', { only });
          else cells.box(Math.min(p, p + o * 0.06), y, a0 + 0.6, Math.max(p, p + o * 0.06), y + 1.3, a1 - 0.6, win, 'static', { only });
        } else for (let i = 0; i < n; i++) {
          const m = a0 + step * (i + 0.5);
          if (hz) cells.box(m - 0.65, y, Math.min(p, p + o * 0.06), m + 0.65, y + 1.3, Math.max(p, p + o * 0.06), win, 'static', { only });
          else cells.box(Math.min(p, p + o * 0.06), y, m - 0.65, Math.max(p, p + o * 0.06), y + 1.3, m + 0.65, win, 'static', { only });
        }
        if (fl > 0 && f === front && kind !== 'old') { // balcony ledge
          if (hz) cells.box(a0 + 0.4, y - 0.95, Math.min(p, p + o * 0.7), a1 - 0.4, y - 0.8, Math.max(p, p + o * 0.7), '#c9c0ae', 'detail');
          else cells.box(Math.min(p, p + o * 0.7), y - 0.95, a0 + 0.4, Math.max(p, p + o * 0.7), y - 0.8, a1 - 0.4, '#c9c0ae', 'detail');
        }
      }
      if (f === front) {
        if (kind === 'shop') {
          // shutter, an awning and the signboard
          const sc = SHOPC[si % SHOPC.length], [gu, en] = SHOPS[si++ % SHOPS.length], w = a1 - a0;
          const rot = f === 'n' ? Math.PI : f === 's' ? 0 : f === 'w' ? -Math.PI / 2 : Math.PI / 2;
          const box = (d1: number, d2: number, y1: number, y2: number, e: number, paint: string, layer: 'static' | 'detail' = 'static') => hz
            ? cells.box(a0 + e, y1, Math.min(p + o * d1, p + o * d2), a1 - e, y2, Math.max(p + o * d1, p + o * d2), paint, layer)
            : cells.box(Math.min(p + o * d1, p + o * d2), y1, a0 + e, Math.max(p + o * d1, p + o * d2), y2, a1 - e, paint, layer);
          box(0, 0.05, 0, 2.6, 0.4, rnd() < 0.7 ? '#2a2119' : '#8a8a88');
          box(0, 0.3, 2.6, 2.85, 0.3, '#8a8a88');
          box(0, 1.3, 2.95, 3.05, 0.2, sc, 'detail');
          const mx = (a0 + a1) / 2, sx = hz ? mx : p + o * 0.08, sz = hz ? p + o * 0.08 : mx;
          c.atlasQuad(c.atlasSign(gu, en, '#fff', sc), sx, 3.55, sz, rot, Math.min(w - 0.6, 4.4));
        } else if (kind !== 'apt' || rnd() < 0.5) {
          const m = (a0 + a1) / 2; // front door
          if (hz) cells.box(m - 0.55, 0, Math.min(p, p + o * 0.06), m + 0.55, 2.2, Math.max(p, p + o * 0.06), '#6b4a2a', 'static', { only });
          else cells.box(Math.min(p, p + o * 0.06), 0, m - 0.55, Math.max(p, p + o * 0.06), 2.2, m + 0.55, '#6b4a2a', 'static', { only });
        }
      }
    }
    placed.push(r);
    c.mm.top.push({ box: { minX: r.minX, maxX: r.maxX, minZ: r.minZ, maxZ: r.maxZ }, color: kind === 'shop' ? '#d9b36a' : kind === 'apt' ? '#c9a27a' : '#d8c3a5' });
    nB++;
  };
  const kindAt = (x: number, z: number, frontage: boolean): ['house' | 'shop' | 'apt' | 'old', number] => {
    if (x < -155) return ['old', 2 + Math.floor(rnd() * 2)];
    if (x > 56 && z < -76) return ['apt', 4 + Math.floor(rnd() * 2)];
    if (frontage && (Math.abs(z - 14) < 30 || Math.abs(z + 70) < 20 || Math.abs(x + 130) < 20 || rnd() < 0.35)) return ['shop', 2 + Math.floor(rnd() * 2)];
    return [rnd() < 0.15 ? 'apt' : 'house', rnd() < 0.15 ? 4 : 2 + Math.floor(rnd() * 2)];
  };

  // ---- 1. street frontages
  for (const r of ROADS) {
    const hz = r.a[1] === r.b[1], hw = r.w / 2;
    const lo = hz ? Math.min(r.a[0], r.b[0]) : Math.min(r.a[1], r.b[1]), hi = hz ? Math.max(r.a[0], r.b[0]) : Math.max(r.a[1], r.b[1]);
    const line = hz ? r.a[1] : r.a[0];
    for (const side of [-1, 1]) {
      let t = lo + 4;
      while (t < hi - 4) {
        const w = 7 + Math.floor(rnd() * 6), d = 9 + Math.floor(rnd() * 5), f0 = line + side * (hw + 2.9), f1 = f0 + side * d;
        const rect: Rect = hz ? { minX: t, maxX: t + w, minZ: Math.min(f0, f1), maxZ: Math.max(f0, f1) } : { minX: Math.min(f0, f1), maxX: Math.max(f0, f1), minZ: t, maxZ: t + w };
        if (ok(rect)) {
          const [kind, fl] = kindAt((rect.minX + rect.maxX) / 2, (rect.minZ + rect.maxZ) / 2, true);
          building(rect, hz ? (side < 0 ? 's' : 'n') : (side < 0 ? 'e' : 'w'), fl, kind);
          t += w + 0.4 + (rnd() < 0.2 ? 3 : 0);
        } else t += 2;
      }
    }
  }

  // ---- 2. blocks behind the frontages: societies of houses and apartment towers, trees in the gaps
  const trees = [0, 1, 2, 3].map((v) => treeProto(v, low));
  const plain = cells.plainMat();
  const G = 14;
  for (let x = EXTENT.minX + 5; x < EXTENT.maxX - 12; x += G) for (let z = EXTENT.minZ + 5; z < EXTENT.maxZ - 12; z += G) {
    const jx = x + rnd() * 2, jz = z + rnd() * 2;
    const [kind, fl] = kindAt(jx, jz, false);
    const w = kind === 'apt' ? 11 + rnd() * 2 : 8 + rnd() * 3, d = kind === 'apt' ? 11 + rnd() * 2 : 8 + rnd() * 3;
    const rect: Rect = { minX: jx, maxX: jx + w, minZ: jz, maxZ: jz + d };
    if (rnd() < 0.82 && ok(rect, 1.5)) {
      // front faces the nearest road direction
      let best = 'n' as 'n' | 's' | 'e' | 'w', bd = Infinity;
      const cx = jx + w / 2, cz = jz + d / 2;
      for (const r of ROADS) {
        const hz = r.a[1] === r.b[1];
        const inside = hz ? cx >= Math.min(r.a[0], r.b[0]) && cx <= Math.max(r.a[0], r.b[0]) : cz >= Math.min(r.a[1], r.b[1]) && cz <= Math.max(r.a[1], r.b[1]);
        if (!inside) continue;
        const dd = hz ? Math.abs(cz - r.a[1]) : Math.abs(cx - r.a[0]);
        if (dd < bd) { bd = dd; best = hz ? (cz > r.a[1] ? 'n' : 's') : (cx > r.a[0] ? 'w' : 'e'); }
      }
      building(rect, best, fl, kind);
    } else {
      const tx = jx + 4 + rnd() * 6, tz = jz + 4 + rnd() * 6;
      const tr: Rect = { minX: tx - 1, maxX: tx + 1, minZ: tz - 1, maxZ: tz + 1 };
      if (ok(tr, 0.5) && rnd() < 0.8) { const v = Math.floor(rnd() * 4), s = 0.9 + rnd() * 0.5; cells.instance('ftree' + v, { geo: trees[v], mat: plain }, tx, 0, tz, rnd() * 6, s); k.collide(tx - 0.3 * s, tz - 0.3 * s, tx + 0.3 * s, tz + 0.3 * s); }
    }
  }
  // society gate boards at a few side lanes
  for (const [x, z, rot] of [[-14, -70.5 + 5.6, 0], [0, -130 + 5.6, 0], [-90, 165 - 5.6, Math.PI], [150, 82 + 5.6, 0], [-80, -130 + 5.6, 0]] as const) {
    const [gu, en] = SOC[soc++ % SOC.length];
    c.board(gu + ' · ' + en, x, 2.6, z, rot, 4.4, '#fff4d6', '#8f3f2b');
  }
  return nB;
}
