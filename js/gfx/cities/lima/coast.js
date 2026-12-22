/**
 * What grows and stands on the cliffs of the Costa Verde: bushes down the face of
 * ./cliff.js, fallen stones and a shingle beach at its foot, and the lawns,
 * footpath, railing, trees, lamps and visitors of the Malecon above. Stands on the
 * plan in ./land.js; uses kit.js and the shared shapes, plants and people.
 */
import { THREE, G, PROPS, mulberry } from '../../kit.js';
import { addRaw, mix } from '../shared/shapes.js';
import { clump, farTree, shrub, MID, DEEP, FRESH } from '../shared/plants.js';
import { palm } from '../shared/palms.js';
import { person } from '../shared/people.js';
import { rod, pick } from './forms.js';
import { lamp } from './street.js';
import { fine } from './skim.js';
import { edge, off, sea, cliffTop, edgeZ } from './land.js';
import { cliffFace, gully, onFace } from './cliff.js';

function surfaceOf(quads, b) {
  const pos = [],
    colours = [];
  for (const [p, q, r, s, c, d = c] of quads)
    for (const [tri, tone] of [[[p, q, r], c], [[p, r, s], d]]) {
      pos.push(...tri.flat());
      for (let k = 0; k < 3; k++) colours.push(tone.r, tone.g, tone.b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  addRaw(b, g);
}

function planting(b, rand) {
  // bushes hanging over the edge and down the gullies
  for (let i = 3; i < edge.length - 40; i++) {
    if (rand() < 0.4) {
      const [x, y, z] = onFace(i, 1);
      clump(b, x, y - 0.02 - rand() * 0.06, z, 0.07 + rand() * 0.07, rand() < 0.3 ? FRESH : MID, rand, 0.8);
    }
    if (gully(i) > 0.8 && rand() < 0.5) {
      const [x, y, z] = onFace(i, 2 + Math.floor(rand() * 6));
      clump(b, x, y, z + 0.03, 0.05 + rand() * 0.06, rand() < 0.5 ? DEEP : MID, rand, 1.1);
    }
    // magenta trailers where the gardeners have been
    if (i < 90 && rand() < 0.12) for (let k = 0; k < 6; k++) {
      const [x, y, z] = onFace(i, 2);
      b.add(G.ico(0.028, 0), pick(['#d8408e', '#e86aa8', '#c02a78'], rand), { at: [x + (rand() - 0.5) * 0.14, y + 0.06 - rand() * 0.2, z + 0.06], mat: 'flat' });
    }
  }
  // fallen stones
  for (let i = 0; i < 130; i++) {
    const p = edge[Math.floor(rand() * (edge.length - 50))],
      [x, z] = off(p, 0.95 + rand() * 0.6),
      r = 0.03 + rand() * rand() * 0.1;
    b.add(G.ico(r, 0), mix('#6c5c50', '#b09a80', rand()), { at: [x, sea(z) + r * 0.3, z], rot: [rand() * 3, rand() * 3, 0], scale: [1.3, 0.8, 1], mat: 'flat' });
  }
}

// Shingle between the stones and the surf.
function beach(b, rand) {
  const quads = [];
  const at = (i, d, y) => {
    const [x, z] = off(edge[i], d);
    return [x, sea(z) + y, z];
  };
  for (let i = 0; i < edge.length - 1; i++) {
    const wide = 1.55 + 0.12 * Math.sin(i * 0.3);
    quads.push([at(i, 0.9, 0.05), at(i + 1, 0.9, 0.05), at(i + 1, 1.3, 0.035), at(i, 1.3, 0.035), mix('#a8957e', '#c4b094', rand())]);
    quads.push([at(i, 1.3, 0.035), at(i + 1, 1.3, 0.035), at(i + 1, wide, 0.006), at(i, wide, 0.006), mix('#7c6e64', '#94857a', rand())]);
  }
  surfaceOf(quads, b);
}

function lawn(b) {
  const outline = [...edge.map((p) => [p.x, p.z]), ...edge.filter((p, i) => i % 6 === 0 && p.x < 0.2).reverse().map((p) => [p.x, Math.max(-20.4, p.z - 4.2)]), [2.4, -7.5]],
    shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z))),
    g = new THREE.ShapeGeometry(shape).toNonIndexed();
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, cliffTop(p.getZ(i)));
  g.computeVertexNormals();
  b.add(g, '#5c8c3c');
}

