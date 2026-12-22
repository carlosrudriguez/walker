/**
 * The Genex Tower, the Western City Gate: two raw concrete slabs whose bands of
 * windows sit between deep parapets, ribbed service shafts at their sides,
 * loggias, rooftop plant, the round stair shaft that carries the revolving
 * restaurant and its red and white mast, and the bridge high between them.
 * Stands on y = 0, with the taller tower on the left. Uses kit.js
 * and the shapes, skins and streets of ../shared/.
 */
import { G, mulberry } from '../../kit.js';
import { pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';

const CONCRETE = '#857f80',
  PALE = '#bab2af',
  LIGHT = '#d8d0ca',
  SEAM = '#6b6262',
  STEEL = '#5a5458',
  GLASS = ['#5a6478', '#6c788c', '#4a5468', '#7c8898', '#f0b868'],
  SKY = ['#8c94a4', '#c8b4ac', '#7c8698', '#e8c8ac', '#ffe2a0'];
const cast = (b, x, y, z, w, h, d, low = CONCRETE, high = PALE) => clad(b, 'concrete', G.box(w, h, d), low, { at: [x, y, z], to: high });

// Bands of windows, w wide: a deep parapet, a dark reveal and glass in frames.
function bands(b, x, z, w, y0, y1, rows, rand) {
  const dy = (y1 - y0) / rows,
    n = Math.round(w / 0.1);
  for (let i = 0; i < rows; i++) {
    const y = y0 + (i + 0.5) * dy;
    box(b, PALE, x, y - dy * 0.26, z + 0.03, w + 0.02, dy * 0.44, 0.07, LIGHT);
    b.add(pane(w, 0.008), SEAM, { at: [x, y - dy * 0.44, z + 0.067] });
    b.add(pane(w, dy * 0.52), '#343a48', { at: [x, y + dy * 0.22, z + 0.004] });
    for (let j = 0; j < n; j++) {
      const k = rand() < 0.07 ? 4 : Math.floor(rand() * 4),
        u = x + ((j + 0.5) / n - 0.5) * w;
      b.add(pane((w / n) * 0.8, dy * 0.42), GLASS[k], { at: [u, y + dy * 0.22, z + 0.008], to: SKY[k] });
      if (rand() < 0.3) b.add(pane((w / n) * 0.8, dy * (0.1 + rand() * 0.2)), '#d8ccc0', { at: [u, y + dy * 0.34, z + 0.011] });
    }
    // an air conditioner here and there
    if (rand() < 0.5) box(b, '#cfc8c2', x + (rand() - 0.5) * w * 0.85, y - dy * 0.2, z + 0.085, 0.06, 0.04, 0.03, '#f4eee6');
  }
  for (let j = 1; j < 4; j++) for (let i = 0; i < rows; i++) b.add(pane(0.007, dy * 0.42), SEAM, { at: [x + (j / 4 - 0.5) * w, y0 + (i + 0.24) * dy, z + 0.067] });
}

// A service shaft with vertical ribs, slot windows and a parapet cap.
function pier(b, x, z, w, h, d) {
  cast(b, x, h / 2, z - d / 2, w, h, d);
  const ribs = Math.max(2, Math.round(w / 0.085));
  for (let i = 0; i <= ribs; i++) box(b, PALE, x + (i / ribs - 0.5) * (w - 0.02), h / 2, z + 0.006, 0.018, h, 0.022, LIGHT);
  if (w > 0.2) for (let i = 0; i < 11; i++) b.add(pane(0.034, 0.12), '#3c4250', { at: [x + w * 0.02 * (i % 2 ? 1 : -1), 0.7 + (i * (h - 1)) / 11, z + 0.005], to: '#8c8c98' });
  box(b, PALE, x, h + 0.012, z - d / 2, w + 0.03, 0.04, d + 0.03, LIGHT);
}

function plant(b, x, y, z, rand) {
  // chillers, a tank, ducts, a railing and aerials on the roof
  for (let i = 0; i < 3; i++) {
    const u = x + (i - 1) * 0.24;
    box(b, '#a8a4a6', u, y + 0.06, z, 0.17, 0.12, 0.2, '#e0dad4');
    b.add(G.cyl(0.055, 0.055, 0.02, 9), STEEL, { at: [u, y + 0.125, z] });
    for (let k = 0; k < 3; k++) b.add(pane(0.14, 0.01), STEEL, { at: [u, y + 0.03 + k * 0.03, z + 0.102] });
  }
  for (let i = 0; i < 2; i++) {
    const u = x + (rand() - 0.5) * 0.5,
      h = 0.3 + rand() * 0.25;
    b.add(G.cyl(0.006, 0.009, h, 4, { base: true }), STEEL, { at: [u, y, z - 0.25] });
    for (const k of [0.6, 0.8]) box(b, STEEL, u, y + h * k, z - 0.25, 0.1, 0.006, 0.006);
  }
}

function block(b, { w, h, piers, rows }, rand) {
  const y0 = 0.42;
  // the building stands on set-back legs over a glazed lobby
  for (let i = 0; i < 4; i++) cast(b, (i / 3 - 0.5) * (w - 0.12), y0 / 2, -0.3, 0.09, y0, 0.5);
  box(b, '#4c4648', 0, y0 / 2, -0.6, w - 0.1, y0, 0.7);
  b.add(pane(w - 0.14, y0 * 0.72), '#54607a', { at: [0, y0 * 0.42, -0.24], to: '#f4cf98' });
  for (let i = 0; i < 9; i++) b.add(pane(0.012, y0 * 0.72), STEEL, { at: [((i + 0.5) / 9 - 0.5) * (w - 0.14), y0 * 0.42, -0.236] });
  cast(b, 0, (h + y0) / 2, -0.62, w, h - y0, 1.1);
  box(b, PALE, 0, y0 + 0.05, -0.05, w + 0.02, 0.12, 0.08, LIGHT);
  bands(b, 0, -0.07, w - 0.12, y0 + 0.14, h - 0.24, rows, rand);
  cast(b, 0, h - 0.11, -0.03, w, 0.24, 0.12, PALE, LIGHT);
  for (let i = 1; i < 6; i++) b.add(pane(0.008, 0.2), SEAM, { at: [(i / 6 - 0.5) * w, h - 0.12, 0.032] });
  for (const e of [-1, 1]) cast(b, e * (w / 2 - 0.02), (h + y0) / 2, -0.04, 0.06, h - y0, 0.1, PALE, LIGHT);
  for (const [x, z, pw, ph, pd] of piers) pier(b, x, z, pw, ph, pd);
  // roof edge with a rail, and the machinery behind it
  for (let i = 0; i <= 8; i++) b.add(pane(0.008, 0.08), STEEL, { at: [(i / 8 - 0.5) * w * 0.8, h + 0.05, -0.1] });
  b.add(pane(w * 0.8, 0.008), STEEL, { at: [0, h + 0.09, -0.1] });
  plant(b, 0.1, h, -0.5, rand);
}

function restaurant(b, y) {
  clad(b, 'concrete', G.lathe([[0.17, -0.24], [0.2, -0.16], [0.42, -0.02], [0.44, 0.06], [0.4, 0.07]], 28), CONCRETE, { at: [0, y, 0], to: LIGHT });
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.cos(a) < -0.1) continue;
    // ribs under the bowl, glazing and frames
    b.add(G.tube([[0.185 * Math.sin(a), -0.2, 0.185 * Math.cos(a)], [0.425 * Math.sin(a), -0.022, 0.425 * Math.cos(a)]], 0.009, 1, 4), PALE, { at: [0, y, 0], to: LIGHT });
    b.add(pane(0.09, 0.14), i % 5 === 2 ? '#e8a850' : '#46506a', { at: [0.412 * Math.sin(a), y + 0.13, 0.412 * Math.cos(a)], rot: [0, a, 0], to: i % 5 === 2 ? '#ffe2a0' : '#a8a4b0' });
    b.add(G.box(0.012, 0.15, 0.016), LIGHT, { at: [0.418 * Math.sin(a + 0.112), y + 0.13, 0.418 * Math.cos(a + 0.112)], rot: [0, a, 0] });
    b.add(G.box(0.01, 0.12, 0.01), STEEL, { at: [0.45 * Math.sin(a), y + 0.44, 0.45 * Math.cos(a)] });
  }
  b.add(G.cyl(0.405, 0.4, 0.15, 28, { open: true }), '#343a48', { at: [0, y + 0.13, 0] });
  clad(b, 'concrete', G.lathe([[0.42, 0.2], [0.5, 0.21], [0.515, 0.25], [0.51, 0.36], [0.46, 0.38], [0.2, 0.38]], 28), PALE, { at: [0, y, 0], to: '#efe6dc' });
  b.add(G.torus(0.514, 0.007, 3, 32), SEAM, { at: [0, y + 0.285, 0], rot: [Math.PI / 2, 0, 0] });
  for (const v of [0.45, 0.5]) b.add(G.torus(0.45, 0.008, 3, 30), STEEL, { at: [0, y + v, 0], rot: [Math.PI / 2, 0, 0] });
  cast(b, 0, y + 0.47, 0, 0.36, 0.2, 0.36);
  b.add(G.cyl(0.2, 0.24, 0.06, 10), PALE, { at: [0, y + 0.6, 0], to: LIGHT });
  for (const [u, r] of [[-0.2, 0.05], [0.22, 0.065]]) b.add(G.lathe([[0, 0], [r * 0.7, r * 0.2], [r, r * 0.6]], 9), '#d8d0ca', { at: [u, y + 0.62, 0.1], rot: [0.9, 0, 0], to: '#fff6ec' });
  // the mast, with climbing rungs and dipoles
  for (let i = 0; i < 6; i++) b.add(G.cyl(0.034 - i * 0.003, 0.036 - i * 0.003, 0.15, 8), i % 2 ? '#fff3ea' : '#d8322a', { at: [0, y + 0.65 + i * 0.15, 0] });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(b, STEEL, s * 0.05, y + 0.72 + i * 0.13, 0, 0.06, 0.008, 0.008);
  b.add(G.sphere(0.03, 8, 6), '#ff5a48', { at: [0, y + 1.42, 0], mat: 'glow' });
}

