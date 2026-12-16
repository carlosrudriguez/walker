# Levels and difficulty (`js/cities.js`)

`CITIES` is the ordered list of the ten levels, easiest first: Copenhagen, Paris, London, Barcelona, Buenos Aires, México City, Rome, Tbilisi, Santiago, Lima.

## A city entry

```js
{
  id: 'london', name: 'London', country: 'United Kingdom', seed: 303,
  tip: 'They drive on the left. Look right first!',   // shown on the arrival card
  souvenir: '☕', stamp: '#012169',                    // pick-up emoji, accent colour
  leftHand: true,                                      // optional, London only
  time: 55, spots: 3,                                  // seconds per crossing, photo spots (3 or 4)
  rows: [ /* exactly ten rows, far side first */ ],
  theme: { /* colours for ground and vehicles */ },
}
```

`rows` uses three helpers defined at the top of the file:

- `lane(dir, speed, types, gap, extra)`: `dir` +1 moves right, -1 left; `speed` in cells per second; `types` a weighted mix such as `{ car: 3, taxi: 1 }`; `gap` the min and max cells between vehicles. `extra` can be `BIKE` or `BUS` (lane surface) and `wave(depth, period)` for stop-and-go traffic.
- `express(dir, speed, every)`: a nearly empty lane with one very fast vehicle every `every` seconds.
- `safe('pave' | 'grass')`: a row with no traffic.

Right-hand traffic puts left-moving lanes on the far side of each road. London does the opposite.

`theme` holds ground colours (`pave`, `grass`, `road`, `plaza`) and vehicle liveries: `cars` (colour list), `taxi` (`body`, `roof`, optional `doors`, `hood`, `sign`), `bus` (`body`, `roof`, `stripe`, optional `double` for double-deckers), `van`, optional `beetle` colours. The 3D models read these; see [vehicles.md](vehicles.md).

`seed` fixes the traffic pattern. Changing it reshuffles gaps and vehicle order without changing difficulty much.

## How difficulty rises

| City | Lanes | New idea |
| --- | --- | --- |
| Copenhagen | 6 | Slow bicycles, wide gaps |
| Paris | 7 | Faster scooter lane |
| London | 7 | Left-hand traffic, a four-lane block |
| Barcelona | 8 | Packs of mopeds |
| Buenos Aires | 8 | Three-lane blocks, long buses |
| México City | 8 | `wave` lanes (stop and go) |
| Rome | 8 | Short gaps at speed |
| Tbilisi | 8 | First `express` lane |
| Santiago | 9 | Five lanes without a rest |
| Lima | 9 | Everything at once |

The levers, roughly in order of effect: number of consecutive lanes without a safe row, `speed`, the lower bound of `gap`, `wave`, `express`, and `time`.

## Checking a change

```bash
node tools/verify.mjs
```

For every photo spot and sixteen starting moments it searches for a safe route, using a deliberately slow player (one action per 0.2 s) with a safety margin around the walker. It prints, per city, the **slack**: the largest margin (in cells) at which every start still has a route. Bigger is easier. It fails if any city drops below 0.2.

Current slack runs from 1.3 (Copenhagen) to 0.8 (Lima). These are a solver's numbers: they prove a city is beatable and rank the cities, but they do not say how hard a city feels to a person. **No human play-test has tuned these levels yet**; treat the curve as a first draft.

To play one city directly, open `index.html?city=7`.
