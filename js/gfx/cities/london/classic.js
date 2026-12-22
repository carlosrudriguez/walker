/**
 * The classical vocabulary shared by the National Gallery, Buckingham Palace,
 * St Paul's and the stucco terraces: columns with Corinthian capitals, dentilled
 * cornices, pediments, balustrades, urns, and sash windows with their frames.
 * PORTLAND is the pale limestone of all of them. Fronts face +z.
 * Uses kit.js, ../shared/shapes.js and ./forms.js.
 */
import { G } from '../../kit.js';
import { shaft } from '../shared/shapes.js';
import { C, coat, face, pane, post, roundHead, slab } from './forms.js';

export const PORTLAND = { lo: '#a8a294', mid: '#cdc7b8', hi: '#f0ebde', line: '#858074', shade: '#5a5750' };
const S = PORTLAND;

export const ashlar = (b, x, y, z, w, h, d, lo = S.mid, hi = S.hi) => coat(b, 'portland', G.box(w, h, d, { base: true }), lo, { at: [x, y, z], to: hi });

/** A fluted column on y with a leafy capital; `r` is the foot. */
export function column(b, x, y, z, r, h, { flutes = 8, leaves = true, mat } = {}) {
  slab(b, S.hi, x, y, z, r * 2.7, r * 0.5, r * 2.7);
  post(b, S.hi, x, y + r * 0.5, z, r * 1.22, r * 0.45, { n: 10 });
  const top = y + h - r * 2.6;
  b.add(flutes ? shaft(r, r * 0.84, top - y - r * 0.95, flutes) : G.cyl(r * 0.84, r, top - y - r * 0.95, 8, { base: true, open: true }), S.mid, { at: [x, y + r * 0.95, z], to: S.hi, mat });
  b.add(G.cyl(r * 1.4, r * 0.86, r * 2.1, 8, { base: true }), S.mid, { at: [x, top, z], to: S.hi, mat: 'flat' });
  if (leaves) for (const [k, v] of [[1.0, 0.7], [1.2, 1.35]]) for (const a of [-0.9, 0, 0.9]) b.add(G.cone(r * 0.36, r * 0.9, 4), S.line, { at: [x + Math.sin(a) * r * k, top + r * v, z + Math.cos(a) * r * k], to: S.hi, mat: 'fine' });
  slab(b, S.hi, x, top + r * 2.1, z, r * 2.9, r * 0.5, r * 2.9);
}

/** A cornice round a block, with a row of dentils on the front. */
export function cornice(b, x, y, z, w, d, t = 0.05, teeth = Math.round(w / 0.055)) {
  slab(b, S.line, x, y - t * 0.9, z, w + 0.012, t * 0.3, d + 0.012, undefined, 'fine');
  slab(b, S.hi, x, y, z, w + 0.07, t * 0.55, d + 0.07);
  slab(b, S.mid, x, y + t * 0.55, z, w + 0.1, t * 0.45, d + 0.1, S.hi);
  for (let i = 0; i < teeth; i++) slab(b, S.hi, x + ((i + 0.5) / teeth - 0.5) * w, y - t * 0.55, z + d / 2 + 0.01, (w / teeth) * 0.5, t * 0.55, 0.022, undefined, 'fine');
}

/** A low triangular pediment on y; its front face is on z. */
export function pediment(b, x, y, z, w, h, d) {
  b.add(G.prism(w, h, d), S.hi, { at: [x, y, z - d / 2] });
  b.add(face([[-w / 2 + h * 0.52, 0], [w / 2 - h * 0.52, 0], [0, h * 0.8]]), S.lo, { at: [x, y + h * 0.06, z + 0.004], to: S.mid, mat: 'fine' });
  const a = Math.atan2(h, w / 2),
    l = Math.hypot(h, w / 2);
  for (const e of [-1, 1]) b.add(G.box(l + 0.02, h * 0.13, 0.05), S.hi, { at: [x + (e * w) / 4, y + h * 0.5, z + 0.012], rot: [0, 0, -e * a] });
  slab(b, S.hi, x, y - 0.012, z + 0.012, w + 0.04, h * 0.12, 0.05);
}

/** Small carved figures along the tympanum of a pediment. */
export function relief(b, x, y, z, w, h, n) {
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n - 0.5) * w,
      t = h * (1 - Math.abs(u) / (w / 2)) * 0.72;
    b.add(G.cone(h * 0.1, t, 5, { base: true }), S.hi, { at: [x + u, y, z], mat: 'fine' });
    b.add(G.ico(h * 0.085, 0), S.hi, { at: [x + u, y + t * 0.94, z], mat: 'fine' });
  }
}

