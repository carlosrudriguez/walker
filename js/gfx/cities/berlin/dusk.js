/**
 * Berlin's evening air: the painted sky from blue through violet to pink, the
 * city in the distance with its domes, towers and spires, the plaza that fades
 * with distance, and the soft pools and halos of lamplight. paintDusk() is the
 * city's `backdrop` and paints in scene units through sx() and sy(); farCity()
 * returns two sharper panels before it. Uses kit.js, and the far city and the
 * setts of ../shared/.
 */
import { THREE, G, col, canvasTex, mulberry } from '../../kit.js';
import { brush, crowns, farPanels, veil } from '../shared/far-city.js';
import { clad } from '../shared/skins.js';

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
  const haze = c.createLinearGradient(0, sy(HORIZON + 0.8), 0, sy(HORIZON - 0.3));
  haze.addColorStop(0, 'rgba(128,112,212,0)');
  haze.addColorStop(1, 'rgba(128,112,212,0.75)');
  c.fillStyle = haze;
  c.fillRect(0, sy(HORIZON + 0.8), w, unit * 4);
}

// ---------- the city in the distance ----------
const PAGE = { left: -31, width: 75, high: 5, foot: 0, air: '#a474dc', leaves: ['#3f3f8e', '#4a4a9c', '#5858a8', '#6a66b6'] };
const LAMP = '#ffb765',
  PANE = '#4a3f94';

// One terrace of town houses: rows of windows, some lit, under mansards, gables
// and flat roofs with chimneys, dormers, lift houses and aerials.
function terraces(p, haze, { seed, low, high, step, walls, roof, lamps }) {
  const rand = mulberry(seed),
    { rect, poly } = brush(p, haze);
  for (let x = p.left - 1; x < p.left + p.width + 1; ) {
    const w = step * (0.75 + rand() * 0.7),
      top = HORIZON + low + (high - low) * Math.pow(rand(), 1.8),
      wall = walls[Math.floor(rand() * walls.length)],
      kind = rand();
    rect(x, 0, w, top, wall);
    rect(x, 0, w * 0.07, top, '#8e78d4'); // the last light on one edge
    rect(x + w * 0.94, 0, w * 0.06, top, '#4c4098');
    rect(x - 0.02, top - 0.03, w + 0.04, 0.035, '#9a84da');
    if (kind < 0.45) {
      // mansard with dormers
      poly([[x, top], [x + 0.09, top + 0.24], [x + w - 0.09, top + 0.24], [x + w, top]], roof);
      rect(x + 0.08, top + 0.24, w - 0.16, 0.02, '#8a7ad0');
      for (let u = x + 0.17; u < x + w - 0.2; u += 0.21) {
        rect(u, top + 0.05, 0.085, 0.13, '#8470cc');
        rect(u + 0.018, top + 0.06, 0.05, 0.09, rand() < lamps ? LAMP : PANE);
      }
    } else if (kind < 0.68) {
      poly([[x - 0.02, top], [x + w / 2, top + 0.34], [x + w + 0.02, top]], roof);
      poly([[x + 0.08, top], [x + w / 2, top + 0.29], [x + w - 0.08, top]], wall);
      rect(x + w / 2 - 0.03, top + 0.08, 0.06, 0.09, rand() < lamps ? LAMP : PANE);
    } else {
      rect(x + w * (0.15 + rand() * 0.4), top, w * 0.24, 0.11, wall);
      const u = x + w * (0.2 + rand() * 0.6);
      rect(u, top, 0.014, 0.34, '#4c4098');
      for (const v of [0.2, 0.26, 0.31]) rect(u - 0.05, top + v, 0.11, 0.01, '#4c4098');
    }
    for (let k = 0; k < 2; k++) if (kind < 0.68 && rand() < 0.7) rect(x + w * (0.12 + 0.68 * k), top + 0.05, 0.07, 0.3, '#5a4aa8');
    const n = Math.max(2, Math.floor((w - 0.1) / 0.17)),
      dx = (w - 0.1) / n;
    for (let y = top - 0.2; y > 0.4; y -= 0.215) {
      if (rand() < 0.2) rect(x, y - 0.055, w, 0.012, '#8572cc');
      for (let i = 0; i < n; i++) {
        const u = x + 0.05 + (i + 0.5) * dx - 0.036;
        rect(u - 0.008, y - 0.012, 0.088, 0.015, '#8a76d0');
        rect(u, y, 0.072, 0.115, rand() < lamps ? LAMP : PANE);
        rect(u + 0.032, y, 0.007, 0.115, '#6c5cbc');
      }
    }
    x += w;
  }
}

