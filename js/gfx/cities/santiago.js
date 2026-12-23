/**
 * Santiago de Chile on a crystal-clear winter morning after rain: its light, the
 * playing field with the two-way cycle track (santiago/field.js), and the skyline
 * behind the far pavement, which lives in santiago/skyline.js with the Andes and
 * the sky in santiago/horizon.js. The field carries signs in the player's language.
 */
import { SHORE_Z } from './shared/front.js';
import { fieldArt } from './santiago/field.js';
import { paintMorning } from './santiago/horizon.js';
import { buildSkyline } from './santiago/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 21,
  upright: { x: 0, width: 12 },
  localisedSigns: true,
  env: {
    skyTop: '#1b62c4',
    skyBottom: '#a8d3f3',
    sun: { color: '#fff5e2', intensity: 3.5, dir: [-0.62, 1, 0.5] },
    hemi: { sky: '#cfe2ff', ground: '#a3a39f', intensity: 0.95 },
    fog: { color: '#cfe3f3', amount: 0.1 },
    exposure: 1.02,
    night: 0,
    wet: 0.15,
    rain: 0,
    ground: '#d7d0c1',
  },
  backdrop: paintMorning,
  field: fieldArt,
  build: buildSkyline,
};
