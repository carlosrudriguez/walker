/**
 * Boats for Copenhagen harbour: the old wooden sailing ships moored in Nyhavn
 * with rig, furled sails, cargo and bunting, and a small dinghy under sail.
 * Each is a Group of its own at the waterline y = 0, bow towards +x, so that it
 * can rock. The two passenger boats are in ferries.js. Uses kit.js and ./parts.js.
 */
import { THREE, Bake, G } from '../../kit.js';
import { mix, pane } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { PAL, rod, shade } from './parts.js';

const RIG = '#26282d',
  MAST = '#b9824e',
  BUNTING = ['#c5283a', '#f6f0e4', '#f0bd3e', '#2f6fb0', '#f6f0e4', '#3f8f55'];

/** A planked hull; returns the height of its rail and half its width along x. */
export function hull(b, L, B, free, c) {
  const N = 16,
    half = (t) => (B / 2) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.85))), 0.55),
    rail = (t) => free + (t > 0.42 ? 0.13 * ((t - 0.42) / 0.58) ** 2 : 0.07 * ((0.42 - t) / 0.42) ** 2),
    rows = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      x = (t - 0.5) * L,
      w = i % N ? half(t) : 0,
      y = rail(t),
      inner = Math.max(0, w * 1.03 - 0.03);
    rows.push([[x, -0.05, w * 0.8], [x, y * 0.3, w * 0.95], [x, y * 0.62, w], [x, y - 0.055, w * 1.03], [x, y, w * 1.03], [x, y, inner], [x, y - 0.055, inner], [x, y - 0.045, 0]]);
  }
  [c.bottom, c.side, shade(c.side, 1.18), c.strake, c.rail, c.inner, c.deck].forEach((colour, k) => {
    for (const s of k < 4 ? [1] : [1, -1]) {
      // only the near side of the planking is ever seen
      const pos = [];
      for (let i = 0; i < N; i++) {
        const [p, q, r, u] = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]].map(([x, y, z]) => [x, y, z * s]);
        pos.push(...(s > 0 ? [p, q, r, p, r, u] : [p, r, q, p, u, r]).flat());
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      b.add(g, colour, k === 1 || k === 2 ? { to: shade(colour, 1.25) } : {});
    }
  });
  return { half, rail, deck: (x) => rail(x / L + 0.5) - 0.045 };
}

