/**
 * Apartment houses of the Eixample: shops with striped awnings, tall windows
 * with shutters and balconies, glazed bays, stencilled plaster, crowns of carved
 * stone, and life on the roofs. house() is for the street in front, block() a
 * lighter one for the rows behind. Both stand on y = 0 and are centred on x,
 * with the wall on z. Uses ./openings.js and ./rooftops.js.
 */
import { G } from '../../kit.js';
import { clad } from '../shared/skins.js';
import { mix } from '../shared/shapes.js';
import { awning, balcony, casement, shutters } from './openings.js';
import { crown, rooftop, turret } from './rooftops.js';
import { bar, flat, pane, solid } from './sculpt.js';

const TRIM = '#fff3d8',
  SHOP = 0.36;
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const AWNINGS = ['#c8402f', '#2f7a5c', '#2c6cb0', '#e09a2c', '#8a3a5c'];

function shops(b, x, z, w, bays, rand) {
  bar(b, x, SHOP + 0.004, z + 0.02, w + 0.01, 0.03, 0.05, TRIM);
  const n = Math.max(2, Math.round(bays * 0.75)),
    s = w / n;
  for (let i = 0; i < n; i++) {
    const u = x + (i + 0.5) * s - w / 2;
    if (i === Math.floor(n / 2)) {
      // the carriage door
      casement(b, u, 0, z, s * 0.52, 0.29, { arch: true, glass: ['#6a4028', '#a8703c'] });
      continue;
    }
    pane(b, u, 0.15, z + 0.003, s * 0.8, 0.29, '#fbf1dc');
    pane(b, u, 0.145, z + 0.006, s * 0.7, 0.25, '#ffdc98', '#38506a');
    for (let k = 0; k < 4; k++) pane(b, u + (k - 1.5) * s * 0.16, 0.07 + (k % 2) * 0.02, z + 0.009, s * 0.1, 0.07, pick(['#c8402f', '#f4f0e0', '#3f8a5c', '#e8a92c', '#3f74b8'], rand));
    pane(b, u, 0.145, z + 0.01, 0.009, 0.25, '#4a3a30');
    awning(b, u, 0.285, z, s * 0.84, pick(AWNINGS, rand));
  }
}

// A glazed bay of white iron and coloured panes, the pride of the first floor.
function tribune(b, x, y, z, w, h, frame) {
  b.add(G.lathe([[0.02, -0.11], [w * 0.3, -0.05], [w * 0.54, 0]], 8), TRIM, { at: [x, y, z], scale: [1, 1, 0.42] });
  solid(b, x, y + h / 2, z + 0.055, w, h, 0.13, frame, TRIM);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const u = x + ((i + 0.5) / n - 0.5) * w * 0.94;
    pane(b, u, y + h * 0.44, z + 0.122, w * 0.19, h * 0.58, '#2f4560', '#a4c4d8');
    pane(b, u, y + h * 0.83, z + 0.122, w * 0.19, h * 0.14, ['#e0704c', '#5cb0dc', '#8ac45c', '#f0b83c'][i % 4]);
  }
  solid(b, x, y + h + 0.012, z + 0.06, w + 0.04, 0.028, 0.16, TRIM);
  solid(b, x, y + h * 0.1, z + 0.062, w + 0.02, 0.018, 0.15, TRIM);
}

