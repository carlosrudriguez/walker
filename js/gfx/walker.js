// The walker: a cheerful tourist in a straw sun hat, red jacket and blue
// backpack, with a camera round the neck. Built from a few rigid parts (legs,
// torso, arms, head, face, hat, camera) that are posed in code every frame.
//
// Contract: createWalker(character?, seat?) returns { object, update(s) }.
//   character: 'Man' | 'Woman' | 'Non-binary' (hair, hat colours and shape;
//   omitted gives the default tourist); seat: 0 | 1, the pass-and-play hat band.
//   s is
//   { t, dt, x, y, z, k, hopping, face, state, stateT, cause, knock, deadX, deadY, deadZ }
//   x/z: position in cells (centre of the walker), y: ground height under them
//   k: 0..1 progress through the current hop, hopping: true while in the air
//   face: 'up' | 'down' | 'left' | 'right' ('up' is away from the camera, -z)
//   state: 'idle' | 'hop' | 'photo' | 'dead'; stateT counts down in seconds
//   (dead lasts 1.15 s, photo 1.0 s); cause: 'hit' | 'time'; knock: -1 | 0 | 1,
//   the x direction of the vehicle that hit them; deadX/deadY/deadZ: where it happened.
//
// Local axes of the figure: +z is the way they face, +y is up, feet on y = 0.
//
// Draw calls: ground marker, two legs, torso, two arms, head, face, hat and
// camera make ten; the flash, the stars and the dust add at most three more
// for a moment. About 5,900 triangles.

import { THREE, Bake, G, canvasTex } from './kit.js';
import { PAVE_H, DECK_H } from './ground.js';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';

const SCALE = 0.9; // the rig is modelled 0.86 tall; this brings it to about 0.77
const HIP = 0.25; // hip height in rig units
const NECK = 0.3; // neck above the hip
const PIVOT = 0.42; // centre of mass, the pivot of the tumble
const YAW = { up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 };
const DEAD_TIME = 1.15;
const PHOTO_TIME = 1.0;
const HAT_Y = 0.215; // hat height above the neck
const HAT_TILT = -0.28; // worn pushed back, so the face shows from above
const MARK = 0.84; // size of the ground marker
const RAMP_Y = (PAVE_H + DECK_H) / 2; // where the stage stands the walker on a bridge ramp
const SHOULDER = 0.18; // shoulders: x either side, and y above the hip
const SHOULDER_Y = 0.25;
const ARM = 0.192; // shoulder to the middle of the hand
const STARS = 5;
const PUFFS = 7;
const TAU = Math.PI * 2;

