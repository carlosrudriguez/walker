/**
 * The roofs of Bellas Artes and what stands around the palace: the great dome
 * and its companions in orange and yellow maiolica between copper ribs, the
 * lantern with its dancers and the Mexican eagle, the two tall staffs with
 * eagles, the bronze Pegasus groups, lawns and flower borders. Uses kit.js,
 * ./parts.js, the skins of ./surfaces.js and the planting of ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { sweep } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { clad } from '../shared/skins.js';
import { flowers } from '../shared/plants.js';
import { BRONZE, opening, slabOn, statue } from './parts.js';

const RIB = '#e0a030',
  RIB_LIGHT = '#fff0a0';

/** A dome of maiolica panels, r wide and h tall, standing on y. */
function shell(b, x, y, z, r, h, ribs) {
  const g = new THREE.SphereGeometry(1, ribs * 2, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  clad(b, 'maiolica', g, '#ffffff', { at: [x, y, z], scale: [r, h, r], wrap: [ribs, 1.9] });
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2;
    if (Math.cos(a) < -0.35) continue;
    const at = (e) => [x + 1.012 * r * Math.cos(e) * -Math.cos(a - Math.PI / 2), y + 1.012 * h * Math.sin(e), z + 1.012 * r * Math.cos(e) * Math.sin(a + Math.PI / 2)];
    b.add(G.tube([0, 0.3, 0.6, 0.9, 1.2, 1.45].map(at), r * 0.016 + 0.003, 5, 3), RIB, { to: RIB_LIGHT });
  }
}

// An eagle with raised wings, s tall, looking to its left.
export function eagle(b, x, y, z, s, [low, high] = BRONZE) {
  b.sub({ at: [x, y, z], scale: s }, (p) => {
    p.add(sweep([[0, 0.1, 0, 0.05], [0, 0.26, 0, 0.13], [0, 0.46, 0.02, 0.12], [-0.02, 0.6, 0.04, 0.07], [-0.05, 0.68, 0.05, 0.065], [-0.14, 0.67, 0.06, 0.02]], 6), low, { to: high });
    for (const e of [-1, 1]) {
      p.add(G.extrude([[0, 0.3], [0.22, 0.52], [0.28, 0.98], [0.46, 0.92], [0.52, 0.66], [0.4, 0.38], [0.2, 0.2]], 0.05), low, { at: [0, 0, -0.03], rot: [0, e > 0 ? 0 : Math.PI, 0], to: high });
      p.add(G.cyl(0.03, 0.02, 0.18, 4), low, { at: [e * 0.05, 0.08, 0.02] });
    }
    p.add(G.extrude([[-0.12, -0.04], [0.12, -0.04], [0.04, 0.24], [-0.04, 0.24]], 0.03), low, { at: [0, 0.02, -0.06] });
  });
}

// The lantern: dancers in bronze about a globe that carries the eagle.
function lantern(b, y, z) {
  const [low, high] = BRONZE;
  b.add(G.lathe([[0.2, 0], [0.21, 0.03], [0.15, 0.05], [0.13, 0.09], [0.08, 0.1]], 14), low, { at: [0, y, z], to: high });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    statue(b, 0.105 * Math.sin(a), y + 0.06, z + 0.105 * Math.cos(a), 0.19, BRONZE, i % 2 ? 1 : -1);
  }
  b.add(G.lathe([[0.05, 0], [0.045, 0.16], [0.09, 0.19], [0.07, 0.22], [0.03, 0.235]], 8), low, { at: [0, y + 0.08, z], to: high });
  b.add(G.sphere(0.05, 8, 6), high, { at: [0, y + 0.34, z], mat: 'paint' });
  eagle(b, 0, y + 0.37, z, 0.25);
}