export function house(b, { x, z = -1.05, w = 1.2, floors = 4, bays = 4, rise = 0.3, d = 0.9, c, to, shutter = '#2f7a5c', bay = false, stencil, top = 'terrace', tower = 0, crest = 'plain' }, rand) {
  const h = SHOP + floors * rise + 0.08,
    light = to || mix(c, '#ffffff', 0.35);
  clad(b, 'plaster', G.box(w, h, d, { base: true }), c, { at: [x, 0, z - d / 2], to: light });
  // corner stones, a course at every floor and flat pilasters
  for (const s of [-1, 1]) for (let i = 0; i < h / 0.12 - 1; i++) pane(b, x + s * (w / 2 - (i % 2 ? 0.028 : 0.036)), 0.06 + i * 0.12, z + 0.0025, i % 2 ? 0.056 : 0.072, 0.09, TRIM);
  shops(b, x, z, w, bays, rand);
  const inner = tower ? w - 0.34 : w - 0.1,
    mid = tower ? x - (tower * 0.34) / 2 : x,
    s = inner / bays;
  for (let f = 0; f < floors; f++) {
    const y = SHOP + 0.035 + f * rise,
      wh = rise * (f === floors - 1 ? 0.56 : 0.66);
    if (f) bar(b, x, y - 0.03, z + 0.006, w, 0.014, 0.02, TRIM);
    for (let i = 0; i < bays; i++) {
      const u = mid + (i + 0.5) * s - inner / 2;
      if (bay && f < 2 && Math.abs(i - (bays - 1) / 2) < 0.6) {
        if (i === Math.floor((bays - 1) / 2)) tribune(b, mid, y - 0.01, z, s * (bays % 2 ? 1 : 1.9), rise * 0.86, bay === true ? '#e8dcc0' : bay);
        continue;
      }
      const ww = Math.min(0.13, s * 0.44),
        blind = rand() < 0.3 ? 0.3 + rand() * 0.4 : 0;
      casement(b, u, y, z, ww, wh, { arch: f === floors - 1 && crest !== 'plain', blind });
      if (!blind && s > 0.2) shutters(b, u, y, z, ww, wh, shutter);
      // carved lintels, or stencilled garlands between the windows
      if (f === 0) flat(b, G.prism(ww + 0.07, 0.035, 0.03), TRIM, [u, y + wh + 0.02, z + 0.008]);
      if (stencil && i < bays - 1) for (const [k, r] of [[0.09, 0.02], [0.14, 0.028], [0.19, 0.02]]) pane(b, u + s / 2, y + k, z + 0.004, r, r * 1.3, stencil);
      if (f === 0 || f === floors - 1 || (i + f) % 3) {
        const wide = f === 0 && i % 2 === 0 && i < bays - 1 && !bay;
        if (f === 0 && i % 2 && !bay) continue;
        balcony(b, wide ? u + s / 2 : u, y - 0.012, z, wide ? s + ww * 1.8 : ww * 1.75, rand, { depth: wide ? 0.08 : 0.055, flowers: 0.3 });
      } else bar(b, u, y - 0.01, z + 0.015, ww * 1.4, 0.014, 0.03, TRIM);
    }
  }
  if (tower) turret(b, x + tower * (w / 2 - 0.13), SHOP, z, h - SHOP, floors, c, light);
  crown(b, x, h, z, w, d, crest, light);
  rooftop(b, { x, y: h, z: z - d / 2, w, d, top }, rand);
  return h;
}

/** A house of the rows behind: the same city at a third of the cost. */
export function block(b, { x, z, w = 1.3, h = 2, d = 0.9, c, to, floors = 5, bays = 5, shutter = '#3a7a5c', top = 'terrace', from = 0, haze = 0 }, rand) {
  const air = (tone) => mix(tone, '#b4cfe4', haze),
    light = air(to || mix(c, '#ffffff', 0.3)),
    trim = air(TRIM),
    s = w / bays,
    rise = (h - 0.12) / floors;
  clad(b, 'plaster', G.box(w, h, d, { base: true }), air(c), { at: [x, 0, z - d / 2], to: light });
  for (let f = Math.max(0, Math.floor(from / rise)); f < floors; f++) {
    const y = f * rise + 0.05;
    for (let i = 0; i < bays; i++) {
      const u = x + (i + 0.5) * s - w / 2,
        ww = s * 0.38;
      pane(b, u, y + rise * 0.36, z + 0.003, ww * 1.4, rise * 0.68, rand() < 0.35 ? air(shutter) : trim);
      pane(b, u, y + rise * 0.35, z + 0.006, ww, rise * 0.6, air('#30445c'), air('#8ca8c0'));
      pane(b, u, y + rise * 0.35, z + 0.009, 0.008, rise * 0.6, trim);
      flat(b, G.plane(ww * 1.9, 0.05).rotateX(-Math.PI / 2), TRIM, [u, y + 0.003, z + 0.025]);
      pane(b, u, y - 0.004, z + 0.05, ww * 1.9, 0.014, trim);
      pane(b, u, y + rise * 0.15, z + 0.05, ww * 1.85, rise * 0.22, air('#3c4048'), air('#5c626c'));
      if (rand() < 0.2) pane(b, u, y + rise * 0.24, z + 0.053, ww * 1.3, rise * 0.1, pick(['#5fa848', '#e0563c', '#f4f0e0'], rand));
    }
  }
  bar(b, x, h, z - d / 2 + 0.01, w + 0.06, 0.05, d + 0.06, trim);
  rooftop(b, { x, y: h, z: z - d / 2, w, d, top, far: true }, rand);
}
