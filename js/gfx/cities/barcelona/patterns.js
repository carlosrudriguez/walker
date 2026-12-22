/**
 * Painters for the cells of ./faces.js, in the colours of the real buildings.
 * Each gets a canvas context moved to its cell and the cell's size in pixels.
 * Uses mulberry() from kit.js.
 */
import { mulberry } from '../../kit.js';

const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function disc(c, x, y, r, tone) {
  c.fillStyle = tone;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function poly(c, points, tone) {
  c.fillStyle = tone;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.fill();
}
const hsl = (h, s, l) => 'hsl(' + h + ' ' + s + '% ' + l + '%)';

// Casa Batlló: broken glass and glazed discs, blue and green over white below,
// warming to gold and orange beneath the roof.
export function batlloWall(c, w, h) {
  const rand = mulberry(43);
  c.fillStyle = '#a8c4c8';
  c.fillRect(0, 0, w, h);
  const s = 9;
  for (let y = 0; y < h; y += s)
    for (let x = 0; x < w; x += s) {
      const v = 1 - y / h,
        drift = Math.sin(x * 0.011 + y * 0.017) + Math.sin(x * 0.021 - y * 0.013),
        k = v + drift * 0.13 + (rand() - 0.5) * 0.5;
      const tone = k < 0.2 ? hsl(196 + rand() * 20, 48, 76 - rand() * 18) : k < 0.72 ? hsl(184 + rand() * 34, 56 + rand() * 20, 30 + rand() * 26) : k < 0.95 ? hsl(150 + rand() * 40, 42, 44 + rand() * 20) : hsl(34 + rand() * 16, 72, 58 + rand() * 16);
      c.fillStyle = tone;
      c.beginPath();
      for (let q = 0; q < 5; q++) c.lineTo(x + s / 2 + (s * 0.6 - 0.8) * Math.cos(q * 1.257 + rand()), y + s / 2 + (s * 0.6 - 0.8) * Math.sin(q * 1.257 + rand()));
      c.fill();
    }
  const glaze = [['#3a78b4', '#a8d4e8'], ['#d86a48', '#f6c49c'], ['#4c9a72', '#c4e4b4'], ['#e0b04a', '#fbe8ac'], ['#8a5a9c', '#dcb8e0'], ['#f4f0e0', '#c0d8dc']];
  for (let i = 0; i < 190; i++) {
    const [x, y, r, [dark, light]] = [rand() * w, rand() * h, 7 + rand() * 11, pick(glaze, rand)];
    disc(c, x + 1, y + 2, r, 'rgba(40,70,90,0.35)');
    disc(c, x, y, r, dark);
    disc(c, x, y, r * 0.66, light);
    disc(c, x, y, r * 0.34, dark);
    disc(c, x - r * 0.3, y - r * 0.35, r * 0.2, 'rgba(255,255,255,0.85)');
  }
}

// The dragon's back: overlapping scales that turn from green through blue and
// violet to rose and orange.
export function scales(c, w, h) {
  const rand = mulberry(7),
    s = 40;
  c.fillStyle = '#35506a';
  c.fillRect(0, 0, w, h);
  for (let j = 0, y = -s; y < h + s; j++, y += s * 0.52)
    for (let i = -1; i <= w / s + 1; i++) {
      const x = (i + (j % 2) / 2) * s,
        u = x / w + (rand() - 0.5) * 0.12,
        hue = 160 + 60 * Math.min(1, Math.max(0, u) / 0.45) + 165 * Math.max(0, Math.min(1, (u - 0.45) / 0.5)),
        light = 44 + rand() * 12,
        r = s * 0.56;
      const g = c.createRadialGradient(x, y, r * 0.15, x, y + r * 0.2, r);
      g.addColorStop(0, hsl(hue, 52, light - 14));
      g.addColorStop(0.72, hsl(hue, 52, light));
      g.addColorStop(1, hsl(hue + 14, 66, light + 20));
      disc(c, x, y + 3, r, 'rgba(22,34,58,0.55)');
      disc(c, x, y, r, g);
      c.strokeStyle = 'rgba(255,255,255,0.55)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(x, y, r * 0.86, 0.5, 1.7);
      c.stroke();
    }
}

// Casa Amatller: stencilled plaster, a red border of rosettes, and blue, white
// and crimson tiles on the stepped gable. The windows are modelled.
export function sgraffito(c, w, h) {
  const wall = h * 0.3; // the tiles above, the plaster below
  c.fillStyle = '#ecd2a4';
  c.fillRect(0, 0, w, h);
  const s = 40;
  for (let y = wall, j = 0; y < h + s; y += s / 2, j++)
    for (let x = (j % 2) * (s / 2); x < w + s; x += s) {
      c.strokeStyle = '#cf9f62';
      c.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + 0.785;
        c.beginPath();
        c.arc(x + Math.cos(a) * s * 0.17, y + Math.sin(a) * s * 0.17, s * 0.14, 0, 7);
        c.stroke();
      }
      disc(c, x, y, s * 0.09, '#c08a4c');
      disc(c, x, y, s * 0.045, '#fff4dc');
      disc(c, x + s / 2, y, s * 0.05, '#fff4dc');
    }
  // tiles, in steps that follow the gable
  const t = 14;
  for (let y = 0, j = 0; y < wall + 30; y += t, j++)
    for (let x = 0, i = 0; x < w; x += t, i++) {
      const k = Math.abs(x + t / 2 - w / 2) / (w / 2),
        step = Math.floor(k * 7) / 7,
        d = y - wall * 0.86 * step;
      let tone;
      if (d < 46) tone = (i + j) % 3 === 0 ? '#5c88b8' : (i + j) % 3 === 1 ? '#c8dce4' : '#8cb0cc';
      else if (d < 78) tone = (i + j) % 2 ? '#b8323c' : '#8c2430';
      else tone = (i % 2 === 0 && j % 2 === 0) ? '#b04a3c' : '#f4dcb0';
      if (y > wall - 6 && d >= 78) continue;
      c.fillStyle = tone;
      c.fillRect(x + 0.8, y + 0.8, t - 1.6, t - 1.6);
      if (d < 46 && (i * 3 + j) % 4 === 0) disc(c, x + t / 2, y + t / 2, 3.4, '#fffaf0');
    }
  // the border down both sides
  for (const x of [0, w - 34]) {
    c.fillStyle = '#a83844';
    c.fillRect(x, wall, 34, h);
    for (let y = wall + 6; y < h; y += 34) {
      c.fillStyle = '#f8e4d0';
      c.fillRect(x + 4, y, 26, 26);
      for (let k = 0; k < 4; k++) disc(c, x + 17 + 6.5 * Math.cos(k * 1.571 + 0.785), y + 13 + 6.5 * Math.sin(k * 1.571 + 0.785), 5, '#a83844');
      disc(c, x + 17, y + 13, 3, '#f8e4d0');
    }
  }
}

