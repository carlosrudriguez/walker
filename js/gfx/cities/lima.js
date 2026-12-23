/**
 * Lima on a misty evening: its light and air, the Puente de la Paz over the
 * avenue, and what lies on the playing field. The skyline behind the far pavement
 * lives in lima/skyline.js, the sky and the distant city in lima/horizon.js, and
 * the field in lima/avenue.js and lima/bridge.js.
 */
import { SHORE_Z } from './shared/front.js';
import { avenue } from './lima/avenue.js';
import { pazBridge } from './lima/bridge.js';
import { paintDusk } from './lima/horizon.js';
import { buildSkyline } from './lima/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 20,
  upright: { x: 0, width: 12 },
  localisedSigns: true,
  env: {
    skyTop: '#6f6988',
    skyBottom: '#cdc3c4',
    sun: { color: '#f2ddd2', intensity: 1.0, dir: [-0.35, 1, 0.5] },
    hemi: { sky: '#d0cade', ground: '#a69890', intensity: 1.35 },
    fog: { color: '#b9afb8', amount: 0.85 },
    exposure: 1.02,
    night: 0.6,
    wet: 0.4,
    rain: 0,
    ground: '#b5ab9c',
  },
  backdrop: paintDusk,
  build: buildSkyline,
  // The Puente de la Paz replaces the plain deck.
  feature: (f, box, ctx) => (f.type === 'deck' ? pazBridge(f, box, ctx) : undefined),
  field: avenue,
  // the ravine's own planting stands along the far pavement
  plain: { hedge: false },
};
