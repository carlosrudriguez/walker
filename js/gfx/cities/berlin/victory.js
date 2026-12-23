/**
 * The Siegessäule in the distance: a red granite base, the round colonnade
 * with its glowing mosaic, a fluted sandstone shaft ringed with gilded cannon
 * barrels, the viewing platform and golden Victoria ("Goldelse") raising her
 * laurel wreath. Stands on y = 0, facing +z. Uses the floodlit stone of
 * ./shapes.js and the shapes of ../shared/.
 */
import { G } from '../../kit.js';
import { box } from '../shared/streets.js';
import { shaft, sweep } from '../shared/shapes.js';
import { uplit } from './shapes.js';

const HALL = 0.34, // floor of the colonnade
  SHAFT = 1.0, // foot of the fluted column
  PLATFORM = 3.17;
export const CROWN = 3.65; // the figure's waist, where her halo sits

const gild = (b, g, o = {}) => uplit(b, g, '#ffb52a', '#fff3a0', { depth: 0.62, skin: null, ...o });

function base(b) {
  for (let i = 0; i < 3; i++) box(b, '#a08c90', 0, 0.02 + i * 0.035, 0, 1.3 - i * 0.07, 0.035, 1.3 - i * 0.07, '#d0bfc0');
  uplit(b, G.box(1.02, 0.2, 1.02), '#e08a66', '#a04a48', { at: [0, 0.21, 0] });
  box(b, '#c08078', 0, 0.325, 0, 1.1, 0.035, 1.1, '#e0aaa0');
  box(b, '#5b3a3c', 0, 0.21, 0.515, 0.62, 0.12, 0.01, '#8a5a50'); // bronze relief
  // the mosaic glows behind sixteen granite columns
  uplit(b, G.cyl(0.29, 0.29, 0.46, 24, { base: true }), '#ffd070', '#c0703c', { at: [0, HALL, 0], depth: 0.25 });
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2,
      [x, z] = [0.41 * Math.sin(a), 0.41 * Math.cos(a)];
    uplit(b, G.cyl(0.026, 0.031, 0.42, 7, { base: true }), '#e8906c', '#b05a50', { at: [x, HALL + 0.02, z] });
    box(b, '#e6c49c', x, HALL + 0.45, z, 0.075, 0.025, 0.075);
  }
  uplit(b, G.lathe([[0.36, 0], [0.47, 0], [0.47, 0.08], [0.5, 0.1], [0.5, 0.13], [0.3, 0.17], [0.23, 0.22]], 32), '#f0c890', '#c89a74', { at: [0, HALL + 0.46, 0], depth: 0.4 });
}

function column(b) {
  const h = PLATFORM - SHAFT,
    at = (k) => 0.196 - 0.05 * k; // radius at a share of the height
  uplit(b, G.lathe([[0.25, 0], [0.25, 0.05], [0.215, 0.09], [0.2, 0.12]], 24), '#ffe6a4', '#e8bc88', { at: [0, SHAFT - 0.04, 0] });
  uplit(b, shaft(at(0), at(1), h, 14), '#ffe9a8', '#d8a47c', { at: [0, SHAFT, 0], depth: 0.6 });
  // three rings of gilded barrels between stone bands
  for (const k of [0.17, 0.45, 0.73]) {
    const r = at(k),
      y = SHAFT + h * k;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      if (Math.cos(a) < -0.2) continue;
      gild(b, G.cyl(0.011, 0.016, 0.27, 6, { base: true }), { at: [(r + 0.006) * Math.sin(a), y, (r + 0.006) * Math.cos(a)] });
    }
    for (const v of [-0.025, 0.285]) uplit(b, G.cyl(r + 0.02, r + 0.026, 0.04, 24), '#ffe6b0', '#f0c898', { at: [0, y + v, 0], depth: 0.4 });
  }
  // capital with eagles, then the railed platform
  uplit(b, G.lathe([[at(1), -0.12], [0.17, -0.08], [0.24, 0], [0.255, 0.01], [0.255, 0.045], [0, 0.05]], 24), '#f4cf9a', '#e0b084', { at: [0, PLATFORM, 0], depth: 0.4 });
  for (const v of [0.1, 0.14]) b.add(G.torus(0.235, 0.006, 4, 28), '#e8c48a', { at: [0, PLATFORM + v, 0], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.add(G.box(0.008, 0.1, 0.008), '#e8c48a', { at: [0.235 * Math.sin(a), PLATFORM + 0.09, 0.235 * Math.cos(a)] });
  }
  uplit(b, G.cyl(0.1, 0.13, 0.13, 16, { base: true }), '#ffe2a0', '#e8bc80', { at: [0, PLATFORM + 0.04, 0] });
}

