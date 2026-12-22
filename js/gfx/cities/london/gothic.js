/**
 * The parts of London's Gothic: traceried windows with mullions, cusped lights
 * and a rose in the head, stepped buttresses, crocketed pinnacles, octagonal
 * turrets, pierced parapets and carved string courses. The Palace of
 * Westminster wears HONEY, the warm tan of its Anston limestone, never yellow; the
 * Abbey wears PEARL. Fronts face +z. Uses kit.js and ./forms.js.
 */
import { G } from '../../kit.js';
import { C, coat, face, lancet, archPts, pane, ring, slab } from './forms.js';

export const HONEY = { lo: '#8f6a4c', mid: '#c39a72', hi: '#e8c19b', line: '#6b4d37', shade: '#4a372b' },
  PEARL = { lo: '#a29a8a', mid: '#cbc4b2', hi: '#f1ebdc', line: '#7a7365', shade: '#4d4b48' };
const NIGHT = ['#363d47', '#434c58', '#2f353e'],
  CLOUD = ['#7f8d9b', '#93a0ac', '#66727f'];

/** Coursed stone under blind tracery. */
export const stone = (b, S, x, y, z, w, h, d, skin = 'panelling') => coat(b, skin, G.box(w, h, d, { base: true }), S.mid, { at: [x, y, z], to: S.hi });

/**
 * A pointed window standing on y, `lights` lancets wide. `rose` draws the ring
 * of tracery in the head, `transom` a bar across, `hood` a moulding over it;
 * a `blind` one is carved in the wall and has no glass.
 */
export function tracery(b, S, x, y, z, w, h, { lights = 2, lit = false, transom = true, rose = w > 0.13, hood = true, pick = 0, blind = false } = {}) {
  if (hood) b.add(lancet(w + 0.075, h + 0.05), S.line, { at: [x, y - 0.004, z + 0.003], mat: 'fine' });
  b.add(lancet(w + 0.045, h + 0.03), S.hi, { at: [x, y - 0.006, z + 0.006], mat: 'fine' });
  if (lit) b.add(lancet(w, h), '#f0a850', { at: [x, y, z + 0.01], to: '#ffe9b0', mat: 'glow' });
  else if (blind) b.add(lancet(w, h), S.line, { at: [x, y, z + 0.01], to: S.lo, mat: 'fine' });
  else b.add(lancet(w, h), NIGHT[pick % 3], { at: [x, y, z + 0.01], to: CLOUD[pick % 3], mat: 'fine' });
  const bar = Math.max(0.01, w * 0.055),
    spring = Math.max(h * 0.4, h - w * 0.95),
    n = lights,
    t = lit ? S.lo : S.hi;
  for (let i = 1; i < n; i++) pane(b, t, x + (i / n - 0.5) * w, y + spring * 0.5, z + 0.015, bar, spring);
  // the cusped heads of the lights
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w,
      l = w / n;
    b.add(face([[-l / 2, 0], [-l * 0.36, 0], [0, l * 0.72], [l * 0.36, 0], [l / 2, 0], [l / 2, l * 0.2], [0, l * 1.06], [-l / 2, l * 0.2]]), t, { at: [u, y + spring - l * 0.3, z + 0.016], mat: 'fine' });
  }
  if (transom) pane(b, t, x, y + spring * 0.46, z + 0.0155, w, bar);
  if (rose) b.add(ring(w * 0.17, bar, 10), t, { at: [x, y + spring + (h - spring) * 0.44, z + 0.017], mat: 'fine' });
}

/** A carved string course round a block. */
export function course(b, S, x, y, z, w, d, t = 0.03) {
  slab(b, S.hi, x, y, z, w + 0.05, t, d + 0.05);
  slab(b, S.line, x, y - t * 0.5, z, w + 0.02, t * 0.5, d + 0.02, undefined, 'fine');
}

/** Little square flowers under a cornice, `n` across `w`. */
export function bosses(b, S, x, y, z, w, n, s = 0.022) {
  for (let i = 0; i < n; i++) pane(b, S.line, x + ((i + 0.5) / n - 0.5) * w, y, z, s, s);
}

/** A crocketed pinnacle on y: a gabled shaft, a spire with leaves, a finial. */
export function pinnacle(b, S, x, y, z, s, { shaft = 0.5, gold = false } = {}) {
  slab(b, S.mid, x, y, z, 0.24 * s, shaft * s, 0.24 * s, S.hi);
  slab(b, S.hi, x, y + shaft * s, z, 0.31 * s, 0.05 * s, 0.31 * s);
  const foot = y + (shaft + 0.05) * s;
  b.add(G.cone(0.17 * s, 0.86 * s, 4, { base: true }), S.mid, { at: [x, foot, z], rot: [0, Math.PI / 4, 0], to: S.hi, mat: 'flat' });
  for (const k of [0.24, 0.5, 0.74]) {
    const r = 0.155 * s * (1 - k);
    b.add(G.ico(0.045 * s, 0), S.hi, { at: [x - r, foot + 0.86 * s * k, z + r * 0.4], mat: 'fine' });
    b.add(G.ico(0.045 * s, 0), S.hi, { at: [x + r, foot + 0.86 * s * k, z + r * 0.4], mat: 'fine' });
  }
  b.add(G.ico(0.052 * s, gold ? 1 : 0), gold ? C.gold : S.hi, { at: [x, foot + 0.89 * s, z], mat: gold ? 'metal' : 'fine' });
}

