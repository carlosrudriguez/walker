/**
 * Mtatsminda, the mountain at the end of the river: a dark hill sprinkled with
 * the lights of the town, the arcaded upper station of the funicular, its track
 * with two small cars, the red and white television mast on three legs, and the
 * great wheel of the park, which turns. Uses kit.js, the hill and sweeps of
 * ../shared/shapes.js and the timing of ../shared/shuttle.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { hill, mix, sweep } from '../shared/shapes.js';
import { shuttle } from '../shared/shuttle.js';
import { block, window_ } from './shapes.js';

const [X, Z, H] = [16.3, -18.1, 2.95];
const WHEEL = [13.75, H + 0.78, -17.9],
  STATION = [16.0, H - 0.06, -17.5],
  MAST = [18.4, H - 0.05, -17.8];
const FOOT = [14.9, 1.72, -16.75];
const track = (k) => FOOT.map((v, i) => v + ([STATION[0] - 0.32, STATION[1] + 0.1, STATION[2] - 0.18][i] - v) * k);

export function mountain(b, night) {
  const rand = mulberry(3);
  const slope = hill(b, { x: X, z: Z, rx: 7.4, rz: 1.5, h: H, seed: 4, rough: 0.05, rings: 10, sides: 30, profile: (v) => 1 - 0.62 * v * v, paint: (a, v, r) => mix('#433a68', '#785a86', v * 0.45 + r() * 0.4) });
  // roads and houses climbing the slope
  for (let i = 0; i < 230; i++) {
    const [x, y, z] = slope(-1.3 + rand() * 2.6, 0.45 + Math.pow(rand(), 1.5) * 0.5, 0.012);
    b.add(G.plane(0.028 + rand() * 0.03, 0.028 + rand() * 0.022), ['#ffc478', '#ffe0a8', '#ffb050', '#ffd890'][i % 4], { at: [x, y, z + 0.03], mat: 'glow' });
  }
  // two lit roads winding up to the park
  for (const [a0, a1, v0, v1] of [[-1.2, 0.9, 0.5, 0.74], [1.1, -0.7, 0.62, 0.93]])
    for (let i = 0; i < 26; i++) {
      const k = i / 25,
        [x, y, z] = slope(a0 + (a1 - a0) * k, v0 + (v1 - v0) * k + 0.03 * Math.sin(k * 9), 0.012);
      b.add(G.plane(0.034, 0.034), '#fff0c0', { at: [x, y, z + 0.04], mat: 'glow' });
    }
  for (let i = 0; i < 34; i++) b.add(G.cone(0.07 + rand() * 0.05, 0.2 + rand() * 0.14, 6, { base: true }), '#2c3a5a', { at: [X - 3.2 + rand() * 6.6, H - 0.06, Z + 0.35 - rand() * 0.3], to: '#4c5a7a' });
  upperStation(b, night);
  mast(b, night);
  wheelStand(b, night);
  // the lower station at the foot of the track
  const [fx, fy, fz] = FOOT;
  b.add(block(0.62, 0.36, 0.2), '#d89a58', { at: [fx, fy - 0.12, fz + 0.12], to: '#fbdc98' });
  b.add(G.prism(0.74, 0.14, 0.3), '#8c3a34', { at: [fx, fy + 0.24, fz + 0.1], to: '#c8604c' });
  for (const u of [-0.2, 0, 0.2]) window_(b, fx + u, fy - 0.05, fz + 0.224, 0.1, 0.22, { kind: 'round', cols: 1, rows: 2, trim: null, sill: false });
  night.halo(fx, fy + 0.05, fz + 0.3, 0.9, '#ffb050', 0.4);
  const rail = (d) => b.add(sweep(Array.from({ length: 9 }, (_, i) => track(i / 8).map((v, k) => (k ? v : v + d)).concat(0.012)), 4), '#c8a888', {});
  rail(-0.05), rail(0.05);
  for (let i = 1; i < 14; i++) {
    const [x, y, z] = track(i / 14);
    b.add(G.sphere(0.022, 5, 4), '#ffe0a0', { at: [x + 0.13, y + 0.03, z + 0.03], mat: 'glow' });
  }
}

function upperStation(b, night) {
  const [x, y, z] = STATION;
  b.add(block(1.5, 0.42, 0.3), '#d89850', { at: [x, y, z], to: '#ffe0a0' });
  for (let i = 0; i < 9; i++) window_(b, x + (i - 4) * 0.158, y + 0.08, z + 0.152, 0.1, 0.27, { kind: 'round', cols: 1, rows: 2, trim: '#fff0cc', sill: false });
  b.add(G.box(1.6, 0.04, 0.38), '#fff0cc', { at: [x, y + 0.43, z] });
  b.add(block(0.5, 0.22, 0.24), '#d89850', { at: [x, y + 0.44, z], to: '#ffe0a0' });
  for (const u of [-0.14, 0, 0.14]) window_(b, x + u, y + 0.48, z + 0.122, 0.08, 0.14, { kind: 'round', cols: 1, rows: 1, trim: null, sill: false });
  b.add(G.box(0.58, 0.03, 0.3), '#fff0cc', { at: [x, y + 0.67, z] });
  b.add(G.dome(0.17, 14, 6), '#c88840', { at: [x, y + 0.68, z], to: '#ffe8a8' });
  b.add(G.cone(0.014, 0.12, 5, { base: true }), '#ffe8a8', { at: [x, y + 0.84, z], mat: 'glow' });
  night.halo(x, y + 0.3, z + 0.3, 2.3, '#ffb050', 0.4);
}

function mast(b, night) {
  const [x, y, z] = MAST,
    red = '#e8382c',
    white = '#fff0e8',
    glow = { mat: 'glow' };
  const leg = (p, q, r, n) => {
    for (let i = 0; i < n; i++) {
      const at = (k) => p.map((v, j) => v + (q[j] - v) * k);
      b.add(sweep([[...at(i / n), r], [...at((i + 1) / n), r * 0.92]], 5), i % 2 ? white : red, glow);
    }
  };
  const [w, t] = [0.36, 0.86];
  for (const s of [-1, 1]) leg([x + s * w, y, z + 0.1], [x + s * 0.05, y + t, z], 0.021, 4);
  leg([x, y, z + 0.26], [x, y + t, z], 0.021, 4);
  for (const [v, k] of [[0.24, 0.72], [0.5, 0.45], [0.72, 0.22]]) {
    b.add(G.box(w * 2 * k, 0.02, 0.02), white, { at: [x, y + v, z + 0.06], ...glow });
    for (const s of [-1, 1]) b.add(sweep([[x + s * w * k, y + v, z + 0.06, 0.008], [x - s * w * k * 0.72, y + v + 0.2, z + 0.04, 0.008]], 4), red, glow);
  }
  // round decks, the shaft in bands and the antenna
  b.add(G.cyl(0.13, 0.1, 0.07, 12), white, { at: [x, y + t + 0.02, z], ...glow });
  b.add(G.cyl(0.14, 0.14, 0.02, 12), red, { at: [x, y + t + 0.07, z], ...glow });
  leg([x, y + t, z], [x, y + t + 0.62, z], 0.034, 6);
  b.add(G.cyl(0.08, 0.06, 0.05, 10), white, { at: [x, y + t + 0.62, z], ...glow });
  leg([x, y + t + 0.62, z], [x, y + t + 1.0, z], 0.017, 4);
  for (const v of [0.9, t + 0.66, t + 1.02]) {
    b.add(G.sphere(0.034, 8, 6), '#ff5a48', { at: [x, y + v, z + 0.05], ...glow });
    night.halo(x, y + v, z + 0.1, 0.6, '#ff3020', 0.55);
  }
}

function wheelStand(b, night) {
  const [x, y, z] = WHEEL;
  for (const s of [-1, 1]) b.add(sweep([[x + s * 0.34, H - 0.06, z + 0.1, 0.022], [x, y, z + 0.08, 0.02]], 5), '#8cc4f8', { mat: 'glow' });
  night.halo(x, y, z, 2.3, '#4c9cff', 0.4);
}

// The turning wheel and the two cars: [meshes], update(t).
export function rides() {
  const b = new Bake(),
    R = 0.72,
    glow = { mat: 'glow' };
  b.add(G.torus(R, 0.017, 4, 40), '#9cd8ff', glow);
  b.add(G.torus(R * 0.86, 0.01, 3, 36), '#e4f6ff', glow);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.add(G.box(0.01, R, 0.01, { base: true }), '#d4ecff', { rot: [0, 0, a], ...glow });
    b.add(G.sphere(0.05, 6, 5), ['#ff7ab0', '#ffe070', '#7ce8ff'][i % 3], { at: [-R * 1.06 * Math.sin(a), R * 1.06 * Math.cos(a), 0.01], ...glow });
  }
  b.add(G.cyl(0.07, 0.07, 0.05, 14), '#fff0b0', { rot: [Math.PI / 2, 0, 0], ...glow });
  const wheel = b.build().children[0];
  wheel.position.set(...WHEEL);

  const c = new Bake();
  c.add(G.box(0.17, 0.14, 0.12, { base: true }), '#c82c34', { to: '#ff6a58', ...glow });
  c.add(G.box(0.14, 0.055, 0.122), '#ffe8a8', { at: [0, 0.085, 0.002], ...glow });
  c.add(G.box(0.19, 0.02, 0.14), '#fff0e4', { at: [0, 0.15, 0], ...glow });
  const cars = new THREE.InstancedMesh(c.build().children[0].geometry, wheel.material, 2),
    spot = new THREE.Object3D();
  cars.name = 'funicular';
  cars.frustumCulled = false;
  const [p, q] = [track(0), track(1)];
  spot.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]) * 0.55;
  return {
    meshes: [wheel, cars],
    update(t) {
      wheel.rotation.z = -t * 0.09;
      const k = shuttle(t + 6, 22, 4).at;
      [k, 1 - k].forEach((at, i) => {
        const [x, y, z] = track(at);
        // the cars pass on the loop halfway
        spot.position.set(x + (i ? 1 : -1) * 0.12 * Math.sin(Math.PI * at) ** 4, y, z);
        spot.updateMatrix();
        cars.setMatrixAt(i, spot.matrix);
      });
      cars.instanceMatrix.needsUpdate = true;
    },
  };
}