// A church tower with clock, belfry and a slender spire. `x` is its middle.
function spire(p, haze, x, top, w, tone = '#6250b4') {
  const { rect, poly, disc } = brush(p, haze),
    y = HORIZON + top * 0.52;
  rect(x - w / 2, 0, w, y, tone);
  rect(x - w / 2, 0, w * 0.18, y, '#8a74d2');
  for (const v of [0, 0.42]) rect(x - w * 0.58, y - v, w * 1.16, 0.035, '#9680d8');
  for (const s of [-1, 1]) rect(x + s * w * 0.2 - w * 0.09, y - 0.32, w * 0.18, 0.23, '#ffb765');
  disc(x, y - 0.56, w * 0.24, w * 0.24, '#ffe0a0', 0, 7);
  for (const s of [-1, 1]) poly([[x + s * w * 0.36, y], [x + s * w * 0.48, y + 0.3], [x + s * w * 0.6, y]], tone);
  poly([[x - w * 0.5, y], [x, HORIZON + top], [x + w * 0.5, y]], tone);
  poly([[x - w * 0.5, y], [x, HORIZON + top], [x - w * 0.16, y]], '#8a74d2');
  rect(x - 0.008, HORIZON + top - 0.02, 0.016, 0.16, tone);
  rect(x - 0.035, HORIZON + top + 0.07, 0.07, 0.014, tone);
}

// A ribbed copper dome on a drum, with a lantern and a cross.
function dome(p, haze, x, y, r) {
  const { rect, disc } = brush(p, haze);
  rect(x - r * 0.96, y - r * 0.62, r * 1.92, r * 0.62, '#7a66c4');
  for (let i = -3; i <= 3; i++) rect(x + i * r * 0.26 - r * 0.05, y - r * 0.5, r * 0.1, r * 0.4, i % 2 ? PANE : LAMP);
  rect(x - r * 1.05, y - r * 0.05, r * 2.1, r * 0.09, '#a48edc');
  disc(x, y, r, r * 1.08, '#4c8cae');
  disc(x - r * 0.3, y, r * 0.6, r * 1.02, '#6fb0c0');
  for (const k of [0.92, 0.62, 0.3]) disc(x, y, r * k, r * 1.07, k > 0.8 ? '#4a7fae' : k > 0.5 ? '#5c9cb8' : '#74b2c4');
  rect(x - r * 0.12, y + r * 1.04, r * 0.24, r * 0.26, '#8a78d0');
  disc(x, y + r * 1.3, r * 0.14, r * 0.16, '#4c8cae');
  rect(x - 0.008, y + r * 1.4, 0.016, r * 0.36, '#ffd890');
  rect(x - r * 0.1, y + r * 1.58, r * 0.2, 0.014, '#ffd890');
}

// The cathedral on the island: a great dome between two bell towers.
function cathedral(p, haze, x) {
  const { rect } = brush(p, haze),
    y = HORIZON + 0.98;
  rect(x - 0.95, 0, 1.9, y, '#6e5cbe');
  rect(x - 1.0, y - 0.05, 2.0, 0.06, '#a48edc');
  for (let i = -5; i <= 5; i++) {
    rect(x + i * 0.16 - 0.03, y - 0.62, 0.06, 0.4, i % 3 ? PANE : LAMP);
    rect(x + i * 0.16 + 0.045, y - 0.7, 0.022, 0.62, '#9a86d8');
  }
  dome(p, haze, x, y + 0.32, 0.5);
  for (const s of [-1, 1]) {
    rect(x + s * 0.8 - 0.17, 0, 0.34, y + 0.1, '#7a66c4');
    dome(p, haze, x + s * 0.8, y + 0.2, 0.17);
  }
}

// A tower block with a grid of windows; `steps` sets its top back like brickwork.
function tower(p, haze, x, w, top, tone, steps, seed) {
  const rand = mulberry(seed),
    { rect } = brush(p, haze);
  for (let k = 0; k <= steps; k++) {
    const half = (w / 2) * (1 - k * 0.2),
      y = HORIZON + top - (steps - k) * 0.24;
    rect(x - half, 0, half * 2, y, tone);
    rect(x - half, 0, half * 0.2, y, '#927cd6');
    rect(x - half - 0.01, y - 0.025, half * 2 + 0.02, 0.03, '#a690de');
  }
  for (let y = HORIZON + top - steps * 0.24 - 0.12; y > 0.8; y -= 0.1)
    for (let u = x - w / 2 + 0.08; u < x + w / 2 - 0.06; u += 0.085) rect(u, y, 0.05, 0.058, rand() < 0.42 ? LAMP : PANE);
}

