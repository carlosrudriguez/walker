/**
 * Cerro San Cristóbal: a green hill with rocky outcrops, cut to carry the
 * funicular, with its winding road, woods, radio masts and the summit terraces
 * of the open-air sanctuary with the chapel and pilgrims below the Virgin.
 * height(x, z) seats everything that stands on it; track(k) is the line of the
 * funicular from the foot (0) to the top (1). Nothing here casts a shadow of its
 * own except the terraces. Uses kit.js, ./church.js, ./virgin.js and ../shared/.
 */
import { THREE, G, mulberry } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { DEEP, MID, FRESH, clump, cypress, loose } from '../shared/plants.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { mast } from './church.js';
import { cross, folk, lerp, opening, rod } from './parts.js';
import { virgin } from './virgin.js';

const SUMMIT = [4.45, 3.0, -6.7];

// ---------- the line of the funicular ----------
const LINE = new THREE.CubicBezierCurve3(new THREE.Vector3(7.42, 0.2, -4.35), new THREE.Vector3(6.35, 0.35, -4.4), new THREE.Vector3(6.45, 2.35, -6.0), new THREE.Vector3(5.1, 2.72, -6.02));
const STATIONS = LINE.getSpacedPoints(60);
export function track(k) {
  const u = Math.max(0, Math.min(1, k)) * 60,
    i = Math.min(59, Math.floor(u));
  return STATIONS[i].clone().lerp(STATIONS[i + 1], u - i);
}

// ---------- the ground ----------
// [x, z, half-width, half-depth, level] of the shelves the stations stand on
const PADS = [[5.3, -5.66, 0.62, 0.42, 2.5], [6.05, -6.5, 0.55, 0.42, 2.72], [8.08, -5.35, 0.6, 0.4, 1.02], [7.44, -4.0, 0.7, 0.36, 0]];
const swell = (x, z, cx, cz, rx, rz) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
export function height(x, z) {
  const raw = 3.5 * swell(x, z, 4.6, -6.9, 1.75, 1.5) + 1.45 * swell(x, z, 7.55, -6.5, 1.35, 1.35) + 1.35 * swell(x, z, 1.9, -7.0, 1.3, 1.25) - 0.16;
  const gully = 0.12 * Math.sin(x * 4.1 + z * 1.3) * Math.sin(z * 2.3 + x) + 0.05 * Math.sin(x * 9.3 - z * 5.1);
  let h = raw + gully * Math.min(1, Math.max(0, raw * 1.4)) * (raw > 2.6 ? 0.2 : 1);
  h = h > 2.9 ? 2.9 + (h - 2.9) * 0.08 : h;
  // levelled ground for the stations
  for (const [u, w, rx, rz, y] of PADS) {
    const on = Math.exp(-(((x - u) / rx) ** 4 + ((z - w) / rz) ** 4));
    h = h * (1 - on) + y * on;
  }
  // and a shelf cut for the track, with nothing higher in front of it
  let near = 9,
    level = 0;
  for (let i = 0; i <= 60; i += 2) {
    const p = STATIONS[i],
      d = Math.hypot(p.x - x, p.z - z);
    if (d < near) [near, level] = [d, p.y - 0.06];
    if (z > p.z && Math.abs(p.x - x) < 0.08) h = Math.min(h, p.y - 0.04);
  }
  const cut = Math.exp(-((near / 0.27) ** 4));
  h = h * (1 - cut) + level * cut;
  return h;
}

