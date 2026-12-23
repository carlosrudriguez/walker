/**
 * Rio de Janeiro: light, the wave-paved promenades and the beach in the field.
 * The skyline behind the far pavement lives in rio/skyline.js, and the painted
 * far shore in rio/bay.js. Shares street helpers with the other new cities.
 */
import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { box, drum, beam, stone, walkThrough } from './shared/streets.js';
import { SHORE_Z } from './shared/front.js';
import { palm } from './shared/palms.js';
import { buildSkyline } from './rio/skyline.js';
import { paintBay } from './rio/bay.js';

function parasol(b, x, z, colour) {
  drum(b, '#93502b', x, 0.131, z, 0.022, 0.786);
  // Alternating gores with a sloped crown and scalloped lower edge.
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    const point = (u, r, y) => [x + r * Math.cos(u), y, z + r * Math.sin(u)];
    const tip = [x, 0.93, z],
      l = point(a, 0.365, 0.739),
      r = point(a + Math.PI / 6, 0.365, 0.739);
    const mid = point(a + Math.PI / 12, 0.375, 0.68);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...tip, ...r, ...l, ...l, ...r, ...mid], 3));
    b.add(geo, j % 2 ? '#fff7e6' : colour);
  }
  drum(b, stone, x, 0.925, z, 0.032, 0.044, 0.019, 8);
  // Striped sling chair and timber frame.
  const u = x + 0.391;
  z -= 0.083;
  for (const s of [-1, 1]) {
    const v = u + s * 0.131;
    beam(b, '#814428', [v, 0.14, z + 0.218], [v, 0.359, z - 0.132], 0.017);
    beam(b, '#ad6833', [v, 0.14, z - 0.119], [v, 0.231, z + 0.192], 0.017);
  }
  for (let k = -2; k <= 2; k++)
    b.add(G.box(0.05, 0.016, 0.342), k % 2 ? stone : '#df2e1f', { at: [u + k * 0.05, 0.267, z + 0.037], rot: [0.564, 0, 0] });
}