// Torre Glòries: small square panels, crimson at the foot, then rose and violet,
// blue and ice towards the dome, with dark windows scattered like pixels.
export function glories(c, w, h) {
  const rand = mulberry(142),
    n = 46,
    s = w / n,
    ramp = [[0, [214, 52, 40]], [0.2, [226, 74, 66]], [0.36, [206, 84, 128]], [0.5, [122, 92, 176]], [0.66, [64, 116, 202]], [0.84, [112, 172, 226]], [1, [226, 240, 250]]];
  const at = (k) => {
    for (let i = 1; i < ramp.length; i++)
      if (k <= ramp[i][0]) {
        const [a, p] = ramp[i - 1],
          [b, q] = ramp[i],
          m = Math.max(0, (k - a) / (b - a));
        return p.map((v, j) => v + (q[j] - v) * m);
      }
    return ramp[ramp.length - 1][1];
  };
  c.fillStyle = '#24304a';
  c.fillRect(0, 0, w, h);
  for (let j = 0; j * s < h; j++)
    for (let i = 0; i < n; i++) {
      const k = 1 - (j * s) / h + (rand() - 0.5) * 0.24,
        [r, g, b] = at(k),
        l = 0.84 + rand() * 0.34;
      c.fillStyle = 'rgb(' + [r, g, b].map((v) => Math.min(255, Math.round(v * l))) + ')';
      c.fillRect(i * s + 0.9, j * s + 1.6, s - 1.8, s - 3.2);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fillRect(i * s + 0.9, j * s + 1.6, s - 1.8, 2.4);
    }
  // windows in broken runs, some of them lit
  for (let j = 7; j * s < h - s; j += 2)
    for (let i = 0; i < n; i++) {
      if (rand() > 0.24) continue;
      const long = 1 + Math.floor(rand() * 2);
      c.fillStyle = pick(['#1c2a48', '#24365c', '#2c4674', '#1c2a48', '#ffe2a0'], rand);
      c.fillRect(i * s + 1, j * s + 1, s * long - 2, s * (rand() < 0.4 ? 2 : 1) - 2);
      c.fillStyle = 'rgba(190,220,250,0.4)';
      c.fillRect(i * s + 2, j * s + 2, s * long - 4, 3);
    }
  // the louvres of the glass dome
  for (let y = 0; y < s * 6; y += 5) {
    c.fillStyle = 'rgba(255,255,255,0.4)';
    c.fillRect(0, y, w, 1.8);
  }
}