// The town hall: a square brick tower with a clock on each side.
function townHall(p, haze, x) {
  const { rect, disc } = brush(p, haze),
    y = HORIZON + 1.72;
  rect(x - 0.21, 0, 0.42, y, '#8a4f9e');
  rect(x - 0.21, 0, 0.07, y, '#b070b4');
  for (const s of [-1, 1]) rect(x + s * 0.2 - 0.04, y - 0.5, 0.08, 0.62, '#9a5aa6');
  for (const v of [0.03, 0.5, 0.92]) rect(x - 0.25, y - v, 0.5, 0.035, '#c08ac4');
  disc(x, y - 0.26, 0.12, 0.12, '#ffe6ac', 0, 7);
  for (const s of [-1, 1]) rect(x + s * 0.08 - 0.03, y - 0.82, 0.06, 0.24, LAMP);
  rect(x - 0.01, y, 0.02, 0.5, '#4c4098');
}

// A building crane, as there always is one.
function crane(p, haze, x, top, s) {
  const { rect, disc } = brush(p, haze),
    y = HORIZON + top,
    tone = '#5a48a6';
  rect(x - 0.02, 0, 0.04, y + 0.2, tone);
  rect(s > 0 ? x - 0.35 : x - 1.1, y, 1.45, 0.025, tone);
  for (let i = 0; i < 9; i++) rect(x + s * (0.1 + i * 0.11), y, 0.012, 0.075 - i * 0.006, tone);
  rect(x - s * 0.3 - 0.06, y - 0.07, 0.12, 0.08, tone);
  disc(x, y + 0.21, 0.025, 0.025, '#ff5a6a', 0, 7);
}

/** Two panels with the distant city, for depth `z`. Nothing tall stands behind the Siegessäule. */
export function farCity(z) {
  return farPanels(PAGE, z, (p) => {
    const BACK = 0.42,
      FRONT = 0.06;
    tower(p, BACK, -4.35, 0.62, 1.95, '#7a5cb8', 2, 3);
    tower(p, BACK, -3.45, 0.5, 2.15, '#6c62c0', 0, 4);
    tower(p, BACK, 27.6, 0.7, 1.9, '#6c62c0', 0, 6);
    crane(p, BACK, 9.2, 1.85, 1);
    crane(p, BACK, 21.9, 1.75, -1);
    crane(p, BACK, -16.4, 1.8, 1);
    terraces(p, BACK, { seed: 21, low: 0.72, high: 1.5, step: 1.2, walls: ['#7a68c8', '#8670cc', '#7060c0'], roof: '#5a50b0', lamps: 0.24 });
    veil(p, '176,122,226', HORIZON - 0.2, HORIZON + 1.5, 0.4);
    cathedral(p, 0.2, 18.1);
    townHall(p, 0.2, 3.5);
    for (const s of [-1, 1]) spire(p, 0.2, -13.5 + s * 0.17, 2.05, 0.26);
    for (const [x, top, w] of [[-9.6, 2.45, 0.32], [11.2, 2.8, 0.32], [24.0, 2.45, 0.3], [-20, 2.4, 0.32], [35, 2.6, 0.32]]) spire(p, 0.16, x, top, w);
    terraces(p, FRONT, { seed: 34, low: 0.36, high: 0.95, step: 1.35, walls: ['#6656bc', '#7060c2', '#5e50b4', '#7a5cba'], roof: '#443c9c', lamps: 0.3 });
    crowns(p, { haze: 0.1, y: 0.95, seed: 5, n: 90, size: 0.3 });
    veil(p, '128,112,212', HORIZON - 0.5, HORIZON + 0.7, 0.62);
  });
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
  clad(b, 'setts', g, null, { painted: true });
  // bands of long slabs across the setts
  for (let row = 0; row < 4; row++) b.add(G.box(104, 0.004, 0.09), '#bdbccc', { at: [6.5, 0.004, -0.3 - row * 1.26] });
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
