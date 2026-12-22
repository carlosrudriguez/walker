/**
 * The towers of the City behind the Tower of London, each standing on y = 0 at
 * x = 0, z = 0: the Gherkin with its spiral lights, Tower 42, the Cheesegrater
 * with its yellow lift shaft, 22 Bishopsgate, the Walkie-Talkie and the Shard;
 * and across town the BT Tower.
 * A Wren steeple keeps them company. Glass mirrors the cloud and glows here and
 * there. Uses kit.js, ./forms.js and ./classic.js.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { loft } from '../shared/shapes.js';
import { C, coat, frustum, pane, post, slab, strut } from './forms.js';
import { PORTLAND as S, ashlar, cornice, sash, urn } from './classic.js';

const glass = (b, geo, lo, hi, o = {}) => coat(b, 'glazing', geo, lo, { ...o, to: hi });
// Rows of lit offices on a front face.
function lamps(b, x, y, z, w, h, n, seed) {
  const rand = mulberry(seed);
  for (let i = 0; i < n; i++) pane(b, rand() < 0.75 ? '#ffd88e' : '#d8ecff', x + (rand() - 0.5) * w, y + rand() * h, z, 0.03 + rand() * 0.07, 0.017, undefined, 'glow');
}

export function gherkin(b, h = 2.9) {
  const R = 0.36,
    rad = (k) => (k < 0.4 ? R * (0.8 + 0.2 * Math.sin((k / 0.4) * (Math.PI / 2))) : R * Math.sqrt(Math.max(0, 1 - ((k - 0.4) / 0.61) ** 2)));
  b.add(G.lathe(Array.from({ length: 21 }, (_, i) => [Math.max(0.001, rad(i / 20)), (i / 20) * h]), 24), '#4f6f7c', { to: '#a9c4cc' });
  // diamonds of dark and pale glass between the spirals
  for (let j = 0; j < 12; j++)
    for (const dir of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const k = (i / 12) * 0.96,
          a = dir * k * Math.PI * 0.95 + (j * Math.PI) / 6;
        pts.push([Math.sin(a) * (rad(k) + 0.004), k * h, Math.cos(a) * (rad(k) + 0.004)]);
      }
      b.add(G.tube(pts, j % 2 ? 0.007 : 0.011, 13, 3), j % 2 ? '#e6eef0' : '#2f4a56', { mat: 'fine' });
    }
  for (let i = 1; i < 8; i++) b.add(G.torus(rad(i / 9) + 0.002, 0.004, 3, 20), '#d6e2e6', { at: [0, (i / 9) * h, 0], rot: [Math.PI / 2, 0, 0], mat: 'fine' });
  b.add(G.dome(rad(0.955) * 1.02, 14, 5), '#38505c', { at: [0, h * 0.955, 0], to: '#c2d6de' });
  const rand = mulberry(8);
  for (let i = 0; i < 26; i++) {
    const k = rand() * 0.8,
      a = rand() * 2 - 1.2;
    b.add(G.plane(0.05, 0.022), '#ffdc98', { at: [Math.sin(a) * (rad(k) + 0.009), k * h, Math.cos(a) * (rad(k) + 0.009)], rot: [0, a, 0], mat: 'glow' });
  }
}

export function tower42(b, h = 2.75) {
  glass(b, G.box(0.3, h, 0.36, { base: true }), '#77828c', '#a9b4bc');
  for (const [x, z, k] of [[-0.2, 0.08, 0.94], [0.2, 0.0, 0.9]]) glass(b, G.box(0.2, h * k, 0.3, { base: true }), '#6b7680', '#a3aeb6', { at: [x, 0, z] });
  for (let i = 0; i < 9; i++) pane(b, '#dfe4e6', (i - 4) * 0.034, h * 0.5, 0.183, 0.008, h * 0.98);
  slab(b, '#59636c', 0, h, 0, 0.26, 0.08, 0.28);
  for (const x of [-0.08, 0.06]) post(b, C.white, x, h + 0.08, 0, 0.007, 0.26, { n: 4 });
  lamps(b, 0, 0.6, 0.19, 0.26, h - 0.9, 12, 3);
}

export function cheesegrater(b, h = 3.15) {
  // a wedge: the front leans back as it rises
  const w = 0.56,
    d = 0.72;
  const pts = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  const ring = (k) => pts.map(([x, z]) => [x, h * k, z > 0 ? z - d * 0.78 * k : z]);
  glass(b, loft([ring(0), ring(1)]).toNonIndexed(), '#6f8ba0', '#cfe0ea');
  const at = (k) => d / 2 - d * 0.78 * k + 0.008;
  for (let i = 0; i <= 8; i++) strut(b, [-w / 2, (h * i) / 8, at(i / 8)], [w / 2, (h * i) / 8, at(i / 8)], 0.009, '#eef3f5', { mat: 'fine', seg: 3 });
  for (let i = 0; i < 8; i++) {
    const [a, c] = i % 2 ? [-1, 1] : [1, -1];
    for (const e of [0, 1]) strut(b, [e ? (a * w) / 2 : 0, (h * i) / 8, at(i / 8)], [e ? 0 : (c * w) / 2, (h * (i + 1)) / 8, at((i + 1) / 8)], 0.007, '#dbe6ec', { mat: 'fine', seg: 3 });
  }
  for (const e of [-1, 1]) strut(b, [(e * w) / 2, 0, at(0)], [(e * w) / 2, h, at(1)], 0.013, '#f3f7f8', { seg: 4 });
  // the yellow lift frame up its back shows over the top and at the side
  slab(b, '#c99a34', -0.02, 0, -d / 2 - 0.07, w * 0.86, h + 0.06, 0.14, '#ecc45e');
  for (let i = 0; i < 9; i++) pane(b, '#8a6a24', -0.02, (h * i) / 9 + 0.2, -d / 2 + 0.002, w * 0.86, 0.012);
  const rand = mulberry(5);
  for (let i = 0; i < 14; i++) {
    const k = rand() * 0.85;
    pane(b, '#ffdc98', (rand() - 0.5) * w * 0.84, h * k, at(k) + 0.004, 0.06, 0.02, undefined, 'glow');
  }
}

export function bishopsgate(b, h = 3.5) {
  for (const [x, z, w, d, k] of [[0, 0, 0.5, 0.4, 1], [-0.24, 0.06, 0.22, 0.34, 0.9], [0.25, 0.05, 0.2, 0.34, 0.82], [0.04, 0.2, 0.3, 0.14, 0.7]]) {
    glass(b, G.box(w, h * k, d, { base: true }), '#5f7f99', '#c3d8e6', { at: [x, 0, z] });
    slab(b, '#e3ecf0', x, h * k, z, w + 0.01, 0.018, d + 0.01);
    for (const e of [-1, 1]) pane(b, '#dce8ee', x + (e * w) / 2 - e * 0.006, (h * k) / 2, z + d / 2 + 0.004, 0.012, h * k);
  }
  lamps(b, 0.04, 0.4, 0.276, 0.26, h * 0.6, 9, 21);
  lamps(b, -0.24, 0.4, 0.236, 0.18, h * 0.7, 8, 23);
}

export function walkieTalkie(b, h = 2.5) {
  // flares outwards as it climbs, under a rounded glass roof
  const ring = (k) => {
    const w = 0.26 + 0.13 * k ** 1.7,
      d = 0.2 + 0.05 * k ** 1.7;
    return Array.from({ length: 20 }, (_, j) => {
      const a = (j / 20) * Math.PI * 2;
      return [Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.55 * w, h * k, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.55 * d];
    });
  };
  glass(b, loft(Array.from({ length: 9 }, (_, i) => ring(i / 8))).toNonIndexed(), '#5f7280', '#b2c6d2');
  for (let i = -5; i <= 5; i++) {
    const pts = Array.from({ length: 7 }, (_, k) => {
      const [x, y, z] = [(i / 5.4) * (0.26 + 0.13 * (k / 6) ** 1.7), (h * k) / 6, 0.2 + 0.05 * (k / 6) ** 1.7 + 0.006 - Math.abs(i / 5.4) ** 6 * 0.1];
      return [x, y, z];
    });
    b.add(G.tube(pts, 0.007, 6, 3), '#eef3f4', { mat: 'fine' });
  }
  const g = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  b.add(g, '#8fb0a8', { at: [0, h, 0], scale: [0.385, 0.18, 0.245], to: '#e2f0f2' });
  for (const x of [-0.2, -0.07, 0.07, 0.2]) b.add(G.ico(0.045, 0), '#5a9048', { at: [x, h + 0.03, 0.15], to: '#9cc860', mat: 'fine' });
  lamps(b, 0, 0.4, 0.262, 0.46, h * 0.76, 14, 9);
}

export function shard(b, h = 4.3) {
  const w = 0.95,
    top = 0.1,
    hb = h * 0.92,
    at = (k) => w + (top - w) * k;
  slab(b, '#8c969c', 0.05, 0, 0.02, 1.3, 0.24, 0.9, '#c3cbcf');
  glass(b, frustum(top, w, hb), '#6d8ba4', '#e4f0f6');
  // floors, and the seams where the eight great shards part
  for (let i = 1; i < 26; i++) {
    const k = i / 26;
    pane(b, i % 5 ? '#a9c0cf' : '#5d7a90', 0, k * hb, at(k) / 2 + 0.006, at(k), i % 5 ? 0.006 : 0.012);
  }
  for (const [u, c] of [[-0.5, '#f3f8fa'], [0.5, '#f3f8fa'], [-0.17, '#4f6b82'], [0.22, '#e8f2f6']]) strut(b, [u * w, 0, w / 2 + 0.004], [u * top, hb, top / 2 + 0.004], 0.011, c, { mat: 'fine', seg: 3 });
  // splinters that do not meet
  for (const [x, z, k, r] of [[-0.045, 0.03, 0.62, 0.05], [0.045, 0.03, 0.44, 0.05], [0, -0.04, 0.54, 0.045], [-0.03, -0.03, 0.4, 0.04]]) b.add(G.cone(r, k, 3, { base: true }), '#8fb0c6', { at: [x, hb - 0.14, z], rot: [0, x * 20, 0], to: '#f2f9fc', mat: 'flat' });
  const rand = mulberry(77);
  for (let i = 0; i < 34; i++) {
    const k = rand() * 0.86;
    pane(b, rand() < 0.8 ? '#ffdc98' : '#d8ecff', (rand() - 0.5) * at(k) * 0.84, k * hb, at(k) / 2 + 0.012, 0.03 + rand() * 0.05, 0.018, undefined, 'glow');
  }
}

/** A Wren steeple: tower, two open stages and a stone spire. */
export function steeple(b) {
  ashlar(b, 0, 0, 0, 0.36, 1.25, 0.36);
  sash(b, 0, 0.8, 0.18, 0.13, 0.28, { arch: true });
  cornice(b, 0, 1.25, 0, 0.36, 0.36, 0.05, 7);
  for (const u of [-1, 1]) for (const v of [-1, 1]) urn(b, u * 0.16, 1.3, v * 0.16, 0.7);
  for (const [y, r, h] of [[1.3, 0.13, 0.3], [1.63, 0.095, 0.24]]) {
    post(b, S.shade, 0, y, 0, r * 0.66, h, { n: 8 });
    for (let i = 0; i < 8; i++) post(b, S.mid, Math.sin((i * Math.PI) / 4) * r, y, Math.cos((i * Math.PI) / 4) * r, 0.018, h, { n: 5, to: S.hi });
    post(b, S.hi, 0, y + h, 0, r * 1.24, 0.03, { n: 8 });
  }
  b.add(G.cone(0.08, 0.55, 8, { base: true }), S.mid, { at: [0, 1.9, 0], to: S.hi });
  b.add(G.ico(0.024, 1), C.gold, { at: [0, 2.47, 0], mat: 'metal' });
}

