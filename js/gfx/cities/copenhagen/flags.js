/**
 * Every Dannebrog in the city as one waving mesh, drawn with one painted cloth.
 * Give each flag the point where its top corner is tied; a flag tied to a boat
 * follows the boat's sway. Uses kit.js alone.
 */
import { THREE, canvasTex } from '../../kit.js';

const SEG = 8,
  EACH = (SEG + 1) * 2;

export class Flags {
  list = [];

  /** Tie a flag `w` wide and `h` tall at `anchor`; `boat` is the group it sails on. */
  add(anchor, w, h, { phase = 0, boat = null } = {}) {
    this.list.push({ anchor: new THREE.Vector3(...anchor), w, h, phase, boat });
  }

  build() {
    const n = this.list.length,
      uv = [],
      normal = [],
      index = [];
    for (let f = 0; f < n; f++)
      for (let i = 0; i <= SEG; i++) {
        uv.push(i / SEG, 1, i / SEG, 0);
        normal.push(-0.2, 0.35, 0.915, -0.2, 0.35, 0.915);
        const a = f * EACH + i * 2;
        if (i < SEG) index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    const g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(n * EACH * 3), 3);
    this.colour = new THREE.BufferAttribute(new Float32Array(n * EACH * 3), 3);
    g.setAttribute('position', this.position);
    g.setAttribute('color', this.colour);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setIndex(index);
    const map = canvasTex(148, 112, (c, w, h) => {
      c.fillStyle = '#c4122c';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fffaf2';
      c.fillRect(48, 0, 16, h);
      c.fillRect(0, 48, w, 16);
    });
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }));
    mesh.frustumCulled = false;
    this.update(0);
    return mesh;
  }

  update(t) {
    const p = this.position.array,
      c = this.colour.array,
      at = new THREE.Vector3();
    this.list.forEach(({ anchor, w, h, phase, boat }, f) => {
      at.copy(anchor);
      if (boat) at.applyEuler(boat.rotation).add(boat.position);
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG,
          ph = u * 6.5 - t * 5.5 + phase,
          wave = Math.sin(ph) * u,
          x = at.x + u * w * (1 - 0.05 * u),
          y = at.y + wave * 0.085 * h - u * u * 0.1 * h,
          z = at.z + Math.cos(ph) * 0.07 * w * u,
          v = (f * EACH + i * 2) * 3;
        p.set([x, y, z, x - 0.03 * h * u, y - h * (1 - 0.04 * wave), z], v);
        c.fill(0.86 + 0.2 * Math.cos(ph) * Math.min(1, u * 3), v, v + 6);
      }
    });
    this.position.needsUpdate = true;
    this.colour.needsUpdate = true;
  }
}
