# City Stars

A **City Star** is a character who represents a city. Each City Star appears once per attempt until you earn that city’s **gold star**. After two to six seconds of active play, the character appears for three seconds. Tap or click the character or the gold star above them, or press **C**. A gold burst confirms collection. Missing a star never blocks a stamp. Replay the city for another chance.

## Meet the City Stars

Open [the portrait sheet](../dev/visitors.html) on the local server to compare full and small sizes. The artwork in `js/gfx/visitors.js` consists of original SVG shapes. All fifteen City Stars stand still on walkable ground. Only the star and its sparkle animate, unless reduced motion is enabled.

| City | City Star |
| --- | --- |
| Copenhagen | Little Mermaid |
| Geneve | Watchmaker |
| Paris | Édith Piaf |
| Amsterdam | Anne Frank |
| London | King's Guard |
| Barcelona | Antoni Gaudí |
| Berlin | Raver |
| Buenos Aires | Carlos Gardel |
| México City | Frida Kahlo |
| Belgrade | Tito |
| Rome | Roman centurion |
| Tbilisi | Georgian dancer |
| Rio de Janeiro | Samba dancer |
| Santiago | Andean condor |
| Lima | Alpaca |

## Behaviour

- `js/stars.js` tracks a single attempt across lost lives and turns. Only idle and hopping time advances the timer. Pauses, photos, deaths and handoffs hide it and freeze the timer.
- `standingSpot()` in `js/stars.js` picks the spot from every walkable cell in view: pavements, medians, quays, islands, bridges, Lima’s footbridge and Rome’s alleys and piazzas. It excludes photo spots, zebra kerbs, cycle ramps, checkpoints, the walker’s starting place and the edge column of each row. It prefers cells at least two rows or two columns from both walkers when the City Star appears.
- `js/star-ui.js` anchors the City Star at the projected ground height, with a contact shadow. On a cell with traffic directly in front, it stands at the back of the cell so nearer vehicles pass in front of it. It fades to 35% opacity while a walker is within one cell, so it never hides the walker, and stays collectable. The City Star hides during a pause or handoff and returns to the same spot. If rotation changes the grid, the game picks a new spot and preserves the remaining time. The target is at least 48 CSS pixels square. The canvas retains pointer capture so a drag can start on a City Star.
- `js/main.js` saves a unique city ID in the `stars` array of `walker.save.v1` immediately on collection. Both modes share it. Older saves start with an empty collection. Blocked storage keeps progress in memory until reload. Stars grant no points and have no effect on traffic or progression.
- The route shows the total and a portrait beside each collected city. The victory passport repeats the portraits. The Encounters album reads the same saved stars, so earlier encounters count automatically. Each gold portrait opens a close-up with an entrance animation and a two-line note about the City Star, from `visitorNote()` in `js/gfx/visitors.js`.

## Checks

Run `node tools/stars.test.mjs` for expiry, retry, save handling and City Star placement across fifteen cities, six field widths and both modes, including clearance from the walker on every row. With Walker running locally, run `node tools/stars-browser.mjs` for pause, handoff, drag rejection, keyboard, touch, mouse, storage failure and reload. It advances controlled frames and draws selected frames for screenshots. Set `CHROMIUM_PATH` to the installed browser if needed.
