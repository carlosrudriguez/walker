// The walker: a cheerful tourist in a straw sun hat, red jacket and blue
// backpack, with a camera round the neck. Built from a few rigid parts (legs,
// torso, arms, head, hat, camera) that are posed in code every frame.
//
// Contract: createWalker() returns { object, update(s) } where s is
//   { t, dt, x, y, z, k, hopping, face, state, stateT, cause, knock, deadX, deadY, deadZ }
//   x/z: position in cells (centre of the walker), y: ground height under them
//   k: 0..1 progress through the current hop, hopping: true while in the air
//   face: 'up' | 'down' | 'left' | 'right' ('up' is away from the camera, -z)
//   state: 'idle' | 'hop' | 'photo' | 'dead'; stateT counts down in seconds
//   (dead lasts 1.15 s, photo 1.0 s); cause: 'hit' | 'time'; knock: -1 | 0 | 1,
//   the x direction of the vehicle that hit them; deadX/deadY/deadZ: where it happened.
//
// Local axes of the figure: +z is the way they face, +y is up, feet on y = 0.

import { THREE, Bake, G, canvasTex } from './kit.js';

const SCALE = 0.9; // the rig is modelled 0.86 tall; this brings it to about 0.77
const HIP = 0.25; // hip height in rig units
const NECK = 0.3; // neck above the hip
const PIVOT = 0.42; // centre of mass, the pivot of the tumble
const YAW = { up: Math.PI, down: 0, left: -Math.PI / 2, right: Math.PI / 2 };
const DEAD_TIME = 1.15;
const PHOTO_TIME = 1.0;
const HAT_Y = 0.215; // hat height above the neck
const HAT_TILT = -0.28; // worn pushed back, so the face shows from above
const MARK = 0.8; // size of the ground marker

