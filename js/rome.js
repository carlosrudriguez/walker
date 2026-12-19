// Rome's layout: a labyrinth. Winding streets with traffic, blocks of palazzi
// that cannot be walked through, narrow alleys between them, and four piazzas,
// each with a fountain or monument and a photo spot in front of it.
//
// The layout is generated from the city's seed for whatever width the screen
// gives, so it fills any field. It is plain data in, plain data out: no
// browser code, like the rest of the simulation.

const PIAZZAS = [
  { id: 'trevi', rows: [1, 2], at: -0.55 },
  { id: 'spanish-steps', rows: [1, 2], at: 0.55 },
  { id: 'navona', rows: [6, 7], at: -0.5 },
  { id: 'pantheon', rows: [6, 7], at: 0.6 },
];

// Bands of rows each street winds within, far side first, with its traffic.
// Streets are one-way: the labyrinth often makes the walker go along a street
// for a few cells to the next alley, which would be a death trap with traffic
// coming both ways.
const STREETS = [
  { band: [3, 5], dir: -1, speed: 4.9, types: { moto: 4, car: 2, taxi: 1 }, gap: [1.95, 3.6] },
  { band: [8, 10], dir: 1, speed: 5.4, types: { moto: 3, car: 3, van: 1 }, gap: [2.05, 3.8] },
  { band: [11, 12], dir: -1, speed: 4.5, types: { car: 3, moto: 2, taxi: 1 }, gap: [2.05, 3.8] },
];

export const ROME_ROWS = 12; // rows between the far wall and the start pavement

