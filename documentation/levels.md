# Levels and difficulty (`js/cities.js`)

`CITIES` is the ordered list of fifteen levels. The route runs through Copenhagen, Geneve, Paris, Amsterdam, London, Barcelona, Berlin, Buenos Aires, México City, Belgrade, Rome, Tbilisi, Rio de Janeiro, Santiago, Lima.

## A city entry

```js
{
  id: 'london', name: 'London', country: 'United Kingdom', seed: 303,
  tip: 'They drive on the left. At Abbey Road, the cars stop for you.', // shown on the arrival card
  treatName: 'Pint of beer', stamp: '#012169',              // album label and accent colour
  treatNote: 'Beer in British pubs comes by the pint: 568 ml.', // two lines in the album close-up
  leftHand: true,                                      // optional, London only
  trafficSpeed: 0.80,                    // fraction of base vehicle speed
  time: 55, spots: 3,                                  // seconds per crossing, photo spots (3 or 4)
  rows: [ /* rows between pavements, far side first */ ],
  theme: { /* colours for ground and vehicles */ },
}
```

`rows` lists the rows between the far pavement and the near pavement, far side first. A city may have as many as it needs. Helpers defined at the top of the file:

- `lane(dir, speed, types, gap, extra)`: `dir` +1 moves right, -1 left; `speed` in cells per second; `types` a weighted mix such as `{ car: 3, taxi: 1 }`; `gap` the min and max cells between vehicles. `extra` can be `BIKE` or `BUS` (lane surface), `wave(depth, period)` for stop-and-go traffic and `TWO_WAY` for a strip carrying traffic in both directions.
- `tram(speed, gap)` runs an articulated tram on a dedicated rail lane. Geneve uses a red two-section tram measuring 4.4 cells. Berlin's rail lane uses `longTram` with three sections, a length of 7.6 cells and gaps of 8.4 to 11.4 cells.
- `express(dir, speed, every)`: a nearly empty lane with one very fast vehicle every `every` seconds.
- `safe(style)`: a row with no traffic: `'pave'`, `'grass'`, `'quay'`, `'rambla'`, `'malecon'` and so on.
- `water(style)`: cannot be walked on; needs a `bridge` feature.
- `barrier(style)`: cannot be walked on; needs an `island` feature.

`features` lays named things over the rows. `rows` there are indices into the city's `rows`; `at` runs from -1 (the left edge of the narrowest field) to +1 (the right edge), so features keep their place on any screen:

```js
{ type: 'bridge', id: 'neuf', rows: [3, 4], at: 0, width: 2 }          // a way over water
{ type: 'island', id: 'angel', row: 5, at: 0, width: 3, narrowWidth: 1 } // a gap in a barrier
{ type: 'zebra',  id: 'abbey-road', rows: [6, 8], at: -0.9, width: 2 }  // traffic gives way
{ type: 'deck',   id: 'paz', rows: [1, 9], at: -0.8, width: 2, bikes: { speed: 6, gap: [3.2, 5.5] } }
```

Rome is the exception: its rows are blank and `build: buildRome` (from `js/rome.js`) generates the labyrinth.

Right-hand traffic puts left-moving lanes on the far side of each road. London does the opposite.

`theme` holds ground colours (`pave`, `grass`, `road`, `plaza`) and vehicle liveries: `cars` (colour list), `taxi` (`body`, `roof`, optional `doors`, `hood`, `sign`), `bus` (`body`, `roof`, `stripe`, optional `double` for double-deckers), `van`, optional `beetle`, `tram` and `cycle` colours. The 3D models read these; see [vehicles.md](vehicles.md).