/** A plain office block with ribbon windows, for the feet of the towers. */
export function office(b, x, z, w, h, d, tone, seed) {
  coat(b, 'glazing', G.box(w, h, d, { base: true }), tone, { at: [x, 0, z], to: '#c4cdd2' });
  for (let i = 1; i < Math.round(h / 0.17); i++) pane(b, S.hi, x, i * 0.17, z + d / 2 + 0.004, w, 0.034, S.mid);
  slab(b, '#7f8a92', x, h, z, w * 0.5, 0.09, d * 0.5, '#a3adb4');
  slab(b, S.hi, x, h - 0.01, z, w + 0.02, 0.03, d + 0.02);
  lamps(b, x, 0.12, z + d / 2 + 0.006, w * 0.9, h - 0.2, Math.round(w * h * 9), seed);
}

/** The BT Tower north of the square: a glass stalk, galleries and a lit band. */
export function btTower(b) {
  const h = 2.9;
  slab(b, '#8f8b80', 0, 0, 0, 1.0, 0.9, 0.7, '#b8b3a6');
  post(b, '#7f949b', 0, 0, 0, 0.17, h, { n: 16, to: '#b7c8cd', top: 0.155 });
  for (let i = 1; i < 24; i++) post(b, i % 2 ? '#d4dcde' : '#61757d', 0, (i * h) / 24, 0, 0.176, 0.018, { n: 16, mat: 'fine' });
  // the open galleries with their dishes and horns
  for (let i = 0; i < 5; i++) {
    post(b, '#b9bfbf', 0, h + i * 0.17, 0, 0.27, 0.04, { n: 18, to: '#e4e8e8' });
    post(b, '#6b7a80', 0, h + 0.04 + i * 0.17, 0, 0.12, 0.13, { n: 10 });
    if (i < 4) for (const a of [-0.9, -0.2, 0.55, 1.2]) b.add(G.cyl(0.055, 0.03, 0.05, 9), '#eef0ee', { at: [Math.sin(a + i) * 0.22, h + 0.11 + i * 0.17, Math.abs(Math.cos(a + i)) * 0.22], rot: [Math.PI / 2, 0, -(a + i) * 0.4], mat: 'fine' });
  }
  const y = h + 0.88;
  post(b, '#4f626b', 0, y - 0.16, 0, 0.24, 0.3, { n: 18, to: '#8fa5ae' });
  for (let i = -4; i <= 4; i++) pane(b, '#d9e2e4', Math.sin(i * 0.33) * 0.243, y, Math.cos(i * 0.33) * 0.243, 0.012, 0.28);
  post(b, '#7fd0f8', 0, y + 0.14, 0, 0.248, 0.09, { n: 18, to: '#c8f0ff', mat: 'glow' });
  post(b, '#b9bfbf', 0, y + 0.23, 0, 0.22, 0.12, { n: 16, top: 0.17, to: '#e4e8e8' });
  for (let i = 0; i < 3; i++) strut(b, [Math.sin(i * 2.1) * 0.06, y + 0.35, Math.cos(i * 2.1) * 0.06], [0, y + 0.72, 0], 0.01, '#dfe4e6');
  post(b, '#dfe4e6', 0, y + 0.5, 0, 0.012, 0.4, { n: 5 });
  b.add(G.sphere(0.028, 7, 6), '#ff5a4a', { at: [0, y + 0.92, 0], mat: 'glow' });
}
