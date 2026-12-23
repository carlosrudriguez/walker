/**
 * Geneva: its light, its tram tracks in the field, and the lakeside skyline.
 * The skyline behind the far pavement lives in geneve/skyline.js and the
 * painted Alps in geneve/lake.js. Shares street helpers with the other cities.
 */
import { tracks } from './shared/streets.js';
import { SHORE_Z } from './shared/front.js';
import { buildSkyline } from './geneve/skyline.js';
import { paintAlps } from './geneve/lake.js';

export default {
  wallZ: SHORE_Z,
  span: 27,
  upright: { x: 1.95, width: 13.2 }, // from the cathedral to the Jet d’Eau
  env: { skyTop: '#5cabe5', skyBottom: '#f1f7ff', ground: '#d3c9b7' },
  backdrop: paintAlps,
  field: tracks,
  build: buildSkyline,
};
