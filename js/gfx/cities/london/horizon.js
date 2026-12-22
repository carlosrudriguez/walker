/**
 * London in the distance: farCity() returns two sharp transparent panels that
 * stand before the sky wall. Layers of chimneyed roofs fade into the haze, with
 * Wren's steeples, the Albert Hall, a power station with four chimneys, a
 * gasholder, the wooded heights to the north, and Canary Wharf far down the
 * river, whose red light blinks. Uses kit.js and ../shared/shapes.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const css = (c) => '#' + c.getHexString();
const LEFT = -34,
  WIDTH = 81,
  HIGH = 5.6,
  FOOT = 0.6,
  PX = 4096,
  AIR = '#b9c4cc';
const WALLS = ['#a08a66', '#8c5242', '#cfcabc', '#7a5a4a', '#b09a74', '#96604c'],
  GOLDEN = '#ffd890';

// Every layer mixes its own colours towards the haze.
function brush(p, haze) {
  const tone = (c, k = haze) => css(mix(c, AIR, k));
  const poly = (points, c, k) => {
    p.c.fillStyle = tone(c, k);
    p.c.beginPath();
    points.forEach(([x, y], i) => (i ? p.c.lineTo(p.X(x), p.Y(y)) : p.c.moveTo(p.X(x), p.Y(y))));
    p.c.fill();
  };
  const rect = (x, y, w, h, c, k) => {
    p.c.fillStyle = tone(c, k);
    p.c.fillRect(p.X(x), p.Y(y + h), w * p.U, h * p.U);
  };
  const oval = (x, y, rx, ry, c, from = Math.PI, to = 2 * Math.PI) => {
    p.c.fillStyle = tone(c);
    p.c.beginPath();
    p.c.ellipse(p.X(x), p.Y(y), rx * p.U, ry * p.U, 0, from, to);
    p.c.fill();
  };
  const line = (points, c, wide) => {
    p.c.strokeStyle = tone(c);
    p.c.lineWidth = wide * p.U;
    p.c.beginPath();
    points.forEach(([x, y], i) => (i ? p.c.lineTo(p.X(x), p.Y(y)) : p.c.moveTo(p.X(x), p.Y(y))));
    p.c.stroke();
  };
  // a block lit from the left, its right third in shade
  const lit = (x, y, w, h, c) => {
    rect(x - w / 2, y, w, h, c);
    rect(x + w * 0.17, y, w * 0.33, h, css(mix(c, '#27303c', 0.24)));
  };
  return { poly, rect, oval, line, lit, haze };
}

function dwelling(ink, x, y, w, h, i, rand) {
  const wall = WALLS[Math.floor(rand() * WALLS.length)],
    r = w * (0.26 + rand() * 0.14);
  ink.poly([[x - 0.02, y + h], [x + w + 0.02, y + h], [x + w - 0.05, y + h + r], [x + 0.05, y + h + r]], '#5b6672');
  ink.poly([[x + w * 0.6, y + h], [x + w + 0.02, y + h], [x + w - 0.05, y + h + r], [x + w * 0.56, y + h + r]], '#48525e');
  if (i % 2) for (const u of [0.28, 0.66]) {
    ink.rect(x + w * u - 0.05, y + h + r * 0.16, 0.1, 0.13, '#eee8da');
    ink.rect(x + w * u - 0.03, y + h + r * 0.16 + 0.02, 0.06, 0.09, rand() < 0.5 ? GOLDEN : '#4c5a68', rand() < 0.5 ? ink.haze * 0.5 : ink.haze);
  }
  ink.rect(x, y, w, h, wall);
  ink.rect(x + w * 0.88, y, w * 0.12, h, css(mix(wall, '#1f2630', 0.24)));
  ink.rect(x - 0.02, y + h - 0.02, w + 0.04, 0.045, '#efe9dc');
  const n = Math.max(2, Math.round(w / 0.24));
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < n; k++) {
      const u = x + ((k + 0.5) / n) * w * 0.92,
        v = y + h - 0.26 - a * 0.3;
      if (v < y) continue;
      const on = rand() < 0.32;
      ink.rect(u - 0.052, v - 0.008, 0.104, 0.186, '#efe9dc');
      ink.rect(u - 0.038, v + 0.006, 0.076, 0.158, on ? GOLDEN : '#4c5a68', on ? ink.haze * 0.55 : ink.haze);
      ink.rect(u - 0.038, v + 0.08, 0.076, 0.012, '#efe9dc');
    }
  // the stack and its pots
  const s = x + w - 0.09;
  ink.rect(s, y + h, 0.16, r + 0.16, wall);
  ink.rect(s - 0.02, y + h + r + 0.13, 0.2, 0.035, '#e4ddce');
  for (let k = 0; k < 4; k++) ink.rect(s + 0.005 + k * 0.042, y + h + r + 0.165, 0.026, 0.07 + (k % 2) * 0.02, '#b8623f');
}

function terrace(p, { haze, y, h, seed, wide }) {
  const rand = mulberry(seed),
    ink = brush(p, haze);
  for (let x = LEFT - 1, i = 0; x < LEFT + WIDTH + 1; ) {
    // terraces share a height and a width for a few doors, then change
    const run = 3 + Math.floor(rand() * 4),
      w = wide * (0.8 + rand() * 0.4),
      tall = h * (0.78 + rand() * 0.4);
    for (let k = 0; k < run; k++, i++) {
      dwelling(ink, x, y, w, tall, i, rand);
      x += w;
    }
    x += rand() * 0.3;
  }
}

function crowns(p, { haze, y, seed, n, size, spread = [LEFT, LEFT + WIDTH] }) {
  const rand = mulberry(seed),
    { oval } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = spread[0] + rand() * (spread[1] - spread[0]),
      s = size * (0.7 + rand() * 0.6);
    for (let k = 0; k < 26; k++) {
      const v = k / 26,
        a = rand() * 6.3,
        r = Math.sqrt(rand()) * s;
      oval(x + r * Math.cos(a), y + s * 0.7 + r * 0.7 * Math.sin(a) + v * s * 0.12, s * 0.24, s * 0.2, ['#3f5f3c', '#527446', '#688a52', '#86a466'][Math.min(3, Math.floor(v * 4 + rand() * 0.6))], 0, 7);
    }
  }
}

// ---------- landmarks; each stands on y at x ----------
function steeple(ink, x, y, s, tiers, tip) {
  let v = y;
  for (const [w, h] of tiers) {
    ink.lit(x, v, w * s, h * s, '#d9d4c6');
    for (const u of w > 0.28 ? [-0.22, 0.08] : [-0.06]) ink.rect(x + u * w * s, v + h * s * 0.24, w * s * 0.15, h * s * 0.5, '#55616e');
    v += h * s;
    ink.rect(x - (w * s) / 2 - 0.02, v - 0.015, w * s + 0.04, 0.03, '#f0ece0');
  }
  const [w, h] = tip;
  ink.poly([[x - (w * s) / 2, v], [x + (w * s) / 2, v], [x + 0.008, v + h * s], [x - 0.008, v + h * s]], '#c9c5b8');
  ink.poly([[x + w * s * 0.08, v], [x + (w * s) / 2, v], [x + 0.008, v + h * s]], '#8d8f8e');
  ink.rect(x - 0.007, v + h * s, 0.014, 0.12 * s, '#e0b850');
}
function powerStation(ink, x, y) {
  ink.lit(x, y, 1.9, 0.62, '#8f5a44');
  for (let i = 0; i < 11; i++) ink.rect(x - 0.86 + i * 0.165, y + 0.12, 0.05, 0.36, '#5d4a48');
  for (const e of [-1, 1]) {
    ink.lit(x + e * 0.83, y, 0.42, 0.98, '#9c644c');
    ink.lit(x + e * 0.83, y + 0.98, 0.3, 0.1, '#a87058');
    for (const u of [-0.11, 0.11]) {
      const f = x + e * 0.83 + u;
      ink.poly([[f - 0.06, y + 1.08], [f + 0.06, y + 1.08], [f + 0.042, y + 2.0], [f - 0.042, y + 2.0]], '#ece6da');
      ink.poly([[f + 0.015, y + 1.08], [f + 0.06, y + 1.08], [f + 0.042, y + 2.0], [f + 0.012, y + 2.0]], '#a9a8a4');
      ink.rect(f - 0.05, y + 1.94, 0.1, 0.03, '#c9c4b8');
    }
  }
}
function albertHall(ink, x, y) {
  ink.lit(x, y, 1.7, 0.62, '#a8604a');
  for (let i = 0; i < 12; i++) ink.rect(x - 0.78 + i * 0.137, y + 0.14, 0.06, 0.3, i % 3 ? '#5f5452' : GOLDEN);
  ink.rect(x - 0.88, y + 0.5, 1.76, 0.07, '#ead8b4');
  ink.rect(x - 0.86, y + 0.62, 1.72, 0.04, '#ead8b4');
  ink.oval(x, y + 0.66, 0.78, 0.38, '#7f8f98');
  ink.oval(x + 0.2, y + 0.66, 0.58, 0.37, '#66767f', -Math.PI / 2, 0);
  for (let i = -3; i <= 3; i++) ink.line([[x + i * 0.22, y + 0.67], [x + i * 0.13, y + 0.67 + 0.36 * Math.sqrt(1 - (i / 4) ** 2)], [x, y + 1.05]], '#b4c0c6', 0.012);
  ink.lit(x, y + 1.02, 0.14, 0.1, '#c4ccd0');
}
function gasholder(ink, x, y) {
  for (let i = 0; i <= 8; i++) {
    const u = x + 0.62 * Math.sin((i / 8 - 0.5) * Math.PI);
    ink.line([[u, y], [u, y + 1.12]], '#6f7f86', 0.026);
  }
  for (const v of [0.36, 0.74, 1.1]) ink.line([[x - 0.62, y + v], [x + 0.62, y + v]], '#6f7f86', 0.022);
  ink.lit(x, y, 1.12, 0.42, '#8fa0a6');
}
function canaryWharf(ink, x, y) {
  const glass = (u, w, h, c) => {
    ink.lit(x + u, y, w, h, c);
    for (let v = 0.12; v < h - 0.06; v += 0.075) ink.rect(x + u - w / 2 + 0.02, y + v, w - 0.04, 0.02, '#e2eaee');
    for (let k = 0; k < h * 14; k++) ink.rect(x + u - w * 0.44 + ((k * 0.37) % 1) * w * 0.8, y + 0.12 + ((k * 0.61) % 1) * (h - 0.25), 0.045, 0.03, GOLDEN, 0.2);
  };
  for (const [u, w, h, c] of [[-1.5, 0.42, 1.25, '#7d92a2'], [-0.92, 0.36, 1.5, '#6d8496'], [0.98, 0.42, 1.62, '#6d8496'], [1.52, 0.4, 1.2, '#8799a6'], [0.52, 0.34, 1.35, '#8799a6'], [-0.46, 0.32, 1.22, '#8a9ca8'], [2.02, 0.34, 0.98, '#7d92a2']]) glass(u, w, h, c);
  glass(0, 0.52, 1.92, '#73889a');
  ink.poly([[x - 0.26, y + 1.92], [x + 0.26, y + 1.92], [x, y + 2.24]], '#8da0ae');
  ink.poly([[x + 0.03, y + 1.92], [x + 0.26, y + 1.92], [x, y + 2.24]], '#62788a');
}

const WHARF = [11.7, 1.5];
function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, 'rgba(200,209,215,' + alpha + ')');
    g.addColorStop(1, 'rgba(200,209,215,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), w, (y1 - y0) * U);
  };
  // the northern heights, then the river plain
  const hills = brush(p, 0.78),
    ridge = [[LEFT - 1, 0]];
  for (let i = 0; i <= 90; i++) {
    const x = LEFT - 1 + (i / 90) * (WIDTH + 2);
    ridge.push([x, 1.75 + 0.42 * Math.sin(x * 0.17 + 1) + 0.16 * Math.sin(x * 0.61) + 0.05 * Math.sin(x * 2.3)]);
  }
  hills.poly([...ridge, [LEFT + WIDTH + 1, 0]], '#5f7a62');
  crowns(p, { haze: 0.74, y: 1.55, seed: 5, n: 70, size: 0.3 });
  veil(1.0, 2.5, 0.6);
  const far = brush(p, 0.6);
  canaryWharf(far, ...WHARF);
  powerStation(far, -13.6, 1.35);
  albertHall(far, 3.4, 1.55);
  gasholder(far, 24.6, 1.4);
  gasholder(far, 26.1, 1.35);
  terrace(p, { haze: 0.66, y: 0.7, h: 1.1, seed: 3, wide: 0.62 });
  steeple(far, -7.2, 1.3, 1, [[0.4, 0.75], [0.3, 0.3], [0.2, 0.24]], [0.2, 0.7]);
  steeple(far, -21.4, 1.3, 1.05, [[0.42, 0.8], [0.28, 0.3]], [0.28, 0.95]);
  steeple(far, 0.2, 1.4, 0.95, [[0.4, 0.8], [0.28, 0.3], [0.18, 0.22]], [0.18, 0.55]);
  steeple(far, 17.9, 1.3, 1, [[0.38, 0.72], [0.28, 0.26], [0.2, 0.26], [0.12, 0.18]], [0.12, 0.4]);
  steeple(far, 29.6, 1.3, 1.05, [[0.4, 0.8], [0.26, 0.34]], [0.26, 0.85]);
  steeple(far, 38.4, 1.3, 1, [[0.4, 0.75], [0.3, 0.3], [0.2, 0.24]], [0.2, 0.7]);
  veil(0.8, 2.6, 0.5);
  terrace(p, { haze: 0.5, y: 0.35, h: 1.05, seed: 11, wide: 0.72 });
  crowns(p, { haze: 0.52, y: 1.25, seed: 21, n: 34, size: 0.34 });
  veil(0.6, 2.0, 0.42);
  terrace(p, { haze: 0.36, y: -0.4, h: 1.25, seed: 17, wide: 0.8 });
  crowns(p, { haze: 0.38, y: 0.62, seed: 27, n: 30, size: 0.36 });
  veil(-0.2, 1.4, 0.36);
}

/** The panels, and the red light on Canary Wharf: `blink(t)` makes it pulse. */
export function farCity(z) {
  const w = WIDTH / 2;
  const panels = [0, 1].map((i) => {
    const map = canvasTex(PX, Math.round((PX / w) * HIGH), (c, cw, ch) => paint(c, cw, ch, LEFT + i * w));
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, HIGH), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, toneMapped: false }));
    panel.position.set(LEFT + (i + 0.5) * w, HIGH / 2, z);
    panel.renderOrder = -1;
    return panel;
  });
  const light = new THREE.Mesh(new THREE.CircleGeometry(0.05, 10), new THREE.MeshBasicMaterial({ color: '#ff4a3c', transparent: true, fog: false, toneMapped: false }));
  light.position.set(WHARF[0], WHARF[1] + 2.28 + FOOT, z + 0.03);
  return { panels: [...panels, light], blink: (t) => (light.material.opacity = 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.4)) ** 2) };
}
