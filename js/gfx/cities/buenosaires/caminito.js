/**
 * Caminito in La Boca: tenements of corrugated iron, every storey, board and
 * shutter in another colour of ship's paint. One house is listed in HOUSES as
 * its storeys; the builder hangs doors, windows, balconies, washing, pipes and
 * tin roofs on them. The row stands on z = 0 and starts at x = 0. The lane in
 * front is in ./lane.js. Uses kit.js, ./rods.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { bud, rod } from './rods.js';

export const PAINT = { yellow: '#f8c020', blue: '#1f74c8', red: '#dc3830', green: '#24a05c', orange: '#f07c24', cream: '#fff2d4', rose: '#ec5c94', sky: '#4cb4e0', violet: '#8458b8' };
const P = PAINT,
  WOOD = '#5c4438';

const HOUSES = [
  {
    w: 1.12, z: 0, roof: '#b86a48', pipe: 1, side: true,
    floors: [
      { h: 0.82, c: P.yellow, frame: P.blue, shut: P.red, door: -0.27, leaf: P.green, win: [0.25] },
      { h: 0.8, c: P.blue, frame: P.cream, shut: P.yellow, balcony: [0, 0.86], rail: P.yellow },
    ],
  },
  {
    w: 1.16, z: -0.12, roof: '#a0acb4', pipe: -1,
    floors: [
      { h: 0.84, c: P.red, frame: P.cream, shut: P.green, door: 0.3, leaf: P.blue, win: [-0.25] },
      { h: 0.78, c: P.green, frame: P.cream, shut: P.red, win: [-0.29, 0.29], washing: true },
      { h: 0.62, c: P.yellow, frame: P.blue, shut: P.blue, win: [0], sill: 0.18 },
    ],
  },
  {
    w: 1.14, z: 0.06, roof: '#c0503c',
    floors: [
      { h: 0.8, c: P.blue, c2: P.orange, split: 0.52, frame: P.cream, shut: P.yellow, door: -0.28, leaf: P.red, win: [0.27] },
      { h: 0.8, c: P.orange, frame: P.blue, shut: P.green, balcony: [0.02, 0.86], rail: P.sky, singer: true },
    ],
  },
  {
    w: 1.18, z: -0.08, roof: '#94a4b0', pipe: 1,
    floors: [
      { h: 0.86, c: P.green, frame: P.yellow, shut: P.red, door: 0.3, leaf: P.yellow, win: [-0.25] },
      { h: 0.82, c: P.yellow, c2: P.rose, split: 0.5, frame: P.cream, shut: P.blue, win: [-0.29, 0.29] },
    ],
  },
];

// Corrugated iron standing on y = 0, facing +z, its ribs `pitch` apart.
function tin(w, h, pitch = 0.05, amp = 0.011) {
  const n = Math.max(4, Math.round((w / pitch) * 2)),
    pos = [];
  const at = (i) => [(i / n - 0.5) * w, i % 2 ? amp : -amp];
  for (let i = 0; i < n; i++) {
    const [[x0, z0], [x1, z1]] = [at(i), at(i + 1)];
    pos.push(x0, 0, z0, x1, 0, z1, x1, h, z1, x0, 0, z0, x1, h, z1, x0, h, z0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function glass(b, x, y, z, w, h, frame) {
  box(b, frame, x, y + h / 2, z + 0.02, w, h, 0.05, mix(frame, '#ffffff', 0.2));
  b.add(pane(w - 0.05, h - 0.05), '#26384c', { at: [x, y + h / 2, z + 0.047], to: '#8cb4d0' });
  b.add(pane(w * 0.3, h * 0.72), '#f4e8d8', { at: [x - w * 0.24, y + h * 0.55, z + 0.049] });
  b.add(pane(0.014, h - 0.04), frame, { at: [x, y + h / 2, z + 0.052] });
  for (const k of [0.34, 0.66]) b.add(pane(w - 0.04, 0.011), frame, { at: [x, y + h * k, z + 0.052] });
}

// Louvred shutters standing open on both sides.
function shutters(b, x, y, z, w, h, c) {
  for (const e of [-1, 1])
    b.sub({ at: [x + e * (w / 2 + 0.05), y, z + 0.035], rot: [0, -e * 0.42, 0] }, (p) => {
      box(p, c, 0, h / 2, 0, 0.1, h, 0.016, mix(c, '#ffffff', 0.16));
      for (let i = 0; i < 6; i++) p.add(pane(0.07, 0.01), mix(c, '#141820', 0.4), { at: [0, ((i + 0.7) / 6.4) * h, 0.0095] });
    });
}

function window(b, x, y, z, h, f, rand) {
  const w = 0.21;
  glass(b, x, y, z, w, h, f.frame);
  shutters(b, x, y, z, w, h, f.shut);
  box(b, f.frame, x, y - 0.012, z + 0.045, w + 0.07, 0.026, 0.085);
  box(b, f.shut, x, y + h + 0.018, z + 0.035, w + 0.05, 0.03, 0.06);
  // a flower box under every other window
  if (rand() < 0.6) {
    box(b, WOOD, x, y - 0.045, z + 0.075, w + 0.02, 0.06, 0.07, '#a0704c');
    pots(b, x, y - 0.01, z + 0.08, w, rand);
  }
}
function pots(b, x, y, z, w, rand) {
  for (let i = 0; i < 6; i++) {
    const u = x + ((i + 0.5) / 6 - 0.5) * w;
    b.add(bud(0.026), '#348a40', { at: [u, y + 0.012, z], rot: [i, 0, i], to: '#84c454' });
    b.add(bud(0.017), ['#f4384c', '#ff7ca0', '#ffd040'][Math.floor(rand() * 3)], { at: [u + 0.01, y + 0.036, z + 0.012] });
  }
}

function balcony(b, x, y, z, w, f, rand) {
  const d = 0.22,
    c = f.rail;
  box(b, WOOD, x, y, z + d / 2, w, 0.032, d, '#94704c');
  for (const e of [-1, 0, 1]) b.add(G.extrude([[0, 0], [d * 0.85, 0], [0, -0.12]], 0.024), f.frame, { at: [x + e * (w / 2 - 0.05), y - 0.016, z], rot: [0, -Math.PI / 2, 0] });
  for (const [v, t] of [[0.2, 0.02], [0.05, 0.012]]) {
    box(b, c, x, y + v, z + d - 0.01, w, t, 0.018);
    for (const e of [-1, 1]) box(b, c, x + e * (w / 2 - 0.01), y + v, z + d / 2, 0.016, t, d);
  }
  const n = Math.round(w / 0.05);
  for (let i = 0; i <= n; i++) box(b, c, x + (i / n - 0.5) * (w - 0.02), y + 0.11, z + d - 0.01, i % 4 ? 0.01 : 0.02, 0.19, 0.012);
  for (let i = 0; i < n; i += 2) b.add(pane(0.022, 0.022), c, { at: [x + ((i + 0.5) / n - 0.5) * (w - 0.02), y + 0.13, z + d], rot: [0, 0, Math.PI / 4] });
  // French window behind it
  glass(b, x, y + 0.016, z, 0.24, 0.5, f.frame);
  shutters(b, x, y + 0.016, z, 0.24, 0.5, f.shut);
  box(b, f.shut, x, y + 0.54, z + 0.035, 0.3, 0.03, 0.06);
  for (const e of [-1, 1]) {
    b.add(G.cyl(0.032, 0.024, 0.05, 7, { base: true }), '#b8583c', { at: [x + e * (w / 2 - 0.1), y + 0.016, z + 0.15] });
    pots(b, x + e * (w / 2 - 0.1), y + 0.09, z + 0.15, 0.1, rand);
  }
}

// The plaster tango singer who leans on the rail and waves his hat.
function singer(b, x, y, z) {
  b.add(G.cyl(0.036, 0.03, 0.17, 7, { base: true }), '#22262e', { at: [x, y + 0.12, z] });
  b.add(pane(0.022, 0.09), '#fffaf0', { at: [x, y + 0.24, z + 0.037] });
  b.add(pane(0.012, 0.05), '#d8303c', { at: [x, y + 0.245, z + 0.039] });
  b.add(G.sphere(0.034, 9, 7), '#eebc94', { at: [x, y + 0.335, z] });
  b.add(G.dome(0.036, 8, 4), '#1c1614', { at: [x, y + 0.343, z - 0.004] });
  rod(b, [x - 0.04, y + 0.27, z], [x - 0.13, y + 0.36, z + 0.05], 0.014, 0.011, '#22262e');
  rod(b, [x + 0.04, y + 0.27, z], [x + 0.08, y + 0.21, z + 0.07], 0.014, 0.011, '#22262e');
  b.add(G.sphere(0.014, 6, 5), '#eebc94', { at: [x - 0.135, y + 0.37, z + 0.052] });
  b.add(G.cyl(0.042, 0.042, 0.008, 10), '#3c4048', { at: [x - 0.145, y + 0.395, z + 0.055], rot: [0.5, 0, 0.6] });
}

// Shirts and sheets drying on a line below the windows.
function washing(b, x, y, z, w) {
  b.add(G.tube([[x - w / 2, y, z], [x, y - 0.03, z], [x + w / 2, y, z]], 0.004, 8, 3), '#4c4440');
  [['#ffffff', 0.1, 0.12], [P.sky, 0.07, 0.1], [P.rose, 0.075, 0.09], ['#fff4d0', 0.11, 0.13], [P.red, 0.05, 0.1], ['#ffffff', 0.09, 0.1]].forEach(([c, u, v], i) => {
    const px = x + ((i + 0.5) / 6 - 0.5) * w;
    b.add(pane(u, v), mix(c, '#5c6478', 0.12), { at: [px, y - 0.025 - v / 2, z + 0.004], to: c });
    if (i % 2) for (const e of [-1, 1]) b.add(pane(0.03, 0.03), c, { at: [px + e * (u / 2 + 0.008), y - 0.045, z + 0.004], rot: [0, 0, e * 0.5] });
  });
}

function house(b, x, o, rand) {
  const { w, z } = o,
    d = 1.0;
  let y = 0;
  o.floors.forEach((f, i) => {
    const h = f.h,
      dim = (c) => mix(c, '#2c2834', 0.24);
    b.add(G.box(w - 0.03, h, d), dim(f.c), { at: [x, y + h / 2, z - d / 2 - 0.02], to: f.c });
    const k = f.c2 ? f.split : 1;
    b.add(tin(w * k, h), dim(f.c), { at: [x - (w * (1 - k)) / 2, y, z], to: mix(f.c, '#ffffff', 0.08) });
    if (f.c2) b.add(tin(w * (1 - k), h), dim(f.c2), { at: [x + (w * k) / 2, y, z], to: mix(f.c2, '#ffffff', 0.08) });
    // rust and patches of another paint, where sheets were replaced
    for (let q = 0; q < 2; q++) {
      const u = 0.16 + rand() * 0.12;
      b.add(tin(u, 0.12 + rand() * 0.1), mix(f.c, [P.cream, '#8c5038', P.sky][Math.floor(rand() * 3)], 0.34), { at: [x + (rand() - 0.5) * (w - 0.3), y + rand() * (h - 0.25), z + 0.005] });
    }
    b.add(pane(w, 0.008), dim(f.c), { at: [x, y + h * 0.5, z + 0.013] });
    for (const e of [-1, 1]) box(b, f.frame, x + e * (w / 2 - 0.014), y + h / 2, z + 0.02, 0.042, h, 0.045);
    box(b, i ? f.frame : WOOD, x, y + (i ? 0 : 0.045), z + 0.026, w + 0.02, i ? 0.045 : 0.09, 0.05, i ? undefined : '#94705c');
    if (f.door !== undefined) {
      const u = x + f.door;
      box(b, f.frame, u, 0.29, z + 0.02, 0.28, 0.58, 0.05);
      box(b, f.leaf, u, 0.25, z + 0.036, 0.21, 0.46, 0.03, mix(f.leaf, '#ffffff', 0.2));
      b.add(pane(0.18, 0.07), '#ffd890', { at: [u, 0.52, z + 0.054], to: '#fff0c8' });
      for (const e of [-1, 1]) for (const v of [0.14, 0.34]) b.add(pane(0.075, 0.15), mix(f.leaf, '#141820', 0.25), { at: [u + e * 0.05, v, z + 0.053] });
      b.add(G.sphere(0.011, 5, 4), '#f0c860', { at: [u + 0.012, 0.25, z + 0.058] });
      box(b, '#a89c90', u, 0.018, z + 0.1, 0.34, 0.036, 0.14, '#dcd2c4');
      // painted board over the door
      box(b, f.leaf, u, 0.645, z + 0.045, 0.34, 0.1, 0.03);
      b.add(pane(0.3, 0.066), P.cream, { at: [u, 0.645, z + 0.062] });
      for (const e of [-1, 0, 1]) b.add(pane(0.05, 0.022), e ? P.red : P.blue, { at: [u + e * 0.085, 0.645, z + 0.064] });
    }
    for (const dx of f.win || []) window(b, x + dx, y + (f.sill || h * 0.34), z, Math.min(0.31, h * 0.44), f, rand);
    if (f.balcony) balcony(b, x + f.balcony[0], y + 0.02, z, f.balcony[1], f, rand);
    if (f.singer) singer(b, x + 0.27, y + 0.02, z + 0.12);
    if (f.washing) washing(b, x, y + 0.2, z + 0.1, w * 0.84);
    if (o.side) b.add(tin(d, h), dim(f.c), { at: [x - w / 2 - 0.003, y, z - d / 2], rot: [0, -Math.PI / 2, 0], to: f.c });
    y += h;
  });
  // the lean-to roof of tin, its boards and stove pipe
  const top = o.floors[o.floors.length - 1],
    s = 0.36,
    rise = d * Math.tan(s);
  b.add(G.extrude([[0, 0], [d, 0], [d, rise]], w - 0.03), mix(top.c, '#2c2834', 0.2), { at: [x, y, z], rot: [0, Math.PI / 2, 0], to: top.c });
  b.add(tin(w + 0.16, (d + 0.16) / Math.cos(s), 0.075, 0.016), mix(o.roof, '#3c2c28', 0.2), { at: [x, y - 0.02, z + 0.13], rot: [s - Math.PI / 2, 0, 0], to: mix(o.roof, '#ffffff', 0.3) });
  box(b, top.frame, x, y - 0.02, z + 0.115, w + 0.15, 0.05, 0.022, top.shut);
  for (let i = 0; i < 9; i++) b.add(G.extrude([[-0.05, 0], [0.05, 0], [0, -0.05]], 0.014), i % 2 ? top.shut : top.frame, { at: [x + ((i + 0.5) / 9 - 0.5) * (w + 0.1), y - 0.044, z + 0.115] });
  if (o.pipe) {
    const u = x + o.pipe * w * 0.27;
    b.add(G.cyl(0.03, 0.03, 0.36, 8, { base: true }), '#5c6870', { at: [u, y + 0.17, z - 0.45], to: '#b8c4c8' });
    b.add(G.cone(0.06, 0.05, 8, { base: true }), '#7c8890', { at: [u, y + 0.55, z - 0.45], to: '#c8d2d4' });
  }
}

/** The four houses in a row; returns its length. */
export function caminito(b, rand) {
  let x = 0;
  for (const o of HOUSES) {
    house(b, x + o.w / 2, o, rand);
    x += o.w + 0.02;
  }
  return x;
}
