/**
 * Far-away buildings on the painted bank: the tower blocks of New Belgrade
 * with their window bands, loggias, lift houses and sunlit sides, the villages
 * on the slopes with their church spires, and Zemun's old houses below the
 * Gardos Tower. Drawn on a canvas by ./shore.js, which supplies the painter `p`
 * (X and Y turn scene units into pixels, U is pixels per unit). Uses kit.js.
 */
import { mulberry } from '../../kit.js';

const WALLS = [
  ['#f6c9b4', '#e2a59a', '#9d84a0'],
  ['#f9d6bd', '#e8b2a2', '#a68da6'],
  ['#efbda8', '#d99a92', '#94799a'],
  ['#f3dcc8', '#dcb8ac', '#a093aa'],
  ['#e3b8b0', '#c99698', '#86749a'],
];

/**
 * One block: [left edge, foot, width, height, style]. Styles: 0 window grid,
 * 1 long balconies, 2 loggias in columns, 3 stepped roof, 4 glass tower.
 */
function block(p, x, v, w, h, style, rand, pale = 0) {
  const { c, X, Y, U } = p,
    [light, mid, shade] = WALLS[Math.floor(rand() * WALLS.length)];
  const px = X(x),
    top = Y(v + h),
    W = w * U,
    H = h * U,
    side = W * (0.16 + rand() * 0.14);
  if (px > 4300 || px + W < -200) {
    for (let i = 0; i < 40; i++) rand();
    return;
  }
  const g = c.createLinearGradient(px + side, 0, px + W, 0);
  g.addColorStop(0, style === 4 ? '#8d93b4' : mid);
  g.addColorStop(1, style === 4 ? '#f7d3b4' : light);
  c.fillStyle = shade;
  c.fillRect(px, top + 2, side, H);
  c.fillStyle = g;
  c.fillRect(px + side, top, W - side, H);
  // floors
  const floor = 0.05 * U,
    rows = Math.floor(H / floor),
    front = W - side,
    cols = Math.max(2, Math.floor(front / (0.055 * U)));
  for (let i = 0; i < rows; i++) {
    const y = top + 3 + i * floor;
    if (style === 1) {
      c.fillStyle = 'rgba(112,82,112,0.62)';
      c.fillRect(px + side + 1.5, y + 1, front - 3, floor * 0.46);
      c.fillStyle = 'rgba(255,240,222,0.85)';
      c.fillRect(px + side + 1, y + floor * 0.55, front - 2, 1.5);
    }
    for (let j = 0; j < cols; j++) {
      const u = px + side + ((j + 0.5) / cols) * front;
      if (style === 2 && j % 2) {
        c.fillStyle = 'rgba(104,78,110,0.5)';
        c.fillRect(u - front / cols / 2, y, front / cols, floor * 0.62);
        c.fillStyle = 'rgba(255,236,216,0.8)';
        c.fillRect(u - front / cols / 2, y + floor * 0.6, front / cols, 1.2);
        continue;
      }
      const lit = rand();
      c.fillStyle = lit > 0.9 ? '#ffe7a4' : lit > 0.74 ? 'rgba(255,214,170,0.9)' : style === 4 ? 'rgba(92,96,138,0.55)' : 'rgba(104,82,118,0.78)';
      c.fillRect(u - 1.5, y + 1, style === 4 ? 4 : 3.1, floor * 0.5);
    }
    for (let j = 0; j < 2; j++) {
      c.fillStyle = 'rgba(70,58,98,0.5)';
      c.fillRect(px + side * (0.22 + j * 0.42), y + 2, 2, floor * 0.45);
    }
  }
  c.fillStyle = 'rgba(120,88,112,0.35)';
  c.fillRect(px + side, top, 1.2, H);
  // parapet, lift house, aerials and tanks
  c.fillStyle = '#fff0dc';
  c.fillRect(px + side, top - 1.4, front, 2.2);
  c.fillStyle = shade;
  c.fillRect(px, top + 0.4, side, 1.6);
  const n = 1 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const u = px + side + (0.12 + rand() * 0.6) * front,
      s = (0.05 + rand() * 0.07) * U,
      t = (0.025 + rand() * 0.04) * U;
    c.fillStyle = shade;
    c.fillRect(u, top - t, s * 0.35, t);
    c.fillStyle = light;
    c.fillRect(u + s * 0.35, top - t, s * 0.65, t);
  }
  if (style === 3) {
    c.fillStyle = shade;
    c.fillRect(px + side + front * 0.2, top - floor * 2, front * 0.12, floor * 2);
    c.fillStyle = light;
    c.fillRect(px + side + front * 0.32, top - floor * 2, front * 0.44, floor * 2);
    c.fillStyle = 'rgba(104,82,118,0.75)';
    for (let k = 0; k < 4; k++) c.fillRect(px + side + front * (0.36 + k * 0.1), top - floor * 1.5, 3, floor * 0.5);
  }
  c.strokeStyle = 'rgba(96,78,110,0.8)';
  c.lineWidth = 1;
  c.beginPath();
  const a = px + side + rand() * front;
  c.moveTo(a, top);
  c.lineTo(a, top - (0.05 + rand() * 0.08) * U);
  c.stroke();
  if (pale) {
    c.fillStyle = 'rgba(226,192,190,' + pale + ')';
    c.fillRect(px - 1, top - 3, W + 2, H + 4);
  }
}

