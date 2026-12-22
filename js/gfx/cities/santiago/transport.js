/**
 * The two ways up Cerro San Cristóbal. The funicular: a railway with a passing
 * loop, two red cars that balance each other, a lodge like a small castle at the
 * foot and a tiled station at the top. The cable car: two parallel cables on
 * pylons, with yellow cabins that cross in pairs. Cars and cabins rest behind
 * their stations, so nobody sees them turn back. Uses kit.js and ./hill.js.
 */
import { THREE, Bake, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { hipped } from '../shared/roofs.js';
import { height, track } from './hill.js';
import { folk, lerp, opening, plank, rod } from './parts.js';

const STONE = '#c9b48c',
  STONE_HIGH = '#f0e0be',
  TRIM = '#fff6e2',
  TILE = '#a8543c',
  TILE_HIGH = '#d98a66',
  LEAP = 60;

// How far a car swings out on the passing loop; side is -1 or 1.
const swing = (k, side) => side * 0.085 * Math.min(1, Math.max(0, (0.17 - Math.abs(k - 0.5)) / 0.07));
function place(k, side) {
  const p = track(k),
    q = track(k + 0.02).sub(track(k - 0.02)),
    flat = Math.hypot(q.x, q.z),
    s = swing(k, side);
  return { x: p.x + (q.z / flat) * s, y: p.y, z: p.z - (q.x / flat) * s, turn: Math.atan2(q.x, q.z), tilt: -Math.atan2(q.y, flat) };
}

export function railway(b, n, rand) {
  for (const side of [-1, 1])
    for (let i = 0; i < LEAP; i++) {
      const k = (i + 0.5) / LEAP,
        single = Math.abs(swing(k, 1)) < 1e-6;
      if (single && side > 0) continue;
      const [p, q] = [place(i / LEAP, side), place((i + 1) / LEAP, side)],
        m = place(k, side);
      plank(n, [p.x, p.y - 0.012, p.z], [q.x, q.y - 0.012, q.z], 0.15, 0.026, '#c3b496', '#ded0b4');
      plank(n, [m.x, m.y + 0.008, m.z], [m.x + (q.x - p.x) * 0.3, m.y + 0.008 + (q.y - p.y) * 0.3, m.z + (q.z - p.z) * 0.3], 0.13, 0.012, '#7a5a40');
      for (const e of [-0.042, 0.042]) {
        const [c, s] = [Math.cos(m.turn) * e, -Math.sin(m.turn) * e];
        rod(n, [p.x + c, p.y + 0.018, p.z + s], [q.x + c, q.y + 0.018, q.z + s], 0.0065, '#59616c');
      }
    }
  // lodge at the foot: battlements, a turret with a pointed roof, an arched door
  const f = track(0),
    [x, z] = [f.x + 0.02, f.z + 0.3];
  clad(b, 'stone', G.box(0.74, 0.5, 0.26, { base: true }), STONE, { at: [x, 0, z], to: STONE_HIGH });
  clad(b, 'tile', hipped(0.8, 0.36, 0.16, 0.2), TILE, { at: [x, 0.5, z], to: TILE_HIGH });
  opening(n, x - 0.05, 0.02, z + 0.13, 0.16, 0.32, { frame: TRIM, dark: '#4a2c1c', to: '#8c5a34' });
  for (const s of [-0.25, 0.17]) opening(n, x + s, 0.17, z + 0.13, 0.07, 0.17, { frame: TRIM, dark: '#33475a', to: '#9cc0d8', key: false });
  clad(b, 'stone', G.cyl(0.125, 0.135, 0.76, 10, { base: true }), STONE, { at: [x + 0.37, 0, z + 0.04], to: STONE_HIGH });
  for (const v of [0.2, 0.5]) opening(n, x + 0.37, v, z + 0.168, 0.05, 0.13, { frame: TRIM, key: false });
  n.add(G.cyl(0.155, 0.135, 0.035, 10), TRIM, { at: [x + 0.37, 0.76, z + 0.04] });
  clad(b, 'tile', G.cone(0.165, 0.3, 10, { base: true }), TILE, { at: [x + 0.37, 0.775, z + 0.04], to: TILE_HIGH });
  n.add(G.sphere(0.014, 6, 5), '#e2b84a', { at: [x + 0.37, 1.09, z + 0.04], mat: 'metal' });
  for (let i = 0; i < 3; i++) folk(n, x - 0.36 + i * 0.13, 0, z + 0.27, rand, undefined, 0.95);
  // station at the top: a tiled hall on a stone base, with a clock and railings
  const t = track(1),
    [u, w] = [t.x + 0.18, t.z + 0.27],
    foot = height(u, w + 0.12) - 0.12;
  clad(b, 'stone', G.box(0.68, t.y - foot, 0.24, { base: true }), STONE, { at: [u, foot, w], to: STONE_HIGH });
  clad(b, 'plaster', G.box(0.64, 0.33, 0.2, { base: true }), '#ead9b6', { at: [u, t.y, w], to: '#fffaf0' });
  box(n, TRIM, u, t.y, w + 0.02, 0.74, 0.03, 0.28);
  clad(b, 'tile', hipped(0.76, 0.36, 0.17, 0.2), TILE, { at: [u, t.y + 0.33, w], to: TILE_HIGH });
  for (let i = -2; i < 3; i++) opening(n, u + i * 0.12, t.y + 0.05, w + 0.1, 0.07, 0.2, { frame: TRIM, dark: '#33475a', to: '#a4c8dc', key: false });
  for (let i = 0; i <= 14; i++) box(n, '#eef2f4', u + (i / 14 - 0.5) * 0.72, t.y + 0.06, w + 0.155, 0.006, 0.09, 0.006);
  box(n, '#eef2f4', u, t.y + 0.105, w + 0.155, 0.73, 0.009, 0.009);
}

// One car, about 0.3 long: raked in three steps like the real ones.
function car() {
  const b = new Bake();
  b.add(G.rbox(0.13, 0.035, 0.29, 0.012, { base: true }), '#2c313a', { at: [0, 0.012, 0] });
  b.add(G.rbox(0.14, 0.075, 0.3, 0.02, { base: true }), '#c8281e', { at: [0, 0.04, 0], to: '#e8493a' });
  b.add(G.box(0.128, 0.06, 0.28, { base: true }), '#24384c', { at: [0, 0.112, 0], to: '#a9cfe6' });
  for (const z of [-0.146, -0.05, 0.05, 0.146]) for (const s of [-1, 1]) b.add(G.box(0.012, 0.066, 0.012, { base: true }), '#fff3da', { at: [s * 0.064, 0.11, z] });
  b.add(G.rbox(0.156, 0.022, 0.32, 0.01, { base: true }), '#fff3da', { at: [0, 0.172, 0] });
  b.add(G.box(0.146, 0.01, 0.302), '#ffd66a', { at: [0, 0.108, 0] });
  for (const s of [-1, 1]) for (const z of [-0.1, 0.1]) b.add(G.cyl(0.02, 0.02, 0.012, 8), '#1c2028', { at: [s * 0.055, 0.012, z], rot: [0, 0, Math.PI / 2] });
  for (const z of [-0.06, 0.02, 0.09]) b.add(G.sphere(0.014, 6, 5), '#d49a72', { at: [0.02, 0.145, z] });
  const g = b.build({ castShadow: false });
  g.rotation.order = 'YXZ';
  g.name = 'funicular';
  return g;
}

// ---------- cable car ----------
const HIGH = new THREE.Vector3(5.98, 3.26, -6.95),
  LOW = new THREE.Vector3(8.08, 1.55, -5.75);
export function cable(k, side) {
  const p = HIGH.clone().lerp(LOW, k);
  p.y -= 0.1 * Math.sin(k * Math.PI * 3) ** 2 * 0.5; // the rope sags between pylons
  p.z += side * 0.1;
  p.x += side * 0.05;
  return p;
}

export function ropeway(b, n) {
  for (const side of [-1, 1]) for (let i = 0; i < 24; i++) rod(n, cable(i / 24, side).toArray(), cable((i + 1) / 24, side).toArray(), 0.007, '#30363e');
  for (const k of [1 / 3, 2 / 3]) {
    const p = cable(k, 0),
      y = height(p.x, p.z) - 0.05,
      t = p.y - 0.02;
    // lattice foot, steel post, crossarm with sheaves, ladder
    const waist = lerp(y, t, 0.5);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(n, [p.x + u * 0.06, y, p.z + v * 0.06], [p.x + u * 0.022, waist, p.z + v * 0.022], 0.009, '#3c7a5c');
    for (let i = 0; i < 4; i++) {
      const [a, c] = [i / 4, (i + 1) / 4].map((q) => [0.06 - q * 0.038, lerp(y, waist, q)]),
        s = i % 2 ? 1 : -1;
      rod(n, [p.x - s * a[0], a[1], p.z + a[0]], [p.x + s * c[0], c[1], p.z + c[0]], 0.006, '#4f9472');
    }
    b.add(G.cyl(0.018, 0.026, t - waist + 0.02, 7, { base: true }), '#c9d2d8', { at: [p.x, waist, p.z], to: '#f4f7f8' });
    rod(n, [p.x - 0.09, t, p.z - 0.17], [p.x + 0.09, t, p.z + 0.17], 0.016, '#e8edf0');
    for (const side of [-1, 1]) {
      const q = cable(k, side);
      rod(n, [q.x - 0.08, q.y + 0.024, q.z], [q.x + 0.08, q.y - 0.09, q.z], 0.013, '#d5402f');
      rod(n, [p.x, t + 0.12, p.z], [q.x, q.y, q.z], 0.008, '#e8edf0');
    }
    rod(n, [p.x, t, p.z], [p.x, t + 0.13, p.z], 0.012, '#e8edf0');
  }
  // stations: glass halls with white hoods and a red edge, in front of the ends
  for (const p of [HIGH, LOW]) {
    const [x, z] = [p.x, p.z + 0.32],
      foot = height(x, z + 0.12) - 0.08,
      base = p.y - foot;
    clad(b, 'concrete', G.box(0.62, base - 0.3, 0.24, { base: true }), '#b9ac96', { at: [x, foot, z], to: '#e8dcc6' });
    box(b, '#3f6f8c', x, p.y - 0.11, z, 0.58, 0.4, 0.22, '#bfe2f2');
    for (let i = 0; i <= 6; i++) box(n, '#f4f7f8', x + (i / 6 - 0.5) * 0.58, p.y - 0.11, z + 0.113, 0.014, 0.4, 0.012);
    for (const v of [-0.3, -0.1]) box(n, '#f4f7f8', x, p.y + v, z + 0.113, 0.6, 0.014, 0.014);
    b.add(G.rbox(0.74, 0.1, 0.4, 0.04), '#e6ebee', { at: [x, p.y + 0.12, z - 0.02], to: '#ffffff' });
    box(n, '#d5392e', x, p.y + 0.085, z + 0.185, 0.72, 0.03, 0.012);
    box(n, '#fff4dc', x, foot + base - 0.3, z + 0.03, 0.68, 0.03, 0.3);
  }
}

function cabin() {
  const b = new Bake();
  // bent hanger with its grip, then the cabin and its skis rack
  b.add(G.box(0.05, 0.016, 0.018), '#30363e', { at: [0, 0, 0] });
  b.add(G.tube([[0, 0, 0], [0.018, -0.035, 0], [0, -0.075, 0]], 0.0065, 5, 4), '#4a525c');
  b.add(G.rbox(0.125, 0.125, 0.105, 0.03), '#e0a010', { at: [0, -0.14, 0], to: '#ffd84a' });
  b.add(G.box(0.108, 0.056, 0.109), '#1e3044', { at: [0, -0.128, 0], to: '#a4cce4' });
  b.add(G.box(0.129, 0.05, 0.07), '#1e3044', { at: [0, -0.128, 0], to: '#a4cce4' });
  for (const s of [-1, 0, 1]) b.add(G.box(0.009, 0.062, 0.113), '#ffd84a', { at: [s * 0.054, -0.128, 0] });
  for (const s of [-0.026, 0.028]) b.add(G.sphere(0.012, 6, 5), '#c98f66', { at: [s, -0.138, 0.044] });
  b.add(G.box(0.09, 0.008, 0.112), '#ffffff', { at: [0, -0.176, 0] });
  return b.build().children[0];
}

// Out and back: a leg takes `ride` seconds, eased at both ends, then `wait`
// seconds at rest behind the station. Runs from 0 to 1.
function shuttle(t, ride, wait) {
  const leg = Math.floor(t / (ride + wait)),
    u = Math.min(1, (t - leg * (ride + wait)) / ride),
    at = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  return leg % 2 ? 1 - at : at;
}

/** The moving parts: objects to add and update(t). */
export function carriages() {
  const cars = [car(), car()],
    one = cabin(),
    N = 6,
    cabins = new THREE.InstancedMesh(one.geometry, one.material, N),
    m = new THREE.Matrix4();
  cabins.name = 'cable cabins';
  cabins.frustumCulled = false;
  return {
    objects: [...cars, cabins],
    update(t) {
      const k = shuttle(t + 6, 22, 4);
      cars.forEach((g, i) => {
        const p = place(i ? 1 - k : k, i ? 1 : -1);
        g.position.set(p.x, p.y + 0.012, p.z);
        g.rotation.set(p.tilt, p.turn, 0);
      });
      // the cabins go round: down the near rope, up the far one, crossing in pairs
      for (let i = 0; i < N; i++) {
        const u = (t / 48 + i / N) % 1;
        cabins.setMatrixAt(i, m.setPosition(u < 0.5 ? cable(u * 2, 1) : cable(2 - u * 2, -1)));
      }
      cabins.instanceMatrix.needsUpdate = true;
    },
  };
}