function beach(object, field, add) {
  const random = mulberry(228);
  const map = canvasTex(
    1024,
    128,
    (c, w, h) => {
      c.fillStyle = '#ffaf5d';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2800; i++) {
        c.fillStyle = i % 3 ? '#fff0c2' : '#cb894c';
        c.fillRect(random() * w, random() * h, 1.5, 1.5);
      }
      for (let i = 0; i < w; i++) {
        const a = (i * 2 * Math.PI) / w;
        const y = 89 + 6 * Math.sin(3 * a) + 3 * Math.cos(9 * a) + 1.6 * Math.sin(31 * a);
        c.fillStyle = '#f3bd77';
        c.fillRect(i, y - 9, 1, 54);
        c.fillStyle = '#e8dfad';
        c.fillRect(i, y - 5, 1, 50);
        c.fillStyle = '#6ad3c4';
        c.fillRect(i, y + 2, 1, 48);
        c.fillStyle = '#07acb2';
        c.fillRect(i, y + 11 + random() * 5, 1, 43);
        c.fillStyle = '#007587';
        c.fillRect(i, y + 22 + Math.sin(7 * a) * 3, 1, 43);
        c.fillStyle = '#fffbed';
        c.fillRect(i, y - random() * 5, 1, 5 + random() * 6);
        for (let j = 0; j < 10; j++) {
          const foam = y + random() * random() * 33;
          c.fillStyle = j % 2 ? '#ffffffad' : '#cef4dc70';
          c.fillRect(i, foam, 1 + random() * 5, 1 + random() * 1.7);
        }
      }
    },
    { repeat: [6, 1] }
  );
  const sand = new THREE.Mesh(G.plane(60, 1.139 * field.d), new THREE.MeshStandardMaterial({ map }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(6.5, 0.129, field.z1 - sand.geometry.parameters.height / 2);
  sand.receiveShadow = true;
  object.add(sand);
  // Keep the centre of the beach open around the starting position.
  const near = field.near,
    z = field.z1 - 0.535 * field.d;
  const first = Math.max(3.23, near * 0.55);
  for (const s of [-1, 1]) {
    for (let offset = first; offset <= near + 0.36; offset += 4.38) {
      const x = 6.5 + s * offset;
      const tree = new Bake();
      palm(tree, x, 0.13, z, 1, -s * 0.109, random, 1.54);
      add(tree, (u, v) => Math.abs(u - x) < 1.02 && v > field.z1 - 2 * field.d);
    }
    for (const [offset, colour] of [
      [first - 1.28, s === 1 ? '#177adf' : '#f53431'],
      [first + 1.285, s === 1 ? '#f53431' : '#177adf'],
      [first + 2.884, s === 1 ? '#ffbf15' : '#f53431'],
    ]) {
      if (offset > near - 0.168) continue;
      const x = 6.5 + s * offset;
      const chair = new Bake();
      parasol(chair, x, z, colour);
      add(chair, (u, v) => Math.abs(u - x) < 0.874 && v > field.z1 - field.d);
    }
  }
}

// Build the bands stone by stone. Each course follows the same sine curve
// so that the black basalt and cream limestone meet without a jagged seam.
function calcada() {
  const random = mulberry(349);
  const map = canvasTex(
    1024,
    384,
    (c, w, h) => {
      const course = 12,
        length = 16;
      const wave = (x) => 52 * Math.sin((Math.PI * 4 * x) / w);
      c.fillStyle = '#aa9985';
      c.fillRect(0, 0, w, h);
      for (let r = -6; r < 38; r++) {
        const dark = (r + 30) % 16 < 8;
        const shift = Math.floor(random() * length);
        for (let i = -1; i < 64; i++) {
          const x = i * length + shift,
            y = course * r;
          const grey = Math.floor(random() * (dark ? 25 : 23));
          c.fillStyle = dark
            ? 'rgb(' + (35 + grey) + ',' + (34 + grey) + ',' + (39 + grey) + ')'
            : 'rgb(' + (250 - grey) + ',' + (220 - grey) + ',' + (184 - grey) + ')';
          c.beginPath();
          c.moveTo(x + 0.42, y + wave(x) + 0.54);
          c.lineTo(x + length - 0.46, y + wave(x + length) + 0.5);
          c.lineTo(x + length - 0.48, y + wave(x + length) + course - 0.53);
          c.lineTo(x + 0.45, y + wave(x) + course - 0.5);
          c.closePath();
          c.fill();
        }
      }
    },
    { repeat: [20, 1] }
  );
  return new THREE.MeshStandardMaterial({ map, roughness: 0.87 });
}

// The seam between the two safe rows carries planters and a stone crossing.
function flowerBeds(b, field, z, add) {
  const rand = mulberry(99);
  const d = field.d;
  box(b, '#b99a7c', 6.5, 0.138, z, 1.14, 0.012, 2 * d - 0.2);
  for (let i = 0; i < 10; i++) {
    box(b, i % 2 ? '#f5e0bd' : '#d7b996', 6.5, 0.148, z + ((i - 4.5) * (2 * d - 0.2)) / 10, 1.026, 0.009, (2 * d - 0.2) / 10);
  }
  for (const s of [-1, 1]) {
    box(b, stone, 6.5 + s * 0.565, 0.147, z, 0.08, 0.024, 2 * d - 0.2);
    for (const end of [-1, 1]) {
      const x = 6.5 + s * 0.701,
        v = z + end * (d - 0.189);
      drum(b, '#5a4b43', x, 0.14, v, 0.048, 0.168, 0.039, 8);
      drum(b, '#ffbf4c', x, 0.307, v, 0.053, 0.039, 0.049, 8);
    }
  }
  for (let i = -7; i <= 7; i++) {
    if (!i || Math.abs(i) * 3.55 > field.near + 2) continue;
    const x = 6.5 + Math.sign(i) * (Math.abs(i) * 3.55 - 1.25);
    const bed = new Bake();
    for (const [w, h, depth, y, c] of [
      [1.96, 0.107, 0.899, 0.188, '#ba8f5f'],
      [1.94, 0.069, 0.872, 0.265, stone],
      [1.694, 0.031, 0.729, 0.301, '#4c6923'],
    ]) {
      bed.add(G.cyl(0.5, 0.512, h, 24), c, { at: [x, y, z], scale: [w, 1, depth] });
    }
    const tall = i % 2 === 0;
    palm(bed, x - 0.28, 0.295, z - 0.023, tall ? 0.511 : 0.408, -0.057, rand);
    palm(bed, x + 0.325, 0.295, z - 0.054, tall ? 0.381 : 0.467, 0.043, rand);
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4,
        radius = Math.sqrt(rand());
      bed.add(G.ico(1, 0), j % 2 ? '#194212' : '#21550e', {
        at: [x + Math.cos(a) * radius * 0.703, 0.34, z + Math.sin(a) * radius * 0.235],
        scale: [0.152, 0.131, 0.12],
        to: j % 2 ? '#76991b' : '#527621',
      });
    }
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.301,
        v = z + 0.172 * Math.cos(0.718 * j);
      const colour = j % 2 ? '#ffb500' : '#ef310b';
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 0.4;
        bed.add(G.ico(0.062, 0), colour, {
          at: [u + 0.064 * Math.cos(a), 0.479 + 0.035 * Math.sin(a), v + 0.062 * Math.sin(a)],
        });
      }
      bed.add(G.ico(0.047, 0), '#ffdc32', { at: [u, 0.518, v + 0.021] });
    }
    add(bed, (u, v) => Math.abs(u - x) < 1.24 && Math.abs(v - z) < d);
  }
}

function mosaic(ctx) {
  const { game, field, bake } = ctx;
  const object = new THREE.Group(),
    mat = calcada(),
    props = [];
  function add(b, overlaps) {
    const part = walkThrough(b, ctx, overlaps);
    object.add(part.object);
    props.push(part);
  }
  for (const row of game.rows) {
    if (row.kind !== 'safe' || game.rows[row.row - 1].kind === 'safe') continue;
    const pair = game.rows[row.row + 1].kind === 'safe';
    const seafront = !pair && row.style === 'copacabana';
    const depth = pair ? field.d * 2 - 0.2 : (seafront ? 0.859 : 0.59) * field.d;
    const tile = new THREE.Mesh(G.plane(60, depth), mat);
    // The narrower refuge above the cycle lane carries just one band.
    if (!pair && !seafront) {
      const uv = tile.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 0.12 + uv.getY(i) * 0.5);
    }
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(6.5, 0.134, field.z(row.row) + field.d * (pair ? 0.5 : seafront ? -0.07 : 0));
    tile.receiveShadow = true;
    object.add(tile);
    if (pair) flowerBeds(bake, field, tile.position.z, add);
  }
  beach(object, field, add);
  return {
    object,
    update(t, dt) {
      for (const part of props) part.update(t, dt);
    },
  };
}

export default {
  wallZ: SHORE_Z,
  span: 26,
  upright: { x: 0.3, width: 12.3, rearranged: true }, // from the Redeemer to Sugarloaf
  env: { skyTop: '#318fda', skyBottom: '#b2e6f4', ground: '#eedbb6' },
  backdrop: paintBay,
  plain: { paving: false },
  field: mosaic,
  build: buildSkyline,
};
