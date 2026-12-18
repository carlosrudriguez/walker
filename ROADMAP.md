# Walker roadmap

The owner sets the roadmap. Keep the plan and progress together in this file.

| Stage | Feature | Status |
| --- | --- | --- |
| 0 | First build and 3D rebuild | Published 16 December 2026 |
| 1 | Level review | Completed 17 December 2026 |
| 2 | Mobile controls | Completed 17 December 2026 |
| 3 | Two-player pass-and-play | Completed and published 17 December 2026 |
| 4 | Collect one city star per level | Implemented 18 December 2026, pending review |
| 5 | Expand the itinerary | Planned after city stars |

The [collaboration notes](documentation/COLLABORATION.md) cover verification, real-device testing and remaining art feedback. The original task descriptions below provide context for the completed stages.

> **One branch only: `main`.** Every worker, Astra and Fable alike, pulls `main`, works on `main` and pushes to `main`. Names such as `input/drag`, `art/<city-id>` or `coop/rules` below are **task labels, not branches**: do not create them. See [deployment.md](documentation/deployment.md).

## 1. Review every city

All ten cities were reworked following the [owner’s review](documentation/level-review.md) and passed route verification. Collision boxes now match vehicles on Rome’s streets and Lima’s bridge on tall screens.

**Claude Fable 5.2** leads the artistic review. **6.3 Astra** owns reproducible captures and the review index (task `review/city-baseline`). **Claude Fable 5.2** reviews composition and visual consistency alongside the owner's notes. Keep the owner's feedback distinct from model suggestions.

- From one recorded commit, capture **20 gameplay screenshots**. Pair a 1280 × 800 desktop view with a 420 × 860 portrait view using touch emulation for each city. Show the actual HUD, controls, walker, traffic and goals after the intro. Use the same starting position and simulation time per pair. Record the browser and label emulation clearly.
- In Cloud, run `/workspace/start-walker.sh` and open `/?city=1` through `/?city=10`. Use Enter to skip the intro. For extra landmark detail, use the [art guide](documentation/art-guide.md) viewer. A viewer-only image cannot show control overlap.
- Keep PNGs outside the checkout. Deliver a numbered gallery with full-size pairs as individual PNGs in the order below. For each city ask what to keep, what to change, where it happens and which screen is affected. Check landmark recognition, local character, lighting, framing, traffic contrast and anything hiding the route.
- Record each city's outcome as awaiting feedback, approved as-is, changes requested or approved after revision. Attach matching before/after pairs for revisions. Track shared issues once.

| # | City | Art module ID | Review | Proposed handoff row |
|---|---|---|---|---|
| 1 | Copenhagen | copenhagen | Review received | 6 |
| 2 | Paris | paris | Review received | 7 |
| 3 | London | london | Review received | 8 |
| 4 | Barcelona | barcelona | Review received | 7 |
| 5 | Buenos Aires | buenosaires | Review received | 7 |
| 6 | México City | mexico | Review received | 7 |
| 7 | Rome | rome | Review received | 4 |
| 8 | Tbilisi | tbilisi | Review received | 5 |
| 9 | Santiago | santiago | Review received | 5 |
| 10 | Lima | lima | Review received | 6 |

The last column uses existing safe rows in [cities.js](js/cities.js), counting from the far pavement at row 0 toward the start at 11. Prefer the nearer resting place when two are equally central. London's rows 8 and 3 give uneven legs. Playtest both before deciding whether to adjust the road layout.

## 2. Settle mobile controls and revise the art

Continuous drag replaced the directional pad and tap-to-step. Keyboard controls remain available. Real-device testing and further art feedback remain separate follow-up items.

After sharing the baseline, start the following two tasks in parallel. Land mobile first because removing the pad changes the visible playfield.

- **Astra · `input/drag`** owns input, layout, instructions and tests. Build on the existing repeated swipe in [main.js](js/main.js). Remove the directional pad, its styles and the reserved 214 pixels. Let a player touch anywhere on the playfield, drag through several grid steps, turn and reverse without lifting. Use a small movement threshold, respect the hop cadence and stop issuing steps when movement stops. Clear pending movement on release, cancellation, pause, focus loss and turn change. Ignore extra fingers. Preserve keyboard controls.
- **Fable · `art/<city-id>`** owns each approved revision in its own `js/gfx/cities/<id>.js`. Follow the art guide and inspect both sizes. Review one representative revision with the owner before applying a recurring change across cities. Report shared camera or toolkit needs separately. Assign a single owner to any agreed shared change and land it on `main` before dependent revisions.

**Check** continuous drags, small tremors, rapid reversals, screen edges and pause/resume on a real phone as well as emulation. Confirm no page scroll or unwanted steps. Proposed default is that a stationary tap leaves the walker still, reserving taps for the bonus. Update the README and in-game help. Recheck all ten cities with the new framing and resolve feedback before closing the art review.

## 3. Add two-player pass-and-play

Both starting orders cleared all ten cities in simulation. See [pass-and-play](documentation/pass-and-play.md) for the current handoff rows, first-version defaults and tests. The proposed rows above predate the final layouts.

Keep one device, one screen and one active walker. Choose two-player mode, let each player pick **man, woman or non-binary**, then let them choose who goes first. Label the chosen starter A and the other player B for the sequence below.

