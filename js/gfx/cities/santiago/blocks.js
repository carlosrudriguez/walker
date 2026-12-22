/**
 * Santiago's ordinary buildings, given depth: plinths, cornices, balconies with
 * glass or iron rails, awnings, and roofs of tile or of tanks, lift houses and
 * terraces. Their fronts are painted by ./fronts.js on the atlas `q`; the parts
 * here go to the Bakes: `b` casts shadows, `n` does not. Fronts stand on z and
 * face +z, on y = 0.
 * Uses kit.js, ./parts.js and the roofs, skins and streets of ../shared/.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { hipped } from '../shared/roofs.js';
import { box } from '../shared/streets.js';
import { rod } from './parts.js';

const IRON = '#343a42';

function tiledRoof(b, x, y, z, w, d, h, tone = '#b5583c') {
  clad(b, 'tile', hipped(w + 0.16, d + 0.16, h, Math.min(w, d) * 0.55), tone, { at: [x, y, z - d / 2], to: '#d98a66' });
  const u = w / 2 + 0.08 - Math.min(w, d) * 0.55;
  if (u > 0.05) box(b, '#c46c4c', x, y + h, z - d / 2, u * 2, 0.03, 0.05, '#e09a78');
  // chimney
  box(b, '#e6dac4', x + w * 0.22, y + h * 0.75, z - d * 0.35, 0.11, 0.24, 0.1, '#f8f0de');
  box(b, '#b5653f', x + w * 0.22, y + h * 0.75 + 0.13, z - d * 0.35, 0.14, 0.03, 0.13);
}

function flatRoof(b, x, y, z, w, d, rand, trim, garden) {
  box(b, trim, x, y + 0.045, z - 0.02, w, 0.09, 0.045);
  for (const s of [-1, 1]) box(b, trim, x + s * (w / 2 - 0.02), y + 0.045, z - d / 2, 0.045, 0.09, d);
  // lift house with a door, tanks on legs, aerials and air plant
  const u = x + (rand() - 0.5) * w * 0.4;
  box(b, '#cdc6b8', u, y + 0.17, z - d * 0.55, Math.min(0.42, w * 0.36), 0.34, 0.3, '#efe9dc');
  box(b, '#e8e2d4', u, y + 0.35, z - d * 0.55, Math.min(0.48, w * 0.42), 0.03, 0.36);
  box(b, '#5a6876', u + 0.05, y + 0.13, z - d * 0.55 + 0.152, 0.08, 0.17, 0.01);
  const t = x + (u > x ? -1 : 1) * w * 0.28;
  b.add(G.cyl(0.075, 0.075, 0.15, 10, { base: true }), '#7f97a8', { at: [t, y + 0.12, z - d * 0.4], to: '#c4d4de' });
  b.add(G.cone(0.085, 0.04, 10, { base: true }), '#b4c6d2', { at: [t, y + 0.27, z - d * 0.4] });
  for (const s of [-0.05, 0.05]) rod(b, [t + s, y, z - d * 0.36], [t + s, y + 0.13, z - d * 0.36], 0.007, IRON);
  rod(b, [u, y + 0.35, z - d * 0.55], [u, y + 0.72, z - d * 0.55], 0.005, IRON);
  for (const k of [0.56, 0.63, 0.69]) rod(b, [u - 0.07, y + k, z - d * 0.55], [u + 0.07, y + k, z - d * 0.55], 0.003, IRON);
  for (let i = 0; i < 2; i++) {
    box(b, '#c2cace', x - w * 0.36 + i * 0.16, y + 0.11, z - 0.16, 0.11, 0.08, 0.08, '#e6ebee');
    b.add(G.cyl(0.026, 0.026, 0.006, 8), '#5a6670', { at: [x - w * 0.36 + i * 0.16, y + 0.11, z - 0.117], rot: [Math.PI / 2, 0, 0] });
  }
  if (!garden) return;
  // a roof terrace: planters, small trees and a pergola
  for (let i = 0; i < 6; i++) b.add(G.ico(0.055 + rand() * 0.03, 0), i % 2 ? '#4f8a3c' : '#6a9a44', { at: [x + ((i + 0.5) / 6 - 0.5) * w * 0.86, y + 0.12, z - 0.07], to: '#a3c462' });
  for (const s of [-1, 1]) for (const e of [0.12, 0.4]) rod(b, [x + s * 0.22 + w * 0.12, y, z - e], [x + s * 0.22 + w * 0.12, y + 0.26, z - e], 0.008, '#8a5a3c');
  for (let i = 0; i < 6; i++) box(b, '#a8704a', x + w * 0.12 + (i / 5 - 0.5) * 0.5, y + 0.27, z - 0.26, 0.018, 0.018, 0.38);
}

// One balcony slab with its rail.
function deck(b, x, y, z, w, kind, rand, trim) {
  const out = kind === 'iron' ? 0.09 : 0.13;
  box(b, trim, x, y, z + out / 2, w, 0.025, out);
  if (kind === 'iron') {
    const n = Math.max(4, Math.round(w / 0.036));
    for (let i = 0; i <= n; i++) box(b, IRON, x + (i / n - 0.5) * (w - 0.01), y + 0.055, z + out, 0.006, 0.09, 0.006);
    box(b, IRON, x, y + 0.102, z + out, w, 0.01, 0.012);
  } else if (kind === 'glass') {
    box(b, '#8fb4c8', x, y + 0.055, z + out, w - 0.02, 0.075, 0.008, '#d4ecf6');
    box(b, '#eef2f4', x, y + 0.1, z + out, w, 0.01, 0.014);
  } else {
    // solid front with a planter along the top
    box(b, kind, x, y + 0.045, z + out, w, 0.085, 0.02, trim);
    for (let i = 0; i < Math.round(w / 0.07); i++) if (rand() < 0.7) b.add(G.ico(0.024 + rand() * 0.012, 0), ['#5c8f45', '#82ad52', '#3f7a38', '#d8584a'][Math.floor(rand() * 3.4)], { at: [x + ((i + 0.5) * 0.07) - w / 2, y + 0.095, z + out] });
  }
}

export function awning(b, x, y, z, w, stripe) {
  const n = Math.max(4, Math.round(w / 0.07));
  for (let i = 0; i < n; i++) {
    const tone = i % 2 ? '#fff6e4' : stripe,
      u = x + ((i + 0.5) / n - 0.5) * w;
    b.add(G.box(w / n, 0.01, 0.19), tone, { at: [u, y, z + 0.085], rot: [0.5, 0, 0] });
    box(b, tone, u, y - 0.062, z + 0.168, w / n, 0.036, 0.006);
  }
}

/**
 * A building. `cell` is its painted front; `decks` lists balconies as
 * [floor from the top, x, width, kind]; `awnings` as [x, width, colour];
 * `roof` is 'tile' or 'flat'; `y` lifts a block that stands behind on rising
 * ground, and `tint` sinks it into the haze.
 */
