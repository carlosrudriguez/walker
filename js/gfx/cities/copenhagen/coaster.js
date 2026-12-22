/**
 * The wooden roller coaster of Tivoli: a snow-capped mountain of painted rock
 * with tunnels and firs, the red track on its white trestles, the station and a
 * train of cars with passengers that climbs slowly and drops fast. mountain()
 * adds the still parts to a Bake; coasterTrain() returns the moving cars. Both
 * share one frame: centred, on y = 0. Uses kit.js, ./parts.js and ../shared/.
 */
import { THREE, Bake, G, MAT, mulberry } from '../../kit.js';
import { addRaw, archPane, mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, rod } from './parts.js';
import { bulbs } from './nimb.js';

// x, z, height, radius
const PEAKS = [[0.02, -0.16, 2.3, 0.86], [-0.74, -0.1, 1.62, 0.7], [0.74, -0.14, 1.82, 0.72], [0.3, 0.26, 1.1, 0.52], [-0.36, 0.24, 1.0, 0.5], [-1.12, 0.04, 0.9, 0.42], [1.14, 0.02, 0.95, 0.42]];
const relief = (x, z) => {
  let h = 0;
  for (const [u, v, tall, r] of PEAKS) h = Math.max(h, tall * Math.pow(Math.max(0, 1 - Math.hypot(x - u, (z - v) * 1.15) / r), 0.92));
  const rough = 0.09 * Math.sin(x * 17 + z * 9) * Math.cos(z * 21 - x * 6) + 0.06 * Math.sin(x * 31 + 2) + 0.05 * Math.cos(z * 37 + x * 13);
  return h > 0 ? Math.max(0, h * (1 + rough * 1.5) + rough * 0.35) : 0;
};

function rock(b) {
  const NX = 46,
    NZ = 20,
    pos = [],
    colours = [],
    rand = mulberry(8);
  const at = (i, j) => {
    const x = -1.6 + (3.2 * i) / NX,
      z = -0.85 + (1.62 * j) / NZ;
    return [x, relief(x, z), z];
  };
  const face = (p, q, r) => {
    if (p[1] + q[1] + r[1] < 0.03) return;
    const y = (p[1] + q[1] + r[1]) / 3,
      n = rand(),
      snow = y + (n - 0.5) * 0.42 > 1.28,
      c = snow ? mix('#dfe9f2', '#ffffff', n) : y < 0.16 ? mix('#5c7c40', '#8ea860', n) : mix(mix('#5e5a56', '#8a837a', n), '#c0b8aa', Math.min(1, y * 0.55));
    pos.push(...p, ...q, ...r);
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NZ; j++) {
      const [p, q, r, s] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      face(p, q, r);
      face(p, r, s);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

const N = 40;
const POINTS = Array.from({ length: N }, (_, i) => {
  const a = (i / N) * TAU,
    y = 0.66 + 0.3 * Math.sin(a * 2 + 0.6) + 0.2 * Math.sin(a * 3) - 0.14 * Math.sin(a);
  return new THREE.Vector3(Math.cos(a) * 1.74, Math.max(0.24, y), Math.sin(a) * 0.98);
});
const TRACK = new THREE.CatmullRomCurve3(POINTS, true);

function track(b) {
  const P = new THREE.Vector3(),
    T = new THREE.Vector3(),
    M = 96,
    rails = [-1, 1].map((e) => new THREE.CatmullRomCurve3(Array.from({ length: M }, (_, i) => {
      TRACK.getPointAt(i / M, P);
      TRACK.getTangentAt(i / M, T);
      const l = Math.hypot(T.x, T.z);
      return new THREE.Vector3(P.x - (T.z / l) * e * 0.055, P.y, P.z + (T.x / l) * e * 0.055);
    }), true));
  for (const r of rails) b.add(new THREE.TubeGeometry(r, 130, 0.017, 4, true), '#b02a22', { to: '#ec5a44' });
  for (let i = 0; i < M; i++) {
    // sleepers
    TRACK.getPointAt(i / M, P);
    TRACK.getTangentAt(i / M, T);
    b.add(G.box(0.02, 0.012, 0.17), '#efe6d2', { at: [P.x, P.y - 0.018, P.z], rot: [0, Math.atan2(-T.z, T.x), 0], ...FINE });
  }
  for (let i = 0; i < N; i++) {
    const [p, q] = [POINTS[i], POINTS[(i + 1) % N]];
    for (const k of [0.94, 1.05]) rod(b, [p.x * k, 0, p.z * k], [p.x, p.y - 0.02, p.z], 0.014, '#cfc4ae', { to: '#fffaf0', seg: 4 });
    for (let y = 0.28; y < Math.min(p.y, q.y); y += 0.28) rod(b, [p.x, y, p.z], [q.x, y, q.z], 0.009, '#e6dcc6', { seg: 3, mat: 'fine' });
    rod(b, [p.x, 0.02, p.z], [q.x, q.y - 0.03, q.z], 0.008, '#d8cdb6', { seg: 3, mat: 'fine' });
  }
}

function station(b) {
  b.sub({ at: [-0.62, 0, 1.32] }, (p) => {
    box(p, '#a8794e', 0, 0.05, 0, 1.0, 0.1, 0.34, '#d0a472');
    for (const x of [-0.44, -0.15, 0.15, 0.44]) rod(p, [x, 0.1, 0.13], [x, 0.44, 0.13], 0.018, '#b8322c', { to: '#e85a48', seg: 5 });
    box(p, '#f0e6d0', 0, 0.27, -0.13, 0.96, 0.36, 0.03, '#fffaf0');
    for (let i = 0; i < 8; i++) p.add(pane(0.05, 0.34), '#c8382e', { at: [-0.42 + i * 0.12, 0.27, -0.112], to: '#e4604c', ...FINE });
    clad(p, 'slate', G.prism(0.5, 0.2, 1.12), PAL.slate, { at: [0, 0.44, 0], rot: [0, Math.PI / 2, 0], to: PAL.slateLight });
    p.add(G.prism(0.36, 0.22, 0.1), '#f0e6d0', { at: [0, 0.46, 0.19], to: '#ffffff' });
    p.add(G.cyl(0.05, 0.05, 0.02, 12), PAL.gold, { at: [0, 0.54, 0.245], rot: [Math.PI / 2, 0, 0], to: PAL.goldLight });
    bulbs(p, [-0.54, 0.44, 0.255], [0.54, 0.44, 0.255], 0.09);
    for (const x of [-0.42, -0.2, 0.2, 0.42]) box(p, '#fffaf0', x, 0.16, 0.16, 0.16, 0.012, 0.012);
  });
}

export function mountain(b) {
  rock(b);
  // tunnel mouths in timbered frames
  for (const [x, z, s, turn] of [[-0.92, 0.42, 1, -0.4], [0.86, 0.42, 1.1, 0.35], [0.02, 0.62, 0.8, 0]]) b.sub({ at: [x, 0, z], rot: [0, turn, 0], scale: s }, (p) => {
    p.add(G.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.26], [0.12, 0.38], [-0.12, 0.38], [-0.2, 0.26]], 0.12), '#5c4632', { to: '#94744e' });
    p.add(archPane(0.28, 0.32), '#0c0a0a', { at: [0, 0, 0.064], to: '#2c2422', ...FINE });
    for (const e of [-1, 1]) rod(p, [e * 0.17, 0, 0.07], [e * 0.17, 0.27, 0.07], 0.022, '#7c5a38', { to: '#b88c5c' });
  });
  track(b);
  station(b);
  // firs on the ledges and round the foot
  for (const [x, z, s] of [[-1.34, 0.42, 1.2], [-0.5, 0.52, 0.9], [0.52, 0.6, 1], [1.34, 0.4, 1.25], [-1.22, -0.34, 1.1], [1.3, -0.3, 1.1], [0.62, 0.3, 0.7], [-0.66, 0.24, 0.7], [-0.14, 0.42, 0.65], [1.0, 0.1, 0.6]]) {
    const y = relief(x, z) - 0.04;
    rod(b, [x, y, z], [x, y + 0.12 * s, z], 0.018 * s, '#5c3c26', { seg: 4 });
    for (let k = 0; k < 3; k++) b.add(G.cone((0.13 - k * 0.032) * s, 0.2 * s, 7, { base: true }), '#23553a', { at: [x, y + (0.08 + k * 0.11) * s, z], rot: [0, x * 3 + k, 0], to: k === 2 ? '#9cc48a' : '#5c9458' });
  }
}

