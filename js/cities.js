// The fifteen cities, easiest first. Each city lists the rows between the far
// pavement (the goal) and the near pavement (the start), top to bottom, and
// any features laid over them. See documentation/levels.md.
//
// Row helpers:
//   lane(dir, speed, types, gap, extra)  dir +1 moves right, -1 left; speed in cells per
//       second; types a weighted vehicle mix; gap the min and max cells between vehicles.
//       extra: BIKE or BUS (surface), wave(depth, period) for stop-and-go traffic,
//       TWO_WAY for a strip carrying traffic in both directions.
//   express(dir, speed, every)  a rare, very fast vehicle with a warning light.
//   safe(style)     no traffic: 'pave', 'grass', 'quay', 'rambla', 'malecon', ...
//   water(style)    cannot be walked on; cross it on a bridge feature.
//   barrier(style)  cannot be walked on; cross it at an island feature.
//
// Features (rows are indices into `rows`; `at` runs from -1, the left edge of the
// narrowest field, to +1, the right edge):
//   { type: 'bridge', id, rows: [a, b], at, width }   a way over water
//   { type: 'island', id, row, at, width }            a refuge in a barrier, monument in the middle
//   { type: 'zebra',  id, rows: [a, b], at, width }   traffic on these lanes stops for the walker
//   { type: 'deck',   id, rows: [a, b], at, width, bikes: { speed, gap } }
//                                                     a raised bridge with cyclists riding along it
//
// Right-hand traffic puts the left-moving lanes on the far side of each road;
// London does the opposite.

import { buildRome, ROME_ROWS } from './rome.js';

const lane = (dir, speed, types, gap, extra = {}) => ({ kind: 'lane', dir, speed, types, gap, ...extra });
const safe = (style = 'pave') => ({ kind: 'safe', style });
const water = (style = 'river') => ({ kind: 'water', style });
const barrier = (style = 'planter') => ({ kind: 'barrier', style });
const express = (dir, speed, every) => ({ kind: 'lane', dir, speed, express: { every } });
const BIKE = { surface: 'bike' };
const BUS = { surface: 'bus' };
const TWO_WAY = { twoWay: true };
const wave = (depth, period) => ({ wave: { depth, period } });

const CAR_COLORS = ['#d9534f', '#3b82c4', '#f2f2f2', '#2f3640', '#9aa5b1', '#3f9b6b', '#e8b53a', '#7d5ba6'];

const boulevard = (accent, taxi, bus, cycle = '#ba5348') => ({
  pave: '#d8cfc3', paveLine: '#b9ac9e', grass: '#79b15e', road: '#454650', plaza: '#e4d9cc',
  cars: CAR_COLORS, cycle,
  taxi: { body: taxi, roof: taxi, sign: '#ffda43' },
  bus: { body: bus, roof: '#f5eee2', stripe: accent },
  van: { body: '#f3ede2', roof: '#e8e5df', stripe: accent },
});
const tram = (speed, gap) => lane(1, speed, { tram: 1 }, gap, { surface: 'rail' });
const bridge = (id, start, at, width = 1) => ({ type: 'bridge', id, rows: [start, start + 1], at, width });

