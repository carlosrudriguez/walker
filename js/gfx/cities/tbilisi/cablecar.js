/**
 * The cable car from Rike Park over the river to the fortress ridge: two glass
 * stations with their red fins, a pylon with a red lamp, two cables and a pair of
 * red cabins. The cabins run on their own cable, one up and one down, hang from
 * it by a jointed arm, and rest and turn back inside the halls, out of sight.
 * shuttle() also times the funicular. Uses kit.js.
 */
import { THREE, Bake, G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';
import { wall } from './shapes.js';

// Where the cables end inside the two halls, and where they cross the pylon.
export const UPPER = [1.5, 3.66, -7.6],
  LOWER = [17.75, 1.12, -2.55],
  PYLON = [8.35, 2.86, -5.6];
const APART = 0.2; // half the distance between the two cables
const SPANS = [[UPPER, PYLON, 0.12], [PYLON, LOWER, 0.24]];
const LENGTH = SPANS.map(([a, b]) => Math.hypot(...a.map((v, i) => b[i] - v)));
const SPLIT = LENGTH[0] / (LENGTH[0] + LENGTH[1]);
const across = new THREE.Vector3(LOWER[2] - UPPER[2], 0, UPPER[0] - LOWER[0]).normalize().multiplyScalar(APART);

// A point on the cable of side `s`, from 0 in the upper hall to 1 in the lower one.
export function cable(k, s) {
  const [[a, b, sag], u] = k < SPLIT ? [SPANS[0], k / SPLIT] : [SPANS[1], (k - SPLIT) / (1 - SPLIT)];
  const [x, y, z] = a.map((v, i) => v + (b[i] - v) * u);
  return [x + s * across.x, y - sag * 4 * u * (1 - u), z + s * across.z];
}

// There and back with a rest at each end; it speeds up and slows down out of sight.
export function shuttle(t, ride, wait) {
  const leg = Math.floor(t / (ride + wait)),
    u = Math.min(1, (t - leg * (ride + wait)) / ride),
    at = 0.5 + 0.62 * Math.sin((2 * u - 1) * Math.asin(0.5 / 0.62));
  return leg % 2 ? 1 - at : at;
}

// A hall of frosted glass; the cabins come in from the side `open` (1 is +x).
function station(b, night, [x, y, z], floor, open) {
  const [w, d, front] = [1.36, 1.3, z + 0.62],
    base = y - 0.7;
  wall(b, 'stone', x, floor, z, w + 0.1, base - floor, d + 0.1, '#7c6c84', '#c4b4c0', 0.25);
  b.add(G.box(w + 0.2, 0.05, d + 0.2), '#e8dce0', { at: [x, base, z] });
  // front and closed end, lit from inside
  b.add(G.box(w, 0.8, 0.03, { base: true }), '#e89a48', { at: [x, base + 0.02, front], to: '#ffe0a0', mat: 'glow' });
  b.add(G.box(0.03, 0.8, d, { base: true }), '#e89a48', { at: [x - (open * w) / 2, base + 0.02, z], to: '#ffe0a0', mat: 'glow' });
  b.add(G.box(w, 0.8, 0.03, { base: true }), '#8c6c70', { at: [x, base + 0.02, z - 0.62] });
  for (let i = 0; i <= 6; i++) b.add(G.box(0.026, 0.82, 0.03, { base: true }), '#4a4260', { at: [x + (i / 6 - 0.5) * w, base + 0.02, front + 0.02] });
  for (const v of [0.27, 0.54]) b.add(G.box(w, 0.018, 0.03), '#4a4260', { at: [x, base + v, front + 0.02] });
  for (let i = 0; i < 4; i++) b.add(G.box(0.05, 0.2, 0.01), '#b8683c', { at: [x + (i - 1.5) * 0.26, base + 0.14, front + 0.018], mat: 'glow' });
  // floating roof and the red fin
  b.add(G.box(w + 0.42, 0.06, d + 0.36), '#c4bcd4', { at: [x, base + 0.88, z], rot: [0, 0, open * 0.05], to: '#f4eef8' });
  b.add(G.extrude([[-0.3, 0], [0.3, 0], [0.16 * open + 0.02, 0.44], [0.16 * open - 0.12, 0.44]], 0.08), '#b81c2c', { at: [x, base + 0.9, z + 0.2], to: '#ff5a50' });
  night.halo(x, base + 0.4, front + 0.1, 1.9, '#ffb050', 0.34);
  night.lamp(x, base + 0.2, front + 0.7, 1.4, 1.1);
  night.lamp(x + open * 0.2, base + 1.4, z + 0.8, 1.0, 1.0, '#ffd0a0');
}

export function line(b, night, ground) {
  station(b, night, UPPER, ground(UPPER[0], UPPER[2]) - 0.3, 1);
  station(b, night, LOWER, 0, -1);
  const [x, y, z] = PYLON,
    foot = ground(x, z) - 0.05;
  for (const s of [-1, 1]) {
    b.add(sweep([[x + s * 0.13, foot, z + 0.1, 0.03], [x + s * 0.035, y + 0.02, z, 0.022]], 6), '#6c6480', { to: '#c8c0d8' });
    b.add(sweep([[x + s * 0.13, foot, z - 0.12, 0.03], [x + s * 0.035, y + 0.02, z, 0.022]], 6), '#6c6480', { to: '#c8c0d8' });
  }
  for (let i = 1; i < 7; i++) b.add(G.box(0.26 - i * 0.028, 0.016, 0.02), '#a89cb8', { at: [x, foot + ((y - foot) * i) / 7, z + 0.09 - i * 0.012] });
  b.add(G.box(0.05, 0.05, APART * 2 + 0.16), '#c83440', { at: [x, y + 0.02, z], rot: [0, Math.atan2(across.x, across.z), 0] });
  b.add(G.sphere(0.035, 8, 6), '#ff4a40', { at: [x, y + 0.09, z], mat: 'glow' });
  night.halo(x, y + 0.09, z + 0.06, 0.6, '#ff3a30', 0.7);
  for (const s of [-1, 1]) b.add(sweep(Array.from({ length: 41 }, (_, i) => [...cable(i / 40, s), 0.008]), 4), '#2c2840', { to: '#4c4668' });
}

// One cabin, hung from the origin.
function cabin() {
  const b = new Bake(),
    red = '#a01824',
    light = { mat: 'glow' };
  b.add(G.box(0.02, 0.17, 0.02), '#d0c8d8', { at: [0, -0.08, 0], ...light });
  b.add(G.box(0.12, 0.02, 0.03), '#d0c8d8', { at: [0, 0, 0], ...light });
  b.add(G.box(0.3, 0.07, 0.24), red, { at: [0, -0.385, 0], to: '#e8404a', ...light });
  b.add(G.cyl(0.21, 0.17, 0.04, 4, { base: true }), '#7c1220', { at: [0, -0.46, 0], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.8], to: red, ...light });
  b.add(G.box(0.28, 0.13, 0.22), '#ffbe60', { at: [0, -0.3, 0], to: '#fff0b8', ...light });
  for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(G.box(0.02, 0.15, 0.02), '#c02834', { at: [s * 0.142, -0.3, t * 0.112], ...light });
  for (const t of [-1, 1]) b.add(G.box(0.016, 0.14, 0.01), '#c02834', { at: [0, -0.3, t * 0.112], ...light });
  for (const u of [-0.07, 0.07]) b.add(G.sphere(0.025, 6, 5), '#5a3444', { at: [u, -0.32, 0.112], ...light }), b.add(G.box(0.05, 0.05, 0.01), ['#2c5a90', '#6c3a70'][u < 0 ? 0 : 1], { at: [u, -0.355, 0.112], ...light });
  b.add(G.box(0.31, 0.03, 0.25), '#c8303a', { at: [0, -0.222, 0], ...light });
  b.add(G.cyl(0.13, 0.21, 0.03, 4, { base: true }), '#e84c50', { at: [0, -0.208, 0], rot: [0, Math.PI / 4, 0], scale: [1, 1, 0.8], to: '#ff8a80', ...light });
  return b.build().children[0].geometry;
}

const RIDE = 34,
  WAIT = 3;
export function cabins() {
  const mesh = new THREE.InstancedMesh(cabin(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false }), 2),
    spot = new THREE.Object3D();
  mesh.name = 'cabins';
  mesh.frustumCulled = false;
  return {
    mesh,
    update(t) {
      const k = shuttle(t + 11, RIDE, WAIT);
      [[-1, k], [1, 1 - k]].forEach(([s, at], i) => {
        spot.position.set(...cable(at, s));
        spot.rotation.z = 0.025 * Math.sin(t * 1.3 + s) * Math.sin(Math.PI * at);
        spot.updateMatrix();
        mesh.setMatrixAt(i, spot.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