`seed` fixes the traffic pattern (and Rome's maze). Changing it reshuffles them without changing difficulty much.

## The cities and their twists

| City | Twist |
| --- | --- |
| Copenhagen | None: slow bicycles, wide gaps |
| Geneve | A red tram between two platforms |
| Paris | The Seine lies across the field; cross on one of three bridges |
| Amsterdam | Four cycle lanes and one car lane. Two canals have staggered bridges, so walk along the middle quay to change bridges |
| London | Left-hand traffic; the Thames with three bridges; the Abbey Road zebra crossing, where traffic stops for the walker |
| Barcelona | La Rambla: a two-row pedestrian promenade through the middle |
| Berlin | Long yellow trams, a blue cycle lane and traffic waves at dusk |
| Buenos Aires | The Puerto Madero dock, crossed only on the Puente de la Mujer |
| México City | Paseo de la Reforma: bike lanes both sides, and a central barrier that can only be crossed at three roundabout islands |
| Belgrade | Three bridges over the Sava and surges of traffic on both banks |
| Rome | A labyrinth of winding streets, alleys and piazzas; the photo spots are in the piazzas |
| Tbilisi | The first express lane |
| Rio de Janeiro | Scooters and buses along the Copacabana wave mosaic |
| Santiago | A very fast two-way cycle track; five lanes without a rest |
| Lima | One great avenue; go through nine lanes of traffic, or over the Puente de la Paz among fast cyclists |

The owner's brief for each city is in [level-review.md](level-review.md).

The levers for difficulty, roughly in order of effect: number of consecutive lanes without a safe row, `speed`, the lower bound of `gap`, `wave`, `express`, how few crossings a barrier has, and `time`.

## Traffic speed

Each city's `trafficSpeed` multiplies every stream's base speed after the layout is built. It defaults to 1. This includes Rome's winding streets, both directions of cycle traffic, express vehicles and Lima's bridge. Stop-and-go traffic keeps its rhythm and scales its speed throughout the cycle. Vehicle spacing stays fixed, so the interval between express vehicles increases as they slow down.

The target for Lima is the feel of Barcelona before the speed reductions. Barcelona itself now runs at 70% of its old speed, so a gap in its fastest lane lasts about 43% longer. The walker, clocks and layouts are unchanged.

## Checking a change

```bash
node tools/verify.mjs
```

For every photo spot, twelve starting moments and four screen shapes (phone, tablet, desktop, wide: the field's width differs on each), plus two tall phones with deeper rows in Rome and Lima, where the depth changes the collisions, it searches for a safe route, using a deliberately slow player (one action per 0.2 s) with a safety margin around the walker. It prints, per city, the **slack** for its tightest screen: the largest margin (in cells) at which every start still has a route. Bigger is easier. It fails if any city drops below 0.2. It takes a couple of minutes; `node tools/verify.mjs lima` checks one city and prints a line per screen shape.

The search stays off the zebra crossing, so the proof never relies on traffic reacting to the player.

The original ten-city route check gave these results before and after the 18 December 2026 speed changes. Slack is measured in cells.

| City | Speed reduction | Original slack | Revised slack |
| --- | ---: | ---: | ---: |
| Copenhagen | 5% | 2.0 | 2.0 |
| Paris | 15% | 1.75 | 1.75 |
| London | 20% | 1.5 | 1.5 |
| Barcelona | 30% | 1.3 | 1.3 |
| Buenos Aires | 30% | 1.15 | 1.15 |
| México City | 35% | 1.0 | 1.0 |
| Rome | 40% | 0.9 | 1.0 |
| Tbilisi | 45% | 0.9 | 1.0 |
| Santiago | 45% | 0.7 | 1.0 |
| Lima | 50% | 0.7 | 1.0 |

On the expanded route, Geneve and Amsterdam each measure 1.75 cells of slack. Berlin, Belgrade and Rio de Janeiro each measure 1.3.

Slack measures physical clearance. Slower traffic gives players more time to react even when the distance between vehicles stays the same. Compare the new Barcelona and Lima in a human play-test to judge whether the difficulty target has been met.

`MARGINS` in `tools/verify.mjs` is the scale of slack values tried; it is finer than it used to be, so a full run takes several minutes.

To play one city directly, open `index.html?city=7`.
