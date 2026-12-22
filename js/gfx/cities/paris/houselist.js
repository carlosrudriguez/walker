/**
 * Who stands where among the houses of Paris: the two blocks on each side of
 * the landmarks with their corner towers, and the plainer rows of the streets
 * behind. Data only; ./houses.js builds from it and ./skyline.js places it.
 * Every house differs from its neighbours in shops, dress, stone and roof.
 */
const [L, G, S] = ['long', 'guard', 'small'];

// `x` is where a block starts; `first` and `last` are its corner towers.
export const BLOCKS = [
  {
    x: -19.04,
    row: [
      { w: 1.9, bays: 4, dress: [S, G, G, L], hoods: ['arch', 'flat', 'key'], shops: ['wine', 'door', 'books'], stone: 'honey', cover: 'zinc', dormers: 3, style: 'flat' },
      { w: 2.5, bays: 6, dress: [L, G, G, L], hoods: ['mixed', 'flat', 'flat'], shops: ['brasserie', 'door', 'hatter'], stone: 'cream', cover: 'slate', shape: 'double', rise: 0.8, dormers: 4, style: 'mixed' },
      { w: 1.65, bays: 4, dress: [L, G, S], hoods: ['flat', 'flat', 'flat'], shops: ['grocer', 'door'], stone: 'rose', cover: 'zinc', dormers: 3, style: 'flat', shutters: '#8ca4a4', extra: 'garden' },
      { w: 2.35, bays: 5, dress: [L, G, G, L], hoods: ['gable', 'flat', 'flat'], shops: ['bakery', 'door', 'chocolate'], stone: 'white', cover: 'zinc', shape: 'bowed', dormers: 4, style: 'arch', bow: true },
      { w: 1.35, bays: 3, dress: [S, L, S, L], hoods: ['key', 'arch', 'flat'], shops: ['antiques'], stone: 'honey', cover: 'slate', dormers: 2, style: 'gable', extra: 'studio' },
    ],
    last: { r: 0.52, dome: 'bell', cover: 'slate', stone: 'cream' },
  },
  {
    x: -7.25,
    first: { r: 0.44, dome: 'cone', cover: 'zinc', stone: 'white', trade: 'shop' },
    row: [
      { w: 1.12, bays: 3, dress: [L, S, G, L], hoods: ['gable', 'flat', 'flat'], shops: ['cheese'], stone: 'white', cover: 'zinc', dormers: 2, style: 'gable', stacks: 1 },
      { w: 1.12, bays: 3, dress: [S, G, S], hoods: ['arch', 'flat', 'flat'], shops: ['flowers'], stone: 'rose', cover: 'slate', dormers: 2, style: 'arch', shutters: '#7c98a0', stacks: 1, rise: 0.7 },
    ],
    last: { r: 0.49, dome: 'egg', cover: 'slate', stone: 'cream' },
  },
  {
    x: 15.85,
    first: { r: 0.5, dome: 'egg', cover: 'slate', stone: 'honey' },
    row: [
      { w: 1.75, bays: 4, dress: [L, G, S, L], hoods: ['flat', 'flat', 'flat'], shops: ['pastry', 'door'], stone: 'cream', cover: 'zinc', dormers: 3, style: 'gable', extra: 'garden' },
      { w: 1.35, bays: 3, dress: [L, G, S], hoods: ['key', 'arch', 'flat'], shops: ['books'], stone: 'grey', cover: 'slate', shape: 'double', rise: 0.76, dormers: 2, style: 'mixed', stacks: 1 },
    ],
    last: { r: 0.46, dome: 'bell', cover: 'zinc', stone: 'white', trade: 'shop' },
  },
  {
    x: 21.6,
    first: { r: 0.52, dome: 'cone', cover: 'slate', stone: 'cream' },
    row: [
      { w: 2.45, bays: 6, dress: [L, G, G, L], hoods: ['arch', 'flat', 'flat'], shops: ['chemist', 'door', 'bistrot'], stone: 'white', cover: 'slate', dormers: 4, style: 'arch' },
      { w: 1.8, bays: 5, dress: [S, L, G, L], hoods: ['gable', 'key', 'flat'], shops: ['ices', 'door'], stone: 'honey', cover: 'zinc', dormers: 3, style: 'flat', bow: true },
      { w: 1.4, bays: 3, dress: [L, G, S], hoods: ['flat', 'arch', 'flat'], shops: ['wine'], stone: 'rose', cover: 'slate', dormers: 2, style: 'gable', shutters: '#8c9c84', extra: 'attic' },
      { w: 2.6, bays: 7, dress: [L, G, S, L], hoods: ['mixed', 'flat', 'flat'], shops: ['hotel', 'door', 'antiques'], stone: 'cream', cover: 'zinc', shape: 'bowed', dormers: 5, style: 'arch' },
    ],
  },
];

// The streets behind: [x, z, width, eaves, cover, stone, rise, haze, whole front]
export const REAR = [
  // close behind the left blocks
  [-20.6, -5.6, 2.6, 2.95, 'zinc', 'cream', 0.5], [-17.8, -5.8, 2.6, 3.1, 'slate', 'honey', 0.55], [-15.0, -5.5, 2.7, 2.95, 'zinc', 'white', 0.5], [-12.2, -5.9, 2.5, 3.15, 'zinc', 'rose', 0.5], [-9.6, -5.6, 2.4, 3.0, 'slate', 'cream', 0.55, 0, true], [-6.9, -5.8, 2.6, 3.1, 'zinc', 'honey', 0.5, 0, true], [-4.3, -6.0, 1.7, 2.8, 'slate', 'white', 0.55],
  // behind the Louvre, across its garden
  [-7.6, -11.4, 2.7, 2.7, 'zinc', 'cream', 0.5, 0.3], [-4.8, -11.2, 2.6, 2.55, 'slate', 'white', 0.5, 0.3], [-2.1, -11.6, 2.5, 2.75, 'zinc', 'honey', 0.5, 0.3], [0.5, -11.3, 2.5, 2.6, 'zinc', 'cream', 0.5, 0.3],
  // behind Notre-Dame
  [9.7, -10.2, 2.2, 2.3, 'zinc', 'white', 0.45, 0.28, true], [11.9, -10.5, 2.1, 2.45, 'slate', 'cream', 0.5, 0.28],
  // behind the right blocks
  [22.2, -5.7, 2.5, 3.0, 'zinc', 'honey', 0.5, 0, true], [25.3, -5.5, 2.6, 3.1, 'slate', 'cream', 0.55], [28.1, -5.8, 2.7, 2.95, 'zinc', 'white', 0.5], [31.0, -5.6, 2.6, 3.1, 'zinc', 'rose', 0.5],
  // the far rows
  ...[-21.4, -18.2, -15.1, -11.9, 21.6, 24.7, 27.9, 31.0, 34.2].map((x, i) => [x, -11.6 - (i % 3) * 0.4, 2.9, 2.6 + (i % 4) * 0.14, i % 3 ? 'zinc' : 'slate', ['cream', 'white', 'honey', 'rose'][i % 4], 0.5, 0.32]),
];
