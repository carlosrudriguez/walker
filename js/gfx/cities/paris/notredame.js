/**
 * Notre-Dame's west front: three recessed portals with carved orders, tympana
 * and pillar saints, the Gallery of Kings, the rose behind the Virgin and her
 * angels, the open arcade with its chimeras, and the twin bell towers with
 * louvred lancets. The front faces +z with its foot on y = 0; ./nave.js builds
 * what stands behind it. Uses ./figures.js, ./forms.js, ./materials.js and ../shared/.
 */
import { THREE, G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { box } from '../shared/streets.js';
import { frustum, pointed } from './forms.js';
import { saint } from './figures.js';
import { thin } from './materials.js';

export const ST = '#d9cdb8',
  HI = '#fbf3e4',
  LO = '#c2b49c',
  GLASS = '#2c3a66',
  DARK = '#3c3430',
  LEAD = '#5b6d88',
  LEAD_HI = '#a3b4cc';
// levels of the front, and its plan
export const W = 2.2,
  D = 0.78,
  H1 = 0.92,
  H2 = 1.08,
  H3 = 1.84,
  H4 = 2.2,
  TOP = 3.42;
const BUTTRESS = [-1.07, -0.33, 0.33, 1.07];

/** A pointed window with stone tracery: two lights under a small rose. */
export function lancet(b, x, y, z, w, h, { tone = GLASS, tracery = true, rot = [0, 0, 0], frame = true } = {}) {
  b.sub({ at: [x, y, z], rot }, (p) => {
    if (frame) thin(p, G.extrude(pointed(w + 0.06, h + 0.05), 0.02), HI, { at: [0, 0, 0] });
    thin(p, G.extrude(pointed(w, h), 0.012), tone, { at: [0, 0.006, 0.009], to: mix(tone, '#8c9cc8', 0.4) });
    if (!tracery) return;
    const s = h - w * 0.75;
    thin(p, G.box(0.014, s, 0.014, { base: true }), HI, { at: [0, 0, 0.018] });
    thin(p, G.torus(w * 0.2, 0.009, 3, 9), HI, { at: [0, s + w * 0.18, 0.018] });
    for (const e of [-1, 1]) {
      thin(p, G.torus(w * 0.24, 0.008, 3, 6, Math.PI), HI, { at: [e * w * 0.25, s * 0.84, 0.018] });
      // glints of coloured glass
      for (let k = 0; k < 3; k++) thin(p, G.plane(w * 0.24, s * 0.13), ['#b8483c', '#4a78c8', '#d8a83c'][(k + (e > 0 ? 1 : 0)) % 3], { at: [e * w * 0.25, s * (0.16 + k * 0.24), 0.018] });
    }
  });
}

/** A rose window of radius r facing +z. */
export function rose(b, x, y, z, r, rot = [0, 0, 0]) {
  const pane = (k) => new THREE.CircleGeometry(k, 6);
  b.sub({ at: [x, y, z], rot }, (p) => {
    thin(p, G.cyl(r, r, 0.02, 28), GLASS, { rot: [Math.PI / 2, 0, 0] });
    p.add(G.torus(r, r * 0.09, 6, 28), HI, { at: [0, 0, 0.012] });
    thin(p, G.torus(r * 0.56, r * 0.035, 4, 24), HI, { at: [0, 0, 0.016] });
    thin(p, G.torus(r * 0.2, r * 0.045, 4, 14), HI, { at: [0, 0, 0.018] });
    const tones = ['#c0443c', '#4478cc', '#dcae44', '#7a58b0'];
    for (let i = 0; i < 24; i++) {
      const a = ((i + 0.5) / 24) * Math.PI * 2;
      thin(p, pane(r * 0.08), tones[i % 4], { at: [Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78, 0.014], scale: [1, 1.7, 1], rot: [0, 0, -a], to: mix(tones[i % 4], '#ffffff', 0.35) });
      if (i % 2) continue;
      thin(p, pane(r * 0.075), tones[(i / 2) % 4], { at: [Math.sin(a) * r * 0.38, Math.cos(a) * r * 0.38, 0.014], scale: [1, 1.6, 1], rot: [0, 0, -a] });
      thin(p, G.box(r * 0.03, r * 0.76, 0.012), HI, { at: [Math.sin(a - 0.13) * r * 0.6, Math.cos(a - 0.13) * r * 0.6, 0.018], rot: [0, 0, -a + 0.13] });
    }
  });
}

function portal(b, x, w, h, middle) {
  // stepped orders sink back to the doors
  for (let i = 0; i < 4; i++) {
    const k = i / 4,
      u = w * (1.28 - k * 0.32),
      v = h + 0.11 - k * 0.11;
    b.add(G.extrude(pointed(u, v), 0.045, { holes: [pointed(u - 0.045, v - 0.03).map(([p, q]) => [p, Math.max(0.001, q)])] }), i % 2 ? LO : HI, { at: [x, 0, 0.075 - i * 0.04], to: i % 2 ? ST : '#ffffff' });
    if (i < 3) for (let a = 0; a < 7; a++) {
      const t = 0.32 + (a / 6) * 0.72,
        f = pointed(u - 0.02, v - 0.01),
        q = f[Math.min(f.length - 1, Math.round(1 + t * 0.5 * (f.length - 1)))];
      if (a < 6) for (const e of [-1, 1]) thin(b, G.box(0.024, 0.028, 0.02), HI, { at: [x + e * Math.abs(q[0]) * (a === 5 ? 0.3 : 1), q[1] - 0.01, 0.1 - i * 0.04] });
    }
  }
  thin(b, G.extrude(pointed(w, h), 0.012), DARK, { at: [x, 0, -0.07] });
  // doors with strap hinges, the lintel and the crowded tympanum
  const door = h * 0.55;
  for (const s of [-1, 1]) {
    thin(b, G.plane(w * 0.42, door), '#7c3626', { at: [x + s * w * 0.23, door / 2 + 0.02, -0.058], to: '#a85a3c' });
    for (const v of [0.2, 0.5, 0.8]) thin(b, G.plane(w * 0.34, 0.012), '#d8a848', { at: [x + s * w * 0.23, door * v + 0.02, -0.054] });
    thin(b, G.plane(0.01, door), '#4c2018', { at: [x + s * w * 0.23, door / 2 + 0.02, -0.055] });
  }
  box(b, ST, x, door + 0.045, -0.05, w * 0.92, 0.05, 0.04, HI);
  for (let i = 0; i < 7; i++) thin(b, G.box(0.02, 0.036, 0.02), i % 2 ? HI : LO, { at: [x + (i / 6 - 0.5) * w * 0.78, door + 0.046, -0.026] });
  thin(b, G.extrude(pointed(w * 0.86, h * 0.43), 0.02), LO, { at: [x, door + 0.07, -0.056], to: ST });
  saint(b, x, door + 0.08, -0.03, middle ? 0.17 : 0.145, { halo: true });
  for (const s of [-1, 1]) for (const k of [1, 2]) saint(b, x + s * k * w * 0.13, door + 0.08, -0.03, 0.13 - k * 0.025);
  // the trumeau with its figure, and the saints of the jambs
  box(b, HI, x, door / 2, -0.03, 0.035, door, 0.04);
  saint(b, x, door * 0.42, -0.005, 0.18);
  for (const s of [-1, 1]) for (const k of [0, 1, 2]) {
    const [u, z] = [x + s * (w * 0.5 + 0.012 + k * 0.032), -0.02 + k * 0.045];
    saint(b, u, 0.15, z, 0.24);
    thin(b, G.box(0.032, 0.14, 0.034, { base: true }), LO, { at: [u, 0, z], to: ST });
  }
}

export function westFront(b, rand) {
  // the storey of the portals, pierced by three deep arches
  const hole = (x, w, h) => pointed(w, h).map(([p, q]) => [p + x, q]),
    doors = [[-0.7, 0.42, 0.66], [0, 0.48, 0.74], [0.7, 0.42, 0.66]];
  clad(b, 'parisStone', G.extrude([[-W / 2, 0], [W / 2, 0], [W / 2, H1], [-W / 2, H1]], 0.14, { holes: doors.map((p) => hole(...p)) }), ST, { at: [0, 0, 0.005], to: HI });
  doors.forEach(([x, w, h], i) => portal(b, x, w, h, i === 1));
  clad(b, 'parisStone', G.box(W, H3, D, { base: true }), LO, { at: [0, 0, -D / 2 - 0.065], to: HI });
  for (let i = 0; i < 3; i++) box(b, '#cfc4b0', 0, 0.012 + i * 0.02, 0.16 - i * 0.04, W + 0.24 - i * 0.08, 0.022, 0.2, HI);
  // four buttresses climb in stages, with a niche at portal height
  for (const x of BUTTRESS) {
    clad(b, 'parisStone', G.box(0.14, H2, 0.22, { base: true }), ST, { at: [x, 0, 0.03], to: HI });
    clad(b, 'parisStone', G.box(0.12, H3 - H2, 0.14, { base: true }), ST, { at: [x, H2, 0], to: HI });
    b.add(frustum(0.15, 0.2, 0.12, 0.08, 0.06), HI, { at: [x, H2 + 0.01, 0.03] });
    saint(b, x, 0.48, 0.15, 0.22);
    thin(b, G.cone(0.05, 0.1, 5), HI, { at: [x, 0.77, 0.155] });
  }
  // twenty-eight kings under their arcade
  box(b, HI, 0, H1 + 0.005, 0.045, W + 0.05, 0.028, 0.13);
  box(b, '#6a5c4c', 0, (H1 + H2) / 2, 0.012, W, H2 - H1, 0.02, '#8c7c68');
  for (let i = 0; i < 28; i++) {
    const x = -W / 2 + 0.05 + i * ((W - 0.1) / 27);
    if (BUTTRESS.some((u) => Math.abs(x - u) < 0.075)) continue;
    saint(b, x, H1 + 0.02, 0.05, 0.13, { crown: true });
    thin(b, G.box(0.008, H2 - H1, 0.02), HI, { at: [x + (W - 0.1) / 54, (H1 + H2) / 2, 0.08] });
  }
  box(b, HI, 0, H2 + 0.012, 0.045, W + 0.05, 0.03, 0.14);
  gallery(b, H2 + 0.03, 0.1, W, 0.1, 40);
  // the rose with the Virgin and two angels before it
  rose(b, 0, H2 + 0.39, -0.055, 0.29);
  thin(b, G.torus(0.33, 0.02, 4, 24, Math.PI), HI, { at: [0, H2 + 0.39, -0.05] });
  saint(b, 0, H2 + 0.04, 0.05, 0.27, { halo: true });
  for (const s of [-1, 1]) {
    saint(b, s * 0.13, H2 + 0.04, 0.05, 0.22);
    // paired lancets under a blind arch
    thin(b, G.extrude(pointed(0.56, 0.68), 0.02), LO, { at: [s * 0.7, H2 + 0.04, -0.06], to: ST });
    for (const e of [-1, 1]) lancet(b, s * 0.7 + e * 0.125, H2 + 0.06, -0.05, 0.17, 0.46, {});
    rose(b, s * 0.7, H2 + 0.57, -0.05, 0.05);
    saint(b, s * 0.95, H2 + 0.04, 0.04, 0.2);
  }
  // the south side of the front: string courses, blind lancets and a stair door
  b.sub({ at: [W / 2 + 0.002, 0, -D / 2 - 0.065], rot: [0, Math.PI / 2, 0] }, (p) => {
    for (const [y, h] of [[H1, 0.03], [H2 + 0.02, 0.03], [H3, 0.04]]) box(p, HI, 0, y, 0.015, D, h, 0.06);
    for (const u of [-0.17, 0.17]) lancet(p, u, H2 + 0.08, 0.002, 0.18, 0.56);
    for (const u of [-0.25, 0, 0.25]) lancet(p, u, 0.36, 0.002, 0.13, 0.42, { tone: u ? '#8c7c68' : GLASS, tracery: !u });
    for (const u of [-0.36, 0.36]) clad(p, 'parisStone', G.box(0.1, H3, 0.1, { base: true }), ST, { at: [u, 0, 0.02], to: HI });
  });
  arcadeGallery(b);
  for (const s of [-1, 1]) tower(b, s, rand);
}

// A pierced parapet w wide, `n` posts.
function gallery(b, y, h, w, z, n) {
  thin(b, G.box(w, 0.014, 0.02), HI, { at: [0, y + h, z] });
  for (let i = 0; i <= n; i++) thin(b, G.plane(0.016, h), HI, { at: [(i / n - 0.5) * w, y + h / 2, z] });
}

// The tall open arcade that ties the towers together.
function arcadeGallery(b) {
  box(b, HI, 0, H3 + 0.01, -0.02, W + 0.08, 0.04, 0.16);
  box(b, '#5c5048', 0, (H3 + H4) / 2, -0.12, W - 0.1, H4 - H3, 0.02, '#8a7c6c');
  const n = 26,
    dx = W / n;
  for (let i = 0; i <= n; i++) {
    const x = (i - n / 2) * dx;
    b.add(G.cyl(0.0135, 0.0135, 0.26, 4, { base: true, open: true }), HI, { at: [x, H3 + 0.03, 0.015] });
    if (i === n) break;
    thin(b, G.extrude([[-dx / 2, 0], [0, 0.055], [dx / 2, 0], [dx / 2, 0.075], [-dx / 2, 0.075]], 0.02), HI, { at: [x + dx / 2, H3 + 0.27, 0.015] });
  }
  box(b, HI, 0, H4 - 0.005, 0, W + 0.1, 0.035, 0.15);
  gallery(b, H4 + 0.01, 0.075, W, 0.05, 44);
  // chimeras lean over the corners
  for (const x of [-1.08, -0.36, 0.36, 1.08]) {
    b.add(G.ico(0.034, 0), LO, { at: [x, H4 + 0.12, 0.055], scale: [0.8, 1.2, 1.2], to: ST });
    b.add(G.cone(0.02, 0.07, 4), LO, { at: [x, H4 + 0.15, 0.09], rot: [1.3, 0, 0], to: ST });
    for (const s of [-1, 1]) thin(b, G.cone(0.018, 0.07, 3), LO, { at: [x + s * 0.035, H4 + 0.14, 0.03], rot: [-0.4, 0, -s * 0.6], to: ST });
  }
}

function tower(b, s, rand) {
  const w = 0.8,
    x = s * (W / 2 - w / 2),
    z = -D / 2 - 0.065;
  b.sub({ at: [x, 0, z] }, (p) => {
    clad(p, 'parisStone', G.box(w - 0.1, TOP - H3, D - 0.1, { base: true }), ST, { at: [0, H3, 0], to: HI });
    // each side has two tall bays, louvred, with slender shafts and an archivolt
    for (const [turn, out] of [[0, D / 2 - 0.05], [Math.PI / 2, w / 2 - 0.05], [-Math.PI / 2, w / 2 - 0.05]])
      p.sub({ rot: [0, turn, 0] }, (q) => {
        for (const e of [-1, 1]) {
          const u = e * 0.17;
          for (const [k, tone] of [[0.07, LO], [0.03, HI]]) q.add(G.extrude(pointed(0.2 + k, 0.98 + k), 0.03), tone, { at: [u, H4 + 0.06, out + 0.006 - k * 0.1] });
          thin(q, G.extrude(pointed(0.2, 0.98), 0.012), '#2e2c38', { at: [u, H4 + 0.06, out + 0.026], to: '#4c4a5c' });
          for (let i = 0; i < 9; i++) thin(q, G.plane(0.17, 0.024), '#6c6a78', { at: [u, H4 + 0.12 + i * 0.09, out + 0.036], rot: [-0.3, 0, 0], to: '#a09cac' });
          thin(q, G.box(0.02, 0.84, 0.016, { base: true }), HI, { at: [u, H4 + 0.06, out + 0.042] });
        }
        q.add(G.box(0.085, TOP - H4, 0.07, { base: true }), ST, { at: [0, H4, out + 0.01], to: '#ffffff' });
      });
    // corner buttresses with crockets, set back at the top
    for (const e of [-1, 1])
      for (const f of [-1, 1]) {
        const [u, v] = [e * (w / 2 - 0.045), f * (D / 2 - 0.045)];
        clad(p, 'parisStone', G.box(0.11, TOP - H3, 0.11, { base: true }), ST, { at: [u, H3, v], to: '#ffffff' });
        p.add(G.cone(0.05, 0.2, 4, { base: true }), HI, { at: [u + e * 0.03, TOP + 0.1, v + f * 0.03], rot: [0, Math.PI / 4, 0] });
        if (f > 0) for (let i = 0; i < 8; i++) thin(p, G.cone(0.02, 0.04, 4), HI, { at: [u + e * 0.055, H4 + 0.1 + i * 0.13, v + 0.05] });
      }
    box(p, HI, 0, TOP - 0.13, 0, w + 0.03, 0.03, D + 0.03);
    box(p, HI, 0, TOP, 0, w + 0.09, 0.05, D + 0.09);
    // gargoyles under the parapet
    for (const e of [-1, 1]) p.add(G.cone(0.022, 0.16, 5), LO, { at: [e * (w / 2 + 0.06), TOP - 0.03, D / 2 + 0.06], rot: [1.45, 0, -e * 0.7], to: ST });
    for (const [turn, out, l] of [[0, D / 2 + 0.02, w], [Math.PI / 2, w / 2 + 0.02, D], [-Math.PI / 2, w / 2 + 0.02, D]])
      p.sub({ at: [0, 0, 0], rot: [0, turn, 0] }, (q) => {
        q.sub({ at: [0, 0, 0] }, (r) => gallery(r, TOP + 0.025, 0.085, l, out, 14));
      });
    p.add(frustum(w - 0.02, D - 0.02, 0.1, 0.1, 0.12), LEAD, { at: [0, TOP + 0.03, 0], to: LEAD_HI });
  });
}
