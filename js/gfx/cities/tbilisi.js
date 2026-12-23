/**
 * Tbilisi: its dusk light. The skyline behind the far pavement lives in
 * tbilisi/skyline.js, the painted sky in tbilisi/dusk.js, and the lamplight,
 * leaves and inlaid crosses of the playing field in tbilisi/field.js.
 */
import { SHORE_Z } from './shared/front.js';
import { paintDusk } from './tbilisi/dusk.js';
import { field } from './tbilisi/field.js';
import { buildSkyline } from './tbilisi/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 29,
  upright: { x: 1.3, width: 12 }, // from Freedom Square to the Bridge of Peace
  env: {
    skyTop: '#1b2152',
    skyBottom: '#f09a6c',
    sun: { color: '#c3b4f2', intensity: 1.7, dir: [-0.5, 0.85, 0.62] },
    hemi: { sky: '#8c9cf0', ground: '#7a5a66', intensity: 1.5 },
    fog: { color: '#473f70', amount: 0.2 },
    exposure: 1.3,
    night: 0.75,
    wet: 0,
    rain: 0,
  },
  backdrop: paintDusk,
  field,
  build: buildSkyline,
};
