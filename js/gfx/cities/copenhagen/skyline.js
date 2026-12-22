/**
 * Copenhagen from the harbour, put together: City Hall and its square, Tivoli
 * with its rides, Slotsholmen, the line from the Opera through Amalienborg to
 * the Marble Church, Our Saviour's, Nyhavn, the Round Tower and Rosenborg, and
 * the Sound with its turbines. This file only says where things stand, on the
 * heights of ./land.js, and what moves; each subject has a file of its own.
 */
import { THREE, Bake, mulberry } from '../../kit.js';
import { PAVE_H } from '../../ground.js';
import { farTree, FRESH, MID } from '../shared/plants.js';
import { grade, hideBacks, SHORE_Z } from '../shared/front.js';
import { peel } from '../shared/skins.js';
import { fine } from './parts.js';
import { cityHall } from './cityhall.js';
import { citySquare } from './square.js';
import { nimb } from './nimb.js';
import { pagoda } from './pagoda.js';
import { gate, nameBoard, POLE } from './gate.js';
import { coasterTrain, mountain } from './coaster.js';
import { balloonWheel, flyerCarriage, flyerMast, wheelFrame } from './rides.js';
import { dragonBoat, FLOOR, grounds, UPPER } from './tivoli.js';
import { diamond } from './diamond.js';
import { christiansborg } from './christiansborg.js';
import { borsen } from './borsen.js';
import { opera } from './opera.js';
import { amaliehaven, palace, sentry, square } from './amalienborg.js';
import { equestrian } from './equestrian.js';
import { marbleChurch } from './marblechurch.js';
import { saviour } from './saviour.js';
import { mermaid } from './mermaid.js';
import { nyhavn, ROW } from './nyhavn.js';
import { roundTower } from './roundtower.js';
import { garden, rosenborg } from './rosenborg.js';
import { boulevard } from './boulevard.js';
import { church, street } from './town.js';
import { ground, land, SIZE, TOP } from './land.js';
import { buoy, pier, turbines } from './pier.js';
import { dinghy, ship } from './ships.js';
import { harbourBus, tourBoat } from './ferries.js';
import { harbour, LAKE, MIRROR } from './water.js';
import { Flags } from './flags.js';
import { bicycle, folk, gulls, perched, swan } from './folk.js';
import { farCity } from './horizon.js';

const AXIS = 8.8, // x of the Opera, Amalienborg and the Marble Church
  NYHAVN = { x: 12.75, z: -5.3, s: 0.7 };

/** City Hall and Tivoli, west of the harbour. Returns what turns. */
function westBank(b, flags, rand) {
  b.sub({ at: [-9.6, 0.02, -4.9], scale: 0.84 }, cityHall);
  b.sub({ at: [-9.6, 0, -4.0] }, (p) => citySquare(p, 4.4, 3.0, flags, [-9.6, 0, -4.0], rand));
  boulevard(b, rand);
  grounds(b, rand);
  b.sub({ at: [-5.45, UPPER, -5.95] }, mountain);
  b.sub({ at: [-3.35, UPPER, -8.1], scale: 1.45 }, wheelFrame);
  b.sub({ at: [-2.05, UPPER, -5.35] }, nimb);
  b.sub({ at: [0.35, FLOOR, -4.25], scale: 0.92 }, pagoda);
  b.sub({ at: [1.65, UPPER, -6.7] }, flyerMast);
  b.sub({ at: [1.72, 0, -1.3] }, gate);
  flags.add([1.73, POLE - 0.02, -1.3], 0.4, 0.29, { phase: 1 });
  const turning = [[coasterTrain(), [-5.45, UPPER, -5.95], 1], [balloonWheel(), [-3.35, UPPER, -8.1], 1.45], [flyerCarriage(), [1.65, UPPER, -6.7], 1]];
  return turning.map(([ride, at, s]) => {
    const group = new THREE.Group();
    group.add(ride.object);
    group.position.set(...at);
    group.scale.setScalar(s);
    return { object: group, update: ride.update };
  });
}

/** The castle island and the line of sight from the Opera to the church. */
function middle(b, flags, rand) {
  b.sub({ at: [4.2, TOP, -4.95] }, diamond);
  b.sub({ at: [4.1, ground(4, -10.4), -10.4] }, christiansborg);
  b.sub({ at: [6.25, ground(6, -6.35), -6.35], rot: [0, -0.7, 0], scale: 1.04 }, borsen);
  b.sub({ at: [6.08, TOP, -5.3] }, (p) => amaliehaven(p, rand));
  b.sub({ at: [AXIS, 0, -1.55] }, (p) => opera(p, rand));
  const y = ground(AXIS, -7.4);
  b.sub({ at: [AXIS, y, -7.5] }, (p) => square(p, 1.55, 0.62));
  for (const e of [-1, 1]) {
    b.sub({ at: [AXIS + e * 1.78, y - 0.02, -6.9], rot: [0, -e * 0.8, 0], scale: 0.86 }, palace);
    b.sub({ at: [AXIS + e * 1.12, y + 0.03, -8.75], rot: [0, -e * 0.35, 0], scale: 0.86 }, palace);
    sentry(b, AXIS + e * 0.62, -7.0, 0);
  }
  b.sub({ at: [AXIS, y + 0.01, -7.35] }, equestrian);
  flags.add([AXIS + 1.13, y + 1.62, -8.9], 0.34, 0.25, { phase: 2.2 });
  b.sub({ at: [AXIS, ground(AXIS, -10.9), -10.9] }, marbleChurch);
  b.sub({ at: [11.85, TOP, -5.55] }, saviour);
  for (let i = 0; i < 12; i++) folk(b, AXIS + (rand() - 0.5) * 2, y + 0.02, -6.95 - rand() * 1.1, rand);
  for (let i = 0; i < 9; i++) folk(b, 3.1 + rand() * 3.4, TOP + 0.01, -4.98 - rand() * 0.12, rand);
}

