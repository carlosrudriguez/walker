/**
 * Casa Amatller: stencilled plaster under a stepped Flemish gable of blue and
 * crimson tiles, carved doors with Saint George and the dragon, a gallery of
 * twisted columns, teal shutters and iron finials. Stands on y = 0 with the wall
 * on z = 0, centred. The plaster and tiles are a cell of ./faces.js.
 */
import { G } from '../../kit.js';
import { archPane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { face, outline } from './faces.js';
import { balcony, casement, shutters } from './openings.js';
import { bar, flat, gem, pane, saint, solid } from './sculpt.js';

const W = 0.94,
  FOOT = 0.46,
  TOP = 2.26,
  STONE = '#b89468',
  PALE = '#ecd6ac',
  TEAL = '#1f8f84',
  STEPS = 7;
const drop = (TOP - FOOT) * 0.3 * 0.86; // as the steps painted in ./patterns.js

function gable(b) {
  const right = [];
  for (let i = STEPS; i >= 1; i--) {
    const x = (i / STEPS) * (W / 2);
    right.push([x, TOP - (drop * (i - 1)) / STEPS - FOOT], [((i - 1) / STEPS) * (W / 2), TOP - (drop * (i - 1)) / STEPS - FOOT]);
  }
  // drop the doubled point on the axis
  const side = right.slice(0, -1);
  const points = [[-W / 2, 0], [W / 2, 0], ...side, ...side.slice().reverse().map(([x, y]) => [-x, y])];
  face(b, 'amatller', outline(points), { at: [0, FOOT, 0.002] });
  b.add(G.extrude(points, 0.14), '#d8b888', { at: [0, FOOT, -0.075] });
  for (let i = 0; i < STEPS; i++)
    for (const s of [-1, 1]) {
      const x = ((i + 0.5) / STEPS) * (W / 2),
        y = TOP - (drop * i) / STEPS;
      solid(b, s * x, y + 0.01, -0.06, W / 2 / STEPS + 0.018, 0.022, 0.19, STONE, PALE);
      // iron flowers along the steps
      if (i % 2 === 0 && (i || s > 0)) {
        flat(b, G.cyl(0.005, 0.007, 0.13, 4), '#26262c', [s * x * (i ? 1 : 0), y + 0.08, -0.04]);
        for (const e of [-1, 0, 1]) flat(b, gem(0.014), '#34343c', [s * x * (i ? 1 : 0) + e * 0.018, y + 0.14 + (e ? 0 : 0.014), -0.04]);
      }
    }
}

function doors(b) {
  clad(b, 'stone', G.box(W, FOOT, 0.12), STONE, { at: [0, FOOT / 2, -0.04], to: PALE });
  solid(b, 0, FOOT, 0.02, W + 0.03, 0.035, 0.12, STONE, PALE);
  for (const [x, w] of [[-0.27, 0.17], [-0.02, 0.17], [0.28, 0.2]]) {
    for (const [k, t] of [[0.05, PALE], [0.026, STONE]]) flat(b, archPane(w + k, 0.33 + k / 2), t, [x, 0, 0.023 + (0.05 - k) * 0.08]);
    flat(b, archPane(w, 0.33), '#2c1e16', [x, 0, 0.0265], '#5c3c24');
    pane(b, x, 0.12, 0.028, w * 0.76, 0.2, x > 0.1 ? '#ffd890' : '#7a4a2c', x > 0.1 ? '#f0a850' : '#a8703c');
    pane(b, x, 0.15, 0.03, 0.009, 0.28, PALE);
    // carved corbels, and lamps between the doors
    for (const s of [-1, 1]) flat(b, gem(0.02), PALE, [x + s * (w / 2 + 0.022), 0.24, 0.04]);
  }
  // Saint George and the dragon between the doors
  saint(b, 0.13, 0.17, 0.05, 0.19, { arms: 'up' });
  flat(b, G.tube([[0.09, 0.15, 0.05], [0.13, 0.17, 0.075], [0.18, 0.14, 0.06], [0.15, 0.11, 0.06]], 0.013, 8, 4), '#8c7450', [0, 0, 0]);
  for (const x of [-0.42, 0.42]) {
    bar(b, x, 0.31, 0.05, 0.035, 0.055, 0.035, '#ffe6a8');
    flat(b, G.cone(0.032, 0.03, 4), '#2c2e34', [x, 0.352, 0.05]);
  }
}

function crest(b, x, y) {
  b.add(G.box(0.17, 0.02, 0.03), PALE, { at: [x, y, 0.018], mat: 'fine' });
  const shield = (k, tone, z) => flat(b, G.extrude([[0, -0.045 * k], [0.035 * k, -0.01 * k], [0.035 * k, 0.035 * k], [-0.035 * k, 0.035 * k], [-0.035 * k, -0.01 * k]], 0.012), tone, [x, y + 0.058, z]);
  shield(1.25, STONE, 0.012);
  shield(1, PALE, 0.02);
  shield(0.5, '#a83844', 0.0265);
  for (const s of [-1, 1]) flat(b, G.torus(0.024, 0.007, 4, 8, 4.4), PALE, [x + s * 0.062, y + 0.036, 0.016], undefined, [0, 0, s > 0 ? 1.2 : 0.8]);
  for (let i = -1; i < 2; i++) flat(b, G.box(0.011, 0.024, 0.012), PALE, [x + i * 0.017, y + 0.108, 0.018]);
}

export function amatller(b, rand) {
  solid(b, 0, 0.93, -0.53, W - 0.02, 1.86, 0.86, '#cdb48a', '#ecdcb8');
  gable(b);
  doors(b);
  // noble floor: carved crests over tall windows, and the iron balcony
  for (const x of [-0.28, 0, 0.28]) {
    casement(b, x, 0.56, 0.004, 0.13, 0.25, { frame: PALE, arch: x < -0.1 });
    if (x > -0.1) crest(b, x, 0.835);
  }
  balcony(b, -0.28, 0.555, 0, 0.27, rand, { flowers: 1, slab: STONE });
  balcony(b, 0.14, 0.555, 0, 0.44, rand, { depth: 0.045, flowers: 0, slab: STONE });
  // coupled windows with teal shutters
  for (const x of [-0.29, 0, 0.29]) {
    casement(b, x, 1.0, 0.004, 0.105, 0.2, { frame: PALE });
    shutters(b, x, 1.0, 0.004, 0.105, 0.2, TEAL);
    flat(b, G.cyl(0.009, 0.009, 0.2, 5), PALE, [x, 1.1, 0.02]);
    for (const s of [-1, 0, 1]) flat(b, gem(0.018), PALE, [x + s * 0.035, 1.212, 0.016]);
    bar(b, x, 0.99, 0.02, 0.15, 0.018, 0.035, STONE, PALE);
  }
  // the gallery and its twisted columns
  pane(b, 0, 1.43, 0.004, 0.8, 0.17, '#22344a', '#7894ac');
  bar(b, 0, 1.335, 0.02, 0.84, 0.025, 0.05, STONE, PALE);
  bar(b, 0, 1.527, 0.016, 0.84, 0.03, 0.04, STONE, PALE);
  for (let i = 0; i <= 9; i++) {
    const x = (i / 9 - 0.5) * 0.8;
    flat(b, G.cyl(0.0115, 0.0115, 0.17, 6), PALE, [x, 1.43, 0.026]);
    flat(b, G.box(0.032, 0.018, 0.03), PALE, [x, 1.51, 0.024]);
    for (let k = 0; k < 3; k++) flat(b, G.box(0.027, 0.006, 0.024), STONE, [x, 1.385 + k * 0.04, 0.028], undefined, [0, 0, 0.5]);
  }
  // attic lights under the tiles
  for (const [x, y] of [[-0.32, 1.64], [-0.107, 1.64], [0.107, 1.64], [0.32, 1.64]]) {
    casement(b, x, y, 0.004, 0.07, 0.085, { frame: PALE, trim: 0.012 });
    shutters(b, x, y, 0.004, 0.07, 0.085, TEAL);
  }
  pane(b, 0, 1.955, 0.006, 0.22, 0.09, PALE);
  for (const x of [-0.066, 0, 0.066]) pane(b, x, 1.955, 0.009, 0.05, 0.066, '#26384e', '#7894ac');
  // the tiled roof and skylight of the photographer's studio
  clad(b, 'tile', G.prism(0.7, 0.3, 0.7), '#c8583a', { at: [0, 1.86, -0.55], to: '#f08a5c' });
}
