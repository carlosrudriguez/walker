/**
 * Copenhagen's sky and the distance. paintSky() is the `backdrop` on the sky
 * wall: morning haze, the pale northern sun, cirrus and fair-weather cumulus.
 * farCity() returns two sharper panels in front of it: roofs and gables fading
 * into the haze with green spires, a dome and Grundtvig's Church among them,
 * then the open Sound with its far shore, the Øresund Bridge and distant sails.
 * Uses kit.js and the sea level of ../shared/water.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { RISE } from '../shared/water.js';

const css = (c) => '#' + c.getHexString();
const LEFT = -31,
  WIDTH = 75,
  HIGH = 6.6,
  FOOT = 0, // how far the panels reach below the pavement
  PX = 4096,
  SHORE = 24.6; // the city ends here and the Sound begins

// ---------- the sky ----------
function puff(c, x, y, rx, ry, rgb, a) {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(0.55, `rgba(${rgb},${a * 0.8})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

function cloud(c, o, cx, base, w, h, seed, a = 0.95) {
  const rng = mulberry(seed),
    U = o.unit,
    X = o.sx(cx),
    Y = o.sy(base);
  // soft blue-grey underside
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9 - 0.5;
    puff(c, X + t * w * U * 0.9, Y - h * U * 0.12, w * U * 0.15, h * U * 0.24, '158,182,212', a * 0.38);
  }
  // sunlit billows, biggest in the middle
  const n = Math.round(46 + w * 7);
  for (let i = 0; i < n; i++) {
    const t = rng() - 0.5,
      env = 1 - Math.pow(Math.abs(t) * 2, 1.7),
      r = (0.1 + rng() * 0.2) * h * U * (0.4 + env * 0.8);
    puff(c, X + t * w * U * 0.9, Y - h * U * 0.16 - rng() * h * U * 0.7 * env - r * 0.25, r * 1.25, r, '255,255,255', a * (0.4 + rng() * 0.4));
  }
}

export function paintSky(c, o) {
  const { sx, sy, unit: U, w } = o;
  let g = c.createLinearGradient(0, sy(7), 0, sy(1));
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(255,251,240,0.6)');
  c.fillStyle = g;
  c.fillRect(0, sy(7), w, sy(0) - sy(7));
  // the pale northern sun
  const [sunX, sunY] = [sx(2.4), sy(11.4)];
  g = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, U * 7);
  for (const [k, tone] of [[0, '255,253,240,1'], [0.075, '255,252,236,0.98'], [0.09, '255,250,228,0.5'], [0.3, '255,250,230,0.2'], [1, '255,250,230,0']]) g.addColorStop(k, `rgba(${tone})`);
  c.fillStyle = g;
  c.fillRect(sunX - U * 7, sunY - U * 7, U * 14, U * 14);
  // thin high cirrus, and long streaks nearer the horizon
  const rng = mulberry(404);
  for (let i = 0; i < 26; i++) puff(c, sx(-24 + rng() * 62), sy(11 + rng() * 6), U * (2 + rng() * 3.5), U * (0.12 + rng() * 0.16), '255,255,255', 0.2 + rng() * 0.2);
  for (let i = 0; i < 34; i++) puff(c, sx(-34 + rng() * 80), sy(3.1 + rng() * 2.6), U * (1.6 + rng() * 2.8), U * (0.05 + rng() * 0.09), '255,255,255', 0.3 + rng() * 0.3);
  // fair-weather cumulus, larger overhead and flatter towards the horizon
  [[-3.2, 12.2, 8.5, 2.5, 1], [12.8, 13.4, 10, 2.8], [8.6, 9.1, 7.5, 2.1], [-8.5, 7.7, 8, 2.2], [19.5, 9.9, 8, 2.4], [0.6, 6.5, 4.6, 1.2], [14.9, 6.0, 4.6, 1.1], [28, 7.0, 8, 2], [-19, 10, 10, 2.8],
    [-14.6, 5.0, 4.2, 0.85], [6.4, 4.75, 2.4, 0.42], [20.8, 4.7, 3.4, 0.6], [-6.4, 4.4, 3, 0.5], [31, 4.7, 4, 0.7], [-26, 5.2, 5, 1], [39, 6, 6, 1.3]].forEach(([x, y, u, v], i) => cloud(c, o, x, y, u, v, i + 1, y < 7 ? 0.88 : 1));
}

// ---------- brushes; every layer mixes its own colours towards the haze ----------
function brush(p, haze, air = '#bcd3e8') {
  const tone = (c) => css(mix(c, air, haze));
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

const WALLS = ['#efe1c0', '#e6c98f', '#d9a08c', '#c9d8e2', '#e2b45a', '#f2eee4', '#c8774e'],
  ROOFS = ['#c2583a', '#b84e32', '#56606e', '#c86444', '#4c5664'],
  COPPER = '#5fae98',
  BRICK = '#b0664c';

function dwelling({ poly, rect }, x, y, w, h, i, rand) {
  const roof = ROOFS[Math.floor(rand() * ROOFS.length)],
    wall = WALLS[i % 7],
    r = w * (0.28 + rand() * 0.2);
  if (i % 5 === 2) poly([[x, y + h], [x + w / 2, y + h + r * 1.5], [x + w, y + h]], wall);
  else {
    poly([[x - 0.03, y + h], [x + w + 0.03, y + h], [x + w - 0.08, y + h + r], [x + 0.08, y + h + r]], roof);
    poly([[x - 0.03, y + h], [x + w + 0.03, y + h], [x + w, y + h + r * 0.2], [x, y + h + r * 0.2]], css(mix(roof, '#20283a', 0.16)));
    for (const u of [0.25, 0.5, 0.75]) {
      rect(x + w * u - 0.045, y + h + r * 0.25, 0.09, 0.13, '#fbf6ec');
      rect(x + w * u - 0.025, y + h + r * 0.25 + 0.02, 0.05, 0.08, '#55657c');
    }
  }
  rect(x, y, w, h, wall);
  rect(x + w * 0.88, y, w * 0.12, h, css(mix(wall, '#2c3444', 0.24)));
  rect(x - 0.02, y + h - 0.02, w + 0.04, 0.04, '#fbf6ec');
  const cols = Math.max(3, Math.round(w / 0.17));
  for (let a = 0; a < 5; a++)
    for (let k = 0; k < cols; k++) {
      const u = x + ((k + 0.5) / cols) * w * 0.95,
        v = y + h - 0.22 - a * 0.23;
      if (v < y) continue;
      rect(u - 0.036, v, 0.072, 0.13, '#fbf6ec');
      rect(u - 0.025, v + 0.012, 0.05, 0.106, '#5c6e86');
      rect(u - 0.025, v + 0.062, 0.05, 0.009, '#fbf6ec');
    }
  const s = x + w * (0.15 + 0.6 * rand());
  rect(s, y + h + r * 0.5, 0.07, r * 0.5 + 0.12, '#a4583f');
  rect(s - 0.012, y + h + r + 0.1, 0.094, 0.028, '#e8d8c4');
}

function terrace(p, { haze, y, h, seed, to, wide = 0.75 }) {
  const rand = mulberry(seed),
    ink = brush(p, haze);
  for (let x = LEFT - 1, i = 0; x < to; i++) {
    const w = wide * (0.7 + rand() * 0.8),
      taper = Math.min(1, 0.45 + (to - x) / 5);
    dwelling(ink, x, y, w, h * (0.72 + rand() * 0.42) * taper, i, rand);
    x += w + (rand() < 0.12 ? 0.25 : 0.02);
  }
}

function crowns(p, { haze, y, seed, n, size, to }) {
  const rand = mulberry(seed),
    { disc } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = LEFT + rand() * (to - LEFT),
      s = size * (0.7 + rand() * 0.6);
    for (let k = 0; k < 26; k++) {
      const v = k / 26,
        a = rand() * 6.3,
        r = Math.sqrt(rand()) * s;
      disc(x + r * Math.cos(a), y + s * 0.6 + r * 0.7 * Math.sin(a) + v * s * 0.12, s * 0.24, s * 0.2, ['#3c7038', '#4f863e', '#6ba24c', '#9ac45e'][Math.min(3, Math.floor(v * 4 + rand() * 0.6))], 0, 7);
    }
  }
}

// ---------- landmarks; each stands on y at x ----------
const lit = (ink, x, y, w, h, c) => {
  ink.rect(x - w / 2, y, w, h, c);
  ink.rect(x + w * 0.16, y, w * 0.34, h, css(mix(c, '#1c2438', 0.2)));
};
function needle(ink, x, y, s, wall = BRICK, h = 1) {
  lit(ink, x, y, 0.34 * s, h * s, wall);
  for (const k of [0.45, 0.75]) ink.rect(x - 0.05 * s, y + h * s * k, 0.1 * s, 0.15 * s, '#46546c');
  let v = y + h * s;
  ink.rect(x - 0.2 * s, v, 0.4 * s, 0.03, '#f4e8d4');
  for (const [w0, w1, k] of [[0.36, 0.2, 0.16], [0.16, 0.16, 0.16], [0.22, 0.09, 0.14], [0.09, 0.012, 0.62]]) {
    ink.poly([[x - (w0 * s) / 2, v], [x + (w0 * s) / 2, v], [x + (w1 * s) / 2, v + k * s], [x - (w1 * s) / 2, v + k * s]], COPPER);
    ink.poly([[x + w0 * s * 0.1, v], [x + (w0 * s) / 2, v], [x + (w1 * s) / 2, v + k * s], [x + w1 * s * 0.1, v + k * s]], css(mix(COPPER, '#18303a', 0.25)));
    v += k * s;
  }
  ink.rect(x - 0.008, v, 0.016, 0.1 * s, '#e8c060');
}
function dome(ink, x, y, w, h) {
  lit(ink, x, y, w, h * 0.4, '#e4dac4');
  for (let k = 0; k < 5; k++) ink.rect(x + (k / 5 - 0.44) * w, y + h * 0.08, w * 0.08, h * 0.22, '#52637c');
  ink.disc(x, y + h * 0.4, w / 2, h * 0.5, COPPER);
  ink.disc(x + w * 0.16, y + h * 0.4, w * 0.33, h * 0.48, css(mix(COPPER, '#18203a', 0.18)), -Math.PI / 2, 0);
  lit(ink, x, y + h * 0.88, w * 0.2, 0.2, '#e8dcc4');
  ink.disc(x, y + h * 0.88 + 0.2, w * 0.13, w * 0.16, COPPER);
}
/** Grundtvig's Church: yellow brick rising in steps like organ pipes. */
function organ(ink, x, y, s) {
  const wall = '#dcb878';
  for (let i = -6; i <= 6; i++) {
    const h = s * (i === 0 ? 1.5 : 1.44 - Math.abs(i) * 0.12);
    ink.rect(x + (i - 0.5) * 0.085 * s, y, 0.086 * s, h, i % 2 ? wall : css(mix(wall, '#7c5c30', 0.16)));
    ink.rect(x + (i - 0.12) * 0.085 * s, y + h * 0.5, 0.02 * s, h * 0.4, '#8c6c40');
  }
  for (const e of [-1, 1]) ink.poly([[x + e * 0.55 * s, y], [x + e * 0.95 * s, y], [x + e * 0.95 * s, y + 0.4 * s], [x + e * 0.75 * s, y + 0.66 * s], [x + e * 0.55 * s, y + 0.4 * s]], wall);
}

