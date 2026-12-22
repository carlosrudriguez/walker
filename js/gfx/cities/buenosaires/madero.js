/**
 * Puerto Madero: the red-brick dock warehouses with arched windows, granite
 * string courses, iron balconies, loading beams, stair towers, slate roofs with
 * skylights, and the restaurants with awnings and parasols under them; and the
 * glass towers on the skyline, round, slanted, plain and with a mast. Fronts
 * stand on z = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { cornice, railing, win } from './parts.js';
import { bud, rod, section, wedge } from './rods.js';

const BRICK = '#a03c28',
  BRICK_LIGHT = '#d8694a',
  GRANITE = '#e6d6bc',
  WHITE = '#fff4e2';

/** A parasol with a round table and two chairs, on the ground at x, z. */
export function parasol(b, x, z, c, c2, s = 1) {
  b.sub({ at: [x, 0, z], scale: s }, (p) => {
    p.add(G.cyl(0.009, 0.009, 0.44, 5, { base: true }), '#e8e0d0');
    p.add(G.cyl(0.095, 0.095, 0.014, 12), '#fff8ec', { at: [0, 0.17, 0] });
    for (let i = 0; i < 8; i++) {
      const [a, e] = [(i / 8) * 6.283, ((i + 1) / 8) * 6.283];
      p.add(wedge(0.24, 0.11, a, e), i % 2 ? c : c2, { at: [0, 0.39, 0] });
    }
    p.add(G.sphere(0.014, 6, 4), c, { at: [0, 0.505, 0] });
    for (const e of [-1, 1]) {
      box(p, '#5c4438', e * 0.16, 0.1, 0.02, 0.075, 0.014, 0.075, '#a07850');
      box(p, '#5c4438', e * 0.195, 0.16, 0.02, 0.012, 0.12, 0.075, '#a07850');
      for (const u of [-1, 1]) box(p, '#3c3430', e * 0.16 + u * 0.03, 0.05, 0.05, 0.01, 0.1, 0.01);
    }
  });
}
/** A warehouse from x = 0 to w. */
export function warehouse(b, w, rand, { floors = 3, tower = 1, awning = '#2f6a50', gable = false } = {}) {
  const bays = Math.round(w / 0.44),
    dx = w / bays,
    F = 0.42,
    base = 0.62,
    top = base + floors * F,
    d = 1.3;
  clad(b, 'brick', G.box(w, top, d), BRICK, { at: [w / 2, top / 2, -d / 2], to: BRICK_LIGHT });
  box(b, '#7c7068', w / 2, 0.05, 0.012, w + 0.03, 0.1, 0.05, '#b0a498');
  box(b, GRANITE, w / 2, base, 0.02, w + 0.03, 0.036, 0.06, WHITE);
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * dx;
    // the restaurant arcade: wide arches with doors, awnings and a warm light
    win(b, x, 0.08, dx * 0.6, 0.42, rand, { arch: true, frame: '#26443c', trim: GRANITE, edge: 0.03, rows: 2, cols: 3, sill: false, blind: 0 });
    if (i % 3 !== 2) {
      b.add(section([[0.2, 0], [0, 0.1], [0, 0.12], [0.2, 0.018]], dx * 0.78), awning, { at: [x, 0.42, 0.01], to: mix(awning, '#ffffff', 0.3) });
      for (let k = 0; k < 5; k++) b.add(pane((dx * 0.78) / 5 - 0.004, 0.034), k % 2 ? WHITE : awning, { at: [x + ((k + 0.5) / 5 - 0.5) * dx * 0.78, 0.415, 0.215] });
    }
    for (let f = 0; f < floors; f++) {
      const y = base + f * F;
      if (i % 3 === 1 && f < floors - 1) {
        // the old loading doors, glazed, with iron balconies
        win(b, x, y + 0.045, dx * 0.5, 0.31, rand, { arch: true, frame: WHITE, trim: GRANITE, edge: 0.024, rows: 3, cols: 3, sill: false });
        box(b, GRANITE, x, y + 0.03, 0.055, dx * 0.82, 0.022, 0.12);
        railing(b, x - dx * 0.4, x + dx * 0.4, y + 0.035, 0.11, 0.1, '#26302e', 0.045);
        if (rand() < 0.6) for (const e of [-1, 1]) b.add(bud(0.034), '#4c8a3c', { at: [x + e * dx * 0.24, y + 0.09, 0.075], to: rand() < 0.5 ? '#f07a90' : '#a4cc5c' });
      } else win(b, x, y + 0.11, dx * 0.4, 0.22, rand, { arch: true, frame: WHITE, trim: GRANITE, edge: 0.024, rows: 2, cols: 2 });
    }
  }
  for (let i = 0; i <= bays; i++) if (i % 3 === 0) box(b, BRICK, Math.min(w - 0.03, Math.max(0.03, i * dx)), (base + top) / 2, 0.016, 0.07, top - base, 0.036, BRICK_LIGHT);
  for (let f = 1; f < floors; f++) box(b, GRANITE, w / 2, base + f * F, 0.01, w + 0.01, 0.018, 0.03);
  // corbelled brick, cornice and a slate roof with skylights
  const teeth = Math.round(w / 0.09);
  for (let i = 0; i < teeth; i++) b.add(pane(0.045, 0.05), i % 2 ? '#e87c5a' : BRICK, { at: [((i + 0.5) / teeth) * w, top - 0.025, 0.012] });
  cornice(b, 0, w, top + 0.005, 0, GRANITE, { to: WHITE, dentils: false, out: 0.05 });
  clad(b, 'slate', section([[0.06, 0], [-1.36, 0], [-0.65, 0.48]], w + 0.06), '#4c5868', { at: [w / 2, top + 0.08, 0], to: '#98a4b4' });
  box(b, '#a8b2bc', w / 2, top + 0.56, -0.65, w + 0.06, 0.03, 0.06);
  for (let i = 0; i < bays - 1; i += 2) {
    const x = (i + 1) * dx;
    b.sub({ at: [x, top + 0.31, -0.27], rot: [-0.98, 0, 0] }, (p) => {
      p.add(G.box(0.26, 0.26, 0.03), WHITE);
      for (const e of [-1, 1]) p.add(pane(0.105, 0.22), '#4c86b8', { at: [e * 0.058, 0, 0.017], to: '#c4e4f8' });
    });
  }
  for (const u of [0.24, 0.68]) {
    b.add(G.cyl(0.04, 0.05, 0.17, 8, { base: true }), '#8a949c', { at: [w * u, top + 0.42, -0.6], to: '#ccd4d8' });
    b.add(G.cone(0.07, 0.05, 8, { base: true }), '#a4aeb4', { at: [w * u, top + 0.6, -0.6] });
  }
  if (tower) {
    // the stair tower
    const tw = 0.62,
      x = tower > 0 ? w - tw / 2 + 0.02 : tw / 2 - 0.02,
      h = top + 0.42;
    clad(b, 'brick', G.box(tw, h, 0.7), BRICK, { at: [x, h / 2, -0.26], to: '#e07a56' });
    for (const e of [-1, 1]) box(b, BRICK_LIGHT, x + e * (tw / 2 - 0.03), h / 2, 0.1, 0.075, h, 0.03);
    for (let f = 0; f < floors + 1; f++) for (const e of [-1, 1]) win(b, x + e * 0.11, 0.26 + f * F, 0.11, 0.25, rand, { z: 0.09, arch: true, frame: WHITE, trim: GRANITE, edge: 0.02, cols: 1, rows: 2 });
    porthole(b, x, h - 0.17, 0.1);
    cornice(b, x - tw / 2, x + tw / 2, h, 0.09, GRANITE, { to: WHITE, out: 0.05, dentils: false });
    clad(b, 'slate', G.pyramid(tw + 0.1, 0.42, 0.8), '#4c5868', { at: [x, h + 0.09, -0.26], to: '#a4b0c0' });
    b.add(G.cyl(0.007, 0.01, 0.24, 5, { base: true }), '#e8bc58', { at: [x, h + 0.49, -0.26] });
  }
  if (gable) {
    // a stepped gable with its hoist beam
    const x = w * 0.42;
    b.add(G.extrude([[-0.44, 0], [0.44, 0], [0.44, 0.13], [0.28, 0.13], [0.28, 0.29], [0.14, 0.29], [0.14, 0.42], [-0.14, 0.42], [-0.14, 0.29], [-0.28, 0.29], [-0.28, 0.13], [-0.44, 0.13]], 0.12), BRICK, { at: [x, top + 0.06, 0], to: '#e07a56' });
    for (const [u, v, l] of [[0, 0.43, 0.3], [-0.36, 0.14, 0.18], [0.36, 0.14, 0.18], [-0.21, 0.3, 0.16], [0.21, 0.3, 0.16]]) box(b, WHITE, x + u, top + 0.065 + v, 0.0, l, 0.022, 0.16);
    win(b, x, top + 0.13, 0.13, 0.2, rand, { z: 0.061, arch: true, frame: WHITE, trim: GRANITE });
    box(b, '#3c3230', x, top + 0.4, 0.14, 0.03, 0.03, 0.24);
    rod(b, [x, top + 0.39, 0.24], [x, top + 0.18, 0.24], 0.004, 0.004, '#3c3230', 'matte', 3);
  }
}
function porthole(b, x, y, z) {
  b.add(G.torus(0.07, 0.016, 4, 11), GRANITE, { at: [x, y, z + 0.005] });
  b.add(G.cyl(0.066, 0.066, 0.006, 14), '#3a4860', { at: [x, y, z + 0.004], rot: [Math.PI / 2, 0, 0], to: '#a8c0d4' });
  b.add(pane(0.13, 0.008), WHITE, { at: [x, y, z + 0.01] });
  b.add(pane(0.008, 0.13), WHITE, { at: [x, y, z + 0.01] });
}