function ground(n) {
  const [X0, X1, Z0, Z1, NX, NZ] = [-0.6, 9.7, -8.2, -3.7, 60, 26],
    rand = mulberry(77),
    grid = [];
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const inner = i && j && i < NX && j < NZ ? 0.6 : 0,
        x = lerp(X0, X1, (i + (rand() - 0.5) * inner) / NX),
        z = lerp(Z0, Z1, (j + (rand() - 0.5) * inner) / NZ);
      grid.push([x, Math.max(-0.05, height(x, z)), z]);
    }
  const pos = [],
    colours = [];
  const face = (p, q, r) => {
    const y = (p[1] + q[1] + r[1]) / 3;
    if (y < -0.03) return;
    pos.push(...p, ...q, ...r);
    const x = (p[0] + q[0] + r[0]) / 3,
      steep = Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1]),
      scar = Math.sin(x * 5.3 + y * 3.1) + Math.sin(x * 2.2 - y * 6.7) + (steep > 0.34 ? 0.5 : 0);
    const c = scar > 1.05 ? mix('#86745f', '#c9b08a', rand()) : mix(mix('#376631', '#4a7a36', rand()), '#8fa050', 0.12 + rand() * 0.24 + y * 0.05);
    for (let k = 0; k < 3; k++) colours.push(c.r, c.g, c.b);
  };
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i,
        [p, q, r, s] = [grid[a], grid[a + 1], grid[a + NX + 2], grid[a + NX + 1]];
      if ((i + j) % 2) face(p, s, q), face(q, s, r);
      else face(p, s, r), face(p, r, q);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(n, g);
}

