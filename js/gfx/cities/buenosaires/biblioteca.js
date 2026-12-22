/**
 * The Biblioteca Nacional: Clorindo Testa's concrete reading rooms held high on
 * four great legs, with the hanging auditorium, bands of blue glass behind
 * mullions, sun hoods, the yellow roof and its round and square water towers;
 * and the terraced park it stands in, with retaining walls, stairs and lawns.
 * The front stands on z = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { railing } from './parts.js';
import { section, taper } from './rods.js';

const RAW = '#8b8078',
  PALE = '#cfc3b4',
  LIGHT = '#e8dccb',
  DARK = '#5a524e',
  YELLOW = '#e8a81c',
  GLASS = ['#2e5688', '#3c6ca4', '#264a78', '#4c80b8'],
  SKY = ['#8cb8e0', '#b0d4f0', '#6c9ccc', '#cce4f4'];
const cast = (b, x, y, z, w, h, d, low = RAW, high = PALE) => clad(b, 'concrete', G.box(w, h, d), low, { at: [x, y, z], to: high });

// A band of glass: two rows of panes, mullions and an odd blind.
function glazing(b, x, y, z, w, h, n, rand, rows = 2) {
  b.add(pane(w, h), '#20303e', { at: [x, y + h / 2, z] });
  const dx = w / n,
    dy = h / rows;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < rows; j++) {
      const k = Math.floor(rand() * 4),
        u = x + ((i + 0.5) / n - 0.5) * w,
        v = y + (j + 0.5) * dy;
      b.add(pane(dx - 0.014, dy - 0.012), GLASS[k], { at: [u, v, z + 0.004], to: SKY[k] });
      if (rand() < 0.16) b.add(pane(dx - 0.014, dy * 0.45), '#ded6c6', { at: [u, v + dy * 0.24, z + 0.007], to: '#f6f0e2' });
    }
}

export function biblioteca(b, rand) {
  const LH = 0.92,
    W = 3.1;
  // four flaring legs and the lift core between them, under the slab
  for (const e of [-1, 1])
    for (const z of [-0.28, -0.98]) {
      clad(b, 'concrete', taper(0.27, LH, 0.3, 0.42, 0.36), RAW, { at: [e * 0.72, 0, z], to: PALE });
      for (let i = 1; i < 4; i++) b.add(pane(0.005, LH), DARK, { at: [e * 0.72 + (i / 4 - 0.5) * 0.3, LH / 2, z + 0.17] });
      b.add(G.extrude([[0, 0], [0.62, 0], [0.62, -0.05], [0, -0.3]], 0.12), RAW, { at: [e * 0.86, LH + 0.02, z], rot: [0, e > 0 ? 0 : Math.PI, 0], to: PALE });
    }
  cast(b, 0, LH / 2, -0.75, 0.52, LH, 0.4, DARK, RAW);
  b.add(pane(0.1, LH - 0.1), '#f0b830', { at: [0.2, LH / 2, -0.548] });
  for (let i = 0; i < 5; i++) b.add(pane(0.2, 0.08), GLASS[i % 4], { at: [-0.1, 0.12 + i * 0.17, -0.548], to: SKY[i % 4] });
  // the hanging auditorium with its strip of windows and thin white hangers
  cast(b, -0.02, LH - 0.17, -0.2, 0.98, 0.1, 0.44);
  glazing(b, -0.02, LH - 0.11, 0.0, 0.94, 0.12, 8, rand, 1);
  cast(b, -0.02, LH + 0.0, -0.2, 1.0, 0.06, 0.46, PALE, LIGHT);
  for (const u of [-0.42, -0.14, 0.14, 0.38]) b.add(G.cyl(0.012, 0.012, 0.13, 6), '#f4f0e8', { at: [u, LH + 0.08, 0] });
  // underside with its ribs
  b.add(section([[-0.02, 0], [-1.3, 0], [-1.44, 0.15], [0.14, 0.15]], W - 0.4), DARK, { at: [0, LH + 0.1, 0], to: RAW });
  for (let i = 0; i < 9; i++) box(b, RAW, (i / 8 - 0.5) * (W - 0.5), LH + 0.17, 0.06, 0.05, 0.13, 0.2, PALE);
  // first deck: a deep balcony and a ribbon of windows
  const y1 = LH + 0.25;
  cast(b, 0, y1 + 0.13, -0.62, W, 0.26, 1.56);
  for (const e of [-1, 1]) b.add(G.extrude([[0, 0], [0.24, 0.05], [0.24, 0.24], [0, 0.26]], 1.3), RAW, { at: [e * (W / 2), y1, -0.66], rot: [0, e > 0 ? 0 : Math.PI, 0], to: PALE });
  for (let i = 1; i < 10; i++) b.add(pane(0.006, 0.26), DARK, { at: [(i / 10 - 0.5) * W, y1 + 0.13, 0.162] });
  glazing(b, 0, y1 + 0.27, 0.03, W - 0.36, 0.17, 17, rand, 1);
  for (let i = 0; i <= 17; i++) box(b, PALE, (i / 17 - 0.5) * (W - 0.36), y1 + 0.355, 0.045, 0.016, 0.17, 0.03, LIGHT);
  // second deck: blank concrete under two long sun hoods
  const y2 = y1 + 0.45;
  cast(b, 0, y2 + 0.15, -0.66, W - 0.12, 0.3, 1.44, RAW, LIGHT);
  for (const [x, w] of [[-0.78, 1.16], [0.86, 1.0]]) {
    b.add(pane(w, 0.1), '#263848', { at: [x, y2 + 0.2, 0.063], to: '#5c88b0' });
    for (let i = 1; i < 6; i++) b.add(pane(0.008, 0.1), PALE, { at: [x + (i / 6 - 0.5) * w, y2 + 0.2, 0.067] });
    b.add(section([[0.17, 0], [0, 0], [0, 0.11], [0.17, 0.06]], w + 0.08), YELLOW, { at: [x, y2 + 0.05, 0.06], to: LIGHT });
  }
  for (let i = 0; i < 12; i++) b.add(pane(0.014, 0.014), DARK, { at: [(i / 11 - 0.5) * (W - 0.3), y2 + 0.03, 0.064] });
  // third deck: the great reading room behind tall panes
  const y3 = y2 + 0.3;
  cast(b, 0, y3 + 0.03, -0.6, W + 0.06, 0.07, 1.6, PALE, LIGHT);
  glazing(b, 0, y3 + 0.07, 0.1, W - 0.1, 0.42, 14, rand, 3);
  for (let i = 0; i <= 14; i++) box(b, '#6c6862', (i / 14 - 0.5) * (W - 0.1), y3 + 0.28, 0.12, i % 2 ? 0.014 : 0.026, 0.42, 0.04, PALE);
  box(b, DARK, 0, y3 + 0.28, -0.66, W - 0.12, 0.42, 1.44);
  cast(b, 0, y3 + 0.545, -0.6, W + 0.08, 0.13, 1.64, RAW, LIGHT);
  for (let i = 1; i < 12; i++) b.add(pane(0.006, 0.13), DARK, { at: [(i / 12 - 0.5) * W, y3 + 0.545, 0.224] });
  // roof: the yellow vault, saw-tooth skylights, round and square towers
  const y4 = y3 + 0.61;
  b.add(section([[0, 0], [-0.9, 0], [-0.9, 0.17], [-0.12, 0.17], [-0.03, 0.12]], W * 0.6), '#d49410', { at: [0.12, y4, -0.1], to: '#ffd04c' });
  for (let i = 0; i < 5; i++) b.add(section([[0.13, 0], [-0.13, 0], [-0.13, 0.09]], 0.24), RAW, { at: [-0.62 + i * 0.36, y4 + 0.17, -0.5], to: LIGHT });
  clad(b, 'concrete', G.cyl(0.13, 0.13, 0.36, 16, { base: true }), RAW, { at: [-0.86, y4, -0.45], to: LIGHT });
  b.add(G.cyl(0.145, 0.145, 0.03, 16, { base: true }), LIGHT, { at: [-0.86, y4 + 0.35, -0.45] });
  cast(b, 0.98, y4 + 0.23, -0.55, 0.46, 0.46, 0.46);
  box(b, LIGHT, 0.98, y4 + 0.47, -0.55, 0.5, 0.03, 0.5);
  for (let i = 0; i < 3; i++) b.add(pane(0.09, 0.05), '#33404c', { at: [0.84 + i * 0.14, y4 + 0.34, -0.316] });
  b.add(G.cyl(0.006, 0.01, 0.4, 4, { base: true }), '#6c7076', { at: [1.05, y4 + 0.48, -0.55] });
  for (let i = 0; i < 3; i++) box(b, '#6c7076', 1.05, y4 + 0.62 + i * 0.09, -0.55, 0.12, 0.006, 0.006);
}

/** The park below: two walls with lawns and a stair between them. `y` is its top. */
export function terrace(b, w, y, rand) {
  const walls = [[0, y * 0.52, 1.1], [-1.1, y, 4.2]];
  for (const [z, h, d] of walls) {
    clad(b, 'stone', G.box(w, h, d), '#8f8478', { at: [0, h / 2, z - d / 2], to: '#d8cbb8' });
    box(b, '#b8ac9c', 0, h + 0.012, z - 0.03, w + 0.04, 0.04, 0.12, '#efe6d6');
    b.add(G.box(w - 0.06, 0.03, d - 0.12), '#4e8a36', { at: [0, h + 0.012, z - d / 2 - 0.05], to: '#88ba52' });
  }
  // stairs climb across the middle, between low cheeks
  for (const [z, from, to] of [[0, 0, walls[0][1]], [-1.1, walls[0][1], y]]) {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const h = from + ((to - from) * (i + 1)) / n;
      box(b, i % 2 ? '#cfc2b0' : '#e0d5c4', 0.1, (h + from) / 2, z + 0.42 - i * 0.045, 0.66, h - from, 0.05, '#f4ecdc');
    }
    for (const e of [-1, 1]) b.add(section([[0.46, 0], [0, 0], [0, to - from + 0.05], [0.46, 0.09]], 0.07), '#a89c8c', { at: [0.1 + e * 0.37, from, z], to: '#e4d9c8' });
  }
  railing(b, -w / 2 + 0.05, -0.32, y + 0.03, -1.14, 0.12, '#33403c', 0.05);
  railing(b, 0.52, w / 2 - 0.05, y + 0.03, -1.14, 0.12, '#33403c', 0.05);
  for (let i = 0; i < 26; i++) {
    const u = (rand() - 0.5) * (w - 0.3);
    if (Math.abs(u - 0.1) < 0.5) continue;
    b.add(G.ico(0.07 + rand() * 0.06, 0), '#3c7432', { at: [u, walls[0][1] + 0.06, -0.12 - rand() * 0.2], rot: [i, i, 0], to: mix('#86b850', '#b49af0', i % 4 === 0 ? 0.9 : 0) });
  }
}
