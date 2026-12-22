/**
 * The streets between Santiago's landmarks. downtown() places the stone blocks,
 * flats and painted houses of the old centre, sanhattan() the glass towers of
 * the business quarter with the flats and shops at their feet, and both fill the
 * far ends for very wide screens. Fronts come from ./fronts.js, ./glass.js and
 * ./blocks.js; the lists here are the composition.
 */
import { G } from '../../kit.js';
import { MID, clump, poplar } from '../shared/plants.js';
import { block } from './blocks.js';
import { casona, classic, flats, offices } from './fronts.js';
import { curtain } from './glass.js';
import { glassTower, roundTower } from './towers.js';

const every = (floors, columns) => Array.from({ length: floors }, (_, i) => columns.map((c) => [i, ...c])).flat();

export function downtown(b, n, f, rand) {
  const bank = f.cell(1.7, 1.75, classic({ floors: 4, bays: 7, wall: '#dcc8a2', order: true, list: ['relojes', 'arch', 'libros'], seed: 5 })),
    corner = f.cell(1.35, 2.05, classic({ floors: 5, bays: 5, wall: '#e8d4ae', list: ['farmacia', 'arch', 'cafe'], ground: 0.2, seed: 6 })),
    brick = f.cell(1.3, 2.3, flats({ floors: 9, bays: 5, decks: [1, 1, 0, 1, 1], wall: '#b0583c', list: ['pan', 'door', 'flores'], seed: 7 })),
    office = f.cell(1.4, 2.15, offices({ floors: 9, bays: 7, seed: 8, wall: '#cfc6b4', panel: '#6d98a4', list: ['zapatos', 'door', 'musica'] })),
    pink = f.cell(1.35, 0.92, casona({ bays: 4, wall: '#d97f62', list: ['cafe', 'door', 'sombreros'], seed: 9 })),
    blue = f.cell(1.2, 0.92, casona({ bays: 3, wall: '#6fa3b8', list: ['empanadas', 'arch'], seed: 10 }));
  const put = (o) => block(b, n, f, { z: -1.6, ...o }, rand);
  const iron = (w) => [[0, 0, w, 'iron']];
  // left of the church, out to the widest screens
  put({ cell: pink, x: -9.98, roof: 'tile', floors: 1, ground: 0.44, decks: iron(1.1), awnings: [[-0.42, 0.42, '#2f7a5a']] });
  put({ cell: bank, x: -11.58, roof: 'tile', floors: 4, ground: 0.26, tile: '#a8543c' });
  put({ cell: blue, x: -13.12, roof: 'tile', floors: 1, ground: 0.44, decks: iron(1.0), awnings: [[-0.3, 0.5, '#c23b2e']] });
  put({ cell: brick, x: -14.46, floors: 9, ground: 0.13, garden: true, decks: every(9, [[-0.39, 0.5, 'glass'], [0.39, 0.5, 'glass']]) });
  put({ cell: corner, x: -15.88, floors: 5, ground: 0.2, awnings: [[0.45, 0.4, '#d89a30']] });
  put({ cell: office, x: -17.34, floors: 9 });
  put({ cell: pink, x: -18.8, roof: 'tile', floors: 1, ground: 0.44, decks: iron(1.1) });
  put({ cell: bank, x: -20.4, roof: 'tile', floors: 4, ground: 0.26 });
  // behind the square, the palace and the hill's left shoulder
  const back = (o) => block(b, n, f, { plain: true, tint: '#dfe4ee', ...o }, rand);
  back({ cell: corner, x: -9.0, z: -4.7, h: 2.1 });
  back({ cell: office, x: -10.6, z: -4.2, h: 2.5 });
  back({ cell: brick, x: -12.3, z: -4.6, h: 2.4 });
  back({ cell: bank, x: -13.9, z: -4.2, h: 1.9, roof: 'tile' });
  back({ cell: office, x: -16.3, z: -4.8, h: 2.7 });
  back({ cell: brick, x: -18.6, z: -4.6, h: 2.5 });
  back({ cell: corner, x: -2.95, z: -5.4, h: 2.1 });
  back({ cell: bank, x: -1.2, z: -4.6, h: 1.95, roof: 'tile' });
  back({ cell: brick, x: 0.2, z: -4.4, w: 1.15, h: 2.35 });
  back({ cell: office, x: -5.6, z: -7.0, h: 2.5, tint: '#ccd8ea' });
  for (let i = 0; i < 14; i++) clump(n, -20 + i * 1.5 + rand(), 0.2, -3.9 - rand(), 0.24, MID, rand, 1.2);
}

