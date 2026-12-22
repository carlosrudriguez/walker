/**
 * What moves in the skyline besides the dancers: the blue and white flags with
 * their sun, all rippling in one mesh, and the birds that circle the Obelisco.
 * Uses kit.js and ../shared/shapes.js; ./skyline.js places them and calls the
 * update() of the flags every frame.
 */
import { THREE, Bake, G, canvasTex } from '../../kit.js';

function sunFlag(c, w, h) {
  c.fillStyle = '#74b4e4';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  c.fillRect(0, h / 3, w, h / 3);
  c.fillStyle = c.strokeStyle = '#f0a818';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(w / 2, h / 2, h * 0.09, 0, 7);
  c.fill();
  for (let i = 0; i < 16; i++) {
    const a = i * 0.3927;
    c.beginPath();
    c.moveTo(w / 2 + Math.cos(a) * h * 0.09, h / 2 + Math.sin(a) * h * 0.09);
    c.lineTo(w / 2 + Math.cos(a) * h * 0.16, h / 2 + Math.sin(a) * h * 0.16);
    c.stroke();
  }
}

/**
 * Flags on staffs: each is { at: foot, h: height, w: width of the cloth }. The
 * staffs go into the Bake; the cloths come back as one mesh.
 */
export function flags(b, list) {
  const N = 10,
    pos = [],
    uv = [],
    index = [];
  list.forEach(({ at: [x, y, z], h, w }) => {
    b.add(G.cyl(0.012, 0.018, h, 6, { base: true }), '#d8dcdc', { at: [x, y, z], to: '#ffffff' });
    b.add(G.sphere(0.028, 7, 5), '#eabc4c', { at: [x, y + h + 0.015, z] });
    const first = pos.length / 3;
    for (let i = 0; i <= N; i++)
      for (const v of [0, 1]) {
        pos.push(x + 0.012 + (i / N) * w, y + h - 0.02 - (1 - v) * w * 0.62, z);
        uv.push(i / N, v);
        const k = first + i * 2;
        if (v && i < N) index.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(128, 80, sunFlag), side: THREE.DoubleSide, roughness: 0.8 }));
  mesh.userData.update = (t) => {
    const p = g.attributes.position;
    list.forEach(({ at, w }, k) => {
      for (let i = 0; i <= N; i++) for (const v of [0, 1]) p.setZ((k * (N + 1) + i) * 2 + v, at[2] + Math.sin((i / N) * w * 11 - t * 5 - k * 1.7) * 0.06 * (i / N));
    });
    p.needsUpdate = true;
  };
  return mesh;
}

/** Nine birds in a ring, to be turned as a whole. */
export function flock(rand) {
  const b = new Bake();
  for (let i = 0; i < 9; i++) {
    const a = rand() * 6.28,
      r = 0.75 + rand() * 0.8,
      at = [Math.cos(a) * r, (rand() - 0.5) * 0.9, Math.sin(a) * r],
      c = rand() > 0.4 ? '#ffffff' : '#a8b0b8';
    b.add(G.sphere(1, 6, 4), c, { at, scale: [0.018, 0.015, 0.045], rot: [0, -a, 0] });
    for (const e of [-1, 1]) b.add(G.box(0.09, 0.006, 0.036), c, { at: [at[0] + Math.cos(a) * e * 0.045, at[1] + 0.02, at[2] + Math.sin(a) * e * 0.045], rot: [0, -a, e * 0.42] });
  }
  return b.build({ receiveShadow: false });
}
