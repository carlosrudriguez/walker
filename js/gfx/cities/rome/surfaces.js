/**
 * Surfaces of Rome's skyline: pitted travertine blocks, thin Roman brick, rows
 * of rounded clay tiles, and a sheet of lettering and carving with shop signs,
 * the inscriptions of the monuments and the frieze of Trajan's Column. They join
 * the table of ../shared/skins.js, so that clad() and peel() work with them.
 * Every sign is a generic Italian word. Uses kit.js and ../shared/.
 */
import { G, THREE, mulberry } from '../../kit.js';
import { SKINS, clad } from '../shared/skins.js';
import { blotches, grey } from '../shared/surfaces.js';

// Large blocks with the holes and rust-coloured veins of travertine.
function travertine(c, w, h) {
  const rand = mulberry(80),
    rows = 28,
    dy = h / rows;
  c.fillStyle = '#b8a894';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 9 + (i % 3),
      dx = w / n,
      off = ((i * 0.37) % 1) * dx;
    for (let j = 0; j < n; j++) {
      const x = j * dx + off,
        tone = rand(),
        v = 0.87 + rand() * 0.13;
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.14 ? '#ecd6b8' : tone > 0.9 ? '#dedbd2' : grey(v);
        c.fillRect(u + 0.9, i * dy + 0.9, dx - 1.8, dy - 1.8);
        c.fillStyle = 'rgba(255,255,255,0.3)';
        c.fillRect(u + 1, i * dy + 1, dx - 2, 1.6);
        c.fillStyle = 'rgba(86,62,44,0.22)';
        c.fillRect(u + 1, (i + 1) * dy - 3, dx - 2, 2);
      }
    }
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = 'rgba(92,66,46,' + (0.12 + rand() * 0.24) + ')';
    c.fillRect(rand() * w, rand() * h, 2 + rand() * 7, 1 + rand() * 1.6);
  }
  blotches(c, w, h, rand, 40, 'rgba(150,116,84,0.2)', 30, 120);
  blotches(c, w, h, rand, 18, 'rgba(92,86,80,0.2)', 20, 90);
  for (let i = 0; i < 90; i++) {
    const y = Math.floor(rand() * rows) * dy,
      l = 24 + rand() * 90,
      g = c.createLinearGradient(0, y, 0, y + l);
    g.addColorStop(0, 'rgba(76,62,54,0.26)');
    g.addColorStop(1, 'rgba(76,62,54,0)');
    c.fillStyle = g;
    c.fillRect(rand() * w, y, 2 + rand() * 8, l);
  }
}

// Long flat bricks in thick mortar, patched with tufa and worn through.
function opus(c, w, h) {
  const rand = mulberry(64),
    rows = 44,
    dy = h / rows;
  c.fillStyle = '#cdbca6';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < rows; i++) {
    const n = 21,
      dx = w / n;
    for (let j = 0; j < n; j++) {
      const x = (j + (i % 2) / 2 + rand() * 0.12) * dx,
        tone = rand();
      for (const u of [x, x - w]) {
        c.fillStyle = tone < 0.08 ? '#fff0d8' : tone > 0.93 ? '#b89c88' : grey(0.76 + tone * 0.22);
        c.fillRect(u + 1, i * dy + 1.6, dx - 2, dy - 3.2);
        c.fillStyle = 'rgba(70,36,22,0.2)';
        c.fillRect(u + 1, (i + 1) * dy - 3.4, dx - 2, 1.8);
      }
    }
    if (i % 14 === 6) {
      c.fillStyle = 'rgba(255,240,214,0.55)';
      c.fillRect(0, i * dy, w, dy);
    }
  }
  blotches(c, w, h, rand, 30, 'rgba(96,60,42,0.16)', 40, 120);
  blotches(c, w, h, rand, 22, 'rgba(255,238,208,0.2)', 30, 90);
  for (let i = 0; i < 46; i++) {
    c.fillStyle = 'rgba(66,42,32,0.5)';
    c.fillRect(rand() * w, rand() * h, 5, 5);
  }
}