function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildRome(api) {
  const { cells, rows, streams, features, spots, near, last, CENTER, makeCell, buildStream, polyPath, half } = api;
  // The maze has its own random numbers, seeded by the city and the width of
  // the field, so that retuning the traffic never reshuffles the streets.
  const rng = prng(api.seed * 7919 + near * 131);
  const W = cells[0].length;
  const reach = Math.max(...half) + 4; // how far either side of the centre anything can be seen
  // Stay on the grid: the widest fields would otherwise reach past its edges.
  const xL = Math.max(0, CENTER - reach);
  const xR = Math.min(W - 1, CENTER + reach);
  const set = (c, r, k, style, extra) => (cells[r][c] = makeCell(k, style, extra));

  // start from solid city: everything between the far wall and the start pavement is palazzi
  spots.length = 0;
  for (let r = 0; r < last; r++) {
    for (let c = 0; c < W; c++) set(c, r, 'block', 'palazzo');
    rows[r] = { kind: r === 0 ? 'wall' : 'maze', style: 'palazzo', row: r };
  }

  // Where the piazzas go. Each gets a straight alley from its photo spot down to
  // the start pavement, so there is always a way that crosses every street
  // squarely; streets must not turn in those columns, nor in the walker's own.
  const piazzas = PIAZZAS.map((p) => ({ ...p, cc: CENTER + Math.round(p.at * near) }));
  const straight = new Set([CENTER, ...piazzas.map((p) => p.cc)]);

  // winding streets
  for (const st of STREETS) {
    const [a, b] = st.band;
    let y = a + Math.floor(rng() * (b - a + 1));
    let x = xL;
    const pts = [[x - 40 + 0.5, y + 0.5]];
    while (x <= xR) {
      const run = 2 + Math.floor(rng() * (near <= 5 ? 2 : 3));
      let x2 = Math.min(xR, x + run);
      while (straight.has(x2) && x2 < xR) x2++;
      for (let c = x; c <= x2; c++) set(c, y, 'road', 'cobble');
      x = x2;
      if (x >= xR) break;
      // turn up or down the band, then carry on
      let y2 = y;
      while (y2 === y) y2 = a + Math.floor(rng() * (b - a + 1));
      pts.push([x + 0.5, y + 0.5], [x + 0.5, y2 + 0.5]);
      for (let r = Math.min(y, y2); r <= Math.max(y, y2); r++) set(x, r, 'road', 'cobble');
      y = y2;
    }
    pts.push([xR + 40 + 0.5, y + 0.5]);
    for (let c = 0; c < W; c++) {
      if (c < xL) set(c, pts[0][1] - 0.5, 'road', 'cobble');
      if (c > xR) set(c, y, 'road', 'cobble');
    }
    streams.push(buildStream({ dir: st.dir, speed: st.speed, types: st.types, gap: st.gap, surface: 'cobble' }, polyPath(pts), api.rng));
  }

  // piazzas: three cells wide and two deep, the fountain at the back, the photo spot in front of it
  for (const p of piazzas) {
    const cc = p.cc;
    const [r0, r1] = p.rows;
    const f = { type: 'piazza', id: p.id, c0: cc - 1, c1: cc + 1, r0, r1, width: 3, fountain: { col: cc, row: r0 } };
    features.push(f);
    for (let r = r0; r <= r1; r++) for (let c = cc - 1; c <= cc + 1; c++) set(c, r, 'walk', 'piazza', { feature: f });
    set(cc, r0, 'block', 'fountain', { feature: f });
    const spot = { col: cc, row: r1, taken: false };
    spots.push(spot);
    set(cc, r1, 'walk', 'spot', { spot, feature: f });
  }
  // Ways in at the corners of each piazza. A photo spot that has been used can no
  // longer be walked through, and on a narrow field one piazza sits right behind
  // another, so there must always be a way round the spot and the fountain.
  for (const p of piazzas) {
    for (const c of [p.cc - 1, p.cc + 1]) {
      for (const r of [p.rows[0] - 1, p.rows[1] + 1]) {
        if (r >= 1 && r < last && cells[r][c].k === 'block' && cells[r][c].style === 'palazzo') set(c, r, 'walk', 'alley');
      }
    }
  }
  // the straight alleys below each piazza, and the walker's own street door
  for (const cc of straight) {
    for (let r = last - 1; r >= 1; r--) {
      const cell = cells[r][cc];
      if (cell.k === 'block' && cell.style === 'palazzo') set(cc, r, 'walk', 'alley');
    }
  }

  // more alleys through the blocks, most of them broken somewhere: dead ends and short cuts
  const open = (c, r0, r1) => {
    for (let r = r0; r <= r1; r++) if (cells[r][c].k === 'block' && cells[r][c].style === 'palazzo') set(c, r, 'walk', 'alley');
  };
  const SEGMENTS = [[1, 2], [3, 5], [6, 7], [8, 10], [11, 12]];
  for (let c = xL + Math.floor(rng() * 2); c <= xR; c += 2 + Math.floor(rng() * 2)) {
    if (straight.has(c)) continue;
    for (const [a, b] of SEGMENTS) if (rng() < 0.55) open(c, a, b);
  }
  // Dog-legs. A straight alley is too easy to read, so where one runs between two
  // streets it is usually blocked and re-opened one column over: the walker must
  // step along the street to find the way on. Each change is undone if it would
  // cut anything off.
  const inView = (c, r) => r >= 0 && r <= last && Math.abs(c - CENTER) <= half[r];
  const allReachable = () => {
    const seen = new Set([last * W + CENTER]);
    const stack = [[CENTER, last]];
    while (stack.length) {
      const [c, r] = stack.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (!inView(nc, nr) || cells[nr][nc].k === 'block' || seen.has(nr * W + nc)) continue;
        seen.add(nr * W + nc);
        // a used photo spot cannot be walked through, so never count on passing one
        if (!cells[nr][nc].spot) stack.push([nc, nr]);
      }
    }
    return spots.every((sp) => seen.has(sp.row * W + sp.col));
  };
  const isRoad = (c, r) => r >= 1 && r < last && cells[r][c].k === 'road';
  const roadNear = (c, r) => {
    for (const dr of [0, -1, 1, -2, 2]) if (isRoad(c, r + dr)) return r + dr;
    return null;
  };
  for (const cc of straight) {
    let r = last - 1;
    while (r >= 1) {
      if (cells[r][cc].style !== 'alley') {
        r--;
        continue;
      }
      const r1 = r;
      while (r - 1 >= 1 && cells[r - 1][cc].style === 'alley') r--;
      const r0 = r;
      r--;
      if (!isRoad(cc, r0 - 1) || !isRoad(cc, r1 + 1) || rng() > 0.75) continue;
      const delta = rng() < 0.5 ? -1 : 1;
      for (const cb of [cc + delta, cc - delta]) {
        if (straight.has(cb) || Math.abs(cb - CENTER) > near) continue;
        const yU = roadNear(cb, r0 - 1);
        const yL = roadNear(cb, r1 + 1);
        if (yU === null || yL === null || yL - yU < 2) continue;
        const between = [];
        for (let y = yU + 1; y < yL; y++) between.push(cells[y][cb]);
        if (between.some((cell) => cell.k !== 'block' ? cell.style !== 'alley' : cell.style !== 'palazzo')) continue;
        const before = [];
        for (let y = yU + 1; y < yL; y++) before.push([cb, y, cells[y][cb]]);
        for (let y = r0; y <= r1; y++) before.push([cc, y, cells[y][cc]]);
        for (let y = yU + 1; y < yL; y++) set(cb, y, 'walk', 'alley');
        for (let y = r0; y <= r1; y++) set(cc, y, 'block', 'palazzo');
        if (allReachable()) break;
        for (const [c, y, cell] of before) cells[y][c] = cell; // undo
      }
    }
  }

  // the top of the walker's own alley is closed off above the first street, so the way is not simply straight on
  if (!piazzas.some((p) => p.cc === CENTER)) {
    const closed = [];
    for (let r = 1; r <= 7; r++) {
      if (cells[r][CENTER].style === 'alley') {
        closed.push([r, cells[r][CENTER]]);
        set(CENTER, r, 'block', 'palazzo');
      }
    }
    if (!allReachable()) for (const [r, cell] of closed) cells[r][CENTER] = cell;
  }
}
