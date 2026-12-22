/**
 * Two piazzas of the playing field of Rome whose monuments are built into the wall
 * of houses behind them: the Trevi Fountain and the Spanish Steps. Each stands on
 * the blocked cell at the back of its square. Origin: the middle of the north edge
 * of that cell, on the paving. Uses ./field-shapes.js and the other field files.
 */
import { G, mulberry } from '../../kit.js';
import { local, circle, loft, archPanelSolid, figure, FY, PY, INSET, rgb } from './field-mesh.js';
import { F_ROOFS, wallsOf, roofOn } from './field-roofs.js';
import { house } from './field-houses.js';
import { slab, basinPts, waterPoly, waterDisc, obelisk, seaHorse } from './field-shapes.js';

export const WALLED = {
  // The Trevi Fountain: the white palace front right across the square, its
  // triumphal arch, Oceanus in the niche, rocks, sea horses, and the wide basin.
  trevi(K, b, f, box, back) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zN = box.z0;
    const rng = mulberry(1762);
    const t0 = '#d6c8a8';
    const t1 = '#f5eedc';
    const white = '#f8f3e7';
    if (back) {
      // Palazzo Poli: the wings stand a little back, the arch comes forward
      const H = 0.6;
      const zb = zN - d + 0.02;
      const zf = zN - 0.2;
      const S = K.solid;
      wallsOf(K, box.x0, box.x1, zb, zf, FY, FY + H, rgb('#f7ecd4'), 1, rng, 0.24);
      S.box(box.x0, box.x1, FY + H, FY + H + 0.035, zb, zf + 0.03, rgb(t0), rgb(t1), rgb(t1));
      roofOn(K, box.x0 + 0.04, box.x1 - 0.04, zb + 0.04, zf - 0.05, FY + H + 0.035, 0.07, rgb(F_ROOFS[1]), 0.9, rgb(t1));
      S.flat(box.x0, box.x1, zf, zN, FY + 0.003, rgb('#dccfb2'));
      const addW = local(b, cx, FY, zf);
      for (const px of [0.8, 1.02, 1.24, 1.45]) {
        for (const e of [-1, 1]) addW(G.box(0.04, H, 0.02, { base: true }), white, { at: [e * px, 0, 0.01] });
      }
      // rocks along the whole foot of the palace, and water running under them
      for (const e of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const sz = 0.045 + rng() * 0.04;
          addW(G.ico(sz, 0), t0, { at: [e * (0.72 + i * 0.085 + rng() * 0.03), sz * 0.5, 0.05 + rng() * 0.05], scale: [1.3, 0.9 + rng() * 0.5, 1], rot: [rng() * 3, rng() * 3, rng() * 3], to: t1, mat: 'flat' });
        }
        const xa = cx + e * 0.66;
        const xb = cx + e * 1.46;
        waterPoly(K, [[xa, zN - 0.105], [xb, zN - 0.105], [xb, zN - 0.02], [xa, zN - 0.02]], FY + 0.022);
        S.box(Math.min(xa, xb), Math.max(xa, xb), FY, FY + 0.045, zN - 0.02, zN, rgb('#e2d7be'), rgb('#f8f1df'));
        addW(G.box(0.16, 0.01, 0.05), '#eefafa', { at: [e * 0.95, 0.045, 0.085], rot: [0.5, 0, 0] });
        addW(G.box(0.14, 0.01, 0.05), '#eefafa', { at: [e * 1.25, 0.045, 0.085], rot: [0.5, 0, 0] });
      }
      b.sub({ at: [cx, PY, zN - 0.14], scale: 1.35 }, (p) => {
        const add = (g, c, o) => p.add(g, c, o);
        add(G.box(1.0, 0.6, 0.24, { base: true }), t0, { at: [0, -0.03, -0.09], to: t1 });
        for (const x of [-0.42, -0.17, 0.17, 0.42]) {
          add(G.box(0.07, 0.13, 0.06, { base: true }), t1, { at: [x, 0, 0.055] });
          add(G.cyl(0.022, 0.025, 0.3, 8, { base: true }), white, { at: [x, 0.13, 0.055] });
          add(G.box(0.062, 0.03, 0.062, { base: true }), white, { at: [x, 0.43, 0.055] });
          figure(add, x, 0.53, 0.06, 0.1);
        }
        add(G.box(1.04, 0.07, 0.14, { base: true }), white, { at: [0, 0.46, 0.02] });
        add(G.box(0.96, 0.17, 0.2, { base: true }), t0, { at: [0, 0.53, -0.07], to: t1 });
        add(G.box(1.0, 0.025, 0.23, { base: true }), white, { at: [0, 0.7, -0.065] });
        add(G.box(0.3, 0.09, 0.012), '#d6c6a4', { at: [0, 0.615, 0.032] });
        // the arms of Clement XII held up by two Fames
        add(G.sphere(0.055, 8, 6), white, { at: [0, 0.775, -0.02], scale: [1.1, 1.25, 0.5] });
        add(G.box(0.05, 0.02, 0.02), '#e2b84a', { at: [0, 0.855, -0.02] });
        for (const e of [-1, 1]) figure(add, e * 0.1, 0.725, -0.02, 0.09);
        // the great niche, and the bays either side with their statues and reliefs
        add(archPanelSolid(0.25, 0.32), '#6a5b48', { at: [0, 0.12, 0.034] });
        for (const e of [-1, 1]) {
          add(G.box(0.11, 0.18, 0.012), '#a8977e', { at: [e * 0.3, 0.22, 0.034] });
          figure(add, e * 0.3, 0.13, 0.05, 0.13);
          add(G.box(0.11, 0.07, 0.012), '#e3d6b8', { at: [e * 0.3, 0.385, 0.034] });
        }
      });
    }
    // Oceanus, the rocks, the water coming down over them, the sea horses
    b.sub({ at: [cx, PY, zN + (back ? -0.1 : 0.02)], scale: 1.3 }, (p) => {
      const add = (g, c, o) => p.add(g, c, o);
      // the shell chariot, fluted, and Oceanus striding on it, his cloak flying
      add(G.dome(0.1, 12, 3), white, { at: [0, 0.12, 0.11], scale: [1.15, 0.42, 0.75], rot: [-0.25, 0, 0] });
      for (let i = -2; i <= 2; i++) add(G.box(0.008, 0.012, 0.15), '#ddd3bf', { at: [i * 0.035, 0.14, 0.11], rot: [-0.25, i * 0.25, 0] });
      add(G.cyl(0.02, 0.03, 0.1, 6, { base: true }), white, { at: [0, 0.15, 0.09] });
      add(G.cyl(0.03, 0.022, 0.08, 6, { base: true }), white, { at: [0, 0.245, 0.09] });
      add(G.sphere(0.022, 8, 6), white, { at: [0, 0.345, 0.092] });
      add(G.cone(0.065, 0.2, 6, { base: true }), '#efe8d8', { at: [0, 0.15, 0.06], scale: [1.2, 1, 0.35], rot: [0, 0, 0] });
      add(G.cyl(0.008, 0.01, 0.08, 5), white, { at: [0.045, 0.29, 0.1], rot: [0, 0, -0.9] });
      add(G.cyl(0.003, 0.003, 0.2, 4), '#cdbf9f', { at: [0.085, 0.29, 0.1], rot: [0, 0, 0.1] });
      for (let i = 0; i < 11; i++) {
        const rx0 = (rng() - 0.5) * 0.72;
        const rz0 = 0.07 + rng() * 0.17;
        const sz = 0.05 + rng() * 0.045;
        add(G.ico(sz, 0), t0, { at: [rx0, sz * 0.45, rz0], scale: [1.35, 0.85, 1], rot: [rng() * 3, rng() * 3, rng() * 3], to: t1, mat: 'flat' });
      }
      add(G.ico(0.13, 0), t0, { at: [0, 0.04, 0.13], scale: [1.7, 0.75, 0.75], rot: [0.4, 0.8, 0.2], to: t1, mat: 'flat' });
      const foam = '#eefafa';
      add(G.box(0.2, 0.01, 0.09), foam, { at: [0, 0.1, 0.19], rot: [0.6, 0, 0] });
      add(G.box(0.3, 0.01, 0.08), foam, { at: [0, 0.06, 0.255], rot: [0.45, 0, 0] });
      for (const e of [-1, 1]) add(G.box(0.1, 0.01, 0.08), foam, { at: [e * 0.27, 0.065, 0.245], rot: [0.6, 0, 0] });
      seaHorse(add, -0.2, 0.06, 0.22, -1);
      seaHorse(add, 0.2, 0.06, 0.22, 1);
    });
    // the basin, as wide as the cell
    const add = local(b, cx, PY, zN);
    const zB = d - 0.045;
    add(slab(basinPts(0.488, 0.14, zB, 0.2), 0.06, basinPts(0.452, 0.17, zB - 0.035, 0.17)), '#e2d7be', { to: '#f8f1df' });
    waterPoly(K, basinPts(0.452, 0.17, zB - 0.035, 0.17).map(([x, z]) => [cx + x, zN + z]), PY + 0.042);
  },

  // The Spanish Steps: the Barcaccia at the foot, the flights climbing between
  // two houses to the obelisk and the twin towers of Trinita dei Monti.
  'spanish-steps'(K, b, f, box, back) {
    const d = K.d;
    const cx = (box.x0 + box.x1) / 2;
    const zN = box.z0;
    const add = local(b, cx, PY, zN);
    const rng = mulberry(1725);
    const t0 = '#ddd0b6';
    const t1 = '#f4ebd8';
    const zBot = d - 0.4;
    const zTop = back ? -0.3 : 0.08;
    const top = back ? 0.36 : 0.2;
    const RISE = [1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1];
    const WIDE = [0.95, 0.93, 0.89, 0.83, 0.83, 0.66, 0.62, 0.62, 0.66, 0.9, 0.96, 1.04, 1.12, 1.2];
    const N = RISE.length;
    const run = (zBot - zTop) / N;
    let lvl = 0;
    for (let i = 0; i < N; i++) {
      lvl += RISE[i];
      const h = (top * lvl) / 12;
      const zc = zBot - run * (i + 0.5);
      // only the flights inside the far wall may be wider than the cell
      const w = zc + run / 2 > 0 ? Math.min(WIDE[i], 0.95) : WIDE[i];
      add(G.box(w, h + 0.03, run + 0.002, { base: true }), i % 2 ? '#d3c6aa' : '#fbf5e6', { at: [0, -0.03, zc] });
      for (const e of [-1, 1]) add(G.box(0.028, h + 0.06, run + 0.002, { base: true }), t0, { at: [e * (w / 2 - 0.014), -0.03, zc], to: t1 });
      if (i % 2 === 0) {
        // azaleas in tubs all the way up
        for (const e of [-1, 1]) {
          add(G.box(0.05, 0.035, 0.045, { base: true }), '#b9663f', { at: [e * (w / 2 - 0.075), h, zc] });
          add(G.ico(0.05, 0), i % 4 ? '#d9508f' : '#ee6aa8', { at: [e * (w / 2 - 0.075), h + 0.065, zc], to: '#f9b4d2', mat: 'flat' });
        }
      }
    }
    if (back) {
      const S = K.solid;
      // the terrace at the top, its balustrade and the obelisk
      add(G.box(1.56, top + 0.03, 0.34, { base: true }), t0, { at: [0, -0.03, -0.47], to: t1 });
      for (const e of [-1, 1]) add(G.box(0.2, 0.04, 0.022, { base: true }), '#f6efdd', { at: [e * 0.69, top, -0.31] });
      add(G.box(0.09, 0.08, 0.09, { base: true }), '#ece2cc', { at: [0, top, -0.4] });
      obelisk(add, 0, top + 0.08, -0.4, 0.46, 0.09, '#bd927c', '#e6c2aa');
      add(G.box(0.01, 0.06, 0.01, { base: true }), '#e2b84a', { at: [0, top + 0.6, -0.4] });
      add(G.box(0.04, 0.01, 0.01), '#e2b84a', { at: [0, top + 0.635, -0.4] });
      // Trinita dei Monti
      const sc = 1.25;
      const depth = Math.max(0.24, (d - 0.68) / sc);
      const c0 = '#e9ddc4';
      const c1 = '#fbf5e6';
      const dark = '#4a3a30';
      b.sub({ at: [cx, PY + top, zN - 0.64], scale: sc }, (p) => {
        const ad = (g, c, o) => p.add(g, c, o);
        const cy = 0.38;
        ad(G.box(0.84, cy + 0.3, depth, { base: true }), c0, { at: [0, -0.3, -depth / 2], to: c1 });
        ad(G.box(0.1, 0.17, 0.012), dark, { at: [0, 0.085, 0.004] });
        ad(G.box(0.14, 0.022, 0.02), c1, { at: [0, 0.18, 0.008] });
        ad(archPanelSolid(0.17, 0.12), dark, { at: [0, 0.22, 0.004] });
        for (const e of [-0.4, -0.17, 0.17, 0.4]) ad(G.box(0.03, cy, 0.014, { base: true }), c1, { at: [e, 0, 0.006] });
        ad(G.box(0.9, 0.03, depth + 0.04, { base: true }), c1, { at: [0, cy, -depth / 2 + 0.01] });
        ad(G.box(0.3, 0.04, 0.02, { base: true }), c1, { at: [0, cy + 0.03, 0] });
        for (const e of [-1, 1]) {
          const tx = e * 0.29;
          const tz = -0.12;
          ad(G.box(0.25, 0.28, 0.24, { base: true }), c0, { at: [tx, cy + 0.03, tz], to: c1 });
          ad(G.box(0.09, 0.15, 0.012), dark, { at: [tx, cy + 0.18, tz + 0.121] });
          ad(G.box(0.012, 0.15, 0.09), dark, { at: [tx + e * 0.126, cy + 0.18, tz] });
          ad(G.cyl(0.03, 0.03, 0.008, 10), '#fbf7ea', { at: [tx, cy + 0.07, tz + 0.123], rot: [Math.PI / 2, 0, 0] });
          ad(G.box(0.28, 0.025, 0.27, { base: true }), c1, { at: [tx, cy + 0.31, tz] });
          ad(G.cyl(0.075, 0.085, 0.05, 8, { base: true }), c0, { at: [tx, cy + 0.335, tz], to: c1 });
          ad(G.dome(0.09, 8, 4), '#6f8798', { at: [tx, cy + 0.385, tz], scale: [1, 1.1, 1], to: '#b6c6d0' });
          ad(G.sphere(0.016, 6, 4), '#e2b84a', { at: [tx, cy + 0.495, tz] });
          ad(G.box(0.008, 0.05, 0.008, { base: true }), '#e2b84a', { at: [tx, cy + 0.505, tz] });
          ad(G.box(0.03, 0.008, 0.008), '#e2b84a', { at: [tx, cy + 0.54, tz] });
        }
      });
      const zr0 = zN - 0.64 - depth * sc + 0.03;
      const zr1 = zN - 0.64 - 0.3;
      if (zr1 - zr0 > 0.1) roofOn(K, cx - 0.5, cx + 0.5, zr0, zr1, PY + top + 0.41 * sc, 0.07, rgb(F_ROOFS[0]), 0.5, rgb(c1));
      // the houses either side of the steps
      house(K, box.x0, cx - 0.8, zN - d + 0.02, zN - INSET, { rng, tint: '#dc9a82', eaves: 0.44, kind: 'hip', row: 1 });
      house(K, cx + 0.8, box.x1, zN - d + 0.02, zN - INSET, { rng, tint: '#e9bd7c', eaves: 0.4, kind: 'hip', row: 1 });
      S.flat(cx - 0.8, cx + 0.8, zN - d + 0.02, zN, FY + 0.002, rgb('#cdbf9f'));
    }
    // the Barcaccia: a stone boat awash in its basin
    const bz = d - 0.2;
    const w0 = '#e9e0cb';
    const w1 = '#f8f2e4';
    add(loft([[0.39, 0.165, 0], [0.39, 0.165, 0.03], [0.355, 0.14, 0.03], [0.355, 0.14, 0.008]], circle(20)), w0, { at: [0, 0, bz], to: w1 });
    waterDisc(K, cx, PY + 0.02, zN + bz, 0.355, 0.14, 18);
    add(loft([[0.03, 0.012, 0.0], [0.22, 0.06, 0.03], [0.24, 0.068, 0.055], [0.215, 0.052, 0.055], [0.2, 0.044, 0.04]], circle(16)), w0, { at: [0, 0.012, bz], to: w1 });
    waterDisc(K, cx, PY + 0.053, zN + bz, 0.2, 0.044, 12);
    for (const e of [-1, 1]) add(G.sphere(0.035, 6, 4), w1, { at: [e * 0.235, 0.07, bz], scale: [1.1, 0.8, 0.8] });
    add(G.cyl(0.011, 0.018, 0.06, 6, { base: true }), w1, { at: [0, 0.04, bz] });
    add(G.cyl(0.04, 0.014, 0.014, 8, { base: true }), w1, { at: [0, 0.1, bz] });
    add(G.cone(0.01, 0.05, 5, { base: true }), '#eaf8fa', { at: [0, 0.112, bz], mat: 'glow' });
  },
};
