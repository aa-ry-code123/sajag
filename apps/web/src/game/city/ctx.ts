// Shared context handed from world.ts to the city builders.
import type * as THREE from 'three';
import type { WorldKit, AABB } from '../builders';
import type { makeProps } from '../props';
import type { Seat, Walkway, CrowdSpot, Landmark } from '../cityTypes';
import type { Cells, Quality } from './cells';
import type { Rect } from './plan';

export type Side = 'n' | 's' | 'w' | 'e';
export type Bx = { x1: number; z1: number; x2: number; z2: number };
export type Dr = { c: number; w: number; h?: number };
export type Zone = 'home' | 'school' | 'datacenter' | 'town';

export interface Ctx {
  k: WorldKit;
  cells: Cells;
  P: ReturnType<typeof makeProps>;
  W: Record<string, THREE.MeshStandardMaterial>;
  GL: Record<string, THREE.MeshStandardMaterial>;
  wood: THREE.Material;
  darkWood: THREE.Material;
  quality: Quality;
  rnd: () => number;
  objects: { id: string; x: number; z: number; radius: number; label: string; zone: Zone }[];
  /** Minimap: ground layers (drawn first), roads, then buildings. */
  mm: { base: { box: AABB; color: string }[]; roads: { box: AABB; color: string }[]; top: { box: AABB; color: string }[] };
  roofs: THREE.Group[];
  animated: ((t: number) => void)[];
  loc: (id: string, name: string, x: number, z: number, zone?: Zone) => void;
  seats: Seat[];
  walkways: Walkway[];
  crowd: CrowdSpot[];
  landmarks: Landmark[];
  /** Footprints that buildings, trees and footpaths must keep clear of. */
  reserved: Rect[];
  /** Street-light pools of light (x, z) for the night glow. */
  pools: [number, number][];
  mats: Record<string, THREE.Material>;
  bld: (name: string, b: Bx, h: number, wall: THREE.Material, roofM: THREE.Material, floorM: THREE.Material, doors: Partial<Record<Side, Dr[]>>, mmColor: string, trim?: THREE.Material) => THREE.Group;
  wins: (b: Bx, side: Side, at: number[], y1?: number, y2?: number, w?: number, shutter?: THREE.Material) => void;
  sign: (text: string, b: Bx, side: Side, c: number, y: number, size: number, color: string, bg: string, glow?: THREE.Material, height?: number) => THREE.Mesh;
  plate: (text: string, x: number, y: number, z: number, rot: number, size: number, color: string, bg: string, height?: number) => THREE.Mesh;
  paint: (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, glow?: boolean) => THREE.Material;
  write: (g: CanvasRenderingContext2D, rows: [string, number, string][], x: number, y: number, maxW: number, align?: CanvasTextAlign) => void;
  chart: (title: string, rows: string[], bg?: string, head?: string, w?: number, h?: number) => THREE.Material;
  plane: (m: THREE.Material, w: number, h: number, x: number, y: number, z: number, rot: number) => THREE.Mesh;
  /** Free-standing text board (not on a wall): both faces, on posts if `posts`. */
  board: (text: string, x: number, y: number, z: number, rot: number, size: number, color: string, bg: string, height?: number) => void;
  /** Atlas sign (shared texture, merges per cell) and a world quad for it, written into the cells. */
  atlasSign: (top: string, bottom: string | null, fg: string, bg: string) => { u0: number; v0: number; u1: number; v1: number; mat: THREE.Material };
  atlasQuad: (s: { u0: number; v0: number; u1: number; v1: number; mat: THREE.Material }, x: number, y: number, z: number, rot: number, w: number, h?: number) => void;
}
