/**
 * The Sagrada Família as a whole: nave with stained glass and baskets of mosaic
 * fruit, apse with its ring of chapels, the crossing with its six central
 * towers, eight bell towers, and the Glory front still in scaffolding. The
 * Nativity façade is in ./nativity.js, the towers in ./towers.js. Stands on
 * y = 0 with the façade on z = 0, centred on its middle door.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { archPane } from '../shared/shapes.js';
import { FINE, flat, gem, pane, saint, solid } from './sculpt.js';
import { bellTower, lantern } from './towers.js';
import { nativity } from './nativity.js';

const STONE = '#bd9762',
  PALE = '#efd8a8',
  WHITE = '#fff4da',
  FRUIT = ['#d8452f', '#f0b92c', '#4c9a5a', '#e8762c', '#a84a92'];
const AXIS = -1.75; // the middle of the nave

const wall = (b, x, y, z, w, h, d) => {
  clad(b, 'stone', G.box(w, h, d), STONE, { at: [x, y, z], to: PALE });
  b.add(G.box(w - 0.02, h - 0.02, d - 0.02), STONE, { at: [x, y, z] }); // the shadow
};

// A tall light whose glass runs from blue to orange, as the sun crosses the nave.
function light(b, x, y, z, w, h, low = '#2f5fae', high = '#f08a3a', turn = 0) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    flat(p, archPane(w + 0.05, h + 0.045), WHITE, [0, -0.015, 0.004]);
    flat(p, archPane(w, h), low, [0, 0, 0.008], high);
    for (const u of [-0.17, 0.17]) pane(p, u * w, h * 0.42, 0.011, 0.007, h * 0.84, '#5a4430');
    for (const v of [0.25, 0.5, 0.7]) pane(p, 0, h * v, 0.011, w, 0.007, '#5a4430');
    for (let i = 0; i < 7; i++) pane(p, ((i % 3) - 1) * w * 0.32, h * (0.12 + i * 0.1), 0.0095, w * 0.22, h * 0.07, ['#f4d060', '#d8452f', '#5ab4d8', '#6cb05c'][i % 4]);
    flat(p, G.cone(w * 0.2, 0.1, 4), PALE, [0, h + 0.07, 0.01]);
  });
}

function basket(b, x, y, z, i, s = 1) {
  b.add(G.pyramid(0.12 * s, 0.24 * s), PALE, { at: [x, y, z], to: WHITE, ...FINE });
  for (let k = 0; k < 5; k++) flat(b, gem(0.032 * s), FRUIT[(i + k) % 5], [x + 0.032 * s * Math.cos(k * 1.26), y + (0.25 + (k % 2) * 0.03) * s, z + 0.032 * s * Math.sin(k * 1.26)]);
  flat(b, gem(0.036 * s), FRUIT[i % 5], [x, y + 0.31 * s, z]);
}

function nave(b) {
  const [x0, x1] = [-2.6, 1.7],
    m = (x0 + x1) / 2,
    l = x1 - x0;
  wall(b, m, 1.0, AXIS, l, 2.0, 1.0);
  wall(b, m, 0.62, AXIS + 0.65, l, 1.24, 0.36);
  b.add(G.prism(1.06, 0.42, l + 0.04), '#c8b084', { at: [m, 2.0, AXIS], rot: [0, Math.PI / 2, 0], to: '#f0e0b8' });
  solid(b, m, 1.26, AXIS + 0.67, l + 0.04, 0.05, 0.42, PALE, WHITE);
  solid(b, m, 2.0, AXIS + 0.5, l + 0.04, 0.05, 0.08, PALE, WHITE);
  let i = 0;
  for (let x = x0 + 0.06; x <= x1; x += 0.36, i++) {
    if (x > -1.25 && x < 1.25) continue; // behind the façade
    solid(b, x, 0.7, AXIS + 0.86, 0.09, 1.4, 0.1, STONE, PALE);
    basket(b, x, 1.4, AXIS + 0.86, i);
    solid(b, x, 1.68, AXIS + 0.52, 0.06, 0.7, 0.06, STONE, PALE);
    basket(b, x, 2.03, AXIS + 0.52, i + 2, 0.8);
    light(b, x + 0.18, 0.2, AXIS + 0.83, 0.17, 0.44);
    light(b, x + 0.18, 0.76, AXIS + 0.83, 0.15, 0.32, '#3f8f8c', '#f2c230');
    light(b, x + 0.18, 1.36, AXIS + 0.5, 0.15, 0.42, '#b8372c', '#f2c230');
  }
}

function apse(b) {
  const x = 1.75;
  clad(b, 'stone', G.cyl(0.68, 0.72, 1.5, 16, { base: true }), STONE, { at: [x, 0, AXIS], to: PALE });
  b.add(G.cyl(0.66, 0.7, 1.48, 16, { base: true }), STONE, { at: [x, 0, AXIS] });
  clad(b, 'stone', G.cyl(0.46, 0.5, 0.6, 14, { base: true }), STONE, { at: [x - 0.05, 1.5, AXIS], to: PALE });
  b.add(G.cone(0.76, 0.3, 16, { base: true }), '#c8b084', { at: [x, 1.5, AXIS], to: '#ecdab0' });
  b.add(G.cone(0.52, 0.5, 14, { base: true }), '#c8b084', { at: [x - 0.05, 2.1, AXIS], to: '#fbecc8' });
  for (let i = 0; i < 7; i++) {
    const a = -0.55 + i * 0.36,
      at = (r) => [x + r * Math.sin(a), AXIS + r * Math.cos(a)];
    const [u, v] = at(0.75);
    // buttresses end in pinnacles of wild grasses
    b.add(G.cyl(0.045, 0.06, 1.5, 6, { base: true }), STONE, { at: [u, 0, v], to: PALE });
    b.add(G.lathe([[0.05, 0], [0.075, 0.09], [0.04, 0.24], [0.05, 0.3], [0, 0.55]], 6), PALE, { at: [u, 1.5, v], to: WHITE });
    flat(b, gem(0.036), FRUIT[i % 5], [u, 2.08, v]);
    if (i === 6) continue;
    const c = a + 0.18;
    light(b, x + 0.722 * Math.sin(c), 0.24, AXIS + 0.722 * Math.cos(c), 0.16, 0.5, '#2f5fae', '#7fc4d8', c);
    light(b, x + 0.7 * Math.sin(c), 0.94, AXIS + 0.7 * Math.cos(c), 0.14, 0.38, '#3f8f5c', '#f2e070', c);
    light(b, x - 0.05 + 0.49 * Math.sin(c), 1.62, AXIS + 0.49 * Math.cos(c), 0.11, 0.34, '#b8372c', '#f2c230', c);
    // gargoyles: the lizards and snails that the cloister had driven out
    flat(b, G.cone(0.022, 0.12, 4), STONE, [x + 0.8 * Math.sin(c), 1.42, AXIS + 0.8 * Math.cos(c)], undefined, [1.5, c, 0]);
  }
}

// The front on Carrer de Mallorca, still to be built: bare columns, planks,
// tubes and green netting, with builders at work.
function scaffolding(b) {
  const x = -2.72,
    steel = '#9aa6b0';
  wall(b, x + 0.08, 1.15, AXIS, 0.3, 2.3, 1.7);
  for (let i = 0; i < 4; i++) b.add(G.cyl(0.1, 0.11, 0.5 + (i % 2) * 0.16, 8, { base: true }), '#a8a296', { at: [x + 0.06, 2.3, AXIS + 0.7 - i * 0.4], to: '#dcd6c8' });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) flat(b, G.cyl(0.006, 0.006, 0.26, 3), '#a85a3a', [x + 0.02 + k * 0.08, 2.92 + (i % 2) * 0.1, AXIS + 0.7 - i * 0.4]);
  const front = AXIS + 0.98;
  for (const u of [-0.3, -0.1, 0.1, 0.3]) for (const z of [front, front - 0.14]) flat(b, G.box(0.014, 2.62, 0.014), steel, [x + u, 1.31, z]);
  for (let j = 1; j <= 6; j++) {
    const y = j * 0.42;
    for (const v of [0, 0.17]) flat(b, G.box(0.64, 0.012, 0.012), steel, [x, y + v, front]);
    b.add(G.box(0.64, 0.018, 0.16), '#c9a66a', { at: [x, y - 0.012, front - 0.07] });
    flat(b, G.box(0.24, 0.01, 0.01), steel, [x + (j % 2 ? -0.2 : 0.2), y - 0.2, front + 0.008], undefined, [0, 0, j % 2 ? 1.05 : -1.05]);
  }
  // the net hangs from the third lift
  flat(b, G.plane(0.4, 0.82), '#2f8a68', [x + 0.1, 1.72, front + 0.012], '#5fb894');
  for (let i = 0; i < 5; i++) pane(b, x - 0.06 + i * 0.08, 1.72, front + 0.014, 0.006, 0.82, '#2a7a5c');
  for (const [u, j, tone] of [[-0.2, 1, '#e8762c'], [0.16, 2, '#f2c230'], [-0.16, 5, '#e8762c']]) {
    saint(b, x + u, j * 0.42, front - 0.05, 0.2, { tone, light: '#f0c8a0', arms: 'wide' });
    flat(b, G.dome(0.024, 7, 3), '#ffffff', [x + u, j * 0.42 + 0.185, front - 0.046]);
  }
}

export function sagrada(b, rand) {
  nave(b);
  apse(b);
  scaffolding(b);
  // the transept behind the façade, and the crossing that carries the towers
  wall(b, 0, 0.95, -0.95, 1.24, 1.9, 1.5);
  b.add(G.prism(1.3, 0.4, 1.5), '#c8b084', { at: [0, 1.9, -0.95], to: '#f0e0b8' });
  wall(b, 0, 1.3, AXIS, 1.7, 2.6, 1.7);
  // Jesus, the four evangelists and Mary
  lantern(b, 0, AXIS, 5.05, { r: 0.52, top: 'cross', from: 1.6 });
  for (const [x, z, h, top] of [[-0.74, 0.5, 4.2, 'lion'], [0.74, 0.5, 4.2, 'bull'], [-0.7, -0.62, 4.32, 'man'], [0.7, -0.62, 4.32, 'eagle']]) lantern(b, x, AXIS + z, h, { r: 0.27, top, from: 1.4 });
  lantern(b, 1.5, AXIS - 0.05, 4.42, { r: 0.36, top: 'star', from: 1.4 });
  // the four towers of the Passion beyond the nave
  for (const [x, h, i] of [[-1.62, 3.45, 0], [-1.12, 3.75, 1], [1.02, 3.75, 2], [2.08, 3.45, 3]])
    bellTower(b, x, AXIS - 1.6, h, { r: 0.23, far: true, accent: FRUIT[(i * 2 + 1) % 5], tones: ['#c8ab7c', '#f3e2bc'] });
  // the four of the Nativity: Barnabas, Simon, Jude and Matthias
  for (const [x, h, accent, second] of [[-1.13, 3.42, '#d8452f', '#f0b92c'], [-0.45, 3.86, '#f0b92c', '#d8452f'], [0.45, 3.86, '#3f8f5c', '#f0b92c'], [1.13, 3.42, '#e8762c', '#3f74b8']]) bellTower(b, x, -0.22, h, { r: 0.285, accent, second });
  nativity(b, rand);
}
