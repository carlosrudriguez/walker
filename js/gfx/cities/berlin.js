/**
 * Berlin: its dusk light, the tram stop with its glass shelters and coloured
 * reflections in the field, and the skyline. The skyline behind the far
 * pavement lives in berlin/skyline.js and the painted sky in berlin/dusk.js.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { box, ink, tracks, walkThrough } from './shared/streets.js';
import { SHORE_Z } from './shared/front.js';
import { buildSkyline } from './berlin/skyline.js';
import { paintDusk } from './berlin/dusk.js';

// Small glass shelters sit along the back of the boarding edge. At
// this height the canopy stays below the kerb of the next traffic lane.
function shelter(ctx, x, z) {
  const b = new Bake(),
    frame = '#232234';
  for (const sign of [-1, 1]) {
    const u = x + sign * 0.82;
    box(b, frame, u, 0.464, z, 0.079, 0.728, 0.117);
    box(b, '#ffdc76', u - sign * 0.09, 0.613, z + 0.061, 0.098, 0.189, 0.084, null, 'glow');
    box(b, frame, x + sign * 0.376, 0.19, z, 0.063, 0.201, 0.173);
  }
  box(b, '#cb7328', x, 0.277, z, 1.091, 0.078, 0.213, '#ffbd55');
  box(b, frame, x, 0.832, z, 1.952, 0.075, 0.427);
  for (let i = -1; i <= 1; i++) box(b, '#758bb0', x + i * 0.619, 0.879, z, 0.576, 0.023, 0.349);
  box(b, '#ffe598', x, 0.733, z + 0.156, 1.467, 0.024, 0.035, null, 'glow');
  return walkThrough(b, ctx, (u, v) => Math.abs(x - u) < 1.27 && Math.abs(z - v) < ctx.field.d * 0.83);
}

// A soft pool of coloured light broken into streaks by the wet tarmac.
// Instance one surface per reflection so the beams cost one draw call.
function platform(ctx) {
  tracks(ctx);
  const { field, bake: b } = ctx;
  const map = canvasTex(128, 192, (c, w, h) => {
    const rand = mulberry(7);
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, '#ffffffaf');
    g.addColorStop(0.53, '#ffffff48');
    g.addColorStop(1, '#ffffff00');
    c.scale(1, 1.5);
    c.fillStyle = g;
    c.translate(0, -32);
    for (let i = 0; i < w; i++) {
      c.globalAlpha = 0.5 + rand() * 0.5;
      c.fillRect(rand() * 8 - 4, i + 32, w, 1.2);
    }
  });
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const lights = new THREE.InstancedMesh(G.plane(1, 1), material, 26);
  const mark = new THREE.Object3D();
  mark.rotation.x = -Math.PI / 2;
  let n = 0;
  for (const r of [1, 6]) {
    for (let i = -6; i < 6; i++) {
      mark.position.set(6.5 + (i + 0.5) * 3.55, 0.026, field.z(r) + field.d * 0.5);
      mark.scale.set(1.59, 3.5 * field.d, 1);
      mark.updateMatrix();
      lights.setMatrixAt(n, mark.matrix);
      lights.setColorAt(n, new THREE.Color(i % 2 ? '#fa2291' : '#2769fc'));
      n++;
    }
  }
  // The platform stays open. Short strips of tactile paving and inset
  // guide lights mark the boarding edge on each side of the tracks.
  for (const s of [-1, 1]) {
    const z = field.z(4) + s * (field.d * 0.5 + 0.167);
    for (let i = -64; i <= 64; i++) {
      const x = 6.5 + i * 0.36;
      box(b, '#b28f61', x, 0.124, z, 0.337, 0.012, 0.161);
      for (const j of [-1, 0, 1]) box(b, '#f6c46a', x + 0.1 * j, 0.134, z, 0.046, 0.009, 0.13);
      if (i % 9 === 0) box(b, '#ffed97', x, 0.14, z, 0.27, 0.013, 0.083, null, 'glow');
    }
  }
  const stops = [];
  const object = new THREE.Group();
  object.add(lights);
  const near = field.z(5);
  for (let j = -3; j <= 3; j++)
    box(b, j % 2 ? '#ae998c' : '#f5e4cf', 6.5, 0.134, near + (j * field.d) / 8, 1.537, 0.02, field.d / 8);
  for (const s of [-1, 1]) {
    const x = 6.5 + s * field.half[3] * 0.74,
      z = field.z(4) - 0.608 * field.d;
    const stop = shelter(ctx, x, z);
    stops.push(stop);
    object.add(stop.object);
    mark.position.set(x, 0.151, z);
    mark.scale.set(2.813, 1.24, 1);
    mark.updateMatrix();
    lights.setMatrixAt(n, mark.matrix);
    lights.setColorAt(n++, new THREE.Color('#ffa329'));
    for (const [u, v] of [
      [6.5 + s * 0.88, near],
      [x - s * 1.371, z],
    ]) {
      box(b, '#3f3340', u, 0.246, v, 0.097, 0.251, 0.099);
      box(b, '#ffd059', u, 0.398, v, 0.084, 0.086, 0.088, null, 'glow');
      box(b, ink, u, 0.451, v, 0.105, 0.026, 0.106);
    }
  }
  return {
    object,
    update(t, dt) {
      for (const stop of stops) stop.update(t, dt);
    },
  };
}

export default {
  wallZ: SHORE_Z,
  span: 29,
  upright: { x: 0.95, width: 12.6, rearranged: true }, // from the Reichstag’s dome to the Fernsehturm
  env: {
    skyTop: '#473694',
    skyBottom: '#ffab9c',
    ground: '#827693',
    night: 0.68,
    wet: 0.64,
    sun: { color: '#f8c0af', intensity: 1.67, dir: [-0.44, 1, 0.42] },
    hemi: { sky: '#dbd4ff', ground: '#9c829b', intensity: 1.32 },
    fog: { color: '#e6b9e7', amount: 0.23 },
  },
  backdrop: paintDusk,
  field: platform,
  build: buildSkyline,
};