/** A buttress against a wall facing +z, in two set-backs, `h` tall on y. */
export function buttress(b, S, x, y, z, w, h, d) {
  slab(b, S.mid, x, y, z, w * 1.15, h * 0.34, d * 1.35, S.hi);
  b.add(G.box(w * 1.15, 0.012, d * 1.5), S.hi, { at: [x, y + h * 0.34, z], rot: [0.5, 0, 0] });
  slab(b, S.mid, x, y + h * 0.34, z, w, h * 0.66, d, S.hi);
  pane(b, S.lo, x, y + h * 0.66, z + d / 2 + 0.004, w * 0.46, h * 0.42, S.mid);
  slab(b, S.hi, x, y + h * 0.66 - 0.01, z, w * 1.1, 0.02, d * 1.08);
}

/** An octagonal turret with bands and slit panels, under a crocketed cap. */
export function turret(b, S, x, y, z, r, h, { bands = 4, cap = 3.2, gold = true, ogee = false } = {}) {
  b.add(G.cyl(r, r * 1.04, h, 8, { base: true, open: true }), S.mid, { at: [x, y, z], rot: [0, Math.PI / 8, 0], to: S.hi, mat: 'flat' });
  b.add(G.cyl(r * 1.25, r * 1.32, 0.1, 8, { base: true }), S.lo, { at: [x, y, z], rot: [0, Math.PI / 8, 0], to: S.mid, mat: 'flat' });
  for (let i = 1; i <= bands; i++) {
    const v = y + (h * i) / bands;
    b.add(G.cyl(r * 1.16, r * 1.08, r * 0.3, 8), S.hi, { at: [x, v, z], rot: [0, Math.PI / 8, 0], mat: 'flat' });
    const tall = (h / bands) * 0.66;
    for (const a of [-Math.PI / 4, 0, Math.PI / 4])
      b.add(G.plane(r * 0.34, tall), S.line, { at: [x + Math.sin(a) * r * 0.955, v - (h / bands) * 0.54, z + Math.cos(a) * r * 0.955], rot: [0, a, 0], to: S.lo, mat: 'fine' });
  }
  const t = y + h + r * 0.15;
  if (ogee) b.add(G.lathe([[r * 1.05, 0], [r * 1.0, r * 0.5], [r * 0.62, r * 1.1], [r * 0.25, r * 1.6], [r * 0.12, r * cap * 0.8], [0, r * cap]], 8), S.mid, { at: [x, t, z], to: S.hi });
  else b.add(G.cone(r * 1.02, r * cap, 8, { base: true }), S.mid, { at: [x, t, z], rot: [0, Math.PI / 8, 0], to: S.hi, mat: 'flat' });
  for (const k of [0.25, 0.5, 0.75]) for (const e of [-1, 1]) b.add(G.ico(r * 0.17, 0), S.hi, { at: [x + e * r * (1 - k) * 0.95, t + r * cap * k, z + r * 0.15], mat: 'fine' });
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    if (Math.cos(a) > -0.1) b.add(G.cone(r * 0.16, r * 0.7, 4, { base: true }), S.hi, { at: [x + Math.sin(a) * r * 1.08, t, z + Math.cos(a) * r * 1.08], mat: 'fine' });
  }
  b.add(G.sphere(r * 0.2, 8, 6), gold ? C.gold : S.hi, { at: [x, t + r * cap, z], mat: gold ? 'metal' : 'matte' });
  if (gold) b.add(G.cone(r * 0.09, r * 0.6, 5, { base: true }), C.gold, { at: [x, t + r * (cap + 0.12), z], mat: 'metal' });
}

/** A pierced parapet facing +z from x0 to x1, standing on y. */
export function parapet(b, S, x0, x1, y, z, h, n, { merlons = true } = {}) {
  const w = x1 - x0,
    m = (x0 + x1) / 2;
  slab(b, S.mid, m, y, z, w, h * 0.62, 0.035, S.hi);
  slab(b, S.hi, m, y + h * 0.56, z, w + 0.02, h * 0.1, 0.055);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * w,
      l = w / n;
    b.add(face(archPts(l * 0.5, h * 0.42, 2)), S.shade, { at: [x, y + h * 0.08, z + 0.02], to: S.line, mat: 'fine' });
    if (merlons) slab(b, S.hi, x, y + h * 0.62, z, l * 0.52, h * 0.38, 0.04);
  }
}
