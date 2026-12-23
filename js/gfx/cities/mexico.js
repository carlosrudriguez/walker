/**
 * México City at sunset: its light, the painted evening sky, Paseo de la Reforma
 * as the playing field with its three glorietas, and the skyline. The skyline
 * behind the far pavement lives in mexico/skyline.js, the avenue in
 * mexico/field.js and mexico/glorietas.js. The Metrobús lane carries words, so
 * the field is painted again when the player changes the language.
 */
import { SHORE_Z } from './shared/front.js';
import { field } from './mexico/field.js';
import { glorieta } from './mexico/glorietas.js';
import { buildSkyline } from './mexico/skyline.js';
import { paintDusk } from './mexico/dusk.js';

export default {
  localisedSigns: true,
  wallZ: SHORE_Z,
  span: 24,
  upright: { x: 1.75, width: 12.9 }, // from the towers of Reforma to the flag of the Zócalo
  env: {
    skyTop: '#2a2a6c',
    skyBottom: '#ffb070',
    sun: { color: '#ffb46a', intensity: 3.3, dir: [0.5, 0.5, 0.7] },
    hemi: { sky: '#a89ae0', ground: '#d89a6c', intensity: 0.95 },
    fog: { color: '#f2a67c', amount: 0.42 },
    exposure: 1.0,
    night: 0.35,
    wet: 0,
    rain: 0,
    ground: '#d8c6a6',
  },
  backdrop: paintDusk,
  build: buildSkyline,
  field,
  feature: (f, box, ctx) => (f.type === 'island' ? glorieta(f, box, ctx) : undefined),
  plain: { planter: false, hedge: false },
};
