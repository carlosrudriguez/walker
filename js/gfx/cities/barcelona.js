/**
 * Barcelona: its Mediterranean midday light, La Rambla through the playing field
 * (barcelona/field.js) and the skyline behind the far pavement, which lives in
 * barcelona/skyline.js with its sky in barcelona/hills.js. `localisedSigns` has
 * the stage rebuild the field when the player changes the language.
 */
import { SHORE_Z } from './shared/front.js';
import { buildField } from './barcelona/field.js';
import { paintSky } from './barcelona/hills.js';
import { buildSkyline } from './barcelona/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 20,
  upright: { x: 0.5, width: 12 },
  localisedSigns: true,
  env: {
    skyTop: '#2478d6',
    skyBottom: '#bfe3f6',
    sun: { color: '#fff5dc', intensity: 3.5, dir: [-0.55, 1.3, 0.42] },
    hemi: { sky: '#cfe6ff', ground: '#d6bd92', intensity: 1.05 },
    fog: { color: '#cfe8f5', amount: 0.22 },
    exposure: 1.04,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#e9dabb',
  },
  backdrop: paintSky,
  build: buildSkyline,
  field: buildField,
};
