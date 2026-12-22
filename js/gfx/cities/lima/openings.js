/**
 * What the house fronts of Barranco are made of: tall shuttered windows with
 * their mouldings, panelled doors under a fanlight, iron balconies and the closed
 * wooden boxes of colonial Lima. Every piece hangs on a wall that faces +z at
 * depth z. Uses kit.js, the lamplight in ./forms.js and the lattices of ./prints.js.
 */
import { G } from '../../kit.js';
import { mix } from '../shared/shapes.js';
import { CREAM, DUSK, IRON, LIT, SHADE, archPts, halo, rod } from './forms.js';
import { print } from './prints.js';

const flat = (b, x, y, z, w, h, c, o = {}) => b.add(G.plane(w, h), c, { at: [x, y + h / 2, z], ...o });

/**
 * A window or french window, its foot at y. `head` crowns it with a 'cornice', a
 * 'pediment' or an 'arch'; `shutters` gives their colour; `iron` adds a balcony.
 */
export function window(b, x, y, z, w, h, { on = false, head = 'cornice', trim = CREAM, shutters, iron = false } = {}) {
  const low = on ? LIT[0] : DUSK[0],
    high = on ? LIT[1] : DUSK[1],
    mat = on ? 'glow' : 'matte';
  if (head === 'arch') {
    b.add(G.extrude(archPts(0, -0.02, w + 0.07, h - w / 2 + 0.02, 7), 0.03), mix(trim, SHADE, 0.4), { at: [x, y, z], to: trim });
    b.add(G.extrude(archPts(0, 0, w, h - w / 2, 7), 0.012), low, { at: [x, y, z + 0.012], to: high, mat });
    b.add(G.box(0.03, 0.05, 0.03), trim, { at: [x, y + h + 0.02, z + 0.012] });
  } else {
    b.add(G.box(w + 0.07, h + 0.06, 0.03), mix(trim, SHADE, 0.4), { at: [x, y + h / 2 + 0.01, z], to: trim });
    flat(b, x, y, z + 0.018, w, h, low, { to: high, mat });
    b.add(G.box(w + 0.13, 0.025, 0.07), trim, { at: [x, y + h + 0.05, z + 0.02] });
    if (head === 'pediment') b.add(G.prism(w + 0.13, 0.07, 0.05), trim, { at: [x, y + h + 0.06, z + 0.015] });
  }
  // glazing bars and sill
  b.add(G.plane(0.012, h * 0.98), trim, { at: [x, y + h * 0.5, z + 0.022] });
  for (const k of [0.34, 0.68]) b.add(G.plane(w, 0.01), trim, { at: [x, y + h * k, z + 0.022] });
  b.add(G.box(w + 0.11, 0.025, 0.06), trim, { at: [x, y - 0.012, z + 0.02] });
  if (shutters)
    for (const s of [-1, 1]) {
      const u = x + s * (w / 2 + 0.032),
        sh = head === 'arch' ? h - w / 2 : h;
      b.add(G.box(0.062, sh, 0.014), mix(shutters, '#182028', 0.25), { at: [u, y + sh / 2, z + 0.034], to: shutters });
      for (let i = 1; i < 6; i++) b.add(G.plane(0.046, 0.007), mix(shutters, '#ffffff', 0.28), { at: [u, y + (sh * i) / 6, z + 0.042] });
    }
  if (iron) ironBalcony(b, x, y - 0.03, z, w + 0.2);
  if (on) halo(b, x, y + h * 0.5, z + 0.05, Math.max(w, h) * 0.95, '#ffb45c', 0.24);
}

export function ironBalcony(b, x, y, z, w, deep = 0.1, h = 0.14) {
  b.add(G.box(w, 0.025, deep), CREAM, { at: [x, y, z + deep / 2] });
  for (const s of [-1, 1]) b.add(G.extrude([[0, 0], [0, -0.08], [deep * 0.8, 0]], 0.025), CREAM, { at: [x + s * w * 0.38, y - 0.01, z], rot: [0, -Math.PI / 2, 0] });
  const n = Math.round(w / 0.034);
  for (const v of [0.03, h * 0.6, h]) b.add(G.box(w, v === h ? 0.014 : 0.007, 0.008), IRON, { at: [x, y + v, z + deep] });
  for (let i = 0; i <= n; i++) b.add(G.plane(0.008, h), IRON, { at: [x + (i / n - 0.5) * w, y + h / 2 + 0.01, z + deep] });
  for (let i = 1; i < n; i += 2) b.add(G.plane(0.018, 0.018), IRON, { at: [x + ((i + 0.5) / n - 0.5) * w, y + h * 0.8, z + deep], rot: [0, 0, Math.PI / 4] });
  for (const s of [-1, 1]) b.add(G.box(0.01, h, deep), IRON, { at: [x + (s * w) / 2, y + h / 2, z + deep / 2] });
}

