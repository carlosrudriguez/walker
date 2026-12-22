/**
 * The lake of Chapultepec: a sheet of water that mirrors the evening sky and the
 * dark woods, its stone rim, lily pads, reeds, a fountain, ducks, and the landing
 * stage with the boat kiosk. rowing() returns the hired boats, which follow one
 * another round the lake, turning as they go. Uses kit.js and ../shared/.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { addRaw, mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { opening, railing, slabOn } from './parts.js';

const LAKE = { x: -1.95, z: -2.0, rx: 2.75, rz: 1.12 };
const TAU = Math.PI * 2,
  RIM = 0.05,
  LEVEL = 0.028;
// an easy, uneven shore
const shore = (a) => 1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2);

function sheet(b) {
  const { x, z, rx, rz } = LAKE,
    rand = mulberry(41),
    pos = [],
    colours = [],
    rings = 7,
    n = 38;
  const at = (r, a) => [x + r * shore(a) * rx * Math.cos(a), LEVEL, z + r * shore(a) * rz * Math.sin(a)];
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < n; j++) {
      const [r0, r1] = [i / rings, (i + 1) / rings],
        [a0, a1] = [(j / n) * TAU, ((j + 1) / n) * TAU],
        p = [at(r0, a0), at(r0, a1), at(r1, a1), at(r1, a0)],
        tris = i ? [p[0], p[1], p[2], p[0], p[2], p[3]] : [p[0], p[2], p[3]];
      // the far water holds the hill, the near water the sky
      const k = (p[3][2] - z + rz) / (2 * rz),
        c = mix(mix('#1f4a58', '#4c86a4', k * 1.25), '#f2a48c', Math.max(0, k - 0.35) * 0.95 + rand() * 0.06);
      for (const t of tris) {
        pos.push(...t);
        colours.push(c.r, c.g, c.b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  addRaw(b, g, 'glow'); // it shines with the sky, not with the light on the ground
  // ripples and streaks of light
  for (let i = 0; i < 150; i++) {
    const u = rand() * TAU,
      r = Math.sqrt(rand()) * 0.93,
      [px, , pz] = at(r, u),
      near = (pz - z) / rz;
    b.add(pane(0.1 + rand() * 0.26, 0.012 + rand() * 0.012), near > -0.1 ? ['#ffd8b0', '#ffbc98', '#fff0dc', '#5c8cac'][i % 4] : ['#5c98a8', '#e0a890', '#2c5c60', '#7cb0c0'][i % 4], { at: [px, LEVEL + 0.004, pz], rot: [-Math.PI / 2, 0, 0], to: near > -0.1 ? '#ffe8cc' : '#6ca4b4', mat: 'glow' });
  }
}

function banks(b, rand) {
  const { x, z, rx, rz } = LAKE,
    at = (a, k) => [x + k * shore(a) * rx * Math.cos(a), z + k * shore(a) * rz * Math.sin(a)];
  // cut stones along the water
  const n = 60;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      [u, w] = at(a, 1.012),
      [u1, w1] = at(a + TAU / n, 1.012);
    b.add(G.box(Math.hypot(u1 - u, w1 - w) * 0.97, RIM + 0.012 * (i % 2), 0.085, { base: true }), ['#a89c90', '#bcae9e', '#9a8f88'][i % 3], { at: [(u + u1) / 2, 0.01, (w + w1) / 2], rot: [0, -Math.atan2(w1 - w, u1 - u), 0], to: '#e8dac6' });
  }
  for (let i = 0; i < 26; i++) {
    const [u, w] = at(rand() * TAU, 0.84 + rand() * 0.1);
    b.add(G.cyl(0.045, 0.045, 0.006, 7), '#5c9c3c', { at: [u, LEVEL + 0.006, w], to: '#a8d060' });
    if (i % 3 === 0) b.add(G.cone(0.022, 0.034, 5, { base: true }), '#f48cb8', { at: [u, LEVEL + 0.008, w], to: '#fff0f6' });
  }
  for (let i = 0; i < 46; i++) {
    const a = [Math.PI + 0.25, TAU - 0.4, 2.6][i % 3] + (rand() - 0.5) * 0.75,
      [u, w] = at(a, 0.95 + rand() * 0.04),
      h = 0.16 + rand() * 0.16;
    b.add(G.cone(0.011, h, 3, { base: true }), '#4f7a34', { at: [u, 0.02, w], rot: [0, 0, (rand() - 0.5) * 0.35], to: '#bcc864' });
    if (i % 4 === 0) b.add(G.cyl(0.012, 0.012, 0.06, 5), '#7a4c28', { at: [u, 0.02 + h, w] });
  }
}

// White ducks keep to the two ends, clear of the oars.
function ducks(b) {
  for (const [a, k, turn] of [[0.06, 0.93, 2.4], [0.2, 0.95, 2.9], [-0.06, 0.96, 2.2], [3.02, 0.93, 0.3], [3.2, 0.95, 0.9]])
    b.sub({ at: [LAKE.x + k * shore(a) * LAKE.rx * Math.cos(a), LEVEL, LAKE.z + k * shore(a) * LAKE.rz * Math.sin(a)], rot: [0, turn, 0] }, (p) => {
      p.add(G.sphere(0.03, 7, 4), '#e8dccc', { at: [0, 0.012, 0], scale: [1.35, 0.75, 0.85], to: '#ffffff' });
      p.add(G.cone(0.016, 0.034, 5, { base: true }), '#fff6ea', { at: [-0.03, 0.014, 0], rot: [0, 0, 0.9] });
      p.add(G.cyl(0.008, 0.011, 0.034, 5, { base: true }), '#fff6ea', { at: [0.03, 0.022, 0] });
      p.add(G.ico(0.0145, 1), '#ffffff', { at: [0.033, 0.062, 0] });
      p.add(G.box(0.018, 0.005, 0.011), '#f09028', { at: [0.052, 0.06, 0] });
    });
}

function fountain(b) {
  const x = LAKE.x + 0.12,
    z = LAKE.z - 0.05;
  b.add(G.cyl(0.11, 0.13, 0.05, 12, { base: true }), '#a89c90', { at: [x, LEVEL - 0.01, z], to: '#e8dac6' });
  b.add(G.cone(0.026, 0.62, 6, { base: true }), '#d4ecff', { at: [x, 0.05, z], to: '#ffffff', mat: 'glow' });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU,
      [c, s] = [Math.cos(a), Math.sin(a)];
    b.add(G.tube([[x, 0.42, z], [x + 0.08 * c, 0.5, z + 0.08 * s], [x + 0.15 * c, 0.3, z + 0.15 * s], [x + 0.18 * c, 0.05, z + 0.18 * s]], 0.0065, 5, 3), '#c4e2f8', { mat: 'glow', to: '#ffffff' });
  }
  for (const r of [0.2, 0.31]) b.add(new THREE.RingGeometry(r, r + 0.014, 22), '#dcecf8', { at: [x, LEVEL + 0.006, z], rot: [-Math.PI / 2, 0, 0] });
}

// The jetty, its kiosk with a tiled roof, and boats waiting at their ropes.
function landing(b) {
  const x = LAKE.x - 2.2,
    z = LAKE.z - 0.86;
  for (let i = 0; i < 9; i++) box(b, i % 2 ? '#a87848' : '#94683e', x - 0.1 + i * 0.075, 0.075, z + 0.36, 0.068, 0.022, 0.42, '#c89a64');
  for (const u of [-0.12, 0.22, 0.52]) b.add(G.cyl(0.016, 0.016, 0.17, 5, { base: true }), '#5a4030', { at: [x + u, 0, z + 0.57] });
  slabOn(b, '#f0e2c4', x, 0.02, z, 0.52, 0.3, 0.3, '#fff6e0');
  opening(b, x - 0.08, 0.12, z + 0.151, 0.26, 0.15, { cols: 3, rows: 1, lit: true, frame: '#8a3c2c', sill: '#c8553c' });
  opening(b, x + 0.17, 0.02, z + 0.151, 0.1, 0.23, { cols: 1, rows: 2, frame: '#8a3c2c' });
  b.add(G.pyramid(0.68, 0.17, 0.46), '#b8432e', { at: [x, 0.32, z], to: '#ec8058' });
  b.add(G.ico(0.025, 1), '#f2c84a', { at: [x, 0.5, z] });
  railing(b, x + 0.42, 0.09, z + 0.18, 0.2, 0.08, '#f4ead8', 0.05);
}

const COLOURS = ['#e8473a', '#2f8fd0', '#f2b630', '#3aa060', '#e0598b', '#f07f2a', '#f4f1ea'];

function craft() {
  // a clinker hull, pointed at the bow (+x)
  const hull = new Bake(),
    crew = new Bake(),
    guest = new Bake();
  const line = (k) => [[-0.19, -0.055 * k], [-0.06, -0.082 * k], [0.09, -0.07 * k], [0.22, 0], [0.09, 0.07 * k], [-0.06, 0.082 * k], [-0.19, 0.055 * k]];
  for (const [k, y, h, tone] of [[0.72, 0, 0.022, '#c0b8b0'], [0.88, 0.02, 0.022, '#e4dcd4'], [1, 0.04, 0.02, '#ffffff']]) hull.add(G.extrude(line(k).map(([u, v]) => [u * (0.8 + 0.2 * k), v]), h), tone, { at: [0, y + h / 2, 0], rot: [-Math.PI / 2, 0, 0] });
  crew.add(G.extrude(line(0.78).map(([u, v]) => [u * 0.86, v]), 0.004), '#8a6440', { at: [0, 0.062, 0], rot: [-Math.PI / 2, 0, 0] });
  for (const u of [-0.11, 0.06]) box(crew, '#e0c08c', u, 0.07, 0, 0.035, 0.012, 0.13);
  const sitter = (b, u, shirt, hat) => {
    b.add(G.cyl(0.024, 0.034, 0.09, 6, { base: true }), shirt, { at: [u, 0.07, 0] });
    b.add(G.ico(0.023, 1), '#c98e62', { at: [u, 0.186, 0] });
    if (hat) b.add(G.cyl(0.012, 0.044, 0.02, 9), hat, { at: [u, 0.206, 0] });
    else b.add(G.dome(0.026, 6, 3), '#2a211c', { at: [u, 0.187, 0] });
  };
  sitter(crew, 0.02, '#fff4e4', '#f0d890');
  for (const s of [-1, 1]) {
    crew.add(G.cyl(0.006, 0.006, 0.3, 4), '#e8d4a8', { at: [-0.02, 0.085, s * 0.14], rot: [s * 1.35, 0, 0.15] });
    crew.add(G.box(0.03, 0.006, 0.07), '#e8d4a8', { at: [-0.03, 0.05, s * 0.28], rot: [s * 0.2, 0, 0] });
    crew.add(G.cyl(0.008, 0.008, 0.08, 4), '#fff4e4', { at: [0.005, 0.12, s * 0.035], rot: [s * 0.9, 0, 0.5] });
  }
  // the shade it casts on the water
  crew.add(new THREE.CircleGeometry(0.2, 12), '#16384a', { at: [-0.02, 0.0145, 0.035], rot: [-Math.PI / 2, 0, 0], scale: [1.12, 0.5, 1] });
  // a passenger under a sunshade
  sitter(guest, -0.11, '#d8588c');
  guest.add(G.cyl(0.004, 0.004, 0.2, 4, { base: true }), '#5a4a40', { at: [-0.085, 0.1, 0.03] });
  guest.add(G.cone(0.1, 0.055, 10, { base: true }), '#fff0c8', { at: [-0.085, 0.285, 0.02], to: '#ffb0a0' });
  return [hull, crew, guest].map((b) => b.build().children[0]);
}

/** Seven boats in line round the lake, never closer than a length apart. */
export function rowing() {
  const object = new THREE.Group(),
    n = COLOURS.length,
    parts = craft().map((mesh, k) => {
      const many = new THREE.InstancedMesh(mesh.geometry, mesh.material, k === 2 ? 3 : n);
      many.castShadow = true;
      many.receiveShadow = true;
      many.frustumCulled = false;
      object.add(many);
      return many;
    });
  COLOURS.forEach((tone, i) => parts[0].setColorAt(i, new THREE.Color(tone)));
  const m = new THREE.Matrix4(),
    e = new THREE.Euler(),
    q = new THREE.Quaternion(),
    p = new THREE.Vector3(),
    size = new THREE.Vector3(1.32, 1.32, 1.32);
  const update = (t) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.14 * Math.sin(i * 2.4) + t * 0.017,
        rx = LAKE.rx * 0.74,
        rz = LAKE.rz * 0.62;
      p.set(LAKE.x + rx * Math.cos(a), LEVEL - 0.012 + 0.004 * Math.sin(t * 1.3 + i), LAKE.z + rz * Math.sin(a));
      e.set(0.05 * Math.sin(t * 1.1 + i * 2), -Math.atan2(rz * Math.cos(a), -rx * Math.sin(a)), 0);
      m.compose(p, q.setFromEuler(e), size);
      parts[0].setMatrixAt(i, m);
      parts[1].setMatrixAt(i, m);
      if (i % 2) parts[2].setMatrixAt((i - 1) / 2, m);
    }
    for (const part of parts) part.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object, update };
}

export function lake(b, rand) {
  sheet(b);
  banks(b, rand);
  fountain(b);
  ducks(b);
  landing(b);
}
