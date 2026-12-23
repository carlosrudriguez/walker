/**
 * Open water for the 3D skylines, as a painted sheet that climbs slightly to the
 * sky wall, and a small sailing boat to put on it. Uses kit.js, and the depth of
 * the sky wall in ./front.js.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { SHORE_Z } from './front.js';

// The water climbs slightly towards the far shore. It lifts the horizon behind
// the aqueduct, as a longer view across the bay would.
const NEAR_Z = -5.6;
export const RISE = 1.5;
export const seaLevel = (z) => 0.02 + (RISE * (NEAR_Z - z)) / (NEAR_Z - SHORE_Z);

// `near` is where the water begins; the colours run from the far shore forward.
// `detail(c, w, h, rand)` paints more on the sheet, far shore at the top; the
// sheet repeats three times across.
export function water({ near = NEAR_Z, tones = ['#5cc8df', '#2cb1cf', '#1292b6'], detail } = {}) {
  const rand = mulberry(12);
  const map = canvasTex(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, tones[0]);
    g.addColorStop(0.45, tones[1]);
    g.addColorStop(1, tones[2]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const y = rand() * h;
      c.fillStyle = ['#ffffff30', '#a9f0f238', '#0a7fa52b', '#ffffff18'][i % 4];
      c.fillRect(rand() * w, y, 6 + rand() * (14 + y * 0.06), 1 + y / 260);
    }
    detail?.(c, w, h, rand);
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 3;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(110, Math.hypot(RISE, near - SHORE_Z)), new THREE.MeshStandardMaterial({ map, color: '#c4d2d6', roughness: 0.55 }));
  sea.rotation.x = Math.atan(RISE / (near - SHORE_Z)) - Math.PI / 2;
  sea.position.set(6.5, 0.02 + RISE / 2, (near + SHORE_Z) / 2);
  sea.receiveShadow = true;
  return sea;
}

export function sailboat() {
  const b = new Bake();
  b.add(G.cyl(0.3, 0.2, 0.12, 10), '#f6efe2', { at: [0, 0.06, 0], scale: [1.35, 1, 0.5] });
  b.add(G.box(0.5, 0.03, 0.2), '#b8683a', { at: [0, 0.13, 0] });
  b.add(G.cyl(0.012, 0.016, 1.0, 5, { base: true }), '#7b5a3c', { at: [0, 0.1, 0] });
  b.add(G.extrude([[0.03, 0], [0.42, 0.02], [0.03, 0.86]], 0.02), '#ffffff', { at: [0, 0.2, 0] });
  b.add(G.extrude([[-0.03, 0.02], [-0.03, 0.74], [-0.34, 0.02]], 0.02), '#f7ecd8', { at: [0, 0.2, 0.02] });
  return b.build({ castShadow: false });
}