export const CITIES = [
  {
    id: 'copenhagen', name: 'Copenhagen', country: 'Denmark', seed: 101,
    tip: 'Bicycles rule here. They are slow, but they are everywhere.',
    treatName: 'Butter biscuit tin',
    treatNote: 'Crisp Danish butter biscuits, sold in a round blue tin.',
    stamp: '#c8102e',
    trafficSpeed: 0.95,
    time: 60, spots: 3,
    rows: [
      lane(-1, 1.4, { bike: 3, cargo: 1 }, [3.8, 6.3], BIKE),
      lane(1, 1.6, { bike: 3, cargo: 1 }, [3.8, 6.3], BIKE),
      safe('pave'),
      lane(-1, 1.9, { car: 5, bus: 1 }, [5.3, 7.8]),
      lane(1, 2.1, { car: 5, van: 1 }, [5.3, 7.8]),
      safe('grass'),
      lane(-1, 1.5, { bike: 3, cargo: 1 }, [3.8, 6.3], BIKE),
      lane(1, 1.7, { bike: 3, cargo: 1 }, [3.8, 6.3], BIKE),
      safe('pave'),
      safe('pave'),
    ],
    theme: {
      pave: '#cfc8ba', paveLine: '#b9b1a1', grass: '#79b05e', road: '#474b52', plaza: '#d9d1c0',
      cars: CAR_COLORS,
      taxi: { body: '#2f3640', roof: '#2f3640', sign: '#ffd84a' },
      bus: { body: '#f6c81f', roof: '#fbe07a', stripe: '#2f3640' },
      van: { body: '#f2f2f2', roof: '#e0e0e0', stripe: '#c8102e' },
    },
  },
  {
    id: 'geneve', name: 'Geneve', country: 'Switzerland', seed: 151,
    tip: 'Wait on the platform until the whole tram has passed.',
    treatName: 'Chocolate bar',
    treatNote: 'Milk chocolate was pioneered in 1875 on Lake Geneva.',
    stamp: '#d72e35', trafficSpeed: 0.9, time: 60, spots: 3,
    rows: [
      lane(-1, 2.1, { car: 4, taxi: 1 }, [4.3, 6.8]),
      lane(1, 2.3, { car: 4, van: 1 }, [4.2, 6.5]),
      safe(), safe(), tram(2.7, [8, 12]), safe(), safe(),
      lane(-1, 2.4, { car: 4, taxi: 1 }, [4.2, 6.3]),
      lane(1, 2.2, { car: 4, van: 1 }, [4.2, 6.6]),
      safe(),
    ],
    theme: { ...boulevard('#bd2728', '#f4edda', '#cf372e'), tram: '#c52c26' },
  },
  {
    id: 'paris', name: 'Paris', country: 'France', seed: 202,
    tip: 'The Seine cuts the city in two. Cross it on a bridge.',
    treatName: 'Croissant',
    treatNote: 'Flaky, buttery crescent pastry, a Paris breakfast classic.',
    stamp: '#0055a4',
    trafficSpeed: 0.85,
    time: 60, spots: 3,
    rows: [
      lane(-1, 2.3, { car: 4, taxi: 1 }, [3.6, 6]),
      lane(1, 2.5, { car: 4, moto: 2 }, [3.6, 6]),
      safe('quay'),
      water('river'),
      water('river'),
      safe('quay'),
      lane(-1, 2.7, { car: 3, taxi: 1, bus: 1 }, [3.6, 6]),
      lane(-1, 3.3, { moto: 3, car: 1 }, [4, 7]),
      lane(1, 2.4, { car: 4, van: 1 }, [3.6, 6]),
      safe('pave'),
      lane(1, 2.2, { car: 4, taxi: 1 }, [4, 6.5]),
    ],
    features: [
      { type: 'bridge', id: 'alexandre', rows: [3, 4], at: -0.72, width: 2 },
      { type: 'bridge', id: 'neuf', rows: [3, 4], at: 0, width: 2 },
      { type: 'bridge', id: 'arts', rows: [3, 4], at: 0.75, width: 1 },
    ],
    theme: {
      pave: '#d3ccc0', paveLine: '#bdb5a6', grass: '#7fae66', road: '#44474e', plaza: '#e0d8c8',
      cars: CAR_COLORS,
      taxi: { body: '#23272e', roof: '#23272e', sign: '#7dff8a' },
      bus: { body: '#f4f4f0', roof: '#dfe8e3', stripe: '#3aa88a' },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#ffd400' },
    },
  },
  {
    id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', seed: 252,
    tip: 'Follow the quay sideways to the next bridge. Watch for bikes on both banks.',
    treatName: 'Stroopwafel',
    treatNote: 'Thin waffles filled with caramel syrup, first made in Gouda.',
    stamp: '#dc5426', trafficSpeed: 0.85, time: 60, spots: 3,
    rows: [
      lane(-1, 2.9, { car: 1 }, [5, 7]), safe(),
      lane(-1, 2.65, { bike: 4, cargo: 1 }, [3, 5], BIKE),
      lane(1, 2.45, { bike: 1 }, [3, 5], BIKE),
      safe('quay'), water(), water(), safe('quay'), water(), water(), safe('quay'),
      lane(-1, 2.55, { bike: 1 }, [3, 5.3], BIKE),
      lane(1, 2.35, { bike: 4, cargo: 1 }, [3, 5], BIKE),
    ],
    features: [
      bridge('west', 5, -0.76), bridge('centre', 5, 0), bridge('east', 5, 0.76),
      bridge('keizers', 8, -0.38), bridge('heren', 8, 0.38),
    ],
    theme: boulevard('#b3412b', '#eaca48', '#eb763f'),
  },
  {
    id: 'london', name: 'London', country: 'United Kingdom', seed: 303,
    tip: 'They drive on the left. At Abbey Road, the cars stop for you.',
    treatName: 'Pint of beer',
    treatNote: 'Beer in British pubs comes by the pint: 568 ml.',
    stamp: '#012169', leftHand: true,
    trafficSpeed: 0.80,
    time: 55, spots: 3,
    rows: [
      lane(1, 2.2, { bus: 2, taxi: 1 }, [4, 6.5], BUS),
      lane(-1, 2.9, { car: 3, taxi: 2 }, [3.5, 6]),
      safe('embankment'),
      water('river'),
      water('river'),
      safe('embankment'),
      lane(1, 3.1, { car: 3, taxi: 1, van: 1 }, [3.5, 6]),
      lane(-1, 2.7, { car: 3, taxi: 2 }, [3.5, 5.6]),
      lane(-1, 3.4, { car: 2, moto: 2 }, [4, 6.5]),
      safe('pave'),
      lane(-1, 2.3, { bus: 1, taxi: 1, car: 1 }, [3.6, 6], BUS),
    ],
    features: [
      { type: 'bridge', id: 'westminster', rows: [3, 4], at: -0.72, width: 2 },
      { type: 'bridge', id: 'millennium', rows: [3, 4], at: 0, width: 1 },
      { type: 'bridge', id: 'tower', rows: [3, 4], at: 0.72, width: 2 },
      { type: 'zebra', id: 'abbey-road', rows: [6, 8], at: -0.9, width: 2 },
    ],
    theme: {
      pave: '#c5c3bf', paveLine: '#aeaca8', grass: '#6ea35a', road: '#3f4248', plaza: '#cfcbc3',
      cars: CAR_COLORS,
      taxi: { body: '#17191d', roof: '#17191d', sign: '#ffb52e' },
      bus: { body: '#d7261e', roof: '#f3f3f3', stripe: '#8f1410', double: true },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#d7261e' },
    },
  },
  {
    id: 'barcelona', name: 'Barcelona', country: 'Spain', seed: 404,
    tip: 'Catch your breath on La Rambla. Mopeds come in packs.',
    treatName: 'Paella',
    treatNote: 'Saffron rice cooked in a wide pan, from nearby Valencia.',
    stamp: '#da121a',
    trafficSpeed: 0.70,
    time: 55, spots: 3,
    rows: [
      lane(-1, 2.8, { car: 3, taxi: 2 }, [3.3, 5.6]),
      lane(-1, 3.8, { moto: 4 }, [3.2, 6]),
      lane(1, 3.0, { car: 3, taxi: 1, bus: 1 }, [3.3, 5.6]),
      safe('rambla'),
      safe('rambla'),
      lane(-1, 3.3, { car: 3, taxi: 2 }, [3.3, 5.6]),
      lane(1, 2.2, { bike: 2, moto: 1 }, [2.8, 4.6], BIKE),
      safe('pave'),
      lane(-1, 3.5, { car: 3, moto: 2, taxi: 1 }, [3.3, 5.6]),
      lane(1, 3.0, { car: 2, bus: 1, taxi: 1 }, [3.4, 5.6]),
      lane(1, 4.0, { moto: 3, car: 1 }, [3.6, 6.5]),
    ],
    theme: {
      pave: '#d8cdb8', paveLine: '#c2b69f', grass: '#8ab35f', road: '#474a50', plaza: '#e4d9c2',
      cars: CAR_COLORS,
      taxi: { body: '#1d1f23', roof: '#1d1f23', doors: '#f6c81f', sign: '#7dff8a' },
      bus: { body: '#d7261e', roof: '#f1eeee', stripe: '#ffffff' },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#f6c81f' },
    },
  },
  {
    id: 'berlin', name: 'Berlin', country: 'Germany', seed: 454,
    tip: 'The yellow tram has a long tail. Wait beside the tracks for a gap.',
    treatName: 'Pretzel',
    treatNote: 'A knot of bread with a glossy brown crust and coarse salt.',
    stamp: '#7841b0', trafficSpeed: 0.72, time: 50, spots: 4,
    rows: [
      lane(-1, 3.7, { car: 4, taxi: 1 }, [3, 5.3]),
      lane(1, 3.2, { car: 4, van: 1 }, [3, 5.2]),
      safe(), lane(1, 4.6, { longTram: 1 }, [8.4, 11.4], { surface: 'rail', minPeriod: 32 }), safe(),
      lane(-1, 3.9, { car: 4, taxi: 1 }, [3.2, 5], wave(0.45, 5)),
      lane(1, 3.5, { car: 4, taxi: 2 }, [3.1, 5.2]),
      safe(), lane(1, 3, { bike: 1 }, [2.8, 4.4], BIKE),
      safe(),
    ],
    theme: { ...boulevard('#fcbd18', '#ffeaba', '#f3be21', '#3973ae'), tram: '#ffbf0a' },
  },
  {
    id: 'buenosaires', name: 'Buenos Aires', country: 'Argentina', seed: 505,
    tip: 'There is one way over the dock: the Puente de la Mujer.',
    treatName: 'Choripán',
    treatNote: 'Grilled chorizo in crusty bread, with chimichurri sauce.',
    stamp: '#4a9ad4',
    trafficSpeed: 0.70,
    time: 50, spots: 4,
    // Puerto Madero's dock lies along the top of the field, right in front of
    // the dock district in the landmark band, with the Puente de la Mujer on the right.
    rows: [
      safe('quay'),
      water('dock'),
      water('dock'),
      safe('quay'),
      lane(-1, 3.27, { car: 3, taxi: 2 }, [2.95, 5.15]),
      lane(-1, 3.91, { car: 3, taxi: 1, moto: 1 }, [3.05, 5.45]),
      lane(-1, 3.05, { bus: 2, artic: 1 }, [3.85, 6.35], BUS),
      lane(1, 3.05, { bus: 2, artic: 1 }, [3.85, 6.35], BUS),
      safe('grass'),
      lane(1, 2.94, { car: 2, taxi: 2, truck: 1 }, [3.05, 5.15]),
      lane(1, 4.03, { car: 3, taxi: 1, moto: 1 }, [3.05, 5.45]),
      lane(1, 3.37, { car: 3, taxi: 2 }, [2.95, 5.15]),
    ],
    features: [
      { type: 'bridge', id: 'mujer', rows: [1, 2], at: 0.72, width: 2 },
    ],
    theme: {
      pave: '#d2cbbd', paveLine: '#bcb4a4', grass: '#74aa5c', road: '#45484e', plaza: '#ddd5c4',
      cars: CAR_COLORS,
      taxi: { body: '#17191d', roof: '#f6c81f', sign: '#ff5a4a' },
      bus: { body: '#2e6fb7', roof: '#dfe7ef', stripe: '#f6c81f' },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#4a9ad4' },
    },
  },
  {
    id: 'mexico', name: 'México City', country: 'México', seed: 606,
    tip: 'Cross Reforma at its roundabouts: the Diana, the Ángel or the Palma.',
    treatName: 'Tacos',
    treatNote: 'Corn tortillas folded round a filling. Try them al pastor.',
    stamp: '#006847',
    trafficSpeed: 0.65,
    time: 50, spots: 4,
    rows: [
      lane(-1, 3.67, { car: 2, taxi: 2, beetle: 1 }, [2.8, 5]),
      lane(-1, 2.98, { bike: 4, cargo: 1 }, [2.4, 4.4], BIKE),
      safe('grass'),
      lane(-1, 4.46, { car: 3, moto: 1, taxi: 1 }, [3, 5.2], wave(0.6, 5)),
      lane(-1, 3.32, { bus: 2, car: 1 }, [3.8, 6.3], BUS),
      barrier('planter'),
      lane(1, 3.89, { car: 2, taxi: 2, van: 1 }, [2.9, 5], wave(0.6, 4.2)),
      lane(1, 4.7, { car: 3, taxi: 2, moto: 1 }, [3.1, 5.4]),
      safe('grass'),
      lane(1, 2.98, { bike: 4, cargo: 1 }, [2.4, 4.4], BIKE),
      lane(1, 3.77, { taxi: 2, car: 2, truck: 1 }, [2.9, 5], wave(0.55, 4.6)),
    ],
    features: [
      { type: 'island', id: 'diana', row: 5, at: -0.72, width: 3, narrowWidth: 1 },
      { type: 'island', id: 'angel', row: 5, at: 0, width: 3, narrowWidth: 1 },
      { type: 'island', id: 'palma', row: 5, at: 0.72, width: 3, narrowWidth: 1 },
    ],
    theme: {
      pave: '#d4c9b6', paveLine: '#beb29d', grass: '#7aa955', road: '#46484d', plaza: '#e0d5c0',
      cars: CAR_COLORS,
      taxi: { body: '#f4f1f1', roof: '#f4f1f1', hood: '#e6398b', sign: '#ffe24a' },
      bus: { body: '#c8201e', roof: '#e9e4e4', stripe: '#ffffff' },
      van: { body: '#4a9a57', roof: '#cfd6cf', stripe: '#ffffff' },
      beetle: ['#3fa652', '#f4f1f1', '#e8b53a', '#d9534f'],
    },
  },
  {
    id: 'belgrade', name: 'Belgrade', country: 'Serbia', seed: 656,
    tip: 'Pick a bridge over the Sava and watch the traffic speed up on the far bank.',
    treatName: 'Ćevapi',
    treatNote: 'Small grilled minced-meat sausages, served in flatbread.',
    stamp: '#264e93', trafficSpeed: 0.65, time: 50, spots: 4,
    rows: [
      lane(-1, 4.6, { car: 4, taxi: 1 }, [2.8, 5], wave(0.58, 4)),
      lane(1, 4.1, { car: 4, van: 1 }, [2.9, 5.2]),
      safe('quay'), water(), water(), safe('quay'),
      lane(-1, 3.75, { bus: 2, car: 2 }, [3.1, 5.4]),
      lane(1, 4.4, { car: 4, taxi: 1 }, [2.9, 5]),
      safe(), lane(1, 4.65, { car: 4, taxi: 1 }, [2.8, 4.9], wave(0.45, 4)),
    ],
    features: [bridge('old', 3, -0.74), bridge('sava', 3, 0, 2), bridge('ada', 3, 0.74)],
    theme: boulevard('#f6eace', '#f7efe1', '#c6332c'),
  },
  {
    id: 'rome', name: 'Rome', country: 'Italy', seed: 707,
    tip: 'No street runs straight. Find your way to every piazza.',
    treatName: 'Carbonara pasta',
    treatNote: 'Pasta with egg, pecorino, guanciale and black pepper.',
    stamp: '#008c45',
    trafficSpeed: 0.60,
    time: 60, spots: 4,
    // Rome is not rows of lanes: js/rome.js lays out a labyrinth of winding
    // streets, alleys and piazzas over these blank rows.
    rows: Array.from({ length: ROME_ROWS }, () => safe('maze')),
    build: buildRome,
    theme: {
      pave: '#cfc3ad', paveLine: '#b7aa92', grass: '#7fa858', road: '#494a4e', plaza: '#dccfb6',
      cars: CAR_COLORS,
      taxi: { body: '#f4f4f4', roof: '#f4f4f4', sign: '#ffd84a' },
      bus: { body: '#b3262b', roof: '#e6e1e1', stripe: '#ffffff' },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#008c45' },
    },
  },
  {
    id: 'tbilisi', name: 'Tbilisi', country: 'Georgia', seed: 808,
    tip: 'A flashing light means something very fast is coming.',
    treatName: 'Khinkali',
    treatNote: 'Dumplings full of spiced meat and broth. Hold the knot.',
    stamp: '#da291c',
    trafficSpeed: 0.55,
    time: 45, spots: 4,
    rows: [
      lane(-1, 4.24, { car: 3, taxi: 2, van: 1 }, [2.9, 5]),
      lane(-1, 5.19, { car: 3, taxi: 1 }, [3, 5.2], wave(0.55, 4.4)),
      express(-1, 9.5, 4.6),
      lane(1, 4.47, { van: 2, car: 2, bus: 1 }, [3, 5]),
      safe('pave'),
      lane(-1, 4.72, { car: 3, taxi: 2 }, [2.9, 5]),
      lane(-1, 3.89, { bus: 1, van: 2, truck: 1 }, [3, 5]),
      lane(1, 5.43, { car: 3, moto: 1, taxi: 1 }, [3, 5.3], wave(0.55, 5)),
      lane(1, 4.37, { car: 2, van: 2, taxi: 1 }, [2.9, 5]),
      safe('pave'),
    ],
    theme: {
      pave: '#cdc4b4', paveLine: '#b6ad9b', grass: '#78a55a', road: '#44464c', plaza: '#d9cfbc',
      cars: CAR_COLORS,
      taxi: { body: '#f4f4f4', roof: '#f4f4f4', sign: '#ffd84a' },
      bus: { body: '#4aa84f', roof: '#dfe9df', stripe: '#ffffff' },
      van: { body: '#f2c21a', roof: '#f7dc74', stripe: '#2f3640' },
    },
  },
  {
    id: 'rio', name: 'Rio de Janeiro', country: 'Brazil', seed: 858,
    tip: 'Rest on the wave mosaic between crossings. Scooters race along the beach.',
    treatName: 'Brigadeiro',
    treatNote: 'A sweet of condensed milk and cocoa, rolled in sprinkles.',
    stamp: '#068072', trafficSpeed: 0.55, time: 45, spots: 4,
    rows: [
      lane(-1, 4.9, { car: 3, taxi: 2 }, [2.8, 5]),
      lane(1, 5.3, { car: 3, taxi: 1 }, [2.95, 5], wave(0.5, 4.3)),
      safe('copacabana'), safe('copacabana'),
      lane(-1, 4.25, { bus: 2, moto: 3 }, [3, 5.1]),
      lane(1, 4.9, { car: 4, bus: 1 }, [2.9, 5.3]),
      lane(1, 5.7, { moto: 4, car: 1 }, [3.2, 5.2], wave(0.55, 4.7)),
      safe(), lane(-1, 4.2, { bike: 1 }, [2.7, 4.6], BIKE), safe('copacabana'),
    ],
    theme: boulevard('#1866b6', '#f8c32b', '#fff8eb'),
  },
  {
    id: 'santiago', name: 'Santiago', country: 'Chile', seed: 909,
    tip: 'The cycle track runs both ways, and fast. Look both ways.',
    treatName: 'Wine bottle',
    treatNote: 'Red wine from the valleys near Santiago, often Carménère.',
    stamp: '#0039a6',
    trafficSpeed: 0.55,
    time: 45, spots: 4,
    rows: [
      lane(-1, 3.95, { car: 3, taxi: 2 }, [2.8, 4.9]),
      lane(-1, 4.99, { car: 3, moto: 1 }, [3, 5.3]),
      lane(-1, 3.33, { bus: 2, artic: 1 }, [3.7, 5.9], BUS),
      lane(1, 4.37, { car: 2, taxi: 2, van: 1 }, [2.9, 5], wave(0.55, 4.6)),
      safe('grass'),
      lane(1, 6.44, { bike: 1 }, [6.4, 9.9], { ...BIKE, ...TWO_WAY }),
      safe('pave'),
      lane(-1, 4.57, { car: 3, taxi: 1, truck: 1 }, [2.9, 5]),
      express(-1, 9.5, 5),
      lane(1, 3.53, { bus: 2, car: 1 }, [3.5, 5.5], BUS),
      lane(1, 5.1, { car: 3, taxi: 2, moto: 1 }, [3, 5.3]),
    ],
    theme: {
      pave: '#cfc8bb', paveLine: '#b8b1a2', grass: '#7ba75a', road: '#44474d', plaza: '#dbd3c3',
      cars: CAR_COLORS,
      taxi: { body: '#17191d', roof: '#f6c81f', sign: '#ffffff' },
      bus: { body: '#d7261e', roof: '#f1eeee', stripe: '#ffffff' },
      van: { body: '#f2f2f2', roof: '#dddddd', stripe: '#0039a6' },
    },
  },
  {
    id: 'lima', name: 'Lima', country: 'Perú', seed: 1010,
    tip: 'Through the traffic, or over the Puente de la Paz? Mind the bikes.',
    treatName: 'Ceviche',
    treatNote: 'Raw fish cured in lime juice with chilli and red onion.',
    stamp: '#d91023',
    trafficSpeed: 0.50,
    time: 45, spots: 4,
    rows: [
      safe('malecon'),
      lane(-1, 4.5, { van: 2, car: 2, taxi: 2, mototaxi: 1 }, [2.7, 4.7], wave(0.55, 4.2)),
      lane(-1, 5.62, { car: 3, taxi: 2, moto: 1 }, [2.9, 5.1]),
      lane(-1, 3.82, { artic: 1, bus: 2 }, [3.5, 5.6], BUS),
      express(1, 10, 4.6),
      lane(1, 4.94, { van: 3, mototaxi: 2, taxi: 1 }, [2.7, 4.7], wave(0.55, 5)),
      lane(-1, 5.17, { car: 2, taxi: 2, van: 2 }, [2.8, 4.8], wave(0.5, 3.8)),
      lane(-1, 4.05, { mototaxi: 3, van: 1, truck: 1 }, [2.6, 4.6]),
      lane(1, 5.85, { car: 3, taxi: 2, moto: 1 }, [3, 5.2]),
      lane(1, 4.6, { van: 2, taxi: 2, mototaxi: 2 }, [2.7, 4.7], wave(0.55, 4.4)),
    ],
    features: [
      { type: 'deck', id: 'paz', rows: [1, 9], at: 0.8, width: 2, bikes: { speed: 6, gap: [3.2, 5.5] } },
    ],
    theme: {
      pave: '#cbc4b6', paveLine: '#b4ad9d', grass: '#7fa35c', road: '#46474b', plaza: '#d8cfbd',
      cars: CAR_COLORS,
      taxi: { body: '#f2c21a', roof: '#f2c21a', sign: '#ffffff' },
      bus: { body: '#8d98a3', roof: '#d9dee3', stripe: '#d91023' },
      van: { body: '#f4f4f4', roof: '#e2e2e2', stripe: '#2e9e5b' },
    },
  },
];

CITIES.forEach((c, i) => {
  c.index = i;
});
