/**
 * La Ermita at the head of the Bajada: a small yellow church whose roof has fallen
 * in, with a cracked bell gable, bare rafters, patches of brick where the plaster
 * has gone, and the black vultures that keep it company. Stands on y = 0, facing
 * +z. Meant for the floodlit Bake. Uses kit.js and ./forms.js, for the plaster too.
 */
import { G, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { archPts, halo, plaster, pool, rod, urn, wash } from './forms.js';

const WALL = '#dda838',
  HIGH = '#f2cc66',
  TRIM = '#fff0cc',
  LOW = '#d2b880',
  TIMBER = '#5c402c',
  BRICK = '#b0623e',
  W = 1.25,
  D = 1.7,
  H = 0.94,
  Y = 0.06;

// Plaster gone from the wall: a ragged patch with courses of brick.
function patch(b, x, y, z, w, h, seed, turn = 0) {
  const rand = mulberry(seed),
    line = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2,
        r = 0.7 + rand() * 0.45;
      return [Math.cos(a) * r * w * 0.5, Math.sin(a) * r * h * 0.5];
    });
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.extrude(line, 0.006), BRICK, { to: '#cc8054' });
    for (let v = -h * 0.36; v < h * 0.4; v += 0.03) p.add(G.box(w * 0.66 * (1 - Math.abs(v / h) * 0.9), 0.005, 0.004), '#e8c49c', { at: [0, v, 0.004] });
  });
}
const crack = (b, points, z) => points.slice(1).forEach((q, i) => rod(b, [...points[i], z], [...q, z], 0.0065, '#6a4a34', { seg: 3 }));

function vulture(b, x, y, z, turn, spread) {
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    p.add(G.sphere(1, 7, 6), '#1c1a22', { at: [0, 0.055, 0], scale: [0.032, 0.05, 0.036], rot: [0.35, 0, 0], to: '#3a3644' });
    p.add(G.box(0.03, 0.05, 0.012), '#1c1a22', { at: [0, 0.015, -0.035], rot: [0.5, 0, 0] });
    p.add(G.sphere(0.014, 6, 5), '#5a4a4c', { at: [0, 0.115, 0.022] });
    p.add(G.cone(0.007, 0.02, 4), '#d8c8a8', { at: [0, 0.11, 0.042], rot: [1.9, 0, 0] });
    if (spread) for (const s of [-1, 1]) p.add(G.extrude([[0, 0], [0.12, 0.05], [0.15, 0.0], [0.13, -0.05], [0.09, -0.03], [0.07, -0.07], [0, -0.05]], 0.008), '#24212c', { at: [s * 0.022, 0.075, 0], rot: [0, s < 0 ? Math.PI : 0, 0], to: '#4a4656' });
  });
}

function nave(b) {
  b.add(G.box(W + 0.14, Y, D + 0.2, { base: true }), '#b8a88c', { at: [0, 0, -D / 2 + 0.03], to: '#e0d0b0' });
  for (const s of [-1, 1]) {
    plaster(b, G.box(0.1, H, D, { base: true }), '#c08c34', { at: [s * (W / 2 - 0.05), Y, -D / 2], to: HIGH });
    b.add(G.box(0.14, 0.035, D * 0.62, { base: true }), TRIM, { at: [s * (W / 2 - 0.05), Y + H - 0.02, -D * 0.31] });
    for (let i = 0; i < 3; i++) {
      const z = -0.38 - i * 0.48;
      b.add(G.box(0.07, H * 0.92, 0.1, { base: true }), LOW, { at: [s * (W / 2 + 0.02), Y, z - 0.22], to: TRIM });
      b.add(G.extrude(archPts(0, 0, 0.2, 0.24, 7), 0.02), TRIM, { at: [s * (W / 2 + 0.002), Y + 0.36, z], rot: [0, Math.PI / 2, 0] });
      b.add(G.extrude(archPts(0, 0, 0.14, 0.23, 7), 0.022), i === 1 ? '#ffb552' : '#4c3a4c', { at: [s * (W / 2 + 0.006), Y + 0.38, z], rot: [0, Math.PI / 2, 0], to: i === 1 ? '#ffdc94' : '#7a6478', mat: i === 1 ? 'glow' : 'matte' });
      for (const k of [-0.035, 0.035]) b.add(G.box(0.008, 0.28, 0.008), '#2c2024', { at: [s * (W / 2 + 0.02), Y + 0.52, z + k] });
    }
  }
  // the back wall, broken down at one corner
  plaster(b, G.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, 0.5], [0.42, 0.62], [0.3, 0.58], [0.16, 0.8], [0, 0.86], [-0.2, 0.92], [-W / 2, 0.92]], 0.1), '#b8883c', { at: [0, Y, -D + 0.05], to: HIGH });
  b.add(G.box(W - 0.2, 0.02, D - 0.2), '#6a5a4a', { at: [0, Y + 0.01, -D / 2] });
  patch(b, W / 2 + 0.004, Y + 0.72, -0.42, 0.3, 0.2, 5, Math.PI / 2);
  patch(b, W / 2 + 0.004, Y + 0.18, -1.1, 0.34, 0.22, 6, Math.PI / 2);
}