const C = {
  skin: '#f3bd92',
  skinDark: '#e7a27c',
  cheek: '#f58f86',
  hair: '#7b4424',
  hairHi: '#96592f',
  eye: '#2b1f1a',
  mouth: '#8a2a2a',
  tongue: '#f27c8c',
  straw: '#dba63c',
  strawHi: '#f4d47c',
  strawDark: '#b98428',
  strawUnder: '#84571f',
  rim: '#7a4f1a',
  band: '#d5150f',
  bandDark: '#8e0d0a',
  feather: '#18a79c',
  jacket: '#cc1f22',
  jacketHi: '#e8322c',
  jacketDark: '#a3160f',
  cream: '#fff3da',
  shorts: '#cfae74',
  shortsDark: '#a98a52',
  sock: '#ffffff',
  boot: '#8b4a26',
  bootDark: '#5e2f17',
  sole: '#ecdcb6',
  pack: '#1f5fd0',
  packHi: '#4f93ff',
  packDark: '#163f95',
  roll: '#ffc531',
  rollDark: '#d9930f',
  bottle: '#bfe9ff',
  camBody: '#30343c',
  camDark: '#16181d',
  silver: '#d5dae2',
  lens: '#8fe0ff',
  lensDeep: '#2a6fd0',
  map: '#fff6dc',
  mapBlue: '#58b4e8',
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (k, a, b) => clamp01((k - a) / (b - a));
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
// 0 → 1 → 0: rises over `e` after a, holds, falls over `e` before b
const bump = (x, a, b, e = 0.3) => ease(seg(x, a, a + e)) * (1 - ease(seg(x, b - e, b)));
function turnTo(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// rounded box with a chosen number of corner segments (the kit's has three)
const rb = (w, h, d, r, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2, h / 2, d / 2));
const AX = [Math.PI / 2, 0, 0]; // lays a cylinder along z, its top to the front
const AZ = [0, 0, Math.PI / 2]; // lays a cylinder along x

// One material for the whole figure: soft vinyl-toy sheen, plus a little
// self-illumination and a pale rim so the walker never sinks into dark
// asphalt or a dusk scene.
function walkerMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        float wRim = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * (0.1 + 0.3 * wRim) + vec3(1.0, 0.95, 0.85) * wRim * 0.1;
      }`,
    );
  };
  m.customProgramCacheKey = () => 'walker-toy';
  return m;
}

function meshOf(bake, mat) {
  const mesh = bake.build().children[0];
  mesh.removeFromParent();
  mesh.material = mat;
  return mesh;
}

// side: +1 for the leg on +x, -1 for the other
function buildLeg(mat, side) {
  const b = new Bake();
  // shorts leg with a turned-up hem and a cargo pocket on the outside
  b.add(G.cyl(0.064, 0.071, 0.11, 10, { open: true }), C.shorts, { at: [0, -0.04, 0] });
  b.add(G.cyl(0.075, 0.075, 0.02, 10, { open: true }), C.shortsDark, { at: [0, -0.089, 0] });
  b.add(G.box(0.012, 0.046, 0.06), C.shortsDark, { at: [side * 0.066, -0.05, 0.002] });
  b.add(G.box(0.016, 0.014, 0.066), C.shorts, { at: [side * 0.067, -0.03, 0.002] });
  // knee
  b.add(G.cyl(0.042, 0.044, 0.08, 8, { open: true }), C.skin, { at: [0, -0.125, 0] });
  // sock with two stripes
  b.add(G.cyl(0.051, 0.051, 0.046, 10, { open: true }), C.sock, { at: [0, -0.156, 0] });
  b.add(G.cyl(0.0535, 0.0535, 0.009, 10, { open: true }), C.band, { at: [0, -0.141, 0] });
  b.add(G.cyl(0.0535, 0.0535, 0.006, 10, { open: true }), C.pack, { at: [0, -0.153, 0] });
  // boot: upper, darker toe cap, padded cuff, tongue, laces, heel tab
  b.add(rb(0.108, 0.08, 0.165, 0.036, 1), C.boot, { at: [0, -0.197, 0.024] });
  b.add(G.sphere(0.05, 8, 5), C.bootDark, { at: [0, -0.203, 0.079], scale: [1.04, 0.66, 0.74] });
  b.add(G.cyl(0.058, 0.058, 0.014, 10, { open: true }), C.bootDark, { at: [0, -0.166, 0] });
  b.add(G.box(0.05, 0.012, 0.062), C.bootDark, { at: [0, -0.158, 0.056], rot: [0.22, 0, 0] });
  for (let i = 0; i < 3; i++) {
    b.add(G.box(0.064, 0.008, 0.01), C.cream, { at: [0, -0.153 - i * 0.0045, 0.04 + i * 0.02], rot: [0.22, 0, 0] });
  }
  b.add(G.box(0.018, 0.03, 0.008), C.band, { at: [0, -0.166, -0.058] });
  // pale midsole and a dark tread
  b.add(rb(0.118, 0.03, 0.18, 0.012, 1), C.sole, { at: [0, -0.231, 0.026] });
  b.add(G.box(0.106, 0.008, 0.168), C.bootDark, { at: [0, -0.246, 0.026] });
  return meshOf(b, mat);
}

function buildArm(mat, side) {
  const b = new Bake();
  b.add(G.sphere(0.057, 8, 5), C.jacketHi, { at: [0, 0, 0] });
  b.add(G.cyl(0.056, 0.05, 0.15, 10, { open: true }), C.jacket, { at: [0, -0.075, 0], to: C.jacketHi });
  // sporty stripe round the sleeve, and a knitted cuff
  b.add(G.cyl(0.0565, 0.0555, 0.013, 10, { open: true }), C.cream, { at: [0, -0.052, 0] });
  b.add(G.cyl(0.055, 0.055, 0.028, 10, { open: true }), C.cream, { at: [0, -0.152, 0] });
  // mitten hand with a thumb at the front
  b.add(G.sphere(0.047, 8, 5), C.skin, { at: [0, -0.192, 0], scale: [0.9, 1.04, 1] });
  b.add(G.sphere(0.021, 6, 4), C.skin, { at: [-side * 0.026, -0.184, 0.036], scale: [0.9, 1.35, 1] });
  return meshOf(b, mat);
}

function buildTorso(mat) {
  const b = new Bake();
  // shorts and jacket
  b.add(rb(0.275, 0.1, 0.2, 0.045, 1), C.shorts, { at: [0, 0.005, 0] });
  b.add(rb(0.315, 0.27, 0.225, 0.075, 2), C.jacket, { at: [0, 0.165, 0], to: C.jacketHi });
  b.add(rb(0.294, 0.032, 0.204, 0.015, 1), C.jacketDark, { at: [0, 0.05, 0] });
  // zip with a silver pull
  b.add(G.box(0.014, 0.2, 0.012), C.cream, { at: [0, 0.165, 0.11] });
  b.add(G.box(0.022, 0.026, 0.01), C.silver, { at: [0, 0.248, 0.117] });
  // shirt neckline, two collar flaps and the neck
  b.add(G.torus(0.074, 0.022, 4, 10), C.cream, { at: [0, 0.292, 0.004], rot: AX });
  for (const sx of [-1, 1]) {
    b.add(G.box(0.074, 0.014, 0.05), C.jacketHi, { at: [sx * 0.058, 0.3, 0.082], rot: [0.62, sx * 0.5, sx * -0.3] });
    // hip pockets: patch, flap and button
    b.add(G.box(0.058, 0.05, 0.008), C.jacketDark, { at: [sx * 0.076, 0.108, 0.1125] });
    b.add(G.box(0.064, 0.022, 0.012), C.jacketHi, { at: [sx * 0.076, 0.136, 0.1135] });
    b.add(G.sphere(0.0075, 6, 4), C.cream, { at: [sx * 0.076, 0.132, 0.121] });
  }
  b.add(G.cyl(0.052, 0.056, 0.06, 10, { open: true }), C.skin, { at: [0, 0.3, 0] });
  // a folded city map poking out of a pocket
  b.add(G.box(0.044, 0.094, 0.014), C.map, { at: [-0.098, 0.166, 0.124], rot: [0, 0, 0.24] });
  b.add(G.box(0.045, 0.018, 0.016), C.mapBlue, { at: [-0.107, 0.2, 0.124], rot: [0, 0, 0.24] });
  b.add(G.box(0.008, 0.056, 0.016), C.band, { at: [-0.094, 0.166, 0.124], rot: [0, 0, 0.6] });

  // backpack: body, flap with two buckled straps, zipped pocket, badge and tag
  b.add(rb(0.26, 0.25, 0.15, 0.055, 2), C.pack, { at: [0, 0.158, -0.17], to: C.packHi });
  b.add(rb(0.215, 0.1, 0.04, 0.016, 1), C.packHi, { at: [0, 0.222, -0.238] });
  b.add(rb(0.165, 0.09, 0.05, 0.02, 1), C.packDark, { at: [0, 0.098, -0.242] });
  b.add(G.box(0.12, 0.008, 0.006), C.silver, { at: [0, 0.127, -0.2675] });
  b.add(G.box(0.012, 0.022, 0.008), C.roll, { at: [0.052, 0.118, -0.269] });
  b.add(G.cyl(0.018, 0.018, 0.006, 8), C.cream, { at: [-0.04, 0.088, -0.268], rot: AX });
  b.add(G.cyl(0.011, 0.011, 0.008, 6), C.band, { at: [-0.04, 0.088, -0.269], rot: AX });
  b.add(G.box(0.03, 0.042, 0.006), C.band, { at: [-0.108, 0.058, -0.248], rot: [0, 0, 0.3] });
  for (const sx of [-1, 1]) {
    b.add(G.box(0.022, 0.118, 0.008), C.packDark, { at: [sx * 0.062, 0.204, -0.2595] });
    b.add(G.box(0.032, 0.026, 0.012), C.roll, { at: [sx * 0.062, 0.166, -0.262] });
  }
  // water bottle in one side pocket, a rolled poster in the other
  b.add(G.cyl(0.038, 0.038, 0.07, 8, { open: true }), C.packDark, { at: [0.148, 0.075, -0.165] });
  b.add(G.cyl(0.032, 0.032, 0.13, 8), C.bottle, { at: [0.148, 0.115, -0.165] });
  b.add(G.cyl(0.0335, 0.0335, 0.03, 8, { open: true }), C.sock, { at: [0.148, 0.135, -0.165] });
  b.add(G.cyl(0.02, 0.025, 0.03, 8), C.packHi, { at: [0.148, 0.193, -0.165] });
  b.add(G.cyl(0.036, 0.036, 0.07, 8, { open: true }), C.packDark, { at: [-0.146, 0.075, -0.165] });
  b.add(G.cyl(0.022, 0.022, 0.21, 8), C.map, { at: [-0.15, 0.165, -0.165], rot: [0, 0, 0.1] });
  b.add(G.cyl(0.0235, 0.0235, 0.022, 8, { open: true }), C.band, { at: [-0.154, 0.2, -0.165], rot: [0, 0, 0.1] });
  // bedroll strapped on top
  b.add(G.cyl(0.056, 0.056, 0.31, 12), C.roll, { at: [0, 0.322, -0.19], rot: AZ });
  for (const sx of [-1, 1]) {
    b.add(G.cyl(0.059, 0.059, 0.024, 12, { open: true }), C.packDark, { at: [sx * 0.085, 0.322, -0.19], rot: AZ });
    b.add(G.cyl(0.038, 0.038, 0.006, 8), C.rollDark, { at: [sx * 0.157, 0.322, -0.19], rot: AZ });
    // shoulder straps hugging the jacket, each with a silver adjuster
    b.add(
      G.tube(
        [
          [sx * 0.096, 0.07, 0.108],
          [sx * 0.096, 0.2, 0.116],
          [sx * 0.094, 0.283, 0.07],
          [sx * 0.094, 0.306, -0.01],
          [sx * 0.094, 0.27, -0.1],
        ],
        0.017, 8, 5,
      ),
      C.packDark,
    );
    b.add(G.box(0.042, 0.022, 0.014), C.silver, { at: [sx * 0.096, 0.212, 0.128] });
    // camera strap
    b.add(
      G.tube(
        [
          [sx * 0.07, 0.295, -0.03],
          [sx * 0.072, 0.275, 0.085],
          [sx * 0.052, 0.19, 0.122],
          [sx * 0.04, 0.15, 0.126],
        ],
        0.0075, 5, 3,
      ),
      C.camDark,
    );
  }
  return meshOf(b, mat);
}

// The head is modelled on a sphere of radius 0.15 centred at 0.105, then
// enlarged a little: hp() places a point given in those units.
const HF = 1.09;
const hp = (x, y, z) => [x * HF, 0.112 + (y - 0.105) * HF, z * HF];
// a point on the face at (x, y), `out` proud of the skin
const fz = (x, y) => 0.97 * Math.sqrt(Math.max(0, 0.0225 - x * x - ((y - 0.105) / 0.94) ** 2));
const fp = (x, y, out = 0) => hp(x, y, fz(x, y) + out);

function buildHead(mat, character) {
  const b = new Bake();
  b.add(G.sphere(0.15 * HF, 16, 12), C.skin, { at: hp(0, 0.105, 0), scale: [1, 0.94, 0.97] });
  if (character === 'Woman') {
    for (const side of [-1, 1]) {
      b.add(G.sphere(0.072, 8, 6), C.hair, { at: hp(side * 0.135, 0.015, -0.075), scale: [0.7, 1.9, 1] });
    }
  }
  // hair: a cap over the back, tufts at the nape, locks by the ears and a fringe
  b.add(new THREE.SphereGeometry(0.158 * HF, 14, 8, Math.PI - 0.3, Math.PI + 0.6, 0, Math.PI * 0.66), C.hair, { at: hp(0, 0.108, -0.004), to: C.hairHi });
  b.add(G.sphere(0.04 * HF, 6, 4), C.hair, { at: hp(0, 0.022, -0.128), scale: [1.3, 0.9, 0.7] });
  for (const sx of [-1, 1]) {
    b.add(G.sphere(0.036 * HF, 6, 4), C.hair, { at: hp(sx * 0.075, 0.03, -0.112), scale: [1.2, 1, 0.7] });
    b.add(G.sphere(0.03 * HF, 6, 4), C.hair, { at: hp(sx * 0.134, 0.128, 0.05), scale: [0.5, 1.3, 0.9] });
    b.add(G.sphere(0.03 * HF, 6, 4), C.skin, { at: hp(sx * 0.146, 0.092, 0.018), scale: [0.7, 1, 1] });
    b.add(G.sphere(0.028 * HF, 6, 4), C.cheek, { at: hp(sx * 0.093, 0.066, 0.108), scale: [1, 0.72, 0.4] });
  }
  b.add(G.sphere(0.018 * HF, 6, 4), C.skinDark, { at: hp(0, 0.098, 0.146) });
  b.add(G.sphere(0.05 * HF, 6, 4), C.hair, { at: hp(0.035, 0.2, 0.108), scale: [1.5, 0.5, 0.6] });
  b.add(G.sphere(0.045 * HF, 6, 4), C.hairHi, { at: hp(-0.05, 0.196, 0.103), scale: [1.3, 0.5, 0.6] });
  return meshOf(b, mat);
}

// ---- the face: one small mesh per expression, only one is ever drawn ----

function eyeOpen(b, sx, r = 0.027) {
  b.add(G.sphere(r * HF, 8, 6), C.eye, { at: fp(sx * 0.058, 0.112, -0.001), scale: [1, 1.3, 0.5], rot: [0, sx * 0.4, 0] });
  b.add(G.sphere(0.0095 * HF, 5, 4), '#ffffff', { at: fp(sx * 0.058 + 0.009, 0.127, 0.011) });
}
function eyeWide(b, sx) {
  b.add(G.sphere(0.036 * HF, 8, 6), '#ffffff', { at: fp(sx * 0.06, 0.115, -0.002), scale: [1, 1.12, 0.42], rot: [0, sx * 0.4, 0] });
  b.add(G.sphere(0.02 * HF, 6, 5), C.eye, { at: fp(sx * 0.06, 0.113, 0.011), scale: [1, 1, 0.45], rot: [0, sx * 0.4, 0] });
  b.add(G.sphere(0.007 * HF, 5, 4), '#ffffff', { at: fp(sx * 0.06 + 0.007, 0.122, 0.019) });
}
// closed and smiling: ∩
function eyeArc(b, sx) {
  b.add(G.torus(0.023 * HF, 0.0068 * HF, 4, 8, Math.PI), C.eye, { at: fp(sx * 0.058, 0.103, 0.003), rot: [0, sx * 0.4, 0] });
}
function eyeSpiral(b, sx) {
  const pts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 3.7 * sx;
    const r = 0.004 + 0.027 * (i / 18);
    pts.push([Math.cos(a) * r * HF, Math.sin(a) * r * HF, 0]);
  }
  b.add(G.tube(pts, 0.0052 * HF, 20, 4), C.eye, { at: fp(sx * 0.06, 0.112, 0.004), rot: [0, sx * 0.4, 0] });
}
// tilt > 0 lifts the outer end
function brow(b, sx, y, tilt) {
  b.add(G.box(0.044 * HF, 0.0105 * HF, 0.009 * HF), C.hair, { at: fp(sx * 0.06, y, 0.002), rot: [-0.3, sx * 0.42, sx * tilt] });
}
function mouthSmile(b, r = 0.032) {
  b.add(G.torus(r * HF, 0.0078 * HF, 5, 10, Math.PI), C.eye, { at: fp(0, 0.081, -0.003), rot: [0.2, 0, Math.PI] });
}
function mouthOpen(b, y, w, h) {
  b.add(G.sphere(0.02 * HF, 8, 5), C.mouth, { at: fp(0, y, -0.001), scale: [w, h, 0.4] });
}

function buildFaces(mat) {
  const make = (draw) => {
    const b = new Bake();
    draw(b);
    const m = meshOf(b, mat);
    m.castShadow = false;
    m.visible = false;
    return m;
  };
  return {
    // cheerful
    happy: make((b) => {
      for (const sx of [-1, 1]) {
        eyeOpen(b, sx);
        brow(b, sx, 0.153, -0.14);
      }
      mouthSmile(b);
    }),
    blink: make((b) => {
      for (const sx of [-1, 1]) {
        eyeArc(b, sx);
        brow(b, sx, 0.15, -0.14);
      }
      mouthSmile(b);
    }),
    // wide-eyed, mid-hop
    wow: make((b) => {
      for (const sx of [-1, 1]) {
        eyeWide(b, sx);
        brow(b, sx, 0.166, -0.08);
      }
      mouthOpen(b, 0.069, 0.85, 1.05);
    }),
    // delighted: eyes shut with joy, a big open grin
    delight: make((b) => {
      for (const sx of [-1, 1]) {
        eyeArc(b, sx);
        brow(b, sx, 0.158, 0.1);
      }
      mouthOpen(b, 0.072, 2.0, 1.4);
      b.add(G.box(0.052 * HF, 0.012 * HF, 0.006 * HF), '#ffffff', { at: fp(0, 0.087, 0.006), rot: [0.15, 0, 0] });
      b.add(G.sphere(0.016 * HF, 6, 4), C.tongue, { at: fp(0, 0.057, 0.004), scale: [1.3, 0.7, 0.4] });
    }),
    // knocked silly
    dizzy: make((b) => {
      for (const sx of [-1, 1]) {
        eyeSpiral(b, sx);
        brow(b, sx, 0.158, sx > 0 ? 0.4 : -0.3);
      }
      mouthOpen(b, 0.066, 1.25, 0.8);
    }),
    // out of time
    sad: make((b) => {
      for (const sx of [-1, 1]) {
        eyeOpen(b, sx, 0.024);
        brow(b, sx, 0.156, -0.5);
      }
      b.add(G.torus(0.022 * HF, 0.0075 * HF, 5, 8, Math.PI), C.eye, { at: fp(0, 0.058, -0.002), rot: [-0.2, 0, 0] });
      b.add(G.sphere(0.016 * HF, 6, 5), '#8fd4ff', { at: fp(0.116, 0.152, 0.01), scale: [0.8, 1.45, 0.6] });
    }),
  };
}

function buildHat(mat, character, seat) {
  const palette = { ...C };
  if (character === 'Woman') Object.assign(palette, { straw: '#db4763', strawHi: '#ffb8bc', strawDark: '#9a2950' });
  if (character === 'Non-binary') Object.assign(palette, { straw: '#6154bc', strawHi: '#c3afff', strawDark: '#403283' });
  if (seat != null) palette.band = seat ? '#0cdcd4' : '#ffbd12';
  const b = new Bake();
  // two surfaces of revolution: a dark underside, so the brim has an edge from
  // any angle, and the straw top: brim, crown wall, crown
  b.add(G.lathe([[0.001, -0.012], [0.226, -0.034], [0.241, -0.03]], 20), palette.strawUnder);
  b.add(
    G.lathe([[0.241, -0.03], [0.234, -0.018], [0.146, -0.002], [0.14, 0.03], [0.131, 0.08], [0.108, 0.102], [0.055, 0.112], [0.001, 0.113]], 20),
    palette.straw,
    { to: palette.strawHi },
  );
  // dark rolled edge: the outline that keeps the hat readable on pale paving
  b.add(G.torus(0.239, 0.015, 3, 20), palette.rim, { at: [0, -0.027, 0], rot: AX });
  // a darker outer band on the brim and a ring of the weave on the crown
  b.add(G.lathe([[0.2355, -0.0166], [0.203, -0.0107]], 20), palette.strawDark);
  b.add(G.lathe([[0.086, 0.1077], [0.074, 0.11]], 16), palette.strawDark);
  // a broad red band with a dark lower edge
  b.add(G.cyl(0.137, 0.1495, 0.068, 20, { open: true }), palette.band, { at: [0, 0.034, 0] });
  b.add(G.cyl(0.1525, 0.1535, 0.011, 20, { open: true }), palette.bandDark, { at: [0, 0.0035, 0] });
  // a bow with two tails at the back
  b.add(G.sphere(0.024, 6, 4), palette.bandDark, { at: [0, 0.03, -0.152] });
  for (const sx of [-1, 1]) {
    b.add(G.cone(0.033, 0.066, 6), palette.band, { at: [sx * 0.043, 0.032, -0.147], rot: [0, 0, sx * Math.PI / 2], scale: [1, 1, 0.5] });
    b.add(G.box(0.024, 0.006, 0.075), palette.band, { at: [sx * 0.024, -0.003, -0.188], rot: [0.16, sx * -0.3, 0] });
  }
  // a feather tucked into the band
  b.add(G.cone(0.02, 0.12, 5), palette.feather, { at: [0.142, 0.074, -0.04], rot: [-0.45, 0, -0.3], scale: [1, 1, 0.3] });
  return meshOf(b, mat);
}

function buildCamera(mat) {
  const b = new Bake();
  b.add(rb(0.128, 0.082, 0.056, 0.016, 1), C.camBody);
  b.add(G.box(0.132, 0.024, 0.06), C.silver, { at: [0, 0.034, 0] });
  b.add(G.box(0.03, 0.056, 0.012), C.camDark, { at: [-0.047, -0.012, 0.027] });
  // lens: barrel, focus ring, front element with a glint
  b.add(G.cyl(0.036, 0.041, 0.04, 12, { open: true }), C.camDark, { at: [0.012, -0.008, 0.046], rot: AX });
  b.add(G.cyl(0.0395, 0.0395, 0.012, 12, { open: true }), C.silver, { at: [0.012, -0.008, 0.056], rot: AX });
  b.add(new THREE.CircleGeometry(0.036, 12), C.camDark, { at: [0.012, -0.008, 0.066] });
  b.add(new THREE.CircleGeometry(0.027, 12), C.lens, { at: [0.012, -0.008, 0.068] });
  b.add(new THREE.CircleGeometry(0.014, 8), C.lensDeep, { at: [0.012, -0.008, 0.07] });
  b.add(G.sphere(0.006, 5, 4), '#ffffff', { at: [0.022, 0.002, 0.071] });
  // viewfinder hump, flash, shutter button, strap lugs and the screen on the back
  b.add(G.box(0.04, 0.02, 0.04), C.camBody, { at: [0.012, 0.056, 0] });
  b.add(G.box(0.038, 0.026, 0.034), C.silver, { at: [-0.038, 0.054, 0.004] });
  b.add(G.box(0.03, 0.018, 0.006), '#fff6c8', { at: [-0.038, 0.054, 0.022] });
  b.add(G.cyl(0.011, 0.011, 0.012, 8), C.band, { at: [0.048, 0.053, 0.004] });
  for (const sx of [-1, 1]) b.add(G.box(0.01, 0.014, 0.016), C.silver, { at: [sx * 0.067, 0.03, 0] });
  b.add(G.box(0.072, 0.046, 0.004), '#40536e', { at: [0.006, -0.008, -0.029] });
  return meshOf(b, mat);
}

function markerTexture() {
  return canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const r = w / 2;
    // soft contact shadow
    const g = c.createRadialGradient(r, r, 0, r, r, r * 0.6);
    g.addColorStop(0, 'rgba(10,14,26,0.74)');
    g.addColorStop(0.55, 'rgba(10,14,26,0.46)');
    g.addColorStop(1, 'rgba(10,14,26,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // a double ring, dark outside and pale inside: one of the two always
    // stands out, on dark asphalt and on pale paving alike
    c.lineWidth = w * 0.034;
    c.strokeStyle = 'rgba(16,24,52,0.5)';
    c.beginPath();
    c.arc(r, r, r * 0.79, 0, TAU);
    c.stroke();
    c.lineWidth = w * 0.026;
    c.strokeStyle = 'rgba(255,250,232,0.9)';
    c.beginPath();
    c.arc(r, r, r * 0.73, 0, TAU);
    c.stroke();
  });
}

function flashTexture() {
  return canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const r = w / 2;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.16, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.38, 'rgba(255,246,200,0.42)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // star streaks
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(r, r);
      c.rotate((i * Math.PI) / 4);
      const len = i % 2 ? r * 0.62 : r * 0.98;
      const s = c.createLinearGradient(-len, 0, len, 0);
      s.addColorStop(0, 'rgba(255,255,255,0)');
      s.addColorStop(0.5, 'rgba(255,255,255,0.95)');
      s.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = s;
      c.beginPath();
      c.moveTo(-len, 0);
      c.quadraticCurveTo(0, -r * 0.07, len, 0);
      c.quadraticCurveTo(0, r * 0.07, -len, 0);
      c.fill();
      c.restore();
    }
  });
}

function starTexture() {
  return canvasTex(64, 64, (c, w) => {
    c.clearRect(0, 0, w, w);
    const r = w / 2;
    c.translate(r, r + 1);
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = (i % 2 ? 0.42 : 0.86) * r;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.strokeStyle = '#c96a00';
    c.lineWidth = w * 0.12;
    c.stroke();
    c.fillStyle = '#ffd93b';
    c.fill();
    c.fillStyle = '#fff7c2';
    c.beginPath();
    c.arc(-r * 0.1, -r * 0.12, r * 0.2, 0, TAU);
    c.fill();
  });
}

function dustTexture() {
  return canvasTex(64, 64, (c, w) => {
    c.clearRect(0, 0, w, w);
    const r = w / 2;
    const g = c.createRadialGradient(r, r * 0.9, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,252,240,1)');
    g.addColorStop(0.5, 'rgba(246,238,220,0.96)');
    g.addColorStop(0.78, 'rgba(196,180,156,0.6)');
    g.addColorStop(1, 'rgba(170,152,130,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
}

// A handful of camera-facing points whose positions are rewritten in place.
// `size` is in PointsMaterial units: about 3.7 of them make one cell here.
function makePoints(n, map, size) {
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const mat = new THREE.PointsMaterial({ map, size, sizeAttenuation: true, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.visible = false;
  pts.renderOrder = 19;
  return pts;
}

export function createWalker(character, seat) {
  const mat = walkerMaterial();
  const object = new THREE.Group();

  // ground marker: contact shadow plus a double ring
  const markerMat = new THREE.MeshBasicMaterial({ map: markerTexture(), transparent: true, depthWrite: false, toneMapped: false, fog: false });
  markerMat.polygonOffset = true;
  markerMat.polygonOffsetFactor = -4;
  markerMat.polygonOffsetUnits = -6;
  const markerGeo = new THREE.PlaneGeometry(1, 1);
  markerGeo.rotateX(-Math.PI / 2);
  const marker = new THREE.Mesh(markerGeo, markerMat);
  marker.renderOrder = 2;
  object.add(marker);

  // root: position, heading, tumble.  rig: squash, stretch and lean about the feet.
  const root = new THREE.Group();
  root.rotation.order = 'ZYX';
  const rig = new THREE.Group();
  root.add(rig);
  object.add(root);

  const legs = [buildLeg(mat, 1), buildLeg(mat, -1)]; // [0] on +x, [1] on -x
  legs[0].position.set(0.078, HIP, 0);
  legs[1].position.set(-0.078, HIP, 0);
  rig.add(legs[0], legs[1]);

  const torso = buildTorso(mat);
  rig.add(torso);
  const arms = [buildArm(mat, 1), buildArm(mat, -1)];
  torso.add(arms[0], arms[1]);
  const head = buildHead(mat, character);
  torso.add(head);
  const faces = buildFaces(mat);
  const faceList = Object.values(faces);
  for (const f of faceList) head.add(f);
  const hat = buildHat(mat, character, seat);
  if (character === 'Non-binary') hat.geometry.scale(0.82, 1.45, 0.82);
  head.add(hat);
  const cam = buildCamera(mat);
  torso.add(cam);

  const flashMat = new THREE.SpriteMaterial({
    map: flashTexture(), blending: THREE.AdditiveBlending, transparent: true,
    depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  });
  const flash = new THREE.Sprite(flashMat);
  flash.position.set(-0.03, 0.05, 0.03);
  flash.renderOrder = 20;
  flash.visible = false;
  cam.add(flash);

  // the hat that flies off when a vehicle hits the walker
  const flyHat = new THREE.Mesh(hat.geometry, mat);
  flyHat.visible = false;
  flyHat.castShadow = true;
  object.add(flyHat);

  // stars (dizzy, sparkle, burst) and dust (landings, the final puff)
  const stars = makePoints(STARS, starTexture(), 0.7);
  const dust = makePoints(PUFFS, dustTexture(), 1);
  const starPos = stars.geometry.attributes.position;
  const dustPos = dust.geometry.attributes.position;
  object.add(dust, stars);

  for (const m of [...legs, torso, ...arms, head, hat, cam]) {
    m.castShadow = true;
    m.receiveShadow = false;
  }

  let yaw = Math.PI;
  let yaw0 = Math.PI; // heading when the current special state began
  let first = true;
  let prevState = '';
  let prevHopping = false;
  let step = 1; // which leg leads; flips every hop
  let landT = 9; // seconds since the last landing
  let lift = 0;
  let fromY = 0; // where the current hop started
  let fromZ = 0;
  let slope = 0; // dy/dz of the bridge ramp last stepped on to
  let rowD = 1; // depth of a row, learnt from the hops
  let zHome = -1e9; // the nearest row the walker has stood in: where they start from
  let prevK = 1; // last frame's hop progress and position
  let prevY = 0;
  let prevZ = 0;

  function rest() {
    root.rotation.set(0, 0, 0);
    root.scale.setScalar(SCALE);
    rig.position.set(0, 0, 0);
    rig.rotation.set(0, 0, 0);
    rig.scale.set(1, 1, 1);
    torso.position.set(0, HIP, 0);
    torso.rotation.set(0, 0, 0);
    torso.scale.set(1, 1, 1);
    head.position.set(0, NECK, 0);
    head.rotation.set(0, 0, 0);
    hat.position.set(0, HAT_Y, -0.006);
    hat.rotation.set(HAT_TILT, 0, 0);
    hat.visible = true;
    legs[0].rotation.set(0, 0, 0);
    legs[1].rotation.set(0, 0, 0);
    arms[0].position.set(SHOULDER, SHOULDER_Y, 0);
    arms[1].position.set(-SHOULDER, SHOULDER_Y, 0);
    arms[0].rotation.set(0, 0, 0.13);
    arms[1].rotation.set(0, 0, -0.13);
    arms[0].scale.y = 1;
    arms[1].scale.y = 1;
    cam.position.set(0, 0.125, 0.15);
    cam.rotation.set(0.14, 0, 0);
    flash.visible = false;
    flyHat.visible = false;
    stars.visible = false;
    dust.visible = false;
    marker.visible = true;
    marker.rotation.x = 0;
    marker.scale.setScalar(MARK);
    markerMat.opacity = 1;
    lift = 0;
  }

  function setFace(which) {
    for (let i = 0; i < faceList.length; i++) faceList[i].visible = faceList[i] === which;
  }

  function squash(sy) {
    const sx = 1 / Math.sqrt(sy);
    rig.scale.set(sx, sy, sx);
  }

  // p: 0..1 through a puff of dust at (x, y, z) on the ground; size 1 is the big one
  function puff(x, y, z, p, size) {
    dust.visible = p > 0 && p < 1;
    if (!dust.visible) return;
    const out = 1 - (1 - p) * (1 - p);
    const a = dustPos.array;
    for (let i = 0; i < PUFFS; i++) {
      const ang = i * 2.399 + 0.4;
      const r = i === 0 ? 0 : (0.1 + 0.42 * out) * (0.7 + 0.3 * ((i * 7) % 3) * 0.5) * size;
      a[i * 3] = x + Math.cos(ang) * r;
      a[i * 3 + 1] = y + (0.08 + (i % 3) * 0.1 * out + 0.16 * out * (i === 0 ? 1.6 : 1)) * size;
      a[i * 3 + 2] = z + Math.sin(ang) * r * 0.8;
    }
    dustPos.needsUpdate = true;
    dust.material.size = (0.7 + 0.95 * out) * size;
    dust.material.opacity = Math.min(1, (1 - p) * 2.2) * (size < 1 ? 0.55 : 0.95);
  }

  // a ring of stars round (x, y, z): radius r, turned by `spin`, each rising by `rise`
  function starRing(x, y, z, r, spin, rise, size, opacity) {
    stars.visible = opacity > 0.01;
    if (!stars.visible) return;
    const a = starPos.array;
    for (let i = 0; i < STARS; i++) {
      const ang = spin + (i / STARS) * TAU;
      a[i * 3] = x + Math.cos(ang) * r;
      a[i * 3 + 1] = y + rise * (0.6 + 0.4 * ((i * 3) % STARS) / STARS) + 0.05 * Math.sin(ang * 2 + spin);
      a[i * 3 + 2] = z + Math.sin(ang) * r * 0.7;
    }
    starPos.needsUpdate = true;
    stars.material.size = size;
    stars.material.opacity = Math.min(1, opacity);
  }

  function idle(s) {
    const t = s.t;
    const br = Math.sin(t * 2.7);
    torso.scale.set(1 + 0.012 * br, 1 + 0.02 * br, 1 + 0.02 * br);
    head.position.y = NECK + 0.006 * br;
    arms[0].rotation.z = 0.14 + 0.035 * br;
    arms[1].rotation.z = -0.14 - 0.035 * br;
    arms[0].rotation.x = 0.05 * Math.sin(t * 1.35);
    arms[1].rotation.x = -0.05 * Math.sin(t * 1.35);
    cam.rotation.x = 0.14 + 0.03 * br;
    // every few seconds: a look to one side, then the other
    const c = t % 6.4;
    const look = 0.62 * bump(c, 2.5, 3.7) - 0.62 * bump(c, 4.0, 5.2);
    head.rotation.y = look;
    head.rotation.z = -look * 0.12;
    torso.rotation.y = look * 0.22;
    // settle after a landing: damped squash, hat and arms follow through
    const q = Math.exp(-landT * 15) * Math.cos(landT * 33);
    squash(1 - 0.17 * q);
    hat.position.y = HAT_Y - 0.014 * q;
    hat.rotation.x = HAT_TILT + 0.08 * q;
    arms[0].rotation.z += 0.3 * q;
    arms[1].rotation.z -= 0.3 * q;
    legs[0].rotation.z = 0.1 * q;
    legs[1].rotation.z = -0.1 * q;
    rig.rotation.x = 0.07 * q;
    setFace(t % 3.7 < 0.13 ? faces.blink : faces.happy);
    // a little dust kicked up by the boots
    if (landT < 0.24) puff(s.x, s.y, s.z, landT / 0.24, 0.42);
  }

  function hop(s, rise) {
    const k = clamp01(s.k);
    const air = Math.sin(k * Math.PI);
    const ant = 1 - seg(k, 0, 0.2);
    const late = seg(k, 0.55, 1);
    // a higher arc when the hop also climbs or drops: kerbs, steps, the bridge ramp
    lift = air * (0.22 + Math.min(0.3, Math.abs(rise) * 0.5));
    squash(1 - 0.13 * ant + 0.15 * air - 0.05 * late * late);
    rig.rotation.x = 0.3 * air + 0.08 * ant - clamp01(rise * 2) * 0.12 * air;
    // stride: one leg reaches forward, the other trails; arms counter-swing
    const lead = step > 0 ? 0 : 1;
    const trail = 1 - lead;
    legs[lead].rotation.x = -1.0 * air;
    legs[trail].rotation.x = 0.8 * air;
    arms[trail].rotation.x = -1.1 * air;
    arms[lead].rotation.x = 0.9 * air;
    arms[0].rotation.z = 0.13 + 0.4 * air;
    arms[1].rotation.z = -0.13 - 0.4 * air;
    head.rotation.x = -0.14 * air;
    hat.position.y = HAT_Y + 0.02 * air;
    hat.rotation.x = HAT_TILT - 0.1 * air;
    cam.rotation.x = 0.14 - 0.5 * air;
    cam.position.y = 0.125 + 0.03 * air;
    marker.scale.setScalar(MARK * (1 - 0.24 * air));
    markerMat.opacity = 1 - 0.3 * air;
    setFace(faces.wow);
  }

  // A holiday snap with the sights behind: turn to the player, hold the camera
  // out at arm's length, wave, flash, and jump for joy.
  function photo(s) {
    const k = clamp01(1 - s.stateT / PHOTO_TIME);
    const up = ease(seg(k, 0.04, 0.26)) * (1 - ease(seg(k, 0.62, 0.74)));
    const hold = up * (1 - seg(k, 0.36, 0.42));
    // flash: snaps on, then fades
    const f = k < 0.36 ? 0 : k < 0.4 ? seg(k, 0.36, 0.4) : 1 - ease(seg(k, 0.4, 0.68));
    const click = Math.sin(seg(k, 0.37, 0.6) * Math.PI);
    const cheer = ease(seg(k, 0.66, 0.78));
    const c = seg(k, 0.68, 0.99);
    const joy = Math.abs(Math.sin(c * TAU)) * (c < 0.5 ? 0.15 : 0.09);
    lift = 0.11 * click + joy;
    const airb = joy / 0.15;
    const wave = Math.sin(s.t * 20);

    // the camera arm reaches up and out, stretching a little; the other waves
    const ax = lerp(0, -2.34, up);
    const az = lerp(0.13, 0.52, up);
    const len = 1 + 0.38 * up;
    arms[0].rotation.x = ax;
    arms[0].rotation.z = az;
    arms[0].scale.y = len;
    arms[1].rotation.z = lerp(-0.13, -2.3 + 0.16 * wave, up);
    arms[1].rotation.x = -0.25 * up;
    // the camera rides in the raised hand, lens turned back on its owner
    const reach = ARM * len + 0.035;
    const hx = SHOULDER + Math.sin(az) * reach;
    const hy = SHOULDER_Y - Math.cos(az) * Math.cos(ax) * reach;
    const hz = -Math.cos(az) * Math.sin(ax) * reach;
    cam.position.set(lerp(0, hx + 0.01, up), lerp(0.125, hy + 0.03, up), lerp(0.15, hz + 0.02, up));
    cam.rotation.set(lerp(0.14, 0.25, up), -1.95 * up, 0);
    head.rotation.set(-0.12 * up, 0.28 * up, -0.14 * up);
    torso.rotation.z = -0.07 * up;
    torso.rotation.x = -0.06 * up - 0.08 * f;
    squash(1 - 0.07 * hold + 0.1 * click + 0.1 * airb * cheer);
    legs[0].rotation.z = 0.14 * up + 0.2 * click;
    legs[1].rotation.z = -0.14 * up - 0.2 * click;

    // got it! both arms in the air, bouncing
    if (cheer > 0) {
      arms[0].rotation.z = lerp(arms[0].rotation.z, 2.45 + 0.12 * wave, cheer);
      arms[1].rotation.z = lerp(arms[1].rotation.z, -2.45 + 0.12 * wave, cheer);
      arms[0].rotation.x = lerp(arms[0].rotation.x, -0.2, cheer);
      arms[1].rotation.x = lerp(arms[1].rotation.x, -0.2, cheer);
      head.rotation.x = -0.25 * cheer;
      hat.position.y = HAT_Y + 0.03 * airb;
      legs[0].rotation.z = 0.25 * airb;
      legs[1].rotation.z = -0.25 * airb;
      cam.rotation.x = 0.14 - 0.4 * airb * cheer;
    }
    yaw = yaw0 + turnTo(yaw0, 0) * ease(seg(k, 0, 0.16));
    setFace(k < 0.3 ? faces.happy : faces.delight);

    flash.visible = f > 0.01;
    if (flash.visible) {
      flash.scale.setScalar(0.4 + 1.5 * Math.sqrt(f));
      flashMat.opacity = Math.min(1, f * 1.5);
      flashMat.rotation = k * 3;
    }
    // sparkles fly out from the flash
    const sp = seg(k, 0.37, 0.8);
    if (sp > 0 && sp < 1) {
      const out = 1 - (1 - sp) * (1 - sp);
      starRing(s.x + 0.1, s.y + 0.5 + lift, s.z + 0.05, 0.2 + 0.62 * out, 0.6 + sp * 1.4, 0.42 * out, 0.62 * (1 - 0.5 * sp), (1 - sp) * 2.5);
    }
    marker.scale.setScalar(MARK * (1 + 0.5 * f - 0.15 * airb - 0.12 * click));
  }

  function deadHit(s) {
    const k = clamp01(1 - s.stateT / DEAD_TIME);
    const dir = s.knock || 0;
    const roll = dir || 1;
    const t = s.t;
    // thrown in a high arc, one small bounce, then gone in a puff
    const fly = 1 - Math.pow(1 - k, 2.2);
    const k1 = seg(k, 0, 0.6);
    const k2 = seg(k, 0.6, 0.84);
    const h = k < 0.6 ? Math.sin(k1 * Math.PI) * 1.05 : Math.sin(k2 * Math.PI) * 0.26;
    const gone = ease(seg(k, 0.83, 0.9));
    const pop = 1 + 0.28 * (1 - seg(k, 0, 0.1));
    const sc = SCALE * pop * (1 - gone);
    const x = s.deadX + dir * 1.75 * fly;
    const z = s.deadZ + 0.3 * fly;
    root.visible = gone < 1;
    root.position.set(x, s.deadY + h + PIVOT * sc, z);
    root.scale.setScalar(Math.max(0.001, sc));
    rig.position.y = -PIVOT;
    root.rotation.set(0, yaw + roll * k * 5, -roll * (fly * 11.5));
    // spreadeagled and flailing
    const fl = Math.sin(t * 34);
    const fl2 = Math.cos(t * 29);
    arms[0].rotation.set(-0.3 + 0.5 * fl2, 0, 2.2 + 0.45 * fl);
    arms[1].rotation.set(-0.3 - 0.5 * fl2, 0, -2.2 + 0.45 * fl);
    legs[0].rotation.set(0.5 * fl, 0, 0.6 + 0.25 * fl2);
    legs[1].rotation.set(-0.5 * fl, 0, -0.6 + 0.25 * fl2);
    head.rotation.set(-0.25, 0.3 * fl2, 0.2 * fl);
    cam.position.set(0.1 * fl2, 0.2 + 0.05 * fl, 0.24);
    cam.rotation.set(-0.8, 0, 0.6 * fl);
    hat.visible = false;
    setFace(faces.dizzy);
    // the hat pops off, floats down on its own and lies in the road a moment
    flyHat.visible = true;
    const hk = 1 - Math.pow(1 - k, 1.6);
    const wob = 1 - ease(seg(k, 0.62, 0.8));
    const hatGone = ease(seg(k, 0.93, 1));
    flyHat.position.set(
      s.deadX - dir * 0.45 * hk + 0.12 * Math.sin(k * 9) * wob,
      s.deadY + Math.max(0.035, 0.66 + 2.36 * k - 3.94 * k * k),
      s.deadZ + 0.45 * hk,
    );
    flyHat.rotation.set((0.5 * Math.sin(k * 10) + k * 1.2) * wob, k * 7, -dir * (0.4 + 0.5 * Math.sin(k * 8)) * wob);
    flyHat.scale.setScalar(Math.max(0.001, SCALE * (1 - hatGone)));
    // a white pop at the moment of impact
    const hitF = 1 - seg(k, 0, 0.13);
    flash.visible = hitF > 0.01;
    if (flash.visible) {
      flash.scale.setScalar(0.5 + 1.3 * Math.sqrt(1 - hitF));
      flashMat.opacity = hitF;
      flashMat.rotation = 0.4;
    }
    // stars: burst out at the blow, circle the dizzy head, scatter at the end
    const by = s.deadY + h;
    const burst = seg(k, 0.83, 1);
    const sIn = seg(k, 0.02, 0.14);
    const sOut = 1 - (1 - burst) * (1 - burst);
    starRing(x, by + 0.5, z, 0.42 * (1 - (1 - sIn) * (1 - sIn)) + 0.75 * sOut, t * 9, 0.12 + 0.55 * sOut, 0.72 * (1 - 0.45 * burst), sIn * (1 - burst) * 3);
    // and a puff of dust where they come to rest
    puff(x, s.deadY, z, seg(k, 0.8, 1), 1);
    // shadow follows on the ground
    marker.position.set(x, s.deadY + 0.02, z);
    marker.scale.setScalar(Math.max(0.001, MARK * (1 - 0.35 * Math.min(1, h)) * (1 - gone)));
    markerMat.opacity = (1 - 0.5 * Math.min(1, h)) * (1 - gone);
  }

  function deadTime(s) {
    const k = clamp01(1 - s.stateT / DEAD_TIME);
    const t = s.t;
    yaw = yaw0 + turnTo(yaw0, 0) * ease(seg(k, 0, 0.16));
    // out of time: a big shrug at the player, then plop down, deflated
    const shrug = bump(k, 0.06, 0.48, 0.12);
    const sit = ease(seg(k, 0.42, 0.56));
    const plop = seg(k, 0.56, 0.74);
    const bounce = k > 0.56 ? Math.exp(-plop * 6) * Math.sin(plop * 14) : 0;
    const slump = ease(seg(k, 0.52, 0.76));
    const gone = ease(seg(k, 0.87, 0.94));
    arms[0].rotation.z = 0.13 + 1.0 * shrug - 0.05 * slump;
    arms[1].rotation.z = -0.13 - 1.0 * shrug + 0.05 * slump;
    arms[0].rotation.x = -0.35 * shrug - 0.55 * slump;
    arms[1].rotation.x = -0.35 * shrug - 0.55 * slump;
    arms[0].position.y = SHOULDER_Y + 0.035 * shrug;
    arms[1].position.y = SHOULDER_Y + 0.035 * shrug;
    head.rotation.z = 0.28 * shrug * Math.sin(t * 7);
    head.rotation.x = 0.12 * shrug + 0.55 * slump;
    head.position.y = NECK - 0.02 * shrug - 0.012 * slump;
    hat.rotation.x = HAT_TILT + 0.3 * slump;
    hat.position.z = -0.006 + 0.03 * slump;
    // sit: legs swing forward, hips drop to the ground
    legs[0].rotation.set(-1.45 * sit, 0, 0.22 * sit);
    legs[1].rotation.set(-1.45 * sit, 0, -0.22 * sit);
    rig.position.y = -0.185 * sit;
    torso.rotation.x = 0.34 * slump - 0.1 * sit * (1 - slump);
    torso.scale.set(1 + 0.05 * slump, 1 - 0.07 * slump, 1 + 0.05 * slump);
    squash(1 - 0.1 * bounce + 0.04 * shrug);
    cam.rotation.x = 0.14 + 0.4 * slump;
    setFace(faces.sad);
    // gone in a puff of dust and a few stars
    root.visible = gone < 1;
    root.scale.setScalar(Math.max(0.001, SCALE * (1 - gone) * (1 + 0.1 * Math.sin(gone * Math.PI))));
    puff(s.deadX, s.deadY, s.deadZ, seg(k, 0.84, 1), 1);
    const burst = seg(k, 0.87, 1);
    const sOut = 1 - (1 - burst) * (1 - burst);
    starRing(s.deadX, s.deadY + 0.3, s.deadZ, 0.2 + 0.7 * sOut, 1 + burst * 2, 0.5 * sOut, 0.6 * (1 - 0.45 * burst), burst > 0 ? (1 - burst) * 3 : 0);
    marker.scale.setScalar(Math.max(0.001, MARK * (1 + 0.15 * sit) * (1 - gone)));
    markerMat.opacity = 1 - gone;
  }

  const onRamp = (y) => Math.abs(y - RAMP_Y) < 0.04;
  // Stepping on to a ramp sideways tells nothing about its slope, so guess: a
  // ramp by the starting pavement climbs away from the camera, any other
  // climbs towards it.
  const rampGuess = (z) => ((z > zHome - 1.2 ? -1 : 1) * (DECK_H - PAVE_H)) / rowD;

  function update(s) {
    const dt = s.dt || 0;
    const state = s.state;
    const hopping = !!s.hopping && state !== 'dead' && state !== 'photo';

    if (first) {
      yaw = YAW[state === 'photo' ? 'down' : s.face] ?? Math.PI;
      yaw0 = YAW[s.face] ?? Math.PI;
      fromY = prevY = s.y;
      fromZ = prevZ = s.z;
    }
    if (state !== prevState) {
      if (!first) yaw0 = yaw;
      if (prevState === 'dead') {
        // respawned: stand ready, no leftovers
        yaw = YAW[s.face] ?? Math.PI;
        landT = 9;
      } else if (prevState === 'photo') landT = 9;
    }
    // a new hop begins from standing, or straight out of the last one
    const hopK = hopping ? clamp01(s.k) : 1;
    if (hopping && (!prevHopping || hopK < prevK - 0.3)) {
      step = -step;
      if (prevHopping) {
        fromY = prevY;
        fromZ = prevZ;
      }
    }
    if (!hopping && prevHopping) landT = 0;
    else landT += dt;
    prevHopping = hopping;
    prevState = state;
    prevK = hopK;
    prevY = s.y;
    prevZ = s.z;
    first = false;

    rest();
    root.visible = true;

    if (state === 'dead' && s.cause === 'hit') {
      deadHit(s);
      if (onRamp(s.deadY)) marker.rotation.x = -Math.atan(slope);
      return;
    }

    // The ground under the feet. The stage slides y from one cell's height to
    // the next across a hop; the marker instead stays on the surface it is
    // over, changing at the kerb, and leans with the slope of a bridge ramp.
    let rise = 0; // the whole height change of this hop
    let groundY = s.y;
    if (hopping) {
      const k = clamp01(s.k);
      if (k > 0.04) {
        rise = Math.max(-1.5, Math.min(1.5, (s.y - fromY) / k));
        const dz = (s.z - fromZ) / k;
        if (Math.abs(dz) > 0.5) rowD = Math.abs(dz);
        if (onRamp(fromY + rise) && Math.abs(rise) > 0.2) slope = Math.abs(dz) > 0.3 ? (2 * rise) / dz : rampGuess(s.z);
      }
      groundY = k < 0.5 ? fromY : fromY + rise;
    } else if (state !== 'dead') {
      fromY = s.y;
      fromZ = s.z;
      if (s.z > zHome) zHome = s.z;
      if (slope === 0 && onRamp(s.y)) slope = rampGuess(s.z);
    }

    if (state === 'dead') deadTime(s);
    else if (state === 'photo') photo(s);
    else {
      const d = turnTo(yaw, YAW[s.face] ?? Math.PI);
      yaw += dt > 0 ? d * (1 - Math.exp(-dt * 42)) : d;
      if (hopping) hop(s, rise);
      else idle(s);
    }

    const dead = state === 'dead';
    const gx = dead ? s.deadX : s.x;
    const gy = dead ? s.deadY : s.y;
    const gz = dead ? s.deadZ : s.z;
    if (dead) groundY = gy;
    root.position.set(gx, gy + lift, gz);
    root.rotation.y = yaw;
    marker.position.set(gx, groundY + 0.02, gz);
    if (onRamp(groundY)) marker.rotation.x = -Math.atan(slope);
  }

  return { object, update };
}
