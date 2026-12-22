/**
 * The yellow tower crane over the unfinished basilica. crane() adds the mast to
 * the Bake and returns the part that slews, jib, cab and hook block together,
 * with its pivot at the head of the mast. Uses kit.js.
 */
import { Bake, G } from '../../kit.js';

const YELLOW = '#eeaa08',
  LIGHT = '#ffd23c',
  CABLE = '#4a5058',
  W = 0.058; // half the width of the mast

const strut = (b, p, q, r, colour = YELLOW) => b.add(G.tube([p, q], r, 1, 4), colour);

export function crane(b, x, z, h) {
  b.add(G.box(0.42, 0.12, 0.42, { base: true }), '#b9b3a6', { at: [x, 0, z] });
  for (const u of [-W, W]) for (const v of [-W, W]) b.add(G.box(0.022, h, 0.022, { base: true }), YELLOW, { at: [x + u, 0, z + v], to: LIGHT });
  const n = Math.floor(h / 0.2);
  for (let i = 0; i < n; i++) {
    const [a, c] = [i * 0.2, (i + 1) * 0.2],
      f = i % 2 ? W : -W;
    for (const v of [W, -W]) strut(b, [x - f, a, z + v], [x + f, c, z + v], 0.007);
    strut(b, [x - W, c, z + W], [x + W, c, z + W], 0.006);
  }
  b.add(G.cyl(0.11, 0.09, 0.07, 10, { base: true }), '#3a4048', { at: [x, h, z] });
  const head = jib();
  head.position.set(x, h, z);
  return head;
}

function jib() {
  const b = new Bake(),
    long = 2.5,
    back = -0.85,
    rise = 0.12,
    step = 0.156;
  b.add(G.box(0.2, 0.14, 0.2, { base: true }), YELLOW, { at: [0, 0.06, 0], to: LIGHT });
  // the driver's cab
  b.add(G.box(0.14, 0.16, 0.13), '#fdfaf0', { at: [0.12, 0.0, 0.16] });
  b.add(G.box(0.11, 0.08, 0.012), '#2f4a66', { at: [0.12, 0.02, 0.227], to: '#8fb4d0' });
  b.add(G.box(0.012, 0.08, 0.1), '#2f4a66', { at: [0.192, 0.02, 0.16] });
  for (const s of [-0.05, 0.05]) strut(b, [back, 0.2, s], [long, 0.2, s], 0.012);
  strut(b, [0.05, 0.2 + rise, 0], [long, 0.2 + rise, 0], 0.012);
  for (let i = 0; 0.05 + i * step < long - 0.05; i++) {
    const a = 0.05 + i * step,
      m = a + step / 2;
    for (const s of [-0.05, 0.05]) {
      strut(b, [a, 0.2, s], [m, 0.2 + rise, 0], 0.006);
      strut(b, [m, 0.2 + rise, 0], [a + step, 0.2, s], 0.006);
    }
    strut(b, [a, 0.2, -0.05], [a, 0.2, 0.05], 0.005);
  }
  for (let a = back; a < 0; a += 0.17) strut(b, [a, 0.2, -0.05], [a + 0.17, 0.2, 0.05], 0.006);
  // tower head and tie bars
  const apex = [0, 0.72, 0];
  for (const s of [-0.05, 0.05]) for (const u of [-0.08, 0.08]) strut(b, [u, 0.18, s], apex, 0.012);
  for (const end of [[long * 0.52, 0.32, 0], [long * 0.9, 0.32, 0], [back + 0.05, 0.22, 0]]) strut(b, apex, end, 0.005, CABLE);
  // counterweights, a walkway rail and the trolley with its load of stone
  for (const u of [0.1, 0.26]) b.add(G.box(0.14, 0.24, 0.15), '#8f8d86', { at: [back + u, 0.08, 0], to: '#bdbab2' });
  strut(b, [back, 0.33, 0.06], [-0.1, 0.33, 0.06], 0.005);
  const t = long * 0.66;
  b.add(G.box(0.12, 0.03, 0.12), '#3a4048', { at: [t, 0.17, 0] });
  for (const s of [-0.02, 0.02]) strut(b, [t + s, 0.18, 0], [t + s, -0.6, 0], 0.004, CABLE);
  b.add(G.box(0.06, 0.08, 0.04), '#d8452f', { at: [t, -0.63, 0] });
  for (const s of [-0.12, 0.12]) strut(b, [t, -0.66, 0], [t + s, -0.8, 0], 0.004, CABLE);
  b.add(G.box(0.3, 0.14, 0.14), '#c9ac7c', { at: [t, -0.87, 0], to: '#efdcb4' });
  const group = b.build({ receiveShadow: false });
  group.name = 'crane';
  return group;
}