// Cover tiles in rounded rows running down the slope.
function coppi(c, w, h) {
  const rand = mulberry(17),
    cols = 14,
    rows = 9,
    dx = w / cols,
    dy = h / rows;
  c.fillStyle = grey(0.4);
  c.fillRect(0, 0, w, h);
  for (let j = 0; j < cols; j++)
    for (let i = 0; i < rows; i++) {
      const tone = rand(),
        v = 0.76 + rand() * 0.24,
        y = (i + (j % 3) / 3) * dy;
      for (const t of [y, y - h]) {
        const g = c.createLinearGradient(j * dx, 0, (j + 1) * dx, 0);
        g.addColorStop(0, grey(v * 0.45));
        g.addColorStop(0.34, tone < 0.12 ? '#ffe9c8' : grey(Math.min(1, v * 1.06)));
        g.addColorStop(0.62, tone > 0.92 ? '#c9b6a4' : grey(v * 0.92));
        g.addColorStop(1, grey(v * 0.4));
        c.fillStyle = g;
        c.fillRect(j * dx + 1, t, dx - 2, dy - 2);
        c.fillStyle = 'rgba(60,24,12,0.4)';
        c.fillRect(j * dx + 2, t + dy - 6, dx - 4, 4);
        c.fillStyle = 'rgba(255,255,255,0.2)';
        c.fillRect(j * dx + dx * 0.22, t + dy - 12, dx * 0.3, 5);
      }
    }
  blotches(c, w, h, rand, 18, 'rgba(84,52,38,0.24)', 20, 90);
  blotches(c, w, h, rand, 12, 'rgba(150,150,90,0.22)', 12, 46);
}

// ---------- lettering, one row each from the top ----------
const ROWS = 16;
const WORDS = [['BAR', '#7a2a24', '#ffe9bc'], ['GELATERIA', '#2f5f58', '#fff0d0'], ['TRATTORIA', '#54301e', '#ffdf9c'], ['FORNO', '#8a5a22', '#fff2d2'], ['FIORAIO', '#3c5a34', '#ffe8c8'], ['LIBRERIA', '#2c3c5c', '#ffeccc'], ['ANTICHITÀ', '#4c2e40', '#ffe4c0'], ['ALIMENTARI', '#33513f', '#ffeec8']];
export const PETER = 8,
  UNITY = 9,
  LIBERTY = 10,
  SENATE = 11;
const CARVED = ['IN·HONOREM·PRINCIPIS·APOST·PAVLVS·V·BVRGHESIVS·ROMANVS·PONT·MAX·AN·MDCXII·PONT·VII', 'PATRIAE · VNITATI', 'CIVIVM · LIBERTATI', 'SENATVS · POPVLVSQVE · ROMANVS'];