function eastBank(b, flags, rand) {
  const { x, z, s } = NYHAVN;
  b.sub({ at: [x, TOP, z], scale: s }, (p) => nyhavn(p, rand));
  b.sub({ at: [13.9, ground(14, -8.6), -8.6] }, roundTower);
  const y = ground(20.75, -7.6);
  b.sub({ at: [20.75, y, -7.8] }, rosenborg);
  b.sub({ at: [20.75, TOP + 0.02, -5.95] }, (p) => garden(p, 2.9, 0.72, rand));
  for (let i = 0; i < 26; i++) folk(b, 12.9 + rand() * 9.2, TOP + 0.01, -4.95 - rand() * 0.16, rand);
  for (let i = 0; i < 7; i++) bicycle(b, 19.45 + i * 0.15, TOP + 0.01, -5.35, ['#20242a', '#c5283a', '#2f6fb0', '#e9e2d0'][(i * 3) % 4], 0.6);
  // the tall flag at the head of the quay
  b.sub({ at: [22.0, TOP, -5.05] }, (p) => flagstaff(p, 1.95));
  flags.add([22.015, TOP + 1.93, -5.05], 0.66, 0.49, { phase: 3 });
}

function flagstaff(b, h) {
  b.add(new THREE.CylinderGeometry(0.012, 0.024, h, 7).translate(0, h / 2, 0), '#e8e0d0', { to: '#ffffff' });
  b.add(new THREE.SphereGeometry(0.032, 8, 6), '#d69a1e', { at: [0, h + 0.02, 0], to: '#ffe07a' });
}

/** Ordinary streets, their churches, and trees between them. */
function town(b, rand) {
  street(b, -22.5, -12.3, -4.6, 11, { near: true, tall: 1.35 });
  street(b, -24, -11.6, -7.6, 12, { tall: 1.3 });
  street(b, -8.0, -7.4, -7.9, 19, { tall: 1.25 });
  street(b, -26, 2.6, -10.6, 13, { tall: 1.2 });
  street(b, -28, 24, -14.6, 14, { tall: 1.2 });
  street(b, 0.2, 1.5, -8.4, 15, { tall: 1.2 });
  street(b, 6.7, 7.5, -9.2, 21, { tall: 1.2 });
  street(b, 10.3, 13.1, -8.7, 16, { tall: 1.3 });
  street(b, 14.9, 19.2, -7.6, 17, { tall: 1.25 });
  street(b, 12.2, 22.3, -11.2, 18, { tall: 1.3 });
  church(b, -14.4, -9.4, 2.1, 1.7);
  church(b, -0.9, -12.2, 2.1, 1.9);
  church(b, 17.4, -9.6, 1.7, 1.8);
  church(b, 10.75, -13.2, 1.5, 1.7, { stone: true });
  for (const [x, z, s] of [[-12.0, -4.2, 0.95], [-7.45, -4.4, 1.0], [-7.6, -5.4, 1.1], [2.9, -7.6, 1.1], [2.6, -9.2, 1.1], [6.0, -9.6, 1.2], [6.85, -8.3, 1.05], [7.1, -11.2, 1.2], [10.6, -10.9, 1.25], [11.0, -8.0, 0.9], [10.75, -5.5, 0.8], [6.6, -5.35, 0.75], [19.35, -5.75, 0.85], [19.2, -6.9, 1.05], [22.1, -6.6, 1.0], [22.1, -8.4, 1.1], [18.9, -9.0, 1.1], [12.9, -9.6, 1.1], [16.2, -9.4, 1.1], [-16.2, -4.2, 0.9], [-19.4, -4.2, 0.95], [-6.6, -9.2, 1.2], [-1.0, -9.7, 1.3], [5.7, -12.4, 1.3], [12.5, -12.4, 1.2], [15.4, -10.4, 1.2], [20.0, -12.6, 1.3], [21.7, -10.2, 1.3], [-11.0, -9.6, 1.3], [-17.6, -9.3, 1.3], [-21.0, -9.4, 1.3]]) farTree(b, x, ground(x, z), z, s, rand, rand() < 0.6 ? FRESH : MID);
}

