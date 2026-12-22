/**
 * Umbrella pines: a bare, leaning trunk of reddish bark that forks high up into
 * a flat crown of many cushions, with single tufts along its edge. Uses the
 * plants and shapes of ../shared/.
 */
import { sweep } from '../shared/shapes.js';
import { clump, loose } from '../shared/plants.js';

const NEEDLES = [['#2f5a34', '#8caa4c'], ['#38623a', '#98b254'], ['#2a5232', '#7c9c46']];
const BARK = '#6e402c',
  SUNLIT = '#c08058';

/** A pine `h` tall to the underside of its crown, which spreads `r` each way. */
export function pine(b, x, y, z, h, r, rand, full = true) {
  const lean = (rand() - 0.5) * 0.3 * h,
    w = 0.03 + h * 0.014,
    at = (k) => [x + lean * k * k + 0.03 * Math.sin(k * 5 + x), y + h * k, z];
  const fork = at(0.72);
  b.add(sweep([[...at(0), w * 1.5], [...at(0.08), w], [...at(0.4), w * 0.85], [...fork, w * 0.75]], full ? 7 : 5), BARK, { to: SUNLIT });
  const n = full ? 5 : 3,
    turn = rand() * 6,
    top = y + h,
    X = x + lean;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.283,
      reach = r * (0.45 + rand() * 0.2);
    b.add(sweep([[...fork, w * 0.6], [(fork[0] + X + reach * Math.cos(a)) / 2 + 0.02, y + h * 0.88, z + reach * 0.4 * Math.sin(a), w * 0.4], [X + reach * Math.cos(a), top + 0.02, z + reach * Math.sin(a), w * 0.2]], 4), BARK, { to: SUNLIT });
  }
  const spots = [[X, top + r * 0.2, z, r * 0.56, 0.42]];
  const m = full ? 6 : 4;
  for (let i = 0; i < m; i++) {
    const a = turn + (i / m) * 6.283 + rand() * 0.3,
      d = r * (0.56 + rand() * 0.14);
    spots.push([X + d * Math.cos(a), top + r * (0.03 + rand() * 0.09), z + d * 0.85 * Math.sin(a), r * (0.34 + rand() * 0.09), 0.46]);
  }
  for (const [u, v, q, s, tall] of spots) clump(b, u, v, q, s, NEEDLES, rand, tall);
  loose(b, spots, full ? 70 : 30, 0.024 + r * 0.014, NEEDLES, rand);
}
