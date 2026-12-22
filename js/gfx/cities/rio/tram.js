/**
 * The Bondinho de Santa Teresa: an open yellow tram with angled cabs, a curved
 * wooden roof, bench rows of passengers and a trolley pole.
 * Built facing sideways with its wheels on y = 0; skyline.js moves it.
 */
import { Bake, G } from '../../kit.js';
import { pane } from '../shared/shapes.js';

export const TROLLEY = 1.04; // height of the trolley pole's tip above the rails

const YELLOW = '#f7a800',
  BRIGHT = '#ffc21f',
  BLACK = '#23211f',
  WOOD = '#5e3218';

function box(b, c, x, y, z, w, h, d, to) {
  b.add(G.box(w, h, d), c, { at: [x, y, z], to });
}

// Plan outline with angled ends, raised from y0 to y1.
function body(b, c, y0, y1, half, width, to, nose = 0.12) {
  const w = width / 2,
    n = w * 0.5;
  const plan = [[-half, -n], [-half + nose, -w], [half - nose, -w], [half, -n], [half, n], [half - nose, w], [-half + nose, w], [-half, n]];
  b.add(G.extrude(plan, y1 - y0), c, { at: [0, (y0 + y1) / 2, 0], rot: [-Math.PI / 2, 0, 0], to });
}

function passenger(b, x, z, shirt, skin, hair, hat) {
  b.add(G.sphere(1, 10, 8), shirt, { at: [x, 0.4, z], scale: [0.066, 0.115, 0.06] });
  for (const s of [-1, 1]) b.add(G.sphere(1, 6, 5), shirt, { at: [x + s * 0.057, 0.4, z + 0.01], scale: [0.02, 0.075, 0.03] });
  b.add(G.cyl(0.018, 0.02, 0.05, 6), skin, { at: [x, 0.515, z] });
  b.add(G.sphere(0.047, 10, 8), skin, { at: [x, 0.565, z] });
  b.add(G.dome(0.051, 10, 5), hair, { at: [x, 0.572, z - 0.005], rot: [-0.2, 0, 0] });
  if (hat) b.add(G.cyl(0.078, 0.078, 0.012, 12), hair, { at: [x, 0.592, z] });
}

