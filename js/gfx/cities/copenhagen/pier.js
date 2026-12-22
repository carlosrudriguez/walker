/**
 * The outer harbour east of the quay: the mole with its striped lighthouse, old
 * warehouses with hoists, a yellow quay crane, the channel buoys and the wind
 * turbines out in the Sound, whose rotors turn. Positions are in skyline
 * coordinates. Uses kit.js, ./parts.js, ./land.js and ../shared/.
 */
import { THREE, Bake, G, MAT } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { clad } from '../shared/skins.js';
import { box } from '../shared/streets.js';
import { FINE, PAL, TAU, arched, gilt, rod, sash } from './parts.js';
import { bollard, sea } from './land.js';

const MOLE = { x0: 23.35, x1: 48, z0: -8.2, z1: -5.6, y: 0.34 };

function lighthouse(b) {
  b.add(G.cyl(0.36, 0.4, 0.09, 16, { base: true }), '#8c857a', { to: PAL.graniteLight });
  const R = (y) => 0.21 - 0.065 * ((y - 0.09) / 1.25);
  ['#f0e8da', '#c5283a', '#f0e8da', '#c5283a', '#f0e8da'].forEach((c, i) => {
    const [y0, y1] = [0.09 + i * 0.25, 0.34 + i * 0.25];
    b.add(G.cyl(R(y1), R(y0), 0.25, 18, { base: true, open: true }), c, { at: [0, y0, 0], to: mix(c, '#ffffff', 0.12) });
  });
  arched(b, 0, 0.1, 0.13, 0.24, { z: 0.2, frame: '#5c3c26', bars: 0, low: '#7c5030', high: '#b98652' });
  for (const [y, a] of [[0.55, 0.3], [0.85, -0.2], [1.1, 0.2]]) b.sub({ rot: [0, a, 0] }, (p) => sash(p, 0, y, 0.05, 0.09, { z: R(y) + 0.001, cols: 2, rows: 2, edge: 0.012 }));
  // the gallery, the lantern and its copper cap
  b.add(G.cyl(0.24, 0.17, 0.05, 18, { base: true }), PAL.iron, { at: [0, 1.33, 0], to: PAL.ironLight });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    rod(b, [Math.sin(a) * 0.225, 1.38, Math.cos(a) * 0.225], [Math.sin(a) * 0.225, 1.49, Math.cos(a) * 0.225], 0.006, '#fffaf0', { seg: 3, mat: 'fine' });
  }
  b.add(G.torus(0.225, 0.008, 4, 20), '#fffaf0', { at: [0, 1.49, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.1, 0.11, 0.2, 10, { base: true }), '#ffe9a8', { at: [0, 1.38, 0], to: '#fffbe0', mat: 'glow' });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    rod(b, [Math.sin(a) * 0.112, 1.38, Math.cos(a) * 0.112], [Math.sin(a) * 0.105, 1.58, Math.cos(a) * 0.105], 0.007, PAL.iron, { seg: 3 });
  }
  b.add(G.lathe([[0.15, 1.57], [0.13, 1.62], [0.07, 1.7], [0.02, 1.75]], 12), PAL.copper, { to: PAL.copperLight });
  gilt(b, G.sphere(0.026, 7, 5), [0, 1.77, 0]);
  rod(b, [0, 1.78, 0], [0, 1.92, 0], 0.005, PAL.gold, { seg: 3 });
}

/** A warehouse standing gable end to the water, w wide. */
function warehouse(b, w, floors, low, high) {
  const fh = 0.3,
    h = floors * fh,
    rise = w * 0.5,
    d = 1.5;
  clad(b, 'brick', G.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + rise], [-w / 2, h]], d), low, { at: [0, 0, -d / 2], to: high });
  for (const e of [-1, 1]) clad(b, 'tile', G.box(Math.hypot(w / 2, rise) + 0.05, 0.04, d + 0.06), PAL.tile, { at: [(e * w) / 4, h + rise / 2 + 0.02, -d / 2 + 0.02], rot: [0, 0, -e * Math.atan2(rise, w / 2)], to: PAL.tileLight });
  for (let f = 0; f <= floors; f++) {
    const y = (f + 0.5) * fh,
      top = f === floors;
    // loading doors up the middle, small arched windows either side
    b.add(pane(0.16, 0.2), '#3f5a4c', { at: [0, y, 0.006], to: '#6c8c78', ...FINE });
    b.add(pane(0.008, 0.2), '#20302a', { at: [0, y, 0.01], ...FINE });
    if (!top) for (let i = 1; i <= Math.floor((w / 2 - 0.1) / 0.2); i++) for (const e of [-1, 1]) arched(b, e * i * 0.2, y - 0.09, 0.085, 0.17, { frame: PAL.sandLight, edge: 0.014, bars: 1 });
  }
  box(b, '#5c4632', 0, h + rise * 0.72, 0.1, 0.03, 0.03, 0.24, '#94744e');
  rod(b, [0, h + rise * 0.72, 0.2], [0, h * 0.6, 0.2], 0.004, '#2a2a2c', { seg: 3, mat: 'fine' });
  box(b, '#a87c4c', 0, h * 0.6 - 0.05, 0.2, 0.09, 0.08, 0.08, '#d8b078');
}

