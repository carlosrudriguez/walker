/**
 * The boats of Puerto Madero's dock in the playing field: the training frigate
 * Sarmiento with her masts and furled sails, moored yachts, launches with their
 * passengers, a rowing eight and buoys. Bows point along +x and keels stand on
 * y = 0. Uses kit.js and ./rods.js; everything is added to a Bake.
 */
import { THREE, G } from '../../kit.js';
import { rod } from './rods.js';

const PI = Math.PI;

// A boat hull along x (bow at +x), beam along z, keel on y = 0, deck at y = H.
function hullGeo(L, B, H, o = {}) {
  const bow = o.bow || 0.3;
  const stern = o.stern || 0.12;
  const g = new THREE.BoxGeometry(L, H, B, o.seg || 8, 1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = Math.min(1, Math.max(0, p.getX(i) / L + 0.5));
    const v = Math.min(1, Math.max(0, p.getY(i) / H + 0.5));
    const tb = Math.max(0, (u - (1 - bow)) / bow);
    const ts = Math.max(0, (stern - u) / stern);
    let k = (1 - Math.pow(tb, 1.7) * 0.96) * (1 - ts * (o.transom || 0.35));
    k *= 0.42 + 0.58 * Math.pow(v, 0.6);
    p.setZ(i, p.getZ(i) * k);
    let y = p.getY(i) + H / 2;
    if (v > 0.5) y += tb * tb * H * (o.sheer === undefined ? 0.25 : o.sheer);
    else y += tb * H * 0.55 + ts * H * 0.2;
    p.setY(i, y);
  }
  g.computeVertexNormals();
  return g;
}