const SHIPS = [
  { x: 14.3, L: 1.95, B: 0.46, s: 0.95, hull: '#23272d', strake: '#f1ead8', sail: '#a4553c', masts: [{ x: 0.3, h: 1.95, boom: 0.95 }, { x: -0.52, h: 1.45, boom: 0.5, pennant: '#f0bd3e' }], cabins: [{ x: -0.2, l: 0.34, h: 0.1 }], hatch: 0.6, bunting: true },
  { x: 17.45, L: 1.8, B: 0.46, s: 0.95, hull: '#27503f', strake: '#f0bd3e', sail: '#efe6d0', masts: [{ x: 0.28, h: 1.8, boom: 0.85 }, { x: -0.5, h: 1.35, boom: 0.45 }], cabins: [{ x: -0.17, l: 0.3, h: 0.1 }], hatch: 0.54, cabin: '#e2c79a' },
];

/** Everything that floats, as { group, y, phase, heel, sway }. */
function fleet(flags) {
  const list = [];
  const launch = ({ group, flagAt }, [x, y, z], { turn = 0, phase, heel = 0, size = 1, flag }) => {
    group.position.set(x, y, z);
    group.rotation.y = turn;
    if (size !== 1) group.scale.setScalar(size);
    if (flag) flags.add(flagAt.map((v) => v * size), flag, flag * 0.73, { boat: group, phase });
    list.push({ group, y, phase, heel });
  };
  SHIPS.forEach((o, i) => launch(ship(o), [o.x, 0.012, -4.42], { phase: 0.3 + i * 3.3, flag: 0.32 }));
  launch(tourBoat(), [15.6, 0.012, -2.3], { turn: 0.06, phase: 1.1, flag: 0.2 });
  launch(harbourBus(), [4.35, 0.012, -3.1], { turn: 0.05, phase: 2.6 });
  launch(dinghy(), [20.6, 0.012, -2.2], { turn: 0.5, phase: 2.2, heel: 0.16, size: 1.15 });
  launch(dragonBoat(), [LAKE.x + 0.35, LAKE.y, LAKE.z + 0.2], { turn: 0.18, phase: 4, size: 1.05 });
  return list;
}

export function buildSkyline() {
  const object = new THREE.Group(),
    city = new THREE.Group(),
    b = new Bake(),
    rand = mulberry(1167),
    flags = new Flags();
  object.name = 'copenhagen-skyline';
  object.position.y = PAVE_H;
  city.scale.setScalar(SIZE);
  city.position.x = 6.5 * (1 - SIZE);
  land(b);
  const rides = westBank(b, flags, rand);
  middle(b, flags, rand);
  eastBank(b, flags, rand);
  town(b, rand);
  pier(b);
  const wind = turbines(b);
  b.sub({ at: [12.05, 0, -1.62], rot: [0, 0.1, 0], scale: 1.15 }, mermaid);
  perched(b, 12.7, 0.19, -1.45, 0.9);
  perched(b, 11.55, 0.35, -0.63, -0.5);
  for (const [x, z, c] of [[19.0, -1.5, '#c5283a'], [22.9, -4.4, '#2f8f55'], [6.1, -1.5, '#2f8f55'], [23.6, -2.2, '#c5283a']]) buoy(b, x, 0.012, z, c, 1.15);

  for (const [x, z, a] of [[13.55, -1.5, 0.15], [13.95, -1.75, -0.2], [18.1, -3.3, 2.9]]) swan(b, x, 0.012, z, a);
  for (const [x, z] of [[-1.9, -2.55], [-0.35, -2.75]]) swan(b, x, LAKE.y, z, 0.3, 0.8);
  const models = [...peel(b), ...fine(b), ...b.build().children];
  models.forEach(hideBacks);
  const afloat = fleet(flags),
    birds = gulls(),
    reach = (o) => [o.x, -4.25, o.L * o.s, o.hull, 1.1],
    fronts = [],
    { x, s } = NYHAVN;
  ROW.reduce((u, o) => (fronts.push([x + u * s, x + (u + o.w) * s, o.wall || '#c98a3c', 3.1, 1.5]), u + o.w), 0);
  const water = harbour([...MIRROR, ...fronts], [...SHIPS.map(reach), [AXIS, -1.5, 4.3, '#cdbb90', 0.7], [4.35, -2.95, 1.5, '#d8a418', 0.7], [15.6, -2.15, 1.75, '#dfe6e6', 0.5]]);
  const board = nameBoard();
  board.position.x += 1.72;
  board.position.z -= 1.3;
  city.add(...models, board, flags.build(), wind.object, birds.object, ...water.objects, ...rides.map((r) => r.object), ...afloat.map((v) => v.group));
  object.add(city, ...farCity(SHORE_Z + 0.02));
  grade(object, [0.98, 0.95, 0.9]);

  const moving = [water, wind, birds, ...rides];
  return {
    object,
    update(t) {
      for (const m of moving) m.update(t);
      for (const { group, y, phase, heel } of afloat) {
        group.position.y = y + Math.sin(t * 1.15 + phase) * 0.011;
        group.rotation.x = heel + Math.sin(t * 0.9 + phase * 1.7) * 0.022;
        group.rotation.z = Math.sin(t * 0.7 + phase) * 0.007;
      }
      flags.update(t);
    },
  };
}
