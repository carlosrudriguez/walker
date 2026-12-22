/**
 * Amsterdam's sky and the city in the distance. paintSky() is the `backdrop`
 * on the sky wall: a spring sky with flat-bottomed clouds. farCity() returns
 * two sharper panels in front of it: roofs and gables fading into the haze,
 * with the Oude Kerk, the Zuiderkerk, the palace dome, Saint Nicholas, the
 * Munttoren and a windmill among them. Uses kit.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const css = (c) => '#' + c.getHexString();
const LEFT = -31,
  WIDTH = 75,
  HIGH = 6.6,
  FOOT = 1.05, // the distant ground, above the streets in front
  PX = 4096;

// ---------- the sky ----------
function cloud(c, x, y, w, h, rand) {
  const puff = (px, py, r, tone, alpha) => {
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')');
    g.addColorStop(0.6, 'rgba(' + tone + ',' + alpha * 0.7 + ')');
    g.addColorStop(1, 'rgba(' + tone + ',0)');
    c.fillStyle = g;
    c.fillRect(px - r, py - r, 2 * r, 2 * r);
  };
  const humps = Array.from({ length: 4 }, () => [rand() * 1.3 - 0.65, 0.5 + rand() * 0.5, 0.16 + rand() * 0.2]);
  const lift = (k) => Math.max(0.1, ...humps.map(([m, t, s]) => t * Math.exp(-(((k - m) / s) ** 2)))) * Math.sqrt(Math.max(0, 1 - k * k));
  c.save();
  c.beginPath();
  c.rect(x - w * 1.5, y - h * 3, w * 3, h * 3 + h * 0.1);
  c.clip();
  for (const [n, tone, from, to] of [[150, '190,210,238', 0, 0.55], [230, '255,255,255', 0.2, 1]])
    for (let i = 0; i < n; i++) {
      const k = rand() * 2 - 1,
        t = lift(k);
      puff(x + k * w, y - t * h * (from + rand() * (to - from)), h * (0.05 + 0.44 * t), tone, 0.28);
    }
  c.restore();
    // the ends trail off into thin wisps
  for (let i = 0; i < 60; i++) {
    const k = rand() * 2.8 - 1.4,
      l = w * (0.12 + rand() * 0.3),
      g = c.createRadialGradient(0, 0, 0, 0, 0, l);
    g.addColorStop(0, 'rgba(255,255,255,0.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.save();
    c.translate(x + k * w, y - rand() * h * 0.2);
    c.scale(1, 0.05 + rand() * 0.06);
    c.fillStyle = g;
    c.fillRect(-l, -l, 2 * l, 2 * l);
    c.restore();
  }
}

export function paintSky(c, { w, h, sx, sy, unit }) {
  const rand = mulberry(61);
  const g = c.createLinearGradient(0, sy(1.5), 0, sy(13));
  g.addColorStop(0, '#dcecfb');
  g.addColorStop(0.16, '#c4e0fb');
  g.addColorStop(0.4, '#94c8f8');
  g.addColorStop(1, '#5ea8ee');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    const x = sx(-32 + rand() * 78),
      y = sy(3 + rand() * 7),
      l = unit * (0.8 + rand() * 3),
      s = c.createLinearGradient(x, 0, x + l, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, 'rgba(255,255,255,' + (0.04 + rand() * 0.12) + ')');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = s;
    c.fillRect(x, y, l, 1 + rand() * 3);
  }
  for (const [x, y, u, v] of [[-11.5, 5.5, 3.3, 1.1], [2.4, 5.55, 2.2, 0.95], [18.6, 5.1, 2.0, 0.55], [26.2, 5.6, 2.8, 1.1], [-3.4, 4.75, 1.7, 0.4], [-23, 5.8, 3, 1.1], [38, 5.8, 3, 1.1], [11.5, 7.4, 3, 1.1], [-6, 8, 3.4, 1.2], [21, 8.8, 3.4, 1.2], [3, 10.2, 3.6, 1.3], [15, 11.6, 3.2, 1.2]]) cloud(c, sx(x), sy(y), unit * u, unit * v, rand);
}

// ---------- the city ----------
// Every layer mixes its own colours towards the haze.
function brush(p, haze, air = '#b4cdec') {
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

const WALLS = ['#8a4a38', '#9c5a40', '#4a3e40', '#b07850', '#6c4038', '#c8a078'],
  ROOFS = ['#b8583c', '#48566c', '#c4664a', '#3c4a60', '#a44c38'];

function dwelling({ poly, rect }, x, y, w, h, i, rand) {
  const roof = ROOFS[Math.floor(rand() * ROOFS.length)],
    r = w * (0.4 + rand() * 0.25);
  if (i % 3 === 0) {
    // ridge along the street
    poly([[x - 0.03, y + h], [x + w + 0.03, y + h], [x + w - 0.1, y + h + r], [x + 0.1, y + h + r]], roof);
    poly([[x + w * 0.55, y + h], [x + w + 0.03, y + h], [x + w - 0.1, y + h + r], [x + w * 0.5, y + h + r]], css(mix(roof, '#20283a', 0.18)));
    for (const u of [0.3, 0.7]) rect(x + w * u - 0.05, y + h + r * 0.2, 0.1, 0.12, '#f4eadc');
  } else if (i % 3 === 1) {
    poly([[x, y + h], [x + w * 0.3, y + h + r * 0.75], [x + w * 0.34, y + h + r], [x + w * 0.66, y + h + r], [x + w * 0.7, y + h + r * 0.75], [x + w, y + h]], '#f0e2cc');
    poly([[x + 0.06, y + h], [x + w * 0.36, y + h + r * 0.72], [x + w * 0.64, y + h + r * 0.72], [x + w - 0.06, y + h]], WALLS[i % 6]);
  } else {
    for (let k = 0; k < 4; k++) rect(x + (k * w) / 8, y + h + (k * r) / 4, w - (k * w) / 4, r / 4 + 0.01, k % 2 ? WALLS[i % 6] : css(mix(WALLS[i % 6], '#ffffff', 0.12)));
  }
  rect(x, y, w, h, WALLS[i % 6]);
  rect(x + w * 0.86, y, w * 0.14, h, css(mix(WALLS[i % 6], '#181c28', 0.3)));
  rect(x - 0.02, y + h - 0.02, w + 0.04, 0.04, '#f4eadc');
  const cols = Math.max(2, Math.round(w / 0.2));
  for (let a = 0; a < 4; a++)
    for (let k = 0; k < cols; k++) {
      const u = x + ((k + 0.5) / cols) * w * 0.94,
        v = y + h - 0.24 - a * 0.26;
      if (v < y) continue;
      rect(u - 0.045, v, 0.09, 0.15, '#f8f0e4');
      rect(u - 0.032, v + 0.013, 0.064, 0.124, '#52637c');
      rect(u - 0.032, v + 0.07, 0.064, 0.01, '#f8f0e4');
    }
  const s = x + w * (0.15 + 0.6 * rand());
  rect(s, y + h + r * 0.5, 0.08, r * 0.5 + 0.12, '#a4503a');
  rect(s - 0.015, y + h + r + 0.1, 0.11, 0.03, '#e8d4bc');
}

function terrace(p, { haze, y, h, seed, wide = 0.75 }) {
  const rand = mulberry(seed),
    ink = brush(p, haze);
  for (let x = LEFT - 1, i = 0; x < LEFT + WIDTH + 1; i++) {
    const w = wide * (0.7 + rand() * 0.8);
    dwelling(ink, x, y, w, h * (0.72 + rand() * 0.45), i, rand);
    x += w + (rand() < 0.12 ? 0.25 : 0.02);
  }
}

function crowns(p, { haze, y, seed, n, size }) {
  const rand = mulberry(seed),
    { disc } = brush(p, haze);
  for (let i = 0; i < n; i++) {
    const x = LEFT + rand() * WIDTH,
      s = size * (0.7 + rand() * 0.6);
    for (let k = 0; k < 26; k++) {
      const v = k / 26,
        a = rand() * 6.3,
        r = Math.sqrt(rand()) * s;
      disc(x + r * Math.cos(a), y + s * 0.7 + r * 0.7 * Math.sin(a) + v * s * 0.12, s * 0.24, s * 0.2, ['#3c7030', '#4f8636', '#6ba23e', '#8cbc4c'][Math.min(3, Math.floor(v * 4 + rand() * 0.6))], 0, 7);
    }
  }
}

// ---------- landmarks; each stands on y at x, drawn at `s` ----------
const lit = (ink, x, y, w, h, c) => {
  ink.rect(x - w / 2, y, w, h, c);
  ink.rect(x + w * 0.16, y, w * 0.34, h, css(mix(c, '#1c2438', 0.22)));
};
function spire(ink, x, y, s, tiers, roof) {
  let v = y;
  for (const [w, h, c] of tiers) {
    lit(ink, x, v, w * s, h * s, c);
    if (w > 0.12) for (const u of w > 0.3 ? [-0.24, 0.1] : [-0.06]) ink.rect(x + u * w * s, v + h * s * 0.25, w * s * 0.16, h * s * 0.5, '#46546c');
    v += h * s;
    ink.rect(x - (w * s) / 2 - 0.02, v - 0.015, w * s + 0.04, 0.03, '#f4e8d4');
  }
  const [w, h, c] = roof;
  ink.poly([[x - (w * s) / 2, v], [x + (w * s) / 2, v], [x + 0.012, v + h * s], [x - 0.012, v + h * s]], c);
  ink.poly([[x + w * s * 0.1, v], [x + (w * s) / 2, v], [x + 0.012, v + h * s]], css(mix(c, '#18203a', 0.25)));
  ink.rect(x - 0.008, v + h * s, 0.016, 0.12 * s, '#e8c060');
}
function dome(ink, x, y, w, h, c, lantern = 0.3) {
  lit(ink, x, y, w, h * 0.4, '#d8c8b0');
  for (let k = 0; k < 5; k++) ink.rect(x + (k / 5 - 0.44) * w, y + h * 0.08, w * 0.08, h * 0.22, '#52637c');
  ink.disc(x, y + h * 0.4, w / 2, h * 0.5, c);
  ink.disc(x + w * 0.16, y + h * 0.4, w * 0.33, h * 0.48, css(mix(c, '#18203a', 0.2)), -Math.PI / 2, 0);
  lit(ink, x, y + h * 0.88, w * 0.2, lantern, '#e8dcc4');
  ink.disc(x, y + h * 0.88 + lantern, w * 0.13, w * 0.16, c);
  ink.rect(x - 0.008, y + h * 0.88 + lantern + w * 0.1, 0.016, 0.16, '#e8c060');
}
function windmill(ink, x, y, s) {
  ink.poly([[x - 0.3 * s, y], [x + 0.3 * s, y], [x + 0.17 * s, y + 0.95 * s], [x - 0.17 * s, y + 0.95 * s]], '#6c5c4c');
  ink.poly([[x + 0.04 * s, y], [x + 0.3 * s, y], [x + 0.17 * s, y + 0.95 * s], [x + 0.02 * s, y + 0.95 * s]], '#4c4440');
  ink.rect(x - 0.42 * s, y + 0.34 * s, 0.84 * s, 0.045 * s, '#f0e4d0');
  ink.disc(x, y + 0.94 * s, 0.19 * s, 0.17 * s, '#5a4238');
  for (let i = 0; i < 4; i++) {
    const a = 0.5 + (i * Math.PI) / 2,
      [u, v] = [Math.cos(a), Math.sin(a)],
      at = (r, o) => [x + (r * u - o * v) * s, y + s + (r * v + o * u) * s];
    ink.poly([at(0, -0.014), at(0.78, -0.014), at(0.78, 0.014), at(0, 0.014)], '#4c3c34');
    ink.poly([at(0.14, 0.014), at(0.76, 0.014), at(0.76, 0.13), at(0.14, 0.13)], '#f4ead8');
    for (let k = 1; k < 7; k++) ink.poly([at(0.14 + k * 0.09, 0.014), at(0.152 + k * 0.09, 0.014), at(0.152 + k * 0.09, 0.13), at(0.14 + k * 0.09, 0.13)], '#8c7460');
  }
}

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    p = { c, U, X: (x) => (x - from) * U, Y: (v) => h - (v + FOOT) * U };
  const veil = (y0, y1, alpha) => {
    const g = c.createLinearGradient(0, p.Y(y0), 0, p.Y(y1));
    g.addColorStop(0, 'rgba(204,224,246,' + alpha + ')');
    g.addColorStop(1, 'rgba(204,224,246,0)');
    c.fillStyle = g;
    c.fillRect(0, p.Y(y1), w, (y1 - y0) * U);
  };
  terrace(p, { haze: 0.72, y: 0.9, h: 1.35, seed: 5, wide: 0.9 });
  const far = brush(p, 0.62);
  spire(far, -10.4, 1.6, 1.0, [[0.42, 0.8, '#9c7058'], [0.3, 0.3, '#e0ccac']], [0.3, 0.85, '#48566c']); // the Oude Kerk
  spire(far, -20.5, 1.6, 0.9, [[0.42, 0.9, '#9c7058'], [0.26, 0.3, '#e0ccac'], [0.18, 0.2, '#e0ccac']], [0.2, 0.6, '#48566c']);
  dome(far, -1.7, 1.9, 0.62, 0.72, '#5c8478', 0.26);
  spire(far, 3.7, 1.6, 0.9, [[0.4, 0.7, '#a87c60'], [0.3, 0.3, '#ecdcbe'], [0.2, 0.26, '#ecdcbe']], [0.22, 0.55, '#5a6a80']); // the Zuiderkerk
  dome(far, 12.6, 1.85, 0.95, 1.0, '#5c8478', 0.3); // the palace on the Dam
  for (const s of [-1, 1]) spire(far, 16.4 + s * 0.62, 1.7, 0.75, [[0.34, 0.8, '#a87c60'], [0.24, 0.2, '#ecdcbe']], [0.26, 0.4, '#48566c']);
  dome(far, 16.4, 1.75, 0.74, 0.95, '#48566c', 0.24); // Saint Nicholas
  windmill(far, 21.8, 1.75, 0.95);
  spire(far, 27.4, 1.6, 0.95, [[0.46, 0.5, '#a87c60'], [0.32, 0.36, '#ecdcbe'], [0.2, 0.2, '#ecdcbe']], [0.2, 0.42, '#5a6a80']); // the Munttoren
  dome(far, 34.5, 1.8, 0.8, 0.85, '#5c8478', 0.28);
  veil(1.2, 3.0, 0.55);
  terrace(p, { haze: 0.56, y: 0.6, h: 1.25, seed: 11, wide: 0.8 });
  crowns(p, { haze: 0.58, y: 1.5, seed: 21, n: 30, size: 0.4 });
  veil(0.9, 2.4, 0.5);
  terrace(p, { haze: 0.42, y: -0.1, h: 1.3, seed: 17, wide: 0.86 });
  crowns(p, { haze: 0.4, y: 0.9, seed: 27, n: 34, size: 0.42 });
  veil(0.0, 1.7, 0.42);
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