function mast(b, H, L, m, sail) {
  const y = H.deck(m.x),
    top = y + m.h,
    boom = m.boom;
  rod(b, [m.x, y, 0], [m.x, top, 0], 0.023, MAST, { r2: 0.011, seg: 6, to: mix(MAST, '#ffffff', 0.25) });
  b.add(G.sphere(0.018, 6, 4), '#f1ead8', { at: [m.x, top + 0.008, 0] });
  // crosstrees, boom, gaff and the sail furled between them with its lashings
  rod(b, [m.x, y + m.h * 0.7, -0.09], [m.x, y + m.h * 0.7, 0.09], 0.01, MAST, { seg: 4 });
  rod(b, [m.x - 0.03, y + 0.2, 0], [m.x - boom, y + 0.235, 0], 0.013, MAST);
  rod(b, [m.x - 0.06, y + 0.25, 0], [m.x - boom + 0.05, y + 0.28, 0], 0.036, mix(sail, '#000000', 0.15), { r2: 0.025, seg: 7, to: mix(sail, '#ffffff', 0.25) });
  rod(b, [m.x - 0.04, y + 0.3, 0], [m.x - boom * 0.82, y + 0.325, 0], 0.01, MAST, { seg: 4 });
  for (let k = 1; k < 6; k++) b.add(G.cyl(0.038 - k * 0.0015, 0.038 - k * 0.0015, 0.012, 7, { open: true }), '#5a4a3a', { at: [m.x - 0.06 - (k / 6) * (boom - 0.11), y + 0.25 + k * 0.005, 0], rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) {
    // shrouds with ratlines
    const foot = [-0.1, 0, 0.08].map((d) => [m.x + d, H.rail((m.x + d) / L + 0.5), s * H.half((m.x + d) / L + 0.5)]),
      head = [m.x, y + m.h * 0.7, 0];
    for (const f of foot) rod(b, head, f, 0.0055, RIG, { seg: 3 });
    for (let k = 1; k < 8 && s > 0; k++) {
      const at = (f) => f.map((v, i) => v + ((head[i] - v) * k) / 9);
      rod(b, at(foot[0]), at(foot[2]), 0.0035, RIG, { seg: 3 });
    }
  }
  rod(b, [m.x, top - 0.03, 0], [m.x - boom, y + 0.245, 0], 0.005, RIG, { seg: 3 });
  rod(b, [m.x, top, 0], [m.x, top + 0.08, 0], 0.004, RIG, { seg: 3 });
  b.add(G.extrude([[0, 0.018], [0, -0.018], [0.13, -0.004]], 0.004), m.pennant || '#c5283a', { at: [m.x + 0.004, top + 0.055, 0], rot: [0, 0, -0.1] });
}

/** A moored ship. `flagAt` is where its ensign is tied. */
export function ship(o) {
  const b = new Bake(),
    { L, B, sail } = o,
    H = hull(b, L, B, o.free || 0.2, { bottom: '#7c2c22', side: o.hull, strake: o.strake, rail: PAL.wood, inner: '#ece5d6', deck: '#c4a274' });
  // portholes, the hawse pipe with its anchor
  for (let i = 0; i < 5; i++) {
    const x = -L * 0.3 + i * L * 0.13,
      t = x / L + 0.5;
    b.add(G.cyl(0.014, 0.014, 0.008, 8), PAL.gold, { at: [x, H.rail(t) * 0.52, H.half(t) + 0.003], rot: [Math.PI / 2, 0, 0] });
    b.add(pane(0.014, 0.014), '#1c2630', { at: [x, H.rail(t) * 0.52, H.half(t) + 0.009], rot: [0, 0, 0.785] });
  }
  rod(b, [L * 0.4, H.rail(0.9) - 0.06, H.half(0.9) + 0.02], [L * 0.4, H.rail(0.9) - 0.17, H.half(0.9) + 0.015], 0.009, RIG, { seg: 4 });
  b.add(G.torus(0.035, 0.009, 4, 8, Math.PI), RIG, { at: [L * 0.4, H.rail(0.9) - 0.14, H.half(0.9) + 0.02], rot: [0, 0, Math.PI] });
  for (const c of o.cabins) {
    // deck house with windows, a coach roof and a stove pipe
    const y = H.deck(c.x),
      d = B * 0.46;
    box(b, o.cabin || '#f0e9da', c.x, y + c.h / 2, 0, c.l, c.h, d, '#ffffff');
    box(b, o.cabinRoof || '#7c4c30', c.x, y + c.h + 0.01, 0, c.l + 0.05, 0.022, d + 0.05, '#b47c50');
    for (const e of [-1.5, -0.5, 0.5, 1.5]) box(b, '#27323f', c.x + e * c.l * 0.22, y + c.h * 0.58, d / 2 + 0.002, c.l * 0.14, c.h * 0.42, 0.008, '#7d97b4');
    rod(b, [c.x + c.l * 0.3, y + c.h, 0], [c.x + c.l * 0.3, y + c.h + 0.1, 0], 0.012, RIG, { seg: 5 });
  }
  const hatch = o.hatch,
    y = H.deck(hatch);
  box(b, '#8a6a4c', hatch, y + 0.02, 0, 0.17, 0.04, B * 0.36, '#c09a70');
  // barrels, crates, coils of rope, a life ring, the wheel
  for (const [x, z] of [[hatch - 0.18, 0.09], [hatch - 0.23, 0.06]]) b.add(G.lathe([[0.022, 0], [0.028, 0.03], [0.022, 0.062], [0, 0.062]], 7), '#7c5030', { at: [x, H.deck(x), z], to: '#b98652' });
  box(b, '#a87c4c', hatch + 0.16, y + 0.035, 0.07, 0.06, 0.05, 0.06, '#d8b078');
  b.add(G.torus(0.035, 0.012, 4, 10), '#d8c9a4', { at: [L * 0.36, H.deck(L * 0.36) + 0.014, 0.03], rot: [Math.PI / 2, 0, 0] });
  b.add(G.torus(0.04, 0.014, 5, 12), '#e8542e', { at: [-L * 0.3, H.deck(-L * 0.3) + 0.1, B * 0.24] });
  b.add(G.torus(0.04, 0.007, 4, 10), PAL.wood, { at: [-L * 0.39, H.deck(-L * 0.39) + 0.09, 0.02], rot: [0, 0.8, 0] });
  // a sailor mending gear on deck
  b.add(G.cyl(0.02, 0.028, 0.09, 6, { base: true }), '#27446c', { at: [L * 0.22, H.deck(L * 0.22), 0.06], to: '#4a6c9c' });
  b.add(G.sphere(0.02, 6, 5), '#e9b48c', { at: [L * 0.22, H.deck(L * 0.22) + 0.108, 0.06] });
  b.add(G.dome(0.021, 6, 3), '#c5283a', { at: [L * 0.22, H.deck(L * 0.22) + 0.112, 0.06] });
  for (const m of o.masts) mast(b, H, L, m, sail);
  // bowsprit, stays and a furled jib
  const bow = H.rail(0.97),
    tip = [L * 0.7, bow + 0.11, 0],
    [fore, aft] = [o.masts[0], o.masts[o.masts.length - 1]],
    head = (m, k) => [m.x, H.deck(m.x) + m.h * k, 0],
    line = (p, q, r = 0.005) => rod(b, p, q, r, RIG, { seg: 3 });
  rod(b, [L / 2 - 0.2, bow - 0.01, 0], tip, 0.016, MAST, { r2: 0.009 });
  line(head(fore, 0.98), tip);
  line(head(fore, 0.7), [L / 2 - 0.03, bow, 0]);
  line([L / 2 - 0.02, bow * 0.3, 0], tip);
  line(head(aft, 0.98), [-L / 2 + 0.03, H.rail(0.03), 0]);
  if (aft !== fore) line(head(fore, 0.98), head(aft, 0.98));
  rod(b, [L / 2 - 0.02, bow + 0.06, 0], [fore.x + (L / 2 - fore.x) * 0.45, H.deck(fore.x) + fore.h * 0.45, 0], 0.022, sail, { r2: 0.01, seg: 6, to: mix(sail, '#ffffff', 0.2) });
  if (o.bunting) {
    // little flags from the bowsprit over the masthead to the stern
    const line = [tip, head(fore, 1.01), [-L / 2, H.rail(0) + 0.12, 0]];
    for (let s = 0; s < 2; s++) {
      const [p, q] = [line[s], line[s + 1]],
        n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.085);
      for (let k = 1; k < n; k++) b.add(pane(0.045, 0.055), BUNTING[(k + s) % 6], { at: [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n - Math.sin((k / n) * Math.PI) * 0.05 - 0.03, 0.012] });
    }
  }
  const staff = [-L / 2 - 0.02, H.rail(0.02) + 0.5, 0];
  rod(b, [-L / 2 + 0.07, H.rail(0.04) - 0.02, 0], staff, 0.008, '#f1ead8');
  for (const x of [-0.22, 0.05, 0.28]) b.add(G.sphere(0.028, 7, 5), '#e8e2d4', { at: [x * L, H.rail(x + 0.5) - 0.08, H.half(x + 0.5) + 0.02], scale: [1, 1.5, 1], to: '#ffffff' });
  const group = b.build();
  group.scale.setScalar(o.s);
  return { group, flagAt: [(staff[0] + 0.01) * o.s, (staff[1] - 0.005) * o.s, 0] };
}