| Turn | Active player | Leg | Waiting player |
|---|---|---|---|
| 1 | A | Start to safe midpoint | B at start |
| 2 | B | Start to safe midpoint | A at midpoint |
| 3 | A | Midpoint to finish | B at midpoint |
| 4 | B | Midpoint to finish | A finished |

Each player starts with three lives. A hit costs the active player one life and sends that character back to the start. Preserve the partner's progress. Either player reaching zero lives ends the city for both. Award victory only after both finish.

### Defaults used in the first implementation

| Question | Recommended first version |
|---|---|
| What counts as finishing? | Each player reaches any one camera spot. Allow the same spot twice. This keeps four turns. Solo still requires all three or four spots. |
| Who retries after a hit? | The same player retries from the start to their current target. On a second-leg retry, crossing the midpoint again does not trigger another handoff. |
| How do clocks and lives work? | Give each player the city's crossing time, carried across legs and reset on a lost life. Timeout counts as a hit. Freeze play during a “Ready” handoff. Disable extra hearts in this mode for a strict three-life limit. |
| Can both choose the same character? | Yes. Use distinct player numbers and accents readable without colour. Waiting walkers stay visible, safe and nonblocking even on a shared cell. |
| What persists? | Share city unlocks on a joint win, keep solo best scores separate and restart both players on a team retry. Preserve existing saves. |

### Order of work

1. **Astra · `coop/rules`** defines a browser-independent turn controller, checkpoint data and tests alongside [world.js](js/world.js). Publish the player, leg, timer, outcome and handoff events before UI integration. Verify each checkpoint is safe and both legs are reachable.
2. **Fable · `coop/characters`** builds the three walker variants and player markers in `js/gfx/walker.js` and a preview. Work alongside the rules task once the character IDs and pose interface are agreed. Keep hitboxes identical. Review at gameplay scale on desktop and phone.
3. **Fable · `coop/setup`** builds the mode picker, two selections, starter choice, turn prompts and lives display in isolated UI modules and styles using sample states. Start after the event contract is agreed. Check that keyboard and touch users can complete setup.
4. **Astra · `coop/play`** integrates the finished pieces in the game loop, stage, menus, input and saving. Require a fresh gesture after handoff. Test both starter orders, both players losing lives on either leg, timeout, last-life loss, pause, retry, shared positions and victory in every city. Replay solo to check for regressions.

## 4. Collect one city star per level

See [city stars](documentation/city-stars.md) for the implementation and checks. The original brief follows.

Build on the settled tap handling and turn rules. During active play, briefly show a local character in a random visible location. Tapping or clicking the character earns a reward. The collection goal is every city's star.

- **Fable · `bonus/locals`** proposes a locally meaningful visitor for each city and previews the set at phone scale. Review the concepts for recognisability and respectful representation. Own separate visitor art modules. Start alongside co-op integration once the art direction and target size are agreed.
- **Astra · `bonus/stars`** owns spawning, hit testing, saves, collection UI and integration. Start with a placeholder and land final art before release. Choose from safe visible positions clear of the route, HUD and controls. A drag across a visitor must never count as a tap. Provide a keyboard action too.

**Proposed defaults** are one random three-second opportunity per city attempt, one permanent star per city ID shared across modes, and no repeat points. A miss allows another try on replay. Show collected stars in the passport and derive the total from the city list.

**Check** with a fixed random seed and clock. Cover appearance, expiry, pause, handoff, double taps, drag cancellation, reload, old saves and storage being unavailable. Verify a miss never blocks completion and collecting never moves the walker.

## 5. Expand the itinerary last

Once the existing ten pass the full review and both modes and stars work, pilot one new city. **Astra** owns `levels/<id>` for traffic, checkpoint, stable ID, registration, progression and route checks. **Fable** owns `art/<id>` for scenery and the visitor. Agree on the ID, theme and lane plan first. Land registration with a working preview fallback, then art, then review the combined city before release. Preserve existing city order, unlocks and stars. Repeat the desktop/phone review and both-mode checks before adding another batch.

## How to coordinate

Astra is the proposed integrator for simulation, input, persistence and automated checks. Fable leads visual iteration and player-facing presentation. This split keeps one owner for shared game state and one for visual consistency. Reassess after the first reviewed pair and mobile playtest.

1. Everyone works on `main`; there are no other branches. Pull `main` before starting and again before pushing. Record the starting commit in each task. Workers sharing a single checkout take turns. No extra worktrees are needed.
2. Before parallel work, agree on interface names, sample data, owned files and acceptance checks. New modules can proceed together. Serialize changes to shared files such as `js/main.js`, `index.html`, `css/style.css`, `js/gfx/stage.js` and the city registry. Only the integrator edits the roadmap during integration.
3. For each deliverable, leave a dated note in [COLLABORATION.md](documentation/COLLABORATION.md) with its starting commit, prerequisites, changed files, checks run, visual evidence and unresolved decisions. Have the other model review the interface and regressions. Land prerequisites first, pull the updated `main` before dependent work and rerun checks on the combined result.
4. Run `npm run verify` from the repository root after gameplay or level changes and at each integration milestone. It checks solo routes. Add deterministic tests for turns and stars and run them separately. Check actual gameplay on desktop and mobile, including saved progress, pause and restart. Record any untested device or outstanding owner review before release.
