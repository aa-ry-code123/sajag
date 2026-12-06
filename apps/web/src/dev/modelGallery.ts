// Dev-only page (/models.html): renders every 3D model in the game with its name and instance count.
// Not part of the production build (only index.html is a build entry).
import * as THREE from 'three';
import { NPCS } from '@sajag/shared';
import { buildWorld } from '../game/world';
import { Humanoid, NPC_EXTRAS } from '../game/characters';

interface Entry { name: string; category: string; count: number; sample: THREE.Object3D }

const world = buildWorld('high', { captureModels: true });
const entries: Entry[] = [];
for (const [name, m] of world.kit.models) if (m.sample) entries.push({ name, category: m.category, count: m.count, sample: m.sample });

// Characters (built in Game.ts, not in the world builder).
entries.push({ name: 'Player (your avatar)', category: 'Character', count: 1, sample: new Humanoid({ skin: '#d9a47a', hair: '#1b1512', hairStyle: 'short', top: '#f4f6fb', bottom: '#1f2c55', height: 0.9, extras: ['tie', 'idcard', 'bag'] }).root });
for (const n of NPCS) entries.push({ name: n.name, category: 'Character', count: 1, sample: new Humanoid({ ...n.look, extras: NPC_EXTRAS[n.id] }).root });
entries.push({ name: 'Ambient student', category: 'Character', count: 12, sample: new Humanoid({ skin: '#f1c9a5', hair: '#1b1512', hairStyle: 'long', top: '#f4f6fb', bottom: '#1f2c55', height: 0.86, extras: ['tie', 'idcard', 'bag'] }).root });

const order = ['Character', 'Building', 'Home furniture', 'Home appliance', 'Furniture', 'Decor', 'Computer', 'School', 'School furniture', 'Data Center', 'Outdoor', 'Nature', 'Town', 'Terrain'];
entries.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category) || a.name.localeCompare(b.name));

const q = new URLSearchParams(location.search);
const only = q.get('only');
if (only) for (let i = entries.length - 1; i >= 0; i--) if (entries[i].category !== only) entries.splice(i, 1);
const close = q.has('close'); // frame the upper half (faces) for a close look
const W = close ? 480 : 360, H = close ? 480 : 270;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#efe6d4');
scene.add(new THREE.HemisphereLight('#ffffff', '#b8a58a', 1.6));
const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(5, 10, 7); scene.add(sun);
const cam = new THREE.PerspectiveCamera(35, W / H, 0.01, 2000);

document.body.style.cssText = 'margin:0;padding:24px;background:#1b1a17;color:#fbf3e4;font:14px system-ui,sans-serif';
const total = entries.reduce((s, e) => s + e.count, 0);
const head = document.createElement('div');
head.innerHTML = `<h1 style="margin:0 0 4px;font-size:28px">SAJAG · every 3D model in the game</h1><p style="margin:0 0 20px;opacity:.8">${entries.length} distinct models · ${total} placed instances · all built in code (no model files)</p>`;
document.body.appendChild(head);
const grid = document.createElement('div');
grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px';
document.body.appendChild(grid);

const box = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();
entries.forEach((e, i) => {
  const obj = e.sample;
  obj.updateMatrixWorld(true);
  box.setFromObject(obj); box.getSize(size); box.getCenter(center);
  if (close) center.y += size.y * 0.28;
  const holder = new THREE.Group(); holder.add(obj); obj.position.sub(center); scene.add(holder);
  const r = Math.max(size.length() / 2, 0.2) * (close ? 0.38 : 1);
  const dist = r / Math.sin((cam.fov * Math.PI) / 360) * 1.05;
  const dir = new THREE.Vector3(0.75, 0.55, 1).normalize();
  cam.position.copy(dir.multiplyScalar(dist)); cam.near = dist / 100; cam.far = dist * 10; cam.updateProjectionMatrix(); cam.lookAt(0, 0, 0);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(holder);
  const card = document.createElement('figure');
  card.style.cssText = 'margin:0;background:#2a2824;border-radius:10px;overflow:hidden';
  card.innerHTML = `<img src="${url}" style="width:100%;display:block" alt=""><figcaption style="padding:8px 10px"><b>${i + 1}. ${e.name}</b> <span style="float:right;color:#ffb347;font-weight:700">×${e.count}</span><br><span style="opacity:.65;font-size:12px">${e.category}</span></figcaption>`;
  grid.appendChild(card);
});
const stats = (o: THREE.Object3D) => {
  let meshes = 0, tris = 0;
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; meshes += m.userData.parts ?? 1; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; });
  return { meshes, tris: Math.round(tris) };
};
(window as unknown as { __inventory: unknown }).__inventory = entries.map((e) => ({ name: e.name, category: e.category, count: e.count, ...stats(e.sample) }));
document.title = 'ready';
