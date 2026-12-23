/**
 * Berlin's town houses behind the landmarks: plain plastered fronts, blue
 * mansard roofs with dormers, and most lamps already lit. Distance is painted
 * in, so houses further back sink into the violet haze. Each block stands on
 * y = 0. Walls and roofs wear the plaster and slate of ../shared/skins.js. Uses
 * ./shapes.js and the mansard from ../shared/roofs.js.
 */
import { mulberry } from '../../kit.js';
import { box } from '../shared/streets.js';
import { pane } from '../shared/shapes.js';
import { slope } from '../shared/roofs.js';
import { clad } from '../shared/skins.js';
import { masonry, window_ } from './shapes.js';

// wall, wall in the light, roof, roof in the light, window glass, trim
const HAZE = {
  near: ['#b9b8cc', '#e8e8f0', '#40609a', '#7598cf', '#5f5c80', '#f4eaee'],
  mid: ['#7680b4', '#9ca6d8', '#365a9c', '#5c86c4', '#545a92', '#aab4e0'],
  far: ['#6a70b6', '#878ed0', '#4c5ca6', '#6a7ac2', '#5a5ea6', '#929ad8'],
};

/**
 * `h` is the height of the eaves, `rise` the height of the roof (0 for a flat
 * one with a parapet), `lit` the share of windows with their lamps on.
 */
export function block(b, { w, h, d = 1.6, bays, floors, haze = 'mid', rise = 0.42, lit = 0.6, attic = 0 }, rand) {
  const [wall, light, roof, roofLight, glass, trim] = HAZE[haze],
    near = haze === 'near';
  masonry(b, wall, 0, h / 2, -d / 2, w, h, d, light, 'plaster');
  const dx = (w - 0.12) / bays,
    dy = (h - 0.12) / floors;
  const ww = Math.min(0.17, dx * 0.5),
    hh = dy * 0.56;
  for (let i = 0; i < floors; i++) {
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * dx,
        y = 0.06 + (i + 0.22) * dy,
        on = rand() < lit;
      if (near) window_(b, x, y, 0, ww, hh, { lit: on, surround: trim, frame: '#4a3f52' });
      else {
        b.add(pane(ww, hh), on ? '#ffb43c' : glass, { at: [x, y + hh / 2, 0.006], to: on ? '#ffe27c' : wall, mat: on ? 'glow' : 'matte' });
        // glazing bars, a sill and a lintel
        b.add(pane(0.012, hh), '#5a4470', { at: [x, y + hh / 2, 0.01] });
        b.add(pane(ww, 0.01), '#5a4470', { at: [x, y + hh * 0.68, 0.01] });
        b.add(pane(ww + 0.06, 0.022), trim, { at: [x, y - 0.012, 0.012] });
        b.add(pane(ww + 0.06, 0.03), trim, { at: [x, y + hh + 0.016, 0.012] });
      }
    }
    if (near && i) box(b, trim, 0, i * dy + 0.05, 0.012, w, 0.016, 0.03);
    else if (i === 1) b.add(pane(w, 0.03), trim, { at: [0, i * dy + 0.045, 0.008] });
  }
  // the shade under the eaves, and a rainwater pipe
  b.add(pane(w, 0.05), glass, { at: [0, h - 0.05, 0.006] });
  b.add(pane(0.022, h - 0.05), roof, { at: [w / 2 - 0.05, h / 2, 0.016], to: roofLight });
  box(b, near ? trim : light, 0, h, -d / 2, w + 0.1, 0.05, d + 0.12);
  if (!rise) {
    box(b, roof, 0, h + 0.05, -d / 2, w + 0.02, 0.06, d + 0.04, roofLight);
    box(b, wall, w * 0.24, h + 0.17, -d * 0.6, 0.3, 0.22, 0.4, light);
    return;
  }
  clad(b, 'slate', slope(w + 0.04, d + 0.04, rise, rise * 0.4), roof, { at: [0, h + 0.02, -d / 2], to: roofLight });
  box(b, roof, 0, h + rise + 0.03, -d / 2, w - rise * 0.8 + 0.06, 0.035, d - rise * 0.8 + 0.06);
  const n = Math.max(2, Math.round(bays * 0.75));
  for (let j = 0; j < n; j++) {
    const x = ((j + 0.5) / n - 0.5) * (w - 0.24),
      on = rand() < lit * 0.6;
    box(b, light, x, h + rise * 0.48, -0.12, 0.17, rise * 0.55, 0.2);
    box(b, roof, x, h + rise * 0.79, -0.1, 0.21, 0.03, 0.26);
    b.add(pane(0.11, rise * 0.4), on ? '#ffb43c' : glass, { at: [x, h + rise * 0.48, -0.016], to: on ? '#ffe88a' : wall, mat: on ? 'glow' : 'matte' });
    if (near) b.add(pane(0.01, rise * 0.4), '#4a3f52', { at: [x, h + rise * 0.48, -0.01] });
  }
  for (const s of [-1, 1]) {
    box(b, wall, s * (w / 2 - 0.22), h + rise + 0.09, -d * 0.55, 0.16, 0.24, 0.16, light);
    for (const e of [-0.035, 0.035]) box(b, '#6a4a6c', s * (w / 2 - 0.22) + e, h + rise + 0.24, -d * 0.55, 0.045, 0.07, 0.05);
  }
  // a set-back top floor behind the roof
  if (attic) {
    masonry(b, wall, 0, h + rise + attic / 2, -d * 0.62, w * 0.68, attic, d * 0.5, light, 'plaster');
    box(b, roof, 0, h + rise + attic, -d * 0.62, w * 0.68 + 0.1, 0.05, d * 0.5 + 0.1, roofLight);
    for (let j = 0; j < 4; j++) b.add(pane(0.13, attic * 0.55), '#ffb43c', { at: [(j - 1.5) * w * 0.155, h + rise + attic * 0.5, -d * 0.37 + 0.006], to: '#ffe88a', mat: 'glow' });
  }
}

// Rows of houses for the streets beyond the composition on very wide screens.
export function terrace(b, { from, dir, n, z, haze, seed }) {
  const rand = mulberry(seed);
  let x = from;
  for (let i = 0; i < n; i++) {
    const w = 1.9 + rand() * 1.1;
    b.sub({ at: [x + (dir * w) / 2, 0, z] }, (p) => block(p, { w, h: 1.75 + rand() * 0.6, bays: Math.round(w / 0.38), floors: 4, haze, rise: rand() < 0.75 ? 0.42 : 0, attic: rand() < 0.3 ? 0.4 : 0 }, rand));
    x += dir * (w + 0.02);
  }
}
