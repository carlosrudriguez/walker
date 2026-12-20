import { skyline } from './skyline.js';
import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { arch, box, drum, beam, house, stone, ink, horizon, promenade, walkThrough } from './streets.js';

// The miniature Santa Teresa tram runs on the aqueduct's own track.
// Local coordinates on the backboard follow the artwork at 1536 pixels.
function bondinho(group, h) {
  const bay = canvasTex(240, 124, (c, w, d) => {
    const water = c.createLinearGradient(0, 0, 0, d);
    water.addColorStop(0, '#4fb5ce');
    water.addColorStop(1, '#3fb6cf');
    c.fillStyle = water;
    c.fillRect(0, 0, w, d);
    const random = mulberry(901);
    for (let i = 0; i < 320; i++) {
      c.fillStyle = i % 2 ? '#89e1e825' : '#158aaa14';
      c.fillRect(random() * w, random() * d, random() * 18, 1 + random() * 2);
    }
    c.fillStyle = '#e9dcbd';
    c.fillRect(0, 113, w, 11);
    c.fillStyle = '#594938';
    c.fillRect(0, 116, w, 8);
    c.fillStyle = '#342e28';
    c.fillRect(0, 119, w, 3);
    c.fillStyle = '#36575e';
    c.fillRect(0, 25, w, 2.6);
  });
  const behind = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 62),
    new THREE.MeshBasicMaterial({ map: bay, toneMapped: false, fog: false })
  );
  behind.position.set(752 - 768, h - 194, 0.12);
  group.add(behind);
  const b = new Bake(),
    yellow = '#ffbc0a',
    edge = '#39291c';
  for (const u of [-31, 31]) {
    b.add(G.cyl(5.2, 5.2, 12, 16), ink, { at: [u, 5.1, 0], rot: [Math.PI / 2, 0, 0] });
    box(b, edge, u, 5, 0, 24, 3, 12);
  }
  box(b, '#251e1c', 0, 6, 0, 95, 5, 14);
  b.add(G.rbox(96, 24, 15, 2), yellow, { at: [0, 19, 0], mat: 'glow' });
  box(b, ink, 0, 21, 7.6, 64, 21, 1);
  for (let i = 0; i < 6; i++) {
    const u = -26 + i * 10.4;
    b.add(G.sphere(2.75, 9, 6), '#ecac73', { at: [u, 22, 9] });
    b.add(G.dome(2.93, 9, 4), i % 2 ? edge : ink, { at: [u, 22.9, 9] });
    box(b, ['#c45436', '#e8b982', '#43769c', '#e07b54'][i % 4], u, 15, 9, 6.6, 8, 3);
    box(b, yellow, u + 5.2, 20.5, 10, 1.45, 22, 1.6, null, 'glow');
  }
  for (const s of [-1, 1]) {
    box(b, '#456474', s * 39.5, 25, 8, 11, 9.2, 1);
    box(b, yellow, s * 39.5, 25, 9, 1.5, 10, 1, null, 'glow');
    box(b, edge, s * 38, 16, 8, 2, 3, 1);
    box(b, yellow, s * 32, 21, 9, 2, 23, 1, null, 'glow');
  }
  b.add(G.rbox(98, 4, 18, 1.7), '#854720', { at: [0, 33, 0] });
  box(b, yellow, 0, 30.6, 0, 99, 1.7, 18, null, 'glow');
  box(b, edge, 0, 35.3, 0, 9, 4, 5);
  beam(b, ink, [0, 37, 0], [-29, 50, 0], 0.87);
  const car = b.build({ castShadow: false, receiveShadow: false });
  group.add(car);
  car.rotation.x = 0.115;
  car.position.set(-27, h - 224, 10);
  return (t) => {
    car.position.x = -44 + 63 * Math.sin(0.41 * t);
  };
}

function summit(b, x, z, h, r, rock) {
  const profile = [
    [1, 0],
    [0.91, 0.32],
    [0.73, 0.61],
    [0.57, 0.82],
    [0.39, 0.956],
    [0.21, 1],
    [0, 1],
  ];
  b.add(
    G.lathe(
      profile.map(([u, v]) => [u * r, v * h]),
      13
    ),
    rock ? '#655952' : '#24584a',
    { at: [x, 0, z], scale: [1, 1, 0.79], mat: 'flat', to: rock ? '#bb906c' : '#7eac4b' }
  );
  for (let i = 0; i < 28; i++) {
    const a = i * 2.4,
      v = i / 28,
      f = rock ? 0.42 : 0.8;
    b.add(G.ico(0.36, 0), i % 2 ? '#5b963c' : '#418050', {
      at: [x + r * (1 - v * f * 0.64) * Math.cos(a), 0.3 + v * f * h, z + r * 0.73 * (1 - v * f * 0.64) * Math.sin(a)],
      mat: 'flat',
    });
  }
}

