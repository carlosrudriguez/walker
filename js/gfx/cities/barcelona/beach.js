/**
 * Barceloneta's beach: rippled sand and its wet edge, the promenade with palms
 * and showers, parasols and towels, sunbeds, the straw-roofed beach bar, the
 * lifeguard's chair, a volleyball game, sandcastles, swimmers and breakwaters.
 * Lies between the far pavement and the water of ./sea.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { palm } from '../shared/palms.js';
import { stroller } from './folk.js';
import { rocks } from './modern.js';
import { FINE, bar, flat, gem, noise, pane, solid } from './sculpt.js';
import { sealine, shoreline, SURF_Z } from './sea.js';

const WEST = -18.8,
  EAST = -1.15,
  WALL_Z = -0.98; // the edge of the promenade
const GAY = ['#e0402f', '#f4b92c', '#2c7cc0', '#2f9a78', '#f07a2c', '#e8638c', '#7a4fa0'];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const height = (x, z) => Math.max(0, 0.05 * ((z - SURF_Z) / (WALL_Z - SURF_Z))) + 0.016 * noise(x * 2.2, z * 3, 5) * Math.min(1, (z - SURF_Z) * 2);

function sand(b) {
  const nx = 90,
    nz = 10,
    P = [],
    C = [];
  const at = (i, j) => {
    const x = WEST - 20 * (i === 0) + (i / nx) * (EAST + 1.2 - WEST),
      v = j / nz,
      z = WALL_Z + 0.02 + v * (shoreline(x) - 0.3 - WALL_Z);
    return [x, z < shoreline(x) ? 0.004 : height(x, z) + 0.006, z];
  };
  const tone = ([x, , z]) => {
    const wet = Math.max(0, Math.min(1, (shoreline(x) + 0.42 - z) / 0.3));
    return mix(mix('#e8c98c', '#fbe6b4', noise(x * 4, z * 7, 2)), '#c09a62', wet * 0.8);
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [a, c, d, e] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      for (const p of [a, e, d, a, d, c]) {
        P.push(...p);
        const k = tone(p);
        C.push(k.r, k.g, k.b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  addRaw(b, g, 'fine');
}

function parasol(b, x, z, rand, tilt = (rand() - 0.5) * 0.3) {
  const y = height(x, z),
    [one, two] = [pick(GAY, rand), rand() < 0.6 ? '#fffaf0' : pick(GAY, rand)],
    r = 0.2 + rand() * 0.04;
  b.sub({ at: [x, y, z], rot: [0, rand() * 6, tilt] }, (p) => {
    flat(p, G.cyl(0.007, 0.007, 0.4, 4, { open: true }), '#f4f0e8', [0, 0.2, 0]);
    for (let i = 0; i < 8; i++) p.add(new THREE.ConeGeometry(r, 0.095, 1, 1, true, (i * Math.PI) / 4, Math.PI / 4), i % 2 ? one : two, { at: [0, 0.39, 0], to: mix(i % 2 ? one : two, '#ffffff', 0.35) });
    flat(p, gem(0.012), one, [0, 0.445, 0]);
  });
}

function sunbather(b, x, z, rand) {
  const y = height(x, z) + 0.012,
    towel = pick(GAY, rand),
    skin = pick(['#f0c09a', '#d89a70', '#a86c48'], rand),
    suit = pick(GAY, rand);
  b.sub({ at: [x, y, z], rot: [0, (rand() - 0.5) * 0.9, 0] }, (p) => {
    flat(p, G.plane(0.13, 0.34).rotateX(-Math.PI / 2), towel, [0, 0.004, 0]);
    for (const k of [-0.1, 0, 0.1]) flat(p, G.plane(0.13, 0.022).rotateX(-Math.PI / 2), '#fffaf0', [0, 0.0055, k]);
    if (rand() < 0.15) return;
    flat(p, G.box(0.065, 0.03, 0.1), suit, [0, 0.022, -0.02]);
    flat(p, G.box(0.06, 0.028, 0.06), skin, [0, 0.022, -0.09]);
    for (const s of [-1, 1]) {
      flat(p, G.box(0.024, 0.024, 0.14), skin, [s * 0.018, 0.018, 0.09], undefined, [0, s * 0.08, 0]);
      flat(p, G.plane(0.018, 0.1).rotateX(-Math.PI / 2), skin, [s * 0.046, 0.016, -0.06], undefined, [0, s * 0.25, 0]);
    }
    flat(p, gem(0.028), pick(['#4a2c1c', '#d8a850', '#241c1a'], rand), [0, 0.028, -0.145]);
  });
}

function sunbeds(b, x, z, rand) {
  const tone = pick(['#2c7cc0', '#f4f0e4', '#2f9a78'], rand);
  for (let i = 0; i < 2; i++) {
    const u = x + (i - 0.5) * 0.3,
      y = height(u, z);
    bar(b, u, y + 0.045, z + 0.04, 0.1, 0.014, 0.22, tone);
    flat(b, G.box(0.1, 0.014, 0.12), tone, [u, y + 0.075, z - 0.11], undefined, [0.6, 0, 0]);
    for (const s of [-0.09, 0.12]) bar(b, u, y + 0.02, z + s, 0.09, 0.04, 0.012, '#f8f4ec');
  }
  parasol(b, x, z - 0.04, rand, 0);
}

// The beach bar: a deck, a counter with bottles, straw roof and stools.
function chiringuito(b, x, z, rand) {
  solid(b, x, 0.06, z, 1.0, 0.06, 0.62, '#a8784a', '#d8a870');
  for (let i = 0; i < 9; i++) bar(b, x, 0.092, z - 0.28 + i * 0.07, 1.0, 0.004, 0.008, '#8a5c34');
  solid(b, x, 0.28, z - 0.16, 0.74, 0.4, 0.24, '#2f8ab0', '#6cc0d8');
  pane(b, x, 0.35, z - 0.037, 0.62, 0.17, '#3a2a20', '#7a5434');
  for (let i = 0; i < 11; i++) flat(b, G.cyl(0.011, 0.013, 0.06, 5), ['#3f8a5c', '#e8a92c', '#c8402f', '#e8f0f0'][i % 4], [x - 0.27 + i * 0.054, 0.34, z - 0.025]);
  solid(b, x, 0.2, z + 0.03, 0.74, 0.22, 0.05, '#f4ead4', '#fffaf0');
  for (let i = 0; i < 6; i++) pane(b, x - 0.31 + i * 0.124, 0.19, z + 0.0565, 0.05, 0.18, i % 2 ? '#f07a2c' : '#2f9a78');
  bar(b, x, 0.315, z + 0.05, 0.8, 0.018, 0.1, '#a8784a');
  for (const s of [-1, 1]) for (const v of [-0.26, 0.2]) b.add(G.cyl(0.014, 0.016, 0.5, 5), '#8a5c34', { at: [x + s * 0.46, 0.33, z + v] });
  // three courses of straw
  for (let i = 0; i < 3; i++) b.add(G.pyramid(1.22 - i * 0.34, 0.2, 0.86 - i * 0.24), '#b8863c', { at: [x, 0.55 + i * 0.075, z - 0.03], to: '#f0cf80' });
  for (let i = 0; i < 26; i++) flat(b, G.cone(0.018, 0.07, 3), '#d8ac5c', [x - 0.58 + i * 0.0465, 0.545, z + 0.39], undefined, [Math.PI, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const u = x - 0.27 + i * 0.18;
    flat(b, G.cyl(0.03, 0.024, 0.016, 7), '#e0563c', [u, 0.21, z + 0.17]);
    flat(b, G.cyl(0.006, 0.006, 0.12, 3), '#6a4a30', [u, 0.15, z + 0.17]);
    if (i !== 2) stroller(b, u, 0.13, z + 0.17, rand, { s: 0.23, turn: Math.PI + rand() });
  }
  // a string of lights and pennants
  for (let i = 0; i < 9; i++) flat(b, G.cone(0.02, 0.045, 3), GAY[i % 7], [x - 0.44 + i * 0.11, 0.475 - 0.03 * Math.cos((i / 8 - 0.5) * 3), z + 0.24], undefined, [Math.PI, 0, 0]);
}

function lifeguard(b, x, z, rand) {
  for (const s of [-1, 1]) for (const v of [-0.08, 0.08]) flat(b, G.cyl(0.011, 0.013, 0.4, 4), '#fffaf0', [x + s * 0.085, 0.22, z + v], undefined, [0, 0, s * 0.12]);
  for (let i = 0; i < 4; i++) bar(b, x, 0.1 + i * 0.08, z + 0.085, 0.19, 0.012, 0.012, '#fffaf0');
  solid(b, x, 0.42, z, 0.2, 0.03, 0.2, '#e0402f');
  bar(b, x, 0.51, z - 0.085, 0.18, 0.15, 0.016, '#e0402f', '#f08060');
  stroller(b, x, 0.38, z + 0.01, rand, { s: 0.2, coats: ['#e0402f'], hat: true });
  b.add(G.cone(0.19, 0.08, 8), '#e0402f', { at: [x, 0.74, z], to: '#fff0e0' });
  flat(b, G.cyl(0.006, 0.006, 0.9, 4), '#e8e4dc', [x + 0.2, 0.46, z]);
  pane(b, x + 0.27, 0.84, z, 0.14, 0.09, '#3aa860');
}

function volleyball(b, x, z, rand) {
  for (const s of [-1, 1]) flat(b, G.cyl(0.009, 0.009, 0.42, 4), '#f4f0e8', [x + s * 0.42, 0.24, z]);
  for (const v of [0.4, 0.34, 0.28]) bar(b, x, v, z, 0.84, v > 0.38 ? 0.016 : 0.005, 0.006, '#fffaf0');
  for (let i = 0; i < 13; i++) pane(b, x - 0.39 + i * 0.065, 0.34, z, 0.005, 0.12, '#fffaf0');
  for (const [u, v, r] of [[-0.22, 0.24, 3.0], [0.2, 0.34, 2.8], [-0.12, -0.28, 0.2], [0.27, -0.22, -0.2]]) stroller(b, x + u, height(x, z), z + v, rand, { s: 0.25, turn: r, hat: false });
  flat(b, G.ico(0.03, 1), '#fff4c0', [x + 0.06, 0.58, z + 0.05]);
}

function castle(b, x, z) {
  const y = height(x, z);
  solid(b, x, y + 0.03, z, 0.2, 0.06, 0.15, '#c89c5c', '#ecca8c');
  for (const [u, v] of [[-0.085, -0.06], [0.085, -0.06], [-0.085, 0.06], [0.085, 0.06], [0, 0]]) {
    flat(b, G.cyl(0.024, 0.03, 0.11, 6), '#c89c5c', [x + u, y + 0.055, z + v], '#f0d29a');
    flat(b, G.cone(0.03, 0.04, 6), '#e0b878', [x + u, y + 0.13, z + v]);
  }
  pane(b, x + 0.03, y + 0.18, z, 0.045, 0.03, '#e0402f');
  flat(b, G.cyl(0.026, 0.02, 0.045, 7), '#2c7cc0', [x + 0.17, y + 0.025, z + 0.04]);
}

function promenade(b, rand) {
  solid(b, (WEST + EAST) / 2 - 8, 0.035, WALL_Z, EAST - WEST + 16, 0.07, 0.07, '#cdb88c', '#f4e6c4');
  for (let x = EAST - 0.4, i = 0; x > WEST; x -= 1.46 + rand() * 0.4, i++) {
    palm(b, x, 0, -0.62 - 0.12 * (i % 2), 0.9 + rand() * 0.14, (rand() - 0.4) * 0.14, rand, 1.25, { trunk: 0.66, lush: true, light: i > 2 });
    // a tiled bench, a bin or a shower between the palms
    const u = x - 0.75;
    if (i % 3 === 0) {
      solid(b, u, 0.07, -0.66, 0.42, 0.035, 0.12, '#3f8fb0', '#a8dce4');
      for (const s of [-0.15, 0.15]) bar(b, u + s, 0.03, -0.66, 0.04, 0.06, 0.1, '#e8dcc0');
      stroller(b, u + 0.06, 0.0, -0.64, rand, { s: 0.22 });
    } else if (i % 3 === 1) {
      flat(b, G.cyl(0.013, 0.016, 0.46, 5), '#b8c4c8', [u, 0.23, -0.86]);
      bar(b, u, 0.45, -0.82, 0.014, 0.014, 0.1, '#b8c4c8');
      for (let k = 0; k < 4; k++) flat(b, G.box(0.004, 0.09, 0.004), '#dff4fa', [u - 0.012 + k * 0.008, 0.38, -0.78]);
    } else {
      // somebody's bicycle against the wall
      for (const s of [-0.075, 0.075]) flat(b, G.torus(0.05, 0.006, 3, 12), '#26262c', [u + s, 0.055, -0.9]);
      flat(b, G.tube([[u - 0.075, 0.055, -0.9], [u - 0.03, 0.13, -0.9], [u + 0.045, 0.13, -0.9], [u + 0.075, 0.055, -0.9]], 0.007, 6, 3), '#e0402f', [0, 0, 0]);
      bar(b, u + 0.05, 0.16, -0.9, 0.05, 0.008, 0.05, '#26262c');
    }
  }
  for (let i = 0; i < 13; i++) stroller(b, EAST - 0.5 - (i + rand()) * 1.3, 0, -0.45 - rand() * 0.35, rand, { turn: (rand() < 0.5 ? 1 : -1) * 1.4 });
}

export function beach(b, rand) {
  sand(b);
  promenade(b, rand);
  chiringuito(b, -2.45, -1.6, rand);
  chiringuito(b, -13.6, -1.6, rand);
  lifeguard(b, -4.35, -2.3, rand);
  lifeguard(b, -15.6, -2.3, rand);
  volleyball(b, -6.7, -1.55, rand);
  castle(b, -3.45, -2.42);
  castle(b, -8.8, -2.5);
  const taken = [[-2.45, 0.85, -1.6, 0.6], [-4.35, 0.3, -2.3, 0.35], [-6.7, 0.65, -1.55, 0.5], [-13.6, 0.85, -1.6, 0.6], [-15.6, 0.3, -2.3, 0.35], [-3.45, 0.3, -2.42, 0.2], [-8.8, 0.3, -2.5, 0.2]];
  const free = (x, z) => taken.every(([u, w, v, d]) => Math.abs(x - u) > w || Math.abs(z - v) > d);
  // four loose rows from the wall to the wet sand
  for (let row = 0; row < 4; row++)
    for (let x = EAST - 0.3 - rand() * 0.4; x > WEST; x -= 0.56 + rand() * 0.42) {
      const z = -1.3 - row * 0.38 - rand() * 0.12;
      if (!free(x, z)) continue;
      const roll = rand();
      if (roll < 0.36) {
        parasol(b, x, z, rand);
        sunbather(b, x + 0.16, z + 0.08, rand);
      } else if (roll < 0.62) sunbather(b, x, z, rand);
      else if (roll < 0.72 && row < 3) sunbeds(b, x, z, rand);
      else if (roll < 0.84) stroller(b, x, height(x, z), z, rand, { turn: rand() * 6, hat: rand() < 0.4 });
    }
  // bathers at the edge and heads in the water, with a line of buoys beyond
  for (let i = 0; i < 21; i++) {
    const x = EAST - 0.4 - (i + rand()) * 0.84;
    if (i % 3 === 0) stroller(b, x, 0.0, shoreline(x) + 0.1, rand, { s: 0.23, turn: 2 + rand() * 2 });
    else {
      const z = SURF_Z - 0.35 - rand() * 0.7,
        y = sealine(z);
      flat(b, gem(0.032), pick(['#4a2c1c', '#d8a850', '#e0402f', '#fffaf0'], rand), [x, y + 0.035, z]);
      for (const s of [-1, 1]) flat(b, G.box(0.05, 0.014, 0.016), '#e0a47c', [x + s * 0.05, y + 0.016, z + 0.01], undefined, [0, s * 0.6, 0]);
    }
  }
  for (let x = EAST; x > WEST; x -= 0.62) flat(b, gem(0.036), '#f4b92c', [x, sealine(-4.7) + 0.015, -4.7], '#fff0b0');
  // a pedal boat and a paddler
  for (const [x, z, t] of [[-5.6, -4.2, '#e0402f'], [-10.4, -4.3, '#2c7cc0']]) {
    const y = sealine(z);
    for (const s of [-1, 1]) flat(b, G.box(0.36, 0.05, 0.06), t, [x, y + 0.025, z + s * 0.08], '#ffffff');
    bar(b, x, y + 0.06, z, 0.22, 0.03, 0.16, '#fffaf0');
    for (const s of [-0.05, 0.05]) stroller(b, x + s, y - 0.02, z, rand, { s: 0.19, turn: 1.5 });
  }
  for (const [x, z] of [[-8.1, -4.05], [-3.2, -4.4]]) {
    const y = sealine(z);
    flat(b, G.box(0.34, 0.014, 0.08), '#f4b92c', [x, y + 0.02, z]);
    stroller(b, x, y + 0.02, z, rand, { s: 0.25 });
    flat(b, G.cyl(0.005, 0.005, 0.34, 3), '#5a4a3a', [x + 0.06, y + 0.17, z + 0.03], undefined, [0, 0, 0.3]);
  }
  // two arms of rock hold the sand in place
  for (const x of [EAST + 0.35, -11.9]) for (let i = 0; i < 5; i++) rocks(b, x - i * 0.05, sealine(-3.1 - i * 0.42) - 0.02, -3.1 - i * 0.42, 0.42, 0.45, 9, rand);
  for (const x of [EAST + 0.12, -12.1]) {
    b.add(G.lathe([[0.05, 0], [0.036, 0.24], [0.055, 0.25], [0.034, 0.27], [0.034, 0.33], [0, 0.39]], 9), x > -3 ? '#d83c30' : '#2f8a5c', { at: [x, sealine(-4.95) + 0.08, -4.95], to: '#ffffff', ...FINE });
  }
}
