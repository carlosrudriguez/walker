/**
 * The glass pyramid in the courtyard of the Louvre with its white lattice, warm
 * light inside, its small sisters, the triangular pools with their jets, the
 * lamps and the visitors. Stands on y = 0 with the great pyramid on the origin.
 * Uses kit.js, ./figures.js, ./forms.js, ./materials.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { addRaw } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bar, flat } from './forms.js';
import { stroller } from './figures.js';
import { thin } from './materials.js';

const BAR = '#f4f8f8';

// One panel per pane, each with its own share of sky, so the glass glitters.
function glass(b, w, h, n) {
  const pos = [],
    tone = [],
    [low, sky, warm] = ['#d89c5c', '#9cc4dc', '#ffe6b0'].map((c) => new THREE.Color(c)),
    c = new THREE.Color();
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      put = (u, k) => {
        const [x, z] = [u * w * 0.5 * (1 - k), w * 0.5 * (1 - k)];
        pos.push(x * Math.cos(a) + z * Math.sin(a), k * h, z * Math.cos(a) - x * Math.sin(a));
      };
    for (let r = 0; r < n; r++)
      for (let i = 0; i < 2 * (n - r) - 1; i++) {
        const [k0, k1] = [r / n, (r + 1) / n],
          m = n - r,
          t = Math.floor(i / 2);
        const u0 = (q) => (q / m) * 2 - 1,
          u1 = (q) => (m > 1 ? (q / (m - 1)) * 2 - 1 : 0);
        if (i % 2 === 0) (put(u0(t), k0), put(u0(t + 1), k0), put(u1(t), k1));
        else (put(u0(t + 1), k0), put(u1(t + 1), k1), put(u1(t), k1));
        const v = (Math.sin(i * 12.9 + r * 7.7 + side * 3.1) * 43758.5) % 1;
        c.copy(low).lerp(sky, Math.min(1, k0 * 1.3 + Math.abs(v) * 0.35));
        if (Math.abs(v) > 0.8) c.lerp(warm, 0.7);
        for (let q = 0; q < 3; q++) tone.push(c.r, c.g, c.b);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.computeVertexNormals();
  addRaw(b, g, 'glass');
}

function pyramid(b, w, h, n, r) {
  glass(b, w, h, n);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(bar([(s * w) / 2, 0, (e * w) / 2], [0, h, 0], r * 1.5, 4), BAR);
  for (let side = 0; side < 4; side++)
    b.sub({ rot: [0, (side * Math.PI) / 2, 0] }, (p) => {
      const at = (u, k) => [u * w * 0.5 * (1 - k), k * h, w * 0.5 * (1 - k) + 0.003];
      for (let i = 0; i < n; i++) {
        const k = i / n;
        thin(p, bar(at(-1, k), at(1, k), r, 3), BAR);
        // two families of slanting glazing bars make the lozenges
        if (!i) continue;
        thin(p, bar(at(-1 + 2 * k, 0), at(1, 1 - k), r, 3), BAR);
        thin(p, bar(at(1 - 2 * k, 0), at(-1, 1 - k), r, 3), BAR);
      }
    });
}

function pool(b, pts) {
  const [cx, cz] = [0, 1].map((i) => pts.reduce((s, p) => s + p[i], 0) / 3),
    rim = pts.map(([x, z]) => [cx + (x - cx) * 1.12, cz + (z - cz) * 1.12]);
  thin(b, flat(rim), '#e8dcc8', { at: [0, 0.012, 0] });
  b.add(flat(pts), '#4c8494', { at: [0, 0.02, 0] });
  for (let i = 0; i < 3; i++) {
    const [p, q] = [rim[i], rim[(i + 1) % 3]];
    thin(b, bar([p[0], 0.022, p[1]], [q[0], 0.022, q[1]], 0.018, 4), '#f8f0e0');
    for (const k of [0.3, 0.55, 0.8]) {
      // jets, each a slim plume with a white head
      const [x, z] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k].map((v, j) => v + ([cx, cz][j] - v) * 0.3);
      thin(b, G.cone(0.012, 0.17, 5, { base: true }), '#dff0f4', { at: [x, 0.02, z], to: '#ffffff' });
      thin(b, G.ico(0.018, 0), '#ffffff', { at: [x, 0.18, z] });
      thin(b, G.cyl(0.035, 0.035, 0.004, 7), '#a8ccd4', { at: [x, 0.023, z] });
    }
  }
}

function lamp(b, x, z) {
  const c = '#2c3a40';
  b.add(G.lathe([[0.035, 0], [0.03, 0.03], [0.012, 0.06], [0.009, 0.36], [0.022, 0.38]], 7), c, { at: [x, 0, z], to: '#5c6c70' });
  b.add(G.cyl(0.03, 0.018, 0.06, 6, { base: true }), '#ffdc94', { at: [x, 0.38, z], mat: 'glow' });
  b.add(G.cone(0.038, 0.035, 6, { base: true }), c, { at: [x, 0.44, z] });
}

export function courtyard(b, rand) {
  const W = 1.92,
    H = 1.2;
  box(b, '#e0d6c4', 0, 0.012, 0, W + 0.16, 0.024, W + 0.16, '#fbf4e6');
  // the hall below glows through the panes
  b.add(G.pyramid(W * 0.8, H * 0.5), '#b06a34', { at: [0, 0.01, 0], to: '#f4b868' });
  pyramid(b, W, H, 9, 0.0062);
  // the way in
  b.sub({ at: [0, 0, W / 2] }, (p) => {
    p.add(G.extrude([[-0.13, 0], [0.13, 0], [0.13, 0.25], [-0.13, 0.25]], 0.1, { holes: [[[-0.1, 0.001], [0.1, 0.001], [0.1, 0.22], [-0.1, 0.22]]] }), BAR, { at: [0, 0, 0.0] });
    thin(p, G.plane(0.2, 0.22), '#ffcf84', { at: [0, 0.11, 0.02], to: '#8c5c34' });
  });
  for (const [x, z] of [[-1.55, -0.1], [1.55, -0.1], [0, -1.5]]) b.sub({ at: [x, 0.01, z] }, (p) => pyramid(p, 0.42, 0.27, 3, 0.005));
  for (const s of [-1, 1]) {
    pool(b, [[s * 1.12, 0.62], [s * 2.0, 0.92], [s * 0.72, 1.18]]);
    pool(b, [[s * 1.1, -0.72], [s * 1.62, -0.62], [s * 0.66, -1.3]]);
    lamp(b, s * 2.15, 1.3);
    lamp(b, s * 0.42, 1.42);
    lamp(b, s * 1.32, -1.3);
  }
  // visitors: a queue at the door and groups about the court
  for (let i = 0; i < 7; i++) stroller(b, 0.22 + i * 0.095, 0.015, 1.12 + i * 0.045 + rand() * 0.03, rand);
  for (let i = 0; i < 25; i++) {
    const a = rand() * Math.PI * 2,
      r = 1.18 + rand() * 0.42;
    stroller(b, Math.cos(a) * r * 1.12, 0.015, Math.sin(a) * r * 0.95 + 0.15, rand);
  }
}
