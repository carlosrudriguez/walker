/**
 * The club in an old brick works: a gabled hall with a great arched window,
 * corbelled brickwork and piers, a pink neon door, and a two-storey wing under
 * a sheet roof. The hall's front stands on z = 0, centred on its door. The
 * dancing equaliser is a separate mesh. Uses ./shapes.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { box } from '../shared/streets.js';
import { archPane, pane } from '../shared/shapes.js';
import { SLATE, SLATE_LIGHT, ZINC, window_, sheet } from './shapes.js';

const BRICK = '#66494c',
  BRICK_LIGHT = '#8d6a66',
  DEEP = '#4a363f',
  EDGE = '#a98078',
  STEEL = '#9fb4d8';
const NEON = '#ff3fe0',
  NEON_LIGHT = '#ffc4fb';
const HALL = { w: 2.86, eaves: 2.2, ridge: 2.98, d: 3.4 },
  WING = { x: 2.86, w: 2.86, h: 2.36, d: 2.4, z: -0.12 };
const ARCH = { r: 0.62, y: 1.12 };

function courses(b, x, z, w, y0, y1) {
  for (let y = y0 + 0.07; y < y1; y += 0.07) b.add(pane(w, 0.007), DEEP, { at: [x, y, z] });
}

function pier(b, x, y, z, w, h, d) {
  box(b, BRICK, x, y + h / 2, z, w, h, d, BRICK_LIGHT);
  box(b, EDGE, x, y + h, z, w + 0.06, 0.05, d + 0.06);
  box(b, DEEP, x, y + h - 0.07, z, w + 0.03, 0.03, d + 0.03);
  b.add(G.pyramid(w + 0.02, 0.09, d + 0.02), ZINC, { at: [x, y + h + 0.025, z], to: STEEL });
}

// Little stepped arches following a sloping or level cornice.
function corbels(b, x0, y0, x1, y1, z, n) {
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n,
      x = x0 + (x1 - x0) * k,
      y = y0 + (y1 - y0) * k;
    box(b, BRICK_LIGHT, x, y - 0.06, z + 0.02, 0.045, 0.12, 0.05, EDGE);
    box(b, BRICK_LIGHT, x, y - 0.13, z + 0.012, 0.028, 0.05, 0.035);
    b.add(pane(0.04, 0.075), '#3c1f2c', { at: [x + (0.5 * (x1 - x0)) / n, y - 0.075, z + 0.004] });
  }
}

function gable(b, { w, eaves, ridge, d, z }) {
  const half = w / 2;
  b.add(G.extrude([[-half, 0], [half, 0], [half, eaves], [0, ridge], [-half, eaves]], d), BRICK, { at: [0, 0, z - d / 2], to: BRICK_LIGHT });
  const slant = Math.atan2(ridge - eaves, half),
    long = Math.hypot(half, ridge - eaves);
  for (const s of [-1, 1]) {
    b.add(G.box(long, 0.06, d + 0.08), EDGE, { at: [(s * half) / 2, (eaves + ridge) / 2 + 0.02, z - d / 2], rot: [0, 0, -s * slant] });
    b.add(G.box(long, 0.016, d + 0.1), '#d9d3ea', { at: [(s * half) / 2, (eaves + ridge) / 2 + 0.058, z - d / 2], rot: [0, 0, -s * slant] });
  }
}

function hall(b) {
  const { w, eaves, ridge, d } = HALL,
    half = w / 2;
  box(b, BRICK, 0, eaves / 2, -d / 2 - 0.1, w - 0.04, eaves, d, BRICK_LIGHT);
  gable(b, { w, eaves, ridge, d: 0.24, z: 0 });
  courses(b, 0, 0.003, w, 0.2, eaves);
  for (let i = 1; i < 9; i++) b.add(pane(w * (1 - i / 10), 0.007), DEEP, { at: [0, eaves + (i * (ridge - eaves)) / 10, 0.003] });
  // sheet roof between the front gable and the taller one behind
  for (const s of [-1, 1]) {
    const eave = [s * (half + 0.04), eaves - 0.02],
      near = s > 0 ? -0.1 : -d,
      far = s > 0 ? -d : -0.1; // each side wound to face outwards
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...eave, near, ...eave, far, 0, ridge - 0.02, far, ...eave, near, 0, ridge - 0.02, far, 0, ridge - 0.02, near], 3));
    b.add(g, '#5673a6', { to: '#8fabd6' });
    for (let i = 0; i < 7; i++) b.add(G.tube([[eave[0], eaves, -0.4 - i * 0.24], [0, ridge, -0.4 - i * 0.24]], 0.009, 1, 4), STEEL);
  }
  gable(b, { w: w + 0.12, eaves: eaves + 0.42, ridge: ridge + 0.58, d: 0.2, z: -1.95 });
  for (const s of [-1, 1]) {
    corbels(b, s * (half - 0.02), eaves + 0.36, s * 0.22, ridge + 0.44, -1.95, 12);
    pier(b, s * (half + 0.02), 0, -1.98, 0.24, eaves + 0.62, 0.26);
    // front corners
    pier(b, s * (half - 0.09), 0, 0.03, 0.24, eaves + 0.16, 0.24);
    corbels(b, s * (half - 0.3), eaves - 0.02, s * 0.26, ridge - 0.34, 0, 9);
    window_(b, s * 0.94, 1.14, 0.002, 0.22, 0.5, { arch: true, lit: false, surround: EDGE, rows: 3 });
    window_(b, s * 0.94, 0.42, 0.002, 0.22, 0.3, { surround: BRICK_LIGHT, rows: 2 });
    box(b, EDGE, s * 0.94, 1.0, 0.012, 0.5, 0.025, 0.03);
  }
  pier(b, 0, ridge - 0.36, 0.03, 0.34, 0.6, 0.24);
  pier(b, 0, ridge + 0.2, -1.98, 0.26, 0.66, 0.26);
  b.add(G.cyl(0.03, 0.03, 0.05, 10), EDGE, { at: [0, ridge + 0.02, 0.15], rot: [Math.PI / 2, 0, 0] });
  // the long side wall, seen at an angle
  for (let i = 0; i < 5; i++) {
    for (const [y, h] of [[0.4, 0.42], [1.2, 0.6]]) box(b, '#33203a', -half + 0.012, y + h / 2, -0.55 - i * 0.4, 0.03, h, 0.17);
    box(b, BRICK, -half + 0.01, eaves / 2, -0.35 - i * 0.4, 0.06, eaves, 0.07, BRICK_LIGHT);
  }
  box(b, DEEP, 0, 0.1, 0.02, w + 0.04, 0.2, 0.12, BRICK);
}

function neonDoor(b) {
  const { r, y } = ARCH;
  // brick arch around the great window
  const ring = [];
  for (let i = 0; i <= 24; i++) ring.push([(r + 0.13) * Math.cos((i / 24) * Math.PI), (r + 0.13) * Math.sin((i / 24) * Math.PI)]);
  for (let i = 24; i >= 0; i--) ring.push([r * Math.cos((i / 24) * Math.PI), r * Math.sin((i / 24) * Math.PI)]);
  b.add(G.extrude(ring, 0.1), BRICK_LIGHT, { at: [0, y + 0.3, 0.02], to: EDGE });
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    b.add(pane(0.008, 0.12), DEEP, { at: [(r + 0.065) * Math.cos(a), y + 0.3 + (r + 0.065) * Math.sin(a), 0.073], rot: [0, 0, a - Math.PI / 2] });
  }
  for (const s of [-1, 1]) box(b, BRICK_LIGHT, s * (r + 0.065), (y + 0.3) / 2, 0.02, 0.13, y + 0.3, 0.1, EDGE);
  b.add(archPane(r * 2, r + 0.3), '#5a1d72', { at: [0, y, 0.01], to: '#24123f', mat: 'glow' });
  for (const x of [-0.31, 0, 0.31]) b.add(pane(0.014, r + 0.24), '#1d1230', { at: [x, y + (r + 0.24) / 2, 0.016] });
  b.add(pane(r * 2, 0.014), '#1d1230', { at: [0, y + 0.32, 0.016] });
  box(b, EDGE, 0, y - 0.02, 0.05, r * 2 + 0.28, 0.05, 0.14);
  // the doorway: dark, with violet light on the floor inside
  b.add(pane(r * 2 - 0.04, 0.94), '#7a1f8c', { at: [0, 0.5, 0.012], to: '#1c1030', mat: 'glow' });
  for (const s of [-1, 1]) b.add(pane(0.4, 0.8), '#4a1660', { at: [s * 0.22, 0.44, 0.016], to: '#150c26', mat: 'glow' });
  b.add(pane(0.012, 0.82), '#c23ad0', { at: [0, 0.45, 0.02], mat: 'glow' });
  for (const [x, v, w, h] of [[-0.6, 0.5, 0.045, 0.94], [0.6, 0.5, 0.045, 0.94], [0, 0.95, 1.245, 0.045]]) {
    box(b, NEON, x, v, 0.075, w, h, 0.04, null, 'glow');
    box(b, NEON_LIGHT, x, v, 0.1, w > 1 ? w - 0.03 : 0.016, h > 0.5 ? h - 0.03 : 0.016, 0.01, null, 'glow');
  }
  // the pink step in front
  box(b, '#7c2a86', 0, 0.03, 0.2, 1.35, 0.06, 0.36, '#c23ac4');
  b.add(G.box(1.3, 0.008, 0.33), '#e64fdd', { at: [0, 0.064, 0.2], mat: 'glow' });
}

function wing(b) {
  const { x, w, h, d, z } = WING;
  b.sub({ at: [x, 0, z] }, (p) => {
    box(p, BRICK, 0, h / 2, -d / 2, w, h, d, BRICK_LIGHT);
    courses(p, 0, 0.003, w, 0.2, h - 0.16);
    box(p, DEEP, 0, 0.1, 0, w + 0.02, 0.2, 0.08, BRICK);
    corbels(p, -w / 2 + 0.06, h - 0.02, w / 2 - 0.06, h - 0.02, 0, 26);
    box(p, EDGE, 0, h + 0.01, -0.02, w + 0.06, 0.05, 0.2);
    for (const u of [0.02, w / 2 - 0.08]) pier(p, u, 0, 0.02, 0.2, u > 1 ? h + 0.2 : h - 0.02, 0.16);
    for (const s of [-1, 1]) {
      const c = s * 0.68 - 0.02;
      box(p, EDGE, c, 1.2, 0.02, 0.88, 0.04, 0.07);
      box(p, EDGE, c, 1.86, 0.02, 0.88, 0.05, 0.07);
      for (const e of [-0.28, 0, 0.28]) window_(p, c + e, 1.23, 0.004, 0.22, 0.58, { surround: null, sill: false, rows: 3, cols: 2 });
      b.add(pane(0.7, 0.012), EDGE, { at: [x + c, 0.98, z + 0.006] });
      p.add(archPane(0.52, 0.74), EDGE, { at: [c, 0.2, 0.005] });
      window_(p, c, 0.2, 0.004, 0.44, 0.7, { arch: true, surround: null, sill: false, lit: false, cols: 4, rows: 3 });
      window_(p, c + 0.1, 0.24, 0.02, 0.18, 0.36, { surround: null, sill: false, rows: 1, lit: s > 0 });
    }
    // sheet roof rising to a second storey set back from the street
    sheet(p, [-w / 2 - 0.02, w / 2 - 0.1], [h + 0.05, 0.02], [-w / 2 - 0.02, w / 2 - 0.1], [h + 0.38, -1.1], '#48659a', '#7f9bca', 11);
    box(p, '#8d6c7c', 0.3, h + 0.62, -1.75, 1.95, 0.75, 1.3, '#b08e98');
    box(p, SLATE, 0.3, h + 1.02, -1.72, 2.08, 0.06, 1.44, SLATE_LIGHT);
    for (const u of [-0.32, 0.3, 0.92]) window_(p, u, h + 0.4, -1.096, 0.36, 0.44, { cols: 3, rows: 2, surround: EDGE });
    box(p, '#4c4a72', -1.05, h + 0.52, -1.5, 0.8, 0.5, 0.9, '#6d6a98');
    box(p, SLATE, -1.05, h + 0.79, -1.5, 0.88, 0.05, 0.98, SLATE_LIGHT);
    window_(p, -0.88, h + 0.45, -1.046, 0.18, 0.2, { rows: 1, surround: null, sill: false });
    for (const u of [-0.35, 0.55]) box(p, DEEP, u, h + 1.14, -1.6, 0.1, 0.22, 0.12);
  });
}

export function club(b) {
  hall(b);
  neonDoor(b);
  wing(b);
}

// Seven bars dancing in the arched window, in the club's own frame.
const BARS = [0.17, 0.3, 0.43, 0.66, 0.5, 0.31, 0.17];
export function equaliser() {
  const mesh = new THREE.InstancedMesh(G.box(0.062, 1, 0.03, { base: true }), new THREE.MeshBasicMaterial({ color: '#ffa8f6', toneMapped: false }), BARS.length);
  const mark = new THREE.Object3D();
  mesh.name = 'equaliser';
  mesh.frustumCulled = false;
  mesh.userData.update = (t) => {
    BARS.forEach((h, i) => {
      mark.position.set((i - 3) * 0.135, ARCH.y + 0.07, 0.045);
      mark.scale.set(1, h * (0.55 + 0.6 * Math.abs(Math.sin(t * 3.1 + i * 1.3) * Math.cos(t * 1.7 + i * 2.1))), 1);
      mark.updateMatrix();
      mesh.setMatrixAt(i, mark.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.update(0);
  return mesh;
}
