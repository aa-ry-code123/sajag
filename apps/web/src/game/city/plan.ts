// The city plan of Palanpur (fictionalised): road centre lines, the Kirti Stambh roundabout, auto stands and the
// reserved footprints of every place, plus the road graph the traffic drives on.
import type { RoadGraph, Stand } from '../cityTypes';

export interface Road { id: string; a: [number, number]; b: [number, number]; w: number; name: string; busy?: number }
/** A footprint. noFoot: false means it does not narrow the footpaths next to it. */
export interface Rect { minX: number; minZ: number; maxX: number; maxZ: number; noFoot?: boolean }

/** City extent (the ground and the 'town' zone). */
export const EXTENT: Rect = { minX: -255, minZ: -205, maxX: 255, maxZ: 255 };

/** Kirti Stambh roundabout: island radius, carriageway inner/outer radius and the centre line. */
export const CIRCLE = { x: 50, z: -70, island: 10, inner: 10, outer: 18, r: 14 };

/** Straight two-lane streets (centre line a→b, width w). Arms of the roundabout end on its centre-line ring. */
export const ROADS: Road[] = [
  { id: 'A', a: [-130, 14], b: [170, 14], w: 7, name: 'Station Road', busy: 0.8 },
  { id: 'B1', a: [50, -130], b: [50, -84], w: 8, name: 'Kirti Stambh Marg (south)' },
  { id: 'B2', a: [50, -56], b: [50, 165], w: 7, name: 'Kirti Stambh Marg', busy: 0.6 },
  { id: 'C1', a: [-130, -70], b: [36, -70], w: 8, name: 'Gathaman Road', busy: 0.6 },
  { id: 'C2', a: [64, -70], b: [170, -70], w: 8, name: 'Hospital Road', busy: 0.6 },
  { id: 'D', a: [-130, -130], b: [-130, 165], w: 7, name: 'Heera Bazaar Road', busy: 0.7 },
  { id: 'E', a: [170, -130], b: [170, 165], w: 7, name: 'Ambaji Road' },
  { id: 'F', a: [-130, -130], b: [170, -130], w: 7, name: 'Maidan Road' },
  { id: 'AP', a: [170, 14], b: [262, 14], w: 7, name: 'Airport Road' },
  { id: 'G', a: [-130, 165], b: [170, 165], w: 7, name: 'Bagh Road' },
  { id: 'H', a: [-52, 14], b: [-52, 165], w: 7, name: 'Vidyalaya Road' },
  { id: 'K', a: [50, 82], b: [170, 82], w: 7, name: 'Civil Lines' },
  { id: 'L', a: [-130, 90], b: [-52, 90], w: 7, name: 'Kothi Road' },
  { id: 'M', a: [-40, -130], b: [-40, -70], w: 7, name: 'Society Road' },
];

/** Railway: two tracks east of the station, crossing Ambaji Road at a level crossing. */
export const RAIL = { x1: 60, x2: 252, tracks: [-13.6, -23.4], platform1: { z1: -12, z2: -6 }, platform2: { z1: -21.6, z2: -15.4 } };

/** Auto stands: the point is the kerb-side spot where autos wait (yaw = the direction they face, 0 = +z). */
export const STANDS: Omit<Stand, 'node'>[] = [
  { id: 'stand_gate', name: 'Gruham · School Gate', x: 22, z: 16.6, yaw: -Math.PI / 2 },
  { id: 'auto_stand', name: 'Palanpur Junction auto stand', x: 131, z: 11.4, yaw: Math.PI / 2 },
  { id: 'stand_kirti', name: 'Kirti Stambh', x: 52.6, z: -44, yaw: 0 },
  { id: 'stand_heera', name: 'Heera Bazaar', x: -127.4, z: 62, yaw: 0 },
  { id: 'stand_oldgate', name: 'Gathaman Darwaja', x: -132.6, z: -58, yaw: Math.PI },
  { id: 'stand_mall', name: 'Palanpur Mall', x: 140, z: 16.6, yaw: -Math.PI / 2 },
  { id: 'stand_hospital', name: 'Civil Hospital', x: 100, z: -72.6, yaw: Math.PI / 2 },
  { id: 'stand_bagh', name: 'Chaman Bagh', x: 96, z: 167.6, yaw: -Math.PI / 2 },
  { id: 'stand_palace', name: "Nawab's Palace", x: -66, z: 167.6, yaw: -Math.PI / 2 },
  { id: 'stand_ground', name: 'Kite Ground', x: 100, z: -132.6, yaw: Math.PI / 2 },
  { id: 'stand_police', name: 'Police Chowki', x: -82, z: 16.6, yaw: -Math.PI / 2 },
  { id: 'stand_vav', name: 'Mithi Vav', x: -132.6, z: -116, yaw: Math.PI },
  { id: 'stand_society', name: 'Gandhi Nagar Society', x: -18, z: -72.6, yaw: Math.PI / 2 },
  { id: 'stand_newspaper', name: 'Banas Samachar', x: 140, z: -67.4, yaw: -Math.PI / 2 },
  { id: 'stand_rto', name: 'RTO Palanpur', x: 78, z: 84.6, yaw: -Math.PI / 2 },
];

