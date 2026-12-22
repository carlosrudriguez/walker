/**
 * The two horns of Rike Park's concert hall: solid, steel-clad tubes that open in
 * wide mouths towards the river and swell together into one body behind. The left
 * mouth is a wall of amber glass, the right one a pale ribbed throat with steps
 * and lit doors. The cladding is modelled as separate diamond panels, each with
 * its own share of the evening sky. Drawn in the frame of ./rike.js. Uses kit.js
 * and the sweeps of ../shared/shapes.js.
 */
import { THREE, G } from '../../kit.js';
import { addRaw, mix, sweep } from '../shared/shapes.js';

const TAU = Math.PI * 2,
  UP = new THREE.Vector3(0, 1, 0);

// spine: [x, y, z, radius] from the mouth to the blunt far end.
const LONG = [[0.2, 0.62, 0.62, 0.52], [0.52, 0.61, 0.32, 0.41], [0.95, 0.61, 0.0, 0.42], [1.5, 0.64, -0.27, 0.48], [2.05, 0.69, -0.42, 0.58], [2.55, 0.68, -0.5, 0.6], [3.0, 0.58, -0.56, 0.44]],
  SHORT = [[1.72, 0.47, 0.86, 0.47], [2.02, 0.46, 0.58, 0.36], [2.32, 0.52, 0.3, 0.39], [2.58, 0.63, 0.06, 0.52], [2.9, 0.72, -0.1, 0.65], [3.14, 0.68, -0.22, 0.62], [3.3, 0.6, -0.3, 0.44]];

// A horn as a surface: at(k, a, out) is the point a share k along it, at angle a
// round it (0 faces right, a quarter turn is the top), `out` proud of the skin.
function horn(spine) {
  const line = new THREE.CatmullRomCurve3(spine.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
    girth = new THREE.CatmullRomCurve3(spine.map(([, , , r], i) => new THREE.Vector3(i, r, 0)));
  return (k, a, out = 0) => {
    const p = line.getPoint(k),
      along = line.getTangent(k),
      side = along.clone().cross(UP).normalize().negate(),
      top = side.clone().cross(along).normalize().multiplyScalar(-1);
    if (top.y < 0) top.negate();
    const r = girth.getPoint(k).y + out;
    return p.addScaledVector(side, r * Math.cos(a)).addScaledVector(top, r * Math.sin(a));
  };
}

// Triangles through points, wound to face away from (or towards) the spine.
function sheet(b, at, cells, mat = 'matte') {
  const pos = [],
    normal = [],
    colour = [];
  for (const { corners, tone, out = 0, inward = false } of cells) {
    const points = corners.map(([k, a]) => at(k, a, out)),
      normals = corners.map(([k, a]) => at(k, a, 1).sub(at(k, a, 0)).multiplyScalar(inward ? -1 : 1));
    for (let i = 1; i < corners.length - 1; i++) {
      const face = points[i].clone().sub(points[0]).cross(points[i + 1].clone().sub(points[0])),
        order = face.dot(normals[0]) > 0 ? [0, i, i + 1] : [0, i + 1, i];
      for (const j of order) {
        const c = tone(normals[j], corners[j][0]);
        pos.push(...points[j].toArray());
        normal.push(...normals[j].toArray());
        colour.push(c.r, c.g, c.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list] of [['position', pos], ['normal', normal], ['color', colour]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  addRaw(b, g, mat);
}

// Brushed steel at dusk: lawn below, violet town in front, the afterglow on top.
const steel = (n, shine) => {
  const base = n.y < 0 ? mix('#8ca0c8', '#383c6c', -n.y * 1.3) : n.y < 0.8 ? mix('#8ca0c8', '#d4e4f8', n.y / 0.8) : mix('#d4e4f8', '#ffdcb4', (n.y - 0.8) / 0.2);
  return base.multiplyScalar(shine);
};

function cladding(b, at, along, round, rand) {
  const cells = [],
    gap = 0.94;
  // the dark joints show between the panels
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 20; j++) {
      const [k0, k1, a0, a1] = [i / 16, (i + 1) / 16, (j / 20) * TAU, ((j + 1) / 20) * TAU];
      cells.push({ corners: [[k0, a0], [k1, a0], [k1, a1], [k0, a1]], tone: (n) => steel(n, 0.6) });
    }
  for (let i = 0; i <= along * 2; i++)
    for (let j = 0; j < round; j++) {
      const k = i / (along * 2),
        a = ((j + (i % 2) / 2) / round) * TAU,
        dk = (0.5 / along) * gap,
        da = (Math.PI / round) * gap,
        shine = 0.92 + rand() * 0.16;
      const clip = (v) => Math.max(0.004, Math.min(1, v));
      cells.push({ corners: [[clip(k - dk), a], [k, a + da], [clip(k + dk), a], [k, a - da]], out: 0.012, tone: (n) => steel(n, shine) });
    }
  sheet(b, at, cells);
}

// The blunt far end.
function close(b, at) {
  const middle = at(1, 0).add(at(1, Math.PI)).multiplyScalar(0.5);
  b.add(G.sphere(1, 18, 10), '#4a4878', { at: middle.toArray(), scale: middle.distanceTo(at(1, 0)), to: '#d8b8c4' });
}

// The inside of a mouth from the lip down to `deep`.
function throat(b, at, deep, near, far) {
  const cells = [];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 28; j++) {
      const [k0, k1, a0, a1] = [(i / 4) * deep, ((i + 1) / 4) * deep, (j / 28) * TAU, ((j + 1) / 28) * TAU];
      cells.push({ corners: [[k0, a0], [k1, a0], [k1, a1], [k0, a1]], out: -0.02, inward: true, tone: (n, k) => mix(near, far, k / deep).multiplyScalar(0.86 + 0.14 * n.y) });
    }
  sheet(b, at, cells, 'glow');
}

function lip(b, at, tone, light) {
  const ring = (k, out, r, colour, o) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 28 }, (_, i) => at(k, (i / 28) * TAU, out)), true), 40, r, 6, true), colour, o);
  ring(0, 0, 0.032, tone, { to: '#fff4ec' });
  ring(0.012, -0.036, 0.011, light, { mat: 'glow' });
}

