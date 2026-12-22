/**
 * Berlin's evening air: the painted sky from blue through violet to pink with
 * the far rooftops and church spires, the plaza that fades with distance, and
 * the soft pools and halos of lamplight. Uses kit.js; paintDusk() is the city's
 * `backdrop` and paints in scene units through sx() and sy().
 */
import { THREE, G, col, canvasTex, mulberry } from '../../kit.js';
import { addRaw } from '../shared/shapes.js';

const HORIZON = 1.35; // height of the far streets on the sky wall

// One row of flat roofs. Every so often a block stands taller.
function roofs(c, { sx, sy, unit }, { seed, low, high, tone, light, lamps, step }) {
  const rand = mulberry(seed);
  for (let x = -46; x < 60; x += step * (0.5 + rand() * 0.6)) {
    const w = step * (0.8 + rand() * 0.8),
      top = low + (high - low) * Math.pow(rand(), 1.7);
    const px = sx(x),
      py = sy(HORIZON + top),
      pw = w * unit;
    const g = c.createLinearGradient(0, py, 0, sy(HORIZON));
    g.addColorStop(0, tone);
    g.addColorStop(1, light);
    c.fillStyle = g;
    c.fillRect(px, py, pw, sy(-1) - py);
    c.fillStyle = '#ffffff14';
    c.fillRect(px, py, pw, unit * 0.03);
    c.fillStyle = tone;
    if (rand() < 0.5) c.fillRect(px + pw * 0.2, py - unit * 0.1, pw * 0.25, unit * 0.12);
    if (rand() < 0.3) c.fillRect(px + pw * 0.7, py - unit * 0.18, unit * 0.05, unit * 0.2);
    // a few windows are lit
    const n = Math.floor(pw / (unit * 0.2));
    for (let row = 0; row < 3; row++) {
      if (rand() > lamps) continue;
      const a = Math.floor(rand() * n),
        many = 1 + Math.floor(rand() * 3);
      for (let i = a; i < Math.min(n, a + many); i++) {
        c.fillStyle = '#ffb765';
        c.globalAlpha = 0.55 + rand() * 0.45;
        c.fillRect(px + unit * (0.07 + i * 0.2), py + unit * (0.13 + row * 0.24), unit * 0.075, unit * 0.115);
      }
      c.globalAlpha = 1;
    }
  }
}

function spire(c, { sx, sy, unit }, x, top, w, tone) {
  const px = sx(x),
    s = unit * w;
  c.fillStyle = tone;
  c.fillRect(px - s / 2, sy(HORIZON + top * 0.52), s, sy(0) - sy(HORIZON + top * 0.52));
  c.beginPath();
  c.moveTo(px - s * 0.56, sy(HORIZON + top * 0.52));
  c.lineTo(px, sy(HORIZON + top));
  c.lineTo(px + s * 0.56, sy(HORIZON + top * 0.52));
  c.fill();
  c.fillStyle = '#ffb765aa';
  c.fillRect(px - s * 0.1, sy(HORIZON + top * 0.46), s * 0.2, s * 0.3);
}

// Long thin clouds that still catch the sun.
function streak(c, x, y, w, h, tone) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, tone + 'd8');
  g.addColorStop(0.55, tone + '80');
  g.addColorStop(1, tone + '00');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-1, 0.1);
  c.quadraticCurveTo(-0.1, -1.2, 0.35, -0.5);
  c.quadraticCurveTo(0.7, -0.3, 1, 0);
  c.quadraticCurveTo(0.2, 0.7, -1, 0.1);
  c.fill();
  c.restore();
}

