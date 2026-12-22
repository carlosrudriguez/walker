/**
 * Where the cyclists of the Puente de la Paz go. The stage lets them ride on past
 * the far kerb, which in the front view would carry them through the air above the
 * skyline. Here they follow a red path that bends into the ravine of ./ravine.js and
 * passes out of sight behind a planted bank. The bridge moves with the window, so
 * escort() has the ravine built to fit it before the first frame, and then leads the
 * riders along the path in both directions.
 */
import { THREE, Bake } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { mix } from '../shared/shapes.js';
import { grade, hideBacks } from '../shared/front.js';
import { clear, lerp, lightMesh, smooth, veil } from './forms.js';
import { Growth } from './flora.js';
import { ravine } from './ravine.js';
import { fine, gather, skim } from './skim.js';

const MIDDLE = 6.5, // of the field and of the skyline
  EAST = 2.42, // as far as the path can bend in before it reaches Barranco
  LANE = 0.21, // half a lane of the path, narrower than on the bridge
  STRAIGHT = 0.3, // from the pavement to the bend
  BEND = 0.75, // its radius
  PACE = 1.06, // along the path, for every unit the stage moves a rider on
  LAST = 3.5; // the bank hides rider and headlight from here on

// The place `s` along lane `side` (-1 or 1) of the path from a bridge in the middle of
// `cx`; the lane begins at `from`. Returns [x, z].
function course(cx, side, from, s) {
  const r = BEND + side * LANE,
    turn = Math.min(Math.PI / 2, Math.max(0, (s - STRAIGHT) / BEND)),
    on = Math.max(0, s - STRAIGHT - (BEND * Math.PI) / 2),
    x = cx - BEND + r * Math.cos(turn) - on,
    z = -Math.min(s, STRAIGHT) - r * Math.sin(turn);
  return [x + (from - cx - side * LANE) * (1 - smooth(s / 1.1)), z];
}
const heading = (...way) => {
  const [a, c] = [-0.03, 0.03].map((d) => course(...way.slice(0, 3), Math.max(0, way[3] + d)));
  return [c[0] - a[0], c[1] - a[1]];
};

// The red path with its white lines.
function pave(p, cx, side, from, size) {
  const [red, white] = ['#c4503e', '#fbf2e2'].map((c) => mix(c, c, 0)),
    steps = 26;
  let last;
  for (let i = 0; i <= steps; i++) {
    const s = (i / steps) * LAST,
      [x, z] = course(cx, side, from, s),
      [dx, dz] = heading(cx, side, from, s),
      long = Math.hypot(dx, dz),
      half = lerp(0.23 / size, LANE, smooth(s / 0.9)),
      at = (u, y) => [x - (dz / long) * u, y, z + (dx / long) * u],
      row = [at(-half, 0.032), at(half, 0.032), at(-half - 0.012, 0.035), at(-half + 0.012, 0.035), at(half - 0.012, 0.035), at(half + 0.012, 0.035)];
    if (last) for (const [j, tone] of [[0, red], [2, white], [4, white]]) p.quad(last[j], last[j + 1], row[j + 1], row[j], tone, tone, [x, -20, z]);
    last = row;
  }
}

// Build the ravine for a bridge with its lanes at `lanes` in the frame of the skyline,
// and return where the path bends in.
function settle(skyline, lanes, size) {
  const cx = Math.min(EAST, (lanes[0] + lanes[1]) / 2),
    key = [...lanes, size].join(),
    old = skyline.getObjectByName('lima-ravine');
  if (old?.userData.key === key) return cx;
  const halos = skyline.getObjectByName('lima-halos').material;
  old?.removeFromParent();
  old?.traverse((part) => {
    part.geometry?.dispose();
    if (part.material && part.material !== halos) part.material.dispose();
  });
  // small plants cast no shadow: it would cost more than it shows
  const b = new Bake(),
    low = new Bake(),
    p = new Growth();
  ravine(b, p, cx);
  lanes.forEach((from, i) => pave(p, cx, i * 2 - 1, from, size));
  fine(low, (f) => p.into(f));
  for (const part of [b, low]) veil(part, (z) => 0.5 * smooth((-z - 5.5) / 13));
  const light = lightMesh([b], halos);
  for (const part of [b, low]) skim(part, 0.00045);
  gather([b]);
  const object = b.build();
  object.add(...low.build({ castShadow: false }).children);
  clear(object);
  object.children.forEach(hideBacks);
  grade(object);
  object.add(light);
  Object.assign(object, { name: 'lima-ravine', userData: { key } });
  skyline.add(object);
  // the fishing boats keep to the open water beside it
  for (const boat of skyline.getObjectsByProperty('name', 'fishing-boat')) boat.position.x = boat.userData.x + Math.min(0, cx + 1) * 0.9;
  return cx;
}

/**
 * `field` is a child of the world the riders live in, `lanes` the x of the two lanes
 * of the bridge. Returns the function to call every frame, after the stage has moved
 * the traffic.
 */
export function escort(field, lanes) {
  const at = new THREE.Vector3();
  let ways;
  return () => {
    const world = field.parent,
      skyline = world?.parent?.getObjectByName('lima-band');
    if (!skyline) return;
    const band = skyline.parent,
      size = band.scale.x,
      along = (u) => MIDDLE + (u - MIDDLE) / size;
    if (!ways) {
      const from = lanes.map(along),
        cx = settle(skyline, from, size);
      ways = from.map((x, i) => [cx, i * 2 - 1, x]);
    }
    for (const rider of world.children) {
      if (rider.userData.tx === undefined || Math.abs(rider.userData.tx) > 0.5) continue;
      const s = (-rider.position.z / size) * PACE,
        way = ways[Math.abs(rider.position.x - lanes[0]) < 0.5 ? 0 : 1],
        out = -Math.sign(rider.userData.tz), // 1 towards the ravine
        [dx, dz] = s > 0 ? heading(...way, s) : [0, -1];
      rider.rotation.set(0, Math.atan2(-dz * out, dx * out), 0);
      rider.scale.setScalar(1);
      if (s <= 0) continue;
      if (s > LAST) rider.visible = false;
      const [x, z] = course(...way, s);
      rider.scale.setScalar(lerp(1, 0.88 * size, smooth(s / 0.9)));
      rider.position.copy(band.localToWorld(at.set(x, PAVE_H + 0.03 * smooth(s / 0.2), z)));
      rider.quaternion.premultiply(band.quaternion);
    }
  };
}