// Drawn about one unit tall, standing on y = 0.
function goldelse(b) {
  gild(b, G.sphere(0.07, 12, 8), { at: [0, 0.03, 0], scale: [1, 0.6, 1] });
  // a dress blown back by the wind, bodice, neck and helmeted head
  gild(b, sweep([[0.02, 0.04, -0.03, 0.115, 0.1], [0.01, 0.2, -0.015, 0.095, 0.085], [0, 0.38, 0, 0.066, 0.058], [0, 0.48, 0, 0.05, 0.044], [0, 0.58, 0.01, 0.068, 0.054], [0, 0.64, 0, 0.06, 0.04], [0, 0.675, 0, 0.022]], 14));
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.4;
    gild(b, G.tube([[0.01 + 0.118 * Math.sin(a), 0.05, -0.03 + 0.104 * Math.cos(a)], [0.052 * Math.sin(a), 0.45, 0.048 * Math.cos(a)]], 0.01, 2, 4));
  }
  gild(b, G.sphere(0.043, 10, 8), { at: [0, 0.73, 0.008], scale: [0.9, 1.15, 1] });
  gild(b, sweep([[0, 0.76, -0.04, 0.02], [0, 0.8, 0, 0.03], [0, 0.825, 0.035, 0.012]], 6));
  // her right arm lifts the wreath, the left holds the standard
  gild(b, sweep([[-0.06, 0.62, 0, 0.024], [-0.13, 0.7, 0.03, 0.02], [-0.17, 0.83, 0.05, 0.015]], 6));
  gild(b, G.torus(0.062, 0.018, 6, 18), { at: [-0.185, 0.9, 0.05] });
  gild(b, sweep([[0.06, 0.62, 0, 0.024], [0.14, 0.56, 0.03, 0.02], [0.19, 0.62, 0.06, 0.015]], 6));
  gild(b, G.cyl(0.009, 0.009, 0.82, 6, { base: true }), { at: [0.2, 0.2, 0.06] });
  gild(b, G.torus(0.044, 0.012, 5, 16), { at: [0.2, 1.05, 0.06] });
  for (const r of [0, Math.PI / 2]) gild(b, G.box(0.06, 0.016, 0.014), { at: [0.2, 1.05, 0.06], rot: [0, 0, r] });
  // broad wings, feather by feather
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const k = i / 7,
        a = 0.42 + k * 1.35,
        long = 0.46 - 0.2 * k,
        x = s * (0.05 + 0.1 * (1 - k)),
        y = 0.6 + 0.1 * (1 - k);
      gild(b, sweep([[x, y, -0.07, 0.034, 0.012], [x + s * long * 0.5 * Math.sin(a), y + long * 0.5 * Math.cos(a) + 0.03, -0.09, 0.038, 0.012], [x + s * long * Math.sin(a), y + long * Math.cos(a), -0.12, 0.012, 0.008]], 6));
    }
}

export function victoryColumn(b) {
  base(b);
  column(b);
  b.sub({ at: [0, PLATFORM + 0.17, 0], scale: 1.02 }, goldelse);
}
