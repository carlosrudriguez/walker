/**
 * The trees of Buenos Aires in the skyline: jacarandas in bloom, with a dark
 * forked trunk, boughs that show through a wide, broken crown in several
 * violets, loose blossom at its edge and more of it fallen underneath; tipas in
 * yellow flower; and palo borracho with its bottle trunk and pink flowers. The
 * lighter trees of the playing field are in ./hedge.js. Uses kit.js and the
 * foliage of ../shared/plants.js; everything is added to a Bake.
 */
import { THREE, G } from '../../kit.js';
import { bough, clump, loose } from '../shared/plants.js';
import { addRaw, mix } from '../shared/shapes.js';

const VIOLET = [['#6d4fc0', '#b7a0f6'], ['#7f60d2', '#cbb8ff'], ['#5d41ae', '#a48cec'], ['#8c68cc', '#d8c2fb']],
  DUSK = [['#5a46a4', '#9484dc'], ['#6650b4', '#a596e6']], // the shaded side
  TIPA = [['#3f7a34', '#93bd52'], ['#4a8638', '#a8cc5c'], ['#5c8c34', '#c4cc54']];
const BARK = ['#3a2c28', '#7a6254'],
  GREY = ['#6c665a', '#a8a08c'];

/** Fallen flowers round the foot of a tree, one small triangle each. */
export function carpet(b, x, y, z, r, n, rand, tones = VIOLET) {
  const pos = [],
    colours = [],
    normal = [];
  for (let i = 0; i < n; i++) {
    const a = rand() * 6.3,
      d = r * Math.pow(rand(), 0.7),
      [u, v] = [x + d * Math.cos(a), z + d * 0.62 * Math.sin(a)],
      t = rand() * 6.3,
      s = 0.017 + rand() * 0.016,
      c = mix(...tones[Math.floor(rand() * tones.length)], 0.4 + rand() * 0.6);
    for (const k of [0, -2.2, -4.1]) {
      pos.push(u + s * Math.cos(t + k), y + 0.012 + 0.003 * (i % 3), v + s * Math.sin(t + k));
      colours.push(c.r, c.g, c.b);
      normal.push(0, 1, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  addRaw(b, g);
}

/**
 * A jacaranda `s` units tall. `full` gives the forked boughs, the many-clumped
 * crown and the carpet of a near tree; `tones` turns it into another species.
 */
export function jacaranda(b, x, y, z, s, rand, { full = true, tones = VIOLET, bark = BARK, wide = 1, fallen = full } = {}) {
  const lean = (rand() - 0.5) * 0.12,
    turn = rand() * 6.3,
    at = (u, v, w) => [x + u * s, y + v * s, z + w * s];
  bough(b, at(0, -0.02, 0), at(lean * 0.5, 0.2, 0), 0.04 * s, 0.03 * s, 7, bark);
  bough(b, at(lean * 0.5, 0.19, 0), at(lean, 0.36, 0), 0.03 * s, 0.024 * s, 6, bark);
  const spots = [];
  const limbs = full ? 6 : 3;
  for (let i = 0; i < limbs; i++) {
    const a = turn + (i / limbs) * 6.28,
      far = (0.25 + rand() * 0.07) * wide,
      [cu, cw] = [Math.cos(a), Math.sin(a) * 0.8],
      v = 0.66 + 0.08 * Math.sin(i * 2.4);
    const mid = at(lean + cu * far * 0.45, 0.5, cw * far * 0.45);
    bough(b, at(lean, 0.33, 0), mid, 0.024 * s, 0.016 * s, 5, bark);
    bough(b, mid, at(lean + cu * far, v, cw * far), 0.016 * s, 0.007 * s, 4, bark);
    if (full) bough(b, mid, at(lean + Math.cos(a + 0.7) * far * 0.8, 0.72, Math.sin(a + 0.7) * far * 0.64), 0.012 * s, 0.005 * s, 4, bark);
    spots.push([lean + cu * far * 1.12, v + 0.05, cw * far * 1.12, 0.135 + rand() * 0.03]);
    if (full) {
      spots.push([lean + Math.cos(a + 0.5) * far * 0.72, 0.83 + 0.03 * Math.cos(i * 3), Math.sin(a + 0.5) * far * 0.6, 0.145 + rand() * 0.03]);
      spots.push([lean + Math.cos(a - 0.3) * far * 1.32, v - 0.05 - rand() * 0.03, Math.sin(a - 0.3) * far * 1.1, 0.085 + rand() * 0.03]);
    } else spots.push([lean + Math.cos(a + 1) * far * 0.62, 0.82, Math.sin(a + 1) * far * 0.5, 0.17]);
  }
  spots.push([lean, 0.92, 0, full ? 0.155 : 0.17]);
  const placed = spots.map(([u, v, w, r]) => [...at(u, v, w), r * s * (full ? 1 : 1.2), 0.74]);
  for (const [u, v, w, r, tall] of placed) clump(b, u, v, w, r, tones === VIOLET && w < z - 0.06 * s ? DUSK : tones, rand, tall);
  loose(b, placed, full ? 150 : 24, 0.008 * s + 0.011, tones, rand);
  if (fallen) carpet(b, x, y, z + 0.04, 0.5 * s * wide, Math.round(45 * s), rand, tones);
}

export const tipa = (b, x, y, z, s, rand, o = {}) => {
  jacaranda(b, x, y, z, s, rand, { tones: TIPA, wide: 1.08, fallen: false, ...o });
  if (o.full !== false) carpet(b, x, y, z + 0.04, 0.5 * s, 40, rand, [['#d8b830', '#ffe878']]);
};

/** Palo borracho: a swollen green-grey trunk and a crown of pink flowers. */
export function paloBorracho(b, x, y, z, s, rand) {
  b.add(G.lathe([[0.05, 0], [0.095, 0.1], [0.1, 0.2], [0.06, 0.33], [0.035, 0.42]].map(([u, v]) => [u * s, v * s]), 9), GREY[0], { at: [x, y, z], to: '#a4a878' });
  for (let i = 0; i < 12; i++) {
    const a = -1 + rand() * 2;
    b.add(G.cone(0.007 * s, 0.022 * s, 4), '#4c463c', { at: [x + 0.095 * s * Math.sin(a), y + (0.1 + rand() * 0.18) * s, z + 0.095 * s * Math.cos(a)], rot: [Math.PI / 2, 0, -a] });
  }
  jacaranda(b, x, y + 0.02 * s, z, s, rand, { tones: [['#c4568c', '#ffb4d4'], ['#5c9444', '#b0d068'], ['#d4709c', '#ffcce0']], bark: GREY, wide: 0.9, fallen: false });
  carpet(b, x, y, z + 0.04, 0.4 * s, 40, rand, [['#d8709c', '#ffc8dc']]);
}