function crane(b) {
  const Y = '#d8a01c',
    L = '#ffd850';
  for (const x of [-0.24, 0.24]) for (const z of [-0.18, 0.18]) rod(b, [x, 0, z], [x * 0.5, 0.95, z * 0.5], 0.022, Y, { to: L, seg: 4 });
  for (const y of [0.3, 0.62]) for (const z of [-1, 1]) rod(b, [-0.24 + y * 0.11, y, z * (0.18 - y * 0.09)], [0.24 - y * 0.11, y + 0.1, z * (0.18 - y * 0.09)], 0.012, Y, { to: L, seg: 3 });
  box(b, Y, 0, 1.05, 0, 0.34, 0.22, 0.26, L);
  box(b, '#24303c', 0.08, 1.07, 0.133, 0.14, 0.1, 0.01, '#9cb8d0', 'fine');
  for (const z of [-0.05, 0.05]) rod(b, [-0.05, 1.14, z], [-1.0, 2.0, z * 0.3], 0.013, Y, { to: L, seg: 4 });
  for (let i = 0; i < 8; i++) rod(b, [-0.05 - i * 0.119, 1.14 + i * 0.1075, 0.05], [-0.11 - i * 0.119, 1.2 + i * 0.1075, -0.05], 0.007, Y, { to: L, seg: 3 });
  rod(b, [0.12, 1.16, 0], [0.02, 1.62, 0], 0.014, Y, { to: L, seg: 4 });
  rod(b, [0.02, 1.62, 0], [-1.0, 2.0, 0], 0.005, '#2a2a2c', { seg: 3 });
  rod(b, [-1.0, 2.0, 0], [-1.0, 0.95, 0], 0.005, '#2a2a2c', { seg: 3 });
  box(b, '#3a3e42', -1.0, 0.92, 0, 0.05, 0.07, 0.04);
}

export function buoy(b, x, y, z, tone, s = 1) {
  b.sub({ at: [x, y, z], scale: s, rot: [0, 0, 0.06] }, (p) => {
    p.add(G.lathe([[0.075, -0.01], [0.08, 0.03], [0.045, 0.11], [0.02, 0.13]], 10), mix(tone, '#000000', 0.15), { to: mix(tone, '#ffffff', 0.25) });
    for (const a of [0, 2.1, 4.2]) rod(p, [Math.sin(a) * 0.045, 0.1, Math.cos(a) * 0.045], [Math.sin(a) * 0.014, 0.26, Math.cos(a) * 0.014], 0.006, tone, { seg: 3 });
    p.add(G.sphere(0.026, 7, 5), '#fff4c2', { at: [0, 0.285, 0], mat: 'glow' });
    p.add(pane(0.2, 0.05), '#16405c', { at: [0.02, 0.004, 0.03], rot: [-Math.PI / 2, 0, 0], ...FINE });
  });
}

