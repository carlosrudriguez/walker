/**
 * Timing for anything that runs there and back on a line of its own, such as a
 * cable car, a funicular or a tram: it eases in and out, and waits out of sight
 * at each end before it returns. Plain arithmetic; depends on nothing else.
 */

/**
 * Where the vehicle is at time t. Each leg takes `ride` seconds, then `wait` more
 * at rest. `at` runs from 0 to 1 along the line; `back` is true on the way back.
 * A paired cabin on the other rope is at 1 - at.
 */
export function shuttle(t, ride, wait) {
  const leg = Math.floor(t / (ride + wait)),
    u = Math.min(1, (t - leg * (ride + wait)) / ride),
    at = 0.5 + 0.62 * Math.sin((2 * u - 1) * Math.asin(0.5 / 0.62)),
    back = leg % 2 !== 0;
  return { at: back ? 1 - at : at, back };
}
