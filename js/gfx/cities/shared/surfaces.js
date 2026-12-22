/**
 * Painters for the surfaces of the 3D skylines: masonry with moss and cracks,
 * clay tiles, marble courses, copper sheets, board-marked concrete, plaster,
 * foliage, hand-laid brick, staggered slates and worn setts. Each paints a pale
 * tile that repeats without a seam and multiplies the vertex colours, so the
 * palettes stay in the models. ./skins.js turns them into materials.
 */
import { mulberry } from '../../kit.js';

export const grey = (v, a = 1) => 'rgba(' + Math.round(255 * v) + ',' + Math.round(252 * v) + ',' + Math.round(246 * v) + ',' + a + ')';

// Soft blotches; they are drawn twice near the edges so that the skin tiles.
export function blotches(c, w, h, rand, n, tone, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = rand() * w,
      y = rand() * h,
      r = r0 + rand() * (r1 - r0);
    for (const u of [x - w, x, x + w])
      for (const v of [y - h, y, y + h]) {
        if (u + r < 0 || u - r > w || v + r < 0 || v - r > h) continue;
        const g = c.createRadialGradient(u, v, 0, u, v, r);
        g.addColorStop(0, tone);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(u - r, v - r, 2 * r, 2 * r);
      }
  }
}

export function ashlar(c, w, h) {
  const rand = mulberry(5),
    rows = 64,
    dy = h / rows;
  c.fillStyle = '#9a8c80';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    let x = -rand() * 30;
    const end = x + w;
    while (x < end - 1) {
      let l = 16 + rand() * 34;
      if (end - x - l < 14) l = end - x;
      const v = 0.8 + rand() * 0.2,
        warm = rand();
      for (const u of [x, x + w]) {
        c.fillStyle = warm < 0.12 ? '#dcc0a4' : warm > 0.9 ? '#c3c2bd' : grey(v);
        c.beginPath();
        c.roundRect(u + 1, i * dy + 1, l - 2, dy - 2, 3);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(u + 3, i * dy + 1.4, l - 6, 1.6);
        c.fillStyle = 'rgba(70,52,44,0.28)';
        c.fillRect(u + 2, (i + 1) * dy - 3.4, l - 4, 2);
        if (warm > 0.3 && warm < 0.42) {
          c.fillStyle = 'rgba(80,62,52,0.35)';
          c.fillRect(u + l * 0.4, i * dy + 4, 1.4, dy - 7);
        }
      }
      x += l;
    }
  }
  blotches(c, w, h, rand, 46, 'rgba(116,98,84,0.22)', 30, 130);
  blotches(c, w, h, rand, 24, 'rgba(118,132,74,0.3)', 14, 60);
  // cracks
  c.strokeStyle = 'rgba(64,48,42,0.5)';
  c.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    let x = 60 + rand() * (w - 120),
      y = 60 + rand() * (h - 160);
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 6; k++) c.lineTo((x += (rand() - 0.5) * 22), (y += 6 + rand() * 12));
    c.stroke();
  }
}

export function tile(c, w, h) {
  const rand = mulberry(8),
    rows = 16,
    cols = 26,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = grey(0.42);
  c.fillRect(0, 0, w, h);
  for (let i = -1; i <= rows; i++) {
    const row = (i + rows) % rows;
    const pick = mulberry(row * 31 + 7);
    for (let j = 0; j < cols; j++) {
      const v = 0.74 + pick() * 0.26,
        x = (j + (row % 2) / 2) * dx;
      for (const u of [x, x - w]) {
        const g = c.createLinearGradient(0, i * dy, 0, (i + 1.25) * dy);
        g.addColorStop(0, grey(v * 0.62));
        g.addColorStop(0.4, grey(v));
        g.addColorStop(1, grey(Math.min(1, v * 1.06)));
        c.fillStyle = g;
        c.beginPath();
        c.roundRect(u + 0.8, i * dy, dx - 1.6, dy * 1.12, [0, 0, dx * 0.42, dx * 0.42]);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.22)';
        c.fillRect(u + dx * 0.22, i * dy + dy * 0.35, dx * 0.16, dy * 0.5);
      }
    }
  }
  blotches(c, w, h, rand, 20, 'rgba(96,70,58,0.22)', 20, 90);
  blotches(c, w, h, rand, 9, 'rgba(140,140,84,0.24)', 10, 40);
}

