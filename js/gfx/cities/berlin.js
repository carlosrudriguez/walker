import { skyline } from './skyline.js';
import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { box, drum, beam, stone, ink, blocks, horizon, promenade, tracks, walkThrough } from './streets.js';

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

function nightlife(group, h) {
  const b = new Bake();
  for (let i = -3; i <= 3; i++) box(b, '#ff7ee8', 6 * i, 2, 0, 2.6, 4, 1, null, 'glow');
  const tubes = b.build({ castShadow: false });
  tubes.position.set(1317 - 768, h - 258, 1);
  group.add(tubes);
  const beacon = new THREE.Mesh(G.ico(2.7, 1), new THREE.MeshBasicMaterial({ color: '#ffe7cd', toneMapped: false }));
  beacon.position.set(1072 - 768, h - 10, 1);
  group.add(beacon);
  return (t) => {
    tubes.scale.y = 1.45 + 1.36 * Math.sin(t * 5) ** 2;
    beacon.visible = t % 2 < 0.25;
  };
}

export default {
  skyline: await skyline('berlin', '#392576', 1.53, nightlife),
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
  backdrop: horizon(),
  field: platform,
  build() {
    const b = new Bake(),
      sand = '#e3bd81',
      bronze = '#49776b';
    blocks(b, ['#847381', '#8d796a', '#a68078'], null, true);
    // Six columns and the Quadriga on the Brandenburg Gate.
    for (let i = 0; i < 6; i++) {
      const x = 4.99 + i * 0.57 + (i > 2 ? 0.17 : 0);
      for (const z of [-1.9, -2.69]) {
        drum(b, sand, x, 0.14, z, 0.135, 1.98, 0.109);
        for (const y of [0.14, 2.02]) box(b, stone, x, y, z, 0.35, 0.16, 0.34);
      }
      box(b, '#ffd283', x, 0.23, -1.74, 0.225, 0.07, 0.07, null, 'glow');
    }
    for (const [w, h, y, c] of [
      [3.73, 0.23, 2.19, stone],
      [3.88, 0.13, 2.37, sand],
      [3.5, 0.26, 2.55, sand],
      [3.82, 0.12, 2.74, stone],
      [1.83, 0.24, 2.91, sand],
    ]) {
      box(b, c, 6.5, y, -2.3, w, h, 1.36);
    }
    for (let i = -7; i <= 7; i++) box(b, '#ffce7a', 6.5 + i * 0.218, 2.55, -1.61, 0.064, 0.17, 0.044, null, 'glow');
    for (const x of [5.89, 6.22, 6.78, 7.11]) {
      b.add(G.ico(0.155, 1), bronze, { at: [x, 3.32, -2.22], scale: [0.85, 1, 1.85] });
      beam(b, bronze, [x, 3.28, -2.02], [x, 3.62, -1.97], 0.083);
      b.add(G.ico(0.108, 1), bronze, { at: [x, 3.64, -1.9], scale: [0.85, 1, 1.4] });
      for (const side of [-1, 1]) beam(b, bronze, [x + side * 0.08, 3.05, -2], [x + side * 0.06, 3.32, -2.1], 0.039);
    }
    drum(b, bronze, 6.5, 3, -2.16, 0.16, 0.91, 0.036);
    b.add(G.torus(0.2, 0.039, 5, 16), bronze, { at: [6.5, 3.93, -2.12] });
    // Glass Reichstag dome with ribs.
    box(b, sand, 2.57, 0.98, -3.23, 3.74, 1.75, 1.93);
    for (const x of [1.12, 4.02]) {
      box(b, sand, x, 1.27, -3.16, 0.78, 2.33, 2.12);
      box(b, stone, x, 2.47, -3.16, 0.96, 0.15, 2.24);
      for (const u of [-0.19, 0, 0.19]) box(b, ink, x + u, 1.58, -2.08, 0.12, 1.08, 0.06);
    }
    for (let i = 0; i < 7; i++) box(b, stone, 1.69 + 0.29 * i, 1, -2.15, 0.13, 1.73, 0.38);
    b.add(G.dome(1.08, 18, 9), '#739ebf', { at: [2.57, 1.84, -3.15], mat: 'glass' });
    for (let i = 0; i < 8; i++)
      b.add(G.torus(1.1, 0.023, 4, 18, Math.PI), stone, { at: [2.57, 1.84, -3.15], rot: [0, (i * Math.PI) / 8, 0] });
    // Fernsehturm and a club entrance with an illuminated equaliser.
    drum(b, stone, 9.42, 0.13, -2.39, 0.235, 3.3, 0.082);
    b.add(G.sphere(0.43, 16, 10), '#b0afc2', { at: [9.42, 3.54, -2.39], mat: 'metal' });
    drum(b, '#ffce58', 9.42, 3.49, -2.39, 0.434, 0.07);
    for (let i = 0; i < 8; i++) drum(b, i % 2 ? stone : '#d4324f', 9.42, 3.95 + i * 0.141, -2.39, 0.055, 0.148);
    box(b, '#573340', 11.2, 1.21, -2.46, 2.35, 2.15, 1.61);
    b.add(G.prism(2.48, 0.78, 1.77), '#763947', { at: [11.2, 2.28, -2.46] });
    box(b, '#ff47db', 11.2, 0.65, -1.64, 1.28, 1.1, 0.08, null, 'glow');
    box(b, ink, 11.2, 0.6, -1.59, 1.13, 1.04, 0.04);
    for (let i = -4; i <= 4; i++)
      box(b, '#f782ff', 11.2 + i * 0.135, 1.73, -1.6, 0.063, 0.25 + 0.54 * Math.abs(Math.cos(i * 1.17)), 0.04, null, 'glow');
    box(b, '#8dbbdd', 9.14, 0.43, -1.36, 2.12, 0.62, 0.12);
    for (let i = 0; i < 21; i++)
      b.add(G.box(0.115, 0.38, 0.026), ['#f65d61', '#f7c949', '#4339a9'][i % 3], {
        at: [8.2 + i * 0.094, 0.43 + 0.09 * Math.sin(i), -1.28],
        rot: [0, 0, 0.5 * Math.sin(i)],
      });
    promenade(b);
    return { object: b.build() };
  },
};
