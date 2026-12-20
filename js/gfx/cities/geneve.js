import { skyline } from './skyline.js';
import { THREE, Bake, G, PROPS, mulberry } from '../kit.js';
import { box, drum, house, beam, ink, stone, horizon, promenade, tracks } from './streets.js';

// Mist catches the light just above the crest of the Jet d’Eau.
function spray(group, h) {
  const rand = mulberry(36),
    n = 132;
  const positions = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  const drops = Array.from({ length: n }, () => [rand(), rand() - 0.5, rand() * 24]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', positions);
  const mist = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      size: 1.45,
      sizeAttenuation: false,
      color: '#f8ffff',
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      toneMapped: false,
    })
  );
  mist.frustumCulled = false;
  group.add(mist);
  return (t) => {
    for (let i = 0; i < drops.length; i++) {
      const [start, x, y] = drops[i];
      const u = (start + t * 0.49) % 1;
      positions.setXYZ(i, 1115 - 768 + x * (9 + u * 54) - 12 * u * u, h - 18 - y - 132 * (2 * u - 1) ** 2, 1);
    }
    positions.needsUpdate = true;
  };
}

function clock(b) {
  const x = 5.6,
    z = -1.52;
  drum(b, '#59953b', x, 0.13, z, 1.04, 0.13, 1, 36);
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    b.add(G.ico(0.094, 0), i % 4 ? '#ec4350' : '#ffde36', { at: [x + 0.89 * Math.sin(a), 0.3, z + 0.89 * Math.cos(a)] });
  }
  for (const i of [-1, 1]) beam(b, stone, [x, 0.39, z], [x + i * 0.53, 0.39, z + (i > 0 ? -0.45 : 0.18)], 0.045);
  drum(b, '#f8b130', x, 0.35, z, 0.09, 0.09);
}
export default {
  skyline: await skyline('geneve', '#4693d7', 1.8, spray),
  env: { skyTop: '#5cabe5', skyBottom: '#f1f7ff', ground: '#d3c9b7' },
  backdrop: horizon(['#b1cce6', '#7295b4'], true),
  field: tracks,
  build() {
    const b = new Bake(),
      rand = mulberry(25);
    for (let i = -9; i < 10; i++) {
      const x = i * 2.26 + 6.5;
      if (x > 2.6 && x < 12.6) continue;
      for (const z of [-1.5, -4.5]) house(b, x, z, 2.24, 1.8 + rand(), i % 2 ? '#eed6ab' : '#efe4d6', '#596375');
      beam(b, ink, [x, 0.2, -1.12], [x, 2.28, -1.12], 0.02);
      box(b, '#db2232', x + 0.26, 2, -1.12, 0.51, 0.51, 0.04);
      for (const w of [0.1, 0.32]) box(b, '#fffafa', x + 0.26, 2, -1.09, w, 0.42 - w, 0.025);
    }
    // St Pierre and its copper flèche above the flower clock.
    house(b, 5.46, -3.48, 2.34, 1.73, '#c49b70', '#718695');
    drum(b, '#539a8c', 5.46, 1.95, -3.79, 0.31, 2.52, 0.012, 8);
    for (const x of [4.35, 6.57]) {
      box(b, '#d4b38f', x, 1.53, -3.41, 0.71, 2.82, 0.84, stone);
      for (const y of [1.47, 2.24, 2.91]) box(b, stone, x, y, -3.41, 0.83, 0.09, 0.95);
      for (const offset of [-0.13, 0.13]) box(b, ink, x + offset, 2.56, -2.974, 0.135, 0.4, 0.04);
      b.add(G.pyramid(0.91, 0.91), '#807568', { at: [x, 2.95, -3.41] });
    }
    for (let i = 0; i < 6; i++) drum(b, stone, 4.73 + i * 0.29, 0.13, -2.86, 0.084, 1.16);
    b.add(G.prism(1.75, 0.53, 0.88), stone, { at: [5.46, 1.29, -3.14] });
    clock(b);
    box(b, '#449fc7', 9.86, 0.136, -4.19, 5.7, 0.03, 5.6);
    for (let j = 0; j < 80; j++)
      box(b, '#91d1ea', 7.12 + rand() * 5.42, 0.16, -1.47 - rand() * 5.39, 0.08 + rand() * 0.23, 0.012, 0.023);
    for (const x of [7.84, 10.7, 11.9]) {
      const z = x > 11 ? -3.5 : -2.14;
      b.add(G.rbox(0.74, 0.16, 0.32, 0.07), ink, { at: [x, 0.21, z] });
      b.add(
        G.extrude(
          [
            [0, 0],
            [0.39, 0],
            [0.02, 0.8],
          ],
          0.03
        ),
        stone,
        { at: [x - 0.13, 0.32, z] }
      );
    }
    for (const x of [2.75, 3.43, 7, 11.82]) PROPS.tree(b, x, -1.38, { y: 0.12, scale: 1.25 });
    promenade(b);
    // Foam on the lake and a windblown crest of droplets.
    const jet = new Bake();
    drum(jet, '#d7f6ff', 0, 0, 0, 0.067, 3.99, 0.178);
    for (let i = 0; i < 75; i++) {
      const u = rand(),
        v = rand();
      jet.add(G.ico(0.024 + rand() * 0.048, 0), '#f3fcff', {
        at: [0.69 * u + (v - 0.5) * 0.28, 4.09 - u * u * 3.9 + rand() * 0.14, rand() * 0.29 - 0.14],
        scale: [1, 2, 1],
      });
    }
    for (let i = 1; i <= 3; i++)
      b.add(G.torus(0.23 * i, 0.025, 4, 24), '#efefff', { at: [9.3, 0.17, -3.1], rot: [Math.PI / 2, 0, 0] });
    const object = b.build(),
      spray = jet.build({ castShadow: false });
    object.add(spray);
    spray.position.set(9.3, 0.16, -3.1);
    return {
      object,
      update(t) {
        spray.scale.y = 0.99 + 0.025 * Math.sin(3 * t);
      },
    };
  },
};