/** A balustrade facing +z from x0 to x1 on y, with solid piers every `bay`. */
export function balusters(b, x0, x1, y, z, h, bay = 0.36) {
  const w = x1 - x0,
    n = Math.max(1, Math.round(w / bay)),
    m = (x0 + x1) / 2;
  slab(b, S.mid, m, y, z, w, h * 0.2, 0.05, S.hi);
  slab(b, S.hi, m, y + h * 0.8, z, w + 0.02, h * 0.2, 0.06);
  pane(b, S.line, m, y + h * 0.5, z - 0.014, w, h * 0.62, S.lo);
  for (let i = 0; i <= n; i++) slab(b, S.hi, x0 + (i / n) * w, y, z, 0.05, h, 0.064);
  const per = Math.max(2, Math.round((w / n - 0.05) / 0.04));
  for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) pane(b, S.hi, x0 + ((i + (k + 0.9) / (per + 0.8)) / n) * w, y + h * 0.5, z + 0.004, 0.018, h * 0.62);
}

export function urn(b, x, y, z, s) {
  slab(b, S.mid, x, y, z, 0.1 * s, 0.07 * s, 0.1 * s, S.hi);
  b.add(G.lathe([[0.022, 0], [0.02, 0.03], [0.05, 0.08], [0.052, 0.12], [0.03, 0.14], [0.012, 0.18], [0, 0.2]], 8), S.mid, { at: [x, y + 0.07 * s, z], scale: s, to: S.hi });
}

const PANES = [['#39424e', '#8e9cab'], ['#2f3742', '#76858f'], ['#444f5c', '#a2afba']];
/**
 * A sash window standing on y in a wall whose face is z. `arch` rounds the head,
 * `hat` adds 'flat' or 'gable' mouldings, `blind` draws a cream roller blind,
 * `plain` flattens sill and mouldings for houses farther back.
 */
export function sash(b, x, y, z, w, h, { lit = false, arch = false, hat = null, pick = 0, frame = S.hi, bars = 1, blind = false, plain = false } = {}) {
  const cut = (u, v) => (arch ? roundHead(u, v, 4) : G.plane(u, v).translate(0, v / 2, 0));
  b.add(cut(w + 0.036, h + 0.028), frame, { at: [x, y - 0.006, z + 0.004], mat: 'fine' });
  const [lo, hi] = PANES[Math.abs(pick) % 3];
  b.add(cut(w, h), lit ? '#f6b45c' : lo, { at: [x, y + 0.006, z + 0.008], to: lit ? '#ffecb8' : hi, mat: lit ? 'glow' : 'fine' });
  if (blind) pane(b, '#d8cdb4', x, y + h * 0.84, z + 0.0095, w, h * 0.3, '#efe6d2');
  const t = 0.008;
  pane(b, frame, x, y + h * 0.5, z + 0.012, w, t * 1.3);
  for (let i = 1; i <= bars; i++) pane(b, frame, x + (i / (bars + 1) - 0.5) * w, y + h * 0.48, z + 0.0115, t, h * 0.92);
  if (plain) {
    for (const v of hat ? [-0.01, h + 0.03] : [-0.01]) pane(b, frame, x, y + v, z + 0.013, w + 0.07, 0.018);
    return;
  }
  slab(b, frame, x, y - 0.018, z + 0.012, w + 0.06, 0.016, 0.03, undefined, 'fine');
  if (hat) slab(b, frame, x, y + h + 0.022, z + 0.014, w + 0.075, 0.018, 0.034, undefined, 'fine');
  if (hat === 'gable') b.add(face([[-w / 2 - 0.04, 0], [w / 2 + 0.04, 0], [0, w * 0.34]]), frame, { at: [x, y + h + 0.038, z + 0.028], mat: 'fine' });
}

/** A lead or copper dome with ribs, a lantern and a gilded ball. */
export function smallDome(b, x, y, z, r, { drum = 0.5, colour = '#8b98a4', hi = '#c2ccd3', ribs = 8 } = {}) {
  post(b, S.mid, x, y, z, r * 1.04, r * drum, { n: 16, to: S.hi });
  for (let i = -3; i <= 3; i++) {
    const a = (i / 8) * Math.PI;
    b.add(roundHead(r * 0.17, r * drum * 0.7, 3), '#3d4753', { at: [x + Math.sin(a) * r * 1.05, y + r * drum * 0.12, z + Math.cos(a) * r * 1.05], rot: [0, a, 0], to: '#8896a4', mat: 'fine' });
  }
  post(b, S.hi, x, y + r * drum, z, r * 1.12, r * 0.09, { n: 16 });
  const v = y + r * (drum + 0.09);
  b.add(G.dome(r, 16, 7), colour, { at: [x, v, z], scale: [1, 1.05, 1], to: hi });
  for (let i = 0; i < ribs; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / ribs) * Math.PI;
    b.add(G.torus(r * 1.01, r * 0.022, 3, 7, Math.PI / 2), hi, { at: [x, v, z], rot: [0, a - Math.PI / 2, 0], scale: [1, 1.05, 1], mat: 'fine' });
  }
  post(b, S.hi, x, v + r * 1.02, z, r * 0.2, r * 0.32, { n: 8 });
  b.add(G.dome(r * 0.2, 8, 4), colour, { at: [x, v + r * 1.34, z], to: hi });
  b.add(G.ico(r * 0.09, 1), C.gold, { at: [x, v + r * 1.6, z], mat: 'metal' });
}
