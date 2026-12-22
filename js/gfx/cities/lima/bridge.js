/**
 * The Puente de la Paz, which carries the walker and the cyclists over the
 * avenue: a celeste tubular steel bridge with a red two-way cycle track, a strip
 * of glass down the middle, slim piers and ramps. It replaces the plain deck of
 * ground.js and keeps its height, deckY(). Uses ./flats.js for its flat layers.
 */
import { THREE, G } from '../../kit.js';
import { PAVE_H, DECK_H, deckY } from '../../ground.js';
import { FQ, FREG, fieldMats, fuv, shared } from './flats.js';
import { rod } from './forms.js';

const lerp = (a, b, k) => a + (b - a) * k;
const CEL = '#5fb6e4'; // celeste steel
const CEL_HI = '#93d2f0';
const CEL_LO = '#4592bd';

// The Puente de la Paz: a celeste tubular steel bridge along the walker's way,
// with a two-way cycle track, a strip of glass down the middle, slim piers on
// the lines between the lanes and ramps at both ends.
export function pazBridge(f, box, ctx) {
  const d = ctx.field.d;
  const b = ctx.bake;
  const { glow } = shared(ctx);
  const M = fieldMats();
  const deck = new FQ();
  const glass = new FQ();
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2, len = z1 - z0, zc = (z0 + z1) / 2;
  const H = DECK_H;
  const g0 = cx - 0.13, g1 = cx + 0.13; // the glass strip
  const e0 = x0 + 0.08, e1 = x1 - 0.08; // inside the edge girders
  const zA = z0 - d, zB = z1 + d; // feet of the ramps
  const Y = (z) => deckY(f, z / d);
  const U = (k) => fuv(FREG[k], 2);
  const flipU = ([u0, v0, u1, v1]) => [u1, v0, u0, v1];
  const flipV = ([u0, v0, u1, v1]) => [u0, v1, u1, v0];

  // ----- the riding surface, exactly at deckY -----
  for (let r = f.r0; r <= f.r1; r++) {
    const za = r * d, zb = (r + 1) * d;
    const symL = (r - f.r0) % 3 === 1, symR = (r - f.r0) % 3 === 2;
    // left lane rides towards the camera, right lane away from it
    deck.quad([e0, H, zb], [g0, H, zb], [g0, H, za], [e0, H, za], flipV(U(symL ? 'laneSym' : 'lane')));
    deck.quad([g1, H, zb], [e1, H, zb], [e1, H, za], [g1, H, za], flipU(U(symR ? 'laneSym' : 'lane')));
  }
  const ramp = (zF, zT) => {
    // zF: foot (pavement height), zT: top (deck height); the quad's far edge is the smaller z
    const [zn, zf] = zF > zT ? [zF, zT] : [zT, zF];
    const yn = Y(zn), yf = Y(zf);
    const L = U('ramp');
    deck.quad([e0, yn, zn], [cx, yn, zn], [cx, yf, zf], [e0, yf, zf], L);
    deck.quad([cx, yn, zn], [e1, yn, zn], [e1, yf, zf], [cx, yf, zf], flipU(L));
    // the solid wedge beneath it
    const prof = zF < zT
      ? [[zF, 0], [zT, 0], [zT, H - 0.006], [zF, PAVE_H - 0.006]]
      : [[zT, 0], [zF, 0], [zF, PAVE_H - 0.006], [zT, H - 0.006]];
    b.add(G.extrude(prof.map(([z, y]) => [-z, y]), x1 - x0 - 0.01), '#9c968e', { at: [cx, 0, 0], rot: [0, Math.PI / 2, 0], to: '#c4beb4' });
    // celeste girders along its sides, raised a little as kerbs
    const rl = Math.hypot(d, H - PAVE_H);
    const ang = Math.atan2(H - PAVE_H, d) * (zF < zT ? -1 : 1);
    for (const x of [x0 + 0.04, x1 - 0.04]) {
      b.add(G.box(0.08, 0.17, rl), CEL_LO, { at: [x, (H + PAVE_H) / 2 - 0.06, (zF + zT) / 2], rot: [ang, 0, 0], to: CEL });
      // a handrail and posts down the slope
      const hy = 0.31;
      rod(b, [x, PAVE_H + 0.025 + hy, zF], [x, H + 0.025 + hy, zT], 0.02, CEL_HI, { mat: 'paint', seg: 6 });
      rod(b, [x, PAVE_H + 0.025 + 0.15, zF], [x, H + 0.025 + 0.15, zT], 0.01, CEL, { mat: 'paint', seg: 5 });
      for (let i = 0; i <= 3; i++) {
        const k = i / 3, z = lerp(zF, zT, k), y = lerp(PAVE_H, H, k) + 0.025;
        b.add(G.cyl(0.013, 0.013, hy, 6, { base: true }), CEL, { at: [x, y, z], mat: 'paint' });
      }
      b.add(G.cyl(0.03, 0.035, 0.36, 8, { base: true }), CEL_LO, { at: [x, PAVE_H, zF], mat: 'paint' });
      b.add(G.sphere(0.034, 8, 6), '#ffd9a0', { at: [x, PAVE_H + 0.38, zF], mat: 'glow' });
      glow.sheet(x, PAVE_H + 0.38, zF, 0.22, fuv(FREG.glow), '#ffc980', 1, 0.5);
    }
  };
  ramp(zA, z0);
  ramp(zB, z1);

  // ----- the deck: slab either side of the glass, celeste edge girders -----
  for (const [a, e] of [[x0, g0], [g1, x1]]) b.add(G.box(e - a, 0.1, len), '#8e979c', { at: [(a + e) / 2, H - 0.056, zc] });
  for (const x of [x0 + 0.04, x1 - 0.04]) {
    b.add(G.box(0.08, 0.17, len), CEL_LO, { at: [x, H - 0.06, zc], to: CEL });
    b.add(G.box(0.085, 0.012, len), CEL_HI, { at: [x, H + 0.026, zc] });
    // a Warren truss of tubes along the outer face
    const xo = x < cx ? x0 - 0.012 : x1 + 0.012;
    rod(b, [xo, H + 0.01, z0], [xo, H + 0.01, z1], 0.016, CEL_HI, { seg: 6 });
    rod(b, [xo, H - 0.15, z0], [xo, H - 0.15, z1], 0.016, CEL, { seg: 6 });
    const nt = Math.max(4, Math.round(len / 0.3));
    for (let i = 0; i < nt; i++) {
      const za = z0 + (len * i) / nt, zb = z0 + (len * (i + 1)) / nt;
      rod(b, i % 2 ? [xo, H + 0.01, za] : [xo, H - 0.15, za], i % 2 ? [xo, H - 0.15, zb] : [xo, H + 0.01, zb], 0.01, CEL, { seg: 5 });
    }
  }
  // the glass strip, framed in steel, lit softly along its edges
  glass.quad([g0, H - 0.012, z1], [g1, H - 0.012, z1], [g1, H - 0.012, z0], [g0, H - 0.012, z0], [0, 0, 1, 1]);
  for (const x of [g0 + 0.012, g1 - 0.012]) {
    b.add(G.box(0.024, 0.03, len), '#9aa6ae', { at: [x, H - 0.011, zc], mat: 'metal' });
    b.add(G.box(0.008, 0.004, len - 0.04), '#9fd4ea', { at: [x + (x < cx ? 0.014 : -0.014), H - 0.004, zc], mat: 'glow' });
  }
  for (let z = z0 + 0.5; z < z1 - 0.1; z += 0.5) b.add(G.box(g1 - g0, 0.02, 0.02), '#9aa6ae', { at: [cx, H - 0.02, z], mat: 'metal' });

  // ----- the steel beneath: cross tubes, arched chords and their webs -----
  for (let z = z0 + 0.25; z < z1; z += 0.5) b.add(G.cyl(0.022, 0.022, x1 - x0 - 0.1, 6), CEL, { at: [cx, H - 0.13, z], rot: [0, 0, Math.PI / 2], mat: 'paint' });
  // piers stand on lines between lanes, spaced evenly
  const rows = f.r1 + 1 - f.r0;
  const nSpan = Math.max(2, Math.round(rows / 2.4));
  const piers = [];
  for (let k = 1; k < nSpan; k++) piers.push((f.r0 + Math.round((rows * k) / nSpan)) * d);
  const sup = [z0, ...piers, z1];
  const spring = H - 0.52;
  for (let i = 0; i < sup.length - 1; i++) {
    const za = sup[i], zb = sup[i + 1];
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push([x, spring + (H - 0.16 - spring) * Math.sin(Math.PI * t), lerp(za, zb, t)]);
      }
      b.add(G.tube(pts, 0.03, 14, 6), CEL, { mat: 'paint' });
      // a Warren web between the arch and the girder
      const nw = Math.max(3, Math.round((zb - za) / 0.42));
      for (let k = 1; k < nw; k++) {
        const t = k / nw;
        const ya = spring + (H - 0.16 - spring) * Math.sin(Math.PI * t);
        const zk = lerp(za, zb, t);
        const zn = lerp(za, zb, t + (k % 2 ? 0.5 : -0.5) / nw);
        if (H - 0.15 - ya > 0.04) rod(b, [x, ya, zk], [x, H - 0.145, zn], 0.011, CEL_HI, { mat: 'paint', seg: 5 });
      }
    }
  }
  for (const zp of piers) {
    for (const x of [x0 + 0.06, x1 - 0.06]) {
      b.add(G.cyl(0.075, 0.09, 0.05, 10, { base: true }), '#a8a29a', { at: [x, 0, zp] });
      b.add(G.cyl(0.04, 0.05, spring + 0.02, 8, { base: true }), CEL_LO, { at: [x, 0.05, zp], mat: 'paint', to: CEL });
    }
    b.add(G.cyl(0.035, 0.035, x1 - x0 - 0.12, 8), CEL, { at: [cx, spring, zp], rot: [0, 0, Math.PI / 2], mat: 'paint' });
    rod(b, [x0 + 0.06, spring, zp], [cx, H - 0.14, zp], 0.016, CEL, { mat: 'paint', seg: 5 });
    rod(b, [x1 - 0.06, spring, zp], [cx, H - 0.14, zp], 0.016, CEL, { mat: 'paint', seg: 5 });
  }

  // ----- open railings with warm lights under the handrail -----
  const hy = 0.31;
  const nP = Math.max(4, Math.round(len / 0.42));
  for (const x of [x0 + 0.04, x1 - 0.04]) {
    const inward = x < cx ? 1 : -1;
    b.add(G.cyl(0.02, 0.02, len, 8), CEL_HI, { at: [x, H + 0.025 + hy, zc], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    b.add(G.cyl(0.01, 0.01, len, 5), CEL, { at: [x, H + 0.025 + 0.15, zc], rot: [Math.PI / 2, 0, 0], mat: 'paint' });
    for (let i = 0; i <= nP; i++) {
      const z = z0 + (len * i) / nP;
      b.add(G.cyl(0.012, 0.012, hy, 6, { base: true }), CEL, { at: [x, H + 0.025, z], mat: 'paint' });
      if (i % 2 === 1) {
        b.add(G.box(0.012, 0.014, 0.08), '#ffd38f', { at: [x + inward * 0.024, H + 0.025 + hy - 0.03, z], mat: 'glow' });
        glow.sheet(x + inward * 0.05, H + 0.025 + hy - 0.04, z, 0.14, fuv(FREG.glow), '#ffc06a', 1, 0.42);
        glow.flat(x + inward * 0.3, H + 0.004, z, 0.55, 0.5, fuv(FREG.glow), '#ffb860', 1, 0.16);
      }
    }
  }

  const object = new THREE.Group();
  object.name = 'lima-paz';
  object.add(deck.build(M.deck));
  const gm = glass.build(M.glass, 1);
  gm.receiveShadow = false;
  object.add(gm);
  return object;
}
