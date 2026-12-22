/**
 * The ground London stands on and what lines it: wet York stone, side streets,
 * the granite Embankment wall with its globe lamps, black lamp posts, benches,
 * and lamplight(), the warm pools that the lamps throw on the wet flags as one
 * instanced mesh. Uses kit.js, ./forms.js and ./classic.js.
 */
import { THREE, G, canvasTex } from '../../kit.js';
import { C, coat, pane, post, slab, strut } from './forms.js';

const WALL_Z = -0.24;
const GRANITE = ['#8d918f', '#c9cbc6'];

export function paving(b) {
  coat(b, 'yorkstone', G.box(110, 0.05, 20.2), '#8f979c', { at: [6.5, -0.024, -10.1], to: '#b4bbbf' });
}

/** The Embankment wall from x0 to x1; calls `lamp(x, y, z)` for every globe. */
export function embankment(b, x0, x1, lamp) {
  const w = x1 - x0,
    m = (x0 + x1) / 2,
    n = Math.round(w / 1.4);
  coat(b, 'portland', G.box(w, 0.13, 0.1, { base: true }), GRANITE[0], { at: [m, 0, WALL_Z], to: GRANITE[1] });
  slab(b, GRANITE[1], m, 0.13, WALL_Z, w, 0.03, 0.14, '#e0e2de');
  for (let i = 0; i <= n; i++) {
    const x = x0 + (i / n) * w;
    slab(b, GRANITE[0], x, 0, WALL_Z, 0.19, 0.18, 0.17, GRANITE[1]);
    slab(b, GRANITE[1], x, 0.18, WALL_Z, 0.23, 0.03, 0.2, '#e4e6e2');
    pane(b, GRANITE[0], x, 0.095, WALL_Z + 0.087, 0.12, 0.1, '#a9adaa');
    if (i % 2) continue;
    // two iron fish wind round the foot of each lamp
    post(b, C.iron, x, 0.21, WALL_Z, 0.045, 0.04, { n: 8 });
    for (const e of [-1, 1]) b.add(G.tube([[x + e * 0.055, 0.25, WALL_Z + 0.03], [x + e * 0.02, 0.31, WALL_Z + 0.045], [x - e * 0.03, 0.37, WALL_Z], [x + e * 0.02, 0.43, WALL_Z - 0.01]], 0.017, 3, 4), '#23282d', { to: '#59626a' });
    post(b, C.iron, x, 0.25, WALL_Z, 0.014, 0.27, { n: 6 });
    post(b, C.iron, x, 0.52, WALL_Z, 0.034, 0.018, { n: 8 });
    b.add(G.sphere(0.062, 8, 5), '#ffd58a', { at: [x, 0.592, WALL_Z], to: '#fff8dc', mat: 'glow' });
    b.add(G.cone(0.03, 0.045, 6, { base: true }), C.iron, { at: [x, 0.645, WALL_Z] });
    lamp(x, 0.59, WALL_Z);
  }
}

/** A black cast-iron lamp post with a square lantern and ladder bars. */
export function lampPost(b, x, z, h = 1.12) {
  post(b, C.iron, x, 0, z, 0.052, 0.06, { n: 8 });
  post(b, '#23272c', x, 0.06, z, 0.034, 0.2, { top: 0.024, n: 8, to: '#4c545c' });
  post(b, '#23272c', x, 0.26, z, 0.019, h - 0.44, { top: 0.014, n: 7, to: '#4c545c' });
  post(b, '#4c545c', x, 0.255, z, 0.034, 0.02, { n: 6 });
  slab(b, C.iron, x, h - 0.24, z, 0.19, 0.012, 0.012);
  b.add(G.cyl(0.062, 0.036, 0.13, 4, { base: true }), '#ffc870', { at: [x, h - 0.17, z], rot: [0, Math.PI / 4, 0], to: '#fff6d0', mat: 'glow' });
  for (const [u, v] of [[-1, 1], [1, 1], [1, -1]]) strut(b, [x + u * 0.026, h - 0.17, z + v * 0.026], [x + u * 0.045, h - 0.04, z + v * 0.045], 0.005, C.iron, { mat: 'fine', seg: 3 });
  b.add(G.cone(0.085, 0.07, 4, { base: true }), C.iron, { at: [x, h - 0.04, z], rot: [0, Math.PI / 4, 0], to: '#59626a', mat: 'flat' });
  b.add(G.ico(0.014, 0), C.gold, { at: [x, h + 0.04, z] });
}

/** A side street running back between two blocks, with kerbs and a centre line. */
export function sideStreet(b, x, w, z0, z1) {
  const l = z0 - z1,
    m = (z0 + z1) / 2;
  slab(b, '#3b4149', x, 0, m, w, 0.012, l, '#525962');
  for (const e of [-1, 1]) slab(b, '#c4c6c1', x + e * (w / 2 + 0.02), 0, m, 0.045, 0.03, l);
  for (let i = 0; i < Math.round(l / 0.5); i++) slab(b, '#ece9dd', x, 0.012, z0 - 0.25 - i * 0.5, 0.025, 0.004, 0.24, undefined, 'fine');
  for (const e of [-1, 1]) slab(b, '#d8b840', x + e * (w / 2 - 0.05), 0.012, m, 0.014, 0.004, l, undefined, 'fine');
}

/** A slatted bench on iron legs, facing +z. */
export function bench(b, x, z) {
  for (let i = 0; i < 3; i++) {
    slab(b, '#6f4b30', x, 0.115, z + 0.045 - i * 0.04, 0.46, 0.014, 0.032, '#9c7350');
    slab(b, '#6f4b30', x, 0.15 + i * 0.04, z - 0.075 - i * 0.008, 0.46, 0.03, 0.014, '#9c7350');
  }
  for (const u of [-0.19, 0.19]) {
    slab(b, C.iron, x + u, 0, z, 0.02, 0.115, 0.1);
    slab(b, C.iron, x + u, 0.115, z - 0.07, 0.02, 0.15, 0.018);
  }
}

/** Warm pools under the lamps and soft haloes round them: [x, y, z, width, height, flat]. */
export function lamplight(spots) {
  const map = canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: '#ffb45e', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), spots.length),
    o = new THREE.Object3D();
  spots.forEach(([x, y, z, w, h, flat], i) => {
    o.position.set(x, y, z);
    o.rotation.set(flat ? -Math.PI / 2 : 0, 0, 0);
    o.scale.set(w, h, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.renderOrder = 2;
  return mesh;
}
