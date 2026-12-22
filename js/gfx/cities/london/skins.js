/**
 * Painted surfaces that only London has, added to the table of
 * ../shared/skins.js: `panelling`, the blind tracery that covers Perpendicular
 * Gothic walls, `glazing`, the curtain walls of the City's towers with a few
 * lamps on, `portland`, fine pale ashlar, and `yorkstone`, the wet flags of the
 * squares. Each is a pale tile
 * that repeats without a seam and multiplies the vertex colours. Import this
 * file for its effect; use the names with coat() of ./forms.js.
 */
import { mulberry } from '../../kit.js';
import { SKINS } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';

// Eight cusped panels across, four tiers up, with a carved string between tiers.
function panelling(c, w, h) {
  const rand = mulberry(83),
    cols = 8,
    rows = 4,
    dx = w / cols,
    dy = h / rows;
  c.fillStyle = grey(0.9);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const x = j * dx,
        y = i * dy;
      c.fillStyle = grey(0.84 + rand() * 0.14);
      c.fillRect(x, y, dx, dy);
      // the sunk panel under its cusped head
      const l = x + dx * 0.24,
        r = x + dx * 0.86,
        m = (l + r) / 2,
        top = y + dy * 0.2,
        foot = y + dy * 0.86;
      const g = c.createLinearGradient(0, top, 0, foot);
      g.addColorStop(0, 'rgba(70,62,56,0.62)');
      g.addColorStop(0.35, 'rgba(90,80,70,0.4)');
      g.addColorStop(1, 'rgba(110,98,86,0.24)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(l, foot);
      c.lineTo(l, top + dy * 0.16);
      c.quadraticCurveTo(l, top + dy * 0.04, m, top);
      c.quadraticCurveTo(r, top + dy * 0.04, r, top + dy * 0.16);
      c.lineTo(r, foot);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.lineWidth = 3;
      c.stroke();
      // the rib between two panels, lit on the left and shaded on the right
      c.fillStyle = 'rgba(255,255,255,0.75)';
      c.fillRect(x, y, dx * 0.09, dy);
      c.fillStyle = 'rgba(72,62,54,0.4)';
      c.fillRect(x + dx * 0.09, y, dx * 0.05, dy);
      // a quatrefoil in the spandrel
      c.fillStyle = 'rgba(70,62,56,0.42)';
      for (const [u, v] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) {
        c.beginPath();
        c.arc(m + u, y + dy * 0.115 + v, 4.4, 0, 7);
        c.fill();
      }
    }
    c.fillStyle = 'rgba(255,255,255,0.9)';
    c.fillRect(0, i * dy, w, dy * 0.035);
    c.fillStyle = 'rgba(66,56,48,0.5)';
    c.fillRect(0, (i + 0.035) * dy, w, dy * 0.02);
  }
  blotches(c, w, h, rand, 26, 'rgba(96,88,80,0.2)', 30, 110);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = 'rgba(74,66,60,0.12)';
    c.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 30 + rand() * 90);
  }
}

// Twelve bays by ten floors of glass; most panes mirror the cloud.
function glazing(c, w, h) {
  const rand = mulberry(61),
    cols = 12,
    rows = 10,
    dx = w / cols,
    dy = h / rows;
  c.fillStyle = grey(0.66);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const x = j * dx,
        y = i * dy,
        lamp = rand() < 0.07,
        v = 0.84 + rand() * 0.07;
      const g = c.createLinearGradient(0, y, 0, y + dy);
      if (lamp) {
        g.addColorStop(0, '#fff0c0');
        g.addColorStop(1, '#ffd48a');
      } else {
        g.addColorStop(0, grey(Math.min(1, v + 0.12)));
        g.addColorStop(1, grey(v * 0.86));
      }
      c.fillStyle = g;
      c.fillRect(x + 1.5, y + 3, dx - 3, dy - 5);
      if (rand() < 0.3) {
        c.fillStyle = 'rgba(40,50,64,0.22)';
        c.fillRect(x + 1.5, y + 3, dx - 3, dy * 0.3);
      }
    }
  // bright fins run the full height
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (let j = 0; j < cols; j++) c.fillRect(j * dx - 1.5, 0, 3, h);
  blotches(c, w, h, rand, 12, 'rgba(255,255,255,0.3)', 40, 140);
}

function yorkstone(c, w, h) {
  const rand = mulberry(31),
    rows = 14,
    dy = h / rows;
  c.fillStyle = '#8f8d88';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    let x = -rand() * 60;
    const end = x + w;
    while (x < end - 1) {
      let l = 60 + rand() * 90;
      if (end - x - l < 50) l = end - x;
      const tone = grey(0.8 + rand() * 0.2),
        warm = rand();
      for (const u of [x, x + w]) {
        c.fillStyle = warm < 0.14 ? '#e6d8c6' : warm > 0.86 ? '#c6d0da' : tone;
        c.fillRect(u + 1, i * dy + 1, l - 2.4, dy - 2.4);
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(u + 2, i * dy + 2, l - 5, 2);
      }
      x += l;
    }
  }
  // puddles that hold the sky
  blotches(c, w, h, rand, 16, 'rgba(70,84,102,0.34)', 40, 130);
  blotches(c, w, h, rand, 20, 'rgba(236,244,252,0.4)', 24, 90);
}

// Fine courses of Portland stone, washed white by the rain and streaked with soot.
function portland(c, w, h) {
  const rand = mulberry(47),
    rows = 26,
    dy = h / rows;
  c.fillStyle = grey(0.84);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < 14; j++) {
      const x = ((j + (i % 2) * 0.5) * w) / 14;
      for (const u of [x, x - w]) {
        c.fillStyle = grey(0.9 + ((i * 31 + j * 17) % 11) * 0.009);
        c.fillRect(u + 1, i * dy + 1, w / 14 - 1.6, dy - 1.6);
      }
    }
  blotches(c, w, h, rand, 22, 'rgba(120,114,104,0.16)', 40, 140);
  for (let i = 0; i < 70; i++) {
    c.fillStyle = 'rgba(84,80,76,0.09)';
    c.fillRect(rand() * w, rand() * h, 2 + rand() * 8, 30 + rand() * 120);
  }
}

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
Object.assign(SKINS, {
  panelling: [panelling, 1024, 0.96, 1.2, true],
  glazing: [glazing, 512, 0.62, 1.12, true],
  portland: [portland, 1024, 2.2, 1.1, true],
  yorkstone: [yorkstone, 1024, 4.4, 1.05, false],
});