/**
 * A glass tower, w wide and h tall, centred on x = 0. `kind`: 'slant', 'round',
 * 'mast', 'plain' or 'balcony'; the panes mirror sky, clouds and neighbours.
 */
export function glassTower(b, w, h, rand, { kind = 'plain', low = '#28547e', high = '#9cc8ea', line = '#dce8ee', d = 0.8 } = {}) {
  const F = 0.23,
    n = Math.floor(h / F),
    cols = Math.round(w / 0.16),
    first = Math.floor(0.7 / F); // the storeys below stand behind other houses
  box(b, '#c8c4bc', 0, 0.1, 0, w + 0.24, 0.2, d + 0.24, '#f0ece4');
  const tone = (i, j) => {
    const k = i / n,
      wave = 0.5 + 0.5 * Math.sin(j * 0.8 + i * 0.33 + w * 9);
    return mix(low, high, Math.min(1, k * 0.62 + wave * 0.3 + (rand() < 0.1 ? 0.25 : 0) + rand() * 0.08));
  };
  if (kind === 'round') {
    const seg = 18;
    b.add(G.cyl(w / 2 - 0.01, w / 2 - 0.01, h, seg, { base: true }), low, { at: [0, 0.2, 0], to: high });
    for (let i = first; i < n; i++) {
      for (let j = 0; j < 9; j++) {
        const a = -1.4 + (j / 8) * 2.8;
        b.add(pane((w * 2.8) / 16 - 0.012, F - 0.035), tone(i, j), { at: [(w / 2) * Math.sin(a), 0.2 + (i + 0.5) * F, (w / 2) * Math.cos(a)], rot: [0, a, 0] });
      }
      if (i % 2 === 0) b.add(G.cyl(w / 2 + 0.018, w / 2 + 0.018, 0.02, seg), line, { at: [0, 0.2 + i * F, 0] });
    }
    b.add(G.cyl(w / 2 + 0.03, w / 2 + 0.03, 0.06, seg), '#f4f6f6', { at: [0, 0.23 + h, 0] });
    b.add(G.cyl(w * 0.3, w * 0.34, 0.2, 16), '#b8c4cc', { at: [0, 0.35 + h, 0], to: '#eef2f4' });
    b.add(G.cyl(0.007, 0.012, 0.4, 5, { base: true }), '#8c98a0', { at: [0, 0.44 + h, 0] });
    return;
  }
  b.add(G.box(w, h, d, { base: true }), low, { at: [0, 0.2, 0], to: high });
  for (let i = first; i < n; i++) {
    const y = 0.2 + (i + 0.5) * F;
    for (let j = 0; j < cols; j++) b.add(pane(w / cols - 0.012, F - 0.03), tone(i, j), { at: [((j + 0.5) / cols - 0.5) * w, y, d / 2 + 0.006] });
    for (const e of [-1, 1]) for (let j = 0; j < 2; j++) b.add(pane(d / 2 - 0.014, F - 0.03), mix('#' + tone(i, j).getHexString(), '#1c3048', 0.25), { at: [e * (w / 2 + 0.006), y, ((j + 0.5) / 2 - 0.5) * d], rot: [0, (e * Math.PI) / 2, 0] });
    if (kind === 'balcony') {
      box(b, line, 0, 0.2 + i * F, d / 2 + 0.04, w * 0.62, 0.024, 0.1, '#ffffff');
      if (i) b.add(pane(w * 0.62, 0.05), '#a8d0e4', { at: [0, 0.235 + i * F, d / 2 + 0.09] });
    } else if (i % 3 === 0) box(b, line, 0, 0.2 + i * F, 0, w + 0.02, 0.018, d + 0.02);
  }
  for (const e of [-1, 1]) box(b, line, e * (w / 2), 0.2 + h / 2, d / 2, 0.03, h, 0.04, '#ffffff');
  if (kind !== 'balcony') for (let j = 1; j < 3; j++) box(b, line, (j / 3 - 0.5) * w, 0.2 + h / 2, d / 2 + 0.01, 0.014, h, 0.016, '#ffffff');
  const y = 0.2 + h;
  if (kind === 'slant') {
    b.add(section([[d / 2, 0], [-d / 2, 0], [-d / 2, 0.52]], w), mix(low, high, 0.5), { at: [0, y, 0], to: '#e4f2fa' });
    for (let j = 0; j <= 4; j++) b.add(G.tube([[(j / 4 - 0.5) * w, y, d / 2], [(j / 4 - 0.5) * w, y + 0.52, -d / 2]], 0.012, 1, 4), line);
  } else {
    box(b, '#f0f2f0', 0, y + 0.03, 0, w + 0.05, 0.06, d + 0.05);
    box(b, '#a8b4bc', 0, y + 0.13, 0, w * 0.6, 0.16, d * 0.6, '#dce4e8');
    for (const u of [-0.32, 0.3]) box(b, '#c4ccd0', w * u, y + 0.1, 0.1, 0.12, 0.09, 0.14, '#f0f2f0');
  }
  if (kind === 'mast') {
    b.add(G.cyl(0.008, 0.02, 0.74, 6, { base: true }), '#8c98a0', { at: [0, y + 0.2, 0] });
    for (let i = 0; i < 3; i++) box(b, '#d8dcdc', 0, y + 0.5 + i * 0.12, 0, 0.12 - i * 0.03, 0.01, 0.01);
    b.add(G.sphere(0.026, 6, 5), '#ff5a4a', { at: [0, y + 0.95, 0] });
  }
}
