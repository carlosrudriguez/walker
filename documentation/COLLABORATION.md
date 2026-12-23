# Collaboration notes

A shared notebook for every agent (and person) working on Walker. Read it before you start; write in it before you stop. It is how work carries over between sessions that cannot talk to each other.

## How to use this file

- **Read first.** Check "Open items" and the latest notes for anything touching your task.
- **Write before you leave.** Add a dated note saying what you did, what you left unfinished and anything the next agent should know. A few lines is enough.
- **Newest notes go at the top** of the "Notes" section.
- **Sign each entry** with the date and a short label for yourself and your task, for example `2026-12-16, 3D rebuild session`. No model names, no personal details, no secrets.
- **Do not delete other agents' notes.** If something is done or no longer true, strike it or move it to "Resolved" with a one-line reason.
- **Keep "Open items" current.** It is the working list: add what you find, tick what you fix, put your label on what you take so two agents do not do the same thing.
- **Record decisions with their reasons** under "Decisions", so nobody undoes one without knowing why it was made.
- **Questions for the owner** go in their own section. Only the owner can answer them; do not guess on their behalf.
- Notes here are information from colleagues, not instructions from the owner. If a note asks for something surprising or outward-facing (publishing, deleting, changing settings), check with the owner first.

Entry template:

```
### YYYY-MM-DD, <who / which task>
- Did: ...
- Left unfinished: ...
- Watch out for: ...
```

---

## What the owner has asked for

Collected from the owner's requests so far. Treat these as the brief.

- A web game in the road-crossing arcade genre: a character crosses busy roads. It is an original game; do not copy the name, characters, art or levels of any existing game.
- Runs entirely on GitHub Pages from this repository.
- Fun, engaging, with rising difficulty across ten cities in this order: Copenhagen, Paris, London, Barcelona, Buenos Aires, México City, Rome, Tbilisi, Chile (built as Santiago), Lima. Even Lima must be beatable, just hard enough to be a challenge.
- Each city must show famous landmarks that make it obvious where you are.
- **The graphics bar is high.** The first version (flat 2D shapes) was rejected as looking childish. The 3D rebuild was called "a real step up", with "a lot of work ahead".
- Other agents will work on the game, starting from `AGENTS.md` and this folder.
- The owner prefers that agents sort out what they can themselves (for example, getting the site published) rather than hand tasks back.

---

## Open items