// The road that winds up from the left, on a low retaining wall.
const ROAD = [[0.35, -5.2], [1.3, -5.5], [2.3, -5.42], [3.3, -5.32], [4.2, -5.24], [4.75, -5.32], [4.35, -5.55], [3.5, -5.72], [2.95, -5.95], [3.15, -6.2], [3.7, -6.3]];
const road = new THREE.CatmullRomCurve3(ROAD.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90);
road.forEach((p) => (p.y = height(p.x, p.z)));
for (let k = 0; k < 6; k++) for (let i = 1; i < 90; i++) road[i].y = (road[i - 1].y + road[i].y * 2 + road[i + 1].y) / 4;
function drive(n) {
  const pos = [],
    colours = [];
  const quad = (a, b, c, d, tone) => {
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const t = mix(tone, tone, 0);
    for (let k = 0; k < 6; k++) colours.push(t.r, t.g, t.b);
  };
  const edge = (i, side, y) => {
    const [p, q] = [road[Math.max(0, i - 1)], road[Math.min(90, i + 1)]],
      l = Math.hypot(q.x - p.x, q.z - p.z);
    return [road[i].x - ((q.z - p.z) / l) * side * 0.075, road[i].y + y, road[i].z + ((q.x - p.x) / l) * side * 0.075];
  };
  for (let i = 0; i < 90; i++) {
    // whichever edge lies nearer the viewer carries the wall
    const near = edge(i, 1, 0)[2] > edge(i, -1, 0)[2] ? 1 : -1,
      [a, b, c, d] = [edge(i, near, 0.045), edge(i + 1, near, 0.045), edge(i + 1, -near, 0.075), edge(i, -near, 0.075)],
      [e, f] = [edge(i, near, -0.09), edge(i + 1, near, -0.09)];
    if (near > 0) {
      quad(a, b, c, d, '#ecd9b2');
      quad(e, f, b, a, i % 2 ? '#b09b7a' : '#b8a382');
    } else {
      quad(b, a, d, c, '#ecd9b2');
      quad(f, e, a, b, i % 2 ? '#b09b7a' : '#b8a382');
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(n, g);
}

function woods(n, rand) {
  const clear = (x, z, y) => {
    for (let k = 0; k <= 60; k += 3) {
      const [u, w] = [STATIONS[k].x - x, z - STATIONS[k].z];
      // nothing on the track, nor just in front of it
      if (Math.hypot(u, w) < 0.3 || (Math.abs(u) < 0.2 && w > 0 && w < 0.55)) return false;
    }
    for (const p of road) if (Math.abs(p.x - x) < 0.14 && z - p.z > -0.12 && z - p.z < 0.26) return false;
    return y < 2.5 || Math.abs(x - SUMMIT[0]) > 1.0;
  };
  for (let i = 0; i < 3400; i++) {
    const x = -0.2 + rand() * 9.5,
      z = -7.0 + rand() * 3.1,
      y = height(x, z),
      steep = Math.abs(height(x, z + 0.1) - height(x, z - 0.1)) * 5;
    // as many trees to the slope as to the flat, seen from the street
    // none where the palace hides the foot of the hill
    if (y < 0.03 || y > 2.8 || (x > 0.3 && x < 5.5 && y - z * 0.26 < 1.55) || rand() > 0.1 + steep * 0.14 || !clear(x, z, y)) continue;
    const s = 0.1 + rand() * 0.08,
      tones = rand() < 0.42 ? DEEP : rand() < 0.75 ? MID : FRESH;
    if (i % 9 === 0) cypress(n, x, y - 0.02, z, 0.24 + rand() * 0.12);
    else {
      clump(n, x, y + s * 0.6, z, s, i % 13 === 5 ? [['#8c6a24', '#dcb850']] : tones, rand, 1.1);
      if (i % 9 === 1) loose(n, [[x, y + s * 0.6, z, s, 1.1]], 7, 0.012, MID, rand);
    }
  }
}

/** Adds the hill; returns the tips of the masts for their beacons. */
export function cristobal(b, n) {
  const rand = mulberry(314);
  ground(n);
  drive(n);
  woods(n, rand);
  const [x, y, z] = SUMMIT;
  // curved terraces step down before the statue, with benches and planting
  for (const [r, v, tone] of [[0.98, 2.62, '#cbb48e'], [0.8, 2.76, '#d8c4a0'], [0.62, 2.9, '#e6d6b6']]) {
    clad(b, 'stone', G.cyl(r, r * 1.03, 0.16, 26, { base: true }), tone, { at: [x, v, z + 0.15], scale: [1, 1, 0.78], to: '#fbf0d8' });
    n.add(G.torus(r - 0.02, 0.012, 4, 26, Math.PI), '#fff6e2', { at: [x, v + 0.17, z + 0.15], rot: [Math.PI / 2, 0, 0], scale: [1, 0.78, 1] });
    for (let i = -4; i < 5; i++) {
      const a = i * 0.3;
      if (Math.abs(i) > 1) n.add(G.ico(0.04, 0), i % 2 ? '#5a9440' : '#d86a7c', { at: [x + (r - 0.06) * Math.sin(a), v + 0.18, z + 0.15 + (r - 0.06) * 0.78 * Math.cos(a)], to: '#a9cc62' });
    }
  }
  for (let i = 0; i < 9; i++) box(n, '#f1e6cc', x, 2.64 + i * 0.047, z + 0.98 - i * 0.052, 0.26, 0.05, 0.07, '#fffaf0');
  for (const s of [-1, 1]) rod(n, [x + s * 0.15, 2.78, z + 0.98], [x + s * 0.15, 3.17, z + 0.54], 0.008, '#e8edf0');
  virgin(b, n, x, 3.06, z);
  // the chapel with its cross
  const c = [x - 0.78, 2.72, z + 0.16];
  clad(b, 'plaster', G.box(0.34, 0.3, 0.32, { base: true }), '#efe2c8', { at: c, to: '#fffaf0' });
  clad(b, 'tile', G.prism(0.42, 0.17, 0.38), '#a8543c', { at: [c[0], c[1] + 0.3, c[2]], to: '#d98a66' });
  opening(n, c[0], c[1] + 0.01, c[2] + 0.16, 0.085, 0.19, { frame: '#fffaf0', dark: '#5a3420', to: '#8c5a34', key: false });
  n.add(G.cyl(0.028, 0.028, 0.01, 10), '#31506e', { at: [c[0], c[1] + 0.32, c[2] + 0.193], rot: [Math.PI / 2, 0, 0] });
  box(n, '#fffaf0', c[0], c[1] + 0.52, c[2] + 0.1, 0.09, 0.12, 0.07);
  cross(n, c[0], c[1] + 0.57, c[2] + 0.1, 0.9, '#f4f4f0');
  for (let i = 0; i < 7; i++) folk(n, x - 0.5 + i * 0.15 + rand() * 0.1, 3.06, z + 0.44 + rand() * 0.16, rand, undefined, 0.72);
  for (let i = 0; i < 5; i++) folk(n, x + (i - 2) * 0.33 + 0.06, 2.92, z + 0.68, rand, undefined, 0.72);
  return [[3.22, 0.98], [2.86, 0.72], [0.95, 0.62]].map(([u, h]) => mast(n, u, height(u, -6.75) - 0.03, -6.75, h));
}
