/**
 * Rome: its evening light, the labyrinth of houses and the four piazzas of the
 * playing field, and the skyline behind the far pavement. The houses and squares
 * of the field live in rome/field-*.js, the skyline in rome/skyline.js and its
 * sky in rome/horizon.js.
 */
import { THREE } from '../kit.js';
import { SHORE_Z } from './shared/front.js';
import { cityBlocks } from './rome/field-blocks.js';
import { OPEN } from './rome/field-fountains.js';
import { WALLED } from './rome/field-squares.js';
import { fieldMats, fieldState } from './rome/field-textures.js';
import { paintSky } from './rome/horizon.js';
import { buildSkyline } from './rome/skyline.js';

const PIAZZAS = { ...WALLED, ...OPEN };

export default {
  wallZ: SHORE_Z,
  span: 20,
  upright: { x: -1.7, width: 13.2 }, // from the Colosseum to Saint Peter’s
  env: {
    skyTop: '#6c98d0',
    skyBottom: '#f7c8a0',
    sun: { color: '#ffd6a0', intensity: 3.3, dir: [-0.8, 0.6, 0.62] },
    hemi: { sky: '#cdd5f2', ground: '#b98f6e', intensity: 0.95 },
    fog: { color: '#f2c5a2', amount: 0.42 },
    exposure: 1.02,
    night: 0.2,
    wet: 0,
    rain: 0,
    ground: '#b9a88e',
  },

  backdrop: paintSky,
  build: buildSkyline,

  // ground.js leaves Rome's blocks and fountain cells to this file
  plain: { palazzo: false, fountain: false },

  // The monument of each piazza, baked with the rest of the field art. Nothing
  // is returned, so that ground.js still lays the inlaid oval in the paving.
  feature(f, box, ctx) {
    const make = f.type === 'piazza' && PIAZZAS[f.id];
    if (!make) return undefined;
    const K = fieldState(ctx);
    const cells = ctx.game.cells;
    // the Trevi's palace and Trinita dei Monti are built into the far wall behind
    let back = f.r0 === 1;
    for (let c = f.c0; c <= f.c1 && back; c++) back = cells[0][c].k === 'block' && cells[0][c].style === 'palazzo';
    if (back && (f.id === 'trevi' || f.id === 'spanish-steps')) for (let c = f.c0; c <= f.c1; c++) K.taken.add(c);
    else back = false;
    make(K, ctx.bake, f, box, back);
    return undefined;
  },

  // The town itself: every block cell of the labyrinth becomes houses.
  field(ctx) {
    const K = fieldState(ctx);
    cityBlocks(K);
    const M = fieldMats();
    const object = new THREE.Group();
    object.name = 'rome-field';
    object.add(K.solid.build());
    object.add(K.walls.build(M.walls));
    object.add(K.roofs.build(M.roofs));
    const water = K.water.build(M.water);
    water.castShadow = false;
    object.add(water);
    const map = M.water.map;
    return {
      object,
      update(t) {
        map.offset.set(t * 0.035, t * 0.05);
      },
    };
  },
};
