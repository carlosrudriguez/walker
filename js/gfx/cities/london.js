/**
 * London: its drizzly afternoon light, the Thames with its three bridges and
 * the Abbey Road crossing in the playing field, and the skyline behind the far
 * pavement, which lives in london/skyline.js with the sky in london/sky.js.
 * Road paint follows the player's language; the shop signs stay in English.
 */
import { SHORE_Z } from './shared/front.js';
import { bridge } from './london/bridges.js';
import { field } from './london/field.js';
import { paintSky } from './london/sky.js';
import { buildSkyline } from './london/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 23.5,
  upright: { x: 1.2, width: 12 }, // from the Victoria Tower to Saint Paul’s
  localisedSigns: true,
  env: {
    skyTop: '#76879b',
    skyBottom: '#c3ccd3',
    sun: { color: '#eef1f6', intensity: 1.55, dir: [-0.5, 1, 0.55] },
    hemi: { sky: '#dbe5f1', ground: '#8f918d', intensity: 1.65 },
    fog: { color: '#b9c3cb', amount: 0.62 },
    exposure: 1.02,
    night: 0.3,
    wet: 0.85,
    rain: 0.5,
    ground: '#8d918f',
    water: '#5f7673',
  },
  backdrop: paintSky,
  feature: bridge,
  field,
  build: buildSkyline,
};