// Clusters of blocks: [from, to, how many, tallest].
const QUARTERS = [[-27, -19, 15, 0.62], [-16.6, -11.4, 15, 0.72], [-9.6, -7.4, 5, 0.36], [9.6, 20.6, 30, 0.8], [23.4, 33, 24, 0.74], [35, 41.5, 14, 0.6]];
export function newBelgrade(p) {
  const rand = mulberry(57);
  for (const row of [0, 1])
    for (const [from, to, n, tall] of QUARTERS)
      for (let i = 0; i < n; i++) {
        const k = (i + rand() * 0.7) / n,
          middle = 1 - Math.abs(k * 2 - 1) * 0.55,
          slim = rand() < 0.45,
          w = slim ? 0.2 + rand() * 0.14 : 0.4 + rand() * 0.5,
          h = tall * middle * (slim ? 0.62 + rand() * 0.38 : 0.3 + rand() * 0.32);
        block(p, from + k * (to - from), 0.5 + (row ? 0 : 0.16), w, h, Math.floor(rand() * 4), rand, row ? 0 : 0.34);
      }
  // the slender glass tower at the confluence
  block(p, 17.2, 0.5, 0.3, 0.98, 4, rand);
  const { c, X, Y, U } = p;
  c.fillStyle = '#d8b4ac';
  c.fillRect(X(17.36), Y(1.68), 0.018 * U, 0.2 * U);
  c.fillStyle = '#d8604e';
  c.fillRect(X(17.36), Y(1.68), 0.018 * U, 0.04 * U);
}

function cottage(p, x, v, s, rand) {
  const { c, X, Y, U } = p,
    px = X(x),
    py = Y(v),
    w = s * U,
    h = w * 0.5;
  c.fillStyle = '#b39aa8';
  c.fillRect(px, py - h, w * 0.3, h);
  c.fillStyle = ['#fbeeda', '#f6dcc4', '#f2d3c0'][Math.floor(rand() * 3)];
  c.fillRect(px + w * 0.3, py - h, w * 0.7, h);
  c.fillStyle = 'rgba(96,80,110,0.8)';
  for (const u of [0.42, 0.62, 0.82]) c.fillRect(px + w * u, py - h * 0.68, w * 0.09, h * 0.34);
  c.fillStyle = ['#d98a72', '#c97864', '#e29a7e'][Math.floor(rand() * 3)];
  c.beginPath();
  c.moveTo(px + w * 0.24, py - h * 0.94);
  c.lineTo(px + w * 1.06, py - h * 0.94);
  c.lineTo(px + w * 0.9, py - h * 1.6);
  c.lineTo(px + w * 0.16, py - h * 1.6);
  c.fill();
  c.fillStyle = '#a8687a';
  c.beginPath();
  c.moveTo(px - w * 0.04, py - h * 0.94);
  c.lineTo(px + w * 0.3, py - h * 0.94);
  c.lineTo(px + w * 0.16, py - h * 1.6);
  c.fill();
  c.fillStyle = '#e9d0c0';
  c.fillRect(px + w * 0.66, py - h * 1.8, w * 0.08, h * 0.4);
}

