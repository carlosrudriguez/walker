/**
 * Guanabara Bay behind the Rio skyline: a wooded island, the painted far shore
 * with its mountains, towers and clouds, and the light on the water. The island
 * is 3D; paintBay() draws on the stage's sky wall and bayWater() on the sheet of
 * ../shared/water.js. Uses kit.js and the shapes, palms, sky and
 * water of ../shared/.
 */
import { G, mulberry } from '../../kit.js';
import { hill, curve, granite, mix } from '../shared/shapes.js';
import { woods } from '../shared/palms.js';
import { cloud } from '../shared/sky.js';
import { RISE, seaLevel } from '../shared/water.js';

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

// Swell, sparkle and slow currents, with the green shore upside down at the far edge.
export function bayWater(c, w, h, rand) {
  for (let i = 0; i < 80; i++) {
    const x = rand() * w,
      y = rand() * h,
      l = 30 + rand() * 110;
    c.fillStyle = i % 2 ? 'rgba(196,246,246,0.14)' : 'rgba(4,92,128,0.13)';
    for (const u of [x - w, x, x + w]) {
      c.beginPath();
      c.ellipse(u, y, l, 2 + (y / h) * 9, 0, 0, 7);
      c.fill();
    }
  }
  for (let i = 0; i < 1500; i++) {
    const k = Math.pow(rand(), 1.8);
    c.fillStyle = `rgba(${i % 3 ? '34,122,116' : '226,246,240'},${0.34 * (1 - k)})`;
    c.fillRect(rand() * w, k * h * 0.13, 5 + rand() * 20, 1.4);
  }
  for (let i = 0; i < 4600; i++) {
    const x = rand() * w,
      y = h * Math.pow(rand(), 0.8),
      l = 3 + rand() * (7 + (y / h) * 18),
      t = 0.7 + (y / h) * 1.2;
    c.globalAlpha = 0.16 + rand() * 0.28;
    for (const u of [x - w, x]) {
      c.fillStyle = i % 6 ? '#a6eef0' : '#ffffff';
      c.fillRect(u, y, l, t);
      c.fillStyle = '#0a6f96';
      c.fillRect(u + 1, y + t, l, t);
    }
  }
  c.globalAlpha = 1;
}

// ---------- the painted far shore ----------
const COAST = RISE + 0.22; // height of the far beach on the sky wall

// One mountain range: rounded granite humps, each modelled with lit and shaded
// facets that fall from the summit to the foot.
function range(c, o, { seed, height, step, top, foot, light, shade, trees }) {
  const rand = mulberry(seed),
    grain = mulberry(seed + 100), // the finer marks leave the mountains where they are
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
    // gullies that run down from the ridge, one flank lit and one in shade
    for (let i = 1; i < n; i += 1 + Math.floor(grain() * 2)) {
      const [px, py] = ridge[i],
        lean = (i / n - 0.5) * unit * 0.9,
        run = (base - py) * (0.45 + grain() * 0.5);
      for (const [side, tone] of [[-1, light], [1, shade]]) {
        c.fillStyle = tone;
        c.beginPath();
        c.moveTo(px, py);
        c.quadraticCurveTo(px + lean * 0.4, py + run * 0.5, px + lean + side * unit * (0.05 + grain() * 0.1), py + run);
        c.lineTo(px + lean * 0.8, py + run * 0.92);
        c.closePath();
        c.fill();
      }
    }
    // forest, thicker towards the foot
    for (let i = 0; i < trees * tall * w; i++) {
      const [px, py] = ridge[Math.floor(grain() * (n + 1))],
        k = Math.sqrt(grain()),
        s = unit * (0.014 + grain() * 0.02);
      c.fillStyle = grain() < 0.5 ? light : shade;
      c.beginPath();
      c.ellipse(px + (grain() - 0.5) * unit * 0.3, py + (base - py) * k, s * 1.3, s, 0, 0, 7);
      c.fill();
    }
    c.restore();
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
  range(c, o, { seed: 5, height: 2.0, step: 3.4, top: '#83b4d6', foot: '#b4d6e8', light: '#c5e2ee26', shade: '#4f86b21c', trees: 0 });
  range(c, o, { seed: 9, height: 1.72, step: 3.3, top: '#4a8d9c', foot: '#8abcc6', light: '#b9d9a52a', shade: '#24607a24', trees: 60 });
  range(c, o, { seed: 23, height: 0.72, step: 2.5, top: '#4c9468', foot: '#7db78f', light: '#d5e08a40', shade: '#1f665433', trees: 260 });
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
