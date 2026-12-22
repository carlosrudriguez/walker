/**
 * The Parque del Amor on its lawn above the sea: the great clay-coloured couple
 * lost in a kiss, on their plinth, and round them the undulating wall set with
 * broken tiles. Stands on y = 0, facing +z. Uses kit.js, sweep() for the limbs
 * and the light in ./forms.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix, sweep } from '../shared/shapes.js';
import { flowers } from '../shared/plants.js';
import { pick, pool, wash } from './forms.js';
import { fine } from './skim.js';

const CLAY = '#7a4c3a',
  LIGHT = '#cf9c7c';

// He leans over her as she lies back across his knees.
function couple(b) {
  const limb = (points, sides = 9) => b.add(sweep(points, sides), CLAY, { to: LIGHT });
  const ball = (x, y, z, sx, sy, sz, rz = 0) => b.add(G.sphere(1, 14, 10), CLAY, { at: [x, y, z], scale: [sx, sy, sz], rot: [0, 0, rz], to: LIGHT });
  // she: legs stretched to the left, back arched, head to the right
  limb([[-0.98, 0.04, 0.12, 0.03], [-0.84, 0.075, 0.13, 0.05], [-0.62, 0.15, 0.13, 0.07], [-0.4, 0.12, 0.12, 0.1], [-0.2, 0.13, 0.11, 0.13]]);
  limb([[-0.92, 0.04, 0.0, 0.03], [-0.76, 0.11, 0.0, 0.05], [-0.56, 0.24, 0.02, 0.07], [-0.36, 0.17, 0.05, 0.1], [-0.18, 0.14, 0.08, 0.12]]);
  limb([[-0.24, 0.13, 0.1, 0.12], [-0.06, 0.17, 0.12, 0.125], [0.12, 0.21, 0.13, 0.12], [0.28, 0.27, 0.12, 0.12], [0.38, 0.32, 0.1, 0.075], [0.45, 0.36, 0.09, 0.045]], 11);
  ball(0.53, 0.4, 0.09, 0.09, 0.075, 0.075, 0.5);
  ball(0.6, 0.345, 0.04, 0.085, 0.1, 0.08, 0.4); // her hair
  limb([[0.28, 0.33, 0.2, 0.04], [0.36, 0.42, 0.24, 0.036], [0.46, 0.55, 0.16, 0.034], [0.42, 0.62, 0.02, 0.03]]); // her arm round his neck
  // he: seated behind her, one knee raised, bent down to her face
  limb([[-0.72, 0.05, -0.2, 0.045], [-0.6, 0.12, -0.18, 0.07], [-0.42, 0.33, -0.14, 0.085], [-0.22, 0.24, -0.14, 0.12], [-0.02, 0.17, -0.15, 0.15]]);
  limb([[0.72, 0.05, -0.22, 0.05], [0.6, 0.1, -0.22, 0.08], [0.36, 0.14, -0.2, 0.11], [0.12, 0.15, -0.17, 0.14]]);
  limb([[-0.04, 0.14, -0.16, 0.16], [-0.06, 0.32, -0.17, 0.165], [0.02, 0.5, -0.14, 0.17], [0.18, 0.62, -0.08, 0.15], [0.32, 0.63, -0.01, 0.09], [0.4, 0.59, 0.03, 0.055]], 12);
  ball(0.46, 0.53, 0.06, 0.1, 0.088, 0.085, -0.6);
  ball(0.44, 0.59, 0.02, 0.09, 0.06, 0.085, -0.5); // his hair
  limb([[0.16, 0.6, 0.06, 0.06], [0.1, 0.44, 0.2, 0.052], [0.22, 0.33, 0.25, 0.045], [0.38, 0.3, 0.2, 0.036]]); // his arm holding her
}

const TILES = ['#e8447c', '#f6b42c', '#2493d0', '#35b078', '#e4502c', '#f8f0dc', '#8a56c4', '#ffd84a'];

// The wall winds behind the couple, higher and lower, tiled on its face.
function mosaicWall(b, rand) {
  const N = 64,
    at = (i) => {
      const a = Math.PI * (1.0 + i / N) ;
      return [1.42 * Math.cos(a) + 0.06 * Math.sin(i * 0.55), 0.62 * Math.sin(a) + 0.05];
    },
    high = (i) => 0.3 + 0.11 * Math.sin(i * 0.42) + 0.05 * Math.sin(i * 0.9 + 1);
  const pos = [],
    colours = [];
  const quad = (p, q, r, s, tone) => {
    pos.push(...p, ...q, ...r, ...p, ...r, ...s);
    const c = mix(tone, '#ffffff', rand() * 0.16);
    for (let k = 0; k < 6; k++) colours.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < N; i++) {
    const [x0, z0] = at(i),
      [x1, z1] = at(i + 1),
      rows = 5;
    for (let j = 0; j < rows; j++) {
      const [a0, a1, b0, b1] = [(high(i) * j) / rows, (high(i + 1) * j) / rows, (high(i) * (j + 1)) / rows, (high(i + 1) * (j + 1)) / rows];
      const wave = Math.floor(i / 9 + 0.6 * Math.sin(i * 0.5) + j * 0.35);
      quad([x0, a0, z0], [x1, a1, z1], [x1, b1, z1], [x0, b0, z0], rand() < 0.22 ? pick(TILES, rand) : TILES[wave % TILES.length]);
    }
    // the rounded top, in pale tile, and a seat along the foot
    const [n0, n1] = [[x0 * 1.06, z0 - 0.07], [x1 * 1.06, z1 - 0.07]];
    quad([x0, high(i), z0 + 0.02], [x1, high(i + 1), z1 + 0.02], [n1[0], high(i + 1) + 0.02, n1[1]], [n0[0], high(i) + 0.02, n0[1]], i % 3 ? '#fff6e0' : pick(TILES, rand));
    const [s0, s1] = [[x0 * 0.92, z0 + 0.12], [x1 * 0.92, z1 + 0.12]];
    quad([s0[0], 0.1, s0[1]], [s1[0], 0.1, s1[1]], [x1, 0.11, z1], [x0, 0.11, z0], i % 2 ? '#f8f0dc' : pick(TILES, rand));
    quad([s0[0], 0, s0[1]], [s1[0], 0, s1[1]], [s1[0], 0.1, s1[1]], [s0[0], 0.1, s0[1]], pick(TILES, rand));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

export function parqueDelAmor(b, rand) {
  mosaicWall(b, rand);
  b.add(G.cyl(1.5, 1.5, 0.012, 28), '#d8c8a8', { at: [0, 0.006, 0.05], scale: [1, 1, 0.48] });
  b.add(G.box(1.95, 0.05, 0.72, { base: true }), '#8c7c6c', { to: '#b4a490' });
  b.add(G.box(1.8, 0.16, 0.6, { base: true }), '#94826e', { at: [0, 0.05, 0], to: '#c8b498' });
  b.sub({ at: [0.05, 0.2, 0], scale: 0.92 }, (p) => fine(p, couple));
  flowers(b, -0.62, 0, 0.47, 0.7, 0.13, rand, ['#e8447c', '#ffd84a', '#ffffff', '#e4502c']);
  flowers(b, 0.62, 0, 0.47, 0.7, 0.13, rand, ['#e4502c', '#ffffff', '#ffd84a', '#e8447c']);
  wash(b, 0, 0.3, 0.42, 2.4, 0.9, '#ffb552', 0.1);
  pool(b, 0, 0.02, 0.45, 1.3, '#ffb552', 0.4, 0.45);
}