function church(p, x, v, s) {
  const { c, X, Y, U } = p,
    k = s * U,
    px = X(x),
    py = Y(v);
  c.fillStyle = '#b8a0ae';
  c.fillRect(px - k * 0.3, py - k * 1.5, k * 0.16, k * 1.5);
  c.fillStyle = '#fff0dc';
  c.fillRect(px - k * 0.14, py - k * 1.5, k * 0.3, k * 1.5);
  c.fillRect(px, py - k * 0.75, k * 1.1, k * 0.75);
  c.fillStyle = '#c97864';
  c.beginPath();
  c.moveTo(px + k * 0.1, py - k * 0.72);
  c.lineTo(px + k * 1.18, py - k * 0.72);
  c.lineTo(px + k * 1.05, py - k * 1.08);
  c.lineTo(px + k * 0.16, py - k * 1.08);
  c.fill();
  c.fillStyle = '#6f8f92';
  c.beginPath();
  c.moveTo(px - k * 0.34, py - k * 1.5);
  c.quadraticCurveTo(px - k * 0.36, py - k * 1.85, px - k * 0.07, py - k * 2.0);
  c.lineTo(px - k * 0.07, py - k * 2.6);
  c.lineTo(px - k * 0.05, py - k * 2.0);
  c.quadraticCurveTo(px + k * 0.24, py - k * 1.85, px + k * 0.2, py - k * 1.5);
  c.fill();
  c.fillStyle = '#7c6478';
  for (const y of [1.25, 0.8]) c.fillRect(px - k * 0.02, py - k * y, k * 0.08, k * 0.22);
}

export function village(p, seed) {
  const rand = mulberry(seed),
    homes = [];
  for (const [x, v, n, spread] of [[-24, 1.0, 26, 1.8], [-18.6, 0.98, 24, 1.5], [-10, 1.02, 34, 1.7], [-5.6, 1.0, 34, 1.9], [0.6, 1.06, 40, 1.8], [8.6, 1.0, 26, 1.2], [21.8, 1.02, 34, 1.5], [33.8, 1.0, 30, 1.7]])
    for (let i = 0; i < n; i++) homes.push([x + (rand() + rand() - 1) * spread, v + (rand() - 0.45) * 0.2, 0.09 + rand() * 0.05]);
  homes.sort((a, b) => b[1] - a[1]);
  for (const [x, v, s] of homes) cottage(p, x, v, s, rand);
  for (const [x, v] of [[-23.6, 1.0], [-9.6, 1.0], [-5.2, 0.98], [1.0, 1.05], [21.9, 1.0], [34, 0.98]]) church(p, x, v, 0.085);
}

// Zemun: stepped rows of old houses and the Gardos Tower above them.
export function zemun(p) {
  const { c, X, Y, U } = p,
    rand = mulberry(83),
    x = -5.6,
    homes = [];
  c.fillStyle = '#7f9a72';
  c.beginPath();
  c.ellipse(X(x), Y(0.5), 1.9 * U, 0.62 * U, 0, Math.PI, 0);
  c.fill();
  for (let i = 0; i < 70; i++) {
    const u = (rand() * 2 - 1) * 1.7;
    homes.push([x + u, 0.52 + rand() * 0.46 * (1 - (u / 1.9) ** 2), 0.11 + rand() * 0.05]);
  }
  homes.sort((a, b) => b[1] - a[1]);
  for (const [u, v, s] of homes) cottage(p, u, v, s, rand);
  church(p, x + 0.8, 0.7, 0.11);
  // the tower: brick, square, with four corner turrets and a tall lantern
  const w = 0.12 * U,
    px = X(x - 0.25),
    py = Y(0.98);
  c.fillStyle = '#8f6478';
  c.fillRect(px - w, py - w * 2.4, w * 0.5, w * 2.4);
  c.fillStyle = '#d99078';
  c.fillRect(px - w * 0.5, py - w * 2.4, w * 1.4, w * 2.4);
  c.fillStyle = '#f7dcc0';
  for (const v of [0.8, 1.6, 2.4]) c.fillRect(px - w, py - w * v, w * 1.9, 1.6);
  c.fillStyle = '#5c4660';
  for (const v of [0.5, 1.3]) c.fillRect(px, py - w * (v + 0.5), w * 0.35, w * 0.5);
  for (const u of [-1, 0.6]) {
    c.fillStyle = '#d99078';
    c.fillRect(px + u * w, py - w * 2.9, w * 0.3, w * 0.5);
    c.fillStyle = '#8c5668';
    c.beginPath();
    c.moveTo(px + (u - 0.08) * w, py - w * 2.9);
    c.lineTo(px + (u + 0.38) * w, py - w * 2.9);
    c.lineTo(px + (u + 0.15) * w, py - w * 3.4);
    c.fill();
  }
  c.fillStyle = '#c67c6c';
  c.fillRect(px - w * 0.4, py - w * 3.5, w * 0.8, w * 1.1);
  c.fillStyle = '#8c5668';
  c.beginPath();
  c.moveTo(px - w * 0.55, py - w * 3.5);
  c.lineTo(px + w * 0.55, py - w * 3.5);
  c.lineTo(px, py - w * 4.6);
  c.fill();
}