function malecon(b, rand) {
  const strip = (d0, d1, y, c) => {
    const quads = [];
    for (let i = 14; i < edge.length - 1; i++) {
      const [p, q] = [edge[i], edge[i + 1]],
        f = (e, d) => {
          const [x, z] = off(e, -d);
          return [x, cliffTop(z) + y, z];
        };
      quads.push([f(p, d1), f(q, d1), f(q, d0), f(p, d0), mix(c, '#ffffff', rand() * 0.1)]);
    }
    surfaceOf(quads, b);
  };
  strip(0.3, 0.52, 0.008, '#cfc0a4');
  strip(0.27, 0.3, 0.014, '#efe6d0');
  // the railing
  let last;
  for (let i = 12; i < edge.length - 20; i += 2) {
    const [x, z] = off(edge[i], -0.1),
      y = cliffTop(z);
    b.add(G.box(0.014, 0.13, 0.014, { base: true }), '#f0ece2', { at: [x, y, z] });
    if (last) for (const h of [0.07, 0.125]) rod(b, [last[0], last[1] + h, last[2]], [x, y + h, z], 0.005, '#f0ece2', { seg: 3 });
    last = [x, y, z];
  }
  // trees, palms and lamps in the lawns
  for (let x = -0.9, i = 0; x > -24; x -= 0.62 + rand() * 0.36, i++) {
    const z = edgeZ(x) - 0.62 - rand() * 0.22;
    if (Math.abs(x + 1.9) < 1.15) continue;
    if (i % 5 === 2) palm(b, x, cliffTop(z), z, 0.5, 0.04, rand, 1.1, { light: true, trunk: 0.7, lush: true });
    else farTree(b, x, cliffTop(z) - 0.02, z, 0.42 + rand() * 0.16, rand, i % 3 ? MID : FRESH);
  }
  for (let x = 0.4; x > -20; x -= 1.7) {
    const z = edgeZ(x) - 0.24;
    if (Math.abs(x + 1.9) < 0.75) continue;
    lamp(b, x, cliffTop(z), z, { h: 0.52, arms: 0, slim: 0.7, pool: 0.4 });
  }
  for (let i = 0; i < 40; i++) {
    const x = 1.5 - rand() * 22,
      z = edgeZ(x) - 0.75 - rand() * 0.4;
    shrub(b, x, cliffTop(z), z, 0.06 + rand() * 0.05, rand, i % 3 ? MID : FRESH);
  }
  for (const x of [-4.2, -6.7]) b.sub({ at: [x, cliffTop(edgeZ(x)), edgeZ(x) - 0.56], scale: 0.6 }, (p) => PROPS.bench(p, 0, 0, { y: 0, color: '#2f5a47' }));
  // walkers on the path, and visitors taking pictures of the couple
  for (const [x, back] of [[0.85, 0.42], [0.72, 0.4], [-0.55, 0.42], [-1.55, 0.3], [-1.72, 0.32], [-2.05, 0.28], [-2.5, 0.34], [-3.4, 0.42], [-5.3, 0.4], [-5.45, 0.42], [-7.6, 0.42], [-9.8, 0.42], [-12.6, 0.42]]) {
    const z = edgeZ(x) - back;
    fine(b, (p) => person(p, x, cliffTop(z), z, rand));
  }
}

export function coast(b) {
  const rand = mulberry(1512);
  lawn(b);
  cliffFace(b, rand);
  planting(b, rand);
  beach(b, rand);
  malecon(b, rand);
}
