import { skyline } from './skyline.js';
import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { arch, box, drum, beam, house, stone, ink, horizon, promenade } from './streets.js';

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

// Keep the whole starting row walkable. The surf is a painted strip at
// the near edge, and the parasols sit between cells at the waterline.
function beach(b, object, field) {
  const random = mulberry(228);
  const map = canvasTex(
    1024,
    128,
    (c, w, h) => {
      c.fillStyle = '#ffd68e';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2800; i++) {
        c.fillStyle = i % 3 ? '#fff0c2' : '#e1b36a';
        c.fillRect(random() * w, random() * h, 1.5, 1.5);
      }
      for (let i = 0; i < w; i++) {
        const a = (i * 2 * Math.PI) / w;
        const y = 92 + 6 * Math.sin(3 * a) + 3 * Math.cos(9 * a) + 1.6 * Math.sin(31 * a);
        c.fillStyle = '#f3bd77';
        c.fillRect(i, y - 9, 1, 54);
        c.fillStyle = '#e8dfad';
        c.fillRect(i, y - 5, 1, 50);
        c.fillStyle = '#6ad3c4';
        c.fillRect(i, y + 2, 1, 48);
        c.fillStyle = '#32b4bb';
        c.fillRect(i, y + 11 + random() * 5, 1, 43);
        c.fillStyle = '#13989f';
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
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(60, field.d), new THREE.MeshStandardMaterial({ map }));
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(6.5, 0.129, field.z1 - field.d / 2);
  sand.receiveShadow = true;
  object.add(sand);
  for (let i = -6; i < 6; i++) {
    const x = 6.5 + (i + 0.5) * 5;
    const colour = i % 2 ? '#df4032' : '#1974bd';
    const z = field.z1 - 0.5 * field.d;
    const u = x + (i % 2 ? -0.56 : 0.56);
    box(b, stone, u, 0.134, z - 0.06, 0.39, 0.008, 0.55);
    for (let k = -2; k <= 2; k++) box(b, colour, u, 0.142, z - 0.06 + k * 0.11, 0.39, 0.006, 0.062);
    drum(b, '#905234', x, 0.13, z, 0.017, 0.38);
    for (let k = 0; k < 10; k++) {
      const wedge = new THREE.CylinderGeometry(0.01, 0.33, 0.16, 1, 1, true, (k * Math.PI) / 5, Math.PI / 5);
      b.add(wedge, k % 2 ? stone : colour, { at: [x, 0.47, z], mat: 'flat' });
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
      const wave = (x) => 40 * Math.sin((Math.PI * 4 * x) / w);
      c.fillStyle = '#aa9985';
      c.fillRect(0, 0, w, h);
      for (let r = -4; r < 36; r++) {
        const dark = (r + 28) % 16 < 7;
        const shift = Math.floor(random() * length);
        for (let i = -1; i < 64; i++) {
          const x = i * length + shift,
            y = course * r;
          const grey = Math.floor(random() * (dark ? 25 : 23));
          c.fillStyle = dark
            ? 'rgb(' + (35 + grey) + ',' + (34 + grey) + ',' + (39 + grey) + ')'
            : 'rgb(' + (251 - grey) + ',' + (235 - grey) + ',' + (206 - grey) + ')';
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
    { repeat: [15, 1] }
  );
  return new THREE.MeshStandardMaterial({ map, roughness: 0.87 });
}

// Shallow flower beds follow the join between the two rows, clear of
// the centres where walkers, coins and handoff diamonds are placed.
function flowerBeds(b, field, z) {
  const rand = mulberry(99);
  for (let i = -7; i <= 7; i++) {
    if (!i || Math.abs(i) * 3 > field.near + 2) continue;
    const x = 6.5 + 3 * i;
    b.add(G.cyl(0.5, 0.52, 0.036, 22), '#ad9172', { at: [x, 0.15, z], scale: [1.48, 1, 0.626] });
    b.add(G.cyl(0.5, 0.51, 0.012, 22), '#fff3cd', { at: [x, 0.171, z], scale: [1.46, 1, 0.61] });
    b.add(G.cyl(0.5, 0.5, 0.012, 22), '#485733', { at: [x, 0.179, z], scale: [1.29, 1, 0.491] });
    for (let k = -2; k <= 2; k++) {
      const u = x + k * 0.226;
      for (let j = 0; j < 9; j++) {
        const a = j * 2.39996;
        b.add(G.ico(1, 0), ['#336738', '#739726', '#427b34', '#98b44a'][j % 4], {
          at: [u + Math.cos(a) * 0.105, 0.194, z + Math.sin(a) * 0.114],
          scale: [0.132, 0.036, 0.061],
          rot: [0, -a, 0],
          mat: 'flat',
        });
      }
      for (let j = 0; j < 4; j++) {
        b.add(G.ico(0.05, 0), k % 2 ? '#ff5726' : '#ffd632', {
          at: [u + rand() * 0.152 - 0.076, 0.235, z + rand() * 0.19 - 0.095],
          scale: [1, 0.64, 1],
        });
      }
    }
  }
}

function mosaic({ game, field, bake }) {
  const object = new THREE.Group(),
    mat = calcada();
  for (const row of game.rows) {
    if (row.kind !== 'safe' || game.rows[row.row - 1].kind === 'safe') continue;
    const pair = game.rows[row.row + 1].kind === 'safe';
    const promenade = pair || row.style === 'copacabana';
    const tile = new THREE.Mesh(G.plane(60, field.d * (pair ? 2 : 1) - (pair ? 0.2 : 0.14)), mat);
    // A narrow pavement has room for a single complete wave.
    if (!promenade) {
      const uv = tile.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.5);
    }
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(6.5, 0.134, field.z(row.row) + (pair ? field.d / 2 : 0));
    tile.receiveShadow = true;
    object.add(tile);
    if (pair) flowerBeds(bake, field, tile.position.z);
  }
  beach(bake, object, field);
  return { object };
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
        cars.forEach((cab, i) => {
          const u = 0.5 + 0.47 * Math.sin(t * 0.32 + i * Math.PI);
          cab.position.x = 9.98 - 3.9 * u;
          cab.position.y = 4.11 - 1.26 * u;
        });
      },
    };
  },
};
