// The ten cities, easiest first. Each city lists the rows between the far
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

export const CITIES = [
  {
    id: 'copenhagen', name: 'Copenhagen', country: 'Denmark', seed: 101,
    tip: 'Bicycles rule here. They are slow, but they are everywhere.',
    souvenir: '🥐', stamp: '#c8102e',
    time: 60, spots: 3,
    rows: [
      lane(-1, 1.4, { bike: 3, cargo: 1 }, [3, 5.5], BIKE),
      lane(1, 1.6, { bike: 3, cargo: 1 }, [3, 5.5], BIKE),
      safe('pave'),
      lane(-1, 1.9, { car: 5, bus: 1 }, [4.5, 7]),
      lane(1, 2.1, { car: 5, van: 1 }, [4.5, 7]),
      safe('grass'),
      lane(-1, 1.5, { bike: 3, cargo: 1 }, [3, 5.5], BIKE),
      lane(1, 1.7, { bike: 3, cargo: 1 }, [3, 5.5], BIKE),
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
    id: 'paris', name: 'Paris', country: 'France', seed: 202,
    tip: 'Scooters weave through the boulevards. Watch the fast lane.',
    souvenir: '🥖', stamp: '#0055a4',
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
    id: 'london', name: 'London', country: 'United Kingdom', seed: 303,
    tip: 'They drive on the left. Look right first!',
    souvenir: '☕', stamp: '#012169', leftHand: true,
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
    tip: 'Mopeds come quickly and in packs.',
    souvenir: '🥘', stamp: '#da121a',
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
    id: 'buenosaires', name: 'Buenos Aires', country: 'Argentina', seed: 505,
    tip: 'Avenida 9 de Julio: one of the widest avenues on Earth.',
    souvenir: '🧉', stamp: '#4a9ad4',
    time: 50, spots: 4,
    rows: [
      lane(-1, 3.0, { car: 3, taxi: 2 }, [3.1, 5.3]),
      lane(-1, 3.6, { car: 3, taxi: 1, moto: 1 }, [3.2, 5.6]),
      safe('quay'),
      water('dock'),
      water('dock'),
      safe('quay'),
      lane(-1, 2.8, { bus: 2, artic: 1 }, [4, 6.5], BUS),
      lane(1, 2.8, { bus: 2, artic: 1 }, [4, 6.5], BUS),
      safe('grass'),
      lane(1, 2.7, { car: 2, taxi: 2, truck: 1 }, [3.2, 5.3]),
      lane(1, 3.7, { car: 3, taxi: 1, moto: 1 }, [3.2, 5.6]),
      lane(1, 3.1, { car: 3, taxi: 2 }, [3.1, 5.3]),
    ],
    features: [
      { type: 'bridge', id: 'mujer', rows: [3, 4], at: 0, width: 2 },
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
    tip: 'Traffic comes in waves here. Read the rhythm.',
    souvenir: '🌮', stamp: '#006847',
    time: 50, spots: 4,
    rows: [
      lane(-1, 3.2, { car: 2, taxi: 2, beetle: 1 }, [3, 5.2]),
      lane(-1, 2.6, { bike: 4, cargo: 1 }, [2.6, 4.6], BIKE),
      safe('grass'),
      lane(-1, 3.9, { car: 3, moto: 1, taxi: 1 }, [3.2, 5.4], wave(0.6, 5)),
      lane(-1, 2.9, { bus: 2, car: 1 }, [4, 6.5], BUS),
      barrier('planter'),
      lane(1, 3.4, { car: 2, taxi: 2, van: 1 }, [3.1, 5.2], wave(0.6, 4.2)),
      lane(1, 4.1, { car: 3, taxi: 2, moto: 1 }, [3.3, 5.6]),
      safe('grass'),
      lane(1, 2.6, { bike: 4, cargo: 1 }, [2.6, 4.6], BIKE),
      lane(1, 3.3, { taxi: 2, car: 2, truck: 1 }, [3.1, 5.2], wave(0.55, 4.6)),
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
    id: 'rome', name: 'Rome', country: 'Italy', seed: 707,
    tip: 'Swarms of scooters. Gaps are short, so commit.',
    souvenir: '🍕', stamp: '#008c45',
    time: 50, spots: 4,
    rows: [
      lane(-1, 3.4, { car: 3, taxi: 1 }, [2.9, 5]),
      lane(-1, 4.6, { moto: 5, car: 1 }, [2.8, 5.2]),
      lane(1, 3.6, { car: 2, moto: 2, taxi: 1 }, [2.9, 5]),
      safe('pave'),
      lane(-1, 4.8, { moto: 4 }, [3, 5.6]),
      lane(-1, 3.2, { car: 3, bus: 1, taxi: 1 }, [3, 5]),
      lane(1, 3.8, { car: 2, moto: 2, van: 1 }, [2.9, 5]),
      lane(1, 4.4, { moto: 3, car: 2 }, [2.9, 5.2]),
      safe('grass'),
      lane(1, 3.5, { car: 3, taxi: 1, moto: 1 }, [2.9, 5]),
    ],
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
    souvenir: '🥟', stamp: '#da291c',
    time: 45, spots: 4,
    rows: [
      lane(-1, 3.6, { car: 3, taxi: 2, van: 1 }, [2.9, 5]),
      lane(-1, 4.4, { car: 3, taxi: 1 }, [3, 5.2], wave(0.55, 4.4)),
      express(-1, 9, 5.5),
      lane(1, 3.8, { van: 2, car: 2, bus: 1 }, [3, 5]),
      safe('pave'),
      lane(-1, 4.0, { car: 3, taxi: 2 }, [2.9, 5]),
      lane(-1, 3.3, { bus: 1, van: 2, truck: 1 }, [3, 5]),
      lane(1, 4.6, { car: 3, moto: 1, taxi: 1 }, [3, 5.3], wave(0.55, 5)),
      lane(1, 3.7, { car: 2, van: 2, taxi: 1 }, [2.9, 5]),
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
    id: 'santiago', name: 'Santiago', country: 'Chile', seed: 909,
    tip: 'Five lanes without a break. Plan before you step out.',
    souvenir: '🍇', stamp: '#0039a6',
    time: 45, spots: 4,
    rows: [
      lane(-1, 3.8, { car: 3, taxi: 2 }, [2.9, 5]),
      lane(-1, 4.8, { car: 3, moto: 1 }, [3.1, 5.4]),
      lane(-1, 3.2, { bus: 2, artic: 1 }, [3.8, 6], BUS),
      lane(1, 4.2, { car: 2, taxi: 2, van: 1 }, [3, 5.1], wave(0.55, 4.6)),
      safe('grass'),
      lane(1, 6.2, { bike: 1 }, [6.5, 10], { ...BIKE, ...TWO_WAY }),
      safe('pave'),
      lane(-1, 4.4, { car: 3, taxi: 1, truck: 1 }, [3, 5.1]),
      express(-1, 9.5, 5),
      lane(1, 3.4, { bus: 2, car: 1 }, [3.6, 5.6], BUS),
      lane(1, 4.9, { car: 3, taxi: 2, moto: 1 }, [3.1, 5.4]),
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
    tip: 'Combis, mototaxis and no mercy. Good luck.',
    souvenir: '🍋', stamp: '#d91023',
    time: 45, spots: 4,
    rows: [
      safe('malecon'),
      lane(-1, 4.0, { van: 2, car: 2, taxi: 2, mototaxi: 1 }, [2.9, 4.9], wave(0.55, 4.2)),
      lane(-1, 5.0, { car: 3, taxi: 2, moto: 1 }, [3.1, 5.3]),
      lane(-1, 3.4, { artic: 1, bus: 2 }, [3.7, 5.8], BUS),
      express(1, 10, 4.6),
      lane(1, 4.4, { van: 3, mototaxi: 2, taxi: 1 }, [2.9, 4.9], wave(0.55, 5)),
      lane(-1, 4.6, { car: 2, taxi: 2, van: 2 }, [3, 5], wave(0.5, 3.8)),
      lane(-1, 3.6, { mototaxi: 3, van: 1, truck: 1 }, [2.8, 4.8]),
      lane(1, 5.2, { car: 3, taxi: 2, moto: 1 }, [3.2, 5.4]),
      lane(1, 4.1, { van: 2, taxi: 2, mototaxi: 2 }, [2.9, 4.9], wave(0.55, 4.4)),
    ],
    features: [
      { type: 'deck', id: 'paz', rows: [1, 9], at: 0.8, width: 2, bikes: { speed: 4.6, gap: [4.5, 8] } },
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
