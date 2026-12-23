/**
 * Georgian flags: white with the red cross of St George and four Bolnisi crosses,
 * each on its pole and rippling in the wind. All of them share one mesh and one
 * painted cloth, which glows a little so that the red reads after dark. Uses
 * three.js through kit.js.
 */
import { THREE, canvasTex } from '../../kit.js';

function cloth(c, w, h) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#e3241b';
  const t = h * 0.19;
  c.fillRect(w / 2 - t / 2, 0, t, h);
  c.fillRect(0, h / 2 - t / 2, w, t);
  const [arm, neck, flare] = [0.125, 0.022, 0.05].map((k) => k * h);
  for (const x of [w * 0.215, w * 0.785])
    for (const y of [h * 0.2, h * 0.8])
      for (let k = 0; k < 4; k++) {
        c.save();
        c.translate(x, y);
        c.rotate((k * Math.PI) / 2);
        c.beginPath();
        c.moveTo(-neck, 0);
        c.lineTo(-flare, -arm);
        c.lineTo(flare, -arm);
        c.lineTo(neck, 0);
        c.fill();
        c.restore();
      }
}

const COLS = 10;
// `list` holds [x, y, z, width] of each flag; y is the foot of its pole.
export function banners(list) {
  const pos = [],
    uv = [],
    rest = [];
  const quad = (p, q, r, s, a, b, wave, top = 1) => {
    pos.push(...p, ...q, ...r, ...p, ...r, ...s);
    uv.push(a, 0, b, 0, b, top, a, 0, b, top, a, top);
    rest.push(...wave);
  };
  for (const [x, y, z, w] of list) {
    const h = w * 0.64,
      top = y + w * 1.55,
      still = Array(6).fill([0, 0]);
    // the pole, painted from the white corner of the cloth
    quad([x - 0.012, y, z], [x + 0.012, y, z], [x + 0.012, top + 0.04, z], [x - 0.012, top + 0.04, z], 0.02, 0.03, still, 0.03);
    for (let i = 0; i < COLS; i++) {
      const [a, b] = [i / COLS, (i + 1) / COLS];
      quad([x + 0.012 + a * w, top - h, z], [x + 0.012 + b * w, top - h, z], [x + 0.012 + b * w, top, z], [x + 0.012 + a * w, top, z], a, b, [a, b, b, a, b, a].map((k) => [k, w]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  const map = canvasTex(192, 124, cloth);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.42, roughness: 0.85, side: THREE.DoubleSide }));
  mesh.name = 'flags';
  mesh.frustumCulled = false;
  const p = g.attributes.position,
    base = p.array.slice(),
    along = Float64Array.from(rest, ([k]) => k), // of each corner: its place from the pole, 0 to 1
    width = Float64Array.from(rest, ([, w]) => w); // and the width of its flag
  return {
    mesh,
    update(t) {
      for (let i = 0; i < p.count; i++) {
        const k = along[i],
          bend = Math.sin(k * 6.5 - t * 4.6 + base[i * 3]) * k * width[i];
        p.setZ(i, base[i * 3 + 2] + bend * 0.1);
        p.setY(i, base[i * 3 + 1] + bend * 0.045);
      }
      p.needsUpdate = true;
    },
  };
}