const CARS = 4;
/** The cars on their track; place the group where mountain() stands. */
export function coasterTrain() {
  const b = new Bake();
  b.add(G.rbox(0.2, 0.09, 0.13, 0.03), '#a81e24', { at: [0, 0.075, 0], to: '#ee5a44' });
  b.add(G.box(0.21, 0.014, 0.137), PAL.gold, { at: [0, 0.083, 0], to: PAL.goldLight });
  b.add(G.box(0.13, 0.03, 0.09), '#3c2020', { at: [0, 0.112, 0] });
  for (const e of [-1, 1]) for (const u of [-0.06, 0.06]) b.add(G.cyl(0.024, 0.024, 0.02, 8), '#2c2c30', { at: [u, 0.024, e * 0.055], rot: [Math.PI / 2, 0, 0] });
  for (const [x, z, coat, hair] of [[-0.035, 0.03, '#2f6fb0', '#5c3c26'], [-0.035, -0.03, '#f0bd3e', '#e0b860'], [0.04, 0.03, '#f4efe2', '#26201e'], [0.04, -0.03, '#3f8f55', '#b8743c']]) {
    b.add(G.cyl(0.018, 0.022, 0.06, 5, { base: true }), coat, { at: [x, 0.11, z] });
    b.add(G.sphere(0.02, 6, 5), '#f0c8a4', { at: [x, 0.185, z] });
    b.add(G.dome(0.022, 6, 3), hair, { at: [x, 0.189, z] });
    // arms in the air
    b.add(G.box(0.008, 0.06, 0.008), coat, { at: [x, 0.19, z + 0.024], rot: [0.3, 0, 0] });
    b.add(G.box(0.008, 0.06, 0.008), coat, { at: [x, 0.19, z - 0.024], rot: [-0.3, 0, 0] });
  }
  const mesh = new THREE.InstancedMesh(b.build().children[0].geometry, MAT.matte, CARS),
    P = new THREE.Vector3(),
    T = new THREE.Vector3(),
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(0, 0, 0, 'YXZ'),
    ONE = new THREE.Vector3(1, 1, 1);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  const object = new THREE.Group();
  object.add(mesh);
  const update = (t) => {
    // slow on the climbs, quick on the drops, and never backwards
    const u = t * 0.04 + Math.sin(t * 0.5) * 0.012 + 10;
    for (let i = 0; i < CARS; i++) {
      const k = (u - i * 0.0262) % 1;
      TRACK.getPointAt(k, P);
      TRACK.getTangentAt(k, T);
      E.set(0, Math.atan2(-T.z, T.x), Math.atan2(T.y, Math.hypot(T.x, T.z)));
      mesh.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), ONE));
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object, update };
}
