/**
 * A family of swans on Lake Geneva: two adults and their white cygnet gliding
 * in line round the open water between the harbour mole and the Jet d'Eau.
 * swans() returns a Group that lies on the sloping lake; its userData.update(t)
 * moves the birds, dips the adults' necks and trails the wakes. Uses kit.js.
 */
import { THREE, Bake, G, canvasTex } from '../../kit.js';
import { SHORE_Z } from '../shared/front.js';
import { NEAR_Z, lakeLevel } from './lake.js';

const WHITE = '#ffffff',
  SHADE = '#dfe3ea',
  BILL = '#f08a24',
  BLACK = '#20242c';
const CENTRE = [15.2, -11.7]; // middle of their loop, x and z
const LAP = 74; // seconds
// a loose loop round the centre, wide and shallow
const COURSE = new THREE.CatmullRomCurve3(
  [[-1.75, 0.35], [-0.9, 1.0], [0.4, 0.8], [1.6, 0.95], [2.25, 0.1], [1.4, -0.75], [0.1, -0.5], [-1.2, -0.65]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true
);

function bodyOf(b, young) {
  b.add(G.sphere(0.2, 14, 8), SHADE, { at: [0, 0.07, 0], scale: [1.35, 0.62, 0.78], to: WHITE });
  b.add(G.sphere(0.13, 10, 7), WHITE, { at: [0.16, 0.1, 0], scale: [1, 0.85, 0.95] }); // breast
  b.add(G.cone(0.085, 0.26, 7), WHITE, { at: [-0.3, 0.15, 0], rot: [0, 0, 1.15], scale: [1, 1, 1.1] }); // tail
  if (young) return;
  // folded wings, raised a little, in three rows of feathers
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      b.add(G.sphere(0.15, 10, 6), i % 2 ? '#eef0f4' : WHITE, { at: [-0.03 - i * 0.07, 0.15 + i * 0.022, s * (0.105 - i * 0.012)], rot: [s * 0.25, 0, 0.16 + i * 0.07], scale: [1.25 - i * 0.12, 0.5, 0.36], to: WHITE });
}

// Neck and head from the shoulder, which is the origin: a dip turns them here.
function neckOf(b, young) {
  const line = young ? [[0, 0, 0], [0.05, 0.1, 0], [0.04, 0.19, 0], [0.08, 0.25, 0]] : [[0, -0.02, 0], [0.075, 0.08, 0], [0.05, 0.2, 0], [0.015, 0.31, 0], [0.05, 0.41, 0], [0.12, 0.43, 0]];
  const [x, y] = line[line.length - 1],
    r = young ? 0.055 : 0.052;
  b.add(G.tube(line, young ? 0.04 : 0.036, 14, 7), WHITE);
  b.add(G.sphere(r, 9, 7), WHITE, { at: [x + 0.01, y, 0], scale: [1.25, 1, 0.9] });
  b.add(G.cone(0.026, 0.11, 6), young ? '#8b8f99' : BILL, { at: [x + 0.115, y - 0.022, 0], rot: [0, 0, -Math.PI / 2 - 0.2] });
  if (!young) b.add(G.sphere(0.02, 6, 5), BLACK, { at: [x + 0.068, y + 0.018, 0] }); // knob
  for (const s of [-1, 1]) b.add(G.sphere(0.011, 5, 4), BLACK, { at: [x + 0.035, y + 0.014, s * r * 0.8] });
}

// Two soft lines that open behind the bird.
function wake() {
  const map = canvasTex(128, 128, (c, w, h) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 90; i++) {
        const k = i / 90,
          x = w * (0.96 - k * 0.94),
          y = h * (0.5 + s * (0.1 + k * 0.33));
        const g = c.createRadialGradient(x, y, 0, x, y, 7);
        g.addColorStop(0, 'rgba(255,255,255,' + 0.2 * (1 - k) + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.fillRect(x - 7, y - 7, 14, 14);
      }
  });
  const mesh = new THREE.Mesh(G.plane(1, 0.62), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-0.32, 0.012, 0);
  mesh.renderOrder = 3;
  return mesh;
}

function swan(size, young) {
  const group = new THREE.Group(),
    bird = new THREE.Group();
  const body = new Bake();
  bodyOf(body, young);
  let neck = null;
  if (young) body.sub({ at: [0.2, 0.12, 0] }, (p) => neckOf(p, true));
  else {
    const part = new Bake();
    neckOf(part, false);
    neck = part.build({ castShadow: false });
    neck.position.set(0.23, 0.13, 0);
    bird.add(neck);
  }
  bird.add(body.build({ castShadow: false }));
  group.add(bird, wake());
  group.scale.setScalar(size);
  return { group, bird, neck };
}

// 0 most of the time; rises to 1 while an adult feeds under water.
function dip(t, every, start) {
  const u = (t + start) % every;
  if (u > 4.4) return 0;
  const s = Math.min(1, u / 1.1, (4.4 - u) / 1.1);
  return s * s * (3 - 2 * s);
}

export function swans() {
  const pool = new THREE.Group();
  pool.name = 'swans';
  pool.position.set(CENTRE[0], lakeLevel(CENTRE[1]), CENTRE[1]);
  pool.rotation.x = Math.atan((lakeLevel(SHORE_Z) - lakeLevel(NEAR_Z)) / (NEAR_Z - SHORE_Z));
  // [size, cygnet, distance behind the leader, seconds between dips, offset]
  const family = [[0.84, false, 0, 23, 6], [0.5, true, 0.52, 0, 0], [0.78, false, 1.0, 31, 17]].map(([size, young, gap, every, start]) => ({ ...swan(size, young), gap, every, start }));
  for (const { group } of family) pool.add(group);
  const length = COURSE.getLength(),
    ahead = new THREE.Vector3();
  pool.userData.update = (t) => {
    family.forEach(({ group, bird, neck, gap, every, start }, i) => {
      const u = (((t / LAP - gap / length) % 1) + 1) % 1;
      COURSE.getPointAt(u, group.position);
      COURSE.getPointAt((u + 0.012) % 1, ahead);
      group.rotation.y = Math.atan2(group.position.z - ahead.z, ahead.x - group.position.x);
      bird.position.y = 0.008 * Math.sin(1.7 * t + i * 2);
      bird.rotation.x = 0.03 * Math.sin(1.2 * t + i);
      if (neck) {
        const k = dip(t, every, start);
        neck.rotation.z = 0.05 * Math.sin(1.1 * t + i) - 2.05 * k;
        bird.rotation.z = -0.1 * k;
      }
    });
  };
  pool.userData.update(0);
  return pool;
}