export function bellasDome(b, top, M) {
  const z = -0.86,
    y = top + 0.36;
  // the drum with its ring of lit windows
  b.add(G.cyl(0.66, 0.7, 0.36, 28, { base: true, open: true }), M[0], { at: [0, top, z], to: M[1] });
  b.add(G.cyl(0.7, 0.68, 0.05, 28, { base: true }), M[1], { at: [0, y - 0.02, z] });
  for (let i = -4; i <= 4; i++) b.sub({ at: [0.675 * Math.sin(i * 0.26), top + 0.12, z + 0.675 * Math.cos(i * 0.26)], rot: [0, i * 0.26, 0] }, (p) => opening(p, 0, 0, 0.004, 0.1, 0.16, { arch: true, lit: true, rows: 1, surround: M[1] }));
  shell(b, 0, y + 0.03, z, 0.63, 0.5, 20);
  lantern(b, y + 0.5, z);
  for (const s of [-1, 1]) {
    // smaller domes over the wings, on low drums
    b.add(G.cyl(0.37, 0.39, 0.12, 20, { base: true }), M[0], { at: [s * 1.0, top, -0.74], to: M[1] });
    shell(b, s * 1.0, top + 0.12, -0.74, 0.345, 0.27, 14);
    b.add(G.lathe([[0.05, 0], [0.03, 0.04], [0.045, 0.07], [0, 0.13]], 7), BRONZE[0], { at: [s * 1.0, top + 0.385, -0.74], to: BRONZE[1] });
  }
}

/** A winged horse in bronze rearing over a figure, on its marble plinth. */
function pegasus(b, x, z, dir, M) {
  slabOn(b, M[0], x, 0, z, 0.24, 0.24, 0.2, M[1]);
  box(b, M[1], x, 0.25, z, 0.29, 0.03, 0.25);
  b.sub({ at: [x, 0.265, z], rot: [0, dir > 0 ? 0.35 : Math.PI - 0.35, 0], scale: 0.4 }, (p) => {
    const m = (pts, n = 6) => p.add(sweep(pts, n), BRONZE[0], { to: BRONZE[1] });
    m([[-0.3, 0.36, 0, 0.07], [-0.2, 0.42, 0, 0.13], [0, 0.52, 0, 0.12], [0.14, 0.62, 0, 0.12], [0.22, 0.72, 0, 0.08]], 8);
    m([[0.17, 0.66, 0, 0.09], [0.28, 0.86, 0, 0.065], [0.31, 0.95, 0, 0.055], [0.43, 0.88, 0, 0.03]]);
    m([[-0.3, 0.42, 0, 0.03], [-0.42, 0.36, 0, 0.045], [-0.44, 0.14, 0, 0.012]], 5);
    for (const e of [-1, 1]) {
      m([[-0.22, 0.4, e * 0.08, 0.07], [-0.13, 0.22, e * 0.09, 0.04], [-0.22, 0.12, e * 0.09, 0.028], [-0.18, 0, e * 0.09, 0.034]], 5);
      m([[0.16, 0.58, e * 0.08, 0.05], [0.33, 0.56, e * 0.09, 0.032], [0.31, 0.42, e * 0.09, 0.024]], 5);
      p.add(G.extrude([[0.02, 0], [-0.08, 0.3], [-0.34, 0.52], [-0.3, 0.34], [-0.38, 0.3], [-0.26, 0.18], [-0.28, 0.1], [-0.12, 0.04]], 0.025), BRONZE[0], { at: [0.04, 0.58, e * 0.09], rot: [e * 0.45, 0, 0], to: BRONZE[1] });
    }
    statue(p, 0.36, 0, 0.12, 0.42, BRONZE, 1);
  });
}

/** The forecourt: staffs, bronzes, lawns with clipped edges and flowers. */
export function forecourt(b, M, rand) {
  for (const s of [-1, 1]) {
    b.add(G.cyl(0.08, 0.11, 0.14, 8, { base: true }), M[0], { at: [s * 1.32, 0, 0.44], to: M[1] });
    b.add(G.cyl(0.014, 0.022, 1.95, 7, { base: true }), '#3a3f3e', { at: [s * 1.32, 0.14, 0.44], to: '#6c7470' });
    for (const v of [0.2, 1.0, 1.98]) b.add(G.ico(0.034, 1), BRONZE[1], { at: [s * 1.32, v + 0.08, 0.44] });
    eagle(b, s * 1.32, 2.08, 0.44, 0.22);
    // lawn and borders
    box(b, M[1], s * 1.4, 0.015, 0.95, 1.12, 0.04, 0.62);
    box(b, '#5f9a3c', s * 1.4, 0.022, 0.95, 1.05, 0.045, 0.55, '#8fc24e');
    for (const z of [0.72, 1.18]) box(b, '#2f6a30', s * 1.4, 0.06, z, 1.04, 0.07, 0.06, '#6a9c40');
    flowers(b, s * 1.4, 0.03, 0.95, 0.72, 0.18, rand, ['#e0388a', '#f6c81f', '#fff3e0', '#c83a6a', '#ff7a2a']);
    pegasus(b, s * 1.05, 0.62, -s, M);
  }
}
