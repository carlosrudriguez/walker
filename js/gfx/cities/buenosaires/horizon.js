/**
 * The sky of a late-spring afternoon over Buenos Aires and the city in the
 * distance. paintSky() is the `backdrop` on the sky wall, with heaped summer
 * clouds; farCity() returns two sharper panels in front of it, where rows of
 * blocks fade into the haze round the dome of the Congreso, the lighthouse
 * tower of the Palacio Barolo and the stepped Kavanagh. Uses kit.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const LEFT = -31,
  WIDTH = 75,
  HIGH = 6.6,
  FOOT = 1.05,
  PX = 4096;

function cumulus(c, x, y, w, h, rand) {
  const puff = (px, py, r, tone, alpha) => {
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')');
    g.addColorStop(0.62, 'rgba(' + tone + ',' + alpha * 0.72 + ')');
    g.addColorStop(1, 'rgba(' + tone + ',0)');
    c.fillStyle = g;
    c.fillRect(px - r, py - r, 2 * r, 2 * r);
  };
  const heads = Array.from({ length: 5 }, (_, i) => [(i / 4 - 0.5) * 1.3 + (rand() - 0.5) * 0.2, 0.45 + rand() * 0.55, 0.15 + rand() * 0.14]);
  const lift = (k) => Math.max(0.12, ...heads.map(([m, t, s]) => t * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
  c.save();
  c.beginPath();
  c.rect(x - 2 * w, y - 3 * h, 4 * w, 3.08 * h);
  c.clip();
  // blue shade at the foot, cream light on the heads
  for (const [n, tone, low, high] of [[150, '186,206,234', 0, 0.5], [190, '236,242,252', 0.15, 0.85], [170, '255,253,246', 0.5, 1]])
    for (let i = 0; i < n; i++) {
      const k = rand() * 2 - 1,
        t = lift(k);
      puff(x + k * w, y - t * h * (low + rand() * (high - low)), h * (0.05 + 0.4 * t) * (0.7 + rand() * 0.5), tone, 0.26);
    }
  c.restore();
}

export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(909),
    g = c.createLinearGradient(0, sy(1.5), 0, sy(13));
  g.addColorStop(0, '#e2f0fa');
  g.addColorStop(0.16, '#c0e0f8');
  g.addColorStop(0.42, '#84c2f4');
  g.addColorStop(1, '#4298e6');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 130; i++) {
    const x = sx(-32 + rand() * 78),
      y = sy(4 + rand() * 7),
      l = unit * (0.8 + rand() * 2.4),
      s = c.createLinearGradient(x, 0, x + l, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, 'rgba(255,255,255,' + (0.03 + rand() * 0.1) + ')');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = s;
    c.fillRect(x, y, l, 1 + rand() * 3);
  }
  for (const [x, y, u, v] of [[3.6, 5.0, 1.5, 0.75], [9.9, 4.9, 1.9, 1.0], [-7.6, 5.1, 2.1, 1.0], [-14.6, 5.2, 2.5, 1.2], [22.5, 5.2, 2.0, 1.0], [28.6, 5.2, 2.6, 1.2], [-23, 5.6, 3, 1.2], [38, 5.6, 3, 1.2], [15.5, 7.3, 3, 1.2], [-2, 8, 3.2, 1.3], [24, 9, 3.4, 1.3], [6.5, 10.4, 3.4, 1.3], [-9, 11.2, 3.2, 1.3]]) cumulus(c, sx(x), sy(y), unit * u, unit * v, rand);
}

// Every layer mixes its colours towards the haze.
function brush(p, haze) {
  const tone = (c) => '#' + mix(c, '#b8d6f0', haze).getHexString();
  return {
    rect(x, y, w, h, c) {
      p.c.fillStyle = tone(c);
      p.c.fillRect(p.X(x), p.Y(y + h), w * p.U, h * p.U);
    },
    poly(points, c) {
      p.c.fillStyle = tone(c);
      p.c.beginPath();
      points.forEach(([x, y], i) => p.c[i ? 'lineTo' : 'moveTo'](p.X(x), p.Y(y)));
      p.c.fill();
    },
    disc(x, y, rx, ry, c, from = Math.PI, to = 2 * Math.PI) {
      p.c.fillStyle = tone(c);
      p.c.beginPath();
      p.c.ellipse(p.X(x), p.Y(y), rx * p.U, ry * p.U, 0, from, to);
      p.c.fill();
    },
  };
}

const WALLS = ['#e4d4bc', '#c89478', '#f0e6d6', '#b8a898', '#d8b898', '#a8b4c0', '#94603c'];
const shady = (c, k = 0.24) => '#' + mix(c, '#24304c', k).getHexString();

function block(ink, x, y, w, h, i, rand) {
  const wall = WALLS[Math.floor(rand() * WALLS.length)],
    glassy = i % 6 === 4;
  ink.rect(x, y, w, h, glassy ? '#7ca4c4' : wall);
  ink.rect(x + w * 0.8, y, w * 0.2, h, shady(glassy ? '#7ca4c4' : wall));
  const cols = Math.max(2, Math.round(w / 0.15)),
    rows = Math.floor(h / 0.2);
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k < cols; k++) {
      if (rand() < 0.08) continue;
      ink.rect(x + ((k + 0.2) / cols) * w * 0.8, y + h - 0.16 - j * 0.2, ((w * 0.8) / cols) * 0.6, 0.11, rand() < 0.2 ? '#f4e8d0' : '#54687e');
    }
    if (i % 3 === 0) ink.rect(x, y + h - 0.185 - j * 0.2, w * 0.8, 0.02, '#fff6e6');
  }
  ink.rect(x - 0.02, y + h, w + 0.04, 0.035, '#f8f0e0');
  if (i % 3 !== 1) {
    ink.rect(x + w * 0.2, y + h, w * 0.4, 0.17, wall);
    ink.rect(x + w * 0.64, y + h, 0.13, 0.13, '#94a0aa');
  }
  if (i % 4 === 1) {
    ink.rect(x + w * 0.5, y + h, 0.016, 0.4, '#5c6470');
    for (let k = 0; k < 3; k++) ink.rect(x + w * 0.5 - 0.06 + k * 0.012, y + h + 0.2 + k * 0.07, 0.13 - k * 0.024, 0.012, '#5c6470');
  }
}

function layer(p, { haze, y, h, seed, wide }) {
  const rand = mulberry(seed),
    ink = brush(p, haze);
  for (let x = LEFT - 1, i = 0; x < LEFT + WIDTH + 1; i++) {
    const w = wide * (0.6 + rand() * 0.8);
    block(ink, x, y, w, h * (0.6 + rand() * 0.75), i, rand);
    x += w + (rand() < 0.16 ? 0.16 : 0.01);
  }
}

function crowns(p, { haze, y, seed, n }) {
  const rand = mulberry(seed),
    { disc } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = LEFT + rand() * WIDTH,
      s = 0.24 + rand() * 0.2,
      tones = rand() < 0.45 ? ['#6c50b4', '#8c70d4', '#a890ec', '#c4b0fa'] : ['#3c7434', '#549040', '#74ac48', '#98c458'];
    for (let k = 0; k < 24; k++) {
      const a = rand() * 6.3,
        r = Math.sqrt(rand()) * s * (1 - k / 60);
      disc(x + r * Math.cos(a), y + s * 0.6 + r * 0.6 * Math.sin(a) + (k / 24) * s * 0.3, s * 0.36, s * 0.28, tones[Math.min(3, Math.floor(k / 6 + rand() * 0.8))], 0, 7);
    }
  }
}

// ---------- landmarks of the haze ----------
function congreso(ink, x, y) {
  ink.rect(x - 1.1, y, 2.2, 0.42, '#ece4d4');
  for (let i = 0; i < 14; i++) ink.rect(x - 1.04 + i * 0.152, y + 0.06, 0.07, 0.26, '#8494a8');
  ink.poly([[x - 0.42, y + 0.42], [x + 0.42, y + 0.42], [x, y + 0.62]], '#f8f0e0');
  ink.rect(x - 0.34, y + 0.56, 0.68, 0.34, '#e4dac8');
  for (let i = 0; i < 6; i++) ink.rect(x - 0.3 + i * 0.105, y + 0.6, 0.05, 0.24, '#7c8ca0');
  ink.disc(x, y + 0.9, 0.35, 0.6, '#4c9484');
  ink.disc(x + 0.1, y + 0.9, 0.24, 0.57, '#387868', -Math.PI / 2, 0);
  ink.rect(x - 0.075, y + 1.46, 0.15, 0.2, '#ece4d4');
  ink.disc(x, y + 1.66, 0.09, 0.12, '#4c9484');
  ink.rect(x - 0.008, y + 1.76, 0.016, 0.2, '#c8b070');
}
function barolo(ink, x, y) {
  ink.rect(x - 0.6, y, 1.2, 1.1, '#cbbca6');
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) ink.rect(x - 0.54 + i * 0.16, y + 0.1 + j * 0.2, 0.08, 0.13, '#64748a');
  ink.rect(x - 0.28, y + 1.1, 0.56, 0.62, '#d6c8b2');
  for (const u of [-0.2, -0.04, 0.12]) ink.rect(x + u, y + 1.2, 0.08, 0.42, '#6c7c90');
  for (const e of [-1, 1]) ink.disc(x + e * 0.5, y + 1.1, 0.12, 0.2, '#b0a08c');
  ink.rect(x - 0.19, y + 1.72, 0.38, 0.32, '#d6c8b2');
  ink.disc(x, y + 2.04, 0.19, 0.26, '#a89884');
  ink.rect(x - 0.06, y + 2.26, 0.12, 0.16, '#fff0c0');
  ink.disc(x, y + 2.42, 0.08, 0.1, '#8c7c6c');
}
function kavanagh(ink, x, y) {
  for (const [w, h] of [[1.3, 1.0], [0.96, 1.6], [0.64, 2.15], [0.36, 2.5]]) {
    ink.rect(x - w / 2, y, w, h, '#ded6ca');
    ink.rect(x + w * 0.22, y, w * 0.28, h, '#b4b0b0');
    ink.rect(x - w / 2 - 0.01, y + h, w + 0.02, 0.03, '#f8f2e6');
  }
  for (let j = 0; j < 12; j++) for (let i = 0; i < 7; i++) {
      const u = (i - 3) * 0.16;
      if (Math.abs(u) < 0.6 - Math.max(0, j * 0.19 - 0.8) * 0.36) ink.rect(x + u - 0.035, y + 0.1 + j * 0.19, 0.07, 0.1, '#6c7c90');
    }
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, 'rgba(208,228,246,' + alpha + ')');
    g.addColorStop(1, 'rgba(208,228,246,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), w, (y1 - y0) * U);
  };
  layer(p, { haze: 0.8, y: 0.8, h: 1.65, seed: 5, wide: 0.72 });
  const far = brush(p, 0.56);
  congreso(far, 3.9, 1.75);
  barolo(far, 9.0, 1.2);
  kavanagh(far, -9.3, 1.2);
  kavanagh(far, 27.5, 1.1);
  veil(1.0, 3.6, 0.5);
  layer(p, { haze: 0.64, y: 0.4, h: 1.4, seed: 11, wide: 0.8 });
  veil(0.7, 2.6, 0.46);
  layer(p, { haze: 0.46, y: -0.4, h: 1.55, seed: 17, wide: 0.9 });
  crowns(p, { haze: 0.4, y: 0.1, seed: 27, n: 90 });
  veil(-0.2, 1.7, 0.4);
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
