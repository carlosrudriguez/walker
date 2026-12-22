/**
 * Tower Bridge in the playing field, the right way round: the road runs through
 * both towers, which stand on piers in the river one behind the other; the
 * high-level walkways join their tops along the road, and the pale blue chains
 * sweep down to the banks. Everything stays inside the footprint, and what
 * could hide the walker fades while they cross.
 * Uses kit.js, the levels in ground.js and ./forms.js.
 */
import { THREE, Bake, G, mulberry } from '../../kit.js';
import { PAVE_H as P, WATER_H as WY } from '../../ground.js';
import { C, archPts, frustum, strut } from './forms.js';

// One Gothic tower in its own frame: the road passes through it along z, the
// deck is at y = 0. X is the half-width, ai the half-width of the archway, tz
// the depth. Low side wings with corner turrets flank a taller middle that
// carries the steep slate roof, so the skyline bristles like the real towers'.
function tbTower(p, X, ai, tz, rng) {
  const HS = 1.2; // eaves of the side wings
  const cw = 0.46; // half-width of the middle
  const HC = 1.46; // eaves of the middle
  const AH = 0.96; // the crown of the archway
  const spring = 0.58;
  const lw = X - ai;
  const zf = tz / 2;
  // the body, with the pointed archway the road passes through
  const arch = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    arch.push([-ai * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (AH - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  const outline = [
    [-X, 0], [-ai, 0], ...arch, ...arch.slice(0, -1).reverse().map(([x, y]) => [-x, y]), [ai, 0], [X, 0],
    [X, HS], [cw, HS], [cw, HC], [-cw, HC], [-cw, HS], [-X, HS],
  ];
  p.add(G.extrude(outline, tz, { curveSegments: 4 }), C.tb, { to: C.tbHi });
  // a moulded hood round the archway on the face towards the camera
  const hood = [];
  for (let i = 0; i <= 8; i++) {
    const k = i / 8;
    hood.push([-(ai + 0.04) * Math.cos((k * Math.PI) / 2) ** 0.8, spring + (AH + 0.05 - spring) * Math.sin((k * Math.PI) / 2)]);
  }
  const mirror = (pts) => [...pts, ...pts.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  p.add(G.extrude([...mirror(hood), ...mirror(arch).reverse()], 0.02, { curveSegments: 4 }), C.tbHi, { at: [0, 0, zf + 0.008] });
  for (const s of [-1, 1]) {
    const lx = s * (ai + lw / 2);
    // plinth and string courses on the legs
    p.add(G.box(lw + 0.04, 0.1, tz + 0.04, { base: true }), C.tbDk, { at: [lx, 0, 0], to: C.tb });
    for (const y of [0.4, spring]) p.add(G.box(lw + 0.025, 0.02, tz + 0.025), C.tbHi, { at: [lx, y, 0] });
    // lancet windows on the face towards the camera
    for (const [y, h] of [[0.13, 0.2], [0.66, 0.36]]) {
      const on = rng() < 0.45;
      p.add(G.extrude(archPts(0.07, h), 0.01), on ? C.warm : '#39424e', { at: [lx, y, zf + 0.004], mat: on ? 'glow' : 'matte' });
    }
    // the side wing's roof, and a dormer in it
    const wx = s * (X + cw) / 2;
    p.add(G.box(X - cw + 0.05, 0.045, tz + 0.05, { base: true }), C.tbHi, { at: [wx, HS, 0] });
    p.add(G.prism(tz - 0.02, 0.2, X - cw), C.slate, { at: [wx, HS + 0.045, 0], rot: [0, Math.PI / 2, 0], to: C.slateHi });
    p.add(G.box(X - cw, 0.012, 0.016), C.gold, { at: [wx, HS + 0.25, 0], mat: 'paint' });
  }
  // string course over the archway, and the tall window of the middle
  p.add(G.box(2 * X + 0.03, 0.024, tz + 0.03), C.tbHi, { at: [0, AH + 0.05, 0] });
  for (const x of [-0.24, 0, 0.24]) {
    const on = rng() < 0.5;
    p.add(G.extrude(archPts(0.09, 0.3), 0.01), on ? C.warm : '#39424e', { at: [x, AH + 0.12, zf + 0.004], mat: on ? 'glow' : 'matte' });
  }
  for (const x of [-0.6, 0.6]) {
    const on = rng() < 0.4;
    p.add(G.extrude(archPts(0.07, 0.12), 0.01), on ? C.warm : '#39424e', { at: [x, AH + 0.08, zf + 0.004], mat: on ? 'glow' : 'matte' });
  }
  // the middle's parapet, its steep hipped slate roof and the gilded flèche
  p.add(G.box(2 * cw + 0.05, 0.045, tz + 0.05, { base: true }), C.tbHi, { at: [0, HC, 0] });
  p.add(frustum(0.16, 2 * cw - 0.04, 0.46, (tz - 0.02) / (2 * cw - 0.04)), C.slate, { at: [0, HC + 0.045, 0], to: C.slateHi });
  p.add(G.box(0.18, 0.02, 0.06), C.gold, { at: [0, HC + 0.5, 0], mat: 'paint' });
  p.add(frustum(0.01, 0.1, 0.26), C.slate, { at: [0, HC + 0.51, 0], to: C.slateHi });
  p.add(G.cyl(0.006, 0.01, 0.12, 5, { base: true }), C.gold, { at: [0, HC + 0.76, 0], mat: 'paint' });
  p.add(G.sphere(0.018, 6, 5), C.gold, { at: [0, HC + 0.86, 0], mat: 'paint' });
  // pinnacled turrets: four at the corners, two more flanking the middle
  const turret = (x, z, y0, h, r) => {
    p.add(G.cyl(r, r + 0.008, h, 8, { base: true }), C.tb, { at: [x, y0, z], to: C.tbHi });
    for (const y of [0.4, spring]) if (y > y0) p.add(G.cyl(r + 0.01, r + 0.01, 0.02, 8), C.tbHi, { at: [x, y, z] });
    p.add(G.cyl(r + 0.014, r + 0.014, 0.03, 8), C.tbHi, { at: [x, y0 + h, z] });
    p.add(G.cone(r + 0.006, 0.3, 8, { base: true }), C.slate, { at: [x, y0 + h + 0.015, z], to: C.slateHi });
    p.add(G.cyl(0.004, 0.007, 0.07, 4, { base: true }), C.gold, { at: [x, y0 + h + 0.3, z], mat: 'paint' });
    p.add(G.sphere(0.015, 5, 4), C.gold, { at: [x, y0 + h + 0.37, z], mat: 'paint' });
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) turret(sx * (X - 0.01), sz * (zf - 0.01), 0, HS + 0.16, 0.056);
    turret(sx * cw, zf - 0.01, AH + 0.05, HC - AH + 0.1, 0.042);
  }
}

// A baked group whose materials can fade, so that what stands over the walker
// can be seen through. Only matte, paint and glow are used, to keep the cost to
// three draw calls a group.
function fadeGroup(bake) {
  const object = bake.build();
  const mats = [];
  const meshes = [];
  object.traverse((o) => {
    if (!o.isMesh) return;
    o.material = o.material.clone();
    o.material.transparent = true;
    mats.push(o.material);
    meshes.push(o);
  });
  return { object, mats, meshes, k: 1, casts: meshes.map((m) => m.castShadow) };
}

function setFade(g, k) {
  if (g.k === k) return;
  g.k = k;
  for (let i = 0; i < g.mats.length; i++) {
    g.mats[i].opacity = k;
    g.mats[i].depthWrite = k > 0.99;
  }
  for (let i = 0; i < g.meshes.length; i++) g.meshes[i].castShadow = g.casts[i] && k > 0.6;
}

const FADE_TO = 0.25;
const FADE_TIME = 0.2;

export function towerBridge(b, box, f, game) {
  const { x0, x1, z0, z1 } = box;
  const cx = (x0 + x1) / 2;
  const zc = (z0 + z1) / 2;
  const len = z1 - z0;
  const w = x1 - x0;
  const hw = w / 2;
  const rng = mulberry(77);
  const tar = '#5b5f66';
  const ai = hw + 0.07; // the archways clear the railings
  const X = ai + 0.22;
  const tz = 0.32;
  const zF = z0 + len * 0.27; // the far tower
  const zN = z1 - len * 0.27; // the near tower
  const xs = ai + 0.11; // the plane of the walkways and chains, over the legs
  // ----- what never hides the walker: deck, railings, piers, abutments -----
  // the deck: a strip outside the railings carries the chains' hangers
  b.add(G.box(2 * xs + 0.06, 0.07, len + 0.02), tar, { at: [cx, P - 0.037, zc] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.3, 0.006, len), '#b4b1a8', { at: [cx + s * (hw - 0.15), P + 0.003, zc] });
    b.add(G.box(xs - hw + 0.03, 0.004, len), '#9c9a94', { at: [cx + s * (hw + (xs - hw) / 2), P + 0.002, zc] });
    b.add(G.box(0.04, 0.16, len), C.blue, { at: [cx + s * (xs + 0.03), P - 0.07, zc], to: C.blueHi, mat: 'paint' });
  }
  for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.5) b.add(G.box(0.04, 0.004, 0.24), '#e9e6da', { at: [cx, P + 0.002, z] });
  // the bascules between the towers: a darker deck, with the joint across the middle and at the pivots
  const zb0 = zF + tz / 2;
  const zb1 = zN - tz / 2;
  b.add(G.box(w - 0.6, 0.003, zb1 - zb0), '#50545b', { at: [cx, P + 0.0015, (zb0 + zb1) / 2] });
  for (const z of [zc, zb0 + 0.015, zb1 - 0.015]) b.add(G.box(w + 0.02, 0.006, z === zc ? 0.018 : 0.012), '#25272b', { at: [cx, P + 0.003, z] });
  // blue and white railings, the whole length
  for (const s of [-1, 1]) {
    const x = cx + s * (hw + 0.03);
    b.add(G.box(0.022, 0.02, len), C.white, { at: [x, P + 0.125, zc], mat: 'paint' });
    b.add(G.box(0.016, 0.014, len), C.blue, { at: [x, P + 0.065, zc], mat: 'paint' });
    const n = Math.max(4, Math.round(len / 0.2));
    for (let i = 0; i <= n; i++) b.add(G.box(0.018, 0.125, 0.018, { base: true }), C.blue, { at: [x, P, z0 + (len * i) / n], mat: 'paint' });
  }
  // the river piers with pointed cutwaters, upstream and downstream
  const L = X + 0.32;
  const pd = tz + 0.22;
  const pier = [[-L, 0], [-L + 0.26, -pd / 2], [L - 0.26, -pd / 2], [L, 0], [L - 0.26, pd / 2], [-L + 0.26, pd / 2]];
  const ph = P - 0.08 - (WY - 0.04);
  for (const z of [zF, zN]) {
    b.add(G.extrude(pier, ph), C.tbDk, { at: [cx, WY - 0.04 + ph / 2, z], rot: [-Math.PI / 2, 0, 0], to: C.tb });
    b.add(G.extrude(pier.map(([x, y]) => [x * 1.01, y * 1.06]), 0.03), C.tbHi, { at: [cx, P - 0.08, z], rot: [-Math.PI / 2, 0, 0] });
  }
  // the abutment turrets at either bank, where the chains come down
  for (const z of [z0 + 0.1, z1 - 0.1]) {
    for (const s of [-1, 1]) {
      const ax = cx + s * xs;
      b.add(G.box(0.2, P + 0.28 - WY, 0.18, { base: true }), C.tb, { at: [ax, WY, z], to: C.tbHi });
      b.add(G.box(0.23, 0.03, 0.21, { base: true }), C.tbHi, { at: [ax, P + 0.27, z] });
      b.add(frustum(0.04, 0.2, 0.16, 0.9), C.slate, { at: [ax, P + 0.3, z], to: C.slateHi });
      b.add(G.sphere(0.014, 5, 4), C.gold, { at: [ax, P + 0.475, z], mat: 'paint' });
    }
  }

  // ----- what can stand between the camera and the walker: it fades -----
  const far = new Bake();
  const near = new Bake();
  far.sub({ at: [cx, P, zF] }, (p) => tbTower(p, X, ai, tz, rng));
  near.sub({ at: [cx, P, zN] }, (p) => tbTower(p, X, ai, tz, rng));
  // the two high-level walkways, open lattice girders along the road
  const wy0 = P + 1.08;
  const wy1 = P + 1.26;
  const wl = zb1 - zb0;
  for (const s of [-1, 1]) {
    const x = cx + s * xs;
    near.add(G.box(0.15, 0.02, wl), C.blueHi, { at: [x, wy0, (zb0 + zb1) / 2], mat: 'paint' });
    near.add(G.box(0.16, 0.02, wl), C.blue, { at: [x, wy1, (zb0 + zb1) / 2], mat: 'paint' });
    for (const e of [-1, 1]) {
      const xe = x + e * 0.07;
      near.add(G.box(0.022, 0.026, wl), C.blue, { at: [xe, wy0 + 0.01, (zb0 + zb1) / 2], mat: 'paint' });
      near.add(G.box(0.022, 0.026, wl), C.blue, { at: [xe, wy1 - 0.01, (zb0 + zb1) / 2], mat: 'paint' });
      const n = Math.max(4, Math.round(wl / 0.13));
      for (let i = 0; i < n; i++) {
        const za = zb0 + (wl * i) / n;
        const zb = zb0 + (wl * (i + 1)) / n;
        strut(near, [xe, wy0 + 0.01, za], [xe, wy1 - 0.01, zb], 0.0065, C.white, { mat: 'paint', seg: 4 });
        strut(near, [xe, wy1 - 0.01, za], [xe, wy0 + 0.01, zb], 0.0065, C.white, { mat: 'paint', seg: 4 });
      }
    }
    // curved brackets under the walkways at the tower faces
    for (const [zt, dz] of [[zb0, 1], [zb1, -1]]) {
      near.add(G.tube([[x, wy0 - 0.3, zt], [x, wy0 - 0.12, zt + dz * 0.03], [x, wy0 - 0.01, zt + dz * 0.2]], 0.012, 8, 4), C.blue, { mat: 'paint' });
    }
  }
  // the suspension chains: from each tower down to its bank, with hangers to the deck
  const chain = (bk, zT, zA) => {
    for (const s of [-1, 1]) {
      const x = cx + s * xs;
      const up = [];
      const lo = [];
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const q = (1 - k) ** 1.7;
        const z = zT + (zA - zT) * k;
        up.push([x, P + 0.3 + 0.74 * q, z]);
        lo.push([x, P + 0.2 + 0.58 * q, z]);
      }
      bk.add(G.tube(up, 0.022, 16, 6), C.blue, { to: C.blueHi, mat: 'paint' });
      bk.add(G.tube(lo, 0.016, 16, 5), C.blue, { to: C.blueHi, mat: 'paint' });
      for (let i = 0; i < n; i++) {
        strut(bk, up[i], lo[i + 1], 0.005, C.white, { mat: 'paint', seg: 4 });
        if (i > 0) strut(bk, lo[i], [x, P + 0.02, lo[i][2]], 0.005, C.white, { mat: 'paint', seg: 4 });
      }
    }
  };
  chain(far, zF - tz / 2, z0 + 0.1);
  chain(near, zN + tz / 2, z1 - 0.1);

  const object = new THREE.Group();
  object.name = 'london-tower-bridge';
  const gFar = fadeGroup(far);
  const gNear = fadeGroup(near);
  object.add(gFar.object, gNear.object);

  // which cells put the walker behind a tower or under the walkways
  const inCols = (c) => c >= f.c0 - 1 && c <= f.c1 + 1;
  const hides = (lo, hi) => {
    const p = game.player;
    if (game.demo) return false;
    if (inCols(p.col) && p.row >= lo && p.row <= hi) return true;
    return p.hop > 0 && inCols(p.fc) && p.fr >= lo && p.fr <= hi;
  };
  const ease = (g, want, dt) => {
    if (!(dt > 0)) {
      setFade(g, want);
      return;
    }
    const step = ((1 - FADE_TO) * dt) / FADE_TIME;
    setFade(g, g.k < want ? Math.min(want, g.k + step) : Math.max(want, g.k - step));
  };
  return {
    object,
    update(t, dt) {
      ease(gNear, hides(f.r0 - 1, f.r1) ? FADE_TO : 1, dt);
      ease(gFar, hides(f.r0 - 1, f.r0 - 1) ? FADE_TO : 1, dt);
    },
  };
}