const C = {
  skin: '#f3bd92',
  skinDark: '#e09b72',
  cheek: '#f58f86',
  hair: '#7b4424',
  eye: '#2b1f1a',
  straw: '#e6bd5c',
  strawHi: '#f6d98a',
  strawDark: '#c2913c',
  band: '#d9261c',
  jacket: '#cc1f22',
  jacketHi: '#e8322c',
  jacketDark: '#a8170f',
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
  camBody: '#30343c',
  camDark: '#16181d',
  silver: '#d5dae2',
  lens: '#8fe0ff',
};

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (k, a, b) => clamp01((k - a) / (b - a));
const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const outBack = (x) => {
  const y = x - 1;
  return 1 + 2.4 * y * y * y + 1.4 * y * y;
};
// 0 → 1 → 0: rises over `e` after a, holds, falls over `e` before b
const bump = (x, a, b, e = 0.3) => ease(seg(x, a, a + e)) * (1 - ease(seg(x, b - e, b)));
function turnTo(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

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

function buildLeg(mat) {
  const b = new Bake();
  b.add(G.cyl(0.064, 0.07, 0.11, 10), C.shorts, { at: [0, -0.04, 0] });
  b.add(G.cyl(0.071, 0.071, 0.016, 10), C.shortsDark, { at: [0, -0.092, 0] });
  b.add(G.cyl(0.042, 0.044, 0.08, 8), C.skin, { at: [0, -0.125, 0] });
  b.add(G.cyl(0.05, 0.05, 0.04, 10), C.sock, { at: [0, -0.158, 0] });
  b.add(G.cyl(0.052, 0.052, 0.01, 10), C.band, { at: [0, -0.147, 0] });
  b.add(G.rbox(0.108, 0.078, 0.165, 0.036), C.boot, { at: [0, -0.198, 0.024] });
  b.add(G.rbox(0.07, 0.02, 0.06, 0.008), C.bootDark, { at: [0, -0.163, 0.062] });
  b.add(G.rbox(0.116, 0.032, 0.178, 0.014), C.sole, { at: [0, -0.234, 0.026] });
  return meshOf(b, mat);
}

function buildArm(mat) {
  const b = new Bake();
  b.add(G.sphere(0.057, 10, 8), C.jacketHi, { at: [0, 0, 0] });
  b.add(G.cyl(0.056, 0.05, 0.15, 10), C.jacket, { at: [0, -0.075, 0], to: C.jacketHi });
  b.add(G.cyl(0.054, 0.054, 0.026, 10), C.cream, { at: [0, -0.152, 0] });
  b.add(G.sphere(0.047, 10, 8), C.skin, { at: [0, -0.192, 0] });
  return meshOf(b, mat);
}

function buildTorso(mat) {
  const b = new Bake();
  // shorts and jacket
  b.add(G.rbox(0.275, 0.1, 0.2, 0.045), C.shorts, { at: [0, 0.005, 0] });
  b.add(G.rbox(0.315, 0.27, 0.225, 0.075), C.jacket, { at: [0, 0.165, 0], to: C.jacketHi });
  b.add(G.box(0.016, 0.19, 0.012), C.cream, { at: [0, 0.165, 0.109] });
  b.add(G.torus(0.074, 0.024, 6, 14), C.cream, { at: [0, 0.292, 0.004], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.052, 0.056, 0.06, 10), C.skin, { at: [0, 0.3, 0] });
  // backpack with a flap, a pocket and a bedroll strapped on top
  b.add(G.rbox(0.26, 0.25, 0.15, 0.055), C.pack, { at: [0, 0.158, -0.17], to: C.packHi });
  b.add(G.rbox(0.215, 0.1, 0.04, 0.016), C.packHi, { at: [0, 0.222, -0.238] });
  b.add(G.rbox(0.165, 0.09, 0.05, 0.02), C.packDark, { at: [0, 0.098, -0.242] });
  b.add(G.rbox(0.04, 0.036, 0.016, 0.006), C.roll, { at: [0, 0.176, -0.26] });
  b.add(G.cyl(0.034, 0.034, 0.12, 10), '#e9f6ff', { at: [0.148, 0.11, -0.165] });
  b.add(G.cyl(0.02, 0.026, 0.03, 8), C.packHi, { at: [0.148, 0.183, -0.165] });
  b.add(G.cyl(0.056, 0.056, 0.31, 12), C.roll, { at: [0, 0.322, -0.19], rot: [0, 0, Math.PI / 2] });
  for (const sx of [-1, 1]) {
    b.add(G.cyl(0.059, 0.059, 0.024, 12), C.packDark, { at: [sx * 0.085, 0.322, -0.19], rot: [0, 0, Math.PI / 2] });
    b.add(G.cyl(0.04, 0.04, 0.006, 10), C.rollDark, { at: [sx * 0.157, 0.322, -0.19], rot: [0, 0, Math.PI / 2] });
    // shoulder straps hugging the jacket
    b.add(
      G.tube(
        [
          [sx * 0.096, 0.07, 0.108],
          [sx * 0.096, 0.2, 0.116],
          [sx * 0.094, 0.283, 0.07],
          [sx * 0.094, 0.306, -0.01],
          [sx * 0.094, 0.27, -0.1],
        ],
        0.017, 12, 6,
      ),
      C.packDark,
    );
    // camera strap
    b.add(
      G.tube(
        [
          [sx * 0.07, 0.295, -0.03],
          [sx * 0.072, 0.275, 0.085],
          [sx * 0.052, 0.19, 0.122],
          [sx * 0.04, 0.15, 0.126],
        ],
        0.0075, 8, 5,
      ),
      C.camDark,
    );
  }
  return meshOf(b, mat);
}

function buildHead(mat) {
  const b = new Bake();
  // modelled on a head of radius 0.15 centred at 0.105, then enlarged a little
  const f = 1.09;
  const hp = (x, y, z) => [x * f, 0.112 + (y - 0.105) * f, z * f];
  b.add(G.sphere(0.15 * f, 20, 14), C.skin, { at: hp(0, 0.105, 0), scale: [1, 0.94, 0.97] });
  b.add(new THREE.SphereGeometry(0.158 * f, 18, 10, Math.PI - 0.3, Math.PI + 0.6, 0, Math.PI * 0.66), C.hair, { at: hp(0, 0.108, -0.004) });
  for (const sx of [-1, 1]) {
    b.add(G.sphere(0.03 * f, 8, 6), C.skin, { at: hp(sx * 0.146, 0.092, 0.018), scale: [0.7, 1, 1] });
    b.add(G.sphere(0.027 * f, 10, 8), C.eye, { at: hp(sx * 0.058, 0.112, 0.133), scale: [1, 1.3, 0.5] });
    b.add(G.sphere(0.009 * f, 6, 5), '#ffffff', { at: hp(sx * 0.058 + 0.009, 0.126, 0.145) });
    b.add(G.sphere(0.028 * f, 8, 6), C.cheek, { at: hp(sx * 0.093, 0.066, 0.108), scale: [1, 0.72, 0.4] });
  }
  b.add(G.torus(0.03 * f, 0.0075 * f, 5, 10, Math.PI), C.eye, { at: hp(0, 0.079, 0.139), rot: [0.2, 0, Math.PI] });
  b.add(G.sphere(0.016 * f, 8, 6), C.skinDark, { at: hp(0, 0.098, 0.147) });
  // a fringe peeking out under the hat
  b.add(G.sphere(0.05 * f, 8, 6), C.hair, { at: hp(0.035, 0.2, 0.108), scale: [1.5, 0.5, 0.6] });
  b.add(G.sphere(0.045 * f, 8, 6), C.hair, { at: hp(-0.05, 0.196, 0.103), scale: [1.3, 0.5, 0.6] });
  return meshOf(b, mat);
}

function buildHat(mat) {
  const b = new Bake();
  // one surface of revolution: underside, brim edge, brim top, crown
  b.add(
    G.lathe(
      [
        [0.001, -0.012], [0.12, -0.014], [0.226, -0.034], [0.24, -0.028], [0.234, -0.018],
        [0.146, -0.002], [0.14, 0.03], [0.131, 0.08], [0.108, 0.102], [0.055, 0.112], [0.001, 0.113],
      ],
      24,
    ),
    C.straw,
    { to: C.strawHi },
  );
  b.add(G.torus(0.236, 0.0085, 5, 28), C.strawDark, { at: [0, -0.026, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.torus(0.194, 0.004, 4, 24), C.strawDark, { at: [0, -0.01, 0], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.14, 0.15, 0.056, 20, { open: true }), C.band, { at: [0, 0.029, 0] });
  b.add(G.torus(0.1, 0.004, 4, 20), C.strawDark, { at: [0, 0.104, 0], rot: [Math.PI / 2, 0, 0] });
  // a bow with two tails at the back
  b.add(G.sphere(0.022, 8, 6), C.band, { at: [0, 0.026, -0.15] });
  for (const sx of [-1, 1]) {
    b.add(G.cone(0.03, 0.06, 6), C.band, { at: [sx * 0.04, 0.03, -0.146], rot: [0, 0, sx * Math.PI / 2], scale: [1, 1, 0.5] });
    b.add(G.box(0.022, 0.006, 0.07), C.band, { at: [sx * 0.022, -0.004, -0.185], rot: [0.16, sx * -0.3, 0] });
  }
  return meshOf(b, mat);
}

function buildCamera(mat) {
  const b = new Bake();
  b.add(G.rbox(0.128, 0.082, 0.056, 0.016), C.camBody);
  b.add(G.rbox(0.13, 0.026, 0.058, 0.01), C.silver, { at: [0, 0.036, 0] });
  b.add(G.cyl(0.035, 0.04, 0.046, 12), C.camDark, { at: [0.012, -0.006, 0.046], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.037, 0.037, 0.01, 12), C.silver, { at: [0.012, -0.006, 0.066], rot: [Math.PI / 2, 0, 0] });
  b.add(G.cyl(0.027, 0.027, 0.006, 12), C.lens, { at: [0.012, -0.006, 0.071], rot: [Math.PI / 2, 0, 0] });
  b.add(G.rbox(0.04, 0.022, 0.034, 0.006), C.silver, { at: [-0.034, 0.056, 0] });
  b.add(G.cyl(0.011, 0.011, 0.012, 8), C.band, { at: [0.046, 0.054, 0] });
  return meshOf(b, mat);
}

function markerTexture() {
  return canvasTex(128, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const r = w / 2;
    // soft contact shadow
    let g = c.createRadialGradient(r, r, 0, r, r, r * 0.62);
    g.addColorStop(0, 'rgba(10,14,26,0.7)');
    g.addColorStop(0.55, 'rgba(10,14,26,0.4)');
    g.addColorStop(1, 'rgba(10,14,26,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // faint light ring, so the feet are also marked on dark asphalt
    g = c.createRadialGradient(r, r, r * 0.6, r, r, r * 0.92);
    g.addColorStop(0, 'rgba(255,248,225,0)');
    g.addColorStop(0.45, 'rgba(255,248,225,0.3)');
    g.addColorStop(0.62, 'rgba(255,248,225,0.3)');
    g.addColorStop(1, 'rgba(255,248,225,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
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

export function createWalker() {
  const mat = walkerMaterial();
  const object = new THREE.Group();

  // ground marker: contact shadow plus a faint light ring
  const markerMat = new THREE.MeshBasicMaterial({ map: markerTexture(), transparent: true, depthWrite: false, toneMapped: false, fog: false });
  markerMat.polygonOffset = true;
  markerMat.polygonOffsetFactor = -2;
  markerMat.polygonOffsetUnits = -2;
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

  const legs = [buildLeg(mat), buildLeg(mat)]; // [0] on +x, [1] on -x
  legs[0].position.set(0.078, HIP, 0);
  legs[1].position.set(-0.078, HIP, 0);
  rig.add(legs[0], legs[1]);

  const torso = buildTorso(mat);
  rig.add(torso);
  const arms = [buildArm(mat), buildArm(mat)];
  torso.add(arms[0], arms[1]);
  const head = buildHead(mat);
  torso.add(head);
  const hat = buildHat(mat);
  head.add(hat);
  const cam = buildCamera(mat);
  torso.add(cam);

  const flashMat = new THREE.SpriteMaterial({
    map: flashTexture(), blending: THREE.AdditiveBlending, transparent: true,
    depthTest: false, depthWrite: false, toneMapped: false, fog: false,
  });
  const flash = new THREE.Sprite(flashMat);
  flash.position.set(0.012, 0, 0.1);
  flash.renderOrder = 20;
  flash.visible = false;
  cam.add(flash);

  // the hat that flies off when a vehicle hits the walker
  const flyHat = new THREE.Mesh(hat.geometry, mat);
  flyHat.visible = false;
  flyHat.castShadow = true;
  object.add(flyHat);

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
    arms[0].position.set(0.18, 0.25, 0);
    arms[1].position.set(-0.18, 0.25, 0);
    arms[0].rotation.set(0, 0, 0.13);
    arms[1].rotation.set(0, 0, -0.13);
    cam.position.set(0, 0.125, 0.15);
    cam.rotation.set(0.14, 0, 0);
    flash.visible = false;
    flyHat.visible = false;
    marker.visible = true;
    marker.scale.setScalar(MARK);
    markerMat.opacity = 1;
    lift = 0;
  }

  function squash(sy) {
    const sx = 1 / Math.sqrt(sy);
    rig.scale.set(sx, sy, sx);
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
  }

  function hop(s) {
    const k = clamp01(s.k);
    const air = Math.sin(k * Math.PI);
    const ant = 1 - seg(k, 0, 0.2);
    const late = seg(k, 0.55, 1);
    lift = air * 0.22;
    squash(1 - 0.13 * ant + 0.15 * air - 0.05 * late * late);
    rig.rotation.x = 0.3 * air + 0.08 * ant;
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
  }

  function photo(s) {
    const k = clamp01(1 - s.stateT / PHOTO_TIME);
    const up = ease(seg(k, 0.02, 0.24)) * (1 - ease(seg(k, 0.6, 0.72)));
    const hold = up * (1 - seg(k, 0.4, 0.46));
    // flash: snaps on, then fades
    const f = k < 0.38 ? 0 : k < 0.43 ? seg(k, 0.38, 0.43) : 1 - ease(seg(k, 0.43, 0.68));
    const cheer = ease(seg(k, 0.66, 0.78));
    const c = seg(k, 0.68, 0.99);
    lift = Math.abs(Math.sin(c * Math.PI * 2)) * (c < 0.5 ? 0.15 : 0.09);
    const airb = lift / 0.15;

    // camera to the eye, elbows out
    arms[0].rotation.x = lerp(0, -2.28, up);
    arms[1].rotation.x = lerp(0, -2.28, up);
    arms[0].rotation.z = lerp(0.13, -0.44, up);
    arms[1].rotation.z = lerp(-0.13, 0.44, up);
    cam.position.set(0, lerp(0.125, 0.412, up), lerp(0.15, 0.2, up));
    cam.rotation.x = lerp(0.14, -0.1, up);
    head.rotation.x = -0.12 * up + 0.1 * hold;
    torso.rotation.x = -0.1 * up - 0.1 * f;
    squash(1 - 0.06 * hold + 0.07 * f + 0.1 * airb * cheer);
    legs[0].rotation.z = 0.12 * up;
    legs[1].rotation.z = -0.12 * up;

    // got it! spin round to the player and throw the arms up
    if (cheer > 0) {
      const wave = Math.sin(s.t * 20) * 0.12 * cheer;
      arms[0].rotation.z = lerp(arms[0].rotation.z, 2.45 + wave, cheer);
      arms[1].rotation.z = lerp(arms[1].rotation.z, -2.45 + wave, cheer);
      arms[0].rotation.x = lerp(arms[0].rotation.x, -0.2, cheer);
      arms[1].rotation.x = lerp(arms[1].rotation.x, -0.2, cheer);
      head.rotation.x = -0.25 * cheer;
      hat.position.y = HAT_Y + 0.03 * airb;
      legs[0].rotation.z = 0.25 * airb;
      legs[1].rotation.z = -0.25 * airb;
      cam.rotation.x = 0.14 - 0.4 * airb;
    }
    yaw = yaw0 + turnTo(yaw0, Math.PI) * ease(seg(k, 0, 0.14)) + 0.42 * up + Math.PI * ease(seg(k, 0.66, 0.86));

    flash.visible = f > 0.01;
    if (flash.visible) {
      flash.scale.setScalar(0.35 + 1.25 * Math.sqrt(f));
      flashMat.opacity = Math.min(1, f * 1.4);
      flashMat.rotation = k * 3;
    }
    marker.scale.setScalar(MARK * (1 + 0.5 * f - 0.15 * airb));
  }

  function deadHit(s) {
    const k = clamp01(1 - s.stateT / DEAD_TIME);
    const dir = s.knock || 0;
    const roll = dir || 1;
    const t = s.t;
    // thrown in a high arc, one small bounce, then gone
    const fly = 1 - Math.pow(1 - k, 2.2);
    const k1 = seg(k, 0, 0.6);
    const k2 = seg(k, 0.6, 0.86);
    const h = k < 0.6 ? Math.sin(k1 * Math.PI) * 1.05 : Math.sin(k2 * Math.PI) * 0.26;
    const gone = ease(seg(k, 0.8, 1));
    const pop = 1 + 0.28 * (1 - seg(k, 0, 0.1));
    const sc = SCALE * pop * (1 - gone);
    const x = s.deadX + dir * 1.75 * fly;
    const z = s.deadZ + 0.3 * fly;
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
    // the hat pops off and floats down on its own
    flyHat.visible = true;
    const hk = 1 - Math.pow(1 - k, 1.6);
    const hs = SCALE * (1 - gone);
    flyHat.position.set(s.deadX - dir * 0.45 * hk + 0.12 * Math.sin(k * 9), s.deadY + 0.66 + 2.7 * k - 2.75 * k * k, s.deadZ + 0.45 * hk);
    flyHat.rotation.set(0.5 * Math.sin(k * 10) + k * 1.2, k * 7, -dir * (0.4 + 0.5 * Math.sin(k * 8)));
    flyHat.scale.setScalar(Math.max(0.001, hs));
    // shadow follows on the ground
    marker.position.set(x, s.deadY + 0.014, z);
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
    const gone = ease(seg(k, 0.86, 1));
    arms[0].rotation.z = 0.13 + 1.0 * shrug - 0.05 * slump;
    arms[1].rotation.z = -0.13 - 1.0 * shrug + 0.05 * slump;
    arms[0].rotation.x = -0.35 * shrug - 0.55 * slump;
    arms[1].rotation.x = -0.35 * shrug - 0.55 * slump;
    arms[0].position.y = 0.25 + 0.035 * shrug;
    arms[1].position.y = 0.25 + 0.035 * shrug;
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
    root.scale.setScalar(Math.max(0.001, SCALE * (1 - gone) * (1 + 0.12 * Math.sin(gone * Math.PI))));
    marker.scale.setScalar(Math.max(0.001, MARK * (1 + 0.15 * sit) * (1 - gone)));
    markerMat.opacity = 1 - gone;
  }

  function update(s) {
    const dt = s.dt || 0;
    const state = s.state;
    const hopping = !!s.hopping && state !== 'dead' && state !== 'photo';

    if (first) {
      yaw = YAW[state === 'photo' ? 'up' : s.face] ?? Math.PI;
      yaw0 = YAW[s.face] ?? Math.PI;
    }
    if (state !== prevState) {
      if (!first) yaw0 = yaw;
      if (prevState === 'dead' || prevState === 'photo') {
        // respawned: stand ready, no leftovers
        yaw = YAW[s.face] ?? Math.PI;
        landT = 9;
      }
    }
    if (hopping && !prevHopping) step = -step;
    if (!hopping && prevHopping) landT = 0;
    else landT += dt;
    prevHopping = hopping;
    prevState = state;
    first = false;

    rest();

    if (state === 'dead' && s.cause === 'hit') {
      deadHit(s);
      return;
    }

    if (state === 'dead') deadTime(s);
    else if (state === 'photo') photo(s);
    else {
      const d = turnTo(yaw, YAW[s.face] ?? Math.PI);
      yaw += dt > 0 ? d * (1 - Math.exp(-dt * 42)) : d;
      if (hopping) hop(s);
      else idle(s);
    }

    const dead = state === 'dead';
    const gx = dead ? s.deadX : s.x;
    const gy = dead ? s.deadY : s.y;
    const gz = dead ? s.deadZ : s.z;
    root.position.set(gx, gy + lift, gz);
    root.rotation.y = yaw;
    marker.position.set(gx, gy + 0.014, gz);
  }

  return { object, update };
}
