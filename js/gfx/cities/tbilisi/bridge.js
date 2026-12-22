/**
 * The Bridge of Peace: an arched deck with glass sides, slender struts on two
 * piers in the river, and over it a bow of glass on a net of white steel, strung
 * with thousands of small lamps that breathe slowly. The net and the glass are
 * meshes of their own; the rest goes into the Bake. Uses kit.js and the sweeps of
 * ../shared/shapes.js.
 */
import { THREE, Bake, G } from '../../kit.js';
import { hideBacks } from '../shared/front.js';
import { sweep } from '../shared/shapes.js';
import { stroller } from './town.js';

const X0 = 10.45,
  X1 = 15.55,
  Z = -2.15;
const x = (u) => X0 + (X1 - X0) * u;
const deck = (u) => 0.16 + 0.4 * Math.sin(Math.PI * u);
const swell = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.72);

// A point of the canopy: u runs along the bridge, v from the near rim to the far one.
function shell(u, v) {
  const s = swell(u),
    a = (v - 0.5) * 2.5,
    wide = 0.12 + 0.44 * s,
    // the rims dip at both ends and lift over the middle of the river
    crown = deck(u) + 0.1 + 1.12 * s;
  return [x(u), crown - (1 - Math.cos(a)) * (0.16 + 0.62 * s), Z - wide * Math.sin(a) * 1.05];
}

const strip = (points, r, sides = 3) => sweep(points.map((p) => [...p, r]), sides);

export function bridge(b, night, rand) {
  const n = 26,
    white = ['#c8d4f0', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n,
      slope = Math.atan2(deck((i + 1) / n) - deck(i / n), (X1 - X0) / n),
      l = (X1 - X0) / n / Math.cos(slope) + 0.01;
    b.add(G.box(l, 0.07, 0.5), '#7c84a8', { at: [x(u), deck(u) - 0.04, Z], rot: [0, 0, slope], to: '#c4cce4' });
    b.add(G.box(l, 0.014, 0.44), '#e8d8c8', { at: [x(u), deck(u) + 0.002, Z], rot: [0, 0, slope] });
    for (const s of [-1, 1]) {
      b.add(G.box(l, 0.02, 0.015), '#d8f0ff', { at: [x(u), deck(u) - 0.02, Z + s * 0.256], rot: [0, 0, slope], mat: 'glow' });
      b.add(G.box(l, 0.014, 0.02), white[1], { at: [x(u), deck(u) + 0.15, Z + s * 0.24], rot: [0, 0, slope] });
      if (i % 2) b.add(G.box(0.012, 0.15, 0.012, { base: true }), white[0], { at: [x(u), deck(u), Z + s * 0.24] });
    }
  }
  // raking struts from two piers, and the landings with their steps
  for (const u of [0.24, 0.76]) {
    b.add(G.cyl(0.2, 0.25, 0.22, 14), '#8c86a4', { at: [x(u), 0.06, Z], to: '#c8c0d4', scale: [1.3, 1, 0.8] });
    b.add(G.cyl(0.21, 0.21, 0.03, 14), '#e4dce4', { at: [x(u), 0.18, Z], scale: [1.3, 1, 0.8] });
    for (const s of [-1, 1]) for (const t of [-0.16, 0.16]) b.add(sweep([[x(u) + s * 0.05, 0.16, Z + t, 0.026], [x(u + s * 0.055), deck(u + s * 0.055) - 0.05, Z + t * 1.3, 0.018]], 6), white[0], { to: white[1] });
  }
  for (const [u, s] of [[0, -1], [1, 1]]) {
    b.add(G.box(0.44, 0.13, 0.86, { base: true }), '#9c94ac', { at: [x(u) + s * 0.16, 0, Z], to: '#d8d0dc' });
    for (let i = 0; i < 3; i++) b.add(G.box(0.12, 0.12 - i * 0.04, 0.8, { base: true }), '#e4dce4', { at: [x(u) + s * (0.42 + i * 0.1), 0, Z] });
    night.halo(x(u), 0.3, Z + 0.4, 1.1, '#b8d0ff', 0.45);
  }
  // rims of the canopy
  for (const [v, r] of [[0, 0.03], [1, 0.024]]) b.add(strip(Array.from({ length: 33 }, (_, i) => shell(0.012 + (0.976 * i) / 32, v)), r, 6), white[0], { to: white[1] });
  for (let i = 2; i < 15; i++) {
    const [px, py, pz] = shell(i / 16, 0);
    if (py > deck(i / 16) + 0.24) b.add(strip([[px, deck(i / 16) - 0.02, Z + 0.25], [px, py, pz]], 0.009), white[1]);
  }
  for (const u of [0.13, 0.3, 0.36, 0.52, 0.66, 0.7, 0.88]) b.sub({ at: [x(u), deck(u), Z + 0.1 - rand() * 0.2], scale: 0.95 }, (p) => stroller(p, 0, 0, 0, rand));
  for (let i = 1; i < 8; i++) {
    const u = i / 8;
    night.lamp(x(u), deck(u) + 0.62, Z, 1.25, 1.1, '#c8dcff');
    night.halo(x(u), shell(u, 0.4)[1], Z + 0.5, 1.5, '#7c9cf0', 0.2);
  }
}

// The net with its lamps, and the glass between them.
export function canopy() {
  const b = new Bake(),
    lines = 23,
    turns = 0.26;
  for (const s of [-1, 1])
    for (let i = -3; i < lines; i++) {
      const points = [];
      for (let k = 0; k <= 8; k++) {
        const v = k / 8,
          u = (i + 0.5) / lines + turns * 0.5 + s * (v - 0.5) * turns;
        if (u > 0.015 && u < 0.985) points.push(shell(u, v));
      }
      if (points.length < 2) continue;
      b.add(strip(points, 0.0105), '#a8bcec', { to: '#ffffff', mat: 'glow' });
      points.forEach((p, k) => k % 2 === 0 && b.add(new THREE.OctahedronGeometry(0.023), '#ffffff', { at: [p[0], p[1] + 0.008, p[2] + 0.012], mat: 'glow' }));
    }
  for (const v of [0, 0.5]) for (let i = 1; i < 46; i++) b.add(new THREE.OctahedronGeometry(v ? 0.015 : 0.021), i % 2 ? '#fff4d8' : '#e4f0ff', { at: shell(i / 46, v).map((c, k) => c + (k === 2 ? 0.02 : 0)), mat: 'glow' });
  const net = b.build().children[0];
  hideBacks(net);
  net.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });

  const pos = [],
    index = [],
    [m, n] = [40, 10];
  for (let i = 0; i <= m; i++) for (let k = 0; k <= n; k++) pos.push(...shell(0.015 + (0.97 * i) / m, k / n));
  for (let i = 0; i < m; i++)
    for (let k = 0; k < n; k++) {
      const a = i * (n + 1) + k;
      index.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const glass = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#5fb8d8', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false }));
  glass.renderOrder = 3;
  return {
    meshes: [net, glass],
    update(t) {
      const k = 0.88 + 0.12 * Math.sin(t * 1.6);
      net.material.color.setRGB(k, k, 0.94 + 0.06 * k);
    },
  };
}