// Tiles hold over the front; behind them only rafters and laths are left.
function brokenRoof(b) {
  const rise = 0.36,
    half = W / 2 + 0.07,
    slant = Math.hypot(half, rise),
    pitch = Math.atan2(rise, half),
    y = Y + H + rise / 2;
  for (const s of [-1, 1]) {
    for (let r = 0; r < 7; r++)
      for (let k = 0; k < 6; k++) {
        const z = -0.17 - r * 0.1;
        if (r > 3 && (k * 7 + r * 5 + (s > 0 ? 3 : 0)) % 4 > 6 - r) continue;
        const u = (k + 0.5) / 6;
        b.add(G.cyl(0.05, 0.05, slant / 6 + 0.02, 5, { open: true }), '#a04a30', { at: [s * half * u, Y + H + rise * (1 - u) + 0.012, z], rot: [0, 0, s * (Math.PI / 2 - pitch)], scale: [0.5, 1, 1], to: '#dc8458' });
      }
    for (let i = 0; i < 7; i++) {
      if (i === 4 && s > 0) continue;
      const z = -0.2 - i * 0.22,
        fallen = i === 5 && s < 0;
      b.add(G.box(slant * (fallen ? 0.6 : 1), 0.032, 0.036), TIMBER, { at: [(s * half) / 2, y - (fallen ? 0.12 : 0), z], rot: [0, 0, -s * pitch * (fallen ? 0.3 : 1)], to: '#94704c' });
    }
    for (const u of [0.3, 0.62]) b.add(G.box(0.02, 0.016, D * (s < 0 ? 0.86 : 0.62)), '#7c5c40', { at: [s * half * u, Y + H + rise * (1 - u) + 0.024, -D * (s < 0 ? 0.48 : 0.38)] });
  }
  b.add(G.box(0.045, 0.045, D * 0.9), TIMBER, { at: [0, Y + H + rise, -D * 0.5], to: '#94704c' });
  vulture(b, 0.02, Y + H + rise + 0.02, -1.0, 0.5, true);
  vulture(b, -0.02, Y + H + rise + 0.02, -1.36, -0.4, false);
}

