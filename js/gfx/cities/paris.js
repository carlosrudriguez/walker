/**
 * Paris at the golden hour: its light, the Seine with its three bridges and
 * boats in the field, and the skyline behind the far pavement. The bridges live
 * in paris/bridges.js, the river in paris/river.js, the skyline in
 * paris/skyline.js and the sky in paris/horizon.js.
 */
import { SHORE_Z } from './shared/front.js';
import { feature } from './paris/bridges.js';
import { paintSky } from './paris/horizon.js';
import { field } from './paris/river.js';
import { buildSkyline } from './paris/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 22,
  upright: { x: 2.75, width: 12.8 }, // from the Arc de Triomphe to the Moulin Rouge and the Sacré-Cœur
  env: {
    skyTop: '#7ea2d4',
    skyBottom: '#ffd3a8',
    sun: { color: '#ffc68c', intensity: 3.5, dir: [0.62, 0.62, 0.6] },
    hemi: { sky: '#cdd8f4', ground: '#c9a082', intensity: 0.95 },
    fog: { color: '#f8d2b0', amount: 0.4 },
    exposure: 1.0,
    night: 0.15,
    wet: 0,
    rain: 0,
    ground: '#dccdb1',
    water: '#4e8087',
  },
  backdrop: paintSky,
  feature,
  field,
  build: buildSkyline,
};