/** Builds the road graph: nodes at every junction, bend, end, stand and at most every `step` metres. */
export function buildGraph(step = 45): RoadGraph {
  const nodes: { id: number; x: number; z: number }[] = [];
  const edges: [number, number][] = [];
  const nodeAt = (x: number, z: number) => {
    for (const n of nodes) if (Math.abs(n.x - x) < 0.6 && Math.abs(n.z - z) < 0.6) return n.id;
    nodes.push({ id: nodes.length, x: +x.toFixed(2), z: +z.toFixed(2) });
    return nodes.length - 1;
  };
  const addEdge = (a: number, b: number) => { if (a !== b && !edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) edges.push([a, b]); };
  // roundabout ring
  const RING = 16, ring: number[] = [];
  for (let i = 0; i < RING; i++) { const a = (i / RING) * Math.PI * 2; ring.push(nodeAt(CIRCLE.x + Math.cos(a) * CIRCLE.r, CIRCLE.z + Math.sin(a) * CIRCLE.r)); }
  for (let i = 0; i < RING; i++) addEdge(ring[i], ring[(i + 1) % RING]);
  // straight roads, split at every point of interest that lies on them
  for (const r of ROADS) {
    const [ax, az] = r.a, [bx, bz] = r.b, len = Math.hypot(bx - ax, bz - az);
    const ts = new Set<number>([0, 1]);
    const onRoad = (x: number, z: number, tol = 0.6) => {
      const t = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (len * len);
      if (t < -1e-6 || t > 1 + 1e-6) return null;
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      return Math.hypot(px - x, pz - z) <= tol ? t : null;
    };
    for (const o of ROADS) for (const p of [o.a, o.b]) { const t = onRoad(p[0], p[1]); if (t !== null) ts.add(t); }
    // crossings of perpendicular roads
    for (const o of ROADS) {
      if (o === r) continue;
      const ox = o.a[0] === o.b[0], rx = ax === bx;
      if (ox === rx) continue;
      const x = rx ? ax : o.a[0], z = rx ? o.a[1] : az;
      const inO = ox ? z >= Math.min(o.a[1], o.b[1]) - 0.5 && z <= Math.max(o.a[1], o.b[1]) + 0.5 : x >= Math.min(o.a[0], o.b[0]) - 0.5 && x <= Math.max(o.a[0], o.b[0]) + 0.5;
      const t = onRoad(x, z);
      if (inO && t !== null) ts.add(t);
    }
    for (const s of STANDS) { const t = onRoad(s.x, s.z, r.w / 2); if (t !== null) ts.add(t); }
    const sorted = [...ts].sort((p, q) => p - q);
    const pts: number[] = [];
    for (let i = 0; i < sorted.length; i++) {
      pts.push(sorted[i]);
      if (i < sorted.length - 1) {
        const gap = (sorted[i + 1] - sorted[i]) * len, n = Math.floor(gap / step);
        for (let j = 1; j <= n; j++) { const t = sorted[i] + ((sorted[i + 1] - sorted[i]) * j) / (n + 1); pts.push(t); }
      }
    }
    let prev = -1;
    for (const t of pts) {
      const id = nodeAt(ax + (bx - ax) * t, az + (bz - az) * t);
      if (prev >= 0) addEdge(prev, id);
      prev = id;
    }
  }
  return { nodes, edges, laneOffset: 1.8 };
}

export function nearestNode(g: RoadGraph, x: number, z: number) {
  let best = 0, bd = Infinity;
  for (const n of g.nodes) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n.id; } }
  return best;
}

/** Rectangles of road surface (for keeping buildings and trees off the streets). */
export function roadRects(margin = 0): Rect[] {
  return ROADS.map((r) => {
    const h = r.w / 2 + margin;
    return { minX: Math.min(r.a[0], r.b[0]) - (r.a[0] === r.b[0] ? h : 0), maxX: Math.max(r.a[0], r.b[0]) + (r.a[0] === r.b[0] ? h : 0), minZ: Math.min(r.a[1], r.b[1]) - (r.a[1] === r.b[1] ? h : 0), maxZ: Math.max(r.a[1], r.b[1]) + (r.a[1] === r.b[1] ? h : 0) };
  });
}
export const hit = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

/** Mithi Vav stepwell: the pit (a hole in the ground) and the walkable gallery around it. */
export const VAV = { pit: { x1: -194, x2: -180, z1: -180, z2: -146 }, gallery: { x1: -199, x2: -175, z1: -185, z2: -140 } };
