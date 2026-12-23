/**
 * Cerro San Cristobal: a bare brown hill over the old city, covered to the
 * shoulders with small painted houses, with yellow stairways and their lamps, a
 * few masts, and on the summit the lookout and the cross that shines through the
 * mist. Far off, so only its slopes cast a shadow. Uses kit.js and ./land.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { WARM, halo, lerp, pick, plaster, pool, rod, smooth } from './forms.js';
import { ground } from './land.js';

const X = [9.6, 47],
  Z = [-15.6, -7.6];
const PEAK = [15.3, -12.4];

const bump = (x, z, px, pz, h, sx, sz) => h * Math.exp(-Math.pow(((x - px) / sx) ** 2 + ((z - pz) / sz) ** 2, 0.72));
function height(x, z) {
  let h =
    bump(x, z, ...PEAK, 2.45, 2.5, 3.2) + bump(x, z, 19.6, -13.2, 1.7, 3.0, 2.6) + bump(x, z, 24.8, -13.4, 1.45, 3.4, 2.6) + bump(x, z, 12.2, -13.4, 0.9, 1.9, 2.2) + bump(x, z, 31.5, -13.6, 1.8, 4, 2.6) + bump(x, z, 39.5, -13.6, 1.5, 4.2, 2.6);
  // levelled at the top, where the lookout stands
  h = lerp(2.42, h, smooth((Math.hypot(x - PEAK[0], z - PEAK[1]) - 0.6) / 0.7));
  h += 0.07 * Math.sin(x * 3.1 + z * 1.7) + 0.05 * Math.sin(x * 5.3 - z * 4.1);
  return ground(z) + Math.max(0, h * smooth((x - X[0]) / 2) * smooth((Z[1] - z) / 1.4) * smooth((X[1] - x) / 3)) - 0.02;
}

function slopes(b, rand) {
  const nx = 104,
    nz = 16,
    pos = [],
    colours = [];
  const at = (i, j) => {
    const inner = i && j && i < nx && j < nz ? 1 : 0,
      x = lerp(...X, i / nx) + inner * 0.1 * Math.sin(i * 12.9 + j * 78.2),
      z = lerp(...Z, j / nz) + inner * 0.12 * Math.sin(i * 39.3 + j * 11.1);
    return [x, height(x, z), z];
  };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      for (const t of [[p, s, r], [p, r, q]]) {
        pos.push(...t.flat());
        const high = (t[0][1] - ground(t[0][2])) / 2.6,
          gully = 0.5 + 0.5 * Math.sin(t[0][0] * 4.3 + Math.sin(t[0][2] * 1.6) * 1.4);
        const c = mix(mix('#8c6a50', '#d8b088', 0.12 + high * 0.6 + rand() * 0.16), '#7c6054', gully * 0.3);
        for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  plaster(b, g, null, { painted: true, seed: 0 }); // the same stains, for scree and gullies
}

const TINTS = ['#f6cc4c', '#ec7c54', '#5cb0dc', '#fbecd0', '#a4d470', '#f49484', '#c094e4', '#50c0a8', '#f8a838', '#ec5848', '#7c9ce8', '#f0b8c8'];
function barrio(b, rand) {
  let n = 0;
  for (let z = -9.3; z > -13.9; z -= 0.34)
    for (let x = 10.6; x < 44; x += 0.31) {
      const u = x + (rand() - 0.5) * 0.14,
        v = z + (rand() - 0.5) * 0.12,
        h = height(u, v) - ground(v),
        [r, k, m] = [rand(), rand(), rand()];
      if (h < 0.12 || h > 1.95 || Math.hypot(u - PEAK[0], v - PEAK[1]) < 1.0) continue;
      if (r > 0.98 - h * 0.3 || height(u, v) < height(u, v + 0.3)) continue; // nothing on the far side
      const w = 0.2 + k * 0.08,
        d = 0.18,
        tall = 0.14 + m * 0.1 + (r < 0.16 ? 0.13 : 0),
        low = height(u, v + d / 2) - 0.05,
        top = height(u, v) + tall,
        c = TINTS[Math.floor(rand() * TINTS.length)];
      b.add(G.box(w, top - low, d, { base: true }), mix(c, '#5c4450', 0.35), { at: [u, low, v], to: mix(c, '#e8d8c8', 0.22) });
      b.add(G.box(w + 0.03, 0.016, d + 0.03), k > 0.5 ? '#ece2d2' : '#b8745a', { at: [u, top, v] });
      // a second room begun on the roof, or a tank
      if (r < 0.1) b.add(G.box(w * 0.5, 0.1, d * 0.6, { base: true }), '#c07850', { at: [u - w * 0.2, top, v] });
      else if (r < 0.18) b.add(G.cyl(0.03, 0.03, 0.06, 6, { base: true }), '#40546c', { at: [u + w * 0.2, top, v] });
      const f = v + d / 2 + 0.004;
      for (let q = top - 0.075; q > height(u, v) - 0.02; q -= 0.14) {
        for (const s of [-1, 1]) {
          const lit = rand() < 0.5;
          b.add(G.plane(0.054, 0.062), lit ? pick(['#ffc866', '#ffb04c', '#ffe0a0'], rand) : '#54485c', { at: [u + s * w * 0.25, q, f], mat: lit ? 'glow' : 'matte' });
        }
      }
      if (n++ % 9 === 0) halo(b, u, top - 0.05, f, 0.2, WARM, 0.36);
    }
}

function stairways(b) {
  for (const [x0, x1, z1, bend] of [[13.2, PEAK[0] - 0.4, PEAK[1] + 1.0, 0.16], [16.9, PEAK[0] + 0.7, PEAK[1] + 1.1, -0.16], [20.4, 19.8, -12.6, 0.16], [24.4, 25.0, -12.8, -0.16], [31, 31.6, -13, 0.16]]) {
    let last;
    for (let k = 0; k <= 26; k++) {
      const s = 0.02 + (k / 26) * 0.95,
        x = lerp(x0, x1, s) + Math.sin(k * 1.1) * bend,
        z = lerp(-8.4, z1, s),
        p = [x, height(x, z) + 0.03, z];
      if (last) rod(b, last, p, 0.028, k % 2 ? '#ffd23c' : '#f0b41c', { seg: 4 });
      if (k % 4 === 2) {
        b.add(G.cyl(0.005, 0.005, 0.16, 3, { base: true }), '#5a4c50', { at: [x + 0.06, p[1], z] });
        b.add(G.sphere(0.024, 6, 4), '#ffe0a0', { at: [x + 0.06, p[1] + 0.17, z], mat: 'glow' });
        halo(b, x + 0.06, p[1] + 0.17, z, 0.3, WARM, 0.5);
      }
      last = p;
    }
  }
}

// Brighter than white, so that the haze laid over the hill leaves it shining.
const BLAZE = new THREE.Color(1.5, 1.38, 1.12);

function summit(b) {
  const [x, z] = PEAK,
    y = height(x, z);
  // the lookout: a terrace on a battered stone wall that grows out of the peak
  b.add(G.cyl(0.42, 0.5, 0.3, 14, { base: true }), '#9c8068', { at: [x, y - 0.22, z], to: '#d4bc9a' });
  b.add(G.cyl(0.46, 0.46, 0.035, 14, { base: true }), '#efe2c8', { at: [x, y + 0.08, z] });
  b.add(G.torus(0.42, 0.012, 4, 18), '#f4ead4', { at: [x, y + 0.2, z], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 14; i++) b.add(G.box(0.02, 0.09, 0.02, { base: true }), '#f4ead4', { at: [x + 0.42 * Math.cos(i * 0.449), y + 0.11, z + 0.42 * Math.sin(i * 0.449)] });
  // the visitors' house on the shoulder
  const [u, w] = [x - 0.78, z + 0.12],
    v = height(u, w) - 0.05;
  b.add(G.box(0.36, 0.19, 0.24, { base: true }), '#b8a48c', { at: [u, v, w], to: '#e8dcc4' });
  b.add(G.box(0.42, 0.025, 0.3), '#b4664a', { at: [u, v + 0.2, w] });
  for (const k of [-0.11, 0, 0.11]) b.add(G.plane(0.06, 0.08), '#ffc870', { at: [u + k, v + 0.11, w + 0.123], mat: 'glow' });
  // the cross on its stepped foot, with its glow behind it so that the arms stay sharp
  b.add(G.box(0.3, 0.07, 0.3, { base: true }), '#d8ccb4', { at: [x, y + 0.11, z], to: '#fff4dc' });
  b.add(G.box(0.19, 0.08, 0.19, { base: true }), '#fff4dc', { at: [x, y + 0.18, z] });
  b.add(G.box(0.09, 0.88, 0.08, { base: true }), BLAZE, { at: [x, y + 0.26, z], mat: 'glow' });
  b.add(G.box(0.54, 0.09, 0.08), BLAZE, { at: [x, y + 0.86, z], mat: 'glow' });
  halo(b, x, y + 0.8, z - 0.16, 1.5, '#ff9c50', 0.2);
  halo(b, x, y + 0.82, z - 0.16, 0.8, '#ffa860', 0.16);
  pool(b, x, y + 0.12, z + 0.2, 0.9, '#ffe0b0', 0.3, 0.6);
}

/** Masts with a lamp on top; the lamps come back as a Bake of their own, to blink. */
function masts(b) {
  const lamps = new Bake();
  for (const [dx, dz, h] of [[0.95, -0.2, 0.75], [1.4, -0.4, 0.58], [-1.15, -0.3, 0.5]]) {
    const [x, z] = [PEAK[0] + dx, PEAK[1] + dz],
      y = height(x, z);
    b.add(G.cyl(0.008, 0.026, h, 4, { base: true }), '#e4dce0', { at: [x, y, z], to: '#e0584a' });
    for (const k of [0.45, 0.7, 0.88]) b.add(G.box(0.1 - k * 0.05, 0.012, 0.012), '#f0e8ea', { at: [x, y + h * k, z] });
    b.add(G.cyl(0.03, 0.03, 0.014, 8), '#f4eef0', { at: [x + 0.03, y + h * 0.6, z + 0.02], rot: [Math.PI / 2, 0, 0] });
    lamps.add(G.sphere(0.028, 6, 4), '#ff4a3a', { at: [x, y + h + 0.015, z], mat: 'glow' });
  }
  return lamps;
}

export function cerro(b) {
  const rand = mulberry(515);
  slopes(b, rand);
  barrio(b, rand);
  stairways(b);
  summit(b);
  return masts(b);
}