export function block(b, n, q, { cell, x, z, w = cell.w, h = cell.h, d = 1.1, roof = 'flat', rise = 0.32, tile, trim = '#f6efe0', decks = [], floors = 6, ground = 0.15, awnings = [], garden = false, tint, y = 0, plain = false, turn = 0 }, rand) {
  q.box(cell, x, y, z, w, h, d, { lo: tint, turn });
  if (plain) {
    box(b, trim, x, y + h + 0.015, z - d / 2, w + 0.05, 0.05, d + 0.05);
    if (roof === 'tile') tiledRoof(b, x, y + h + 0.03, z, w, d, rise, tile);
    else {
      box(b, trim, x + w * 0.15, y + h + 0.13, z - d * 0.5, w * 0.32, 0.22, 0.26);
      b.add(G.cyl(0.06, 0.06, 0.13, 8, { base: true }), '#9fb2c0', { at: [x - w * 0.25, y + h + 0.03, z - d * 0.4], to: '#d0dde4' });
    }
    return;
  }
  n.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    box(p, '#9d9486', 0, 0.022, -d / 2, w + 0.06, 0.044, d + 0.06, '#c4bcae');
    // cornice on brackets
    const count = Math.round(w / 0.11);
    for (let i = 0; i < count; i++) box(p, trim, ((i + 0.5) / count - 0.5) * w, h - 0.03, 0.03, 0.032, 0.04, 0.06);
    const dy = (h * (1 - ground)) / floors;
    for (const [i, u, v, kind] of decks) deck(p, u, h - (i + 1) * dy + 0.012, 0, v, kind, rand, trim);
    for (const [u, v, tone] of awnings) awning(p, u, h * ground * 0.8, 0, v, tone);
    if (roof !== 'tile') flatRoof(p, 0, h + 0.03, 0, w, d, rand, trim, garden);
  });
  b.sub({ at: [x, y, z], rot: [0, turn, 0] }, (p) => {
    box(p, trim, 0, h + 0.012, -d / 2 + 0.02, w + 0.13, 0.04, d + 0.15);
    if (roof === 'tile') tiledRoof(p, 0, h + 0.03, 0, w, d, rise, tile);
  });
}
