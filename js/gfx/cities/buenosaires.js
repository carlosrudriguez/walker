/**
 * Buenos Aires: a bright late-spring afternoon with the jacarandas in bloom. In
 * the field the dock of Puerto Madero crosses the avenue, walled in brick and
 * granite, with the frigate Sarmiento and the Puente de la Mujer; it lives in
 * buenosaires/dock.js and mujer.js. The skyline behind the far pavement lives in
 * buenosaires/skyline.js and the sky in buenosaires/horizon.js.
 */
import { SHORE_Z } from './shared/front.js';
import { dock } from './buenosaires/dock.js';
import { paintSky } from './buenosaires/horizon.js';
import { puenteMujer } from './buenosaires/mujer.js';
import { buildSkyline } from './buenosaires/skyline.js';

export default {
  wallZ: SHORE_Z,
  span: 23.5,
  upright: { x: -0.6, width: 12.3 },
  env: {
    skyTop: '#3d96e4',
    skyBottom: '#c2e1f7',
    sun: { color: '#fff1d6', intensity: 3.2, dir: [-0.6, 1, 0.58] },
    hemi: { sky: '#d6e8ff', ground: '#b3a38c', intensity: 1.05 },
    fog: { color: '#cde5f6', amount: 0.3 },
    exposure: 1.0,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#ddd5c4',
    water: '#3b7d8c',
  },
  backdrop: paintSky,
  build: buildSkyline,
  field: dock,

  // The Puente de la Mujer, drawn into the shared field baker.
  feature(f, box, ctx) {
    if (f.id !== 'mujer') return undefined;
    puenteMujer(ctx.bake, box);
    return true;
  },
};