function corcovado(b) {
  summit(b, 3.57, -3.55, 2.97, 2.13, false);
  box(b, '#635747', 3.57, 3.08, -3.55, 0.63, 0.23, 0.55);
  b.add(
    G.extrude(
      [
        [-0.3, 0],
        [-0.16, 0.88],
        [-0.27, 1.14],
        [0.27, 1.14],
        [0.16, 0.88],
        [0.3, 0],
      ],
      0.29
    ),
    stone,
    { at: [3.57, 3.2, -3.55] }
  );
  for (const s of [-1, 1]) {
    b.add(
      G.extrude(
        [
          [0, 0.89],
          [s * 0.84, 1.04],
          [s * 0.84, 1.21],
          [0, 1.15],
        ],
        0.21
      ),
      stone,
      { at: [3.57, 3.2, -3.55] }
    );
    box(b, stone, 3.57 + s * 0.93, 4.33, -3.55, 0.19, 0.087, 0.145);
    beam(b, '#dfd7c4', [3.57 + s * 0.19, 3.24, -3.395], [3.57 + s * 0.053, 4.3, -3.395], 0.034);
  }
  b.add(G.ico(0.149), stone, { at: [3.57, 4.46, -3.55], scale: [0.91, 1.28, 0.93] });
}

function lapa(b) {
  // Run both tiers behind the cathedral. The outer walls mask the rail ends.
  for (let i = 0; i < 9; i++) {
    for (let k = 0; k < 2; k++) arch(b, 5.16 + i * 0.407, 0.12 + k * 0.627, -2.31, 0.407, 0.64, 0.64, '#ecdfc5');
  }
  box(b, stone, 6.78, 1.42, -2.31, 3.73, 0.11, 0.75);
  for (const s of [-1, 1]) box(b, ink, 6.78, 1.49, -2.31 + s * 0.11, 3.7, 0.035, 0.028);
  for (const x of [5.15, 7.91]) drum(b, ink, x, 1.48, -2.46, 0.022, 0.94);
  beam(b, ink, [5.15, 2.41, -2.46], [7.91, 2.41, -2.46], 0.011);
  const x = 8.16,
    z = -1.62;
  drum(b, '#594c45', x, 0.13, z, 1.18, 2.25, 0.42, 24);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const point = (r, h) => [x + r * Math.sin(a), h, z + r * Math.cos(a)];
    beam(b, i % 3 ? '#c0af97' : stone, point(1.21, 0.15), point(0.45, 2.39), i % 3 ? 0.038 : 0.092);
  }
  for (let i = 0; i < 7; i++) {
    const r = 1.16 - i * 0.098;
    b.add(G.torus(r, 0.024, 4, 24), '#a59481', { at: [x, 0.24 + i * 0.29, z], rot: [Math.PI / 2, 0, 0] });
  }
  drum(b, stone, x, 2.37, z, 0.49, 0.22, 0.64);
  drum(b, ink, x, 2.59, z, 0.032, 0.56);
  box(b, ink, x, 2.96, z, 0.34, 0.048, 0.05);
  box(b, ink, x, 0.31, z + 1.14, 0.34, 0.36, 0.07);
  const car = new Bake();
  box(car, '#ffbf18', 0, 0.24, 0, 1.21, 0.39, 0.42, null, 'glow');
  for (let i = -3; i <= 3; i++) box(car, ink, i * 0.154, 0.31, 0, 0.113, 0.19, 0.44);
  box(car, '#9b5a27', 0, 0.47, 0, 1.32, 0.058, 0.475);
  beam(car, ink, [0, 0.49, 0], [-0.41, 0.92, -0.16], 0.018);
  for (const u of [-0.38, 0.38]) car.add(G.cyl(0.085, 0.085, 0.37, 10), ink, { at: [u, 0.075, 0], rot: [Math.PI / 2, 0, 0] });
  return car.build();
}

// Fold each frond about a curved midrib. The two faces catch different
// amounts of sun, with notches along the outer edge of each leaflet.
function frond(lift, drop) {
  const points = [];
  let last;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10,
      h = lift * 4 * t * (1 - t) - drop * t * t;
    const w = 0.182 * Math.sin(Math.PI * t) * (i > 3 && i % 2 ? 0.66 : 1);
    const row = [
      [t - 0.34 * w, h - 0.47 * w, -w],
      [t, h, 0],
      [t - 0.24 * w, h - 0.63 * w, w],
    ];
    if (last)
      for (let j = 0; j < 2; j++) {
        points.push(...last[j], ...last[j + 1], ...row[j], ...row[j], ...last[j + 1], ...row[j + 1]);
      }
    last = row;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return geo;
}