export function genex(b) {
  const rand = mulberry(77);
  // x, z, width, height and depth of the shafts beside each slab
  b.sub({ at: [0.12, 0, 0] }, (p) => block(p, { w: 1.22, h: 4.45, rows: 19, piers: [[-0.72, -0.12, 0.24, 4.62, 1.0], [-0.95, -0.3, 0.26, 4.82, 0.95], [-0.42, -0.42, 0.42, 5.0, 0.7], [0.66, -0.12, 0.16, 4.68, 0.7]] }, rand));
  b.sub({ at: [2.48, 0, -0.1] }, (p) => block(p, { w: 0.98, h: 3.95, rows: 17, piers: [[-0.6, -0.12, 0.26, 4.3, 1.0], [-0.84, -0.32, 0.24, 4.2, 0.9], [0.34, -0.42, 0.4, 4.72, 0.7], [0.53, -0.1, 0.1, 4.05, 0.6]] }, rand));
  // round shaft with the shuttering marks of its pours and slot windows
  const x = 1.06,
    z = -0.4;
  clad(b, 'concrete', G.cyl(0.18, 0.18, 4.95, 18, { base: true, open: true }), CONCRETE, { at: [x, 0, z], to: LIGHT });
  for (let i = 1; i < 16; i++) b.add(G.torus(0.181, 0.005, 3, 18), SEAM, { at: [x, i * 0.3, z], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 13; i++) {
    const a = -0.5 + (i % 4) * 0.33;
    b.add(pane(0.032, 0.11), '#3c4250', { at: [x + 0.183 * Math.sin(a), 0.75 + i * 0.3, z + 0.183 * Math.cos(a)], rot: [0, a, 0], to: '#a09aa0' });
  }
  b.sub({ at: [x, 4.98, z] }, (p) => restaurant(p, 0));
  // the bridge between the towers
  cast(b, 1.46, 3.76, -0.42, 0.7, 0.2, 0.52, PALE, LIGHT);
  box(b, '#343a48', 1.46, 3.97, -0.42, 0.7, 0.22, 0.44);
  for (let i = 0; i < 7; i++) {
    b.add(pane(0.078, 0.18), GLASS[i % 4], { at: [1.16 + i * 0.1, 3.97, -0.198], to: SKY[i % 4] });
    box(b, LIGHT, 1.11 + i * 0.1, 3.97, -0.19, 0.016, 0.22, 0.02);
  }
  cast(b, 1.46, 4.12, -0.42, 0.72, 0.09, 0.54, PALE, LIGHT);
  for (const s of [-1, 1]) b.add(G.extrude([[0, 0], [0.16, 0], [0, -0.16]], 0.4), PALE, { at: [1.46 + s * 0.33, 3.66, -0.42], rot: [0, s > 0 ? Math.PI : 0, 0], to: LIGHT });
}

// The low concrete kiosk on the pavement in front, with its newsstand.
export function kiosk(b) {
  cast(b, 0, 0.22, 0, 0.86, 0.44, 0.5, PALE, LIGHT);
  box(b, LIGHT, 0, 0.45, 0.02, 0.98, 0.05, 0.64, '#f0e8e0');
  for (const x of [-0.05, 0.26]) {
    b.add(pane(0.2, 0.32), LIGHT, { at: [x, 0.17, 0.252] });
    b.add(pane(0.17, 0.3), '#3f6a48', { at: [x, 0.165, 0.256], to: '#74a070' });
    for (const y of [0.1, 0.2]) b.add(pane(0.13, 0.07), '#55805a', { at: [x, y, 0.259], to: '#9cc490' });
  }
  b.add(pane(0.24, 0.17), LIGHT, { at: [-0.29, 0.27, 0.252] });
  b.add(pane(0.21, 0.14), '#5c4a48', { at: [-0.29, 0.275, 0.256], to: '#f0c890' });
  box(b, '#a8704a', -0.29, 0.18, 0.29, 0.26, 0.02, 0.08);
  for (let i = 0; i < 6; i++) b.add(pane(0.032, 0.045), ['#d8584a', '#fff0d8', '#5c8ab0', '#f0c050', '#fff0d8', '#5c8a6a'][i], { at: [-0.375 + i * 0.034, 0.22, 0.262] });
}