// The training frigate Presidente Sarmiento, now a museum ship, moored in the
// dock with her gangway to the quay at -z. Her keel is at y; she is drawn low,
// so that only the masts and rigging rise above the quay.
export function frigate(b, x, y, z, s = 1) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    const L = 3.0;
    const B = 0.42;
    const H = 0.3;
    p.add(hullGeo(L, B, H, { bow: 0.2, stern: 0.1, sheer: 0.3, transom: 0.4 }), '#1e2329', { to: '#2b3139' });
    // the white strake with its painted gun ports
    p.add(hullGeo(L * 0.985, B * 1.03, 0.05, { bow: 0.2, stern: 0.1, sheer: 0, transom: 0.4 }), '#f2efe6', { at: [0, 0.2, 0] });
    for (let i = 0; i < 11; i++) {
      const gx = -1.12 + i * 0.2;
      for (const s of [-1, 1]) p.add(G.box(0.05, 0.03, 0.006), '#1e2329', { at: [gx, 0.225, s * 0.217] });
    }
    p.add(G.box(L * 0.74, 0.02, B * 0.84), '#c8ad84', { at: [-0.06, 0.305, 0] });
    for (const s of [-1, 1]) p.add(G.box(L * 0.8, 0.03, 0.012), '#f2efe6', { at: [-0.04, 0.315, s * B * 0.43] });
    // deck houses and the funnel
    p.add(G.box(0.4, 0.1, 0.26, { base: true }), '#efe9dc', { at: [-0.95, 0.29, 0] });
    p.add(G.box(0.28, 0.08, 0.22, { base: true }), '#efe9dc', { at: [0.3, 0.29, 0] });
    p.add(G.cyl(0.045, 0.05, 0.28, 10, { base: true }), '#d9a441', { at: [-0.32, 0.29, 0] });
    p.add(G.cyl(0.048, 0.048, 0.05, 10, { base: true }), '#1e2329', { at: [-0.32, 0.55, 0] });
    // three masts with their yards and furled sails
    const masts = [[0.82, 1.7], [0.0, 1.86], [-0.74, 1.6]];
    for (const [mx, mh] of masts) {
      p.add(G.cyl(0.016, 0.026, mh, 8, { base: true }), '#c9a46a', { at: [mx, 0.29, 0] });
      p.add(G.box(0.1, 0.015, 0.16), '#3a2e24', { at: [mx, 0.29 + mh * 0.45, 0] });
      const nY = mx < -0.5 ? 3 : 4;
      for (let k = 0; k < nY; k++) {
        const yy = 0.29 + mh * (0.32 + k * 0.17);
        const half = 0.36 - k * 0.07;
        p.add(G.cyl(0.008, 0.008, half * 2, 5), '#3a2e24', { at: [mx, yy, 0], rot: [PI / 2, 0, 0] });
        p.add(G.cyl(0.022, 0.022, half * 1.8, 6), '#f3eee2', { at: [mx + 0.01, yy - 0.025, 0], rot: [PI / 2, 0, 0] });
      }
      // shrouds
      for (const s of [-1, 1]) rod(p, [mx, 0.29 + mh * 0.85, 0], [mx - 0.08, 0.27, s * 0.22], 0.003, 0.003, '#2d2a26', 'matte', 3);
    }
    // gaff on the mizzen with its spanker furled
    rod(p, [-0.74, 0.62, 0], [-1.3, 0.55, 0], 0.008, 0.008, '#3a2e24', 'matte', 5);
    // bowsprit, jib boom and stays
    rod(p, [1.3, 0.38, 0], [1.95, 0.6, 0], 0.016, 0.008, '#c9a46a', 'matte', 6);
    rod(p, [0.82, 0.29 + 1.7, 0], [1.95, 0.6, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    rod(p, [0.0, 0.29 + 1.86, 0], [0.82, 0.29 + 1.7 * 0.8, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    rod(p, [-0.74, 0.29 + 1.6, 0], [0.0, 0.29 + 1.86 * 0.8, 0], 0.003, 0.003, '#2d2a26', 'matte', 3);
    // the ensign at the stern, celeste and white
    p.add(G.cyl(0.006, 0.006, 0.36, 4, { base: true }), '#d8d8d8', { at: [-1.42, 0.3, 0], rot: [0, 0, 0.5] });
    for (let k = 0; k < 3; k++) p.add(G.box(0.16, 0.035, 0.005), k === 1 ? '#ffffff' : '#74acdf', { at: [-1.62, 0.6 - k * 0.035, 0] });
    // the gangway to the quay
    p.add(G.box(0.08, 0.012, 0.3), '#8b8f94', { at: [0.1, 0.35, -0.25], rot: [0.55, 0, 0], mat: 'metal' });
    for (const dx of [-0.04, 0.04]) p.add(G.box(0.006, 0.04, 0.3), '#c9ced2', { at: [0.1 + dx, 0.38, -0.25], rot: [0.55, 0, 0], mat: 'metal' });
  });
}

// Places sub-assemblies on the water: frame along x (bow at +x), turned by r.
export function boatAt(b, x, y, z, r, s, fn) {
  b.sub({ at: [x, y, z], rot: [0, r, 0], scale: s }, fn);
}

const HULLS = {};
function hull(key, L, B, H, o) {
  if (!HULLS[key]) HULLS[key] = hullGeo(L, B, H, o);
  return HULLS[key];
}

export function yacht(p, k) {
  const cols = ['#f4f3ee', '#f4f3ee', '#1f3550', '#f4f3ee', '#8a2f2c'];
  const hc = cols[k % cols.length];
  p.add(hull('yacht', 0.92, 0.26, 0.13, { bow: 0.35, stern: 0.06, sheer: 0.15, transom: 0.25, seg: 6 }), hc, { at: [0, -0.04, 0], mat: 'paint' });
  p.add(G.box(0.62, 0.012, 0.18), '#c09566', { at: [-0.04, 0.095, 0] });
  p.add(G.box(0.3, 0.06, 0.15, { base: true }), '#f1ede2', { at: [0.02, 0.09, 0] });
  p.add(G.box(0.2, 0.025, 0.152), '#2c3a48', { at: [0.02, 0.125, 0] });
  // mast, boom, sail cover and forestay
  p.add(G.cyl(0.006, 0.009, 0.92, 5, { base: true }), '#d9dde0', { at: [0.1, 0.09, 0] });
  p.add(G.cyl(0.006, 0.006, 0.36, 4), '#d9dde0', { at: [-0.08, 0.2, 0], rot: [0, 0, PI / 2] });
  p.add(G.cyl(0.02, 0.016, 0.32, 4), k % 2 ? '#2f5f9a' : '#e0d6c0', { at: [-0.08, 0.22, 0], rot: [0, 0, PI / 2] });
  rod(p, [0.1, 1.0, 0], [0.46, 0.1, 0], 0.003, 0.003, '#c9ced2', 'matte', 3);
}

export function launch(p, k) {
  const hc = ['#f2efe6', '#a86b3c', '#1f4f6e'][k % 3];
  p.add(hull('launch', 0.72, 0.22, 0.12, { bow: 0.4, stern: 0.05, sheer: 0.2, transom: 0.2 }), hc, { at: [0, -0.04, 0], mat: 'paint' });
  p.add(G.box(0.5, 0.01, 0.16), '#b88a5e', { at: [-0.06, 0.08, 0] });
  p.add(G.box(0.22, 0.08, 0.15, { base: true }), '#f4f1e8', { at: [0.04, 0.08, 0] });
  p.add(G.box(0.16, 0.03, 0.152), '#2f3f4e', { at: [0.06, 0.13, 0], mat: 'paint' });
  p.add(G.box(0.26, 0.012, 0.18), k % 2 ? '#2f5a47' : '#d9cdb0', { at: [-0.12, 0.19, 0] });
  for (const sz of [-1, 1]) p.add(G.box(0.008, 0.1, 0.008, { base: true }), '#d0d4d8', { at: [-0.24, 0.085, sz * 0.08] });
  // two passengers
  for (const [px, c] of [[-0.12, '#d9433f'], [-0.2, '#2e6fb7']]) {
    p.add(G.cyl(0.018, 0.022, 0.06, 5, { base: true }), c, { at: [px, 0.08, 0.03] });
    p.add(G.ico(0.017, 0), '#e8b998', { at: [px, 0.16, 0.03] });
  }
  // a wake
  p.add(G.box(0.36, 0.004, 0.12), '#d9ecf2', { at: [-0.5, 0.0, 0], mat: 'paint' });
}

export function rowingEight(p) {
  p.add(G.box(1.7, 0.035, 0.07), '#f1ece0', { at: [0, 0.02, 0], mat: 'paint' });
  p.add(G.cone(0.035, 0.18, 4), '#f1ece0', { at: [0.94, 0.02, 0], rot: [0, 0, -PI / 2], scale: [1, 1, 0.5], mat: 'paint' });
  p.add(G.cone(0.035, 0.14, 4), '#f1ece0', { at: [-0.92, 0.02, 0], rot: [0, 0, PI / 2], scale: [1, 1, 0.5], mat: 'paint' });
  for (let i = 0; i < 8; i++) {
    const x = -0.62 + i * 0.16;
    p.add(G.box(0.04, 0.07, 0.05, { base: true }), '#2e6fb7', { at: [x, 0.03, 0] });
    p.add(G.ico(0.018, 0), '#e2b190', { at: [x - 0.005, 0.12, 0] });
    const s = i % 2 ? 1 : -1;
    p.add(G.box(0.012, 0.006, 0.5), '#e8e3d6', { at: [x - 0.04, 0.05, s * 0.25], rot: [0, s * 0.35, s * -0.12] });
    p.add(G.box(0.05, 0.004, 0.03), '#2e6fb7', { at: [x - 0.12, 0.012, s * 0.46], rot: [0, s * 0.35, 0] });
  }
  p.add(G.sphere(0.017, 5, 4), '#e2b190', { at: [0.72, 0.07, 0] });
  p.add(G.box(1.2, 0.003, 0.05), '#dff0f5', { at: [-1.4, 0.0, 0], mat: 'paint' });
}

export function buoy(b, x, y, z, red) {
  b.add(G.cyl(0.045, 0.05, 0.06, 8, { base: true }), red ? '#d9433f' : '#f0bd2a', { at: [x, y - 0.02, z], mat: 'paint' });
  b.add(G.cone(0.035, 0.08, 8, { base: true }), red ? '#d9433f' : '#f0bd2a', { at: [x, y + 0.04, z], mat: 'paint' });
  b.add(G.box(0.07, 0.015, 0.07), '#f4f3ee', { at: [x, y + 0.03, z] });
}
