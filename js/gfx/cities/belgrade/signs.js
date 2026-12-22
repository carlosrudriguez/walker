/**
 * Belgrade's shop signs: boards with generic Serbian words and no real names.
 * They join the table of ../shared/skins.js, so that clad() and peel() work with
 * them. Uses three.js through kit.js.
 */
import { THREE } from '../../kit.js';
import { SKINS, clad } from '../shared/skins.js';

// Shop signs, top to bottom: bakery, tavern, bookshop, florist.
export const SIGNS = 4;
function signs(c, w, h) {
  const names = [['ПЕКАРА', '#7c3f2c', '#ffe7b0'], ['КАФАНА', '#2f4a3c', '#ffe9b8'], ['КЊИЖАРА', '#2c3f60', '#fff0d4'], ['ЦВЕЋАРА', '#6c3450', '#ffe4e0']],
    dy = h / SIGNS;
  names.forEach(([name, ground, ink], i) => {
    c.fillStyle = ground;
    c.fillRect(0, i * dy, w, dy);
    c.strokeStyle = ink;
    c.lineWidth = 3;
    c.strokeRect(7, i * dy + 7, w - 14, dy - 14);
    c.fillStyle = ink;
    c.font = '700 ' + Math.round(dy * 0.56) + 'px Georgia, "Times New Roman", serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, w / 2, (i + 0.54) * dy, w - 60);
  });
}
// A board facing +z that shows sign number `i`.
export function signboard(b, i, w, h, at) {
  const g = new THREE.PlaneGeometry(w, h),
    uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / SIGNS);
  clad(b, 'signs', g, '#ffffff', { at, wrap: [1, 1] });
}

// [painter, pixels, scene units across one tile, brightness, casts a shadow]
Object.assign(SKINS, { signs: [signs, 512, 1, 1.15, false] });