/** A small dinghy under sail, with somebody at the helm. */
export function dinghy() {
  const b = new Bake(),
    H = hull(b, 0.82, 0.26, 0.1, { bottom: '#e9e6df', side: '#f6f4ee', strake: '#2f6fb0', rail: PAL.wood, inner: '#d9c7a4', deck: '#c4a274' }),
    y = H.deck(0.1);
  rod(b, [0.1, y, 0], [0.1, y + 1.08, 0], 0.012, '#d8d2c4', { r2: 0.007, to: '#ffffff' });
  rod(b, [0.08, y + 0.12, 0], [-0.36, y + 0.14, 0.05], 0.009, '#e9e6df');
  const cloth = (pts, low, high) => {
    const [p, q, r] = pts,
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...q, ...r, ...p, ...r, ...q], 3));
    g.computeVertexNormals();
    b.add(g, low, { to: high });
  };
  cloth([[0.085, y + 0.16, 0.003], [-0.35, y + 0.16, 0.05], [0.09, y + 1.04, 0]], '#f2ead8', '#ffffff');
  cloth([[0.39, y + 0.08, 0], [0.13, y + 0.12, 0.03], [0.105, y + 0.86, 0]], '#e8dcc0', '#fffaf0');
  for (let k = 1; k < 5; k++) rod(b, [0.09, y + 0.16 + k * 0.17, 0.006], [-0.35 + k * 0.088, y + 0.16 + k * 0.17, 0.044 - k * 0.008], 0.0035, '#c8bca0', { seg: 3 });
  b.add(pane(0.07, 0.07), '#2f6fb0', { at: [-0.05, y + 0.55, 0.036] });
  b.add(G.cyl(0.022, 0.03, 0.09, 6, { base: true }), '#d94f3a', { at: [-0.22, y, -0.01], to: '#f08a68' });
  b.add(G.sphere(0.022, 7, 6), '#e8c9a8', { at: [-0.22, y + 0.112, -0.01] });
  b.add(G.dome(0.024, 7, 3), '#fffaf0', { at: [-0.22, y + 0.116, -0.01] });
  rod(b, [-0.22, y + 0.07, 0], [-0.4, y + 0.06, 0], 0.007, PAL.wood, { seg: 3 });
  return { group: b.build() };
}
