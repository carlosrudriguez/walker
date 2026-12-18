import { THREE, Bake, G, canvasTex, mulberry } from '../kit.js';
import { arch, box, drum, beam, house, stone, ink, horizon, promenade } from './streets.js';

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
        const y = 106 + 6 * Math.sin(3 * a) + 2 * Math.cos(9 * a);
        c.fillStyle = '#fffbe6';
        c.fillRect(i, y - random() * 5, 1, 32);
        c.fillStyle = '#55d5d2';
        c.fillRect(i, y + random() * 3, 1, 32);
        c.fillStyle = '#26a8bc';
        c.fillRect(i, y + 10, 1, 32);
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
    const z = field.z1 - 0.33 * field.d;
    const u = x + (i % 2 ? -0.56 : 0.56);
    box(b, stone, u, 0.134, z - 0.19, 0.39, 0.008, 0.55);
    for (let k = -2; k <= 2; k++) box(b, colour, u, 0.142, z - 0.19 + k * 0.11, 0.39, 0.006, 0.062);
    drum(b, '#905234', x, 0.13, z, 0.017, 0.38);
    for (let k = 0; k < 10; k++) {
      const wedge = new THREE.CylinderGeometry(0.01, 0.33, 0.16, 1, 1, true, (k * Math.PI) / 5, Math.PI / 5);
      b.add(wedge, k % 2 ? stone : colour, { at: [x, 0.47, z], mat: 'flat' });
    }
  }
}

function mosaic({ game, field, bake }) {
  const tex = canvasTex(
    256,
    128,
    (c, w, h) => {
      c.fillStyle = '#f6e6c4';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#373842';
      c.lineWidth = 37;
      c.beginPath();
      for (let i = -10; i <= w + 10; i++) c.lineTo(i, 64 + 30 * Math.sin((i * Math.PI * 2) / w));
      c.stroke();
      c.fillStyle = '#b2987970';
      for (let i = 0; i < w; i += 7) c.fillRect(i, 0, 1, h);
      for (let j = 0; j < h; j += 7) c.fillRect(0, j, w, 1);
    },
    { repeat: [24, 1] }
  );
  const object = new THREE.Group(),
    mat = new THREE.MeshStandardMaterial({ map: tex });
  for (const row of game.rows) {
    if (row.style !== 'copacabana') continue;
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(60, field.d), mat);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(6.5, 0.129, field.z(row.row));
    tile.receiveShadow = true;
    object.add(tile);
  }
  beach(bake, object, field);
  return { object };
}

export default {
  env: { skyTop: '#318fda', skyBottom: '#b2e6f4', ground: '#eedbb6' },
  backdrop: horizon(['#89b4c5', '#478b99']),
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
