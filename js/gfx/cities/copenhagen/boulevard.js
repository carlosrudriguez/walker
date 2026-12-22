/**
 * The boulevard west of City Hall Square, seen on wide screens: cycle racks,
 * a sausage wagon with its customers, the old green telephone kiosk, a flower
 * stall, a poster column, benches, lamps and street trees. y = 0 is the
 * pavement. Uses kit.js, ./parts.js, ./folk.js and ../shared/.
 */
import { G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { flowers, tree, FRESH } from '../shared/plants.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, arched, finial, lantern, rod } from './parts.js';
import { bulbs } from './nimb.js';
import { bicycle, folk } from './folk.js';

/** The sausage wagon: a white cart with its hatch open under a striped roof. */
function sausageWagon(b) {
  b.add(G.rbox(0.86, 0.4, 0.4, 0.05), '#d8cfbe', { at: [0, 0.32, 0], to: '#fffaf0' });
  box(b, '#c5283a', 0, 0.2, 0.003, 0.865, 0.06, 0.404, '#e4584a');
  b.add(pane(0.56, 0.19), '#5c3a26', { at: [-0.06, 0.4, 0.203], to: '#ffd898', ...FINE });
  box(b, '#e8e0d0', -0.06, 0.3, 0.25, 0.62, 0.016, 0.1, '#ffffff');
  for (let i = 0; i < 10; i++) b.add(G.box(0.072, 0.014, 0.22), i % 2 ? '#fff4dc' : '#c5283a', { at: [-0.38 + i * 0.072, 0.525, 0.28], rot: [0.35, 0, 0], ...FINE });
  // the vendor, red sausages on the board, mustard and ketchup
  b.add(G.cyl(0.03, 0.04, 0.11, 6, { base: true }), '#fffaf0', { at: [-0.18, 0.31, 0.215], ...FINE });
  b.add(G.ico(0.03, 0), '#f2c8a4', { at: [-0.18, 0.445, 0.215], ...FINE });
  b.add(G.cyl(0.026, 0.03, 0.03, 7), '#ffffff', { at: [-0.18, 0.478, 0.215], ...FINE });
  for (let i = 0; i < 4; i++) rod(b, [0.02 + i * 0.045, 0.316, 0.26], [0.045 + i * 0.045, 0.318, 0.29], 0.01, '#c8382c', { to: '#f07c58', mat: 'fine' });
  for (const [x, c] of [[0.2, '#f0b820'], [0.235, '#c5283a']]) b.add(G.cone(0.012, 0.06, 6, { base: true }), c, { at: [x, 0.31, 0.27], ...FINE });
  for (const x of [-0.27, 0.27]) b.add(G.cyl(0.085, 0.085, 0.05, 14), '#22262a', { at: [x, 0.085, 0.19], rot: [Math.PI / 2, 0, 0], to: '#4c5258' });
  // a sausage on the roof
  b.add(G.sphere(0.05, 9, 7), '#b8382c', { at: [0, 0.6, 0], scale: [3.4, 1, 1], to: '#f08060' });
  b.add(G.sphere(0.052, 9, 6), '#c08a48', { at: [0, 0.575, 0], scale: [2.8, 0.9, 1.2], to: '#f0c888' });
  rod(b, [0.43, 0.16, 0], [0.62, 0.1, 0], 0.012, '#4c5258');
}

/** The telephone kiosk of 1896: green timber, small panes and a copper cap. */
function kiosk(b) {
  const green = '#23503f',
    light = '#4c8a70';
  b.add(G.cyl(0.24, 0.25, 0.05, 6, { base: true }), PAL.granite, { to: PAL.graniteLight });
  b.add(G.cyl(0.205, 0.205, 0.55, 6, { base: true }), green, { at: [0, 0.05, 0], rot: [0, Math.PI / 6, 0], to: light });
  for (const a of [-1.047, 0, 1.047]) b.sub({ rot: [0, a, 0] }, (p) => arched(p, 0, 0.26, 0.13, 0.27, { z: 0.179, frame: '#7cb89c', bars: 2, low: '#4c5c54', high: '#ffe8b4' }));
  b.add(G.cyl(0.26, 0.25, 0.03, 6, { base: true }), green, { at: [0, 0.6, 0], rot: [0, Math.PI / 6, 0], to: light });
  clad(b, 'copper', G.lathe([[0.26, 0.63], [0.2, 0.7], [0.1, 0.76], [0.075, 0.86], [0.1, 0.88], [0.03, 0.97]], 6), PAL.copper, { rot: [0, Math.PI / 6, 0], to: PAL.copperLight });
  finial(b, 0.96, 0.018, 0.09);
}

function posterColumn(b) {
  b.add(G.cyl(0.15, 0.17, 0.08, 14, { base: true }), '#23503f', { to: '#4c8a70' });
  b.add(G.cyl(0.13, 0.13, 0.56, 14, { base: true }), '#d8cdb8', { at: [0, 0.08, 0], to: '#fff8e8' });
  [['#c5283a', -0.5, 0.22], ['#2f6fb0', 0.12, 0.26], ['#f0bd3e', 0.72, 0.2], ['#3f8f55', -0.35, 0.5], ['#e87a3c', 0.36, 0.52]].forEach(([c, a, y]) => b.sub({ rot: [0, a, 0] }, (p) => {
    p.add(pane(0.11, 0.17), c, { at: [0, y, 0.133], to: mix(c, '#ffffff', 0.4), ...FINE });
    p.add(G.cyl(0.03, 0.03, 0.004, 8), '#fff8e8', { at: [0, y + 0.02, 0.135], rot: [Math.PI / 2, 0, 0], ...FINE });
  }));
  clad(b, 'copper', G.lathe([[0.18, 0.64], [0.17, 0.68], [0.08, 0.76], [0.02, 0.84]], 12), PAL.copper, { to: PAL.copperLight });
}

function flowerStall(b, rand) {
  for (const e of [-1, 1]) rod(b, [e * 0.36, 0, 0], [e * 0.36, 0.5, 0], 0.012, '#8a5c38', { to: '#c79a64' });
  for (let i = 0; i < 9; i++) b.add(G.box(0.088, 0.012, 0.36), i % 2 ? '#fff4dc' : '#3f8f55', { at: [-0.352 + i * 0.088, 0.53, 0.05], rot: [0.32, 0, 0], ...FINE });
  for (let k = 0; k < 3; k++) {
    box(b, '#8a5c38', 0, 0.05 + k * 0.075, 0.18 - k * 0.11, 0.72, 0.1, 0.1, '#c79a64');
    flowers(b, 0, 0.09 + k * 0.075, 0.18 - k * 0.11, 0.7, 0.09, rand, [['#d6453f', '#f6d94a', '#8a68c8', '#fff4e4'], ['#f4a0b8', '#fff4e4', '#d6453f', '#f6c14a'], ['#f6d94a', '#8a68c8', '#f4a0b8', '#e87a3c']][k]);
  }
  bulbs(b, [-0.38, 0.465, 0.225], [0.38, 0.465, 0.225], 0.1, 0.018);
}

/** From x0 = -23 to the edge of the square; z runs from the houses to the road. */
export function boulevard(b, rand) {
  clad(b, 'setts', G.box(14.6, 0.014, 3.4, { base: true }), '#b0a694', { at: [-19.4, 0, -2.75], to: '#cfc5b2' });
  for (const z of [-3.48, -1.55]) box(b, '#e8dfcd', -19.4, 0.012, z, 14.6, 0.024, 0.05, undefined, 'fine');
  for (let i = 0; i < 14; i++) box(b, '#e8dfcd', -26.1 + i * 1.05, 0.011, -2.52, 0.04, 0.022, 1.9, undefined, 'fine');
  for (let i = 0; i < 5; i++) tree(b, -21.6 + i * 2.1, 0.01, -2.75 - (i % 2) * 0.12, 0.92, rand, { kind: i % 2 ? 'chestnut' : 'lime', crown: FRESH, bed: true });
  b.sub({ at: [-14.25, 0.01, -2.0], rot: [0, 0.18, 0] }, sausageWagon);
  b.sub({ at: [-16.35, 0.01, -1.9] }, kiosk);
  b.sub({ at: [-12.75, 0.01, -2.55] }, posterColumn);
  b.sub({ at: [-18.3, 0.01, -1.9], rot: [0, 0.1, 0] }, (p) => flowerStall(p, rand));
  for (const x of [-20.6, -17.35, -15.3, -13.3]) lantern(b, x, 0.01, -1.35, 0.55);
  for (let i = 0; i < 12; i++) bicycle(b, -21.6 + i * 0.2, 0.01, -1.2, ['#c5283a', '#2f6fb0', '#20242a', '#3f8f55', '#e9e2d0', '#d98a2f'][(i * 5) % 6], 0.5, 1);
  for (const x of [-19.6, -15.35]) {
    box(b, '#8a5c38', x, 0.1, -1.7, 0.4, 0.018, 0.1, '#c79a64');
    box(b, '#8a5c38', x, 0.16, -1.75, 0.4, 0.07, 0.014, '#c79a64');
    for (const e of [-1, 1]) box(b, PAL.iron, x + e * 0.15, 0.05, -1.7, 0.016, 0.1, 0.09);
  }
  for (const [x, z] of [[-14.5, -1.55], [-14.35, -1.48], [-14.05, -1.5], [-18.0, -1.5], [-18.45, -1.45]]) folk(b, x, 0.01, z, rand, 0.95);
  for (let i = 0; i < 20; i++) folk(b, -22 + rand() * 9.6, 0.01, -3.3 - rand() * 0.9, rand, 0.9);
}
