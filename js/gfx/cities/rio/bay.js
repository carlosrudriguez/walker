/**
 * Guanabara Bay behind the Rio skyline: the water, a wooded island, sailing
 * boats, and the painted far shore with its mountains, towers and clouds.
 * The water and island are 3D; paintBay() draws on the stage's sky wall, which
 * stands at SHORE_Z. Uses kit.js and the hill sculpting in shapes.js.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { hill, curve, granite, mix } from './shapes.js';
import { woods } from './plants.js';

export const SHORE_Z = -20;
// The water climbs slightly towards the far shore. It lifts the horizon behind
// the aqueduct, as a longer view across the bay would.
const NEAR_Z = -5.6,
  RISE = 1.5;
export const seaLevel = (z) => 0.02 + (RISE * (NEAR_Z - z)) / (NEAR_Z - SHORE_Z);

// `near` is where the water begins; the colours run from the far shore forward.
export function water({ near = NEAR_Z, tones = ['#5cc8df', '#2cb1cf', '#1292b6'] } = {}) {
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
  });
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = 3;
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(110, Math.hypot(RISE, near - SHORE_Z)), new THREE.MeshStandardMaterial({ map, color: '#c4d2d6', roughness: 0.55 }));
  sea.rotation.x = Math.atan(RISE / (near - SHORE_Z)) - Math.PI / 2;
  sea.position.set(6.5, 0.02 + RISE / 2, (near + SHORE_Z) / 2);
  sea.receiveShadow = true;
  return sea;
}

export function island(b) {
  const rand = mulberry(31),
    z = -16.2;
  const rock = granite('#8a6a52', '#d9ae84');
  b.sub({ at: [7.35, seaLevel(z), z], scale: 0.74 }, (p) => {
    const surface = hill(p, {
      x: 0, z: 0, h: 1.15, rx: 2.7, rz: 0.9, seed: 4, rough: 0.12, rings: 6, lean: -0.5,
      profile: curve([[0, 1], [0.2, 0.95], [0.6, 0.62], [1, 0.16]]),
      paint: (a, v, r) => (v < 0.24 ? rock(a, v, r) : mix('#3c7030', '#7fa844', r())),
    });
    woods(p, surface, { n: 52, v0: 0.26, v1: 1, r: 0.27, tones: ['mid', 'lime', 'deep'] }, rand);
    p.add(G.cyl(2.95, 2.95, 0.01, 32), '#d6f7f5', { at: [0, 0.03, 0.05], scale: [1, 1, 0.4] });
  });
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

// ---------- the painted far shore ----------
const COAST = RISE + 0.22; // height of the far beach on the sky wall

// One mountain range: rounded granite humps, each modelled with lit and shaded
// facets that fall from the summit to the foot.
function range(c, o, { seed, height, step, top, foot, light, shade }) {
  const rand = mulberry(seed),
    { sx, sy, unit } = o;
  for (let x = -46; x < 60; x += step * (0.6 + rand() * 0.8)) {
    const tall = height * (0.42 + rand() * 0.58),
      w = tall * (1.5 + rand() * 1.1),
      dome = rand() < 0.3; // now and then a steep sugarloaf
    const n = 26,
      ridge = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1;
      const shape = dome ? Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.8) : Math.pow(Math.cos((u * Math.PI) / 2), 1.35);
      const y = shape * tall * (1 + (i % n ? (rand() - 0.5) * 0.09 : 0));
      ridge.push([sx(x + u * w * (dome ? 0.55 : 1)), sy(COAST + y)]);
    }
    const base = sy(COAST) + 2;
    const g = c.createLinearGradient(0, sy(COAST + tall), 0, base);
    g.addColorStop(0, top);
    g.addColorStop(1, foot);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(ridge[0][0], base);
    for (const p of ridge) c.lineTo(...p);
    c.lineTo(ridge[n][0], base);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 60; i++) {
      const k = Math.floor(rand() * n),
        [px, py] = ridge[k];
      const y = py + (base - py) * rand() * 0.9,
        size = unit * (0.16 + rand() * 0.34);
      const run = (k / n - 0.5) * size * 2.6;
      c.fillStyle = k / n + (rand() - 0.5) * 0.4 < 0.52 ? light : shade;
      c.beginPath();
      c.moveTo(px, y);
      c.lineTo(px + size * 0.5 + run, y + size * (0.9 + rand()));
      c.lineTo(px - size * 0.45 + run, y + size * (0.7 + rand() * 0.8));
      c.closePath();
      c.fill();
    }
    c.restore();
  }
}

// A drift of small puffs, white above and faintly blue beneath.
export function cloud(c, x, y, size, rand) {
  const puff = (u, v, r, colour, alpha) => {
    const g = c.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, 'rgba(' + colour + ',' + alpha + ')');
    g.addColorStop(0.5, 'rgba(' + colour + ',' + alpha * 0.62 + ')');
    g.addColorStop(1, 'rgba(' + colour + ',0)');
    c.fillStyle = g;
    c.fillRect(u - r, v - r, 2 * r, 2 * r);
  };
  const heads = [];
  for (let i = 0; i < 4; i++) heads.push([(rand() - 0.5) * 2.6, 0.35 + rand() * 0.75]);
  for (let i = 0; i < 64; i++) {
    const k = (rand() + rand() - 1) * 2.3;
    let lift = 0.12;
    for (const [at, h] of heads) lift = Math.max(lift, h * (1 - Math.pow((k - at) / 0.62, 2)));
    const v = rand() * lift,
      r = size * (0.2 + 0.2 * rand());
    const low = v < 0.12;
    puff(x + k * size, y - v * size * 0.95, low ? r * 0.8 : r, low ? '214,232,247' : '255,255,255', low ? 0.3 : 0.5);
  }
}

export function paintBay(c, o) {
  const { w, h, sx, sy, unit } = o;
  const sky = c.createLinearGradient(0, sy(COAST), 0, sy(13));
  sky.addColorStop(0, '#d5ecfb');
  sky.addColorStop(0.2, '#a9d6fa');
  sky.addColorStop(0.42, '#78bbfa');
  sky.addColorStop(1, '#3a90e2');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  const rand = mulberry(58);
  for (let i = 0; i < 15; i++) cloud(c, sx(-40 + i * 6.6 + rand() * 3.4), sy(4.9 + rand() * 0.9), unit * (0.5 + rand() * 0.42), rand);
  for (let i = 0; i < 17; i++) cloud(c, sx(-40 + i * 6 + rand() * 4), sy(7.2 + rand() * 6.5), unit * (0.6 + rand() * 0.7), rand);
  range(c, o, { seed: 5, height: 2.0, step: 3.4, top: '#83b4d6', foot: '#b4d6e8', light: '#c5e2ee26', shade: '#4f86b21c' });
  range(c, o, { seed: 9, height: 1.72, step: 3.3, top: '#4a8d9c', foot: '#8abcc6', light: '#b9d9a52a', shade: '#24607a24' });
  range(c, o, { seed: 23, height: 0.72, step: 2.5, top: '#4c9468', foot: '#7db78f', light: '#d5e08a40', shade: '#1f665433' });
  // towers along the beaches
  for (let i = 0; i < 520; i++) {
    const cluster = Math.sin(i * 0.17) + Math.sin(i * 0.043 + 2);
    if (cluster < -0.5) continue;
    const place = -42 + i * 0.19 + rand() * 0.12,
      x = sx(place),
      t = unit * (0.1 + rand() * (0.17 + 0.2 * Math.max(0, cluster))),
      tw = unit * (0.08 + rand() * 0.1),
      y = sy(COAST) - (rand() < 0.3 ? unit * 0.14 : 0);
    if (place > 1.6 && place < 5) continue; // the museum stands here
    c.fillStyle = ['#fff4e6', '#f4d9c6', '#e3e9ec', '#f9e6cb'][i % 4];
    c.fillRect(x, y - t, tw, t);
    c.fillStyle = '#6f93ab5c';
    c.fillRect(x + tw * 0.62, y - t, tw * 0.38, t);
    for (let k = 3; k < t - 2; k += 4) c.fillRect(x + 1, y - k, tw * 0.5, 1);
  }
  c.fillStyle = '#f6e3b8';
  c.fillRect(0, sy(COAST), w, unit * 0.06);
  c.fillStyle = '#62c6dc';
  c.fillRect(0, sy(COAST - 0.05), w, h);
}