function sound(p) {
  const { c, X, Y, U } = p,
    far = brush(p, 0.42, '#c4dcec');
  const land = (y, seed, tone) => {
    const pts = [[SHORE - 6, RISE - 0.1]];
    for (let x = SHORE - 6; x <= LEFT + WIDTH; x += 0.4) pts.push([x, y + 0.05 * Math.sin(x * 0.9 + seed) + 0.04 * Math.sin(x * 2.3 + seed)]);
    far.poly([...pts, [LEFT + WIDTH, RISE - 0.1]], tone);
  };
  land(RISE + 0.3, 1, '#86aebe');
  land(RISE + 0.16, 4, '#6f9c94');
  // little towns along the Swedish coast, and one twisting tower
  const rand = mulberry(77);
  for (let x = SHORE - 2; x < LEFT + WIDTH; x += 0.12 + rand() * 0.3) far.rect(x, RISE + 0.1, 0.05 + rand() * 0.08, 0.05 + rand() * 0.07, ['#f0ead8', '#d8a48c', '#e8d8b0'][Math.floor(rand() * 3)]);
  for (let k = 0; k < 9; k++) far.poly([[29.96 + k * 0.012, RISE + 0.16 + k * 0.07], [30.08 + k * 0.012, RISE + 0.16 + k * 0.07], [30.1 + k * 0.012, RISE + 0.225 + k * 0.07], [29.98 + k * 0.012, RISE + 0.225 + k * 0.07]], '#e4ecf2');
  // the Øresund Bridge
  c.strokeStyle = c.fillStyle = 'rgba(104,136,164,0.92)';
  const deck = (x) => RISE + 0.3 + 0.24 * Math.max(0, 1 - ((x - 32.6) / 8.6) ** 2);
  c.lineWidth = 0.035 * U;
  c.beginPath();
  for (let x = 24; x <= 41.2; x += 0.4) c.lineTo(X(x), Y(deck(x)));
  c.stroke();
  for (let x = 24.4; x < 41; x += 0.62) c.fillRect(X(x) - 0.012 * U, Y(deck(x)), 0.024 * U, (deck(x) - RISE) * U);
  for (const x of [31.5, 33.7]) {
    for (const e of [-0.035, 0.035]) c.fillRect(X(x + e) - 0.016 * U, Y(RISE + 1.36), 0.032 * U, 1.36 * U);
    c.lineWidth = 0.011 * U;
    for (let k = 1; k <= 8; k++) for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(X(x), Y(RISE + 1.34 - k * 0.055));
      c.lineTo(X(x + s * (1.12 - k * 0.12)), Y(deck(x + s)));
      c.stroke();
    }
  }
  // sails near the horizon
  for (const [x, s] of [[26.6, 0.13], [28.3, 0.1], [30.9, 0.12], [35, 0.14], [38.4, 0.1]]) {
    far.poly([[x, RISE + 0.03], [x, RISE + s * 2.2], [x + s, RISE + 0.03]], '#ffffff');
    far.poly([[x - 0.015, RISE + 0.03], [x - 0.015, RISE + s * 1.8], [x - s * 0.7, RISE + 0.03]], '#f4ecdc');
    far.rect(x - s * 0.7, RISE, s * 1.7, 0.03, '#546878');
  }
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, 'rgba(220,234,244,' + alpha + ')');
    g.addColorStop(1, 'rgba(220,234,244,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), Math.max(0, p.X(SHORE + 1)), (y1 - y0) * U);
  };
  sound(p);
  terrace(p, { haze: 0.74, y: 1.5, h: 1.05, seed: 5, wide: 0.9, to: SHORE - 0.6 });
  const far = brush(p, 0.56);
  needle(far, -18.6, 1.9, 1.05);
  organ(far, -13.6, 1.8, 1.0);
  needle(far, -8.6, 1.9, 0.9, '#d8c49c');
  dome(far, -4.9, 2.1, 0.8, 0.85);
  needle(far, 2.55, 1.9, 0.95);
  needle(far, 6.95, 1.95, 0.95, '#d8c49c');
  needle(far, 14.1, 1.95, 0.9);
  needle(far, 18.4, 1.9, 1.15);
  dome(far, 21.9, 2.0, 0.7, 0.72);
  needle(far, -25.4, 1.9, 1.1);
  veil(1.6, 3.2, 0.5);
  terrace(p, { haze: 0.58, y: 1.1, h: 1.15, seed: 11, wide: 0.8, to: SHORE - 0.2 });
  crowns(p, { haze: 0.56, y: 1.75, seed: 21, n: 26, size: 0.36, to: SHORE });
  veil(1.3, 2.6, 0.45);
  terrace(p, { haze: 0.42, y: 0.3, h: 1.45, seed: 17, wide: 0.86, to: SHORE });
  crowns(p, { haze: 0.38, y: 1.3, seed: 27, n: 30, size: 0.38, to: SHORE + 0.4 });
  veil(0.3, 2.0, 0.34);
}

export function farCity(z) {
  const w = WIDTH / 2;
  return [0, 1].map((i) => {
    const map = canvasTex(PX, Math.round((PX / w) * HIGH), (c, cw, ch) => paint(c, cw, ch, LEFT + i * w));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, HIGH), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
    panel.position.set(LEFT + (i + 0.5) * w, HIGH / 2 - FOOT, z);
    panel.renderOrder = -1;
    return panel;
  });
}
