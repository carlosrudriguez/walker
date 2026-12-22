/**
 * The far bank of the Danube, painted sharply on two panels in front of the
 * sky wall: hills in the haze with fields and villages, woods drawn tree by
 * tree, the winding channel, the Great War Island, Zemun on its hill and the
 * tower blocks of New Belgrade (./blocks.js). farBank() returns the panels.
 * Uses kit.js; the shore height matches the water of ./river.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { newBelgrade, village, zemun } from './blocks.js';

export const COAST = 1.72, // height of the shore on the sky wall
  LEFT = -29,
  WIDTH = 71;
const HIGH = 2.5, // painted height
  SINK = 0.16, // how far the panels dip behind the water
  PX = 4096;

export const smooth = (points) => (x) => {
  for (let i = 1; i < points.length; i++) {
    const [x0, a] = points[i - 1],
      [x1, e] = points[i];
    if (x > x1) continue;
    const t = Math.max(0, (x - x0) / (x1 - x0));
    return a + (e - a) * t * t * (3 - 2 * t);
  }
  return points[points.length - 1][1];
};

// ---------- trees ----------
// Each tone has a handful of drawn trees that the woods repeat at many sizes.
const S = 96;
function sprite(kind, [dark, mid, light, glint], seed) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d'),
    rand = mulberry(seed);
  c.fillStyle = '#5a4438';
  c.fillRect(S / 2 - 2.5, S * 0.7, 5, S * 0.3);
  const spots = [];
  if (kind === 'round') for (let i = 0; i < 9; i++) spots.push([S * (0.5 + 0.27 * Math.cos(i * 2.4) * (i / 9 + 0.3)), S * (0.42 + 0.22 * Math.sin(i * 2.4)), S * (0.17 + rand() * 0.07)]);
  if (kind === 'poplar') for (let i = 0; i < 8; i++) spots.push([S * (0.5 + (rand() - 0.5) * 0.07), S * (0.12 + i * 0.09), S * (0.07 + 0.06 * Math.sin(((i + 1) / 9) * Math.PI))]);
  if (kind === 'fir') for (let i = 0; i < 8; i++) spots.push([S * (0.5 + (rand() - 0.5) * 0.05), S * (0.13 + i * 0.09), S * (0.035 + i * 0.024)]);
  if (kind === 'willow') for (let i = 0; i < 9; i++) spots.push([S * (0.18 + i * 0.08), S * (0.52 - 0.2 * Math.sin((i / 8) * Math.PI)), S * 0.15]);
  const blob = (x, y, r, tone, a = 1) => {
    c.globalAlpha = a;
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.92, 0, 0, 7);
    c.fill();
  };
  for (const [x, y, r] of spots) blob(x, y + 2, r, dark);
  for (const [x, y, r] of spots) blob(x + r * 0.14, y - r * 0.16, r * 0.78, mid);
  // leaves: dark ones low on the left, light ones high on the right
  for (const [x, y, r] of spots)
    for (let i = 0; i < 26; i++) {
      const a = rand() * 6.3,
        d = Math.sqrt(rand()) * r * 0.98,
        u = Math.cos(a) * d,
        v = Math.sin(a) * d,
        lit = (u - v * 1.2) / r + rand() * 0.8 - 0.3;
      blob(x + u, y + v, 1.6 + rand() * 2.6, lit > 0.85 ? glint : lit > 0.25 ? light : lit > -0.45 ? mid : dark, 0.85);
    }
  if (kind === 'willow')
    for (let i = 0; i < 46; i++) {
      c.globalAlpha = 0.8;
      c.strokeStyle = [dark, mid, light][i % 3];
      c.lineWidth = 2;
      const x = S * (0.08 + rand() * 0.84);
      c.beginPath();
      c.moveTo(x, S * 0.5);
      c.lineTo(x + (rand() - 0.5) * 6, S * (0.66 + rand() * 0.24));
      c.stroke();
    }
  return cv;
}
const TONES = {
  far: ['#6f8a90', '#7f9a98', '#9db0a0', '#c0c2a4'],
  middle: ['#527568', '#66886c', '#8fa872', '#bcc27e'],
  near: ['#3f6054', '#527658', '#7d9a5e', '#b0b973'],
};
const KINDS = ['round', 'round', 'round', 'poplar', 'round', 'fir', 'willow', 'round'];

// A wood between two lines. Far trees go first; the lower ones are larger.
function wood(p, { seed, tone, ends: [x0, x1], foot, top, size, n, bank = false }) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed),
    drawn = KINDS.map((kind, i) => sprite(kind, TONES[tone], seed * 7 + i));
  c.fillStyle = TONES[tone][0];
  c.beginPath();
  for (let x = x0; x <= x1; x += 0.1) c.lineTo(X(x), Y(Math.max(foot(x), top(x) - size * 0.9)));
  for (let x = x1; x >= x0; x -= 0.1) c.lineTo(X(x), Y(foot(x)));
  c.fill();
  const trees = Array.from({ length: n }, () => [x0 + rand() * (x1 - x0), rand(), rand(), rand()]).sort((a, e) => e[1] - a[1]);
  for (const [x, k, pick, grow] of trees) {
    const lo = foot(x),
      hi = top(x) - size * 0.95;
    if (hi < lo && k > 0.25) continue;
    let i = Math.floor(pick * drawn.length);
    if (bank && k < 0.06 && pick > 0.5) i = 6; // willows by the water
    else if (i === 6) i = 0;
    const s = size * U * (1.35 + grow * 0.8) * (1.2 - 0.4 * k) * (KINDS[i] === 'poplar' ? 1.3 : 1);
    const px = X(x);
    if (px < -s || px > PX + s) continue;
    c.drawImage(drawn[i], px - s / 2, Y(lo + Math.max(0, hi - lo) * k) - s * 0.94, s, s);
  }
}

// ---------- land ----------
function ridge(p, { seed, points, rough, low, high, light, folds = 260 }) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed),
    at = smooth(points),
    phase = rand() * 9;
  const y = (x) => at(x) + rough * (0.5 * Math.sin(x * 1.9 + phase) + 0.3 * Math.sin(x * 4.3 + phase * 2) + 0.14 * Math.sin(x * 9.7) + 0.07 * Math.sin(x * 23 + phase));
  const g = c.createLinearGradient(0, Y(2.05), 0, Y(1.0));
  g.addColorStop(0, high);
  g.addColorStop(1, low);
  c.save();
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(X(LEFT - 1), Y(-SINK));
  for (let x = LEFT - 1; x <= LEFT + WIDTH + 1; x += 0.05) c.lineTo(X(x), Y(y(x)));
  c.lineTo(X(LEFT + WIDTH + 1), Y(-SINK));
  c.fill();
  c.clip();
  // spurs: a lit flank beside a shaded one
  for (let i = 0; i < folds; i++) {
    const x = LEFT + rand() * WIDTH,
      v = y(x) - rand() * 0.24,
      l = 0.35 + rand() * 0.9,
      d = 0.12 + rand() * 0.2;
    for (const [s, tone] of [[1, light], [-1, 'rgba(92,84,128,0.13)']]) {
      c.fillStyle = tone;
      c.beginPath();
      c.moveTo(X(x), Y(v));
      c.quadraticCurveTo(X(x + s * l * 0.3), Y(v - d * 0.3), X(x + s * l), Y(v - d));
      c.quadraticCurveTo(X(x + s * l * 0.3), Y(v - d * 0.8), X(x), Y(v));
      c.fill();
    }
  }
  c.fillStyle = 'rgba(255,226,190,0.5)';
  for (let x = LEFT; x < LEFT + WIDTH; x += 0.05) c.fillRect(X(x), Y(y(x)), 0.052 * U, 1.2);
  c.restore();
  return y;
}

// Vineyards and wheat on the slopes, with hedges between them.
function fields(p, seed) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed);
  for (let i = 0; i < 130; i++) {
    const x = LEFT + rand() * WIDTH,
      v = 1.12 + rand() * 0.24,
      w = 0.3 + rand() * 0.5,
      h = 0.035 + rand() * 0.045,
      lean = (rand() - 0.5) * 0.3;
    c.fillStyle = ['rgba(214,196,150,0.55)', 'rgba(168,184,142,0.6)', 'rgba(226,190,160,0.5)', 'rgba(142,166,140,0.6)'][i % 4];
    c.beginPath();
    c.moveTo(X(x), Y(v));
    c.lineTo(X(x + w), Y(v + 0.02));
    c.lineTo(X(x + w + lean), Y(v + h));
    c.lineTo(X(x + lean), Y(v + h - 0.01));
    c.fill();
    c.strokeStyle = 'rgba(92,116,110,0.55)';
    c.lineWidth = U * 0.012;
    c.stroke();
    c.strokeStyle = 'rgba(110,120,96,0.28)';
    c.lineWidth = 0.8;
    for (let k = 1; k < 6; k++) {
      c.beginPath();
      c.moveTo(X(x + (w * k) / 6), Y(v + 0.01));
      c.lineTo(X(x + (w * k) / 6 + lean), Y(v + h - 0.005));
      c.stroke();
    }
  }
}

const haze = (p, v0, v1, tone) => {
  const { c, Y } = p,
    g = c.createLinearGradient(0, Y(v1), 0, Y(v0));
  g.addColorStop(0, tone + '0)');
  g.addColorStop(1, tone + '0.34)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(0, Y(v1), PX, Y(v0) - Y(v1));
  c.globalCompositeOperation = 'source-over';
};

// The river's edge: wet sand, dry sand and driftwood, then reeds.
function beach(p, at, from, to, seed) {
  const { c, X, Y, U } = p,
    rand = mulberry(seed);
  for (const [dv, t, tone] of [[-0.02, 0.05, '#a99a94'], [0, 0.05, '#e2c09a'], [0.014, 0.024, '#f8dcb4']]) {
    c.strokeStyle = tone;
    c.lineWidth = t * U;
    c.lineCap = 'round';
    c.beginPath();
    for (let x = from; x <= to; x += 0.1) c.lineTo(X(x), Y(at(x) + dv + 0.006 * Math.sin(x * 7)));
    c.stroke();
  }
  for (let i = 0; i < (to - from) * 26; i++) {
    const x = from + rand() * (to - from);
    if (Math.sin(x * 2.3 + seed) < -0.1) continue;
    c.strokeStyle = ['#5c7a4c', '#8a9a54', '#b8a864'][i % 3];
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(X(x), Y(at(x) - 0.012));
    c.lineTo(X(x) + (rand() - 0.5) * 4, Y(at(x) + 0.03 + rand() * 0.045));
    c.stroke();
  }
}

function channel(p, left) {
  const { c, X, Y, U } = p,
    rand = mulberry(44);
  const g = c.createLinearGradient(0, Y(1), 0, Y(0));
  g.addColorStop(0, '#e6c4c2');
  g.addColorStop(0.45, '#bdb8cc');
  g.addColorStop(1, '#a9b3c0');
  c.save();
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(X(LEFT - 1), Y(-SINK));
  for (let x = LEFT - 1; x <= 9; x += 0.1) c.lineTo(X(x), Y(Math.min(left(x), 0.98)));
  c.lineTo(X(9), Y(-SINK));
  c.fill();
  c.clip();
  // the wood stands on its head in the still water
  for (let i = 0; i < 2600; i++) {
    const x = LEFT + rand() * 31,
      v = left(x) - rand() * rand() * 0.3;
    c.fillStyle = ['rgba(74,108,92,0.32)', 'rgba(98,126,98,0.28)', 'rgba(70,92,104,0.25)'][i % 3];
    c.fillRect(X(x), Y(v), (0.05 + rand() * 0.16) * U, 1.6 + rand() * 1.6);
  }
  for (let i = 0; i < 900; i++) {
    const x = LEFT + rand() * 38,
      v = rand();
    c.fillStyle = i % 3 ? 'rgba(255,236,220,0.35)' : 'rgba(110,126,168,0.3)';
    c.fillRect(X(x), Y(v), (0.08 + rand() * 0.4) * U * (1.1 - v), 1.2);
  }
  c.restore();
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + SINK) * U };
  ridge(p, { seed: 3, rough: 0.05, points: [[-46, 1.6], [-24, 1.75], [-14.5, 1.92], [-9, 1.72], [-6.6, 1.72], [-1.5, 1.98], [3, 1.72], [8, 1.7], [11.7, 2.02], [15.5, 1.68], [19.8, 1.62], [23.4, 2.06], [27.6, 1.66], [40, 1.9], [60, 1.6]], high: '#a693b8', low: '#c2aabc', light: 'rgba(236,196,192,0.2)' });
  haze(p, 1.45, 1.8, 'rgba(240,200,190,');
  ridge(p, { seed: 8, rough: 0.055, points: [[-46, 1.3], [-20, 1.52], [-12, 1.42], [-5, 1.56], [2, 1.38], [8, 1.44], [14, 1.55], [22, 1.42], [30, 1.5], [60, 1.3]], high: '#8f94b0', low: '#93a3a8', light: 'rgba(214,196,176,0.2)' });
  fields(p, 61);
  wood(p, { seed: 9, tone: 'far', ends: [LEFT - 1, LEFT + WIDTH + 1], foot: (x) => 1.14 + 0.05 * Math.sin(x * 1.3), top: (x) => 1.3 + 0.09 * Math.sin(x * 0.9 + 1) + 0.05 * Math.sin(x * 2.7), size: 0.075, n: 1500 });
  haze(p, 1.02, 1.5, 'rgba(226,190,186,');
  const slope = (x) => 1.14 + 0.08 * Math.sin(x * 0.7) + 0.05 * Math.sin(x * 2.1);
  wood(p, { seed: 12, tone: 'far', ends: [LEFT - 1, LEFT + WIDTH + 1], foot: () => 0.62, top: slope, size: 0.09, n: 2300 });
  village(p, 71);
  haze(p, 0.6, 1.2, 'rgba(222,190,184,');
  wood(p, { seed: 14, tone: 'middle', ends: [LEFT - 1, LEFT + WIDTH + 1], foot: () => 0.4, top: (x) => 0.86 + 0.07 * Math.sin(x * 1.1 + 2) + 0.03 * Math.sin(x * 3.3), size: 0.1, n: 1900 });
  newBelgrade(p);
  zemun(p);
  const leftBank = smooth([[-46, -0.02], [-17, 0.03], [-9, 0.2], [-4.5, 0.42], [-1.2, 0.6], [1.2, 0.72], [2.2, 0.86], [60, 0.86]]);
  c.fillStyle = '#a9b3c0'; // still water at the foot of the panels
  c.fillRect(0, p.Y(0.03), w, h);
  channel(p, leftBank);
  wood(p, { seed: 21, tone: 'near', ends: [LEFT - 1, 1.3], foot: (x) => leftBank(x) + 0.03, top: (x) => leftBank(x) + 0.05 + 0.6 * Math.min(1, (1.35 - x) / 5), size: 0.13, n: 900, bank: true });
  beach(p, leftBank, LEFT - 1, 1.6, 3);
  // the Great War Island, then the right bank
  const isle = smooth([[-3.2, 0.02], [-1.4, 0.38], [1.5, 0.64], [5, 0.86], [8, 0.78], [12, 0.6], [20, 0.5], [28, 0.44], [60, 0.47]]);
  wood(p, { seed: 33, tone: 'near', ends: [-3.0, LEFT + WIDTH + 1], foot: () => 0.05, top: (x) => isle(x) + 0.05 * Math.sin(x * 2.6), size: 0.135, n: 1500, bank: true });
  beach(p, (x) => 0.04 + 0.014 * Math.sin(x * 1.7), -3.3, LEFT + WIDTH + 1, 5);
}

export function farBank(y, z) {
  const w = WIDTH / 2,
    tall = HIGH + SINK;
  return [0, 1].map((i) => {
    const map = canvasTex(PX, Math.round((PX / w) * tall), (c, cw, ch) => paint(c, cw, ch, LEFT + i * w));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, tall), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
    panel.position.set(LEFT + (i + 0.5) * w, y + tall / 2 - SINK, z);
    panel.renderOrder = -1;
    return panel;
  });
}