export function pier(b) {
  const { x0, x1, z0, z1, y } = MOLE,
    x = (x0 + x1) / 2;
  clad(b, 'stone', G.box(x1 - x0, y, z1 - z0, { base: true }), '#8c8a80', { at: [x, 0, (z0 + z1) / 2], to: '#d8d1c2' });
  box(b, PAL.granite, x, y, z1 - 0.08, x1 - x0 + 0.06, 0.05, 0.24, PAL.graniteLight);
  b.add(pane(x1 - x0, 0.08), '#38453c', { at: [x, 0.04, z1 + 0.006], to: '#6c7462', ...FINE });
  // a tail of rough stones at the mole's head
  for (let i = 0; i < 12; i++) b.add(G.ico(0.12 + (i % 4) * 0.03, 0), '#7c766a', { at: [x0 - 0.12 + ((i * 7) % 5) * 0.1, 0.03 + (i % 3) * 0.05, z1 - 0.1 + ((i * 5) % 4) * 0.09], rot: [i, i * 2, 0], to: '#c8c1b2', mat: 'flat' });
  b.sub({ at: [x0 + 0.62, y, z1 - 0.55], scale: 1.08 }, lighthouse);
  for (let i = 0; i < 12; i++) bollard(b, x0 + 1.4 + i * 0.95, y + 0.02, z1 - 0.1);
  b.sub({ at: [x0 + 2.75, y, z1 - 0.62] }, crane);
  let u = x0 + 3.5;
  [[1.25, 3, '#8c4630', '#c98a68'], [1.05, 3, '#a87c34', '#e8c47c'], [1.35, 4, '#8a4a38', '#c48470'], [1.1, 3, '#9c9484', '#e4dccb'], [1.3, 3, '#8c4630', '#c98a68'], [1.2, 4, '#a87c34', '#e8c47c'], [1.3, 3, '#8a4a38', '#c48470']].forEach(([w, f, low, high]) => {
    b.sub({ at: [u + w / 2, y, z1 - 0.85] }, (p) => warehouse(p, w, f, low, high));
    u += w + 0.03;
  });
}

/** Turbines in the Sound: towers go into the Bake, the rotors are returned. */
export function turbines(b) {
  const list = [];
  for (let i = 0; i < 6; i++) {
    const [x, z] = [26.55 + i * 0.98, -14.2 - (i % 2) * 1.6 - i * 0.18],
      s = 1.22 - i * 0.05,
      y = sea(z),
      yaw = -0.42;
    b.sub({ at: [x, y, z], scale: s }, (p) => {
      p.add(G.cyl(0.085, 0.1, 0.1, 10, { base: true }), '#8e949a', { at: [0, -0.03, 0] });
      p.add(G.cyl(0.06, 0.065, 0.22, 10, { base: true }), '#e0a81c', { at: [0, 0.06, 0], to: '#ffd850' });
      p.add(G.cyl(0.1, 0.1, 0.02, 10, { base: true }), '#e0a81c', { at: [0, 0.28, 0] });
      p.add(G.torus(0.098, 0.006, 4, 12), '#ffd850', { at: [0, 0.36, 0], rot: [Math.PI / 2, 0, 0] });
      p.add(G.cyl(0.026, 0.052, 1.78, 12, { base: true }), '#ccd4dc', { at: [0, 0.29, 0], to: '#ffffff' });
      p.sub({ at: [0, 2.07, 0], rot: [0, yaw, 0] }, (n) => {
        n.add(G.rbox(0.09, 0.085, 0.28, 0.035), '#e4e9ee', { at: [0, 0, -0.03], to: '#ffffff' });
        n.add(G.sphere(0.012, 5, 4), '#d6303a', { at: [0, 0.055, -0.1], ...FINE });
      });
    });
    list.push({ at: new THREE.Vector3(x + Math.sin(yaw) * 0.135 * s, y + 2.07 * s, z + Math.cos(yaw) * 0.135 * s), size: new THREE.Vector3(s, s, s), yaw, speed: 0.75 + (i % 3) * 0.09, phase: i * 1.3 });
  }
  const r = new Bake();
  r.add(G.sphere(0.05, 9, 7), '#f4f6f8', { scale: [1, 1, 1.25] });
  for (let k = 0; k < 3; k++) {
    const g = G.lathe([[0.02, 0], [0.042, 0.1], [0.032, 0.3], [0.02, 0.55], [0.004, 0.8]], 5);
    g.scale(1, 1, 0.3);
    g.rotateY(0.25);
    g.translate(0, 0.02, 0);
    g.rotateZ((k / 3) * TAU);
    r.add(g, '#ffffff');
  }
  const object = new THREE.InstancedMesh(r.build().children[0].geometry, MAT.matte, list.length),
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, 'YXZ');
  object.frustumCulled = false;
  const update = (t) => {
    list.forEach((o, i) => object.setMatrixAt(i, m.compose(o.at, q.setFromEuler(e.set(0, o.yaw, (t * o.speed + o.phase) % TAU)), o.size)));
    object.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { object, update };
}
