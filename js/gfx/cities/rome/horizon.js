/**
 * Rome's evening sky and the hills in the distance. paintSky() is the `backdrop`
 * on the sky wall: apricot and rose light over the setting sun, drifts of cloud
 * lit from below, and the far mountains. farCity() returns two sharper panels in
 * front of it: roofs, domes and bell towers among pines and cypresses, sinking
 * into the haze hill by hill. Uses kit.js and ../shared/shapes.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const css = (c) => '#' + c.getHexString(),
  AIR = '#f3bfa0';
const LEFT = -31,
  WIDTH = 75,
  HIGH = 6.4,
  FOOT = 1.0,
  PX = 4096;

// ---------- the sky ----------
export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(4107);
  let g = c.createLinearGradient(0, sy(13), 0, sy(1.5));
  g.addColorStop(0, '#6f9ad2');
  g.addColorStop(0.42, '#93a9d6');
  g.addColorStop(0.62, '#d9aebc');
  g.addColorStop(0.78, '#f8b792');
  g.addColorStop(0.9, '#ffd59a');
  g.addColorStop(1, '#ffe6b4');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // the sun has just gone behind the hills
  g = c.createRadialGradient(sx(1.4), sy(3.0), 0, sx(1.4), sy(3.0), unit * 11);
  g.addColorStop(0, 'rgba(255,246,206,0.95)');
  g.addColorStop(0.25, 'rgba(255,222,150,0.5)');
  g.addColorStop(1, 'rgba(255,190,130,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // rays between the clouds
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + i * 0.3 + rand() * 0.1,
      l = unit * 10,
      s = 0.025 + rand() * 0.03;
    g = c.createRadialGradient(sx(1.4), sy(3.0), unit, sx(1.4), sy(3.0), l);
    g.addColorStop(0, 'rgba(255,240,190,0.22)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(sx(1.4), sy(3.0));
    for (const e of [-s, s]) c.lineTo(sx(1.4) + l * Math.sin(a + e), sy(3.0) - l * Math.cos(a + e));
    c.fill();
  }
  // long clouds: mauve bodies, apricot bellies, a rim of gold
  const cloud = (x, y, long, thick) => {
    const puff = (u, v, rx, ry, tone, alpha) => {
      c.save();
      c.translate(sx(u), sy(v));
      c.scale(1, ry / rx);
      const f = c.createRadialGradient(0, 0, 0, 0, 0, rx * unit);
      f.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')');
      f.addColorStop(0.55, 'rgba(' + tone + ',' + alpha * 0.55 + ')');
      f.addColorStop(1, 'rgba(' + tone + ',0)');
      c.fillStyle = f;
      c.fillRect(-rx * unit, -rx * unit, 2 * rx * unit, 2 * rx * unit);
      c.restore();
    };
    const n = Math.round(long * 13),
      bulge = [0, 1, 2].map(() => [rand() * 1.4 - 0.7, 0.4 + rand() * 0.6]);
    for (const [tone, alpha, lift, size] of [['178,130,160', 0.34, 0.2, 1], ['255,176,138', 0.36, -0.14, 0.8], ['255,232,182', 0.4, -0.3, 0.45]])
      for (let i = 0; i < n; i++) {
        const k = rand() * 2 - 1,
          up = Math.max(0.25, ...bulge.map(([m, t]) => t * Math.exp(-(((k - m) / 0.3) ** 2)))) * Math.sqrt(1 - k * k);
        puff(x + (k * long) / 2, y + (lift + (rand() - 0.3) * up) * thick, thick * (0.7 + rand() * 1.1) * size, thick * (0.16 + 0.3 * up) * size, tone, alpha);
      }
  };
  for (const [x, y, l, t] of [[-6.5, 5.5, 6, 0.55], [2.6, 5.25, 4.4, 0.4], [8.2, 6.1, 5, 0.6], [15.4, 5.2, 5.2, 0.5], [-14.5, 6.1, 7, 0.7], [23.5, 5.9, 7, 0.65], [32, 5.3, 6, 0.55], [-24, 5.4, 7, 0.6], [0.5, 7.6, 8, 0.8], [12.5, 8.2, 8, 0.8], [-10, 8.8, 8, 0.9], [24, 8.8, 9, 0.9], [5, 10.4, 9, 0.9], [18, 11, 8, 0.9], [-3, 4.3, 3.2, 0.2], [6.6, 4.45, 3, 0.18], [12.4, 4.2, 3.4, 0.22]]) cloud(x, y, l, t);
  // the Alban hills and the Apennines
  for (const [base, tone, bumps] of [[2.7, '#e3a9a4', [[-9, 0.8, 5], [1, 0.5, 5], [10, 0.7, 4], [18, 1.1, 6], [29, 0.7, 6], [-22, 1, 7], [40, 1, 8]]], [2.45, '#cf9694', [[-5, 0.6, 3.5], [4.5, 0.5, 3], [13, 0.8, 4], [22, 0.6, 3.5], [-15, 0.7, 5], [31, 0.8, 6]]]]) {
    c.fillStyle = tone;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = -50; x <= 64; x += 0.25) {
      let y = base + 0.05 * Math.sin(x * 1.9) + 0.03 * Math.sin(x * 4.3);
      for (const [m, t, s] of bumps) y += t * Math.exp(-(((x - m) / s) ** 2));
      c.lineTo(sx(x), sy(y));
    }
    c.lineTo(w, h);
    c.fill();
  }
}

// ---------- the hills of the city ----------
function brush(p, haze) {
  const tone = (c) => css(mix(c, AIR, haze));
  const poly = (points, c) => {
    p.c.fillStyle = tone(c);
    p.c.beginPath();
    points.forEach(([x, y], i) => (i ? p.c.lineTo(p.X(x), p.Y(y)) : p.c.moveTo(p.X(x), p.Y(y))));
    p.c.fill();
  };
  const rect = (x, y, w, h, c) => {
    p.c.fillStyle = tone(c);
    p.c.fillRect(p.X(x), p.Y(y + h), w * p.U, h * p.U);
  };
  const disc = (x, y, rx, ry, c, from = Math.PI, to = 2 * Math.PI) => {
    p.c.fillStyle = tone(c);
    p.c.beginPath();
    p.c.ellipse(p.X(x), p.Y(y), rx * p.U, ry * p.U, 0, from, to);
    p.c.fill();
  };
  return { poly, rect, disc };
}
const dark = (c, k = 0.25) => css(mix(c, '#4a2430', k));

const WALLS = ['#d88a54', '#e8b878', '#cc7048', '#e8a088', '#f0d4a0', '#c86a48'],
  ROOFS = ['#b0502f', '#c0643c', '#a04628', '#c87048'];

function house(ink, x, y, w, h, i, rand) {
  const { poly, rect } = ink,
    wall = WALLS[i % 6],
    roof = ROOFS[Math.floor(rand() * 4)],
    r = 0.12 + rand() * 0.1;
  rect(x, y, w, h, wall);
  rect(x + w * 0.84, y, w * 0.16, h, dark(wall));
  poly([[x - 0.04, y + h], [x + w + 0.04, y + h], [x + w - 0.16, y + h + r], [x + 0.16, y + h + r]], roof);
  poly([[x + w * 0.8, y + h], [x + w + 0.04, y + h], [x + w - 0.16, y + h + r]], dark(roof, 0.35));
  rect(x - 0.03, y + h - 0.025, w + 0.06, 0.035, '#fbe8c8');
  const n = Math.max(2, Math.round(w / 0.2));
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < n; k++) {
      const u = x + ((k + 0.5) / n) * w * 0.96,
        v = y + h - 0.23 - a * 0.25;
      if (v < y) continue;
      rect(u - 0.034, v, 0.068, 0.13, rand() < 0.16 ? '#ffe09a' : '#5c4448');
      rect(u - 0.058, v, 0.022, 0.13, '#5a7060');
      rect(u + 0.036, v, 0.022, 0.13, '#5a7060');
    }
  if (rand() < 0.6) {
    const s = x + w * (0.25 + 0.5 * rand());
    rect(s, y + h + r * 0.6, 0.06, 0.2, '#f0d8b0');
    rect(s - 0.015, y + h + r * 0.6 + 0.2, 0.09, 0.03, '#b0502f');
  }
}

function dome(ink, x, y, s, tone = '#7088a0') {
  const { rect, disc, poly } = ink;
  rect(x - 0.62 * s, y - 0.8 * s, 1.24 * s, 0.86 * s, '#ecd2a8');
  for (const u of [-0.5, -0.3, 0.22, 0.42]) for (const v of [-0.66, -0.3]) rect(x + u * s, y + v * s, 0.08 * s, 0.17 * s, '#7c5c58');
  poly([[x - 0.72 * s, y + 0.06 * s], [x + 0.72 * s, y + 0.06 * s], [x + 0.4 * s, y + 0.22 * s], [x - 0.4 * s, y + 0.22 * s]], '#b85a38');
  rect(x - 0.38 * s, y + 0.15 * s, 0.76 * s, 0.34 * s, '#f0dab4');
  rect(x + 0.16 * s, y + 0.15 * s, 0.22 * s, 0.34 * s, '#d0a888');
  for (let k = 0; k < 5; k++) rect(x + (k * 0.15 - 0.33) * s, y + 0.21 * s, 0.07 * s, 0.2 * s, '#6c5450');
  rect(x - 0.42 * s, y + 0.47 * s, 0.84 * s, 0.05 * s, '#fff0d0');
  disc(x, y + 0.51 * s, 0.38 * s, 0.46 * s, tone);
  disc(x + 0.13 * s, y + 0.51 * s, 0.25 * s, 0.44 * s, dark(tone, 0.28), -Math.PI / 2, 0);
  for (const u of [-0.2, 0, 0.16]) disc(x + u * s, y + 0.51 * s, 0.014 * s, 0.44 * s * Math.sqrt(1 - (u / 0.4) ** 2), '#dce4e4');
  rect(x - 0.07 * s, y + 0.93 * s, 0.14 * s, 0.17 * s, '#fbe8c8');
  disc(x, y + 1.1 * s, 0.09 * s, 0.11 * s, tone);
  rect(x - 0.01, y + 1.18 * s, 0.02, 0.16 * s, '#f8d070');
}
function tower(ink, x, y, s) {
  ink.rect(x - 0.13 * s, y - 0.5, 0.26 * s, 1.3 * s + 0.5, '#b86848');
  ink.rect(x + 0.04 * s, y - 0.5, 0.09 * s, 1.3 * s + 0.5, '#984c3c');
  for (let i = 0; i < 4; i++) {
    ink.rect(x - 0.15 * s, y + (0.28 + i * 0.27) * s, 0.3 * s, 0.03 * s, '#fbe8c8');
    for (const u of [-0.075, 0.015]) ink.rect(x + u * s, y + (0.35 + i * 0.27) * s, 0.055 * s, 0.13 * s, '#4c3038');
  }
  ink.poly([[x - 0.17 * s, y + 1.3 * s], [x + 0.17 * s, y + 1.3 * s], [x, y + 1.5 * s]], '#c0643c');
}
function pine(ink, x, y, s, rand) {
  ink.poly([[x - 0.02 * s, y - 0.2], [x + 0.025 * s, y - 0.2], [x + 0.05 * s, y + 0.62 * s], [x + 0.02 * s, y + 0.62 * s]], '#7c5040');
  for (let i = 0; i < 9; i++) {
    const k = i / 8 - 0.5;
    ink.disc(x + 0.035 * s + k * 0.72 * s, y + (0.66 - k * k * 0.16) * s + rand() * 0.02, 0.15 * s, (0.09 + 0.05 * rand()) * s, i % 2 ? '#5c7a44' : '#4c6c40', 0, 7);
  }
  for (let i = 0; i < 6; i++) ink.disc(x + 0.02 * s + (i / 5 - 0.5) * 0.56 * s, y + 0.74 * s, 0.09 * s, 0.05 * s, '#90a458', 0, 7);
}
function cypress(ink, x, y, s) {
  ink.disc(x, y + 0.36 * s, 0.075 * s, 0.46 * s, '#3f5c44', 0, 7);
  ink.disc(x - 0.02 * s, y + 0.38 * s, 0.035 * s, 0.38 * s, '#6c8450', 0, 7);
}

function layer(p, { haze, base, bumps, seed, green, tall, wide, rows = 3 }) {
  const rand = mulberry(seed),
    ink = brush(p, haze),
    ground = (x) => bumps.reduce((y, [m, t, s]) => y + t * Math.exp(-(((x - m) / s) ** 2)), base);
  const ridge = [];
  for (let x = LEFT - 1; x <= LEFT + WIDTH + 1; x += 0.3) ridge.push([x, ground(x) + 0.04 * Math.sin(x * 3)]);
  // trees along the top, then the slope, then rows of houses down it
  for (let x = LEFT; x < LEFT + WIDTH; x += 0.5 + rand() * 0.9) {
    if (rand() > green) continue;
    if (rand() < 0.55) pine(ink, x, ground(x) - 0.05, 0.7 + rand() * 0.5, rand);
    else for (let k = 0; k < 3; k++) cypress(ink, x + k * 0.16, ground(x) - 0.05, 0.6 + rand() * 0.35);
  }
  ink.poly([[LEFT - 1, -FOOT], ...ridge, [LEFT + WIDTH + 1, -FOOT]], '#7c9050');
  for (let row = 0; row < rows; row++)
    for (let x = LEFT - 1 - rand(), i = row; x < LEFT + WIDTH + 1; i++) {
      const w = wide * (0.7 + rand() * 0.8);
      if (rand() < 0.86) house(ink, x, ground(x + w / 2) - tall * 0.75 - row * 0.42, w, tall * (0.7 + rand() * 0.4), i * 5 + row, rand);
      else for (let k = 0; k < 3; k++) cypress(ink, x + w * 0.2 + k * 0.15, ground(x) - row * 0.42 - 0.3, 0.75 + rand() * 0.3);
      x += w + (rand() < 0.15 ? 0.2 : 0.02);
    }
  return { ink, ground };
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, 'rgba(255,206,164,' + alpha + ')');
    g.addColorStop(1, 'rgba(255,206,164,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), w, (y1 - y0) * U);
  };
  const back = layer(p, { haze: 0.62, base: 2.05, seed: 31, green: 0.8, tall: 0.62, wide: 0.7, bumps: [[-7.5, 0.6, 3], [2, 0.5, 3], [12.6, 0.55, 3], [20, 0.75, 4], [30, 0.5, 4], [-17, 0.7, 4], [-27, 0.5, 4], [40, 0.6, 4]] });
  for (const [x, s] of [[-10.2, 0.85], [-4.4, 0.7], [1.6, 0.8], [13.0, 0.72], [19.6, 0.9], [27.5, 0.8], [-18, 0.8], [35, 0.8]]) dome(back.ink, x, back.ground(x) - 0.12, s);
  for (const [x, s] of [[-8.0, 0.8], [6.8, 0.75], [17.4, 0.8], [23.4, 0.8], [-14.5, 0.8]]) tower(back.ink, x, back.ground(x) - 0.25, s);
  veil(1.2, 3.4, 0.55);
  const near = layer(p, { haze: 0.36, base: 1.35, seed: 47, green: 0.5, tall: 0.8, wide: 0.85, rows: 6, bumps: [[-13, 0.45, 3.5], [-3.5, 0.4, 2.6], [8, 0.35, 3], [16.5, 0.45, 3], [26, 0.45, 4], [-24, 0.4, 4], [36, 0.4, 4]] });
  for (const [x, s, t] of [[-15.6, 0.95], [-7.0, 0.85, '#b86a48'], [15.6, 0.8], [22.2, 1.0], [30.5, 0.9, '#b86a48'], [-22.4, 0.9]]) dome(near.ink, x, near.ground(x) - 0.2, s, t);
  for (const [x, s] of [[-12.0, 0.9], [-2.2, 0.85], [18.6, 0.85], [25.4, 0.9], [-20, 0.9]]) tower(near.ink, x, near.ground(x) - 0.3, s);
  veil(0, 2.2, 0.42);
}

export function farCity(z) {
  const w = WIDTH / 2;
  return [0, 1].map((i) => {
    const map = canvasTex(PX, Math.round((PX / w) * HIGH), (c, cw, ch) => paint(c, cw, ch, LEFT + i * w));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, HIGH), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
    panel.position.set(LEFT + (i + 0.5) * w, HIGH / 2, z);
    panel.renderOrder = -1;
    return panel;
  });
}
