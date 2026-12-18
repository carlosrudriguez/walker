# City stars

Each uncollected city offers one visit per attempt. The visitor appears after two to six seconds of active play, for three seconds. Tap or click the guest or their star, or press **C**. A gold burst confirms collection. Missing a star never blocks a stamp. Replay the city for another chance.

## Visitors

Open [the portrait sheet](../dev/visitors.html) on the local server to compare full and small sizes. The artwork in `js/gfx/visitors.js` consists of original SVG shapes. All ten guests stand still on the pavement. Only the star and its sparkle animate, unless reduced motion is enabled.

| City | Guest |
| --- | --- |
| Copenhagen | Little Mermaid |
| Paris | Édith Piaf |
| London | King's Guard |
| Barcelona | Antoni Gaudí |
| Buenos Aires | Carlos Gardel |
| México City | Frida Kahlo |
| Rome | Roman centurion |
| Tbilisi | Georgian dancer |
| Santiago | Andean condor |
| Lima | Alpaca |

## Behaviour

- `js/stars.js` tracks a single attempt across lost lives and turns. Only idle and hopping time advances the visit. Pauses, photos, deaths and handoffs hide it and freeze the timer.
- `js/star-ui.js` anchors the guest to the near pavement at the projected ground height, with a contact shadow. The position excludes the starting area, cycle ramps and checkpoint cells. The visitor hides during a pause or handoff and returns to the same spot. If rotation changes the grid, the game picks a spot on the new pavement and preserves the remaining time. The target is at least 48 CSS pixels square. The canvas retains pointer capture so a drag can start on a guest.
- `js/main.js` saves a unique city ID in the `stars` array of `walker.save.v1` immediately on collection. Both modes share it. Older saves start with an empty collection. Blocked storage keeps progress in memory until reload. Stars grant no points and have no effect on traffic or progression.
- The route shows the total and a portrait beside each collected city. The victory passport repeats the portraits.

## Checks

Run `node tools/stars.test.mjs` for expiry, retry, save handling and visitor placement across ten cities, six field widths and both modes. With Walker running locally, run `node tools/stars-browser.mjs` for pause, handoff, drag rejection, keyboard, touch, mouse, storage failure and reload. It advances controlled frames and draws selected frames for screenshots. Set `CHROMIUM_PATH` to the installed browser if needed.
