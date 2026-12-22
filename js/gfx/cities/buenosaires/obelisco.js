/**
 * The Obelisco on the Plaza de la República: a white shaft in courses with its
 * four little windows, the door, the engraved panels, a stepped oval plaza with
 * curved flower beds and railings; and the BA letters grown in green leaves on
 * their sloping bed in front. Both stand on y = 0. Uses kit.js, ./rods.js and
 * the shapes, plants and skins of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { IRON } from './parts.js';
import { bud, section, taper } from './rods.js';

const STONE = '#e4ddd2',
  WHITE = '#ffffff',
  JOINT = '#c9c0b4';

export function obelisco(b, rand) {
  const oval = [1, 1, 0.8];
  for (const [r, y, low, high] of [[1.52, 0, '#c4b8a8', '#e0d6c8'], [1.1, 0.06, '#cfc4b4', '#ece4d6'], [0.72, 0.12, '#d8cfc0', '#f8f2e6']]) clad(b, 'setts', G.cyl(r - 0.02, r, 0.06, 44, { base: true }), low, { at: [0, y, 0], scale: oval, to: high });
  // curved beds: leaves, then flowers in two colours
  const pairs = [['#e2453c', '#ffd040'], ['#ffffff', '#f08cb0'], ['#e2453c', '#ffffff'], ['#ffd040', '#e2453c']];
  [[0.38, 0.86], [1.9, 0.86], [3.5, 0.86], [5.06, 0.86]].forEach(([from, arc], k) => {
    const g = G.torus(1.3, 0.12, 6, 16, arc);
    g.rotateZ(from).rotateX(-Math.PI / 2).scale(1, 0.55, 0.8);
    b.add(g, '#3f7a30', { at: [0, 0.07, 0], to: '#84ba54' });
    for (let i = 0; i < 44; i++) {
      const a = from + 0.05 + rand() * (arc - 0.1),
        r = 1.3 + (rand() - 0.5) * 0.17;
      b.add(bud(0.022 + rand() * 0.01), i % 5 ? pairs[k][i % 2] : '#5c9440', { at: [r * Math.cos(a), 0.135 + rand() * 0.018, -r * 0.8 * Math.sin(a)] });
    }
  });
  // iron railing with gilded finials round the top step
  for (const v of [0.23, 0.33]) b.add(G.torus(0.6, 0.007, 3, 28), IRON, { at: [0, v, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 0.8, 1] });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.283,
      post = i % 5 === 0;
    b.add(G.box(post ? 0.022 : 0.007, post ? 0.2 : 0.16, post ? 0.022 : 0.007), IRON, { at: [0.6 * Math.cos(a), 0.26, 0.48 * Math.sin(a)] });
    if (post) b.add(G.sphere(0.017, 6, 4), '#e4bc58', { at: [0.6 * Math.cos(a), 0.375, 0.48 * Math.sin(a)] });
  }
  // the obelisk
  const y0 = 0.18,
    H = 4.45,
    wb = 0.52,
    wt = 0.3;
  clad(b, 'marble', G.box(0.76, 0.08, 0.76, { base: true }), STONE, { at: [0, y0, 0], to: WHITE });
  clad(b, 'marble', G.box(0.64, 0.08, 0.64, { base: true }), STONE, { at: [0, y0 + 0.08, 0], to: WHITE });
  const foot = y0 + 0.16;
  b.sub({ rot: [0, 0.13, 0] }, (p) => {
    p.add(taper(wb, H, wb, wt), '#f2ece2', { at: [0, foot, 0], to: WHITE });
    p.add(taper(wt, 0.42, wt, 0.006), '#f6f0e6', { at: [0, foot + H, 0], to: '#ffffff' });
    const wide = (k) => wb + (wt - wb) * k;
    for (let i = 1; i < 26; i++) {
      const k = i / 26;
      p.add(pane(wide(k), 0.008), JOINT, { at: [0, foot + H * k, wide(k) / 2 + 0.002] });
      p.add(pane(wide(k), 0.008), JOINT, { at: [wide(k) / 2 + 0.002, foot + H * k, 0], rot: [0, Math.PI / 2, 0] });
      p.add(pane(0.006, H / 26), JOINT, { at: [(i % 2 ? 0.1 : -0.1) * wide(k) * 1.6, foot + H * (k + 0.5 / 26), wide(k) / 2 + 0.002] });
    }
    // engraved panel, door with a step, and the lookout's window near the tip
    for (const [turn, s] of [[0, 1], [Math.PI / 2, 1]])
      p.sub({ rot: [0, turn, 0] }, (q) => {
        const z = wb / 2 + 0.004;
        q.add(pane(0.17, 0.3), '#8a8072', { at: [0, foot + 0.15, z + 0.004] });
        q.add(pane(0.13, 0.27), '#4e463e', { at: [0, foot + 0.135, z + 0.007], to: '#6e6458' });
        for (let i = 1; i < 4; i++) q.add(pane(0.13, 0.008), '#8c8070', { at: [0, foot + i * 0.066, z + 0.01] });
        box(q, WHITE, 0, foot + 0.32, z + 0.01, 0.23, 0.026, 0.03);
        q.add(pane(0.26, 0.42), '#cbc0b0', { at: [0, foot + 0.74, z - 0.008], to: '#e8dfd0' });
        for (let i = 0; i < 6; i++) q.add(pane(i === 5 ? 0.12 : 0.2, 0.012), '#8e8374', { at: [0, foot + 0.88 - i * 0.055, z - 0.004] });
        const k = 0.955,
          v = wide(k) / 2 + 0.003;
        q.add(pane(0.095, 0.14), '#cfc6b8', { at: [0, foot + H * k, v] });
        q.add(pane(0.068, 0.112), '#39434e', { at: [0, foot + H * k, v + 0.003], to: '#8094a6' });
        q.add(pane(0.008, 0.112), '#cfc6b8', { at: [0, foot + H * k, v + 0.006] });
      });
  });
}

const letter = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
function outlines() {
  const B = new THREE.Shape();
  B.moveTo(0, 0);
  B.lineTo(0.33, 0);
  B.absarc(0.33, 0.28, 0.28, -Math.PI / 2, Math.PI / 2, false);
  B.absarc(0.33, 0.78, 0.22, -Math.PI / 2, Math.PI / 2, false);
  B.lineTo(0, 1);
  B.closePath();
  for (const [y0, y1, r] of [[0.17, 0.39, 0.11], [0.63, 0.8, 0.085]]) {
    const h = new THREE.Path();
    h.moveTo(0.2, y0);
    h.lineTo(0.33, y0);
    h.absarc(0.33, (y0 + y1) / 2, r, -Math.PI / 2, Math.PI / 2, false);
    h.lineTo(0.2, y1);
    h.closePath();
    B.holes.push(h);
  }
  const A = letter([[0, 0], [0.2, 0], [0.262, 0.22], [0.518, 0.22], [0.58, 0], [0.78, 0], [0.49, 1], [0.29, 1]]);
  A.holes.push(new THREE.Path([[0.312, 0.4], [0.468, 0.4], [0.39, 0.7]].map(([x, y]) => new THREE.Vector2(x, y))));
  return [[B, 0], [A, 0.75]];
}

// Leaves scattered over the face of a letter, as triangles.
function foliage(b, shape, place, n, rand) {
  const { shape: rim, holes } = shape.extractPoints(8),
    inside = (list, x, y) => {
      let hit = false;
      for (let i = 0, j = list.length - 1; i < list.length; j = i++) if (list[i].y > y !== list[j].y > y && x < ((list[j].x - list[i].x) * (y - list[i].y)) / (list[j].y - list[i].y) + list[i].x) hit = !hit;
      return hit;
    };
  const pos = [],
    colours = [];
  for (let i = 0; i < n; i++) {
    const [u, v] = [rand() * 0.8, rand()];
    if (!inside(rim, u, v) || holes.some((h) => inside(h, u, v))) continue;
    const t = rand() * 6.3,
      s = 0.022 + rand() * 0.018,
      c = mix('#2f7a38', '#a4dc6c', rand() * 0.75 + v * 0.25);
    for (const k of [0, 2.1, 4.2]) {
      pos.push(...place(u + s * Math.cos(t + k), v + s * Math.sin(t + k), 0.012 + 0.03 * rand()));
      colours.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

export function letters(b, rand) {
  // the bed slopes gently, so that the letters face the viewer
  const S = 0.72,
    W = 1.53 * S;
  b.add(G.box(W + 0.4, 0.05, 0.62, { base: true }), '#cfc4b4', { at: [0, 0, 0], to: '#f4ecde' });
  b.add(section([[0.27, 0], [-0.27, 0], [-0.27, 0.26], [0.18, 0.09]], W + 0.26), '#4c8a38', { at: [0, 0.05, 0], to: '#94c45c' });
  for (const e of [-1, 1]) box(b, '#d8cec0', e * (W / 2 + 0.15), 0.14, -0.05, 0.05, 0.2, 0.46, '#f8f2e6');
  for (const [shape, off] of outlines()) {
    const x = (off - 0.765) * S,
      z = 0.0;
    b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 8 }), '#246c34', { at: [x, 0.16, z - 0.12], scale: S, rot: [-0.12, 0, 0], to: '#7cc45a' });
    foliage(b, shape, (u, v, w) => [x + u * S, 0.16 + v * S * 0.993, z - 0.12 + (0.23 + w) * S - v * S * 0.12], 420, rand);
  }
  // flowers along the foot
  for (let i = 0; i < 70; i++) b.add(bud(0.022 + rand() * 0.012), i % 4 === 3 ? '#4c8a38' : ['#e2453c', '#ffd040', '#ffffff'][Math.floor(rand() * 3)], { at: [(rand() - 0.5) * (W + 0.2), 0.12 + rand() * 0.03, 0.17 + rand() * 0.07] });
}
