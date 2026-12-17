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
const STREETS = [
  { band: [3, 5], dir: -1, speed: 3.6, types: { moto: 4, car: 2, taxi: 1 }, gap: [2.8, 5] },
  { band: [8, 10], dir: 1, speed: 4.2, types: { moto: 3, car: 3, van: 1 }, gap: [2.9, 5.2] },
  { band: [11, 12], dir: -1, speed: 3.3, types: { car: 3, moto: 2, taxi: 1 }, gap: [3, 5.2] },
];

export const ROME_ROWS = 12; // rows between the far wall and the start pavement

export function buildRome(api) {
  const { cells, rows, streams, features, spots, near, last, rng, CENTER, makeCell, buildStream, polyPath, half } = api;
  const W = cells[0].length;
  const reach = Math.max(...half) + 4; // how far either side of the centre anything can be seen
  const xL = CENTER - reach;
  const xR = CENTER + reach;
  const set = (c, r, k, style, extra) => (cells[r][c] = makeCell(k, style, extra));

  // start from solid city: everything between the far wall and the start pavement is palazzi
  spots.length = 0;
  for (let r = 0; r < last; r++) {
    for (let c = 0; c < W; c++) set(c, r, 'block', 'palazzo');
    rows[r] = { kind: r === 0 ? 'wall' : 'maze', style: 'palazzo', row: r };
  }

  // winding streets
  for (const st of STREETS) {
    const [a, b] = st.band;
    let y = a + Math.floor(rng() * (b - a + 1));
    let x = xL;
    const pts = [[x - 40 + 0.5, y + 0.5]];
    while (x <= xR) {
      const run = 2 + Math.floor(rng() * (near <= 5 ? 2 : 3));
      const x2 = Math.min(xR, x + run);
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
    const stream = buildStream({ dir: st.dir, speed: st.speed, types: st.types, gap: st.gap, surface: 'cobble' }, polyPath(pts), rng);
    streams.push(stream);
  }

  // piazzas: three cells wide and two deep, the fountain at the back, the photo spot in front of it
  for (const p of PIAZZAS) {
    const cc = CENTER + Math.round(p.at * near);
    const [r0, r1] = p.rows;
    const f = { type: 'piazza', id: p.id, c0: cc - 1, c1: cc + 1, r0, r1, width: 3, fountain: { col: cc, row: r0 } };
    features.push(f);
    for (let r = r0; r <= r1; r++) for (let c = cc - 1; c <= cc + 1; c++) set(c, r, 'walk', 'piazza', { feature: f });
    set(cc, r0, 'block', 'fountain', { feature: f });
    const spot = { col: cc, row: r1, taken: false };
    spots.push(spot);
    set(cc, r1, 'walk', 'spot', { spot, feature: f });
    // a way down from the piazza to the street below
    for (let r = r1 + 1; r < last && cells[r][cc].k === 'block'; r++) set(cc, r, 'walk', 'alley');
  }

  // alleys: narrow ways through the blocks, most of them broken somewhere so the route has to be found
  const open = (c, r0, r1) => {
    for (let r = r0; r <= r1; r++) if (cells[r][c].k === 'block' && cells[r][c].style === 'palazzo') set(c, r, 'walk', 'alley');
  };
  const SEGMENTS = [[1, 2], [3, 5], [6, 7], [8, 10], [11, 12]];
  for (let c = xL + Math.floor(rng() * 2); c <= xR; c += 2 + Math.floor(rng() * 2)) {
    for (const [a, b] of SEGMENTS) if (rng() < 0.7) open(c, a, b);
  }
  // the walker's own street door, straight ahead of the start
  for (let r = last - 1; r >= 1 && cells[r][CENTER].k === 'block'; r--) set(CENTER, r, 'walk', 'alley');

  // make sure every piazza can be reached on foot inside what the screen shows; if not, cut an alley
  const inView = (c, r) => r >= 0 && r <= last && Math.abs(c - CENTER) <= half[r];
  const reachable = () => {
    const seen = new Set([last * W + CENTER]);
    const queue = [[CENTER, last]];
    while (queue.length) {
      const [c, r] = queue.pop();
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (!inView(nc, nr) || cells[nr][nc].k === 'block' || seen.has(nr * W + nc)) continue;
        seen.add(nr * W + nc);
        queue.push([nc, nr]);
      }
    }
    return seen;
  };
  for (const s of spots) {
    if (reachable().has(s.row * W + s.col)) continue;
    for (let r = s.row + 1; r < last; r++) if (cells[r][s.col].k === 'block') set(s.col, r, 'walk', 'alley');
  }
}
