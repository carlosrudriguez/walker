/**
 * Three Andean condors that ride the warm air over Cerro San Cristóbal: broad
 * wings with splayed feathers and white panels, a white ruff and a fan tail. They
 * glide round one after the other and now and then beat their wings. They fly in
 * front of the hill and clear of everything that stands there. Uses kit.js.
 */
import { THREE, Bake, G } from '../../kit.js';

const BLACK = '#23242c';

function wing(side) {
  const b = new Bake(),
    s = side;
  const slab = (pts, tone, y = 0) => {
    const g = new THREE.BufferGeometry(),
      list = [];
    for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) list.push(p[0] * s, y, p[1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(list.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    b.add(g, tone);
  };
  slab([[0, -0.03], [0.1, -0.045], [0.19, -0.035], [0.2, 0.012], [0.1, 0.035], [0, 0.035]], BLACK);
  slab([[0.05, 0.0], [0.17, -0.005], [0.18, 0.02], [0.06, 0.036]], '#e8ecf2', 0.002);
  for (let i = 0; i < 5; i++) slab([[0.185, -0.034 + i * 0.011], [0.262 - i * 0.008, -0.05 + i * 0.024], [0.262 - i * 0.008, -0.043 + i * 0.024], [0.185, -0.022 + i * 0.011]], BLACK);
  const mesh = b.build({ castShadow: false }).children[0];
  mesh.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return mesh;
}

function body() {
  const b = new Bake();
  b.add(G.sphere(1, 8, 6), BLACK, { scale: [0.022, 0.02, 0.066] });
  b.add(G.torus(0.013, 0.007, 4, 8), '#f6f4ee', { at: [0, 0.004, -0.06] });
  b.add(G.sphere(0.011, 6, 5), '#a86a5c', { at: [0, 0.002, -0.075] });
  b.add(G.cone(0.036, 0.075, 5), BLACK, { at: [0, 0, 0.082], rot: [-Math.PI / 2, 0, 0], scale: [1, 0.2, 1] });
  return b.build({ castShadow: false }).children[0];
}

// Two wings and a body, each drawn once for the whole flock.
export function condors() {
  const FLOCK = [0, 1, 2].map((i) => ({ r: 0.75 + i * 0.22, at: i * 2.2, high: i * 0.17 })),
    object = new THREE.Group(),
    parts = [body(), wing(-1), wing(1)].map((one) => {
      const mesh = new THREE.InstancedMesh(one.geometry, one.material, FLOCK.length);
      mesh.frustumCulled = false;
      return mesh;
    });
  object.add(...parts);
  object.position.set(2.05, 3.75, -5.9);
  const bird = new THREE.Object3D(),
    joint = new THREE.Object3D();
  bird.add(joint);
  return {
    object,
    update(t) {
      FLOCK.forEach(({ r, at, high }, i) => {
        const a = -t * 0.24 - at;
        bird.position.set(r * Math.cos(a), high + 0.05 * Math.sin(t * 0.5 + at), r * 0.55 * Math.sin(a));
        bird.rotation.set(0, Math.PI - a, 0.3, 'YXZ');
        // long glides, then a few slow beats
        const lift = 0.14 + Math.max(0, Math.sin(t * 0.35 + at * 3) - 0.75) * 1.4 * Math.sin(t * 5);
        [0, -lift, lift].forEach((roll, k) => {
          joint.rotation.z = roll;
          bird.updateMatrixWorld(true);
          parts[k].setMatrixAt(i, joint.matrixWorld);
        });
      });
      for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
