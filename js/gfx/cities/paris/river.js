/**
 * The Seine in the playing field: quay walls with mooring rings, houseboats,
 * bateaux-mouches, barges and launches under way, the golden glitter on the
 * water, and the lamp posts that rise out of the hedges. Nothing here stands on
 * a cell the walker can use. Uses kit.js, ground.js and ./forms.js.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../../kit.js';
import { PAVE_H, WATER_H } from '../../ground.js';
import { CENTER } from '../../../world.js';
import { flat, placer, slab } from './forms.js';

const P = PAVE_H,
  WY = WATER_H,
  LAMP = '#ffe3a6',
  IRON = '#27352f';

// A single lamp post of the hedge, `h` tall.
function hedgeLamp(b, x, z, h) {
  const y = PAVE_H;
  b.add(G.cyl(0.03, 0.045, h * 0.1, 8, { base: true }), IRON, { at: [x, y, z] });
  b.add(G.cyl(0.02, 0.03, h * 0.08, 8, { base: true }), IRON, { at: [x, y + h * 0.1, z] });
  b.add(G.cyl(0.012, 0.018, h * 0.82, 6, { base: true }), IRON, { at: [x, y + h * 0.18, z] });
  b.add(G.cyl(0.03, 0.022, 0.02, 6, { base: true }), IRON, { at: [x, y + h, z] });
  b.add(G.cyl(0.05, 0.03, 0.085, 6, { base: true }), LAMP, { at: [x, y + h + 0.02, z], mat: 'glow' });
  b.add(G.cone(0.062, 0.045, 6, { base: true }), IRON, { at: [x, y + h + 0.105, z] });
  b.add(G.sphere(0.012, 6, 4), IRON, { at: [x, y + h + 0.155, z] });
}

// ---------- boats ----------
//
// Each is built in its own frame: bow towards +x, the waterline on y = 0.
// They ride in the river trench, so their tops stay below the quays.

const HULL_LONG = [[-1.1, -0.13], [-1.05, -0.17], [0.6, -0.17], [0.95, -0.1], [1.12, 0], [0.95, 0.1], [0.6, 0.17], [-1.05, 0.17], [-1.1, 0.13]];
const HULL_SHORT = [[-0.34, -0.09], [-0.3, -0.12], [0.12, -0.12], [0.3, -0.07], [0.38, 0], [0.3, 0.07], [0.12, 0.12], [-0.3, 0.12], [-0.34, 0.09]];

function wake(A, x, hw, len) {
  for (const e of [-1, 1]) {
    A(flat([[x, e * hw * 0.7], [x - len * 0.8, e * (hw + len * 0.1)], [x - len * 0.62, e * hw * 0.75]]), '#a9cdcc', { at: [0, 0.012, 0] });
  }
  A(flat([[x, -hw * 0.45], [x - len * 0.4, 0], [x, hw * 0.45]]), '#c6dedb', { at: [0, 0.013, 0] });
}

// A bateau-mouche: glazed saloon below, open deck of sightseers above.
function bateauMouche(A, k) {
  const rng = mulberry(31 + k * 7);
  const white = '#f6f2e8';
  A(slab(HULL_LONG, 0.05), '#27405f', { at: [0, -0.02, 0] });
  A(slab(HULL_LONG, 0.075), white, { at: [0, 0.03, 0], scale: [0.99, 1, 0.95] });
  A(slab(HULL_LONG, 0.008), '#c9a777', { at: [0, 0.105, 0], scale: [0.96, 1, 0.86] });
  A(G.box(1.46, 0.075, 0.25, { base: true }), '#456a86', { at: [-0.22, 0.11, 0], to: '#8fb4c8' });
  for (let i = 0; i < 11; i++) A(G.box(0.014, 0.075, 0.262, { base: true }), white, { at: [-0.93 + i * 0.142, 0.11, 0] });
  A(G.box(1.54, 0.014, 0.29, { base: true }), '#fdfaf2', { at: [-0.22, 0.185, 0] });
  for (const e of [-1, 1]) A(G.box(1.5, 0.008, 0.008), white, { at: [-0.22, 0.24, e * 0.14] });
  for (let i = 0; i < 9; i++) {
    A(G.box(0.045, 0.02, 0.21), '#e0763a', { at: [-0.86 + i * 0.15, 0.21, 0] });
    for (let j = 0; j < 2; j++) {
      if (rng() < 0.75) A(G.box(0.03, 0.045, 0.03, { base: true }), ['#c2483e', '#3f68bb', '#f1ece0', '#e8c057', '#3d4a45'][(rng() * 5) | 0], { at: [-0.83 + i * 0.15, 0.215, (rng() - 0.5) * 0.18] });
    }
  }
  // wheelhouse and the tricolore at the stern
  A(G.box(0.2, 0.1, 0.21, { base: true }), white, { at: [0.66, 0.108, 0] });
  A(G.box(0.205, 0.04, 0.215), '#2f3f55', { at: [0.66, 0.17, 0] });
  A(G.box(0.006, 0.14, 0.006, { base: true }), '#d9d9d9', { at: [-1.04, 0.105, 0] });
  ['#21409a', '#f7f5ef', '#d7313a'].forEach((c, i) => A(G.box(0.03, 0.055, 0.006), c, { at: [-1.085 - i * 0.03, 0.215, 0] }));
  wake(A, -1.08, 0.15, 1.0);
}

// A working barge: black hull, sand in the hold, the wheelhouse aft.
function barge(A, k) {
  A(slab(HULL_LONG, 0.085), '#2a2e33', { at: [0, -0.02, 0], scale: [0.86, 1, 0.94] });
  A(slab(HULL_LONG, 0.012), k % 2 ? '#a8402f' : '#2f6a5a', { at: [0, 0.065, 0], scale: [0.86, 1, 0.94] });
  A(slab(HULL_LONG, 0.008), '#5b4a3c', { at: [0, 0.077, 0], scale: [0.83, 1, 0.8] });
  A(G.ico(0.13, 1), '#d9b97a', { at: [0.38, 0.08, 0], scale: [1.7, 0.5, 0.82], to: '#ecd49c' });
  for (let i = 0; i < 2; i++) A(G.box(0.36, 0.03, 0.22, { base: true }), '#73876e', { at: [-0.34 + i * 0.4 - 0.2, 0.082, 0], to: '#9db093' });
  A(G.box(0.2, 0.12, 0.22, { base: true }), '#f1ece0', { at: [-0.78, 0.082, 0] });
  A(G.box(0.205, 0.04, 0.225), '#2f3f55', { at: [-0.78, 0.165, 0] });
  A(G.box(0.25, 0.015, 0.26, { base: true }), k % 2 ? '#a8402f' : '#2f6a5a', { at: [-0.78, 0.202, 0] });
  A(G.box(0.1, 0.04, 0.06, { base: true }), '#c2483e', { at: [-0.58, 0.085, 0.03] });
  wake(A, -0.92, 0.14, 0.8);
}

// A varnished launch.
function launch(A, k) {
  A(slab(HULL_SHORT, 0.06), '#8a5a35', { at: [0, -0.01, 0] });
  A(slab(HULL_SHORT, 0.01), '#f6f2e8', { at: [0, 0.05, 0], scale: [0.93, 1, 0.85] });
  A(G.box(0.03, 0.05, 0.16), '#3a5068', { at: [0.1, 0.085, 0], rot: [0, 0, 0.5] });
  A(G.box(0.2, 0.03, 0.16, { base: true }), k % 2 ? '#c2483e' : '#2f6a8a', { at: [-0.16, 0.055, 0] });
  for (const e of [-1, 1]) A(G.box(0.03, 0.05, 0.03, { base: true }), e < 0 ? '#f1ece0' : '#e8c057', { at: [-0.02, 0.06, e * 0.04] });
  wake(A, -0.33, 0.09, 0.55);
}

// A houseboat moored under the quay wall.
function houseboat(A, k) {
  const hull = ['#2f4a3f', '#27405f', '#7a2f2a', '#3a3f45'][k % 4];
  A(slab(HULL_LONG, 0.08), hull, { at: [0, -0.02, 0], scale: [0.7, 1, 0.82] });
  A(slab(HULL_LONG, 0.01), '#b08a5e', { at: [0, 0.06, 0], scale: [0.67, 1, 0.72] });
  A(G.box(0.74, 0.085, 0.19, { base: true }), '#efe6d0', { at: [-0.14, 0.07, 0], to: '#fbf5e6' });
  A(G.box(0.78, 0.014, 0.21, { base: true }), k % 2 ? '#8a9a8a' : '#a85a48', { at: [-0.14, 0.155, 0] });
  for (let i = 0; i < 5; i++) A(G.box(0.07, 0.04, 0.01), i % 3 === 1 ? '#ffd27c' : '#3a4a5c', { at: [-0.42 + i * 0.14, 0.115, 0.096], mat: i % 3 === 1 ? 'glow' : 'matte' });
  for (let i = 0; i < 3; i++) A(G.ico(0.035, 0), i % 2 ? '#c8433d' : '#5f9a4a', { at: [-0.4 + i * 0.22, 0.185, -0.03] });
  A(G.cyl(0.04, 0.04, 0.01, 8, { base: true }), '#f1ece0', { at: [0.42, 0.11, 0] });
  A(G.cyl(0.006, 0.006, 0.04, 4, { base: true }), '#3a3f45', { at: [0.42, 0.07, 0] });
  for (const e of [-1, 1]) A(G.box(0.03, 0.03, 0.03, { base: true }), '#c2483e', { at: [0.42 + e * 0.07, 0.07, 0] });
  A(G.box(0.012, 0.012, 0.012), '#d9d9d9', { at: [0.72, 0.09, 0] });
}

// Golden-hour glitter on the water: short bright dashes, drifting.
let _glitter = null;
function glitterTex() {
  if (_glitter) return _glitter;
  _glitter = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const rng = mulberry(77);
    for (let i = 0; i < 170; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const l = 5 + rng() * 20;
      c.fillStyle = `rgba(255,${(214 + rng() * 36) | 0},${(160 + rng() * 60) | 0},${0.2 + rng() * 0.6})`;
      c.fillRect(x, y, l, 1.6);
      if (x + l > w) c.fillRect(x - w, y, l, 1.6);
    }
  });
  _glitter.wrapS = _glitter.wrapT = THREE.RepeatWrapping;
  return _glitter;
}

export function field(ctx) {
  const { game, field: F } = ctx;
  const d = F.d;
  const object = new THREE.Group();
  object.name = 'paris-field';
  const b = ctx.bake; // the stage builds it after this
  const anim = [];
  const maxHalf = Math.max(...F.half);
  const xL = F.x(CENTER - maxHalf) - 3.5;
  const xR = F.x(CENTER + maxHalf) + 3.5;

  // lamp posts standing in the hedge, clear of the photo spots
  const far = game.cells[0];
  for (let c = CENTER - F.half[0] - 2; c <= CENTER + F.half[0] + 2; c++) {
    if (!far[c] || far[c].style !== 'hedge') continue;
    if ((far[c - 1] && far[c - 1].style !== 'hedge') || (far[c + 1] && far[c + 1].style !== 'hedge')) continue;
    if ((((c - CENTER) % 3) + 3) % 3 !== 1) continue;
    hedgeLamp(b, F.x(c), F.z(0), 0.95);
  }

  // the river: every run of water rows
  let w0 = -1;
  let w1 = -1;
  game.rows.forEach((r, i) => {
    if (r.kind !== 'water') return;
    if (w0 < 0) w0 = i;
    w1 = i;
  });
  if (w0 >= 0) {
    const zA = w0 * d;
    const zB = (w1 + 1) * d;
    const len = zB - zA;
    // stretches of open water between the bridges
    const spans = game.features.filter((f) => f.type === 'bridge').map((f) => [F.x(f.c0) - 0.5, F.x(f.c1) + 0.5]).sort((p, q) => p[0] - q[0]);
    const open = [];
    let x = xL;
    for (const [a, e] of spans) {
      if (a > x) open.push([x, a]);
      x = Math.max(x, e);
    }
    if (xR > x) open.push([x, xR]);
    // the far quay wall in pale limestone, with courses, weed and mooring rings
    let k = 0;
    for (const [a, e] of open) {
      const w = e - a - 0.04;
      const mx = (a + e) / 2;
      b.add(G.box(w, P - WY, 0.012), '#c6b999', { at: [mx, (P + WY) / 2, zA + 0.017], to: '#e8dec6' });
      for (const y of [0.13, 0.26]) b.add(G.box(w, 0.006, 0.004), '#ad9f80', { at: [mx, WY + y, zA + 0.024] });
      b.add(G.box(w, 0.05, 0.004), '#66735a', { at: [mx, WY + 0.025, zA + 0.024] });
      for (let rx = a + 0.75; rx < e - 0.3; rx += 1.5) b.add(G.torus(0.035, 0.009, 4, 8), '#2b2f33', { at: [rx, WY + 0.2, zA + 0.03] });
      // houseboats moored along it
      if (e - a > 3) {
        for (let hx = a + 1.5; hx < e - 1.3; hx += 4.4) houseboat(placer(b, hx, WY, zA + 0.2, k % 2 ? Math.PI : 0, 1), k++);
      }
    }
    // boats under way: downstream on the far side, upstream on the near side.
    // Each lane is one baked mesh that slides and wraps by its own period.
    const sb = 1 + (0.25 * (d - 1)) / 0.7;
    const period = 17;
    const n = Math.ceil((xR - xL) / period) + 1;
    const laneA = new Bake();
    const laneB = new Bake();
    const zLA = zA + len * 0.375;
    const zLB = zA + len * 0.625;
    for (let i = 0; i < n; i++) {
      const x0 = xL + i * period;
      bateauMouche(placer(laneA, x0 + 1.5, WY, zLA, 0, sb), i);
      launch(placer(laneA, x0 + 10.5, WY, zLA, 0, sb), i);
      barge(placer(laneB, x0 + 4, WY, zLB, Math.PI, sb), i);
      launch(placer(laneB, x0 + 12.5, WY, zLB, Math.PI, sb), i + 1);
    }
    const gA = laneA.build();
    const gB = laneB.build();
    gA.name = 'paris-boats-a';
    gB.name = 'paris-boats-b';
    object.add(gA, gB);
    anim.push((t) => {
      gA.position.x = ((t * 0.22) % period) - period;
      gB.position.x = -((t * 0.16) % period);
    });
    // glitter
    const tex = glitterTex();
    tex.repeat.set((xR - xL) / 3.4, len / 1.5);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(xR - xL, len - 0.06), mat);
    gl.rotation.x = -Math.PI / 2;
    gl.position.set((xL + xR) / 2, WY + 0.006, (zA + zB) / 2);
    gl.name = 'paris-glitter';
    object.add(gl);
    anim.push((t) => {
      tex.offset.x = t * 0.025;
      mat.opacity = 0.62 + 0.14 * Math.sin(t * 1.7);
    });
  }

  return {
    object,
    update(t) {
      for (let i = 0; i < anim.length; i++) anim[i](t);
    },
  };
}