function front(b) {
  const outline = [[-W / 2, 0], [W / 2, 0], [W / 2, H], [0.45, H], [0.45, H + 0.08], [0.33, H + 0.13], [0.24, H + 0.25], [0.12, H + 0.32], [0, H + 0.34], [-0.12, H + 0.32], [-0.24, H + 0.25], [-0.33, H + 0.13], [-0.45, H + 0.08], [-0.45, H], [-W / 2, H]];
  const oculus = Array.from({ length: 14 }, (_, i) => [Math.cos((-i / 14) * Math.PI * 2) * 0.09, H - 0.13 + Math.sin((-i / 14) * Math.PI * 2) * 0.09]);
  plaster(b, G.extrude(outline, 0.12, { holes: [archPts(0, 0.03, 0.32, 0.34, 9), oculus] }), WALL, { at: [0, Y, -0.06], to: HIGH });
  // a raised edge follows the curve of the pediment
  outline.slice(2, 15).forEach((p, i, list) => i && rod(b, [list[i - 1][0], list[i - 1][1] + Y, 0.01], [p[0], p[1] + Y, 0.01], 0.02, TRIM, { seg: 5 }));
  // doors of old planks with studs
  for (const s of [-1, 1]) {
    b.add(G.box(0.155, 0.46, 0.03, { base: true }), '#5a3018', { at: [s * 0.08, Y + 0.02, -0.07], to: '#8a5230' });
    for (let i = 0; i < 6; i++) b.add(G.ico(0.008, 0), '#e8bc64', { at: [s * (0.05 + (i % 2) * 0.06), Y + 0.12 + Math.floor(i / 2) * 0.13, -0.05] });
  }
  b.add(G.box(0.012, 0.5, 0.02), '#3a2014', { at: [0, Y + 0.25, -0.05] });
  b.add(G.cyl(0.09, 0.09, 0.02, 14), '#ffb04c', { at: [0, Y + H - 0.13, -0.09], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
  b.add(G.torus(0.1, 0.02, 5, 16), TRIM, { at: [0, Y + H - 0.13, 0.008] });
  for (let i = 0; i < 4; i++) b.add(G.box(0.18, 0.008, 0.01), '#6a4a34', { at: [0, Y + H - 0.13, -0.03], rot: [0, 0, (i * Math.PI) / 4] });
  b.add(G.extrude(archPts(0, 0, 0.46, 0.34, 9), 0.035, { holes: [archPts(0, 0.0001, 0.32, 0.34, 9)] }), TRIM, { at: [0, Y, 0.014] });
  b.add(G.box(0.05, 0.08, 0.05), TRIM, { at: [0, Y + 0.54, 0.02] });
  for (const x of [-0.58, -0.32, 0.32, 0.58]) {
    b.add(G.box(0.08, H - 0.06, 0.045, { base: true }), LOW, { at: [x, Y, 0.014], to: TRIM });
    b.add(G.box(0.11, 0.05, 0.06, { base: true }), TRIM, { at: [x, Y, 0.016] });
    b.add(G.box(0.11, 0.03, 0.06), TRIM, { at: [x, Y + H - 0.09, 0.018] });
  }
  b.add(G.box(W + 0.1, 0.045, 0.1), TRIM, { at: [0, Y + H - 0.02, 0.01] });
  b.add(G.box(W + 0.14, 0.02, 0.13), '#fff8e2', { at: [0, Y + H + 0.01, 0.01] });
  for (const s of [-1, 1]) {
    // barred windows beside the door
    b.add(G.box(0.17, 0.27, 0.03), TRIM, { at: [s * 0.45, Y + 0.5, 0.005] });
    b.add(G.box(0.115, 0.2, 0.03), '#4a3a48', { at: [s * 0.45, Y + 0.5, 0.01], to: '#7c6478' });
    for (let k = -1; k <= 1; k++) b.add(G.box(0.008, 0.2, 0.01), '#1f1a1c', { at: [s * 0.45 + k * 0.034, Y + 0.5, 0.03] });
    b.add(G.box(0.21, 0.03, 0.06), TRIM, { at: [s * 0.45, Y + 0.65, 0.02] });
    b.add(G.box(0.09, 0.12, 0.09, { base: true }), TRIM, { at: [s * 0.58, Y + H + 0.02, -0.04] });
    urn(b, s * 0.58, Y + H + 0.13, -0.04, 1, LOW, TRIM);
  }
  patch(b, 0.21, Y + 0.76, 0.004, 0.2, 0.14, 8);
  patch(b, -0.45, Y + 0.18, 0.004, 0.16, 0.2, 9);
  crack(b, [[0.12, Y + 1.24], [0.19, Y + 1.1], [0.14, Y + 1.0], [0.24, Y + 0.86], [0.21, Y + 0.7], [0.26, Y + 0.56]], 0.004);
  crack(b, [[-0.36, Y + 1.0], [-0.24, Y + 0.84], [-0.27, Y + 0.7]], 0.004);
}

function bellGable(b) {
  const y = Y + H + 0.3,
    line = [[-0.31, 0], [0.31, 0], [0.31, 0.38], [0.24, 0.47], [0.16, 0.4], [0.1, 0.5], [0.03, 0.44], [-0.03, 0.6], [-0.13, 0.66], [-0.24, 0.6], [-0.31, 0.6]];
  plaster(b, G.extrude(line, 0.11, { holes: [archPts(-0.14, 0.1, 0.16, 0.17, 7), archPts(0.14, 0.1, 0.16, 0.12, 7)] }), WALL, { at: [0, y, -0.07], to: HIGH });
  b.add(G.box(0.7, 0.04, 0.16), TRIM, { at: [0, y, -0.06] });
  for (const x of [-0.27, 0, 0.27]) b.add(G.box(0.045, 0.36, 0.03, { base: true }), LOW, { at: [x, y + 0.02, -0.005], to: TRIM });
  b.add(G.box(0.34, 0.03, 0.14), TRIM, { at: [-0.15, y + 0.4, -0.06] });
  // the bell left in its arch, on a beam
  b.add(G.box(0.18, 0.025, 0.03), TIMBER, { at: [-0.14, y + 0.29, -0.07] });
  b.add(G.lathe([[0, 0.1], [0.028, 0.095], [0.036, 0.05], [0.055, 0.0], [0, 0.0]], 9), '#7a5a2c', { at: [-0.14, y + 0.17, -0.07], to: '#d8a850' });
  rod(b, [-0.12, y + 0.6, -0.07], [-0.12, y + 0.86, -0.07], 0.01, '#e8d8b0');
  b.add(G.box(0.12, 0.016, 0.016), '#e8d8b0', { at: [-0.12, y + 0.78, -0.07], rot: [0, 0, 0.12] });
  crack(b, [[0.07, y + 0.46], [0.02, y + 0.32], [0.07, y + 0.22], [0.02, y + 0.08]], -0.012);
  patch(b, 0.2, y + 0.34, -0.012, 0.13, 0.11, 12);
  vulture(b, 0.26, y + 0.41, -0.07, 0.3, false);
  halo(b, -0.14, y + 0.2, 0.02, 0.4, '#ffbf6a', 0.4);
}

export function ermita(b) {
  nave(b);
  brokenRoof(b);
  front(b);
  bellGable(b);
  // steps, fallen stones and weeds
  for (let i = 0; i < 2; i++) b.add(G.box(0.62 + i * 0.16, 0.03, 0.14), '#e0d0b0', { at: [0, 0.045 - i * 0.03, 0.13 + i * 0.08] });
  const rand = mulberry(4);
  for (let i = 0; i < 16; i++) {
    const s = rand() < 0.6 ? 1 : -1;
    b.add(G.ico(0.024 + rand() * 0.032, 0), mix('#c89a48', '#f0dca8', rand()), { at: [s * (0.4 + rand() * 0.42), 0.03, 0.1 + rand() * 0.24], rot: [i, i * 2, 0], mat: 'flat' });
    b.add(G.cone(0.02, 0.07, 4), '#5c7c34', { at: [s * (0.66 + rand() * 0.06), 0.05, -rand() * 1.5], to: '#a8bc58' });
  }
  halo(b, 0, 0.62, 0.3, 0.95, '#ffcf8a', 0.16);
  pool(b, 0, 0.02, 0.45, 1.1, '#ffbe70', 0.42, 0.5);
  wash(b, 0, 0.35, 0.05, 1.7, 1.3, '#ffb040', 0.22);
}

