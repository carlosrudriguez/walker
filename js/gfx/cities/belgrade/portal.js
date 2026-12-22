/**
 * The west front of Saint Sava: a marble gable with a mosaic roundel, a frieze
 * that climbs under the eaves, and three deep porches with carved arches,
 * golden mosaics of a saint between angels, panelled bronze doors and a broad
 * flight of steps. Stands on z = 0. Uses kit.js and the
 * shapes, skins and streets of ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { archPane, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';

const MARBLE = '#dccfc6',
  WHITE = '#fff6ea',
  TRIM = '#fffaf2',
  JOINT = '#c4b2a5',
  ROSE = '#dcb8a6',
  COPPER = '#4b9b97',
  COPPER_LIGHT = '#98d2ca',
  GOLD = '#d99a2a',
  GOLD_LIGHT = '#ffe08a';

// A haloed figure for the mosaics, `s` tall, standing on y.
function saint(b, x, y, z, s, robe, cloak, wings = false) {
  if (wings) for (const e of [-1, 1]) b.add(G.ico(1, 0), '#f4e2c0', { at: [x + e * s * 0.2, y + s * 0.52, z], rot: [0, 0, -e * 0.5], scale: [s * 0.1, s * 0.32, 0.004], to: '#c98a5c' });
  b.add(new THREE.CircleGeometry(s * 0.17, 14), GOLD_LIGHT, { at: [x, y + s * 0.82, z + 0.003] });
  b.add(new THREE.CircleGeometry(s * 0.1, 10), '#e9b98c', { at: [x, y + s * 0.81, z + 0.006], to: '#f6d4ac' });
  b.add(G.extrude([[-s * 0.2, 0], [s * 0.2, 0], [s * 0.15, s * 0.62], [s * 0.05, s * 0.7], [-s * 0.05, s * 0.7], [-s * 0.15, s * 0.62]], 0.004), robe, { at: [x, y, z + 0.003], to: cloak });
  b.add(pane(s * 0.045, s * 0.5), GOLD_LIGHT, { at: [x, y + s * 0.3, z + 0.008] });
}

function door(b, x, w, h) {
  b.add(pane(w + 0.03, h + 0.02), '#8a6440', { at: [x, h / 2 + 0.01, 0.022], to: '#c49a64' });
  b.add(pane(w, h), '#4c2f22', { at: [x, h / 2, 0.025], to: '#7d5236' });
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = ((i + 0.55) / 4.15) * h;
      b.add(pane(w * 0.39, h * 0.19), '#a87448', { at: [x + s * w * 0.24, y, 0.028] });
      b.add(pane(w * 0.33, h * 0.155), '#5c3a28', { at: [x + s * w * 0.24, y, 0.031], to: '#96623e' });
      b.add(G.ico(0.012, 0), '#e2b070', { at: [x + s * w * 0.24, y, 0.033] });
    }
  b.add(pane(0.01, h), '#2f1d18', { at: [x, h / 2, 0.034] });
  for (const s of [-1, 1]) b.add(G.torus(0.014, 0.004, 3, 8), GOLD_LIGHT, { at: [x + s * 0.03, h * 0.45, 0.038] });
}

function porch(b, x, u, h, main) {
  const r = u / 2,
    spring = h - r;
  b.add(archPane(u + 0.15, h + 0.085), JOINT, { at: [x, 0, 0.004] });
  b.add(archPane(u + 0.13, h + 0.075), TRIM, { at: [x, 0, 0.007] });
  // three receding mouldings, the middle one in rose marble
  for (const [k, t, tone] of [[0.052, 0.016, TRIM], [0.026, 0.013, ROSE], [0.004, 0.011, WHITE]]) b.add(new THREE.TorusGeometry(r + k, t, 4, 14, Math.PI), tone, { at: [x, spring, 0.014] });
  for (let i = 0; i < 13; i++) {
    const a = ((i + 0.5) / 13) * Math.PI;
    b.add(G.ico(0.009, 0), i % 2 ? GOLD_LIGHT : TRIM, { at: [x + (r + 0.04) * Math.cos(a), spring + (r + 0.04) * Math.sin(a), 0.032] });
  }
  b.add(archPane(u, h), '#a88858', { at: [x, 0, 0.013], to: '#ecd29a' });
  b.add(archPane(u * 0.9, h * 0.965), '#c89a48', { at: [x, 0, 0.017], to: '#f8dc94' });
  // sparkle of the tesserae
  const rand = mulberry(Math.round(200 + x * 90));
  for (let i = 0; i < 46; i++) {
    const v = h * 0.56 + rand() * h * 0.36,
      half = v > spring ? Math.sqrt(Math.max(0, (r * 0.86) ** 2 - (v - spring) ** 2)) : r * 0.86;
    b.add(pane(0.01, 0.01), ['#ffefb8', '#b9772c', '#fff6d6', '#dca040'][i % 4], { at: [x + (rand() * 2 - 1) * half, v, 0.019] });
  }
  saint(b, x, h * 0.57, 0.02, h * 0.27, '#3d5f94', '#a8413c');
  if (main) for (const s of [-1, 1]) saint(b, x + s * 0.135, h * 0.57, 0.02, h * 0.2, '#e8dcc4', s > 0 ? '#5c8a6c' : '#b0683c', true);
  door(b, x, u * 0.66, h * 0.5);
  box(b, TRIM, x, h * 0.535, 0.028, u * 0.92, 0.022, 0.02);
  // twin columns with carved capitals
  for (const s of [-1, 1])
    for (const [d, z] of [[0.03, 0.032], [0.068, 0.02]]) {
      const c = x + s * (r + d);
      b.add(G.cyl(0.015, 0.017, spring - 0.09, 7, { base: true, open: true }), d > 0.05 ? ROSE : WHITE, { at: [c, 0.045, z], to: TRIM });
      box(b, TRIM, c, 0.024, z, 0.044, 0.048, 0.044);
      b.add(G.cyl(0.027, 0.015, 0.045, 7), '#e8d8c4', { at: [c, spring - 0.022, z], to: TRIM });
      box(b, TRIM, c, spring + 0.008, z, 0.054, 0.018, 0.05);
    }
}

function roundel(b) {
  const y = 1.32;
  for (const [r, tone, to, z] of [[0.185, JOINT, JOINT, 0.005], [0.175, TRIM, WHITE, 0.008], [0.15, '#c8902c', '#f8d884', 0.012], [0.105, '#335f86', '#5c94b8', 0.015]]) b.add(new THREE.CircleGeometry(r, 26), tone, { at: [0, y, z], to });
  b.add(G.torus(0.162, 0.011, 4, 26), GOLD, { at: [0, y, 0.012], to: GOLD_LIGHT });
  b.add(G.torus(0.106, 0.006, 4, 22), GOLD_LIGHT, { at: [0, y, 0.016] });
  for (let i = 0; i < 16; i++) b.add(G.ico(0.0085, 0), i % 2 ? '#a8413c' : '#fff0c8', { at: [0.128 * Math.sin((i / 16) * 6.283), y + 0.128 * Math.cos((i / 16) * 6.283), 0.016] });
  b.sub({ at: [0, y - 0.09, 0.016] }, (p) => saint(p, 0, 0, 0, 0.185, '#8c3038', '#c8524a'));
}

export function portal(b) {
  const w = 0.94,
    eaves = 1.26,
    peak = 1.74;
  clad(b, 'marble', G.extrude([[-w, 0], [w, 0], [w, eaves], [0, peak], [-w, eaves]], 1.3), MARBLE, { at: [0, 0, -0.65], to: WHITE });
  const slant = Math.atan2(peak - eaves, w),
    long = Math.hypot(w, peak - eaves);
  for (const s of [-1, 1]) {
    clad(b, 'copper', G.box(long + 0.06, 0.05, 1.4), COPPER, { at: [(s * w) / 2, (eaves + peak) / 2 + 0.035, -0.64], rot: [0, 0, -s * slant], to: COPPER_LIGHT });
    for (const [d, t, z] of [[-0.008, 0.026, 0.024], [-0.034, 0.018, 0.014]]) b.add(G.box(long, t, 0.05), TRIM, { at: [(s * w) / 2, (eaves + peak) / 2 + d, z], rot: [0, 0, -s * slant] });
    // blind arches that climb with the gable
    for (let i = 0; i < 9; i++) {
      const x = s * (0.09 + i * 0.094),
        top = peak - (Math.abs(x) * (peak - eaves)) / w - 0.075;
      if (Math.abs(x) < 0.16) continue;
      b.add(archPane(0.064, 0.11), JOINT, { at: [x, top - 0.1, 0.005] });
      b.add(archPane(0.046, 0.09), '#b7a497', { at: [x, top - 0.1, 0.008], to: '#d8c8bc' });
    }
    box(b, MARBLE, s * (w - 0.045), eaves / 2, 0.008, 0.09, eaves, 0.03, WHITE);
  }
  for (const y of [1.075, 1.115]) box(b, ROSE, 0, y, 0.004, 1.7, 0.016, 0.014, '#efd2c0');
  porch(b, -0.57, 0.38, 0.88, false);
  porch(b, 0.57, 0.38, 0.88, false);
  porch(b, 0, 0.46, 1.0, true);
  roundel(b);
  for (let i = 0; i < 5; i++) box(b, i % 2 ? '#e8dcd0' : TRIM, 0, 0.009 + i * 0.017, 0.32 - i * 0.065, 2.56 - i * 0.09, 0.019, 0.42);
  for (const s of [-1, 1]) {
    box(b, MARBLE, s * 1.36, 0.07, 0.22, 0.12, 0.14, 0.56, TRIM);
    b.add(G.lathe([[0.03, 0], [0.018, 0.02], [0.05, 0.05], [0.058, 0.08], [0.05, 0.085], [0, 0.07]], 10), '#cdbba8', { at: [s * 1.36, 0.14, 0.42], to: TRIM });
    b.add(G.ico(0.05, 1), '#4c7f36', { at: [s * 1.36, 0.25, 0.42], to: '#a4c45c' });
  }
}