// The hotel's mirror glass, sky above and sea below.
export function hotelGlass(c, w, h) {
  const rand = mulberry(26),
    g = c.createLinearGradient(0, 0, w * 0.25, h);
  g.addColorStop(0, '#e8f6fc');
  g.addColorStop(0.35, '#a8d4ec');
  g.addColorStop(0.7, '#6cacd4');
  g.addColorStop(1, '#3c80b0');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rows = 26,
    cols = 24;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [x, y, u, v] = [(i * w) / cols, (j * h) / rows, w / cols, h / rows];
      c.fillStyle = 'rgba(' + pick(['255,255,255', '28,78,124', '255,255,255', '180,226,244'], rand) + ',' + rand() * 0.36 + ')';
      c.fillRect(x, y, u, v);
      c.fillStyle = 'rgba(24,62,98,0.55)';
      c.fillRect(x, y + v - 9, u, 6);
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(x, y + v - 3, u, 3);
      c.fillRect(x, y, 1.6, v);
    }
  // clouds caught in the glass
  for (let i = 0; i < 26; i++) {
    const x = rand() * w,
      y = h * (0.12 + rand() * 0.34),
      r = 24 + rand() * 60,
      q = c.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,255,255,0.34)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = q;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}

// A Gothic window: two lancets and a rose of six petals in leaded glass.
export function tracery(c, w, h) {
  c.fillStyle = '#efe0c0';
  c.fillRect(0, 0, w, h);
  const glass = c.createLinearGradient(0, 0, 0, h);
  glass.addColorStop(0, '#5a7ca8');
  glass.addColorStop(1, '#22304c');
  const light = (x, y, u, v) => {
    c.fillStyle = glass;
    c.beginPath();
    c.moveTo(x, y + v);
    c.lineTo(x, y + u);
    c.quadraticCurveTo(x, y + u * 0.3, x + u / 2, y);
    c.quadraticCurveTo(x + u, y + u * 0.3, x + u, y + u);
    c.lineTo(x + u, y + v);
    c.fill();
  };
  const u = w * 0.36;
  for (const x of [w * 0.1, w * 0.54]) {
    light(x, h * 0.4, u, h * 0.57);
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 2; k++) {
        c.fillStyle = ['#c8483a', '#e4b444', '#4c94c0', '#5c9c6c', '#e4e4d4'][(i * 3 + k + (x > 100 ? 2 : 0)) % 5];
        c.globalAlpha = 0.55;
        c.fillRect(x + u * (0.12 + k * 0.42), h * (0.56 + i * 0.05), u * 0.34, h * 0.036);
        c.globalAlpha = 1;
      }
  }
  const [x, y, r] = [w / 2, h * 0.25, w * 0.27];
  for (let k = 0; k < 6; k++) disc(c, x + r * 0.62 * Math.cos(k * 1.047), y + r * 0.62 * Math.sin(k * 1.047), r * 0.27, ['#4870a0', '#b8443c'][k % 2]);
  disc(c, x, y, r * 0.25, '#e4b444');
  for (const s of [-1, 1]) disc(c, x + s * w * 0.27, h * 0.385, w * 0.055, '#2c3e5c');
}

// One face of an openwork spire: ribs, bars and pierced quatrefoils.
export function spireWork(c, w, h) {
  c.fillStyle = '#ecdcba';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(150,120,80,0.35)';
  c.fillRect(0, 0, w * 0.1, h);
  c.fillRect(w * 0.9, 0, w * 0.1, h);
  const n = 11;
  for (let j = 0; j < n; j++) {
    const y = ((j + 0.5) / n) * h,
      r = Math.min(w * 0.17, h / n / 4.2);
    c.fillStyle = 'rgba(150,120,80,0.6)';
    c.fillRect(0, y + (h / n) * 0.44, w, 5);
    for (let k = 0; k < 4; k++) disc(c, w / 2 + w * 0.14 * Math.cos(k * 1.571), y + r * 1.0 * Math.sin(k * 1.571), r * 1.05, '#4c6078');
    poly(c, [[w / 2 - r, y], [w / 2, y - r], [w / 2 + r, y], [w / 2, y + r]], '#4c6078');
    for (const s of [0.24, 0.76]) for (const d of [-0.3, 0.3]) disc(c, w * s, y + (d * h) / n, w * 0.05, '#64788c');
  }
}
