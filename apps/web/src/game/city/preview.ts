// Dev-only city preview (open /src/game/city/preview.html?q=low): renders buildWorld() without the game,
// for screenshots and draw-call measurements while the engine is being edited.
import * as THREE from 'three';
import { buildWorld } from '../world';

const q = (new URLSearchParams(location.search).get('q') ?? 'low') as 'low' | 'medium' | 'high';
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: q !== 'low' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#a9d4f0');
scene.fog = new THREE.Fog('#cfe3ef', 90, q === 'low' ? 220 : 380);
const hemi = new THREE.HemisphereLight('#cfe8ff', '#6b5a3a', 1.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d6', 2.6); sun.position.set(-40, 70, -30); scene.add(sun);
const camera = new THREE.PerspectiveCamera(55, canvas.clientWidth / canvas.clientHeight, 0.1, 900);
const t0 = performance.now();
const world = buildWorld(q);
const buildMs = performance.now() - t0;
scene.add(world.kit.root);
let player = { x: 0, z: 12, yaw: 0 };
let top: null | { x: number; y: number; z: number; tx: number; tz: number } = null;
function frame() {
  if (top) { camera.position.set(top.x, top.y, top.z); camera.lookAt(top.tx, 0, top.tz); }
  else {
    const cy = player.yaw + Math.PI, p = 0.36, d = 6.2;
    camera.position.set(player.x + Math.sin(cy) * Math.cos(p) * d, 1.45 + Math.sin(p) * d, player.z + Math.cos(cy) * Math.cos(p) * d);
    camera.lookAt(player.x, 1.45, player.z);
  }
  camera.updateMatrixWorld();
  // roofs hide when the player is under them; walls between camera and player hide
  for (const r of world.roofs) { const f = r.userData.footprint; r.visible = top !== null || !(player.x > f.minX - 0.3 && player.x < f.maxX + 0.3 && player.z > f.minZ - 0.3 && player.z < f.maxZ + 0.3); }
  const cx = camera.position.x, cz = camera.position.z;
  for (const m of world.kit.fadeables) {
    const b = m.userData.box; if (!b) continue;
    let hit = false;
    if (!top) for (let i = 0; i <= 20; i++) { const x = cx + (player.x - cx) * i / 20, z = cz + (player.z - cz) * i / 20; if (x > b.minX - 0.15 && x < b.maxX + 0.15 && z > b.minZ - 0.15 && z < b.maxZ + 0.15) { hit = true; break; } }
    m.visible = !hit;
  }
  for (const f of world.animated) f(performance.now() / 1000);
  renderer.render(scene, camera);
  renderer.render(scene, camera); // second render: the cell culler runs one frame late
}
function free(x: number, z: number, r = 0.37) {
  return world.kit.colliders.every((b) => { const qx = Math.max(b.minX, Math.min(x, b.maxX)), qz = Math.max(b.minZ, Math.min(z, b.maxZ)); return (x - qx) ** 2 + (z - qz) ** 2 >= r * r; });
}
function blockers(x: number, z: number, r = 0.37) {
  return world.kit.colliders.filter((b) => { const qx = Math.max(b.minX, Math.min(x, b.maxX)), qz = Math.max(b.minZ, Math.min(z, b.maxZ)); return (x - qx) ** 2 + (z - qz) ** 2 < r * r; });
}
(window as unknown as Record<string, unknown>).__city = {
  world, renderer, scene, camera, buildMs, free, blockers,
  view(x: number, z: number, yaw = 0) { player = { x, z, yaw }; top = null; (scene.fog as THREE.Fog).near = 90; (scene.fog as THREE.Fog).far = q === 'low' ? 220 : 380; frame(); const i = renderer.info.render; return { calls: i.calls, tris: i.triangles }; },
  top(x: number, y: number, z: number, tx: number, tz: number) { top = { x, y, z, tx, tz }; (scene.fog as THREE.Fog).near = 2000; (scene.fog as THREE.Fog).far = 3000; frame(); const i = renderer.info.render; return { calls: i.calls, tris: i.triangles }; },
  night(f: number) { world.night(f); scene.background = new THREE.Color(f > 0.5 ? '#0a1430' : '#a9d4f0'); (scene.fog as THREE.Fog).color.set(f > 0.5 ? '#141d33' : '#cfe3ef'); hemi.intensity = 1.15 - 0.8 * f; sun.intensity = 2.6 - 2.3 * f; frame(); },
  ready: true,
};