/** A closed balcony of carved wood on brackets, warm behind its lattice. */
export function closedBalcony(b, x, y, z, w, { h = 0.44, deep = 0.17, wood = '#7a4426', tint = '#ffffff' } = {}) {
  const dark = mix(wood, '#1c1010', 0.45),
    light = mix(wood, '#ffd8a0', 0.25);
  b.add(G.box(w, h, deep), wood, { at: [x, y + h / 2, z + deep / 2 - 0.004] });
  print(b, 'balcony', x, y + 0.01, z + deep, w - 0.02, h - 0.02, { tint });
  for (const s of [-1, 1]) print(b, 'balconySide', x + s * (w / 2 + 0.002), y + 0.01, z + deep / 2, deep - 0.01, h - 0.02, { turn: (s * Math.PI) / 2, tint });
  b.add(G.box(w + 0.05, 0.03, deep + 0.05), dark, { at: [x, y - 0.01, z + deep / 2] });
  b.add(G.box(w + 0.07, 0.028, deep + 0.07), light, { at: [x, y + h + 0.01, z + deep / 2] });
  b.add(G.box(w - 0.02, 0.035, deep - 0.03), dark, { at: [x, y + h + 0.04, z + deep / 2 - 0.02] });
  const n = Math.max(3, Math.round(w / 0.17));
  for (let i = 0; i <= n; i++) {
    const u = x + (i / n - 0.5) * (w - 0.04);
    b.add(G.extrude([[0, 0], [0, -0.1], [0.05, -0.07], [deep, 0]], 0.03), dark, { at: [u, y - 0.02, z], rot: [0, -Math.PI / 2, 0] });
    b.add(G.box(0.018, h, 0.012), light, { at: [u, y + h / 2, z + deep + 0.004] });
    b.add(G.cone(0.014, 0.03, 4), dark, { at: [u, y - 0.04, z + deep - 0.01], rot: [Math.PI, 0, 0] });
  }
  halo(b, x, y + h * 0.6, z + deep + 0.02, w * 0.62, '#ffb052', 0.34);
}

/** Double doors under a fanlight; two shallow steps in front. */
export function door(b, x, z, w, h, { tone = '#5c3420', trim = CREAM, step = true } = {}) {
  b.add(G.extrude(archPts(0, 0, w + 0.1, h - w / 2, 8), 0.04), mix(trim, SHADE, 0.45), { at: [x, 0, z], to: trim });
  b.add(G.extrude(archPts(0, 0, w, h - w / 2, 8), 0.02), LIT[0], { at: [x, 0, z + 0.014], to: LIT[1], mat: 'glow' });
  const leaf = h - w / 2 - 0.01;
  for (const s of [-1, 1]) {
    b.add(G.box(w / 2 - 0.006, leaf, 0.02), mix(tone, '#120a0a', 0.3), { at: [x + (s * w) / 4, leaf / 2, z + 0.022], to: tone });
    for (const [v, t] of [[0.2, 0.26], [0.52, 0.22], [0.82, 0.2]]) b.add(G.plane(w * 0.3, leaf * t), mix(tone, '#ffdcb0', 0.22), { at: [x + (s * w) / 4, leaf * v, z + 0.034] });
    b.add(G.ico(0.009, 0), '#f0c860', { at: [x + s * 0.018, leaf * 0.48, z + 0.038] });
  }
  for (const a of [0.8, 1.57, 2.34]) rod(b, [x, leaf, z + 0.026], [x + Math.cos(a) * w * 0.48, leaf + Math.sin(a) * w * 0.48, z + 0.026], 0.005, trim, { seg: 3 });
  b.add(G.box(w + 0.02, 0.018, 0.025), trim, { at: [x, leaf, z + 0.03] });
  if (step) for (let i = 0; i < 2; i++) b.add(G.box(w + 0.16 + i * 0.1, 0.025, 0.06), '#d8ccb8', { at: [x, 0.034 - i * 0.024, z + 0.04 + i * 0.045] });
  halo(b, x, leaf + w * 0.2, z + 0.05, w * 1.1, '#ffb45c', 0.34);
}

/** A carriage lamp on a bracket. */
export function wallLamp(b, x, y, z) {
  rod(b, [x, y + 0.05, z], [x, y + 0.06, z + 0.07], 0.006, IRON, { seg: 4 });
  b.add(G.cyl(0.022, 0.014, 0.05, 6), '#ffd890', { at: [x, y + 0.015, z + 0.07], mat: 'glow' });
  b.add(G.cone(0.03, 0.025, 6), IRON, { at: [x, y + 0.05, z + 0.07] });
  halo(b, x, y + 0.01, z + 0.09, 0.26, '#ffb552', 0.6);
}