// A flat disc across the tube at k, as a fan of points scaled by `size`.
function disc(b, at, k, size, low, high) {
  const middle = at(k, 0).add(at(k, Math.PI)).multiplyScalar(0.5),
    front = at(0, 0).add(at(0, Math.PI)).multiplyScalar(0.5).sub(middle).normalize(),
    turn = Math.atan2(front.x, front.z),
    r = middle.distanceTo(at(k, 0)) * size;
  b.add(G.cyl(r, r, 0.01, 30), low, { at: middle.toArray(), rot: [Math.PI / 2, 0, -turn], to: high, mat: 'glow' });
  return { middle, turn, r };
}

export function tubes(b, night, rand) {
  const long = horn(LONG),
    short = horn(SHORT);
  cladding(b, long, 20, 20, rand);
  cladding(b, short, 15, 20, rand);
  close(b, long);
  close(b, short);

  // the amber wall, with its glazing bars
  throat(b, long, 0.1, '#ffd08a', '#c86c24');
  lip(b, long, '#c8a8a0', '#ffe2a0');
  const glass = disc(b, long, 0.085, 0.97, '#f08a24', '#ffd070');
  b.sub({ at: glass.middle.toArray(), rot: [0, glass.turn, 0] }, (p) => {
    for (let i = -4; i <= 4; i++) {
      const u = (i / 5) * glass.r,
        half = Math.sqrt(glass.r ** 2 - u ** 2);
      p.add(G.box(0.012, half * 2, 0.012), '#a4541c', { at: [u, 0, 0.015], mat: 'glow' });
      if (i % 2 === 0) p.add(G.box(half * 2, 0.012, 0.012), '#a4541c', { at: [0, u, 0.015], mat: 'glow' });
    }
  });

  // the pale throat: ribs, a floor with steps, and lit doors at the back
  throat(b, short, 0.24, '#d8e0ff', '#7c84c0');
  lip(b, short, '#a8a8cc', '#f4f8ff');
  for (const s of [-1, 1])
    for (let i = 0; i < 14; i++) b.add(sweep(Array.from({ length: 5 }, (_, j) => [...short(0.01 + (j / 4) * 0.21, (i / 14) * TAU + s * j * 0.2, -0.03).toArray(), 0.007]), 3), '#5c62a4', { mat: 'glow' });
  const back = disc(b, short, 0.22, 0.97, '#4c4a88', '#8088c4');
  b.sub({ at: back.middle.toArray(), rot: [0, back.turn, 0] }, (p) => {
    p.add(G.box(0.36, 0.3, 0.012), '#ffb04c', { at: [0, -0.04, 0.02], to: '#ffe6a8', mat: 'glow' });
    for (let i = 0; i < 4; i++) p.add(G.box(0.014, 0.3, 0.014), '#3c3868', { at: [(i / 3 - 0.5) * 0.36, -0.04, 0.03], mat: 'glow' });
    for (let i = 0; i < 6; i++) p.add(G.box(0.5 + i * 0.03, 0.05, 0.1), mix('#a8b0dc', '#f0f4ff', i % 2), { at: [0, -0.215 - i * 0.026, 0.06 + i * 0.07], mat: 'glow' });
  });

  night.halo(0.1, 0.62, 0.95, 1.5, '#ffa030', 0.3);
  night.lamp(-0.1, 0.45, 1.25, 1.6, 1.7, '#ffb050');
  night.pool(-0.05, 0.03, 1.0, 1.5, 0.5, '#ffa030', 0.45);
  night.halo(1.6, 0.46, 1.15, 1.2, '#a8bcff', 0.25);
  night.lamp(1.5, 0.35, 1.35, 1.2, 1.3, '#b8c8ff');
  // floodlights in the grass wash along the steel
  for (const [x, z] of [[0.95, 0.75], [2.55, 0.85], [3.3, 0.75]]) night.lamp(x, 0.08, z, 1.1, 1.0, '#ffc890');
}