export function paintDusk(c, o) {
  const { w, h, sx, sy, unit } = o;
  const sky = c.createLinearGradient(0, sy(HORIZON + 0.5), 0, sy(HORIZON + 9));
  sky.addColorStop(0, '#ff8fd0');
  sky.addColorStop(0.1, '#fb7fe2');
  sky.addColorStop(0.22, '#d774fa');
  sky.addColorStop(0.36, '#ab6bff');
  sky.addColorStop(0.54, '#7f66ff');
  sky.addColorStop(1, '#5650d8');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const rand = mulberry(77);
  for (let i = 0; i < 26; i++) streak(c, sx(-44 + i * 4.1 + rand() * 2.5), sy(HORIZON + 2.4 + rand() * 3.2), unit * (1.2 + rand() * 1.8), unit * (0.08 + rand() * 0.1), rand() < 0.5 ? '#ff9df0' : '#f7a2ff');
  for (const [x, y, size] of [[-7.2, 3.75, 2.6], [-2.6, 3.35, 2.0], [19.6, 3.9, 2.7], [14.6, 2.95, 1.9], [27, 3.2, 2.2], [-18, 3.4, 2.4]]) streak(c, sx(x), sy(HORIZON + y), unit * size, unit * 0.2, '#ff9df0');
  roofs(c, o, { seed: 4, low: 0.75, high: 1.65, step: 1.25, tone: '#8464cc', light: '#9874d6', lamps: 0.42 });
  for (const [x, top, s] of [[-9.6, 2.45, 0.3], [11.2, 2.8, 0.3], [24.0, 2.45, 0.28], [-20, 2.4, 0.3], [35, 2.6, 0.3]]) spire(c, o, x, top, s, '#6a56bc');
  roofs(c, o, { seed: 15, low: 0.45, high: 1.2, step: 1.45, tone: '#6656bc', light: '#7868c8', lamps: 0.6 });
  const haze = c.createLinearGradient(0, sy(HORIZON + 0.8), 0, sy(HORIZON - 0.3));
  haze.addColorStop(0, 'rgba(128,112,212,0)');
  haze.addColorStop(1, 'rgba(128,112,212,0.75)');
  c.fillStyle = haze;
  c.fillRect(0, sy(HORIZON + 0.8), w, unit * 4);
}

// The paved plaza, lilac near the street and violet towards the park.
export function plaza(b) {
  const pos = [],
    colours = [];
  const tones = [[0, '#ced0dc'], [-3, '#c2c2d6'], [-6, '#a2a2c8'], [-10, '#8a8cc0'], [-20, '#8486c0']].map(([z, c]) => [z, col(c)]);
  for (let i = 1; i < tones.length; i++) {
    const [z0, a] = tones[i - 1],
      [z1, e] = tones[i];
    for (const [x, z, c] of [[-46, z0, a], [59, z0, a], [59, z1, e], [-46, z0, a], [59, z1, e], [-46, z1, e]]) pos.push(x, 0.002, z), colours.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
  // joints between the slabs
  const rand = mulberry(8);
  for (let row = 0; row < 11; row++) {
    const z = -0.3 - row * 0.42;
    b.add(G.box(104, 0.004, 0.014), '#a3a2b8', { at: [6.5, 0.004, z] });
    for (let x = -30 + rand(); x < 44; x += 0.9) b.add(G.box(0.014, 0.004, 0.42), '#a9a8be', { at: [x, 0.004, z - 0.21] });
  }
}

// Lamplight: [x, y, z, width, height, colour, flat]. Flat ones lie on the ground.
export function lamplight(list) {
  const map = canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffffffd0');
    g.addColorStop(0.35, '#ffffff66');
    g.addColorStop(1, '#ffffff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const mesh = new THREE.InstancedMesh(
    G.plane(1, 1),
    new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
    list.length
  );
  const mark = new THREE.Object3D();
  list.forEach(([x, y, z, w, h, colour, flat], i) => {
    mark.position.set(x, y, z);
    mark.rotation.x = flat ? -Math.PI / 2 : 0;
    mark.scale.set(w, h, 1);
    mark.updateMatrix();
    mesh.setMatrixAt(i, mark.matrix);
    mesh.setColorAt(i, new THREE.Color(colour));
  });
  mesh.name = 'lamplight';
  mesh.frustumCulled = false;
  return mesh;
}