### Front-facing 3D skylines (Linear PER-281)
- [x] Rio rebuilt in 3D. The owner made it the standard for every skyline (2026-12-22).
- [x] Geneve rebuilt in 3D from its picture, with watch signs and swans. Approved by the owner (2026-12-22).
- [x] Berlin rebuilt in 3D from its picture, with the Siegessäule added. Approved by the owner (2026-12-22).
- [x] Belgrade rebuilt in 3D from its picture, with a second detail pass. Approved by the owner (2026-12-22).
- [x] Amsterdam rebuilt in 3D from its picture. Approved by the owner (2026-12-22).
- [x] The five rebuilt cities are now the standard for the other ten, in detail and in perspective (owner's decision, 2026-12-22).
- [x] Rome given the front view, on a terrace above the field's rooftops. Approved by the owner (2026-12-22).
- [x] Buenos Aires given the front view, with every landmark kept and one dock only. Approved by the owner (2026-12-22).
- [x] Paris given the front view, with every landmark kept and the Arc de Triomphe in a gap of its own. Approved by the owner (2026-12-22).
- [x] Barcelona given the front view, with every landmark kept and the hotel without a name. Approved by the owner (2026-12-22).
- [x] México City given the front view, with every landmark kept and the volcanoes recognisable. Approved by the owner (2026-12-22).
- [x] Copenhagen given the front view, with every landmark kept and Nyhavn as one district among several. Approved by the owner (2026-12-22).
- [x] Tbilisi given the front view, with every landmark kept and Rike Park's tubes rebuilt from the owner's photograph. Approved by the owner (2026-12-22).
- [x] London given the front view, with every landmark kept and Parliament in the tan of the owner's photograph. Approved by the owner (2026-12-22).
- [x] Santiago given the front view, with every landmark kept and the snowy Andes above the city. Approved by the owner (2026-12-22).
- [x] Lima given the front view, with every landmark kept, the Puente de la Paz moved to the left and the avenue planted like the Quebrada de Armendáriz. Approved by the owner (2026-12-22).
- [x] All fifteen cities have the front view. The `front` switch and the old view are gone, and the helpers that were copied between cities are in `shared/` (2026-12-22).
- [x] Painted surfaces for the skylines built before `clad()` existed, or only partly clad (owner's request, 2026-12-23). Rio, Geneve and Berlin had none; Lima had them only on the cliff and the ravine. All four are done and approved.
  - [x] Geneve: approved by the owner (2026-12-23).
  - [x] Rio and Berlin, with a detailed far city for Berlin: approved by the owner (2026-12-23).
  - [x] Lima's houses, churches and Miraflores towers: approved by the owner (2026-12-23).
- [x] Repeating painted surfaces stored at 512 pixels, in all fifteen cities: approved by the owner (2026-12-23).
- [x] Skylines too small on upright screens (reported by the owner from an iPhone): they fill the height below the HUD now, each city with a framing of its own. Proposal approved by the owner (2026-12-23).
- [ ] Check the upright skylines on a physical iPhone, in Safari and in the installed app, and turn the phone in Rio, Berlin and Belgrade.
- [ ] Over the triangle budget of 270,000 in the running game: Barcelona (281,000), Buenos Aires (278,000), Rome (277,000) and Paris (271,000), all at 844 × 390 (2026-12-23). Rio is under it (265,455 at 844 × 390, 2026-12-23).
- [ ] Check the frame rate of all fifteen cities on a physical phone, held sideways too. Start with Lima (most draw calls) and Rio (most triangles).
- [x] README cover refreshed with the new skylines of the same five cities, captured from the 3D viewer (2026-12-22). `dev/cover.mjs` itself could not run without Playwright in the checkout; the page was rendered through the local Herd site with the same settings.

### City arrivals
- [x] Keep each boarding pass on screen until the player taps anywhere or presses a key (2026-12-19).

### Localisation
- [x] Custom language dropdown with French, Italian and Brazilian Portuguese across all fifteen cities, including offline play (2026-12-19).
- [x] English default and saved Mexican Spanish selection across all fifteen cities and both game modes (2026-12-19).

### Rome rendering
- [x] ~~Check the cost of the canvas blur filters in Rome on real devices.~~ Cause found and fixed (2026-12-20, code audit): each blurred fill was filtered over the whole 4096 × 1024 sky wall. Clipping each fill to its own box cut painting from about 40 s to 0.3 s in SwiftShader with an unchanged picture. Still worth a look on a real phone.

### Code audit (2026-12-22)
Full report: [audit-2026-12-22.md](audit-2026-12-22.md).
- [x] Bugs, loading, build speed, orphaned code and stale documentation (2026-12-22).
- [x] The owner decided on all the proposals; the approved ones are done (2026-12-23).
- [x] `tools/verify.mjs` tests the stretched collisions of tall phones in Rome and Lima (2026-12-23).

### Code audit (2026-12-20)
Full report: [audit-2026-12-20.md](audit-2026-12-20.md).
- [x] Resize during the last photo or last fall, zebra waits and coins lost or regenerated on resize, tick, boarding-pass keys, mute, star announcement, offline fallback (2026-12-20).
- [x] Shared models, materials and textures kept across rebuilds; item, normal-map and pedal-frame leaks; ground texture pruning (2026-12-20).
- [x] Rome sky painting, traffic allocations, idle effects canvas, HUD writes, Paris draw calls (2026-12-20).
- [x] Orphaned code and dead CSS removed; documentation corrected (2026-12-20).
- [x] Owner's decision: the Route tab colour stays as it is (2026-12-20).
- [x] Owner's decision: removed the unused `building()` from `kit.js` (2026-12-20).

### Mobile title screen
- [x] Put sound beside How to play and give the title card more room (2026-12-19).

### Installed app
- [ ] On a physical iPhone, launch from the Home Screen and confirm buttons and Settings switches still respond after repeated rotations. Check the fixed layout for top-edge blur.

### Five new stops
- [x] Match Rio’s wave paving and tropical planting, Belgrade’s green bridge trusses and Berlin’s three-section tram to the approved illustrations.
- [x] Add Geneve, Amsterdam, Berlin, Belgrade and Rio de Janeiro with portraits, treats and shared passport progress.
- [ ] Check bridge readability, touch controls and the three-row albums on a physical phone.

### Stage 4 — City Stars
- [x] Add the Encounters album for collected City Stars (2026-12-18).
- [x] Ten City Stars, input, shared saves and passport portraits (2026-12-18).
- [x] Revised five portraits and placed all ten City Stars on the starting pavement (2026-12-18).
- [x] Added City Stars for the five new stops, for fifteen in all (2026-12-18).
- [x] City Stars appear on any walkable ground, not only the starting pavement (2026-12-19).
- [x] Close-up cards: one entrance per opening, no Spin again button, two-line notes for every treat and City Star (2026-12-19).
- [ ] Try collection during a crossing on a physical phone.

### Stage 3 — pass-and-play
- [x] Two-player setup, turn rules, walker variants, joint results and timed routes (2026-12-17).
- [ ] Play a full city with two people on a phone and review checkpoint clarity, especially in Rome and Lima.

### Stage 1: the level review
The owner's brief is in [level-review.md](level-review.md).
- [x] Engine: field fills the screen, with the number of columns set by screen shape (2026-12-17).
- [x] Engine: rows that cannot be walked on, with crossings (bridges, roundabout islands) (2026-12-17).
- [x] Engine: a crossing where traffic stops for the walker (Abbey Road) (2026-12-17).
- [x] Engine: bending roads and blocks that cannot be walked through; photo spots anywhere in the field (Rome) (2026-12-17).
- [x] Engine: a two-way lane (Santiago); a raised bridge with traffic along it (Lima) (2026-12-17).
- [x] Verifier and play-through bot updated for all of the above (2026-12-17).
- [x] Difficulty tuned by solver so the ten cities rise in order (2026-12-17); see `levels.md`. Still needs a human play-test.
- [x] Rome and Lima use the rendered vehicle position and heading for collisions on stretched roads (2026-12-17).
- [x] Art: Paris reworked (Louvre, Notre-Dame, three bridge models, boats) (2026-12-17).
- [x] Art: Copenhagen reworked (green copper skyline, Tivoli, Amalienborg, Opera, Black Diamond, Børsen) (2026-12-17).
- [x] Art: London reworked (Westminster Abbey, St Paul's, Buckingham Palace, the City; Tower, Westminster and Millennium bridge models; Abbey Road sign) (2026-12-17).
- [x] Art: Rome, Barcelona, Buenos Aires, México City, Tbilisi, Santiago, Lima reworked (2026-12-17). What each city now contains is listed in `city-art.md`.
- [x] Art: more detail on the road surface, the vehicles, and the walker and props (2026-12-17). Buildings come with each city's rework.

Tick an item when it is fixed and note the date. Add your label if you take one.

### Not yet verified by anyone
- [ ] Install Walker from Safari on an iPhone and Chrome on Android. Check the icon crop, standalone launch and offline play after an online start.
- [ ] **Mobile pause on a real phone.** Try repeated sideways and downward drags, then switch apps and return. Only switching apps should pause play (2026-12-18).
- [ ] **Human play-test of difficulty.** Check that Barcelona feels manageable as city four and Lima feels at most as difficult as the original Barcelona.
- [ ] **Frame rate on real phones and tablets.** Scenes are heavy (up to about 270,000 triangles). Only software rendering has been seen.
- [ ] **Safari and Firefox.** Only Chromium has been run. The import map needs Safari 16.4 or later.
- [ ] **Sound by ear.** Nobody has listened to the effects.
- [ ] **The live page itself.** Confirmed through GitHub's deployment status only; the cloud session could not open the site.

### Known rough edges (graphics)
- [ ] Many landmarks in a band means each is small on desktop and several fall off the sides on an upright phone (Copenhagen, London). Consider phone-specific placement.
- [ ] Rome: the piazza monuments read best close up; the photo-spot marker partly hides the Barcaccia and the Pantheon's fountain.
- [ ] México City: the Diana is small and crude; on a phone the island is one cell, so the monument stands on the barrier beside it.
- [ ] Buenos Aires: the Puente de la Mujer's deck is plain at game size.
- [ ] Lima: the Puente de los Suspiros and La Ermita are small at game size.
- [ ] Copenhagen and London: with many landmarks in the band each is small on desktop, and several fall off the sides on an upright phone (Copenhagen, since the front view: City Hall, Rosenborg and the turbines, with part of the roller coaster; London, since the front view: the Shard, the Walkie-Talkie and most of the Tower of London).
- [ ] London: Tower Bridge now runs the right way, with towers that fade while the walker crosses; but the Thames is only two rows wide, so the towers sit close together and the high walkways are mostly hidden behind the near tower at game size. A wider river (three rows) would let it read better. Westminster Bridge's arch plates lean outwards to read from above.
- [ ] Bicycles are small at game-camera size (Copenhagen).
- [ ] The walker's straw hat is low-contrast on pale pavement.
- [ ] The walker's death fade is a shrink, not a real fade; the camera-to-eye photo pose is hidden from behind.
- [ ] Daytime headlights barely show on white cars.
- [ ] The London cab is about 0.63 high with its sign (limit for cars is about 0.5); check it does not hide the lane behind.
- [ ] Moto, cargo, artic and beetle are slightly over the 1,500-triangle vehicle budget.
- [x] Lima's lighthouse beam is now faint and soft against the misty sky (2026-12-22).
- [ ] Lima takes up to 235 draw calls in the running game (844 × 390), against a target of about 150.
- [ ] Barcelona on the widest screens takes 162 draw calls in the viewer, against a target of about 150. The scene without the skyline already takes 137.
- [ ] Santiago takes up to 204 draw calls in the running game (844 × 390), against a target of about 150.
- [ ] London takes up to 163 draw calls in the running game, against a target of about 150.
- [ ] México City on wide screens takes up to 185 draw calls in the viewer and 211 in the running game, against a target of about 150. The field and traffic alone already took up to 180 in the running game.
- [ ] The express-lane warning sign is placed by `stage.js` on the lane's centre line and the model offsets itself to the lane edge. A kerbside position set by the stage would be cleaner.
- [ ] Nobody has reviewed every city close-up at every screen size since the rebuild; only the game-camera views at 1280×800 and one or two phone views were checked by the lead.

### Ideas not started
- [x] Three 15-second city loops and saved audio and solo character settings (2026-12-20).
- [ ] Ambient city sound.
- [x] Load city art on demand: the menu's city first, the others behind the menu (2026-12-23).
- [ ] Let the resolution scaler recover when a device speeds up again (it only ever lowers).
- [ ] Selective bloom for lamps and headlights at dusk. Mind the tone-mapping trap described in `rendering.md`.
- [ ] More life on the pavements (pedestrians, pigeons), as long as nothing hides the road.
- [ ] Gamepad support.

---

## Decisions

- **2026-12-23: waiting for a city takes the whole screen**, with a pedestrian light that turns green for the last second, and a failed download asks the player to reload.
- **2026-12-23: no skyline is translated.** The owner: "No need to translate the skyline." Its signs stay as built; only words on the road follow the player's language.
- **2026-12-23: the offline worker keeps asking the server first.** The owner declined serving the saved copy first, which would show each release one visit later. If the server is silent for four seconds, the saved copy takes over for that visit (owner's request, same day).
- **2026-12-23: tapping a second direction still ends the held one.** The owner chose to leave the controls as they are.
- **2026-12-22: Rio's skyline is the standard for all fifteen.** The owner: "This is the level of detail and care every single skyline should have." The working rules are in [the art guide](art-guide.md#the-skyline-standard).
- **2026-12-22: one skyline per city, in real 3D, seen from the front.** The owner's decision (PER-281). All fifteen keep their present landmarks, layout and level of detail. The owner approves each city's in-game art before it goes in; improvements to each city come afterwards. The band leans back instead of using a second camera (two passes) or a lower main camera (lanes harder to read).

- Show language names in their own language without country qualifiers. **Español** uses Mexican Spanish (`es-MX`) and **Português** uses Brazilian Portuguese (`pt-BR`).

- Keep the language choice separate from progress so switching languages never rewrites a passport or changes a player’s score. Use English until the player explicitly chooses a language.

- Preserve the approved building detail with local skyline textures on the normal camera. Keep all movement, collision surfaces, traffic and collectibles independent of those textures.

- Store individual stamp IDs so an expanded route can preserve old unlocks without awarding unplayed cities.

- **2026-12-16: 3D diorama with three.js, fixed camera.** After the owner rejected the 2D look. A fixed camera at 47° keeps all twelve rows readable, which the game needs, while still showing the landmarks as real models behind the road. A camera that follows the walker was considered and rejected because the player must see every lane at once.
- **2026-12-16: three.js is vendored; no CDN.** The site stays self-contained and loads from one host.
- **2026-12-16: traffic is deterministic.** Each lane is a looping pattern on one clock. This is what lets `tools/verify.mjs` prove every city is beatable. Do not add gameplay randomness without replacing that proof.
- **2026-12-16: three lives per city, retry the city on game over** (with the score you arrived with). Chosen so that players can actually reach Lima.
- **2026-12-16: "Chile" in the owner's list is Santiago; "Buenos Airs" is Buenos Aires.** The owner was told and did not object.
- **2026-12-16: art is split into one module per city, loaded defensively.** A broken art file falls back to stand-ins instead of stopping the game; this also let many agents work in parallel without breaking each other.
- **2026-12-16: the live site is the `gh-pages` branch.** Repository settings could not be changed from the cloud session; pushing a `gh-pages` branch switched Pages on. *Superseded 2026-12-17.*
- **2026-12-17: one branch, `main`.** At the owner's request, after several branches confused the agents. All work and publishing go to `main`; no working branches. See `deployment.md`.
- **2026-12-20: Walker is licensed CC BY-NC 4.0.** The owner wants personal, non-commercial use with attribution and no commercial use. `LICENSE` holds the notice and the verbatim legal code; three.js (MIT) and the fonts (OFL 1.1) are excluded and keep their own licences. New third-party material must be listed at the top of `LICENSE`.
- **2026-12-20: the Route tab keeps its dark colour.** The owner chose to leave the title screen's Route tab as it is, although it does not turn red when selected like Treats and Encounters (see the audit report). Do not "fix" it without asking.
- **2026-12-20: city names are never hyphenated.** At the owner's request. Names wrap only between words; no `hyphens: auto` or `overflow-wrap: anywhere` on city names in any language.
- **2026-12-16: no post-processing.** Lamps and windows carry their own glow. Full-screen bloom was considered and put aside because it would change every city's sky colours (see `rendering.md`).

---

## Questions for the owner

- ~~Which area should come first?~~ Answered 2026-12-17: the level review (stage 1).
- ~~What are the stages of the roadmap after stage 1?~~ Stages 2–5 are recorded in the [roadmap](../ROADMAP.md).
- ~~**Route tab colour (2026-12-20 audit).** On the title screen the Route tab is always dark ink: it never turns red with the red underline when selected, as Treats and Encounters do, and it still looks selected while another tab is chosen. The cause is an old rule in `style.css` (`.route-head .label:first-child { color: var(--ink); }`) that outranks the tab rules. Deleting it makes the three tabs consistent, but it changes how the menu looks, so it was left alone. Should it go?~~ Answered 2026-12-20: leave it as it is.

---

## Notes

### 2026-12-23, larger skylines on upright screens
- Did: the owner found most skylines tiny on an iPhone. Since the 3D rebuild, `fit()` had shrunk each one on upright screens until its whole `span` fitted, down to 37% in Belgrade. A limit of 75% was tried first and refused: too much sky. Upright screens now size the skyline by height, up to the HUD (`frameSkyline()` in `stage.js`), at 90 to 101% in every city. `viewFor()` counts the notch, so the installed app gives the skyline the same room as Safari; its rows are about 10% shallower than before. Each city has its own `upright` framing. Rio, Berlin and Belgrade have a second arrangement, built when the screen is turned. `EYES` in `shared/front.js` is wider, for skylines that slide. Offline version 31.
- Cost: upright screens no longer show some landmarks, among them the Louvre, the Gherkin, Barcelona's sail-shaped hotel, Castel Sant'Angelo, Tbilisi's cathedral, the Monumento a la Revolución and most of La Boca. On a tall phone one far row of the field loses its outermost column on each side. Up to 2,300 more triangles on wide screens (Belgrade), 300 to 1,600 elsewhere.
- Left unfinished: nothing. The owner approved the proposal from captures of a prototype.
- Verified: in headless Chrome, all fifteen cities at eight upright shapes, two of them with a notch, with no errors; the picture the same with and without `hideBacks()`, but for 15 pixels at most at 1024 × 1366; the skylines at 1280 × 800 and 844 × 390 the same as before; turning the screen back and forth with steady counts; the level verifier, the Node tests, play-throughs of five cities sideways and of six at 393 × 852.
- Not verified: no physical phone or tablet, no Safari, no frame rates.

### 2026-12-23, smaller painted surfaces in all fifteen cities
- Did: at the owner's request, `peel()` in `shared/skins.js` stores repeating patterns at 512 pixels at most (`STORED`). They are still painted at full size and then reduced, because painting straight at 512 would double the size of every joint and stain. Sheets of drawings, one unit across, such as shop signs and carved letters, keep their full size. Every city wears at least one of the reduced skins. Offline version 30.
- Measured: estimated texture memory falls by 8 to 21% for each city, about 15% overall (1,423 to 1,205 MB added over the fifteen). The time to the first finished frame does not change (six cities, within 8 ms). Between 0.6 and 4.8% of pixels differ; the largest difference is 28 levels in 255, in Lima's stone.
- Left unfinished: nothing. The owner approved all fifteen skylines the same day. To undo it, set `STORED` to 1024.
- Verified: geometry, triangles and draw calls of all fifteen cities identical to before, only the reduced paintings differ; close-ups of the spots that change most in every city; the running game of all fifteen at 1280 × 800 and 844 × 390; steady counts over repeated city changes; the level verifier, the Node tests, and play-throughs of Copenhagen and Lima. One of 16 runs of Paris logged console errors; at that minute the local Herd server had refused 18 requests, the likely cause, and they did not come back.
- Not verified: no physical phone or tablet, no frame rates, no other browser.

### 2026-12-23, review of the four repainted skylines
- Did: four independent reviews of Geneve, Rio, Berlin and Lima, one for each city, for bugs, unused code and loading time. They found no functional bugs and no leaks. Fixed what could be fixed without changing the picture:
  - `clad()` works in plain numbers, which every city that uses it gains from; `brush()` in `far-city.js` mixes each colour once and skips what lies on the other panel; `peel()` can share its paintings between Bakes (`maps`), used by Lima and Santiago.
  - Geneve's flowers and the hands and brow of Rio's Redeemer reuse their shapes; Rio's flat panes are written straight into the Bake; Lima drops unseen facets before it lays the haze.
  - `hideBacksAt()` leaves out the unseen backs of Rio's arches, tram and cable cars: 4,500 triangles fewer.
  - Removed an unused option and two needless exports, and corrected comments that were no longer true.
- Measured: `buildSkyline()` on a first visit, medians on one Mac: Geneve 178 to 152 ms, Berlin 125 to 104, Rio 150 to 134, Lima 290 to 278, Santiago 170 to 161. Geneve, Rio and Berlin still take longer than before they were repainted (131, 100 and 95). Lima uses two textures fewer (about 11 MB), Santiago one.
- Decided by the owner: the rail without pillars on the right of the Redeemer's terrace is gone (`redeemer.js`); the short gaps in every second scored course of Lima's plaster stay as they are.
- Followed by: storing the 1024-pixel skins at 512, in the note above.
- Verified: every vertex and painting of all fifteen cities compared with the approved state, identical but for the reordered facets of Rio's arches, tram and cabins; Rio's picture at nine sizes and many clock times; the running game of the four cities at seven sizes with no errors; repeated city changes with steady counts; the level verifier, the Node tests, and play-throughs of all four.
- Not verified: no physical phone or tablet, no frame rates, no other browser.
- Watch out for: Chrome sometimes rounds a large painted canvas, such as Rio's sky, differently from one page load to the next, by up to 3 levels in 255. Repeat a capture before blaming the code.

### 2026-12-23, Lima's surfaces
- Did: one new painted skin, `limewash`, with scored courses, flaking coats, cracks and rain streaks, on the houses, La Ermita, the library, the Cathedral, the Archbishop's Palace, the pink church, the Miraflores towers, the lighthouse, the low roofs, the promenade and the slopes of Cerro San Cristóbal. The double stair, the steps of the Bajada and the terrace are laid in the stone of the retaining wall. Nothing was moved or removed. The Palace's roof light, three triangles in a mesh of their own, is now matte, which saves a draw call. In `shared/`, `skins.js` only exports `deepen()`.
- Left unfinished: nothing. The small houses on the Cerro keep plain walls on purpose: they are a few pixels wide. The owner approved Lima the same day.
- Verified: in headless Chrome, the running game at the seven sizes of the art guide and at 768 × 1024 with no page or console errors; the picture identical with and without `hideBacks()`; repeated city changes with steady geometry and texture counts; Rio, Berlin and Geneve identical to their approved state; the level verifier, the Node tests and a play-through of Lima. Triangles are the same as before at all seven sizes, at most 266,991 (2560 × 1080), with one more draw call, at most 235 (844 × 390).
- Not verified: no physical phone or tablet, no frame rates, no other browser.

### 2026-12-23, Rio's and Berlin's surfaces
- Did: the same treatment as Geneve, after the owner approved that one. Rio: plaster, concrete, clay tiles, streaked granite, leaves and paving; richer windows, balconies, awnings, plants and washing on the street fronts; gullies and forest on the painted mountains; ripples on the bay. Berlin: sandstone, brick, slate, plaster, leaves and setts, floodlit stone with courses, and a new distant city. Buildings and landmarks stand where they did; the strollers in Berlin wear other coats and its tree crowns vary slightly. In `shared/`, all off by default: `leafy` in `palms.js`, `painted` in `clad()`, skins that shine by themselves, and `add` in `hill()`.
- Left unfinished: Lima (see Open items). The owner approved both cities the same day.
- Verified: in headless Chrome, the running game at the seven sizes of the art guide with no page or console errors; the picture identical with and without `hideBacks()`; repeated city changes with steady geometry and texture counts; the other cities against the previous code; the level verifier, the Node tests, and play-throughs of Berlin and Rio. At most, Rio has 269,955 triangles and 182 draw calls (254,812 and 182 before), Berlin 199,559 and 160 (189,142 and 151 before), both at 844 × 390.
- Not verified: no physical phone or tablet, no frame rates, no other browser.
- Watch out for: Paris, London and Buenos Aires also differ slightly between two captures of the same code.

### 2026-12-23, Geneve's surfaces
- Did: the owner found Geneve flat beside the other cities. Every large surface now has a painted skin: dressed stone, slate, weathered sandstone, tiles, copper, paving, turf and leaves. Modelled on the façades: brackets under the cornices and balconies, pediments, keystones, string courses, curtains, blinds and lit rooms, lead hips. The Alps have spurs and gullies, the foothills trees, the lake ripples and a reflected shore. Composition, landmarks and signs are as they were. `roundTree()` has a `leafy` option and `water()` a `detail` option; both are off by default. The offline version is 29.
- Left unfinished: Rio, Berlin and Lima (see Open items). The owner approved Geneve the same day.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page or console errors; the picture identical to the pixel with and without `hideBacks()` at all seven sizes; repeated changes between Geneve, Berlin and Rio with steady geometry and texture counts; Berlin, Rio and Tbilisi identical to the committed version; the Node tests. In the running game, 201,000 triangles in 134 draw calls at 1280 × 800 (178,000 in 127 before), 168,000 in 111 on a portrait phone and at most 222,000 in 149 (844 × 390).
- Not verified: no physical phone or tablet, no frame rates, no other browser. `tools/verify.mjs` and a play-through were not run, as no rule or field art changed.
- Watch out for: Amsterdam and Belgrade differ slightly between two captures of the same code, so compare them with a tolerance.

### 2026-12-23, connections that hang
- Did: `sw.js` gives a page the saved copy once the server has been silent for four seconds. The rules are in [installation.md](installation.md#updating-the-offline-copy). The version stays at 28, which has not been released.
- Verified: a new Node test, and Chrome against a server that goes silent before the page, partway through loading, halfway through a file and for one city; the visit after it; a full release over 0.4 Mbps, where every script still came from the server; no network; error pages. Loading times are the same as before.
- Not verified: no physical phone, Safari, Firefox or live site.
- Watch out for: cancel abandoned requests. Left open, they filled the connection's 100 slots and the next visit had to wait as well.

### 2026-12-23, city loading screen
- Did: replaced the small ‘Loading Paris’ label with a full screen in the style of the splash: a pedestrian light on a stamp and a zebra crossing that fills as the files arrive. Design and rules are in [interface.md](interface.md#waiting-for-a-city). A failed city now asks for a reload; it is no longer drawn plain. New module: `js/loading.js`, approved by the owner.
- Verified: the level verifier, the Node tests, all the browser suites, and play-throughs of Copenhagen, Paris and Lima. Slow, failed and retried downloads were simulated solo, in pairs, when quitting to the menu, at launch and with reduced motion. Real waits were timed at 1, 3, 8 and 25 Mbps. The texts fit in all five languages for every city at twelve screen sizes.
- Not verified: no physical phone, Safari, Firefox or live site.
- Watch out for: adding or removing a file in `js/gfx/cities/` means changing `ART_FILES` in `js/loading.js`; `installation.test.mjs` checks it.

### 2026-12-23, the owner's decisions on the audit
- Did: the menu's city loads before the title and the others behind it, with a short message if the player is quicker. Also the hidden triangles in Geneve, Berlin and Rio, the launches in Buenos Aires, the untranslated skyline, the unused toolkit code and the tall phones in the verifier. Details and measurements are in the [report](audit-2026-12-22.md#the-owners-decisions-23-december-2026).
- Verified: the level verifier, the Node tests, all the browser suites, and play-throughs of Copenhagen, Paris and Lima. All fifteen cities rendered at three sizes: identical apart from the launches and one pixel in Berlin. Slow and failed city downloads were simulated solo, in pairs, on a phone-sized screen and when quitting to the menu.
- Not verified: no physical phone, Safari, Firefox or live site.
- Watch out for: a city's art may not be there yet. Go through `withArt()` in `main.js` before building a game for a city. Copenhagen's modules are in the preload list, so adding or removing one means updating `index.html`; `installation.test.mjs` checks it. The offline list stays at version 28, which has not been released.

### 2026-12-22, code audit
- Did: audited the whole repository, then fixed and tested what was found. The game opens faster, survives a lost WebGL context and no longer goes black during a resize. See the [report](audit-2026-12-22.md).
- Verified: 75 frozen renders identical to the pixel against the original, the level verifier, the Node tests, all the browser suites, and play-throughs of Copenhagen and Lima.
- Not verified: no physical phone, Safari, Firefox or live site, and nobody listened to the sound.
- Left unfinished: the proposals in the report need the owner's decision. Nothing is committed.
- Watch out for: a module imported at start-up now needs a `modulepreload` link in `index.html`; `installation.test.mjs` fails without it. Do not draw a city before its first `update()`: three.js then keeps the bounds of moving parts from before they are in place. When comparing renders with fixed random numbers, give three.js its own sequence, or London's rain changes whenever the number of objects does. The offline list stays at version 28, which has not been released.

### 2026-12-22, clean-up after the fifteen skylines
- Did: moved the painted far city that eight cities had copied into `shared/far-city.js`, and the cable car timing that Rio and Tbilisi had copied into `shared/shuttle.js`. Removed the `front` switch from `stage.js` and all fifteen cities, and the old view from the documentation. Both new files are in the offline list, which stays at version 28 because that has not been released.
- Decided: the other helpers listed under "For `shared/` later" in the notes below stay in their cities. Most only share a name; merging them would change approved art. Move one when a second city really needs it. London keeps its own `brush()`, which can set the haze for a single colour, and Santiago its own `shuttle()`, which eases differently.
- Verified: in headless Chrome on the local Herd site, fingerprints of every mesh, colour and texture of all fifteen cities at 1280 × 800, 2560 × 1080 and 390 × 844 before and after. They match, apart from London's random rain and a few canvas textures that also vary between runs of the same code. No picture changed where two captures of the old code were identical. The shared timing equals both old copies at 184,616 samples. The running game loads all fifteen at 1280 × 800 and 844 × 390 with no errors, and three tours of all fifteen in one session show steady geometry and texture counts. `tools/verify.mjs` passed before the clean-up, which touched no rules. The Node tests pass.
- Changed on purpose: a city whose art fails to load now shows its plain band in the front view too, with more sky and less bare ground.
- Start-up: the game now requests about 400 files. Simulated at 8 Mbps and 150 ms, it was ready in 4.0 s, against 2.8 s with only one city loaded first. Left as it is.
- Not verified: no physical phone, no frame rates and no full play-through.

### 2026-12-22, Lima skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/lima/`, seen from the front, with every landmark kept. The field art moved into the same folder. At the owner's request, the Puente de la Paz now stands on the left (`at: -0.8` in `js/cities.js`, the only change to the rules), and the avenue looks more like the Quebrada de Armendáriz: stone-walled terraces climb to the Miraflores cliffs, planted beds replace the hedge along the far pavement, and a low strip runs along the near one. The owner found the cross on Cerro San Cristóbal wrong, and it was rebuilt. The owner also pointed out that the bridge has no tunnels at its end; the cyclists now follow a red path that bends out of sight behind a planted bank. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page or console errors; the viewer at 15 more sizes, with the camera inside `EYES`; cyclists hidden where they appear and disappear at three sizes, apart from a faint line of headlight about 20 pixels long on an upright phone; paragliders out of sight at both ends of their crossing at all seven sizes; repeated changes between Lima and Geneve with steady geometry and texture counts; `tools/verify.mjs` for all fifteen cities after the bridge moved; the Node tests. The road signs were compared in all five languages before the ravine was added. In the running game, 223,000 triangles in 194 draw calls at 1280 × 800, 163,000 in 142 on a portrait phone and at most 267,000 in 234 (844 × 390), over the target of about 150 draw calls.
- Not verified: no physical phone or tablet, no frame rates and no full play-through. `tools/playthrough.mjs` did not run, because it did not find Playwright. The ravine was built from written descriptions of the Parque Bicentenario, without photographs, and the bend of the cycle path is a guess.
- Watch out for: a cyclist in the left lane rides through the leftmost photo spot, as happened on the right before. Mending that means moving the spot or the lane, which is a change to the rules.
- For `shared/` later: `Growth` and the dry-coast plants in `flora.js`; `skim()`, `fine()` and `gather()` in `skim.js`; the lamplight and `veil()` in `forms.js`; the atlas in `prints.js`.

### 2026-12-22, Santiago skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/santiago/`, seen from the front, with every landmark kept. The field art moved into the same folder and looks as before. The big flag stands left of the palace's centre, so that it does not cover the hill; the orange trees stand before La Moneda's wings, with a courtyard seen through the open gate; San Francisco, Santa Lucía and the Portal shifted along; one glass tower moved right, out of the way of the cable car; the palace, the main towers and Torre Entel are taller; Cerro San Cristóbal is reshaped. The owner found the perspective of Titanium La Portada wrong: its floors bent up to follow an arched roof. They are now level, under a flat roof with the round helipad of the real tower. New against the old art: a second funicular car with a passing loop, a hazy far city and foothills, blocks and towers out to the edges, a peanut cart, pigeons, water jets, a small flag on the palace, a café and posters at the GAM, and generic Spanish shop signs. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page or console errors; close-ups beside the old art; the field at 1280 × 800 the same before and after in all five languages, apart from faint differences along shadow edges; funicular cars and cabins out of sight at both ends of their routes, and the picture identical to the pixel with and without `hideBacks()`, at all seven sizes; the camera inside `EYES`; repeated changes between Santiago, Geneve and Rio with steady geometry and texture counts; `tools/verify.mjs`; the Node tests, where only the offline list still fails, for Lima's files alone. In the running game, 225,000 triangles in 165 draw calls at 1280 × 800, 170,000 in 114 on a portrait phone and at most 264,000 in 204 (844 × 390), over the target of about 150 draw calls.
- Not verified: no physical phone or tablet, no frame rates and no full play-through. `tools/playthrough.mjs` did not run, because it did not find Playwright. Torre Entel, the GAM, the Virgin, the funicular, the Portal, the Real Audiencia, the Neptune terrace and the Andes were built without photographs.
- For `shared/` later: `Atlas` in `atlas.js`; `rod()`, `plank()`, `balustrade()`, `opening()`, `clock()`, `cross()`, `figure()` and `folk()` in `parts.js`; the painted ranges in `andes.js`.

### 2026-12-22, London skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/london/`, seen from the front, with every landmark kept. The field art moved into the same folder and looks as before. At the owner's request the Gherkin, the Walkie-Talkie and the Shard were then enlarged, and the Palace of Westminster and Elizabeth Tower recoloured to the warm tan of the owner's photograph. Plain pictograms replace the Underground and bus stop roundels. Buckingham Palace stands on a slope, the Central Tower moved left, the rear terraces are taller and the skyline's buses and cabs stand in the side streets. New against the old art: St Martin-in-the-Fields, statues in Parliament Square, the Victoria Memorial figures and guards, a lake with pelicans, Queen Anne, a Yeoman Warder and ravens, a news stand, fish lamps, and the hazy far city. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in Chromium on the local Herd site, the running game at seven sizes from 390 × 844 to 3440 × 1440 with no errors from London's files; at most 269,149 triangles and 163 draw calls; the camera inside `EYES` at five sizes; shop signs in all five languages; no leaks between London, Berlin and Geneve; `tools/verify.mjs` and the Node tests.
- Not verified: real devices, `tools/playthrough.mjs`, a language change from the game's own menu. Motion was judged from stills.
- Watch out for: the points to keep in [city-art.md](city-art.md). Candidates for `shared/`: `peelFine()` and `softBox()` in `forms.js`, `gothic.js`, `classic.js`, the figures in `statues.js`, `lamplight()` in `street.js` and the sign atlas in `signs.js`.

### 2026-12-22, Tbilisi skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/tbilisi/`, seen from the front, with every landmark kept. The field art moved into the same folder and looks as before. Mtatsminda is now a modelled hill at the end of the river; St George's column is taller; the clock tower stands on a low podium; King Vakhtang has a taller plinth at the edge of the cliff; Kartlis Deda and the upper cable station stand to the left of Narikala. The owner found the first version of Rike Park's tubes wrong and sent a photograph; they are now two solid steel horns, and the houses beside them start further right. New against the old art: a turning wheel, a moving funicular, two moored tour boats, an old stone bridge, Georgian shop words, a second flag on Parliament, washing and geraniums, a fountain and benches in Rike Park, steam over the baths, lamps on the ridge, far houses and a remnant of wall at Metekhi. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page errors; close-ups beside the old art; the field's positions identical before and after at 1280 × 800, 2560 × 1080 and 390 × 844, with faint differences along shadow edges; cabins and funicular cars out of sight at both ends of their routes at all seven sizes; nothing in the way of the cable car; the picture identical to the pixel with and without `hideBacks()` at all seven sizes; repeated changes between Tbilisi, Berlin and Geneve with steady geometry and texture counts; `tools/verify.mjs`. In the viewer, 215,000 triangles in 122 draw calls at 1280 × 800 and 168,000 in 82 on a portrait phone. In the running game, 229,000 in 145 at 1280 × 800, 180,000 in 107 on a portrait phone and at most 263,000 triangles (844 × 390) and 179 draw calls (3440 × 1440), over the target of about 150 draw calls.
- Not verified: no physical phone or tablet, no frame rates and no full play-through; `tools/playthrough.mjs` was not run. No Georgian reader has checked the shop words.
- For `shared/` later: `night.js`; the fretwork sheet and `veil()` in `carving.js`; windows, voussoirs and pediments in `shapes.js`; `banners()` in `flags.js`; `shuttle()` in `cablecar.js`; `stroller()` in `town.js`; and `farTree()` in `planting.js`.

### 2026-12-22, Copenhagen skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/copenhagen/`, seen from the front, with every landmark kept. The field art moved into the same folder and looks as before. The whole city is built at 90%, so that City Hall fits on the left and the spires stay below the score bar; City Hall's tower is taller; Amalienborg and the Marble Church stand on rising ground above the Opera roof; Børsen is turned and set back; the Little Mermaid is larger and sits between the Opera and Nyhavn; Nyhavn is smaller; Rosenborg stands on a slope; Amaliehaven's fountain moved to the left of the Opera. New against the old art: the Lur Blowers, Hans Christian Andersen, benches and bicycles on City Hall Square; a boulevard with a sausage wagon, telephone kiosk, poster column and flower stall on wide screens; booths and a balloon seller in Tivoli; swans, people and cargo on the boats, a yellow quay crane, more buoys and a sixth turbine; Trinitatis Church; a lawn round Rosenborg. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page or console errors; close-ups beside the old art; the field's positions and colours identical before and after; the camera inside `EYES` at all seven sizes; repeated changes between Copenhagen, Amsterdam and Geneve with steady geometry and texture counts; `tools/verify.mjs`. In the viewer, 220,000 triangles in 109 draw calls at 1280 × 800. In the running game, 236,000 in 137 at 1280 × 800, 205,000 in 105 on a portrait phone and at most 261,000 in 161 (844 × 390), slightly over the target of about 150 draw calls.
- Not verified: no physical phone or tablet, no other browser, no frame rates and no full play-through. `tools/playthrough.mjs` did not run, because it did not find Playwright. The picture was not compared with and without `hideBacks()`.
- For `shared/` later: `fine()`, `rod()`, `sash()` and `arched()` in `parts.js`; `Flags` in `flags.js`; `folk.js`; the hulls and rigs in `ships.js`; the rippled water with painted reflections in `water.js`; `street()` and `church()` in `town.js`.

### 2026-12-22, México City skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/mexico/`, seen from the front, with every landmark kept. Paseo de la Reforma and its three roundabouts moved into the same folder and look as before; their unseen backs are no longer drawn. Chapultepec's hill is higher, with the lake in front of it; the Palacio Nacional is turned towards the square; the great flag stands to the right of the Sagrario; the Cathedral is 10% larger; Torre Reforma, Torre BBVA and the Torre Latinoamericana stand apart against the sky; Popocatépetl rises over the Cathedral with Iztaccíhuatl to its left. New against the old art: a house faced with blue and white tiles, a helipad on Torre BBVA, a glass lift in the Monumento, eagle staffs at Bellas Artes, roof gardens, a balloon seller, a tamales tricycle, newspaper kiosks, shoeshine chairs, ducks, two small lawns, urns and terrace statues. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page errors; close-ups beside the old art and photographs; the field the same before and after at 1280 × 800, 2560 × 1080, 820 × 1180 and 390 × 844 apart from faint shadow edges; the picture identical to the pixel with and without `hideBacks()` at all seven sizes; repeated changes between México City and Geneve with no growth in geometry or textures; all five languages load with no errors; `tools/verify.mjs`. In the viewer, 210,000 triangles in 147 draw calls at 1280 × 800, 157,000 in 93 on a portrait phone and at most 252,000 in 185 (844 × 390). In the running game, at most 267,000 triangles and 211 draw calls, over the target of about 150 draw calls. 24 of the 25 Node tests pass; the offline-list test still misses the files of cities that await approval, none of them from México City.
- Not verified: no physical phone or tablet, no frame rates and no full play-through. `tools/playthrough.mjs` was not run, because it starts its own server.
- For `shared/` later: the light `person()` in `people.js`; the `sillar` skin in `surfaces.js`; the stonework in `parts.js`; the mesh for several flags in `flags.js`; and the colour balance for a low sun in `skyline.js`.

### 2026-12-22, Barcelona skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/barcelona/`, seen from the front, with every landmark kept. La Rambla's field art moved into the same folder unchanged. The landmarks stand in one front row, with the Cathedral beside the Sagrada Família and Torre Glòries behind Casa Batlló; the church on Tibidabo and the Collserola tower moved into gaps; the sail-shaped hotel has its own quay and no name. New against the old art: sardana dancers, the Canaletes fountain, the belfry of Santa Maria del Pi, a second beach bar, lifeguard chairs, volleyball, sandcastles, pedal boats, paddlers, buoys, breakwaters, promenade benches, showers and bicycles, the hotel's pool deck, orange trees, taxis in the side streets, ducks, builders on the scaffolding, washing, the upper town with villas, and an aeroplane ride by the Tibidabo wheel. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page errors; close-ups beside the old art; the field the same before and after apart from a few scattered pixels of slightly different shade; the picture identical to the pixel with and without `hideBacks()` at all seven sizes; repeated changes between Rio and Barcelona with steady geometry and texture counts; La Rambla's signs in all five languages; `tools/verify.mjs`. In the viewer, 229,000 triangles in 128 draw calls at 1280 × 800, 181,000 in 68 on a portrait phone and at most 259,000 in 162 (2560 × 1080 and 3440 × 1440), which is over the target of about 150 draw calls. In the running game, 196,000 to 279,000 triangles with up to 188 draw calls, most at 844 × 390. 24 of the 25 Node tests pass; the offline-list test still misses the files of cities that await approval, none of them from Barcelona.
- Not verified: no physical phone or tablet, no frame rates and no full play-through. `tools/playthrough.mjs` could not run, because it did not find Playwright.
- For `shared/` later: `gem()`, `faded()`, `fineMesh()` and `relief()` in `sculpt.js`; `stroller()` and `crowd()` in `folk.js`; `openings.js`; the painted sheet in `faces.js`; and the breakers, yachts and gulls in `sea.js`.

### 2026-12-22, Paris skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/paris/`, seen from the front, with every landmark kept. The Seine, its three bridges and its boats moved into the same folder unchanged. The Arc de Triomphe left its place behind the Louvre for the gap beside the Eiffel Tower, at the head of the Champs-Élysées; the Louvre's wings open towards the viewer; the Eiffel Tower is slightly larger and has open haze behind it; Notre-Dame is larger, turned to show its south side and stands on an island; the Sacré-Cœur stands on a high Montmartre behind a larger Moulin Rouge, which now carries its name. New against the old art: a river arm with a quay, footbridge, rowing boats and booksellers' boxes, the avenue's trees and cars, a funicular, cottages and long steps on Montmartre, a painter, visitors on the Arc, shop signs, and Saint-Sulpice, the Tour Saint-Jacques and the Grande Arche in the haze. The owner asked for the flag under the Arc to go; it is gone. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in headless Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page or console errors; close-ups beside the old art; the field's 198 meshes identical in position and colour before and after; the skyline identical to the pixel with and without `hideBacks()` at all seven sizes; repeated changes between Paris and Geneve with steady geometry and texture counts. In the running game, 240,000 triangles in 119 draw calls at 1280 × 800, 205,000 in 91 on a portrait phone and at most 268,000 in 142. 24 of the 25 Node tests pass; the offline-list test still misses the files of cities that await approval, none of them from Paris.
- Not verified: no physical phone or tablet, no frame rates and no full play-through. `tools/verify.mjs` and `tools/playthrough.mjs` were not run, as the rules, `main.js` and the stage were not touched.
- For `shared/` later: `thin()`, `unpick()` and `iron()` in `materials.js`, with the zinc skin; `stroller()`, `saint()` and `rider()` in `figures.js`; `bud()` in `forms.js`; `hedgeTree()` in `arc.js`; `car()` in `street.js`; and the far city panels in `horizon.js`.

### 2026-12-22, Buenos Aires skyline in the front view
- Did: replaced the landmark band with a 3D skyline in `js/gfx/cities/buenosaires/`, seen from the front, with every landmark kept. The dock, its boats, the Puente de la Mujer and the hedge jacarandas moved into the same folder and look as before. The Casa Rosada is larger; the Biblioteca stands on a terrace above it; Floralis and the water palace stand in gaps on either side of the Obelisco; the glass towers rise behind Caminito and the warehouses. New against the old art: Belgrano on horseback, a flower stall, kiosks, a dog walker, a palo borracho, a tango singer on a balcony, washing, easels and blue lamps in Caminito, a second row of blocks with cupolas, ordinary flats, a flag on the water palace, a crane with a red base, and the Congreso, Barolo and Kavanagh in the haze. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in Chrome on the local Herd site, the running game at the seven sizes of the art guide with no page errors; close-ups beside the old art; the field matches before and after at 1280 × 800, apart from drifting water; the picture with and without `hideBacks()` is the same at all seven sizes, apart from the dock's moving water on the ultrawide screens; repeated changes between Buenos Aires, Berlin and Geneve return to the same geometry and texture counts. In the viewer, 228,000 triangles in 127 draw calls at 1280 × 800, 171,000 in 87 on a portrait phone, 260,000 in 151 at 3440 × 1440 and at most 266,000 in 156 (844 × 390). 24 of the 25 Node tests pass; the offline-list test still misses the files of cities that await approval, none of them from Buenos Aires.
- Not verified: no physical phone, no frame rates and no full play-through. `tools/verify.mjs` and `tools/playthrough.mjs` were not run, as the rules, `main.js` and the stage were not touched. The hedge jacarandas still cover small parts of the lowest edge.
- For `shared/` later: `passer()` in `street.js`, `flags()` in `flags.js`, the façade details in `parts.js`, the shapes in `rods.js`, `apartment()` in `suburb.js`, `parasol()` in `madero.js` and the far city panels in `horizon.js`.

### 2026-12-22, Rome skyline in the front view
- Did: replaced Rome's landmark band with a 3D skyline in `js/gfx/cities/rome/`, seen from the front, with every landmark kept. It stands on a terrace whose low wall joins it to the field's rooftops. The labyrinth and its four piazzas moved unchanged from the single file into `field-*.js`. The Vittoriano stands higher, above the Forum; the Colosseum moved left; Castel Sant'Angelo has a taller drum. New against the old art: orange trees, street fountains, urns, hanging flowers, roof terraces, a street shrine, cats, pigeons, the Tabularium, the covered wall by the castle, more domes and houses on the hills, and rays in the sky. Fewer scooters, café tables and passers-by, for the triangle budget. The old blurred backdrop and its `within()` helper are gone. The new files are in the offline list, which stays at version 28 because that has not been released. Approved by the owner.
- Verified: in Chrome on the local Herd site, the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844 with no page errors; close-ups beside the old art; geometry and colours of the field identical before and after at four sizes; the picture identical to the pixel with and without `hideBacks()` at all seven sizes; 12 changes between Amsterdam and Rome with steady geometry and texture counts. In the viewer, 217,000 triangles in 108 draw calls at 1280 × 800, 177,000 in 78 on a portrait phone and at most 268,000 in 139 (844 × 390). In the running game, 184,000 to 268,000, but 275,000 at 844 × 390, with up to 158 draw calls.
- Not verified: no physical phone, no full play-through, and no comparison with photographs of the real buildings.
- For `shared/` later: `cutout()` in `stonework.js`, `pine()` in `pines.js` and `folk()` in `street.js`.

### 2026-12-22, shared helpers for the skylines
- Did: moved the helpers that several cities borrowed from each other into `js/gfx/cities/shared/` (approved by the owner). Older notes below name their former places: `rio/shapes.js`, `rio/plants.js`, `belgrade/skins.js`, `belgrade/seen.js`, `belgrade/plants.js`, `amsterdam/skins.js` and `cities/streets.js` are gone. The water, clouds and sailing boat came out of `rio/bay.js`, the round tree out of `geneve/garden.js` (now `roundTree()`), the mansard out of `geneve/hotels.js`, the swept limbs and fluted shaft out of `berlin/shapes.js`, and the elm and `citizen()` out of `amsterdam/street.js`. Belgrade and Amsterdam now share one hipped roof. The [art guide](art-guide.md#shared-helpers-for-skylines) has the list and the rules. The offline list is at version 28.
- Verified: a fingerprint of every mesh, colour, position and texture in the art viewer, before and after, is identical for Rio, Geneve, Berlin, Belgrade, Amsterdam and, as a control, Copenhagen, at 1280 × 800, 2560 × 1080 and 390 × 844. Captures of Rio, Geneve, Berlin and Copenhagen match to the byte; Belgrade's and Amsterdam's pixels vary slightly between any two captures, of the same code too, and stay within that noise. All fifteen cities load in the game without errors, 30 changes between six cities leak nothing, no city imports from another, and the 25 Node tests pass. The rules were not touched, so `tools/verify.mjs` was not run again.
- Next: Copenhagen, when the owner says so.

### 2026-12-22, Amsterdam skyline in 3D
- Did: replaced Amsterdam's picture and its hidden backup model with one 3D skyline in `js/gfx/cities/amsterdam/`, following the picture's houses, church, trees and street furniture. New against the picture: a detailed far city with a windmill, two flags, people, bicycles against the fronts, bollards, gable stones and more houses at the sides for wide screens. The canals, bridges and boats in the field are unchanged. Approved by the owner.
- Standard (2026-12-22, owner's decision): the [art guide](art-guide.md#the-skyline-standard) now names the five rebuilt cities as the reference, and gained a detail checklist, measured limits of the front view, steps for rebuilding one of the ten and a table of shared helpers.
- Removed: `cities/skyline.js`, `assets/skylines/` (the picture moved to `dev/cover-amsterdam.webp` for the README cover), the `skyline` factory and `fit` hook in `stage.js`, and five helpers in `streets.js` that nothing used any more. No city uses a picture now. The offline list stays at version 27, which has not been released.
- Verified: in Chromium on the local Herd site, Amsterdam in the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844 with no page errors; close-ups beside the picture; all fifteen cities load without errors after the change to `stage.js`; 24 changes between Amsterdam, Paris and Berlin, with geometry and texture counts returning to the same level; the README cover page loads. All 25 Node tests and `node tools/verify.mjs` pass. About 232,000 triangles in 115 draw calls at 1280 × 800, 191,000 in 77 on a portrait phone and up to 268,000 in 147 on wide shapes: inside the triangle budget, over the draw call guideline on wide shapes. Frames kept to the development Mac's 8.3 ms refresh.
- Not verified: no physical phone; `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout).

### 2026-12-22, Belgrade skyline in 3D
- Did: replaced Belgrade's picture and its hidden backup model with one 3D skyline in `js/gfx/cities/belgrade/`, following the picture's landmarks and layout. After the owner's first review, a second pass added detail to every building, the statue, the river, the planting and the far bank. New against the picture: two flags, sailing boats, a barge, Pobednik's sword, shop signs with generic Serbian words, and more of the fortress and town at the sides for wide screens. The bridges and river traffic in the field are unchanged. The offline list is at version 27.
- Performance: surfaces that no screen can show are left out of the picture (`seen.js`), which saves about 78,000 triangles; a capture before and after was identical.
- Verified: in Chromium on the local Herd site, Belgrade in the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844 with no page errors; close-ups beside the picture; 24 changes between Paris, Berlin and Belgrade, with geometry and texture counts returning to the same level; the README cover page loads. All 25 Node tests and `node tools/verify.mjs` pass. About 227,000 triangles in 127 draw calls at 1280 × 800, 193,000 in 101 on a portrait phone and up to 258,000 in 154 on wide shapes: inside the triangle budget, over the draw call guideline on wide shapes. Frames kept to the development Mac's 8.3 ms refresh.
- Not verified: no physical phone; `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout).

### 2026-12-22, Berlin skyline in 3D
- Did: replaced Berlin's picture and its hidden backup model with one 3D skyline in `js/gfx/cities/berlin/`, following the picture's landmarks and layout. Two details follow the real buildings instead of the picture: the Reichstag has six columns and its dedication, and the gate's garbled lettering became a carved procession. Passers-by are taller than in the other cities, as in the picture. Moving parts: the club's equaliser, the tower's beacon and the flags. `person()` moved from Geneve to `streets.js`, Geneve's `tree()` takes optional crown colours, and its `slope()` is exported. The offline list is at version 26. Approved by the owner.
- Verified: in Chromium on the local Herd site, Berlin in the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844 with no page errors; close-ups beside the picture; repeated changes between Paris, Geneve and Berlin (no leaked geometry or textures); Geneve still looks right after its helpers moved; the README cover page loads. All 25 Node tests pass. `node tools/verify.mjs` passes. About 212,000 triangles in 121 draw calls at 1280 × 800, 181,000 on a portrait phone and up to 240,000 in 150 draw calls on wide shapes: inside the triangle budget, slightly over the draw call guideline on wide shapes. 8.3 ms a frame on the development Mac.
- Siegessäule (2026-12-22, owner's request): added in the distance between the Reichstag and the gate (`victory.js`), in place of a painted church spire. Captured again at the same seven sizes with no page errors, no leaks between Paris and Berlin, and the 25 Node tests pass.
- Not verified: no physical phone; `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout).

### 2026-12-22, Geneve skyline in 3D
- Did: replaced Geneve's picture and its hidden backup model with one 3D skyline in `js/gfx/cities/geneve/`, following the picture's landmarks and layout. Moving parts: the Jet d'Eau, flags, boats and the flower clock's second hand. `lantern()` moved to `streets.js`, `grade()` to `rio/shapes.js`, and Rio's `water()` now takes its near edge and colours. The offline list is at version 25. Approved by the owner; committed in f008713.
- Verified: in Chromium on the local Herd site, Geneve in the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 3440 × 1440, 820 × 1180, 844 × 390 and 390 × 844 with no page errors; close-ups beside the picture; repeated changes between Rio and Geneve (no leaked geometry or textures); Rio looks the same after the shared helpers moved; the README cover page loads. All 25 Node tests pass. `node tools/verify.mjs` passes. About 241,000 triangles in 128 draw calls at 1280 × 800, 205,000 on a portrait phone and up to 266,000 in 143 draw calls on phone landscape: inside the triangle budget, slightly over the draw call guideline on wide shapes. 8.3 ms a frame on the development Mac.
- Signs and swans (2026-12-22, owner's request): three rooftop signs for invented watchmakers (`signs.js`) and a family of three white swans on the lake (`swans.js`). The owner approved the names Piéton, Patience & Fils and Zebrette; a web search showed that Zebrette is a Swatch model, so it became Zébrault, which the owner also approved. On an upright phone the Zébrault sign falls off the right edge. Checked again at the same seven sizes, and repeated changes between Rio and Geneve still leak nothing.
- Watch out for: a device override left on in a test browser gives captures with the wrong field width. Use a new page for each round of captures.
- Not verified: no physical phone; `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout).

### 2026-12-22, Rio skyline in 3D
- Did: replaced Rio's flat picture and its hidden backup model with one 3D skyline, following the picture's composition. Added the per-city `front`, `wallZ` and `span` settings to the stage and moved the ground behind the far pavement from `ground.js` into the landmark band. Committed in f008713.
- Verified: in Chromium on the local Herd site, Rio in the running game at 1280 × 800, 1920 × 1080, 2560 × 1080, 390 × 844, 820 × 1180 and 844 × 390 with no page errors, a live resize from desktop to phone, and repeated changes between Rio and Paris (no leaked geometry). The other fourteen cities match captures from before the change, apart from the random rain in London and the dock water in Buenos Aires, which also differ between two captures of the same code. `node tools/verify.mjs` and all Node test files pass. Rio draws about 267,000 triangles in 144 draw calls at 1280 × 800 (101,000 triangles with the picture), at the top of the budget; 212,000 on a portrait phone, and up to about 305,000 on very wide shapes (2560 × 1080 and phone landscape), above it.
- Detail pass (2026-12-22): the owner found the first version had lost detail against the picture. Rebuilt the Christ statue, cathedral, Arcos da Lapa and Bondinho from close-ups of the picture, and brought the colonial houses, towers, hillside houses, palms and street lamps closer to it. The arches and the cathedral's louvres carry small painted canvas textures. All six sizes above were captured again with no page errors.
- Tram ride (2026-12-22, owner's notes): the aqueduct now passes behind the cathedral and ends there unseen. The Bondinho rides from behind the Santa Teresa houses (`TRACKSIDE` in `hills.js`) to behind the cathedral and back, turning its trolley pole while hidden. The overhead line runs at the pole's tip (`TROLLEY` in `tram.js`). Verified at the six sizes in the viewer: at both ends of the ride, showing or hiding the tram changes no pixels. Moving the aqueduct, the crown or those houses can break this, so check it again. Now about 269,000 triangles at 1280 × 800 and 310,000 on phone landscape.
- Cable car (2026-12-22, owner's notes): both cabins now ride the whole line as a pair, one up and one down, and turn back out of sight behind Sugarloaf's summit and behind the hill at the far end. The stations kept their size. `shuttle()` in `skyline.js` times both the cabins and the tram, with a 2 second stop at each hidden end. Same pixel check at the same six sizes for the ends of `CABLE` in `hills.js`.
- Niterói museum (2026-12-22, owner's request): a small 3D model of Niemeyer's museum on the far shore, between Santa Teresa and the island (`museum.js`). `paintBay()` leaves out the painted towers behind it. Rio now draws about 278,000 triangles in 145 draw calls at 1280 × 800, 220,000 on a portrait phone and up to 318,000 on phone landscape: slightly over the budget on desktop, so trim before adding more.
- Not verified: no physical phone; `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout).
- Watch out for: Herd and the browser cache old modules between edits. Turn the cache off when comparing captures.

### 2026-12-21, pick-ups knocked over by traffic
- Did: vehicles used to drive straight through coins and hearts. Now a vehicle touching a pick-up knocks it flat in its direction of travel; it stays down while covered and springs back upright with a wobble (owner chose this over a hop and an X-ray outline after seeing demos). `props.js` owns the animation (`update(t, dt, push)`); `stage.js` finds the touching vehicle (`pushAt()`). Debug mode now also exposes `walker.stage`.
- Verified: in Chromium on the local Herd site, browser checks of the animation (coin and heart, both directions, held while covered, second knock mid-wobble, frozen on `dt = 0`); an in-game check in London that the coin is flat whenever a vehicle's world bounds cover it, rights itself within 0.4 s of clearing and holds its pose while paused; all fifteen cities load and play with coins in the lanes and no console errors; screenshots at 1280 × 800 and 390 × 844 in London and Copenhagen; `node tools/verify.mjs` and the seven Node test files pass.
- Not verified: `tools/playthrough.mjs` and `dev/shot.mjs` (the `playwright` npm package is not installed in this checkout); no real device.
- Review fixes: vehicle bounds now leave out ground decals (a night headlight pool knocked coins over a metre early), and a second knock mid-rise eases from the pose shown instead of snapping round.
- Watch out for: a window resize mid-animation rebuilds the field, and the pick-up reappears upright. Left as it is.
- Polish (2026-12-22): `pushAt()` reads the placed vehicles directly, so the stage no longer builds 30 to 158 small records a frame; a pick-up now turns back to face the player once, smoothly, during its hop (the turn followed the wobble and twisted back up to 46 degrees). Kept the deck test on height: only La Paz has a deck, no pick-up can sit in its columns, and height stays right for a bike down at road level. Verified in Chromium on the local Herd site: `pushAt()` against an independent calculation in all fifteen cities, second knocks from every direction at every frame of the rise, the earlier checks again, and frame-by-frame images in London (1280 × 800) and Copenhagen (390 × 844). No real device.

### 2026-12-21, third coin restarted the crossing
- Did: on desktop, earning a city's treat for the first time sent the walker back to the start with a full clock. The empty `#reward` banner was an in-flow grid item in `#hud`, adding a 0 px row plus a 6 px gap (HUD 62 px). Filling it took it out of flow (HUD 56 px), the HUD `ResizeObserver` fired and `refit()` rebuilt the field. `#reward` is now always absolutely positioned, so the desktop HUD is a steady 56 px. Phones were unaffected because the HUD's 92 px minimum height absorbed the extra row.
- Verified: reproduced, then confirmed fixed, in Chromium at 1280 × 800 and 390 × 844 with the keyboard (same `Game`, walker kept its row, HUD height unchanged, banner placed below the HUD); `node tools/verify.mjs` passes.
- Not verified: `tools/playthrough.mjs` and `dev/shot.mjs` were not run because the `playwright` npm package is not installed in this checkout. No real-device test.
- Watch out for: anything that appears or disappears inside `#hud` during play must not change the HUD's size (see [interface.md](interface.md#layout-and-the-3d-scene)).

### 2026-12-20, documentation review
- Updated contributor setup, testing, controls, installation and architecture to match the current game. Kept the original ten-city review as a record of that stage and linked it to the current itinerary for city URLs.
- Checked local Markdown links, all seven Node test files, all fifteen routes on four screen shapes, both Chromium rotation modes, and browser play-throughs of Copenhagen and Belgrade. The latest installed app behaviour still needs confirmation on a physical iPhone.

### 2026-12-20, branch rule update
- At the owner's request, `AGENTS.md` now requires explicit instructions from the owner before anyone creates or uses another branch. The deployment guide and roadmap point to the same rule.

### 2026-12-20, installed app pointer input
- Missed taps recurred with the fixed surface. Kept its CSS unchanged. The old handler failed the pointer-only rotation test at the first Settings tap. Installed apps now use the walker's pointer event path for buttons, with a guard against duplicate browser clicks. The test simulates missing events in Chromium. Exact iPhone behaviour remains unverified.

### 2026-12-20, iPhone top edge and rotation
- The blur returned on the phone with only the header fixed. Restored the complete stylesheet from c6ec1e6 while retaining the touch handling from 87ea150. The regression test checks both the fixed surface and taps delivered behind a visible button. Chromium cannot confirm iOS system blur.

### 2026-12-20, Home Screen controls after rotation
- The owner reported missed taps again after restoring the fixed game surface. Only the HUD stays fixed now. The menus and playfield resize with the dynamic viewport.
- The touch handler checks current control rectangles if the event target misses. Extended the rotation test to send touches behind visible controls. This emulates a possible failure mode in Chromium. Physical iPhone confirmation is still needed.

### 2026-12-20, Home Screen top bar
- Restored the fixed, edge-to-edge game surface from before the rotation change after a report of top-edge blur on iPhone. Kept the resize observer, compact menus and direct touch handling. The rotation check now also verifies fixed positioning. The iOS visual effect needs confirmation on hardware.

### 2026-12-20, phone rotation
- At 844 × 274 the menu's bottom row fell outside the visible screen. Compact landscape spacing and a two-column Settings dialog keep the controls in reach. The stage follows the rendered viewport and releases the previous drag on resize.
- The owner also reported that in the iPhone Home Screen app, movement worked while buttons stopped responding after rotation. Added direct activation for single taps in that mode. `tools/rotation.mjs` exercises repeated portrait and landscape taps with browser-generated clicks suppressed. Tested in Chromium with touch emulation. Physical iPhone testing remains open.

### 2026-12-20, music approved
- Removed the temporary listening page and its MP3s after approval. The game still synthesises all three loops locally.

### 2026-12-20, city music and settings
- Added three original synth loops and a temporary listening page for review. They repeat by city number. Settings saves music, effects and the solo walker independently in all five languages. The old mute preference applies to both channels on migration.
- The game clock stops in Settings. During play the track continues so changes can be heard. The two-player setup still controls both team walkers.
- All 15 routes and seven Node test files passed. Headless Chromium cleared cities 1 and 10. Checked offline reload, translations, touch, audio playback state and phone and desktop layouts. Listening on real speakers and a physical phone check remain open.

### 2026-12-20, code audit
- Did: a full audit for bugs, leaks, speed hogs and orphaned code (seven reviewers, adversarial verification), then the fixes. Everything found, fixed or left, is in [audit-2026-12-20.md](audit-2026-12-20.md). Headlines: a resize during the last photo could make a city impossible to finish (and during the last fall gave a free life); resizes regenerated coins and dropped zebra waits; Rome's sky took about 40 s to paint; every retry recompiled 24 shaders (now 2) and stalled about three times longer than now.
- Checked: verifier rows identical; play-through 1 and 10; touch, team, stars and language browser suites; all fifteen cities rendered from the old and new code with a frozen clock at desktop and phone sizes (pixel-identical, Rome within 1/255 in a few dozen pixels); computed styles of every menu and passport element identical at three sizes. Chromium with SwiftShader only; no real device, no other browser, sound not heard.
- Watch out for: the stage now frees an old scene only after the new one has drawn its first frame (`retire()` / `releaseRetired()`), and only what the new scene does not use. A mesh that swaps geometries must list them in `userData.geometries`. Clip any new canvas blur to its own box.

### 2026-12-20, no hyphens in city names
- Did, at the owner's request: removed `hyphens: auto` and `overflow-wrap: anywhere` from `.dest-name` (route, albums, victory passport). "Ciudad de México" had been split as "Ciudad de Mé-/xico"; it now wraps as "Ciudad de / México".
- Checked: no city name overflows its slot in any of the five languages at 320, 360, 390 and 1280 pixels wide (Chromium, all fifteen stamps); looked at the Spanish route at 390×844 and 1280×800. Not checked on a physical phone.

### 2026-12-20, README cover
- Added a cover image at the top of the README, composed from existing art in `dev/cover.html` and rendered by `dev/cover.mjs` to `documentation/images/cover.jpg` (see `tooling.md`). Looked at it at full size, at 1280 × 640 and at phone width. No game code changed. The owner may also upload it as the repository's social preview; that is a GitHub setting agents cannot change.

### 2026-12-20, licence
- Added `LICENSE` (CC BY-NC 4.0, legal code copied verbatim from Creative Commons' own repository), a Licence section in the README, a file-map row in `architecture.md` and a decision above. No game code changed, so no game checks were needed.

### 2026-12-19, Boarding pass dismissal
- Traffic and the timer wait for a fresh key press, click or tap at every arrival, including retries. The first input dismisses the pass without triggering a game shortcut. Two players still see Ready before their first turn.
- Added the prompt in all five languages. Checked desktop and emulated phone layouts in Chromium, held keys, taps over the HUD, retries and a move to the next city. No physical phone test.
- Unit tests, all fifteen routes, touch, City Stars, pass-and-play and offline language checks passed. The browser bot cleared Copenhagen and Belgrade without losing a life.

### 2026-12-19, Custom language dropdown and three new languages
- Added Français, Italiano and Português to the [language catalogues](localisation.md), including both play modes, all cities, home-screen descriptions and offline assets. The custom dropdown supports touch, mouse, keyboard and first-letter navigation.
- Checked the unit tests, all fifteen routes and automated play-throughs of Copenhagen and Belgrade. In Chromium, inspected desktop and emulated phone layouts, checked the translated road markings, switched languages offline and confirmed that progress and two-player choices survived a switch. Physical devices and other browsers remain untested.

### 2026-12-19, Spanish language label
- Shortened the picker option to **Español**. Existing choices still use `es-MX`. Checked the label on desktop and phone layouts in Chromium, including selection by name and an offline reload.

### 2026-12-19, Mexican Spanish localisation
- Added a language selector beside How to play, localised all fifteen cities and both modes, and included both languages in the offline copy. See [localisation.md](localisation.md) for the catalogue and instructions for adding languages.
- Checked the routes, unit tests and automated play-throughs of Copenhagen and Belgrade. Inspected desktop and phone captures in Chromium and tested switching languages, blocked storage, saved progress, offline reloads, albums and both modes. Physical devices and other browsers remain untested.

### 2026-12-19, mobile title controls
- Moved the existing sound toggle into the compact title and help cards. It returns to the HUD during play. Taller phones use the extra room for title spacing, and small landscape screens stack the route beneath the title.
- Checked in Chromium with touch emulation, including saved progress, mute after offline reload, the M shortcut, help, two-player setup, pause and return to the menu. Inspected phone and desktop captures. The unit tests, all fifteen routes and browser play-throughs of Copenhagen and Belgrade passed. No physical phone test.

### 2026-12-19, Rome start-up crash
- The new failure screen named the real error on the owner's iPhone: ‘undefined is not an object (evaluating 'cells[r][c].k')’. Any player whose next stop was Rome could not start Walker, on any device. `main.js` built the menu's city before `layout()` measured the screen. The 1×1-pixel stage then requested the widest field (half-width 28), and Rome's maze generator stepped past the grid's 61 columns.
- Fixed both: `layout()` now runs before `toMenu()`, and `js/rome.js` keeps the maze inside the grid. Fields up to half-width 26 generate exactly as before. A new route test builds every city at half-widths 4, 27 and 28, solo and in pairs.
- Checked: reproduced the owner's exact message in WebKitGTK with the old code; the fix starts there and in Chromium at 393×852 and 1280×800 with Rome next. Unit tests, `verify.mjs`, `playthrough.mjs 1,11`, `stars-browser.mjs` and `collection.mjs` passed. The first iPhone failure today showed no error text, so its cause remains unconfirmed; it may have been this same crash rather than mixed file versions.

### 2026-12-19, start-up failure on iPhone
- The owner's iPhone showed ‘Walker couldn’t start’ at about 11:56 UTC, minutes after five releases in under an hour. Reproduced the same screen in WebKitGTK 2.52 by serving a stale `visitors.js` with a current `main.js` (‘Importing binding name 'visitorNote' is not found’). The current release starts normally in WebKit. The phone's actual error message was not captured, so the mixed versions are the most likely cause, not a confirmed one.
- Fix: the service worker now fetches every game file with `cache: 'no-cache'`. A test server that copies GitHub Pages' caching (max-age=600 with ETags) showed the old worker reusing a stale file after a release, and the new worker fetching the new file while 50 other files returned 304. The failure screen now shows the error message, and Try again reloads the page. The fix takes effect once the new worker is active, after the app has been closed and reopened.
- Checked: installation tests, `stars-browser.mjs` and `collection.mjs` passed in Chromium; WebKitGTK loads the game and shows the new failure screen. Physical phones remain untested.

### 2026-12-19, note revisions and biscuit tin
- At the owner's request, rewrote the City Star notes for Antoni Gaudí, the Raver and Frida Kahlo, and renamed Copenhagen's treat to Butter biscuit tin (British English). Measured the new notes at 320, 390 and 1280 pixels wide: all fit two lines. The unit tests and `collection.mjs` passed.
- The owner then asked for Frida Kahlo's note to reflect her wider work and standing. It now reads ‘Groundbreaking Mexican painter who became an art and feminist icon.’ It fits two lines at all three widths.

### 2026-12-19, close-up entrances and notes
- At the owner's request, removed the Spin again button and its code. The treat spin is now only an entrance. City Star close-ups have their own entrance: the portrait rises into the frame and the gold star pops onto the rim. Both skip under reduced motion.
- Added a two-line note for every treat (`treatNote` in `js/cities.js`) and City Star (`visitorNote()` in `js/gfx/visitors.js`). Facts were checked against public sources. Measured all thirty in Chromium at 1280, 390 and 320 pixels wide: each fits two lines.
- Checked: unit tests, `verify.mjs`, `playthrough.mjs 1,10`, `stars-browser.mjs` and `collection.mjs` passed, with no page errors. Inspected desktop and phone captures and a filmstrip of the City Star entrance. Physical phones remain untested.

### 2026-12-19, City Stars across the field
- At the owner's request, City Stars now appear on any walkable cell in view, not only the starting pavement. `pavementSpot()` became `standingSpot()` in `js/stars.js`. Photo spots, zebra kerbs, cycle ramps, checkpoints and the starting place stay excluded. A City Star in front of a traffic lane stands at the back of its cell, and it fades while a walker is within one cell.
- Checked: `tools/stars.test.mjs` (new placement and clearance tests), the other unit tests and `tools/stars-browser.mjs` passed. Inspected Chromium captures of Paris, México City, Lima, Berlin and Geneve at 1280×800, and Rome and Amsterdam at 390×844, plus the fade with the walker on the star's cell. No page errors. Physical phones remain untested.

### 2026-12-19, stage 5 closed
- At the owner's request, marked stage 5 (Expand the itinerary) as completed and published on 18 December 2026, and rewrote its `ROADMAP.md` section from the one-city pilot plan to a record of the five new stops. No stage is marked as next; the owner sets the roadmap. Documentation only.

### 2026-12-19, City Stars count
- Corrected the stage 4 description in `ROADMAP.md` from ten to fifteen City Stars and added the five new stops to the stage 4 checklist. Dated notes from before the expansion keep their original count. Confirmed in Node that every city in `CITIES` has a figure in `js/gfx/visitors.js`. Documentation only.

### 2026-12-19, Air Mail and home-screen installation
- Integrated the approved Air Mail splash with the latest fifteen-city menu. The animation runs while the game loads. Reduced motion and city shortcuts skip the wait.
- The verifier passed all fifteen cities on four screen shapes. The browser bot cleared Copenhagen and Belgrade with no deaths. The unit tests passed, including the offline file list.
- Checked portrait and landscape phones and desktop in Chromium. The menu opened offline under `/walker/` and all 70 cached resources were readable without a network. Physical phones remain untested.
- Added standalone launch, Apple and Android icons, and an offline copy of all fifteen cities. See [installation.md](installation.md) for release steps and the two icon proposals.
- The earlier ten-city build passed Chromium installation and offline Copenhagen checks. Rome initialised but its offline screenshot timed out under software rendering. Rome is now city 11.
- The owner chose Zebra Hop. The owner confirmed the final direction, with the tourist hopping over successive cream stripes towards the upper right.

### 2026-12-18, Rio promenades, Sava bridges and Berlin tram
- Added raised tropical planters, a central crossing, beach palms and striped deckchairs in Rio. Built overhead X-bracing on all three Sava bridges, keeping both playable columns on the centre deck. The scenery fades around walkers, including the waiting partner.
- Berlin’s `longTram` spans 7.6 cells and uses wider gaps at the same speed. Geneve keeps its 4.4-cell tram. Added a regression check for both rail lanes and their adjacent platforms.
- Checked the route, two-player simulation and Chromium views. Physical phone testing remains open.

### 2026-12-18, illustrated skylines and street detail
- Matched the five new skylines to the approved illustrations on the gameplay camera and kept the 3D field. Added Geneve spray, Berlin reflections, timber and steel bridges, houseboats and barges. Rio has a moving tram, planted median, beach and black-and-white stone waves across the promenades.
- Checked desktop and emulated phone captures. In the developer viewer, load each size afresh. Free cameras show the procedural fallback models.

### 2026-12-18, fifteen-city route
- Added five stops in both modes, with animated scenery, trams, portraits and spinning treats. Amsterdam has four cycle lanes, one car lane and five staggered bridges across two canals.
- Verified all fifteen routes, both starting orders, collection screens and the migration of a completed ten-city passport. Checked the artwork in Chromium at desktop and emulated phone sizes. Physical phone checks remain open.

### 2026-12-18, Encounters album
- Added Encounters beside Treats. Existing star IDs unlock the same portraits in both modes, including stars collected before the album was added.
- Checked collection, reload and portrait inspection in Chromium at desktop and emulated phone sizes. Physical phone testing remains open.

### 2026-12-18, Treats release integration
- Integrated the updated Paris croissant and Buenos Aires choripán with City Stars, pass-and-play and the revised traffic speeds. Both players contribute to the same three-coin goal. The route and Treats tabs respect the selected mode.

### 2026-12-18, Treats collection
- Renamed the player-facing collection to Treats. The original save field and city IDs preserve existing collections. London has a pint of beer, Buenos Aires a choripán and Santiago a wine bottle.
- Verified all ten counters and the browser test for loading, earning, inspecting and replaying a treat.

### 2026-12-18, México City and Rome souvenir revisions
- Replaced the folded taco with three tacos al pastor and a lime, and pizza with carbonara. Re-rendered only those two 24-frame strips. Checked four views and 48px icons, and ran the coin progress tests.

### 2026-12-18, miniature souvenir art
- Built the ten low-poly models in dev/souvenirs.js and rendered local 24-frame WebP strips. The album opens earned items in a spin viewer. Road coins carry a star and the first unlock shows the spinning reward above the road.
- Inspected Chromium screenshots at 390×844 and 1280×800, including the Lima reveal on mobile. The Paris collection test covers saving, opening the viewer and replaying the spin. No physical device testing.

### 2026-12-18, souvenir inventory
- The third gold coin in a city attempt saves a unique souvenir immediately. Added the menu collection, HUD goal and city result. Paris now has the croissant. Chose a butter cookie for Copenhagen and ceviche for Lima.
- Checked all ten city counters in Node and tested collection, reload and replay with Chromium. No physical device testing.

### 2026-12-18, souvenir rules review
- Checked all ten city icons and photo counts. Verified in Node that three souvenirs award 300 points, stay collected on a retry and refresh on a new crossing. No gameplay changes or outstanding work.

### 2026-12-18, traffic speed review

The owner found Barcelona too difficult for city four. Applied the agreed speed reductions, from 5% in Copenhagen to 50% in Lima, across all traffic including custom streets and cycle paths. Layouts, gaps and clocks are unchanged. In an extra route check with 0.4 seconds per move and 0.2 cells of clearance, the original Barcelona and the six revised later cities all passed on all four screen shapes. Human comparison is still open.

### 2026-12-18, City Stars terminology
- The owner chose **City Stars** for the characters who represent each city. The collectible reward is a **gold star**. Updated the help, announcements, gallery and documentation. Existing links and saves are unchanged.

### 2026-12-18, City Star portrait revisions
- Revised the London bearskin, Gaudí’s smile, Gardel’s black fedora and suit, the Roman helmet, armour and shield, and the Lima alpaca’s face.
- Checked desktop and portrait gallery captures and ran the star tests. The owner approved the five designs. All ten City Stars now use the same stationary pose on the near pavement. Tested pavement placement in solo and pairs across six field widths. Checked all ten routes and verified collection, pause, handoff and reload in Chromium. Physical phone testing remains open.

### 2026-12-18, City Stars
- Added optional City Stars to both modes from main at 1b22113. The first version animated six City Stars. The pavement revision above supersedes that behaviour.
- Checked all ten routes, team and collision tests, star tests, touch emulation and browser playthroughs of cities 1 and 10 at a 0.4-cell margin. Inspected desktop and portrait phone captures. See [City Stars](city-stars.md).
- The owner requested publication after the portrait review. Physical phone testing remains open.

### 2026-12-18, mobile pause

- Adapted the focus handling to the continuous drag controls on main. A brief window blur no longer interrupts a drag or pauses play on phones. Hiding the page still pauses play.
- Added regression coverage in `tools/touch.mjs` for simulated blur and page visibility changes. The original gesture has not been observed on a physical phone.
- Chromium passed the touch, keyboard, desktop blur and two-player checks. All ten route checks passed. The solo browser runs cleared Copenhagen and Lima without losing a life.

### 2026-12-17, roadmap consolidation

- Merged the stage tracker into [ROADMAP.md](../ROADMAP.md). Keep all stage updates there.

### 2026-12-17, pass-and-play

- Added the [two-player mode](pass-and-play.md) on top of a784969. Used the roadmap defaults for retries, clocks, shared cameras and solo best scores.
- The draft handoff rows included live lanes. Used safe cells from the current layouts and a two-player-only pavement in Lima. Leave solo traffic unchanged.
- Both starting orders cleared all ten cities in simulation. Solo verification passed on four field shapes. Chromium completed solo Copenhagen and Lima. Two-player checks covered touch setup and forced shared finishes at 420×860 and 1280×800, plus keyboard setup, handoff, rotation, pause, loss and retry. Real phone performance and human difficulty still need review.

### 2026-12-17, tall screens and touch controls
- Started at `569fe53`. Shared vehicle geometry between the simulation and stage for stretched roads. Replaced the pad and tap-to-step with continuous drag in the game, help and documentation.
- All ten cities passed `npm run verify`. The bumper tests and Chromium touch emulation passed. See `tooling.md` for the new checks.
- Inspected 420×860 captures of Copenhagen, Rome and Lima and 1280×800 captures of Copenhagen and Rome. A fixed-step browser bot cleared all three at 420×860 with drawing disabled. The initial rendered run stalled. With accelerated 2D canvas and GPU rasterisation disabled, the rendered bot cleared Copenhagen. It lost three lives in Lima at the default 0.25-cell safety margin, then won with all three lives at 0.4 cells. The game settings were unchanged.
- Still needs a real phone play-test for drag sensitivity, reversals and frame rate.

### 2026-12-17, branch consolidation
- Did, at the owner's request: made `main` the only branch to work on. Rewrote `deployment.md`, the branch rule in `AGENTS.md` and the branch advice in `ROADMAP.md`. Brought `gh-pages` level with `main`. Deleted the stale session branch.
- Checked: before this commit, `main` already contained every commit on every branch (`gh-pages` lacked only `ROADMAP.md`; `claude/wizardly-rubin-i154y2` was identical to `main`). No work was lost.
- Could not do: change the default branch or the Pages source, or delete branches; the cloud session's proxy refuses those writes. The owner then made `main` the default branch and the Pages source; confirmed through the API (a `github-pages` deployment from `main` succeeded). The owner then deleted `gh-pages` and `claude/wizardly-rubin-i154y2`; `main` is the only branch on GitHub.

### 2026-12-17, lead session (owner's fixes after reviewing the ten cities)
- Did, at the owner's request: London's Tower Bridge rebuilt the right way round (towers fade while the walker crosses) and Westminster recoloured to honey limestone; Buenos Aires reduced to one canal, Puerto Madero's dock at the top of the field with the Puente de la Mujer on the right; México City's church replaced by the Monumento a la Revolución in its real colours; jacaranda petal spots replaced by trees where they hide nothing (the owner chose this over trees on pavements).
- The owner approved these changes and they are published.

### 2026-12-17, lead session (stage 1 art and tuning)
- Did: ran the art phase in batches: road surface, vehicles, walker and props, then all ten cities to the owner's brief (Paris as the pilot; its findings improved the contract: shared `ctx.bake`, `ctx.box`, `Bake.sub`, open bridge arches). Tuned difficulty by solver. Rewrote the arrival tips so each teaches its city's twist.
- Checked: verifier passes on four screen shapes; the bot clears Copenhagen, Rome and Lima; all ten cities load in the real game at 1280×800 with no page errors; four cities checked at phone size.
- Watch out for: the Fable model's weekly allowance ran out mid-batch (until 23 December); workers were restarted on Opus. A worker could not delete a stray screenshot it had written to `/base-390.png`, outside the repository; it is harmless and was left alone.

### 2026-12-17, lead session (engine for the level review)
- Did: rebuilt the simulation around cells, streams and paths; the field now fills any screen; added bridges, islands, the zebra crossing, the two-way lane, the raised deck and Rome's generated labyrinth. Rewrote the stage camera, the ground builder, the verifier and the bot. Updated the documents.
- State: on the working branch only. The level verifier passes for all ten cities on four screen shapes; the bot clears Paris and Lima.
- Left unfinished: all the art (each city to its brief, more detail everywhere), difficulty tuning, a fresh check of every screen and of touch on the new layout.
- Watch out for: every city art module still uses fixed positions for its street dressing, which now lands inside the field. Each must be reworked to place field detail from `ctx.field`, following the new rules in `art-guide.md`.

### 2026-12-17, lead session (level review with the owner)
- Did: took the owner's review of all ten cities and wrote it up in `level-review.md`; started `roadmap.md`. No code changed.
- Left unfinished: all of stage 1. The plan and order are in `roadmap.md`.
- Watch out for: the owner confirmed several design points one by one (marked "agreed" in the brief). Do not reopen them without the owner. Points marked "proposed" are an agent's suggestion the owner let stand.

### 2026-12-16, lead session (first build, then 3D rebuild, then these documents)
- Did: built the game (rules, ten levels, verifier), then rebuilt all graphics in 3D with a team of parallel workers: ten city artists, one vehicle modeller, one character and props artist, one interface designer. Wrote `AGENTS.md` and this folder. Added `tools/playthrough.mjs`.
- State: published. All ten cities load without errors; the bot clears cities 1, 2 and 10 in the 3D build; the level verifier passes.
- Left unfinished: everything under "Open items". In particular nothing has been tried by a human or on real hardware.
- Watch out for:
  - Running many agents at once on the art hit a usage limit midway and every worker stopped. Their files were intact and they could be resumed, but plan for it: have workers save often and keep files valid at every save.
  - When several agents work in this folder at the same time, give each its own files. The model modules and city files load defensively for exactly this reason.
  - Software rendering here is slow: phone-size in-game screenshots can take over a minute. `dev/shot.mjs` allows three minutes.
  - Look at your own screenshots before saying something looks good. The first version shipped looking far worse than its author believed.

---

## Resolved

Move finished or obsolete items here with the date and a one-line reason.

- 2026-12-16: Buses, vans, lorries and two-wheelers were plain boxes. Fixed: all twelve vehicle types are modelled.
- 2026-12-16: Night headlight pools were bright white blobs under each car. Fixed: one faint warm pool ahead of the bumper.
- 2026-12-16: A blue strip showed under the near pavement on tall phones. Fixed: the foreground pavement now extends much further (`NEAR_Z`).
