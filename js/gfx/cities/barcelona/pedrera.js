/**
 * La Pedrera (Casa Milà): a cliff of pale limestone that swells and folds, with
 * hooded windows, balconies of iron seaweed and its courtyard gate; above it the
 * white attic, and the roof whose stair towers and chimneys stand like helmeted
 * warriors. Stands on y = 0 with the wall about z = 0, centred on the gate.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { stroller } from './folk.js';
import { ease, flat, noise, pane, relief, seaweed, solid } from './sculpt.js';

const W = 2.94,
  H = 1.92,
  STONE = '#bfae8c',
  LIGHT = '#fbf1dc',
  SHADE = '#6c5a42',
  FLOORS = [0, 0.45, 0.83, 1.2, 1.56, H];

// Swelling of the whole wall, and the lines of the floors that ride on it.
const swell = (x) => 0.1 * Math.cos(x * 4.4) + 0.05 * Math.sin(x * 2.1 + 0.4);
const wave = (x, y) => 0.055 * Math.cos(x * 4.4 + y * 0.8) * ease(0.1, 1.2, y) + 0.03 * Math.sin(x * 6.6 + y * 5) * ease(0.1, 0.8, y);

// [x, y, half-width, half-height, kind]; y and x in the unbent wall
const HOLES = [];
[[-1.2, 0.15], [-0.78, 0.19], [-0.36, 0.14], [0, 0.17], [0.36, 0.14], [0.78, 0.19], [1.2, 0.15]].forEach(([x, r], i) => HOLES.push([x, 0.13, r, i === 3 ? 0.29 : 0.25, i === 3 ? 'gate' : 'shop']));
for (let f = 1; f < 5; f++)
  [[-1.27, 0.09], [-0.95, 0.12], [-0.62, 0.085], [-0.22, 0.125], [0.17, 0.11], [0.56, 0.085], [0.92, 0.13], [1.27, 0.09]].forEach(([x, r], i) => {
    const shift = 0.035 * Math.sin(f * 2.4 + i * 1.9),
      low = FLOORS[f] + 0.06,
      high = FLOORS[f + 1] - (f === 4 ? 0.1 : 0.07);
    HOLES.push([x + shift, (low + high) / 2, r * (0.92 + 0.16 * ((i + f) % 2)), (high - low) / 2, (i + f) % 3 === 1 || (f === 1 && i % 2) ? 'balcony' : (i * 2 + f) % 5 === 0 ? 'blind' : 'window']);
  });
const around = (x, y, [u, v, rx, ry]) => Math.pow(Math.pow(Math.abs(x - u) / rx, 3.6) + Math.pow(Math.abs(y - v) / ry, 3.6), 1 / 3.6);

function depthAt(x, y) {
  let s = 9,
    deep = 0;
  for (const h of HOLES) {
    if (Math.abs(x - h[0]) > 0.4 || Math.abs(y - h[1]) > 0.45) continue;
    s = Math.min(s, around(x, y, h));
  }
  // every floor ends in a brow of stone that shades the one beneath
  for (let f = 1; f < 6; f++) deep += (f === 5 ? 0.075 : 0.06) * Math.exp(-Math.pow((y - FLOORS[f] - 0.005) * 21, 2)) * (0.75 + 0.4 * Math.sin(x * 5 + f * 1.7));
  const lip = 0.022 * Math.exp(-Math.pow((s - 1.2) * 6, 2)),
    hollow = ease(1.12, 0.86, s);
  return { z: swell(x) + deep * (1 - hollow * 0.6) + lip + 0.012 * noise(x * 7, y * 7, 4) - 0.13 * hollow, hollow, brow: deep };
}

function cliff(b) {
  relief(b, {
    w: W, h: H, nx: 92, ny: 54, skin: 'bcnLime',
    at: (x, y) => [x, y + wave(x, y), depthAt(x, y).z],
    tone: (x, y) => {
      const { hollow, brow } = depthAt(x, y);
      const low = ease(0.03, 0.07, depthAt(x, y + 0.075).brow) * (brow < 0.03 ? 0.42 : 0);
      return mix(mix(mix(STONE, LIGHT, 0.35 + 0.45 * (y / H)), LIGHT, brow * 7), SHADE, Math.max(hollow * 0.85, low));
    },
  });
}

function windows(b, rand) {
  for (const [x, y, rx, ry, kind] of HOLES) {
    const z = swell(x) - 0.098,
      v = y + wave(x, y),
      w = rx * 2.0,
      h = ry * 1.94;
    if (kind === 'gate' || kind === 'shop') {
      // glass in an iron web like the cells of a leaf
      pane(b, x, v, z, w, h, '#1e2a34', '#5c7c8c');
      pane(b, x, v - h * 0.2, z + 0.003, w * 0.84, h * 0.4, '#ffdf9c', '#e8a860');
      for (let i = 0; i < 5; i++) flat(b, G.torus(0.03 + ((i * 7) % 3) * 0.012, 0.0045, 3, 6), '#2c3034', [x + ((i % 3) - 1) * w * 0.28, v + h * (0.16 + 0.2 * ((i * 2) % 3) * 0.5), z + 0.008]);
      if (kind === 'gate') for (const s of [-0.24, 0, 0.24]) pane(b, x + s * w, v, z + 0.008, 0.009, h, '#2c3034');
      continue;
    }
    if (kind === 'blind') {
      pane(b, x, v, z, w, h, '#b8b09c', '#d8d2c0');
      for (let i = 0; i < 6; i++) pane(b, x, v - h / 2 + (h * (i + 0.5)) / 6, z + 0.003, w, 0.005, '#948c7a');
      continue;
    }
    pane(b, x, v, z, w, h, '#22303e', '#86a0ae');
    pane(b, x - w * 0.36, v, z + 0.002, w * 0.2, h, '#f4ecd8');
    for (const k of [-0.5, 0, 0.5]) pane(b, x + k * w, v, z + 0.004, 0.012, h, '#e8dcc0');
    pane(b, x, v + h * 0.24, z + 0.004, w, 0.009, '#e8dcc0');
    if (kind === 'balcony') seaweed(b, x, v - ry - 0.012, swell(x) + 0.03, rx * 2.5, 0.12, rand, 0.05);
    else flat(b, G.tube([[x - rx, v - ry * 0.74, swell(x) + 0.0], [x, v - ry * 0.8, swell(x) + 0.008], [x + rx, v - ry * 0.74, swell(x)]], 0.006, 4, 3), '#3a4248');
  }
  // columns of the ground floor
  for (const x of [-0.57, -0.19, 0.19, 0.57]) b.add(G.lathe([[0.062, 0], [0.045, 0.06], [0.04, 0.2], [0.05, 0.3], [0.085, 0.38]], 9), STONE, { at: [x, 0, swell(x) + 0.035], to: LIGHT, mat: 'fine' });
}

// ---------- roof ----------
const rim = (x) => H + wave(x, H);
const attic = (x) => 0.24 + 0.05 * Math.cos(x * 3.1 + 0.5) + 0.03 * Math.sin(x * 5.3);
function loft(b, rand) {
  relief(b, {
    w: W - 0.12, h: 1, nx: 46, ny: 7, skin: 'bcnLime',
    at: (x, v) => [x, rim(x) - 0.02 + v * attic(x), swell(x) * 0.7 - 0.05 - 0.13 * v * v],
    tone: (x, v) => mix('#e6dcc4', '#ffffff', 0.4 + v * 0.6),
  });
  for (let i = 0; i < 13; i++) {
    const x = (i / 12 - 0.5) * (W - 0.4),
      v = i % 2 ? 0.62 : 0.32,
      z = swell(x) * 0.7 - 0.045 - 0.13 * v * v;
    pane(b, x, rim(x) + v * attic(x) - 0.02, z + 0.004, 0.05, 0.04, '#fffaf0');
    pane(b, x, rim(x) + v * attic(x) - 0.022, z + 0.008, 0.036, 0.028, '#3a3a40');
  }
  // the terrace behind it, a rail and visitors
  solid(b, 0, H - 0.03, -0.62, W - 0.1, 0.2, 0.9, '#d8c8a8', '#f4e8cc');
  for (const [x, s] of [[-0.62, 1], [-0.52, 1], [0.12, 1], [0.95, 1]]) stroller(b, x, rim(x) + attic(x) - 0.04, -0.32, rand, { s: 0.16 * s, turn: rand() * 3 });
}

// A stair tower: a shaft that twists up to a bulb and a four-armed cross.
function stair(b, x, z, h, twist) {
  const y = 1.98,
    n = 14,
    rows = 13,
    P = [];
  for (let i = 0; i <= rows; i++) {
    const v = i / rows,
      r = (0.185 - 0.115 * Math.pow(v, 0.8)) * (1 + 0.05 * Math.sin(v * 22));
    P.push(Array.from({ length: n }, (_, j) => {
      const a = (j / n) * Math.PI * 2 + v * twist,
        k = r * (1 + 0.1 * Math.cos(2 * ((j / n) * Math.PI * 2)));
      return [k * Math.sin(a), v * h, k * Math.cos(a)];
    }));
  }
  const index = [],
    g = new THREE.BufferGeometry();
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) index.push(i * n + j, i * n + ((j + 1) % n), (i + 1) * n + ((j + 1) % n), i * n + j, (i + 1) * n + ((j + 1) % n), (i + 1) * n + j);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(2), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  clad(b, 'bcnTrencadis', g, '#d8c8a4', { at: [x, y, z], to: '#ffffff' });
  // ridge that climbs round it
  b.add(G.tube(Array.from({ length: 12 }, (_, i) => {
    const v = i / 11,
      a = -1.4 + v * (twist + 2.2),
      r = 0.2 - 0.115 * Math.pow(v, 0.8);
    return [x + r * Math.sin(a), y + v * h, z + r * Math.cos(a)];
  }), 0.013, 22, 4), '#fffaf0', { mat: 'fine' });
  b.add(G.lathe([[0.055, 0], [0.095, 0.05], [0.05, 0.12], [0.03, 0.15]], 9), '#efe4c8', { at: [x, y + h, z], to: '#ffffff' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    b.add(G.cyl(0.036, 0.022, 0.07, 6), '#fffdf4', { at: [x + 0.055 * Math.sin(a), y + h + 0.19, z + 0.055 * Math.cos(a)], rot: [1.57 * Math.cos(a), 0, -1.57 * Math.sin(a)] });
  }
  b.add(G.cone(0.034, 0.08, 6), '#ffffff', { at: [x, y + h + 0.25, z] });
}

// A chimney like a warrior: a turned shaft, a helmet and the dark of the visor.
function warrior(b, x, y, z, h, turn, tone = '#c89a68') {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.cyl(0.026, 0.044, h, 6), tone, { at: [0, h / 2, 0], to: '#eccb98', mat: 'fine' });
    p.add(G.lathe([[0.03, 0], [0.052, 0.03], [0.054, 0.075], [0.03, 0.125], [0, 0.14]], 7), tone, { at: [0, h - 0.01, 0], to: '#f8e0b4', mat: 'fine' });
    for (const s of [-1, 1]) flat(p, G.plane(0.024, 0.036), '#3c2a1e', [s * 0.021, h + 0.055, 0.052], undefined, [0, s * 0.42, s * 0.2]);
    flat(p, G.box(0.009, 0.075, 0.01), '#fff0cc', [0, h + 0.05, 0.056]);
  });
}

export function pedrera(b, rand) {
  solid(b, 0, H / 2, -0.76, W - 0.06, H, 0.84, '#cdbd9c', '#efe4cc');
  cliff(b);
  windows(b, rand);
  loft(b, rand);
  stair(b, -0.98, -0.55, 0.42, 3.4);
  stair(b, 0.42, -0.6, 0.5, -3.6);
  stair(b, 1.22, -0.72, 0.36, 3);
  const y = 1.99;
  for (const [x, z, h, t] of [[-0.42, -0.5, 0.3, 0.2], [-0.32, -0.56, 0.36, -0.3], [-0.22, -0.5, 0.29, -0.1], [-1.33, -0.6, 0.26, 0.4], [0.78, -0.55, 0.33, 0.1], [0.88, -0.6, 0.39, -0.4], [0.05, -0.75, 0.32, 0.3], [-0.62, -0.8, 0.3, 0], [0.98, -0.54, 0.3, -0.2]]) warrior(b, x, y, z, h + 0.09, t);
  // a chimney crowned with the green glass of broken bottles
  clad(b, 'bcnTrencadis', G.lathe([[0.04, 0], [0.032, 0.3], [0.06, 0.38], [0.05, 0.46], [0, 0.52]], 8), '#5c8a5a', { at: [1.02, y, -0.85], to: '#b8dca4' });
}
