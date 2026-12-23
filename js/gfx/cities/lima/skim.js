/**
 * Leaves out what is too small to draw. A front full of mouldings and flowers has
 * thousands of facets, mostly the sides of thin things, that never cover half a
 * pixel from where the camera stands. skim() takes them out of a Bake before it is
 * built, and gather() joins the parts that can share a mesh; hideBacks() in
 * ../shared/front.js then deals with the faces turned away.
 */
import { THREE, Bake } from '../../kit.js';
import { SKINS } from '../shared/skins.js';

const EYE = [6.5, 9, 31], // the nearest the camera comes, in the skyline's frame
  NEAR = 33,
  EDGE = (z) => 23 - 0.58 * z; // half the width the widest screen shows, and a little

/** Add what `fn` builds with more of its small facets: people would lose their faces. */
export function fine(b, fn) {
  const own = new Bake();
  fn(own);
  for (const [key, list] of Object.entries(own.parts)) {
    for (const g of list) g.userData.fine = true;
    (b.parts[key] || (b.parts[key] = [])).push(...list);
  }
}

// The wings, which only the widest screens show, keep a little less, and beyond
// the edges of those screens only the masses stay. `least` is the smallest area worth drawing, in square units at the promenade.
export function skim(b, least = 0.0002) {
  const rough = least * 30;
  for (const [key, list] of Object.entries(b.parts)) {
    if (key === 'light' || key === 'print') continue;
    list.forEach((g, index) => {
      const fine = g.userData.fine ? 0.25 : 1;
      const p = g.attributes.position.array,
        keep = [];
      for (let i = 0; i < p.length; i += 9) {
        const ux = p[i + 3] - p[i],
          uy = p[i + 4] - p[i + 1],
          uz = p[i + 5] - p[i + 2],
          vx = p[i + 6] - p[i],
          vy = p[i + 7] - p[i + 1],
          vz = p[i + 8] - p[i + 2],
          dx = EYE[0] - p[i],
          dy = EYE[1] - p[i + 1],
          dz = EYE[2] - p[i + 2],
          far = Math.sqrt(dx * dx + dy * dy + dz * dz),
          seen = (Math.abs((uy * vz - uz * vy) * dx + (uz * vx - ux * vz) * dy + (ux * vy - uy * vx) * dz) / 2 / far) * (NEAR / far) ** 2;
        const aside = Math.abs(p[i] - EYE[0]);
        if (seen > (aside > EDGE(p[i + 2]) ? rough : aside > 14 ? 1.25 * least : least) * fine) keep.push(i / 3);
      }
      if (keep.length * 9 === p.length) return;
      const slim = new THREE.BufferGeometry();
      for (const [name, a] of Object.entries(g.attributes)) {
        const n = a.itemSize * 3,
          to = new Float32Array(keep.length * n);
        let k = 0;
        for (const v of keep) for (let j = v * a.itemSize, end = j + n; j < end; j++) to[k++] = a.array[j];
        slim.setAttribute(name, new THREE.BufferAttribute(to, a.itemSize));
      }
      g.dispose();
      list[index] = slim;
    });
    b.parts[key] = list.filter((g) => g.attributes.position.count);
  }
}

/**
 * Fewer meshes to draw: facets with a flat finish join the matte ones, with normals
 * of their own, every lit window of `bakes` goes into the last of them, and what
 * the last one wears of the shared skins into the first.
 */
export function gather(bakes) {
  const last = bakes.at(-1);
  for (const { parts } of bakes) {
    for (const g of parts.flat || []) g.computeVertexNormals();
    (parts.matte || (parts.matte = [])).push(...(parts.flat || []));
    delete parts.flat;
    if (parts === last.parts || !parts.glow) continue;
    (last.parts.glow || (last.parts.glow = [])).push(...parts.glow);
    delete parts.glow;
  }
  for (const skin of Object.keys(SKINS)) {
    if (!last.parts[skin]) continue;
    (bakes[0].parts[skin] || (bakes[0].parts[skin] = [])).push(...last.parts[skin]);
    delete last.parts[skin];
  }
}
