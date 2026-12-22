/**
 * Lima's sky and what lies in the haze below it. paintDusk() is the `backdrop` on
 * the sky wall: a mauve evening with drifts of stratus and a dim sun low over the
 * ocean. farCity() returns two sharper panels in front of it: the towers round
 * the bay and the islands on the left, and on the right the bare foothills of the
 * Andes with the lights of the outer districts. Uses kit.js.
 */
import { THREE, canvasTex, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';

const css = (c) => '#' + c.getHexString();
const SUN = [-14.5, 5.0]; // on the wall, over the sea

// ---------- the sky ----------
function streak(c, x, y, rw, rh, rgb, a) {
  c.save();
  c.translate(x, y);
  c.scale(1, rh / rw);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rw);
  g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
  g.addColorStop(0.6, 'rgba(' + rgb + ',' + a * 0.45 + ')');
  g.addColorStop(1, 'rgba(' + rgb + ',0)');
  c.fillStyle = g;
  c.fillRect(-rw, -rw, 2 * rw, 2 * rw);
  c.restore();
}

export function paintDusk(c, { w, h, sx, sy, unit: u }) {
  const rand = mulberry(1010);
  let g = c.createLinearGradient(0, sy(1), 0, sy(12));
  for (const [k, tone] of [[0, '#dcc6c0'], [0.22, '#cdb6bc'], [0.45, '#a99bb2'], [0.75, '#857da0'], [1, '#6f6988']]) g.addColorStop(k, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const [x, y] = [sx(SUN[0]), sy(SUN[1])];
  // the last of the light behind the fog
  g = c.createRadialGradient(x, y, 0, x, y, u * 19);
  for (const [k, tone] of [[0, 'rgba(255,220,178,0.95)'], [0.16, 'rgba(255,202,164,0.6)'], [0.5, 'rgba(236,184,176,0.24)'], [1, 'rgba(226,190,190,0)']]) g.addColorStop(k, tone);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // high stratus, lit from below on the side of the sun
  for (let i = 0; i < 150; i++) {
    const px = rand() * w,
      near = Math.max(0, 1 - Math.abs(px - x) / (u * 20)),
      light = rand() > 0.45;
    streak(c, px, sy(4.6 + rand() * 10), u * (3 + rand() * 9), u * (0.12 + rand() * 0.4), light ? (near > 0.35 ? '255,214,186' : '226,210,218') : '92,82,120', (light ? 0.14 : 0.1) + rand() * 0.16);
  }
  g = c.createRadialGradient(x, y, 0, x, y, u * 0.62);
  for (const [k, tone] of [[0, 'rgba(255,250,232,1)'], [0.82, 'rgba(255,238,206,0.96)'], [0.92, 'rgba(255,232,196,0.5)'], [1, 'rgba(255,232,196,0)']]) g.addColorStop(k, tone);
  c.fillStyle = g;
  c.fillRect(x - u, y - u, 2 * u, 2 * u);
  for (let i = 0; i < 9; i++) streak(c, x + (rand() - 0.5) * u * 5, y - (rand() - 0.55) * u * 1.3, u * (1.4 + rand() * 2.6), u * (0.05 + rand() * 0.1), '196,170,186', 0.5 + rand() * 0.3);
}

// ---------- the distance ----------
const LEFT = -36,
  WIDTH = 85,
  HIGH = 6.4,
  PX = 4096;

const range = (seed, base, swing) => (x) => base + swing * (0.55 * Math.sin(x * 0.19 + seed) + 0.3 * Math.sin(x * 0.47 + seed * 2.1) + 0.15 * Math.sin(x * 1.1 + seed * 3.7) + 0.05 * Math.sin(x * 2.9 + seed));

function paint(c, w, h, from) {
  const U = w / (WIDTH / 2),
    X = (x) => (x - from) * U,
    Y = (v) => h - v * U;
  const veil = (y0, y1, rgb, a) => {
    const g = c.createLinearGradient(0, Y(y0), 0, Y(y1));
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.globalCompositeOperation = 'source-atop';
    c.fillRect(0, Y(y1), w, (y1 - y0) * U);
    c.globalCompositeOperation = 'source-over';
  };
  // bare hills with folds down their sides
  const ridge = (f, tone, shade, seed, x0, x1) => {
    const rand = mulberry(seed),
      up = (x) => f(x) * Math.min(1, Math.max(0, (x - x0) / 7)) * Math.min(1, Math.max(0.3, (x1 - x) / 6));
    c.save();
    c.beginPath();
    c.moveTo(X(x0), Y(0));
    for (let x = x0; x <= x1; x += 0.08) c.lineTo(X(x), Y(up(x) + 0.03 * Math.sin(x * 7 + seed)));
    c.lineTo(X(x1), Y(0));
    c.closePath();
    c.fillStyle = tone;
    c.fill();
    c.clip();
    for (let i = 0; i < 260; i++) {
      const x = x0 + rand() * (x1 - x0),
        t = up(x),
        s = rand() < 0.5 ? -1 : 1;
      c.fillStyle = shade;
      c.globalAlpha = 0.05 + rand() * 0.09;
      c.beginPath();
      c.moveTo(X(x), Y(t * (0.7 + rand() * 0.32)));
      c.lineTo(X(x + s * (0.9 + rand() * 1.8)), Y(t * 0.1));
      c.lineTo(X(x + s * 0.3), Y(t * 0.1));
      c.fill();
    }
    c.restore();
    return up;
  };
  const lights = (up, seed, n, x0, x1, cap) => {
    const rand = mulberry(seed);
    for (let i = 0; i < n; i++) {
      const x = x0 + rand() * (x1 - x0),
        t = up(x),
        y = 0.8 + rand() * (Math.min(cap, t * 0.84) - 0.8);
      if (y < 0.8 || y > t - 0.1) continue;
      // a small house with its window
      c.fillStyle = css(mix(['#b88f86', '#c0a08c', '#9c8ca4', '#b89a94'][i % 4], '#8f839c', 0.45));
      c.fillRect(X(x), Y(y + 0.05), 0.1 * U, 0.07 * U);
      if (rand() < 0.62) {
        c.fillStyle = rand() < 0.86 ? 'rgba(255,214,150,' + (0.55 + rand() * 0.45) + ')' : 'rgba(226,236,255,0.8)';
        c.fillRect(X(x + 0.03), Y(y + 0.03), 0.028 * U, 0.03 * U);
      }
    }
  };
  // islands out at sea
  for (const [x, wide, tall] of [[-23.5, 4.4, 0.42], [-17.6, 1.4, 0.2]]) {
    c.fillStyle = '#a596ab';
    c.beginPath();
    c.moveTo(X(x - wide / 2), Y(2.3));
    for (let k = 0; k <= 30; k++) c.lineTo(X(x + (k / 30 - 0.5) * wide), Y(2.3 + tall * Math.pow(Math.sin((k / 30) * Math.PI), 0.7) * (0.8 + 0.2 * Math.sin(k * 1.3))));
    c.fill();
  }
  ridge(range(1.2, 4.35, 1.05), '#a093ac', '#877a98', 3, 1, 60);
  veil(1.5, 5.2, '196,178,190', 0.62);
  const mid = ridge(range(3.9, 3.35, 0.95), '#95869f', '#776a88', 7, -3, 60);
  lights(mid, 11, 900, -2, 49, 2.9);
  veil(0.8, 3.9, '194,174,184', 0.55);
  // towers of San Isidro and round the bay
  const rand = mulberry(77);
  for (let x = -14; x < 9; ) {
    const bw = 0.32 + rand() * 0.42,
      bh = 1.7 + rand() * rand() * 2.0 + 1.0 * Math.exp(-(((x + 3) / 5) ** 2)),
      tone = mix(pick4(rand), '#9a8da6', 0.6);
    c.fillStyle = css(tone);
    c.fillRect(X(x), Y(0.8 + bh), bw * U, bh * U);
    c.fillStyle = css(mix(tone, '#4c4668', 0.22));
    c.fillRect(X(x + bw * 0.74), Y(0.8 + bh), bw * 0.26 * U, bh * U);
    c.fillStyle = css(mix(tone, '#ffffff', 0.2));
    c.fillRect(X(x - 0.01), Y(0.83 + bh), (bw + 0.02) * U, 0.03 * U);
    if (rand() < 0.3) c.fillRect(X(x + bw * 0.4), Y(1.1 + bh), 0.02 * U, 0.3 * U);
    for (let v = 1.0; v < bh + 0.68; v += 0.115)
      for (let k = 0.05; k < bw - 0.05; k += 0.085) {
        c.fillStyle = rand() < 0.34 ? 'rgba(255,212,146,' + (0.5 + rand() * 0.5) + ')' : 'rgba(84,76,112,0.32)';
        c.fillRect(X(x + k), Y(v + 0.06), 0.046 * U, 0.06 * U);
      }
    x += bw + (rand() < 0.3 ? 0.4 : 0.05);
  }
  veil(0.8, 3.4, '200,180,188', 0.5);
  const near = ridge(range(0.4, 2.35, 0.62), '#87768e', '#6c5d78', 13, 8, 60);
  lights(near, 23, 1500, 9, 49, 2.6);
  veil(0.4, 2.6, '190,168,180', 0.5);
}
const pick4 = (rand) => ['#c8c0cc', '#a8a4bc', '#d4c0bc', '#b0a0b0'][Math.floor(rand() * 4)];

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