export function sanhattan(b, n, q, f, rand) {
  const flat = f.cell(1.3, 1.9, flats({ floors: 8, bays: 5, brick: false, wall: '#ded6c6', trim: '#fffaf0', decks: [0, 1, 1, 1, 0], list: ['helados', 'door', 'farmacia'], seed: 12 })),
    terrace = f.cell(1.35, 1.35, flats({ floors: 5, bays: 5, wall: '#a8553a', decks: [1, 0, 1, 0, 1], ground: 0.18, list: ['cafe', 'door', 'flores'], seed: 13 })),
    low = f.cell(1.3, 0.92, casona({ bays: 4, wall: '#e2a848', list: ['pan', 'arch', 'libros'], seed: 14 })),
    cinema = f.cell(1.25, 1.2, offices({ floors: 4, bays: 5, wall: '#cbb79a', panel: '#b8583c', ground: 0.25, list: ['cine', 'door', 'empanadas'], seed: 15 }));
  const put = (o) => block(b, n, f, { z: -1.55, ...o }, rand);
  put({ cell: flat, x: 18.45, floors: 8, ground: 0.13, garden: true, decks: every(8, [[0, 0.76, 'glass']]) });
  put({ cell: low, x: 19.85, roof: 'tile', floors: 1, ground: 0.44, decks: [[0, 0, 1.05, 'iron']], awnings: [[-0.4, 0.44, '#c23b2e']] });
  put({ cell: cinema, x: 21.2, floors: 4, ground: 0.25 });
  put({ cell: terrace, x: 22.6, floors: 5, ground: 0.18, garden: true, decks: every(5, [[-0.54, 0.25, '#a8553a'], [0, 0.25, '#a8553a'], [0.54, 0.25, '#a8553a']]) });
  put({ cell: flat, x: 24.05, tint: '#ffdcc0', floors: 8, ground: 0.13, decks: every(8, [[0, 0.76, 'glass']]) });
  put({ cell: low, x: 25.5, tint: '#f6c8d0', roof: 'tile', floors: 1, ground: 0.44, decks: [[0, 0, 1.05, 'iron']], awnings: [[0.4, 0.44, '#2f7a5a']] });
  put({ cell: terrace, x: 26.95, tint: '#e8ecff', floors: 5, ground: 0.18, garden: true });
  put({ cell: cinema, x: 28.35, tint: '#e2f2ec', floors: 4, ground: 0.25 });
  put({ cell: flat, x: 29.75, floors: 8, ground: 0.13, garden: true, decks: every(8, [[0, 0.76, 'glass']]) });
  put({ cell: low, x: 31.15, tint: '#d4ecf4', roof: 'tile', floors: 1, ground: 0.44 });
  put({ cell: terrace, x: 32.55, floors: 5, ground: 0.18 });

  const ribbon = q.cell(0.9, 2.7, curtain({ floors: 32, bays: 13, style: 'ribbon', seed: 5 })),
    fins = q.cell(0.76, 2.5, curtain({ floors: 30, bays: 14, style: 'fins', seed: 21 })),
    grid = q.cell(0.92, 2.6, curtain({ floors: 30, bays: 12, style: 'grid', seed: 6, sky: ['#2f8f98', '#8fd0d2', '#eafcfa'] })),
    fine = q.cell(0.78, 2.2, curtain({ floors: 30, bays: 14, style: 'fine', seed: 8 }));
  const tower = (x, z, o) => glassTower(n, q, x, z, o);
  tower(13.55, -5.9, { w: 0.74, d: 0.62, h: 2.3, cell: fins, crown: 'frame', tint: '#e8f0fa' });
  tower(14.75, -4.0, { w: 0.88, d: 0.7, h: 2.75, cell: ribbon, crown: 'slant' });
  tower(15.95, -5.5, { w: 0.76, d: 0.64, h: 2.0, cell: grid, crown: 'step', tint: '#e8f0fa' });
  roundTower(n, q, 17.05, -3.3, 0.39, 2.25, curtain({ floors: 28, bays: 16, style: 'fins', seed: 7 }));
  tower(18.75, -4.4, { w: 0.92, d: 0.76, h: 2.6, cell: grid, chamfer: 0.17, crown: 'step' });
  tower(20.6, -3.6, { w: 0.8, d: 0.66, h: 2.1, cell: fine, crown: 'frame' });
  tower(22.45, -4.9, { w: 0.86, d: 0.7, h: 2.2, cell: ribbon, crown: 'step' });
  tower(24.4, -4.2, { w: 0.8, d: 0.68, h: 2.6, cell: fins, crown: 'slant' });
  tower(26.3, -4.8, { w: 0.92, d: 0.74, h: 2.2, cell: grid, crown: 'frame' });
  tower(28.4, -4.3, { w: 0.84, d: 0.7, h: 2.8, cell: ribbon, crown: 'step' });
  tower(30.6, -4.7, { w: 0.8, d: 0.68, h: 2.1, cell: fine, crown: 'slant' });
  tower(32.6, -4.3, { w: 0.9, d: 0.72, h: 2.5, cell: grid, crown: 'frame' });
  const back = (o) => block(b, n, f, { plain: true, tint: '#d3deee', ...o }, rand);
  for (const [cell, x, z, h, roof] of [[flat, 11.2, -6.4, 1.6], [terrace, 12.9, -7.4, 1.4], [flat, 17.6, -6.6, 1.7], [terrace, 19.7, -6.8, 1.4], [flat, 21.4, -6.9, 1.7], [terrace, 23.4, -6.6, 1.4], [flat, 25.4, -6.8, 1.8], [terrace, 27.4, -6.6, 1.5], [flat, 29.5, -6.8, 1.7], [terrace, 31.6, -6.8, 1.4]]) back({ cell, x, z, h, roof: roof || 'flat' });
  // poplars and garden trees between the towers
  for (const x of [11.35, 13.15, 13.35, 16.15, 17.85, 19.65, 21.55, 23.45, 25.4, 27.4, 29.5, 31.7]) poplar(n, x, 0, -3.2 - rand() * 0.4, 0.62 + rand() * 0.16, rand);
  for (let i = 0; i < 26; i++) clump(n, 11 + i * 0.88 + rand() * 0.4, 0.17, -2.75 - rand() * 0.8, 0.17 + rand() * 0.07, MID, rand, 1.1);
  for (const [x, z] of [[17.05, -2.35], [16.35, -2.3]]) {
    b.add(G.cyl(0.2, 0.22, 0.1, 16, { base: true }), '#c9bda6', { at: [x, 0, z], to: '#f0e6d2' });
    clump(n, x, 0.2, z, 0.17, MID, rand, 0.8);
    for (let i = 0; i < 6; i++) n.add(G.ico(0.03, 0), i % 2 ? '#e2574c' : '#f6c14a', { at: [x + 0.17 * Math.sin(i - 2.5), 0.12, z + 0.17 * Math.cos(i - 2.5)] });
  }
}