function palm(b, x, y, z, size, lean, rand, height = 1.23) {
  const h = height * size;
  for (let j = 0; j < 6; j++) {
    const t = j / 6;
    b.add(G.cyl((0.092 - t * 0.047) * size, (0.116 - t * 0.06) * size, h / 6 + 0.012, 9), '#743e24', {
      at: [x + lean * (t + 1 / 12), y + h * (t + 1 / 12), z],
      rot: [0, 0, -Math.atan(lean / h)],
      to: '#ca8d46',
    });
  }
  const top = [x + lean, y + h, z];
  for (let j = 0; j < 3; j++)
    b.add(G.ico(0.088 * size, 0), '#925724', { at: [top[0] + (j - 1) * size * 0.09, top[1] - 0.052 * size, z + size * 0.045] });
  const phase = rand() * Math.PI;
  for (let j = 0; j < 15; j++) {
    const high = j >= 9;
    const scale = (high ? 0.49 : 0.668) * size * (0.87 + rand() * 0.23);
    b.add(frond(high ? 0.56 : 0.31, high ? 0.09 : 0.25 + rand() * 0.17), high ? '#466615' : '#133e1b', {
      at: top,
      rot: [0, phase + j * 2.4, 0],
      scale,
      to: ['#789818', '#557608', '#afba13', '#447212'][j % 4],
    });
  }
}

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
  skyline: await skyline('rio', '#3190d9', 1.29, bondinho),
  env: { skyTop: '#318fda', skyBottom: '#b2e6f4', ground: '#eedbb6' },
  backdrop: horizon(['#89b4c5', '#478b99']),
  plain: { paving: false },
  field: mosaic,
  build() {
    const b = new Bake(),
      random = mulberry(85);
    const palette = ['#eb985b', '#efbe4d', '#51a3b5', '#e9685a', '#ffe0a3'];
    box(b, '#42b9c9', 6.5, 0.14, -5.51, 49, 0.04, 3.93);
    for (let i = 0; i < 96; i++) box(b, '#aceafa', -8 + 31 * random(), 0.17, -7 + random() * 3, 0.22, 0.016, 0.025);
    for (let i = -10; i <= 10; i++) {
      if (Math.abs(i) < 3) continue;
      house(b, 6.5 + i * 1.72, -1.46, 1.69, 1.65 + random(), palette[(i + 10) % 5], null);
      if (Math.abs(i) > 3) house(b, 6.5 + i * 1.72, -3.41, 1.68, 2 + random() * 1.17, '#f1e6cd', null);
    }
    corcovado(b);
    for (let i = 0; i < 27; i++) {
      const x = 1.05 + (i % 9) * 0.51,
        y = 0.14 + Math.floor(i / 9) * 0.54 + 0.24 * Math.sin(i);
      box(b, palette[i % 5], x, y + 0.37, -1.77, 0.49, 0.7, 0.51);
      box(b, stone, x, y + 0.73, -1.77, 0.53, 0.069, 0.55);
      for (const s of [-1, 1]) box(b, ink, x + s * 0.109, y + 0.48, -1.5, 0.103, 0.16, 0.025);
    }
    for (let i = 0; i < 3; i++) house(b, 3.48 + 0.6 * i, -1.21, 0.58, 1.22, palette[i + 1], '#ac5340');
    const tram = lapa(b);
    summit(b, 9.98, -3.73, 3.75, 1.74, true);
    box(b, stone, 9.98, 3.85, -3.73, 0.52, 0.22, 0.38);
    const object = new THREE.Group(),
      cars = [];
    for (const [x, y] of [
      [9.98, 4.11],
      [6.08, 2.85],
    ]) {
      drum(b, ink, x, 0.14, -3.03, 0.039, y - 0.14);
      box(b, ink, x, y, -3.03, 0.05, 0.065, 0.66);
    }
    for (const side of [-1, 1]) {
      const z = -3.03 + side * 0.27;
      beam(b, ink, [9.98, 4.11, z], [6.08, 2.85, z], 0.015);
      const car = new Bake();
      box(car, '#d13e2a', 0, -0.41, 0, 0.44, 0.31, 0.3, null, 'glow');
      box(car, ink, 0, -0.35, 0, 0.45, 0.14, 0.32);
      box(car, stone, 0, -0.24, 0, 0.46, 0.05, 0.31);
      beam(car, ink, [0, -0.23, 0], [0, 0, 0], 0.022);
      const cab = car.build();
      cab.position.z = z;
      cars.push(cab);
      object.add(cab);
    }
    promenade(b, 'palm');
    object.add(b.build(), tram);
    return {
      object,
      update(t) {
        tram.position.set(6.36 + Math.sin(t * 0.47) * 0.91, 1.5, -2.31);
        for (let i = 0; i < cars.length; i++) {
          const u = 0.5 + 0.47 * Math.sin(t * 0.32 + i * Math.PI);
          cars[i].position.x = 9.98 - 3.9 * u;
          cars[i].position.y = 4.11 - 1.26 * u;
        }
      },
    };
  },
};
