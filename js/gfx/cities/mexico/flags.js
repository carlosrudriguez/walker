/**
 * The Mexican flags of the skyline: the monumental one of the Zócalo, and those
 * on the castle and the Palacio Nacional. All share one painted cloth with the
 * eagle, the cactus and the laurels, and one mesh whose folds travel with the
 * wind. Their poles belong to the buildings. Uses kit.js.
 */
import { THREE, canvasTex } from '../../kit.js';

function coat(c, x, y, s) {
  const oval = (u, v, rx, ry, tone, turn = 0) => {
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x + u * s, y + v * s, rx * s, ry * s, turn, 0, 7);
    c.fill();
  };
  // laurel and oak below, tied with a ribbon
  for (const e of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const a = 0.5 * Math.PI + e * (0.2 + i * 0.16);
      oval(1.02 * Math.cos(a), 0.05 + 0.98 * Math.sin(a), 0.14, 0.07, i % 2 ? '#3f8a3a' : '#2c6e36', a + 0.9 * e);
    }
  oval(0, 1.02, 0.16, 0.07, '#c8232c');
  // the cactus on its rock in the lake
  oval(0, 0.72, 0.55, 0.13, '#4aa0a8');
  oval(0, 0.6, 0.3, 0.16, '#8a7a5c');
  for (const [u, v, r] of [[0, 0.4, 0.2], [-0.24, 0.28, 0.15], [0.24, 0.3, 0.15], [-0.36, 0.08, 0.11], [0.38, 0.1, 0.11]]) oval(u, v, r * 0.8, r, '#3c9048');
  for (const [u, v] of [[-0.36, -0.03], [0.38, -0.02], [-0.18, 0.12]]) oval(u, v, 0.05, 0.05, '#d8343c');
  // the eagle in profile with its wings raised and the snake in its beak
  const wing = (pts, tone) => {
    c.fillStyle = tone;
    c.beginPath();
    pts.forEach(([u, v], i) => (i ? c.lineTo(x + u * s, y + v * s) : c.moveTo(x + u * s, y + v * s)));
    c.fill();
  };
  wing([[0.05, 0.1], [0.28, -0.75], [0.52, -0.92], [0.66, -0.66], [0.7, -0.36], [0.56, -0.1], [0.3, 0.16]], '#6a4224');
  wing([[-0.02, 0.05], [-0.34, -0.7], [-0.6, -0.82], [-0.7, -0.52], [-0.62, -0.22], [-0.3, 0.12]], '#85562e');
  for (let i = 0; i < 4; i++) wing([[0.2 + i * 0.08, 0.02 - i * 0.03], [0.4 + i * 0.07, -0.62 + i * 0.13], [0.44 + i * 0.07, -0.58 + i * 0.13]], '#a87a44');
  oval(0.02, -0.06, 0.2, 0.33, '#7a4c28', 0.25);
  oval(-0.1, -0.44, 0.13, 0.12, '#8c5a30');
  wing([[-0.2, -0.5], [-0.38, -0.42], [-0.2, -0.38]], '#e8b03c');
  c.strokeStyle = '#4a9a50';
  c.lineWidth = s * 0.07;
  c.beginPath();
  c.moveTo(x - 0.36 * s, y - 0.42 * s);
  c.bezierCurveTo(x - 0.75 * s, y - 0.2 * s, x - 0.3 * s, y - 0.05 * s, x - 0.62 * s, y + 0.2 * s);
  c.stroke();
}

function bandera(c, w, h) {
  ['#006847', '#ffffff', '#d0202c'].forEach((tone, i) => {
    c.fillStyle = tone;
    c.fillRect((i * w) / 3, 0, w / 3 + 1, h);
  });
  coat(c, w / 2, h * 0.48, h * 0.24);
}

/** `list` holds [x, y, z, width, swing]; y is the top corner at the pole. */
export function flags(list) {
  const N = 14,
    pos = [],
    uv = [],
    index = [];
  for (const [x, y, z, w] of list) {
    const from = pos.length / 3;
    for (let i = 0; i <= N; i++)
      for (const v of [0, 1]) {
        pos.push(x + (w * i) / N, y - v * w * 0.571, z);
        uv.push(i / N, 1 - v);
      }
    for (let i = 0; i < N; i++) {
      const k = from + i * 2;
      index.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const base = Float32Array.from(pos),
    object = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(896, 512, bandera), side: THREE.DoubleSide, roughness: 0.85 }));
  object.material.color.setRGB(0.86, 1.05, 1.5);
  object.castShadow = true;
  object.frustumCulled = false;
  const update = (t) => {
    const p = g.attributes.position;
    let k = 0;
    for (const [x, , , w, swing = 1] of list)
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          a = u * 6.4 - t * (2.6 / Math.sqrt(w)),
          deep = 0.075 * w * swing * Math.min(1, u * 1.8);
        for (let v = 0; v < 2; v++, k++) p.setXYZ(k, x + w * u * 0.965, base[k * 3 + 1] - w * 0.045 * u * u - 0.018 * w * u * Math.sin(a * 0.7), base[k * 3 + 2] + deep * Math.sin(a + v * 0.5));
      }
    p.needsUpdate = true;
    g.computeVertexNormals();
  };
  update(0);
  return { object, update };
}
