/**
 * The golden hour over Paris and the city in the distance. paintSky() is the
 * `backdrop` on the sky wall: peach haze under a clear blue, a low sun, high
 * cirrus and lit cumulus. farCity() returns two sharper panels in front of it:
 * zinc roofs without end, with the Panthéon, the Invalides, Saint-Sulpice, the
 * Tour Saint-Jacques, the Montparnasse tower and La Défense. Uses kit.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const css = (c) => '#' + c.getHexString();
const LEFT = -31,
  WIDTH = 75,
  HIGH = 6.6,
  FOOT = 1.05, // the distant ground, above the streets in front
  PX = 4096,
  AIR = '#f6c9a4';

// ---------- the sky ----------
function puff(c, x, y, r, tone, alpha, flat = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, flat);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${tone},${alpha})`);
  g.addColorStop(0.55, `rgba(${tone},${alpha * 0.62})`);
  g.addColorStop(1, `rgba(${tone},0)`);
  c.fillStyle = g;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
}

// Heaped clouds on a level base: mauve underneath, gold where the sun reaches.
function cumulus(c, x, y, w, h, rand) {
  const humps = Array.from({ length: 5 }, () => [rand() * 1.5 - 0.75, 0.45 + rand() * 0.55, 0.13 + rand() * 0.2]),
    lift = (k) => Math.max(0.08, ...humps.map(([m, t, s]) => t * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
  c.save();
  c.beginPath();
  c.rect(x - w * 1.5, y - h * 3, w * 3, h * 3.08);
  c.clip();
  for (const [n, tone, from, to, shift] of [[150, '196,150,176', 0, 0.6, 0], [150, '244,190,168', 0.15, 0.85, 0.04], [190, '255,236,206', 0.4, 1, 0.07]])
    for (let i = 0; i < n; i++) {
      const k = rand() * 2 - 1,
        t = lift(k);
      puff(c, x + (k + shift) * w, y - t * h * (from + rand() * (to - from)), h * (0.05 + 0.4 * t), tone, 0.24);
    }
  c.restore();
  for (let i = 0; i < 50; i++) puff(c, x + (rand() * 2.8 - 1.4) * w, y - rand() * h * 0.16, w * (0.12 + rand() * 0.28), rand() < 0.5 ? '255,226,196' : '222,172,178', 0.24, 0.05 + rand() * 0.05);
}

export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(1889);
  const g = c.createLinearGradient(0, sy(1), 0, sy(13));
  for (const [at, tone] of [[0, '#ffd9ac'], [0.1, '#fbcdae'], [0.2, '#eec2ba'], [0.31, '#cdbdd4'], [0.44, '#a6b8de'], [0.7, '#8aaddd'], [1, '#7ea2d4']]) g.addColorStop(at, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // the sun low on the right
  for (const [r, tone, alpha] of [[15, '255,196,128', 0.5], [6, '255,226,166', 0.7], [2.2, '255,246,214', 0.95]]) puff(c, sx(10.6), sy(2.7), r * unit, tone, alpha);
  for (let i = 0; i < 260; i++) puff(c, sx(-34 + rand() * 82), sy(4.6 + rand() * 9), unit * (0.8 + rand() * 3.4), rand() < 0.7 ? '255,236,220' : '236,190,196', 0.1 + rand() * 0.12, 0.02 + rand() * 0.03);
  // long bars of cloud over the roofs, lit from below
  for (let i = 0; i < 26; i++) {
    const [x, y, l] = [sx(-34 + rand() * 82), sy(2.9 + rand() * 1.5), unit * (1.6 + rand() * 3.4)];
    puff(c, x, y, l, '214,158,168', 0.34, 0.045);
    puff(c, x + l * 0.1, y + unit * 0.05, l * 0.9, '255,222,170', 0.5, 0.03);
  }
  for (const [x, y, u, v] of [[-13.5, 5.3, 3.4, 1.1], [-5.4, 5.6, 2.3, 0.8], [1.2, 5.5, 2.4, 0.95], [11.7, 5.7, 2.1, 0.75], [20.6, 5.35, 2.6, 0.8], [28.4, 5.7, 3, 1.1], [-24, 5.8, 3, 1.2], [38, 5.8, 3, 1.1], [7, 7.7, 3.2, 1.1], [-8, 8.1, 3.4, 1.2], [21, 8.6, 3.4, 1.2], [2, 10.4, 3.6, 1.3], [15, 11.4, 3.2, 1.2]]) cumulus(c, sx(x), sy(y), unit * u, unit * v, rand);
}

// ---------- the city ----------
// Every layer mixes its own colours towards the haze.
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

const WALLS = ['#f0dfc4', '#e8d4b8', '#f6e8d2', '#dcc8b0', '#ecd2bc'],
  ZINC = ['#7288a8', '#5f7492', '#8698b4', '#4e6080'];
const shade = (c, k) => css(mix(c, '#3a3450', k));

function block({ poly, rect, disc }, x, y, w, h, i, rand) {
  const wall = WALLS[i % 5],
    roof = ZINC[Math.floor(rand() * 4)],
    r = 0.24 + rand() * 0.12,
    v = y + h;
  // chimney stacks stand behind the ridge, with their pots
  for (let k = 0; k < 2 + (i % 2); k++) {
    const u = x + w * (0.12 + ((k + rand() * 0.6) / 3) * 0.8),
      l = 0.12 + rand() * 0.12;
    rect(u, v + r * 0.6, l, r * 0.4 + 0.12, '#d8b898');
    for (let q = 0; q < 4; q++) rect(u + 0.01 + (q * l) / 4, v + r + 0.12, l / 7, 0.05, '#c06a40');
  }
  poly([[x - 0.02, v], [x + w + 0.02, v], [x + w - 0.08, v + r * 0.72], [x + w * 0.8, v + r], [x + w * 0.2, v + r], [x + 0.08, v + r * 0.72]], roof);
  poly([[x + 0.08, v + r * 0.72], [x + w - 0.08, v + r * 0.72], [x + w * 0.8, v + r], [x + w * 0.2, v + r]], css(mix(roof, '#ffffff', 0.28)));
  if (i % 4 === 1) {
    // a corner tower with its little dome
    rect(x - 0.05, y, 0.26, h + 0.08, css(mix(wall, '#ffffff', 0.3)));
    disc(x + 0.08, v + 0.08, 0.14, 0.26, roof);
    rect(x + 0.07, v + 0.3, 0.02, 0.14, roof);
  }
  rect(x, y, w, h, wall);
  rect(x + w * 0.88, y, w * 0.12, h, shade(wall, 0.24));
  rect(x - 0.02, v - 0.02, w + 0.04, 0.035, '#fff6e6');
  const cols = Math.max(3, Math.round(w / 0.17));
  for (let k = 0; k < cols; k++) {
    const u = x + ((k + 0.5) / cols) * w * 0.94;
    if (k % 2 === 0) {
      rect(u - 0.035, v + 0.03, 0.07, 0.12, '#f8ead6');
      rect(u - 0.02, v + 0.04, 0.04, 0.09, rand() < 0.2 ? '#ffc060' : '#4c5a78');
    }
    for (let a = 0; a < 5; a++) {
      const t = v - 0.21 - a * 0.23;
      if (t < y) break;
      rect(u - 0.026, t, 0.052, 0.13, rand() < 0.13 ? '#ffc468' : '#5c6480');
    }
  }
  for (const a of [0, 3]) rect(x, v - 0.225 - a * 0.23, w, 0.014, '#4a4a5c');
}

function quarter(p, { haze, y, h, seed, wide }) {
  const rand = mulberry(seed),
    ink = brush(p, haze);
  for (let x = LEFT - 1, i = 0; x < LEFT + WIDTH + 1; i++) {
    const w = wide * (0.7 + rand() * 0.8);
    block(ink, x, y, w, h * (0.8 + rand() * 0.36), i, rand);
    x += w + (rand() < 0.1 ? 0.2 : 0.01);
  }
}

function crowns(p, { haze, y, seed, n, size, from = LEFT, to = LEFT + WIDTH }) {
  const rand = mulberry(seed),
    { disc } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = from + rand() * (to - from),
      s = size * (0.7 + rand() * 0.6);
    for (let k = 0; k < 26; k++) {
      const v = k / 26,
        a = rand() * 6.3,
        r = Math.sqrt(rand()) * s;
      disc(x + r * Math.cos(a), y + s * 0.7 + r * 0.7 * Math.sin(a) + v * s * 0.12, s * 0.24, s * 0.2, ['#4a6a34', '#5f8238', '#84a044', '#b4b458'][Math.min(3, Math.floor(v * 4 + rand() * 0.6))], 0, 7);
    }
  }
}

// ---------- landmarks; each stands on y at x ----------
const lit = (ink, x, y, w, h, c) => {
  ink.rect(x - w / 2, y, w, h, c);
  ink.rect(x - w / 2, y, w * 0.34, h, shade(c, 0.2));
};
function colonnade(ink, x, y, w, h, n, c = '#fff2dc') {
  ink.rect(x - w / 2, y, w, h, shade(c, 0.42));
  for (let i = 0; i <= n; i++) ink.rect(x - w / 2 + (i / n) * w - w * 0.018, y, w * 0.036, h, c);
  ink.rect(x - w * 0.54, y + h, w * 1.08, 0.035, c);
}
// A great dome: drum with columns, ribs, lantern and cross.
function dome(ink, x, y, r, c, ribs, tall = 1.25) {
  lit(ink, x, y, r * 2.5, r * 0.7, '#f0dfc4');
  colonnade(ink, x, y + r * 0.7, r * 2.1, r * 0.8, 11);
  lit(ink, x, y + r * 1.5, r * 1.9, r * 0.35, '#f0dfc4');
  const v = y + r * 1.85;
  ink.disc(x, v, r * 0.96, r * tall, c);
  ink.disc(x - r * 0.28, v, r * 0.66, r * tall * 0.95, shade(c, 0.18));
  for (let i = -3; i <= 3; i++) ink.disc(x, v, Math.abs(r * 0.96 * (i / 3.4)) + 0.006, r * tall * 0.99, ribs, i < 0 ? Math.PI : -Math.PI / 2, i < 0 ? Math.PI * 1.012 : -Math.PI / 2 + 0.012);
  const top = v + r * tall;
  lit(ink, x, top - 0.02, r * 0.32, r * 0.4, '#fff2dc');
  ink.disc(x, top + r * 0.38, r * 0.2, r * 0.22, c);
  ink.rect(x - 0.01, top + r * 0.55, 0.02, r * 0.55, '#ffd878');
}
function pediment(ink, x, y, w, h) {
  colonnade(ink, x, y, w, h, 6);
  ink.poly([[x - w * 0.56, y + h + 0.035], [x + w * 0.56, y + h + 0.035], [x, y + h + w * 0.22]], '#fff2dc');
}
function twinTowers(ink, x, y) {
  lit(ink, x, y, 1.0, 0.7, '#f0dfc4');
  colonnade(ink, x, y + 0.3, 0.6, 0.3, 6);
  for (const [s, t] of [[-1, 0.62], [1, 0.5]]) {
    lit(ink, x + s * 0.38, y + 0.7, 0.26, t * 0.6, '#f6e8d2');
    for (const u of [-0.05, 0.05]) ink.rect(x + s * 0.38 + u - 0.02, y + 0.76, 0.04, t * 0.4, '#5c6480');
    lit(ink, x + s * 0.38, y + 0.7 + t * 0.6, 0.18, t * 0.4, '#f6e8d2');
    ink.rect(x + s * 0.38 - 0.11, y + 0.7 + t, 0.22, 0.03, '#fff6e6');
  }
}
function gothicTower(ink, x, y) {
  lit(ink, x, y, 0.36, 1.35, '#ecd8b8');
  for (const v of [0.35, 0.8]) for (const u of [-0.075, 0.075]) ink.poly([[x + u - 0.04, y + v], [x + u + 0.04, y + v], [x + u + 0.04, y + v + 0.26], [x + u, y + v + 0.34], [x + u - 0.04, y + v + 0.26]], '#5c5a70');
  for (const u of [-0.18, 0, 0.18]) ink.poly([[x + u - 0.03, y + 1.35], [x + u + 0.03, y + 1.35], [x + u, y + 1.35 + (u ? 0.22 : 0.12)]], '#f6e8d2');
}
function skyscraper(ink, x, y, w, h, c, cap = 0) {
  ink.poly([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h + cap]], c);
  ink.rect(x + w * 0.12, y, w * 0.38, h, css(mix(c, '#fff0d0', 0.34)));
  for (let v = 0.06; v < h - 0.04; v += 0.055) ink.rect(x - w / 2, y + v, w, 0.012, shade(c, 0.3));
}
function businessDistrict(ink, x, y) {
  for (const [u, w, h, c, cap] of [[-1.5, 0.34, 1.1, '#8c9ab4', 0], [-1.05, 0.3, 1.6, '#a8a4b4', 0.14], [-0.62, 0.36, 1.25, '#7484a4', 0], [0.95, 0.32, 1.45, '#98a4ba', 0], [1.36, 0.38, 1.05, '#b0a8b0', 0.1], [1.8, 0.3, 1.75, '#7c8cac', 0.1], [2.24, 0.36, 1.2, '#a09cb0', 0]]) skyscraper(ink, x + u, y, w, h, c, cap);
  // the hollow cube of the great arch
  for (const s of [-1, 1]) lit(ink, x + 0.16 + s * 0.36, y, 0.18, 0.98, '#fff4e0');
  lit(ink, x + 0.16, y + 0.86, 0.9, 0.17, '#fff4e0');
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, `rgba(255,214,170,${alpha})`);
    g.addColorStop(1, 'rgba(255,214,170,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), w, (y1 - y0) * U);
  };
  quarter(p, { haze: 0.74, y: 0.7, h: 1.3, seed: 5, wide: 1.0 });
  const far = brush(p, 0.6);
  businessDistrict(far, 28.4, 1.55);
  skyscraper(far, 9.3, 1.5, 0.46, 1.75, '#6c6a80'); // the Montparnasse tower
  pediment(far, -4.9, 1.7, 0.95, 0.42);
  dome(far, -4.9, 2.0, 0.42, '#8c9cb4', '#c8ccd4'); // the Panthéon
  gothicTower(far, 1.2, 1.7); // the Tour Saint-Jacques
  twinTowers(far, 12.3, 1.75); // Saint-Sulpice
  pediment(far, 23.4, 1.6, 1.1, 0.4);
  dome(far, 23.4, 1.95, 0.4, '#6c7c94', '#ffd070', 1.4); // the Invalides
  twinTowers(far, -14.5, 1.7);
  dome(far, -21.5, 1.7, 0.36, '#6c8c88', '#c8ccd4');
  veil(1.0, 3.0, 0.6);
  quarter(p, { haze: 0.58, y: 0.4, h: 1.28, seed: 11, wide: 0.95 });
  crowns(p, { haze: 0.56, y: 1.35, seed: 21, n: 26, size: 0.36 });
  veil(0.8, 2.3, 0.5);
  quarter(p, { haze: 0.44, y: -0.35, h: 1.4, seed: 17, wide: 1.0 });
  crowns(p, { haze: 0.42, y: 0.75, seed: 27, n: 26, size: 0.38 });
  quarter(p, { haze: 0.36, y: -1.1, h: 1.35, seed: 23, wide: 1.05 });
  crowns(p, { haze: 0.36, y: 0.0, seed: 29, n: 40, size: 0.42 });
  // the trees at the far end of the Champ de Mars
  crowns(p, { haze: 0.44, y: 0.5, seed: 33, n: 34, size: 0.5, from: 2.2, to: 10.4 });
  veil(-0.6, 1.5, 0.4);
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
