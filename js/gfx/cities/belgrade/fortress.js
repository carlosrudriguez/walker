/**
 * Kalemegdan: the green hill with its terraces, the battlemented walls that
 * climb it, five towers under tiled roofs, the lower gate, and the round
 * terrace that carries Pobednik. Everything is placed in scene units; ground()
 * gives the height of the lawn so that ../belgrade/skyline.js can plant trees.
 * Uses ./masonry.js, ./pobednik.js and ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { meadow } from '../shared/plants.js';
import { bulwark, gatehouse, rampart } from './masonry.js';
import { pobednik } from './pobednik.js';
import { hipHouse } from './town.js';

const LOW = 0.52,
  HIGH = 1.3;
const TERRACE = 0.88; // Pobednik's terrace
const BASTION = [[-7.65, -3.5], [-6.45, -2.5], [-4.3, -2.5], [-3.65, -3.05], [-3.6, -4.4]];
export const MONUMENT = [-5.55, TERRACE, -3.75];

const step = (v, a, b) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// The two walls that hold the terraces, as [x, distance back]; the lawn steps
// up just behind them.
const FRONT = [[-7.65, 3.5], [-6.45, 2.5], [-4.3, 2.5], [-3.7, 2.95], [-3.2, 2.45], [2.1, 2.36]],
  INNER = [[-5.45, 5.5], [-3.4, 4.75], [-1.85, 4.05], [-0.9, 3.95], [2.1, 4.02]];
const follow = (line, x) => {
  let i = 1;
  while (i < line.length - 1 && x > line[i][0]) i++;
  const [x0, a] = line[i - 1],
    [x1, e] = line[i];
  return a + (e - a) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
};
// Height of the hill. It rises in steps behind the walls and gently elsewhere.
export function ground(x, z) {
  const back = -z,
    walled = step(x, -7.4, -6.6),
    upper = step(x, -5.6, -4.9);
  const edge = 1 - step(x, 1.92, 2.06); // the hill ends at the wall on the right
  const near = follow(FRONT, x),
    mid = follow(INNER, x);
  const front = walled * step(back, near + 0.2, near + 0.34) + (1 - walled) * step(back, 1.2, 4.6);
  const rise = upper * step(back, mid + 0.2, mid + 0.34) + (1 - upper) * step(back, 3.8, 6.4);
  return edge * (LOW * front + (HIGH - LOW) * rise) + 0.012;
}

function lawn(b) {
  const rand = mulberry(41),
    pos = [],
    colours = [];
  // wide cells on the plain slope at the left, fine ones around the walls
  const COARSE = 22,
    FINE = 56,
    NX = COARSE + FINE,
    Z0 = -1.02,
    Z1 = -10.4,
    NZ = 62;
  const at = (i, j) => {
    const x = i < COARSE ? -27 + (17.6 * i) / COARSE : -9.4 + (11.5 * (i - COARSE)) / FINE,
      z = Z0 + ((Z1 - Z0) * j) / NZ;
    return [x, ground(x, z), z];
  };
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NZ; j++) {
      const [p, q, r, s] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const c = mix('#5c943c', '#94bd54', 0.35 + 0.3 * Math.sin(p[0] * 1.3 + p[2]) * Math.cos(p[2] * 1.7) + rand() * 0.3);
      pos.push(...p, ...q, ...r, ...p, ...r, ...s);
      for (let k = 0; k < 6; k++) colours.push(c.r, c.g, c.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

function terrace(b) {
  rampart(b, BASTION.map(([x, z]) => [x, z, 0, TERRACE]), { merlons: false, vines: [0.8] });
  // paved top with a stone rim
  const top = [...BASTION, [-4.2, -4.9], [-7.0, -4.9]].map(([x, z]) => [x, -z]);
  b.add(G.extrude(top, 0.05), '#ddd3c6', { at: [0, TERRACE, 0], rot: [-Math.PI / 2, 0, 0], to: '#efe7dc' });
  for (let i = 1; i < BASTION.length; i++) {
    const [x0, z0] = BASTION[i - 1],
      [x1, z1] = BASTION[i];
    b.add(G.tube([[x0, TERRACE + 0.03, z0], [x1, TERRACE + 0.03, z1]], 0.045, 1, 6), '#e2cda8', { to: '#fbeed4' });
  }
  const [cx, , cz] = MONUMENT;
  for (const r of [0.95, 1.5]) b.add(G.torus(r, 0.012, 4, 40), '#cdbb9f', { at: [cx, TERRACE + 0.028, cz], rot: [Math.PI / 2, 0, 0], scale: [1, 0.66, 1] });
  // brown posts joined by chains around the edge
  let last;
  for (let i = 0; i <= 22; i++) {
    const a = -1.95 + (i / 22) * 3.9,
      x = cx + 1.72 * Math.sin(a),
      z = cz + 1.06 * Math.cos(a);
    b.add(G.cyl(0.022, 0.026, 0.14, 7, { base: true }), '#7a4c3a', { at: [x, TERRACE + 0.02, z], to: '#b07a5c' });
    b.add(G.sphere(0.026, 7, 5), '#c98a68', { at: [x, TERRACE + 0.17, z] });
    if (last) b.add(G.tube([[last[0], TERRACE + 0.13, last[1]], [(x + last[0]) / 2, TERRACE + 0.09, (z + last[1]) / 2], [x, TERRACE + 0.13, z]], 0.008, 4, 4), '#4c5a5c');
    last = [x, z];
  }
  b.sub({ at: MONUMENT }, pobednik);
}

function cannon(b) {
  b.add(G.cyl(0.026, 0.042, 0.36, 9), '#2f3a40', { at: [0, 0.12, 0.06], rot: [Math.PI / 2 - 0.12, 0, 0], to: '#76868a' });
  b.add(G.torus(0.028, 0.01, 5, 10), '#5c6c70', { at: [0, 0.142, 0.235] });
  for (const e of [-1, 1]) {
    box(b, '#6b4430', e * 0.05, 0.075, 0, 0.025, 0.07, 0.3, '#a8744c');
    for (const z of [-0.09, 0.09]) b.add(G.cyl(0.036, 0.036, 0.02, 9), '#4c3226', { at: [e * 0.075, 0.036, z], rot: [0, 0, Math.PI / 2], to: '#8a5c40' });
  }
}

export function fortress(b) {
  lawn(b);
  // outer walls: the low ward on the left, the front curtain, the right flank
  rampart(b, [[-8.5, -3.5, 0.3, 1.0], [-8.4, -2.0, 0, 0.72], [-7.05, -2.75, 0, 0.8]]);
  rampart(b, [[-3.75, -2.95, 0, 1.0], [-3.25, -2.5, 0, 0.98]]);
  rampart(b, [[-3.2, -2.42, 0, 0.8], [0.5, -2.36, 0, 0.8]], { vines: [0.06, 0.62] });
  rampart(b, [[2.0, -2.36, 0, 0.82], [2.08, -3.92, 0, 0.8]]);
  rampart(b, [[2.1, -3.94, 0, 1.75], [2.24, -7.6, 0, 1.72]], { vines: [0.12, 0.4, 0.75] });
  b.sub({ at: [1.25, 0, -2.22] }, (p) => gatehouse(p, { w: 1.5, h: 0.84, d: 0.62 }));
  // inner walls up to the high ward
  rampart(b, [[-5.65, -7.0, 0.9, 1.72], [-5.45, -5.5, 0.6, 1.78], [-3.4, -4.75, 0.5, 1.74], [-1.85, -4.05, 0.5, 1.58]], { vines: [0.3] });
  rampart(b, [[-0.9, -3.95, 0.5, 1.5], [2.1, -4.02, 0.5, 1.76]], { vines: [0.42, 0.9] });
  rampart(b, [[-9.35, -4.75, 0.5, 1.5], [-7.5, -5.7, 0.8, 1.78], [-7.4, -5.75, 0.8, 1.62], [-5.6, -7.1, 1.0, 1.98], [-4.9, -7.4, 1.2, 2.1]]);
  rampart(b, [[-3.9, -7.6, 1.2, 1.95], [-0.9, -6.5, 1.2, 1.85]]);
  rampart(b, [[-13.5, -5.4, 0.4, 1.3], [-10.1, -4.6, 0.5, 1.45]]);
  // towers
  const towers = [
    [-9.75, -4.65, { r: 0.72, h: 1.55, sides: 4, rise: 0.36, turn: 0.32 }],
    [-4.45, -7.5, { r: 0.77, h: 1.72, sides: 4, rise: 0.66, turn: -0.5, slits: 3, vine: true }],
    [-1.37, -3.75, { r: 0.64, h: 1.34, sides: 6, rise: 0.66, turn: 0.12, slits: 3, door: true }],
    [-0.2, -6.3, { r: 0.61, h: 1.28, sides: 8, rise: 0.42, turn: 0.1, slits: 2 }],
    [-14.2, -5.4, { r: 0.7, h: 1.6, sides: 6, rise: 0.7, turn: 0 }],
  ];
  for (const [x, z, o] of towers) b.sub({ at: [x, Math.max(0.42, ground(x, z) - 0.06), z] }, (p) => bulwark(p, o));
  // the long guardhouse and a small lodge inside the high ward
  b.sub({ at: [-2.45, HIGH, -7.9] }, (p) => hipHouse(p, { w: 1.7, h: 0.5, d: 0.8, rise: 0.3, bays: 5, floors: 1, wall: '#e2cba6' }, mulberry(3)));
  terrace(b);
  // rough grass and daisies, and old cannon on the wall walk
  const rand = mulberry(17);
  meadow(b, [-12, 1.95], [-9, -1.05], 1500, ground, rand);
  meadow(b, [-24, -12], [-6, -1.05], 260, ground, rand);
  for (const [x, z, turn] of [[-6.7, -2.72, -0.1], [-4.0, -2.86, 0.4], [-1.9, -4.35, 0.2], [0.75, -4.3, 0]])
    b.sub({ at: [x, x < -3.5 ? TERRACE + 0.05 : HIGH + 0.1, z], rot: [0, turn, 0] }, cannon);
  // a footpath climbs the front lawn on the left
  for (let i = 0; i < 16; i++) {
    const k = i / 15,
      x = -9.4 + 2.2 * k,
      z = -1.12 - 0.75 * Math.sin(k * 1.5);
    b.add(G.box(0.2, 0.02, 0.17), '#e6d8c0', { at: [x, ground(x, z) + 0.012, z], rot: [0, 0.35, 0] });
  }
  box(b, '#8c6a4a', 1.25, 0.012, -1.4, 0.46, 0.01, 1.0, '#d9c8ac');
}