export function marble(c, w, h) {
  const rand = mulberry(12),
    rows = 12,
    dy = h / rows;
  c.fillStyle = grey(0.985);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 5 + (i % 2);
    for (let j = 0; j < n; j++) {
      const x = ((j + (i % 3) * 0.33) / n) * w,
        l = w / n;
      for (const u of [x, x - w]) {
        c.fillStyle = grey(0.93 + rand() * 0.07);
        c.fillRect(u + 1, i * dy + 1, l - 2, dy - 2);
        c.fillStyle = 'rgba(150,128,112,0.5)';
        c.fillRect(u, i * dy, 1.6, dy);
      }
    }
    c.fillStyle = 'rgba(150,128,112,0.55)';
    c.fillRect(0, i * dy, w, 1.8);
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fillRect(0, i * dy + 1.8, w, 1.6);
  }
  blotches(c, w, h, rand, 24, 'rgba(178,156,138,0.16)', 40, 130);
  for (let i = 0; i < 70; i++) {
    const x = rand() * w,
      y = rand() * h;
    c.fillStyle = 'rgba(150,130,116,0.10)';
    c.fillRect(x, y, 1.5 + rand() * 3, 20 + rand() * 70);
  }
}

// One tile is four sheets wide, with standing seams between them.
export function copper(c, w, h) {
  const rand = mulberry(15);
  c.fillStyle = grey(0.86);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 40, 'rgba(255,255,255,0.45)', 14, 70);
  blotches(c, w, h, rand, 22, 'rgba(40,92,84,0.15)', 24, 90);
  for (let i = 0; i < 150; i++) {
    c.fillStyle = i % 3 ? 'rgba(240,255,248,0.32)' : 'rgba(30,76,72,0.26)';
    c.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 20 + rand() * 110);
  }
  for (let j = 0; j < 4; j++) {
    const x = (j * w) / 4;
    for (let k = 0; k < 4; k++) {
      const y = ((k + (j % 2) / 2) * h) / 4;
      c.fillStyle = 'rgba(24,70,66,0.5)';
      c.fillRect(x, y, w / 4, 2.4);
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.fillRect(x, y + 2.4, w / 4, 1.6);
    }
    c.fillStyle = 'rgba(20,62,60,0.62)';
    c.fillRect(x, 0, 5, h);
    c.fillStyle = 'rgba(255,255,255,0.75)';
    c.fillRect(x + 5, 0, 4, h);
  }
}

export function concrete(c, w, h) {
  const rand = mulberry(19),
    cols = 8,
    rows = 12;
  c.fillStyle = grey(0.93);
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < cols; j++)
    for (let i = 0; i < rows; i++) {
      const x = (j * w) / cols,
        y = (i * h) / rows,
        u = w / cols,
        v = h / rows;
      c.fillStyle = grey(0.84 + rand() * 0.15);
      c.fillRect(x, y, u, v);
      for (let k = 1; k < 6; k++) {
        c.fillStyle = 'rgba(80,72,68,0.10)';
        c.fillRect(x + (k * u) / 6, y, 1.4, v);
      }
      c.fillStyle = 'rgba(70,62,60,0.5)';
      c.fillRect(x, y, u, 2);
      c.fillRect(x, y, 2, v);
      for (const [a, e] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]]) {
        c.beginPath();
        c.arc(x + a * u, y + e * v, 2, 0, 7);
        c.fill();
      }
    }
  for (let i = 0; i < 120; i++) {
    const y = Math.floor(rand() * rows) * (h / rows),
      x = rand() * w,
      l = 30 + rand() * 150,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, i % 4 ? 'rgba(72,62,58,0.26)' : 'rgba(255,250,240,0.4)');
    g.addColorStop(1, 'rgba(72,62,58,0)');
    c.fillStyle = g;
    c.fillRect(x, y, 3 + rand() * 10, l);
  }
  blotches(c, w, h, rand, 18, 'rgba(96,86,80,0.18)', 40, 140);
}

