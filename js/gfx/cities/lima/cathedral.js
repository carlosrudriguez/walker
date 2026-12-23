/**
 * The Cathedral of Lima on the Plaza Mayor: twin bell towers with lamplit
 * belfries and slate cupolas, the carved stone portal between them, and behind it
 * the nave with its chapel domes. Seen small and far off, floodlit. Stands on
 * y = 0 with its front on z = 0. Uses kit.js, ./forms.js and the painted portal
 * and doors of ./prints.js.
 */
import { G } from '../../kit.js';
import { archPts, halo, plaster } from './forms.js';
import { print } from './prints.js';

export function cathedral(b) {
  const cx = 0,
    zf = 0;
  const y0 = 0.15;
  const och = '#ffd468', ochTop = '#d8a646';
  const cream = '#f6ecd0', creamLo = '#d9cba6';
  const stone = '#e2d2aa', stoneLo = '#bba982';
  // atrium steps
  for (let i = 0; i < 3; i++) {
    const d = 1.2 - i * 0.14;
    plaster(b, G.box(4.84 - i * 0.14, 0.05, d, { base: true }), i === 2 ? '#d8ccb2' : '#c9bda2', { at: [cx, i * 0.05, zf - 0.3 + d / 2] });
  }

  // the front block between the towers
  plaster(b, G.box(2.64, 2.2, 0.5, { base: true }), och, { at: [cx, y0, zf - 0.25], to: ochTop });
  b.add(G.box(2.64, 0.16, 0.52, { base: true }), stoneLo, { at: [cx, y0, zf - 0.25], to: stone });
  b.add(G.box(2.72, 0.07, 0.6, { base: true }), cream, { at: [cx, y0 + 2.2, zf - 0.25] });
  b.add(G.box(2.64, 0.13, 0.04, { base: true }), creamLo, { at: [cx, y0 + 2.27, zf - 0.02] });
  b.add(G.box(2.66, 0.025, 0.07, { base: true }), cream, { at: [cx, y0 + 2.4, zf - 0.02] });
  for (let i = 0; i < 7; i++) {
    const x = cx - 1.26 + i * 0.42;
    if (Math.abs(x - cx) < 0.55) continue;
    b.add(G.box(0.075, 0.22, 0.075, { base: true }), cream, { at: [x, y0 + 2.27, zf - 0.02] });
    b.add(G.pyramid(0.09, 0.14), cream, { at: [x, y0 + 2.49, zf - 0.02] });
  }

  // the portal: stone slab, painted carving, real columns in front
  const outline = [[-0.7, 0], [0.7, 0], [0.7, 2.05], [0.5, 2.05], [0.5, 2.5]];
  for (let i = 1; i < 10; i++) {
    const a = (i / 10) * Math.PI;
    outline.push([Math.cos(a) * 0.5, 2.5 + Math.sin(a) * 0.26]);
  }
  outline.push([-0.5, 2.5], [-0.5, 2.05], [-0.7, 2.05]);
  plaster(b, G.extrude(outline, 0.16), stoneLo, { at: [cx, y0, zf + 0.075], to: stone });
  print(b, 'portal', cx, y0, zf + 0.16, 1.4, 2.8);
  for (const sx of [-0.58, -0.36, 0.36, 0.58]) {
    const x = cx + sx, z = zf + 0.215;
    b.add(G.box(0.11, 0.2, 0.11, { base: true }), stone, { at: [x, y0, z] });
    b.add(G.cyl(0.034, 0.04, 0.82, 8, { base: true }), '#efe2bf', { at: [x, y0 + 0.2, z], to: '#d8c8a0' });
    b.add(G.box(0.1, 0.045, 0.1, { base: true }), cream, { at: [x, y0 + 1.02, z] });
    b.add(G.cyl(0.029, 0.033, 0.66, 8, { base: true }), '#e9dab6', { at: [x, y0 + 1.24, z], to: '#cfbf98' });
    b.add(G.box(0.09, 0.04, 0.09, { base: true }), cream, { at: [x, y0 + 1.9, z] });
  }
  b.add(G.box(1.5, 0.07, 0.17, { base: true }), cream, { at: [cx, y0 + 1.065, zf + 0.2] });
  b.add(G.box(1.56, 0.03, 0.2, { base: true }), '#fff6de', { at: [cx, y0 + 1.135, zf + 0.2] });
  b.add(G.box(1.5, 0.06, 0.16, { base: true }), cream, { at: [cx, y0 + 1.94, zf + 0.2] });
  b.add(G.box(1.54, 0.03, 0.19, { base: true }), '#fff6de', { at: [cx, y0 + 2.0, zf + 0.2] });
  for (const s of [-1, 1]) {
    b.add(G.box(0.1, 0.1, 0.1, { base: true }), cream, { at: [cx + s * 0.6, y0 + 2.05, zf + 0.12] });
    b.add(G.pyramid(0.09, 0.3), cream, { at: [cx + s * 0.6, y0 + 2.15, zf + 0.12] });
    b.add(G.cyl(0.024, 0.028, 0.4, 6, { base: true }), '#e9dab6', { at: [cx + s * 0.42, y0 + 2.05, zf + 0.2] });
  }
  b.add(G.sphere(0.05, 8, 6), cream, { at: [cx, y0 + 2.8, zf + 0.08] });
  b.add(G.box(0.025, 0.2, 0.025, { base: true }), '#fff6de', { at: [cx, y0 + 2.83, zf + 0.08] });
  b.add(G.box(0.11, 0.025, 0.025), '#fff6de', { at: [cx, y0 + 2.97, zf + 0.08] });
  halo(b, cx, y0 + 2.38, zf + 0.2, 0.34, '#ffd27a', 0.3);

  // side doors with round windows above
  for (const s of [-1, 1]) {
    const x = cx + s * 1.01;
    print(b, 'door', x, y0, zf + 0.012, 0.5, 0.89);
    b.add(G.box(0.58, 0.04, 0.07, { base: true }), cream, { at: [x, y0 + 0.89, zf + 0.03] });
    b.add(G.cyl(0.115, 0.115, 0.02, 14), '#ffd27a', { at: [x, y0 + 1.55, zf + 0.008], rot: [Math.PI / 2, 0, 0], mat: 'glow' });
    b.add(G.torus(0.125, 0.024, 5, 14), cream, { at: [x, y0 + 1.55, zf + 0.015] });
    b.add(G.box(0.012, 0.23, 0.012), '#5a452c', { at: [x, y0 + 1.55, zf + 0.02] });
    b.add(G.box(0.23, 0.012, 0.012), '#5a452c', { at: [x, y0 + 1.55, zf + 0.02] });
    halo(b, x, y0 + 1.55, zf + 0.05, 0.3, '#ffd27a', 0.28);
    b.add(G.box(0.05, 2.2, 0.05, { base: true }), cream, { at: [cx + s * 0.76, y0, zf + 0.02] });
  }

  // twin bell towers
  const belfryWall = G.extrude([[-0.39, 0], [0.39, 0], [0.39, 0.76], [-0.39, 0.76]], 0.07, {
    holes: [archPts(-0.17, 0.16, 0.2, 0.3), archPts(0.17, 0.16, 0.2, 0.3)],
  });
  for (const s of [-1, 1]) {
    const tx = cx + s * 1.78, tz = zf - 0.36;
    plaster(b, G.box(1.0, 0.32, 1.0, { base: true }), stoneLo, { at: [tx, 0, tz], to: stone });
    plaster(b, G.box(0.92, 2.32, 0.92, { base: true }), och, { at: [tx, 0.3, tz], to: ochTop });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.add(G.box(0.11, 2.32, 0.11, { base: true }), cream, { at: [tx + dx * 0.425, 0.3, tz + dz * 0.425], to: creamLo });
    b.add(G.box(0.99, 0.06, 0.99, { base: true }), cream, { at: [tx, 1.5, tz] });
    // windows
    for (const [wy, lit] of [[0.95, false], [1.95, true]]) {
      b.add(G.box(0.24, 0.4, 0.02, { base: true }), cream, { at: [tx, wy, tz + 0.462] });
      b.add(G.extrude(archPts(0, 0, 0.16, 0.24, 6), 0.02), lit ? '#ffcf78' : '#3d3340', { at: [tx, wy + 0.04, tz + 0.47], mat: lit ? 'glow' : 'matte' });
    }
    b.add(G.box(1.04, 0.09, 1.04, { base: true }), cream, { at: [tx, 2.62, tz] });
    b.add(G.box(1.1, 0.035, 1.1, { base: true }), '#fff6de', { at: [tx, 2.71, tz] });
    // belfry with open arches and a warm glow inside
    const by = 2.745;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      plaster(b, belfryWall.clone(), och, { at: [tx + Math.sin(a) * 0.355, by, tz + Math.cos(a) * 0.355], rot: [0, a, 0], to: ochTop });
    }
    b.add(G.box(0.62, 0.7, 0.62, { base: true }), '#e8963a', { at: [tx, by + 0.02, tz], mat: 'glow', to: '#ffc468' });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.add(G.box(0.1, 0.76, 0.1, { base: true }), cream, { at: [tx + dx * 0.37, by, tz + dz * 0.37] });
    for (const dx of [-0.17, 0.17]) {
      b.add(G.cyl(0.03, 0.06, 0.1, 6, { base: true }), '#4a3a22', { at: [tx + dx, by + 0.3, tz + 0.33] });
      b.add(G.cyl(0.03, 0.06, 0.1, 6, { base: true }), '#4a3a22', { at: [tx + s * 0.33, by + 0.3, tz + dx] });
    }
    halo(b, tx, by + 0.4, tz + 0.4, 0.75, '#ffb85a', 0.3);
    b.add(G.box(0.94, 0.07, 0.94, { base: true }), cream, { at: [tx, by + 0.76, tz] });
    b.add(G.box(1.0, 0.03, 1.0, { base: true }), '#fff6de', { at: [tx, by + 0.83, tz] });
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      b.add(G.box(0.085, 0.13, 0.085, { base: true }), cream, { at: [tx + dx * 0.41, by + 0.86, tz + dz * 0.41] });
      b.add(G.pyramid(0.1, 0.17), cream, { at: [tx + dx * 0.41, by + 0.99, tz + dz * 0.41] });
    }
    // octagonal lantern stage and slate cupola
    const dy = by + 0.86;
    plaster(b, G.cyl(0.3, 0.32, 0.32, 8, { base: true }), och, { at: [tx, dy, tz], to: ochTop, facets: true });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 8;
      b.add(G.box(0.07, 0.17, 0.02), '#ffcf78', { at: [tx + Math.sin(a) * 0.292, dy + 0.17, tz + Math.cos(a) * 0.292], rot: [0, a, 0], mat: 'glow' });
    }
    b.add(G.cyl(0.36, 0.36, 0.045, 8, { base: true }), cream, { at: [tx, dy + 0.32, tz] });
    b.add(G.lathe([[0.34, 0], [0.335, 0.09], [0.28, 0.23], [0.18, 0.37], [0.095, 0.46], [0.06, 0.52], [0, 0.53]], 8), '#4b5864', { at: [tx, dy + 0.365, tz], to: '#8e9ca8', mat: 'flat' });
    b.add(G.cyl(0.05, 0.062, 0.1, 8, { base: true }), cream, { at: [tx, dy + 0.885, tz] });
    b.add(G.sphere(0.048, 8, 6), '#e9d59a', { at: [tx, dy + 1.02, tz] });
    b.add(G.box(0.024, 0.26, 0.024, { base: true }), '#fff3cf', { at: [tx, dy + 1.05, tz] });
    b.add(G.box(0.14, 0.024, 0.024), '#fff3cf', { at: [tx, dy + 1.22, tz] });
  }

  // nave, vault, chapel domes and the dome over the crossing
  const nz0 = zf - 0.5, nl = 3.0, nzc = nz0 - nl / 2;
  plaster(b, G.box(2.9, 2.0, nl, { base: true }), '#ecbc58', { at: [cx, y0, nzc], to: '#bc9042' });
  b.add(G.box(3.0, 0.07, nl + 0.06, { base: true }), cream, { at: [cx, y0 + 2.0, nzc] });
  b.add(G.box(2.84, 0.03, nl - 0.1, { base: true }), '#9c8478', { at: [cx, y0 + 2.07, nzc] });
  b.add(G.cyl(0.72, 0.72, nl - 0.2, 14), '#7e6f7a', { at: [cx, y0 + 2.05, nzc], rot: [Math.PI / 2, 0, 0], to: '#a99aa2' });
  for (let i = 0; i < 6; i++) b.add(G.torus(0.725, 0.03, 4, 12, Math.PI), cream, { at: [cx, y0 + 2.05, nz0 - 0.12 - i * 0.55] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = cx + s * 1.1, z = nz0 - 0.42 - i * 0.6;
      b.add(G.cyl(0.22, 0.22, 0.05, 8, { base: true }), cream, { at: [x, y0 + 2.1, z] });
      b.add(G.dome(0.2, 8, 4), '#566370', { at: [x, y0 + 2.15, z], to: '#8e9ca8', mat: 'flat' });
      b.add(G.cyl(0.03, 0.035, 0.07, 6, { base: true }), cream, { at: [x, y0 + 2.34, z] });
    }
    b.add(G.box(0.05, 0.12, nl, { base: true }), cream, { at: [cx + s * 1.44, y0 + 2.07, nzc] });
  }
  const dz = nz0 - nl + 0.4;
  plaster(b, G.cyl(0.46, 0.5, 0.36, 8, { base: true }), '#f2c464', { at: [cx, y0 + 2.5, dz], to: '#cc9c48', facets: true });
  b.add(G.cyl(0.53, 0.53, 0.04, 8, { base: true }), cream, { at: [cx, y0 + 2.86, dz] });
  b.add(G.dome(0.47, 12, 6), '#566370', { at: [cx, y0 + 2.9, dz], to: '#93a1ad', mat: 'flat' });
  b.add(G.cyl(0.05, 0.06, 0.12, 6, { base: true }), cream, { at: [cx, y0 + 3.36, dz] });
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 8;
    b.add(G.box(0.1, 0.18, 0.02), '#ffcf78', { at: [cx + Math.sin(a) * 0.455, y0 + 2.68, dz + Math.cos(a) * 0.455], rot: [0, a, 0], mat: 'glow' });
  }
}
