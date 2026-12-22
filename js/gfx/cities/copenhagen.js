/**
 * Copenhagen: a crisp Scandinavian morning on the harbour. This module holds its
 * light and joins the parts in copenhagen/: the skyline behind the far pavement
 * (skyline.js), the sky and the distance (horizon.js) and the chalk, bicycles
 * and leaves of the playing field (field.js).
 */
import { THREE, Bake } from '../kit.js';
import { SHORE_Z } from './shared/front.js';
import { fieldArt } from './copenhagen/field.js';
import { paintSky } from './copenhagen/horizon.js';
import { buildSkyline } from './copenhagen/skyline.js';

export default {
  front: true,
  wallZ: SHORE_Z,
  span: 20,
  localisedSigns: true,
  env: {
    skyTop: '#3c8ede',
    skyBottom: '#d9ecf8',
    sun: { color: '#fff8ea', intensity: 3.3, dir: [-0.62, 0.8, 0.55] },
    hemi: { sky: '#d2e6ff', ground: '#a59c8e', intensity: 1.05 },
    fog: { color: '#dcecf6', amount: 0.3 },
    exposure: 1.02,
    night: 0,
    wet: 0,
    rain: 0,
    ground: '#cbc4b5',
  },
  backdrop: paintSky,
  build: buildSkyline,

  // Rebuilt for every window shape.
  field(ctx) {
    const shared = !!ctx.bake;
    const b = ctx.bake || new Bake();
    fieldArt(ctx, b);
    const object = shared ? new THREE.Group() : b.build();
    object.name = 'copenhagen-field';
    return { object, update() {} };
  },
};