export function tram() {
  const b = new Bake();
  // trucks, wheels and the black skirt that curls under each end
  for (const s of [-1, 1]) {
    for (const u of [0.42, 0.68])
      for (const z of [-0.13, 0.13]) {
        b.add(G.cyl(0.075, 0.075, 0.04, 14), BLACK, { at: [s * u, 0.075, z], rot: [Math.PI / 2, 0, 0] });
        b.add(G.cyl(0.032, 0.032, 0.05, 8), '#8a8378', { at: [s * u, 0.075, z], rot: [Math.PI / 2, 0, 0] });
      }
    box(b, BLACK, s * 0.55, 0.12, 0, 0.46, 0.055, 0.32);
    b.add(G.extrude(s > 0 ? [[0.72, 0.2], [0.99, 0.2], [0.97, 0.12], [0.86, 0.045], [0.78, 0.045]] : [[-0.72, 0.2], [-0.78, 0.045], [-0.86, 0.045], [-0.97, 0.12], [-0.99, 0.2]], 0.34), BLACK);
    box(b, '#77726a', s * 1.0, 0.185, 0, 0.05, 0.035, 0.16);
  }
  body(b, BLACK, 0.15, 0.2, 0.96, 0.44);
  // running board along the open side
  box(b, WOOD, 0, 0.155, 0.245, 1.32, 0.025, 0.09, '#8d5630');
  for (const x of [-0.6, -0.2, 0.2, 0.6]) box(b, BLACK, x, 0.19, 0.235, 0.02, 0.07, 0.02);
  body(b, YELLOW, 0.2, 0.275, 0.95, 0.44, BRIGHT);
  box(b, '#fff0c2', 0, 0.262, 0.222, 1.68, 0.01, 0.006);

  // six open bays with a shaded interior
  box(b, '#2a1c14', 0, 0.47, -0.05, 1.3, 0.4, 0.2, '#46301f');
  const shirts = ['#e06a4f', '#f4e3cf', '#e79a8a', '#4d86b8', '#f2c04a', '#d9756a'],
    skins = ['#d79a70', '#8a5638', '#c98760', '#6b412b', '#e0aa80', '#a56a45'],
    hairs = ['#2a2036', '#1f1a18', '#3a2a55', '#2b1c14', '#f0e2c4', '#33283f'];
  for (let i = 0; i < 6; i++) {
    const x = -0.535 + i * 0.214;
    box(b, '#8a5128', x, 0.36, 0.075, 0.17, 0.16, 0.025, '#b06f3a');
    passenger(b, x, 0.135, shirts[i], skins[i], hairs[i], i === 4);
    // scalloped blind under the roof
    for (let k = -1; k <= 1; k++) b.add(G.cyl(0.031, 0.031, 0.012, 10), '#3b2417', { at: [x + k * 0.056, 0.655, 0.195], rot: [Math.PI / 2, 0, 0] });
  }
  for (let i = 0; i <= 6; i++) {
    const x = -0.642 + i * 0.214;
    box(b, YELLOW, x, 0.47, 0.2, 0.036, 0.42, 0.04, BRIGHT);
    box(b, YELLOW, x, 0.47, -0.2, 0.036, 0.42, 0.04);
    if (i && i < 6) b.add(G.cyl(0.006, 0.006, 0.4, 5), '#e9d9a8', { at: [x + 0.024, 0.46, 0.232] });
  }

  // cabs: panelled fronts, wrap-round windows
  for (const s of [-1, 1]) {
    const plan = s > 0 ? [[0.66, -0.22], [0.83, -0.22], [0.95, -0.11], [0.95, 0.11], [0.83, 0.22], [0.66, 0.22]] : [[-0.66, 0.22], [-0.83, 0.22], [-0.95, 0.11], [-0.95, -0.11], [-0.83, -0.22], [-0.66, -0.22]];
    const slab = (c, y0, y1, k, to) => b.add(G.extrude(plan.map(([x, z]) => [s * 0.8 + (x - s * 0.8) * k, z * k]), y1 - y0), c, { at: [0, (y0 + y1) / 2, 0], rot: [-Math.PI / 2, 0, 0], to });
    slab(YELLOW, 0.27, 0.48, 1, BRIGHT);
    slab('#6fa9c4', 0.48, 0.66, 0.94, '#a9d6e2');
    for (const [x, z] of [[0.665, 0.212], [0.825, 0.212], [0.942, 0.105], [0.942, -0.105]]) box(b, BRIGHT, s * x, 0.57, z, 0.03, 0.2, 0.03);
    box(b, '#fff0c2', s * 0.745, 0.375, 0.2215, 0.13, 0.16, 0.004);
    box(b, YELLOW, s * 0.745, 0.375, 0.2235, 0.118, 0.148, 0.004, BRIGHT);
    box(b, '#4a3216', s * 0.745, 0.385, 0.227, 0.034, 0.05, 0.004);
    b.add(G.cyl(0.036, 0.036, 0.04, 12), '#4b4740', { at: [s * 0.955, 0.375, 0], rot: [0, 0, Math.PI / 2] });
    b.add(G.cyl(0.029, 0.029, 0.045, 12), '#fff6cf', { at: [s * 0.957, 0.375, 0], rot: [0, 0, Math.PI / 2] });
  }

  // eaves and the long curved roof, planked, with a raised deck
  body(b, YELLOW, 0.66, 0.715, 0.97, 0.47, BRIGHT);
  const profile = [[-1.0, 0]];
  for (let i = 0; i <= 14; i++) {
    const x = -1 + i / 7;
    profile.push([x, 0.012 + 0.115 * Math.pow(1 - Math.pow(Math.abs(x), 3.2), 0.6)]);
  }
  profile.push([1.0, 0]);
  profile.reverse();
  b.add(G.extrude(profile, 0.5, { bevel: 0.03 }), WOOD, { at: [0, 0.715, 0], to: '#9a5c32' });
  for (let i = -4; i <= 4; i++) box(b, '#7c4623', i * 0.17, 0.843, 0, 0.012, 0.008, 0.46);
  box(b, '#4a2712', 0, 0.86, 0, 1.1, 0.035, 0.24, '#80492a');
  for (const x of [-0.42, 0.46]) box(b, '#3b2112', x, 0.885, 0, 0.2, 0.03, 0.18);
  box(b, BLACK, 0.12, 0.91, 0, 0.09, 0.1, 0.1);
  b.add(G.tube([[0.12, 0.95, 0], [-0.56, TROLLEY - 0.01, 0]], 0.015, 1, 6), BLACK);
  b.add(G.sphere(0.028, 8, 6), BLACK, { at: [-0.56, TROLLEY - 0.01, 0] });
  b.add(pane(0.24, 0.05), '#fff0c2', { at: [0, 0.69, 0.2385] });
  for (let k = -3; k <= 3; k++) b.add(pane(0.018, 0.026), '#4a3216', { at: [k * 0.03, 0.69, 0.2395] });
  return b.build();
}
