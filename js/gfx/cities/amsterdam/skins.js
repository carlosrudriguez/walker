/**
 * Amsterdam's own surfaces: hand-laid brick, slates in staggered courses and
 * the worn setts of the quay. They join the table of ../belgrade/skins.js, so
 * clad() and peel() from there work with them; import this file before use.
 * Uses kit.js for seeded chance.
 */
import { mulberry } from '../../kit.js';
import { SKINS, blotches, grey } from '../belgrade/skins.js';

function brick(c, w, h) {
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

function slate(c, w, h) {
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

function setts(c, w, h) {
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

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
Object.assign(SKINS, {
  brick: [brick, 1024, 1.55, 1.32, true],
  slate: [slate, 512, 0.95, 1.3, true],
  setts: [setts, 1024, 2.6, 1.08, false],
});