function lettering(c, w, h) {
  const dy = h / ROWS;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  WORDS.forEach(([word, ground, ink], i) => {
    c.fillStyle = ground;
    c.fillRect(0, i * dy, w, dy);
    c.strokeStyle = c.fillStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(8, i * dy + 6, w - 16, dy - 12);
    c.font = '700 ' + Math.round(dy * 0.62) + 'px Georgia, "Times New Roman", serif';
    c.save();
    // the board is about four times as wide as it is tall
    c.translate(w / 2, (i + 0.54) * dy);
    c.scale(3.4, 1);
    c.fillText(word, 0, 0, (w - 90) / 3.4);
    c.restore();
  });
  CARVED.forEach((text, i) => {
    const y = (PETER + i) * dy;
    c.fillStyle = '#fff4e2';
    c.fillRect(0, y, w, dy);
    c.fillStyle = '#5c4434';
    c.save();
    c.translate(w / 2, y + dy * 0.54);
    if (i) c.scale(1.8, 1);
    c.font = '700 ' + Math.round(dy * (i ? 0.62 : 0.46)) + 'px Georgia, "Times New Roman", serif';
    c.fillText(text, 0, 0, i ? (w * 0.9) / 1.8 : w * 0.985);
    c.restore();
  });
  // the campaign of Trajan: soldiers, shields, spears, horses, walls and trees
  const top = (ROWS - 4) * dy,
    tall = dy * 4,
    rand = mulberry(113);
  c.fillStyle = '#c9b8a2';
  c.fillRect(0, top, w, tall);
  c.fillStyle = '#fff6e6';
  c.fillRect(0, top, w, 12);
  c.fillStyle = 'rgba(84,62,48,0.4)';
  c.fillRect(0, top + 12, w, 6);
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 26; i++) {
      const x = ((i + layer * 0.5) / 26) * w,
        y = top + tall * (layer ? 0.97 : 0.7),
        s = tall * (layer ? 0.66 : 0.56),
        kind = rand();
      for (const u of [x, x - w, x + w]) {
        if (u < -60 || u > w + 60) continue;
        for (const [shift, ink] of [[4, 'rgba(96,70,54,0.55)'], [0, layer ? '#fffaf0' : '#e6d6c0']]) {
          c.fillStyle = c.strokeStyle = ink;
          const X = u + shift,
            Y = y + shift * 0.6;
          c.beginPath();
          c.ellipse(X, Y - s * 0.88, s * 0.085, s * 0.11, 0, 0, 7);
          c.fill();
          c.beginPath();
          c.moveTo(X - s * 0.1, Y - s * 0.76);
          c.lineTo(X + s * 0.1, Y - s * 0.76);
          c.lineTo(X + s * 0.13, Y - s * 0.3);
          c.lineTo(X + s * 0.1, Y);
          c.lineTo(X + s * 0.03, Y);
          c.lineTo(X, Y - s * 0.3);
          c.lineTo(X - s * 0.06, Y);
          c.lineTo(X - s * 0.13, Y);
          c.lineTo(X - s * 0.12, Y - s * 0.34);
          c.fill();
          if (kind < 0.55) {
            c.beginPath();
            c.ellipse(X + s * 0.13, Y - s * 0.5, s * 0.09, s * 0.19, 0, 0, 7);
            c.fill();
          }
          if (kind > 0.35) {
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(X - s * 0.17, Y);
            c.lineTo(X - s * 0.12, Y - s * 1.08);
            c.stroke();
          }
        }
      }
    }
}

// The part of a plane's or ribbon's own uv that shows rows `from` to `to`.
export function rowsOf(g, from, to = from) {
  const uv = g.attributes.uv,
    low = 1 - (to + 1) / ROWS,
    span = (to + 1 - from) / ROWS,
    edge = 0.02 / ROWS;
  for (let k = 0; k < uv.count; k++) uv.setY(k, low + edge + uv.getY(k) * (span - 2 * edge));
  return g;
}
/** A board or carved line facing +z, centred on `at`. */
export function signboard(b, row, w, h, at, tone = '#ffffff') {
  clad(b, 'rome-letters', rowsOf(new THREE.PlaneGeometry(w, h), row), tone, { at, wrap: [1, 1] });
}
export const FRIEZE = [ROWS - 4, ROWS - 1];

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
Object.assign(SKINS, {
  travertine: [travertine, 1024, 2.3, 1.12, true],
  opus: [opus, 1024, 1.9, 1.2, true],
  coppi: [coppi, 512, 0.8, 1.55, true],
  'rome-letters': [lettering, 1024, 1, 1.12, false],
});

// Lay a skin on a part that repeats, shifted by `shift` so that no two look alike.
export function laid(b, skin, geometry, colour, { at = [0, 0, 0], rot = [0, 0, 0], scale, to, shift = 0 } = {}) {
  const u = (shift * 0.731) % 2.3,
    v = (shift * 0.417) % 1.7,
    g = geometry.clone();
  if (scale) g.scale(...scale);
  g.translate(u, v, 0);
  b.sub({ at, rot }, (p) => clad(p, skin, g, colour, { at: [-u, -v, 0], to }));
}

/** A round wall standing on `at`, its courses running level all the way round. */
export function barrel(b, skin, top, bottom, h, colour, { at, to, seg = 40 } = {}) {
  const size = SKINS[skin][2];
  clad(b, skin, G.cyl(top, bottom, h, seg, { base: true, open: true }), colour, { at, to, wrap: [Math.max(1, Math.round((Math.PI * 2 * bottom) / size)), h / size] });
}