export function leaf(c, w, h) {
  const rand = mulberry(23);
  c.fillStyle = grey(0.62);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2300; i++) {
    const x = rand() * w,
      y = rand() * h,
      k = i / 2300,
      r = 5 + rand() * 7,
      a = rand() * 3.1;
    c.fillStyle = grey(0.5 + 0.5 * Math.min(1, k * 0.75 + rand() * 0.3), 0.92);
    for (const u of [x - w, x, x + w])
      for (const v of [y - h, y, y + h]) {
        if (u < -14 || u > w + 14 || v < -14 || v > h + 14) continue;
        c.beginPath();
        c.ellipse(u, v, r, r * 0.52, a, 0, 7);
        c.fill();
      }
  }
}

export function plaster(c, w, h) {
  const rand = mulberry(31);
  c.fillStyle = grey(0.96);
  c.fillRect(0, 0, w, h);
  blotches(c, w, h, rand, 50, 'rgba(255,255,255,0.5)', 20, 90);
  blotches(c, w, h, rand, 40, 'rgba(120,96,84,0.13)', 16, 80);
  for (let i = 0; i < 90; i++) {
    const y = rand() * h,
      l = 20 + rand() * 90,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(96,74,66,0.2)');
    g.addColorStop(1, 'rgba(96,74,66,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 6, l);
  }
}

export function brick(c, w, h) {
  const rand = mulberry(41),
    rows = 48,
    cols = 14,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = '#d3c6b8'; // lime mortar
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      // a long brick and a header in turn, shifted on every other course
      const x = (j + (i % 2) * 0.5) * dx,
        cut = dx * 0.66;
      for (const [u, l] of [[x, cut], [x + cut, dx - cut]]) {
        const v = 0.74 + rand() * 0.2,
          k = rand();
        for (const s of [u, u - w]) {
          c.fillStyle = k < 0.04 ? grey(0.66) : k > 0.95 ? '#ffe8d2' : grey(v);
          c.fillRect(s + 1.2, i * dy + 1.2, l - 2.4, dy - 2.4);
          c.fillStyle = 'rgba(255,255,255,0.16)';
          c.fillRect(s + 1.2, i * dy + 1.2, l - 2.4, 2.4);
          c.fillStyle = 'rgba(60,36,30,0.2)';
          c.fillRect(s + 1.2, (i + 1) * dy - 4, l - 2.4, 2.6);
        }
      }
    }
  blotches(c, w, h, rand, 34, 'rgba(84,58,48,0.2)', 40, 150);
  blotches(c, w, h, rand, 20, 'rgba(255,244,226,0.2)', 30, 110);
  // rain marks
  for (let i = 0; i < 80; i++) {
    const y = rand() * h,
      l = 30 + rand() * 130,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(60,44,40,0.2)');
    g.addColorStop(1, 'rgba(60,44,40,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 7, l);
  }
}

export function slate(c, w, h) {
  const rand = mulberry(43),
    rows = 18,
    cols = 14,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = grey(0.5);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const v = 0.72 + rand() * 0.28,
        x = (j + (i % 2) / 2) * dx,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.1 ? '#c8d4e8' : tone > 0.93 ? '#e2d6c8' : grey(v);
        c.fillRect(u + 0.8, i * dy, dx - 1.6, dy - 2.2);
        c.fillStyle = 'rgba(20,26,40,0.28)';
        c.fillRect(u + 0.8, i * dy, dx - 1.6, dy * 0.22);
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(u + 0.8, (i + 1) * dy - 4.4, dx - 1.6, 2);
      }
    }
  blotches(c, w, h, rand, 20, 'rgba(120,130,110,0.2)', 20, 90);
}

export function setts(c, w, h) {
  const rand = mulberry(47),
    rows = 24,
    cols = 12,
    dy = h / rows,
    dx = w / cols;
  c.fillStyle = '#a2968c';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const v = 0.84 + rand() * 0.16,
        x = (j + (i % 2) / 2) * dx,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.12 ? '#e4cfc0' : tone > 0.9 ? '#cfd2d8' : grey(v);
        c.beginPath();
        c.roundRect(u + 1.4, i * dy + 1.4, dx - 2.8, dy - 2.8, 4);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.28)';
        c.fillRect(u + 5, i * dy + 2.4, dx - 10, 2);
      }
    }
  blotches(c, w, h, rand, 30, 'rgba(110,96,88,0.16)', 40, 150);
  blotches(c, w, h, rand, 10, 'rgba(120,140,80,0.16)', 16, 60);
}
