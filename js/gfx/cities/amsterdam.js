/**
 * Amsterdam: its spring light, the timber bridges and houseboats of the canals
 * in the field, and the skyline behind the far pavement, which lives in
 * amsterdam/skyline.js with the sky in amsterdam/horizon.js.
 */
import { boats, crossing } from './shared/streets.js';
import { SHORE_Z } from './shared/front.js';
import { paintSky } from './amsterdam/horizon.js';
import { buildSkyline } from './amsterdam/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 20,
  upright: { x: 0.3, width: 11 },
  env: { skyTop: '#6cb1eb', skyBottom: '#ffedd1', water: '#287c88', ground: '#c7b5a5' },
  backdrop: paintSky,
  feature: crossing,
  field: boats,
  build: buildSkyline,
};
