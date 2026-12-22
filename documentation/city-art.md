# City art (`js/gfx/cities/`)

One file per city holds everything that makes it that city: light and weather, the painted far backdrop, 3D landmarks and street dressing. The contract every file follows (exports, coordinates, what the camera sees, style rules, performance budget) is in [art-guide.md](art-guide.md). Read that before editing any of these.

`index.js` loads city art through `loadCity(id)` and caches it in `CITY_GFX`. The game requests all fifteen modules at start-up. The art viewer requests only its selected city. A file that fails to load falls back to the shared ground and props, so the city remains playable.

`streets.js` shares the small box and lamp helpers, people, bridges, watercraft and tracks used by the five newer cities.

## Front-facing 3D skylines

The owner wants one skyline per city, in real 3D, seen from the front (Linear PER-281). Cities move over one at a time, each approved in the running game first. Rio is the first, and the reference for the rest: follow [the skyline standard](art-guide.md#the-skyline-standard).

A city opts in on its default export:

- `front: true` leans the whole landmark band back 30° about the far kerb, so the camera sees it from 17° above the horizon. The road, camera and rules do not change.
- `wallZ` moves the sky wall further back (Rio, Geneve, Berlin, Belgrade and Amsterdam use -20 instead of -7.5) for a deeper scene.
- `span` is the width in units that must stay on screen. On narrower screens the band shrinks as one piece to fit it.

Rio's skyline lives in `js/gfx/cities/rio/`: `skyline.js` holds the composition and animation, `buildings.js` the street fronts, `lapa.js` the aqueduct, `tram.js` the Bondinho, `cathedral.js` the cathedral, `redeemer.js` the Christ statue, `hills.js` the high ground and cable car, `bay.js` the water and painted far shore, `museum.js` Niterói's museum across the bay, `plants.js` the planting and `shapes.js` the sculpting helpers. Its coordinates start at the pavement (`y = 0`). The leaning band faces the sun squarely, which bleaches colours, so `grade()` in `shapes.js` deepens every vertex colour once after baking.

Geneve's skyline lives in `js/gfx/cities/geneve/`: `skyline.js` holds the composition and animation, `hotels.js` the hotel blocks and corner towers, `signs.js` the watchmakers' rooftop signs, `cathedral.js` Saint-Pierre, `garden.js` the lime trees and the flower clock, `harbour.js` the basin, quays and yachts, `lake.js` the Jet d'Eau and the painted Alps, `swans.js` the swan family. Points to keep:

- Saint-Pierre stands on a terrace (`HILL` in `skyline.js`) so that its portal clears the garden's balustrade.
- The ground plane is opaque, so the harbour water lies at pavement level and the quays rise around it.
- The jet is two veils and a rising core: transparent sheets whose streak textures scroll under fixed masks, with 150 drops along the crest.
- The three watch signs are invented houses: Piéton, Patience & Fils and Zébrault. Never use a real brand, or a mark that resembles one, and search for a new name before using it ("Zebrette" turned out to be a Swatch model).
- The swans follow `COURSE` in `swans.js` in line, cygnet in the middle, on the open water between the mole and the jet.
- The orange second hand of the flower clock ticks; the cream hands keep the 10:10 of the picture.

Geneve borrows the sculpting helpers, `grade()`, the water, clouds and sailing boat from `rio/shapes.js` and `rio/bay.js`. `lantern()` and `person()` are in `streets.js`.

Berlin's skyline lives in `js/gfx/cities/berlin/`: `skyline.js` holds the composition and animation, `reichstag.js` the parliament and its glass dome, `gate.js` the Brandenburg Gate, `quadriga.js` the bronze group on top, `tower.js` the Fernsehturm, `victory.js` the Siegessäule, `wall.js` the East Side Gallery and the lettering, `club.js` the brick works with its neon door, `houses.js` the town houses, `dusk.js` the painted sky, the plaza and the lamplight, and `shapes.js` the helpers for floodlit stone, lit windows and swept figures. Points to keep:

- `uplit()` paints floodlight into the vertex colours of the unlit `glow` material, so a column is bright at its foot at no lighting cost. It does not cast or receive shadows.
- The evening sun is pink. Stone has to be mixed yellower, and leaves greener, than they should look.
- Distance is a colour: `houses.js` has near, mid and far palettes that sink into the violet haze.
- The murals and the Reichstag's dedication share one canvas texture and one draw call. The kissing profiles are invented faces in the style of the picture.
- The glass dome is opaque: each pane has its own colour, golden around the mirrored cone in the middle.
- The Siegessäule stands left of the gate, not on its axis, where the attic would hide it. Keep the gap between the houses and the low trees in front of it, and no painted spire behind it.
- All pools and halos of lamplight are one instanced mesh.
- The equaliser dances, the beacon shows for a quarter of a second every two seconds, and the flags ripple.

Berlin borrows trees from `geneve/garden.js`, the mansard shape from `geneve/hotels.js` and `person()` from `streets.js`.

Belgrade's skyline lives in `js/gfx/cities/belgrade/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: positions, planting, people, flags |
| `fortress.js`, `masonry.js` | Kalemegdan's hill and terraces; its walls, buttresses, gate and tiled towers |
| `pobednik.js`, `victor.js` | The column and pedestal; the bronze figure with its falcon and sword |
| `temple.js`, `portal.js` | Saint Sava; its mosaics, bronze doors and steps |
| `town.js`, `roofs.js` | Street fronts, back houses and cafés; tiled roofs and dormers |
| `genex.js` | The Genex Tower and the kiosk |
| `plants.js` | Limes, chestnuts, poplars, cypresses, shrubs, ivy, flower beds and grass |
| `river.js` | The painted water sheet, glints, sailing boats, the barge and the near bank |
| `shore.js`, `blocks.js` | The far bank on two painted panels; New Belgrade, villages and Zemun |
| `danube.js` | The sunset on the sky wall |
| `skins.js` | Tiling textures for stone, tiles, marble, copper, concrete, plaster, signs and leaves |
| `seen.js` | Leaves surfaces that face away from the camera out of the picture |

Points to keep:

- `ground(x, z)` in `fortress.js` is the height of the lawn. Trees and people on the hill use it. The lawn steps up behind two lines, `FRONT` and `INNER`, which must follow the walls that hold the terraces; move both together.
- The sunset is orange. Copper has to be mixed bluer, tiles and stone greyer, and water much bluer, than they should look.
- `clad()` adds geometry with a skin to a `Bake`; `peel()` takes it out again as one mesh per skin and must run before `build()`. `clad()` deepens its own tints, because `grade()` skips textured parts.
- The far bank has its own panels because the sky wall is too coarse for windows and trees. They dip behind the water by `SINK`; less than that shows a pale line at the join.
- Trees nearer than `z = -4.5` get boughs and full crowns; those behind get the simple tree.
- `hideBacks()` in `seen.js` sorts triangles that no screen can show to the end of each mesh. This saves about 78,000 triangles and does not change the picture. Shadows still use them all. It relies on the camera staying on the skyline's centre line: if the camera changes, update `EYES`. Use it on still models only.
- `hideBacks()` also takes the texture off three.js's shared shadow material. Without that, one texture leaks each time the player leaves Belgrade.
- The shop signs carry generic words (bakery, tavern, bookshop, florist). No real brands.
- Saint Sava's rear towers stand wider than the front pair, so perspective does not hide them.
- The two flags ripple, the sailing boats and the barge move, the sun's path glints, and it lies left of the Genex Tower.

Belgrade borrows the swept limbs from `berlin/shapes.js`, `SHORE_Z` from `rio/bay.js`, helpers from `rio/shapes.js`, and `person()` from `streets.js`.

Amsterdam's skyline lives in `js/gfx/cities/amsterdam/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: both rows of houses, planting, people, flags |
| `houses.js` | One canal house from its description, and the plainer houses behind |
| `gables.js` | Bell, neck, step, spout, curved and renaissance gables, hoist beams, gable stones |
| `roofs.js` | Slate and tiled roofs, dormers, skylights and chimneys |
| `westerkerk.js`, `nave.js` | The Westertoren with its clock and imperial crown; the church behind it |
| `street.js` | Elms, tulips, bicycles, benches, lamps, bollards and people |
| `horizon.js` | The spring sky, and the hazy far city on two painted panels |
| `skins.js` | Brick, slate and paving textures, added to Belgrade's list |

Points to keep:

- `LEFT` and `RIGHT` in `skyline.js` list the houses outwards from the church, in the order of the approved picture. Houses beyond the picture's edges only show on wide screens.
- The tower is scaled to 92.5% of its height so that the weathercock clears the HUD at 1280 × 800.
- Sunlight warms every wall. Black brick needs its own light end (`CHARCOAL`), or it turns brown.
- The far city stands on panels, because the sky wall is too coarse for windows. `FOOT` lifts it above the roofs. It holds the Oude Kerk, Zuiderkerk, the palace dome, Saint Nicholas, the Munttoren and a windmill.
- The sills carry gable stones and flowers, never shop names. No real brands.
- The two flags ripple. Everything else stands still, so `hideBacks()` applies to it.

Amsterdam borrows `clad()`, `peel()`, `hideBacks()` and tree crowns from `belgrade/`, `SHORE_Z` from `rio/bay.js` and helpers from `rio/shapes.js`.

## The fifteen cities

| File | Mood (`night` / `wet` / `rain`) | Landmark band | In the field (`feature`, `field`) |
| --- | --- | --- | --- |
| `copenhagen.js` | Crisp morning (0 / 0 / 0) | Marble Church dome, Christiansborg, City Hall, Rosenborg, Church of Our Saviour, Tivoli (Nimb, Pagoda, turning Star Flyer, roller coaster with a moving train), Amalienborg, the Opera, the Black Diamond, Børsen, Round Tower, a short Nyhavn, the Little Mermaid, wind turbines | Chalk drawings, leaves, green cycle-lane lights; parked bikes and lamps on hedge cells |
| `geneve.js` | Alpine daylight (0 / 0 / 0) | Grand hotels with corner domes and invented watch signs on their roofs, Saint-Pierre Cathedral, the flower clock (moving second hand), the harbour with yachts, the Jet d’Eau (moving), Lake Geneva with sailing boats and a family of swans (moving), the Alps | Tram tracks |
| `paris.js` | Golden hour (0.15 / 0 / 0) | Louvre and its pyramid, Arc de Triomphe, Eiffel Tower, Notre-Dame, Sacré-Cœur, Moulin Rouge (turning sails), Haussmann blocks with corner domes | Pont Alexandre III, Pont Neuf, Pont des Arts; boats and houseboats on the Seine |
| `amsterdam.js` | Spring daylight (0 / 0 / 0) | Two rows of gabled canal houses, the Westerkerk with its blue crown, elms, tulip beds, bicycles, flags (moving), the old town's spires and a windmill in the haze | Two canals, five bridges and boats |
| `london.js` | Drizzly afternoon (0.3 / 0.85 / 0.5) | Palace of Westminster and Elizabeth Tower (honey limestone), Westminster Abbey, London Eye (turning), St Paul's, Buckingham Palace, Trafalgar Square, Tower of London, the City with the Shard and the Gherkin, terraces, pubs, a Tube station | Tower Bridge (towers fade while the walker crosses), Westminster and Millennium bridges; clippers, tug and barges, HMS Belfast; LOOK RIGHT paint; Abbey Road NW8 sign |
| `barcelona.js` | Mediterranean midday (0 / 0 / 0) | Sagrada Família with crane, Casa Batlló, Casa Amatller, La Pedrera, Torre Glòries, the Cathedral and Gothic Quarter with the Carrer del Bisbe bridge, Plaça Reial, Park Güell (wide screens), W Hotel, beach | La Rambla: Miró mosaic, tree grilles and shade, stall outlines, chalk, pigeons |
| `berlin.js` | Wet dusk (0.68 / 0.64 / 0) | The Reichstag with its glowing dome and flags, the Brandenburg Gate with the Quadriga, the Fernsehturm (blinking beacon), the Siegessäule in the distance, the East Side Gallery, a club in a brick works (moving equaliser), town houses with lit windows | Three-section tram, lit boarding shelters and blue cycle lane |
| `buenosaires.js` | Late-spring afternoon (0 / 0 / 0) | Casa Rosada and the Pirámide de Mayo, Obelisco, Caminito, Biblioteca Nacional, Floralis Genérica, Palacio de Aguas Corrientes, Puerto Madero's warehouses, cranes and towers along the far bank, Belle Époque blocks | Puerto Madero's dock (brick and granite walls, the frigate Sarmiento, yachts) with the Puente de la Mujer; jacarandas in the far hedges; tram rails |
| `mexico.js` | Sunset (0.35 / 0 / 0) | Chapultepec Castle above its lake with rowing boats, Torre Reforma, Torre BBVA, Bellas Artes, Torre Latinoamericana, the Zócalo with flag, Cathedral and Palacio Nacional, the Monumento a la Revolución, the volcanoes | The Diana, Ángel and Palma roundabouts; Reforma's planted reservation with young jacarandas; jacarandas in the far hedges; green Ecobici lanes |
| `belgrade.js` | Sunset (0 / 0 / 0) | Kalemegdan with its walls, towers and Pobednik, the Temple of Saint Sava on its square, the old town with its cafés, the Genex Tower, the Sava and Danube with sailing boats and a barge (moving), the Great War Island and New Belgrade | Green steel trusses over timber decks, stone end posts and river barges |
| `rome.js` | Golden dusk (0.2 / 0 / 0) | Colosseum, St Peter's, the Vittoriano, Castel Sant'Angelo, Trajan's Column, umbrella pines | Palazzo rooftops over the whole labyrinth (`plain: { palazzo: false, fountain: false }`); the Trevi Fountain, Spanish Steps, Four Rivers fountain and Pantheon in their piazzas |
| `tbilisi.js` | Blue hour (0.75 / 0 / 0) | Narikala, Kartlis Deda, Bridge of Peace, Sameba, Freedom Square and St George, Rustaveli with the Opera and Parliament, the sulphur baths, the leaning clock tower, Metekhi, Rike Park's tubes, cable car (moving); Mtatsminda on the sky wall | Lamp-light pools, leaves, painted crosses; lamps on hedge cells |
| `rio.js` | Tropical daylight (0 / 0 / 0) | Christ the Redeemer on Corcovado, the Santa Teresa hillside, the Arcos da Lapa with the moving Bondinho, the Metropolitan Cathedral, Sugarloaf and Morro da Urca with moving cable cars, Guanabara Bay with an island and sailing boats | Wave mosaics, planted islands and a stone crossing, with palms, parasols and striped deckchairs at the surf |
| `santiago.js` | Clear winter morning (0 / 0.15 / 0) | Gran Torre Costanera and its mall, the Sanhattan towers, La Moneda and its flag, Plaza de Armas and the Cathedral, Santa Lucía, the GAM, Cerro San Cristóbal with the Virgin and cable car, the Andes | Localised warning at the two-way cycle track, puddles |
| `lima.js` | Misty evening (0.6 / 0.4 / 0) | Barranco (Bajada de los Baños, Puente de los Suspiros, La Ermita, painted casonas, the library park), the Miraflores cliffs with lighthouse, paragliders and Parque del Amor; the Cathedral and Archbishop's Palace small in the haze; Cerro San Cristóbal | The Puente de la Paz (celeste tube truss, red two-way cycle track, glass strip); sodium light pools, puddles and localised bus stop markings |

The `walkThrough` helper in `streets.js` fades individual trusses, shelters and planted areas while a walker occupies them. Test both sides of a hop and the waiting partner in two-player mode. Decks and paths stay visible. The centre bridge in Belgrade keeps its two playable columns.

`night` above 0.4 switches vehicle headlights on (Berlin, Tbilisi and Lima).

## How the files are organised

Ten cities are single long files (about 2,100 to 3,200 lines). Rio, Geneve, Berlin, Belgrade and Amsterdam are split into small files in their own folders. The long files follow the same shape:

1. A header comment describing the scene.
2. Local helpers and texture painters.
3. One function per landmark or district, each adding geometry to a `Bake`.
4. `backdrop(c, o)`: 2D painting on the sky wall.
5. The default export: `env`, `backdrop`, `build(ctx)` returning `{ object, update(t, dt) }`. A module may also set `topY` on its default export to tell the camera the height of its tallest landmark (the stage defaults to 5.4); no city does so at present.

Almost everything is merged by the baker into a few meshes. Moving parts (the London Eye, cable cars, turbines, flags, paragliders) are separate small groups animated in `update`.

## Working on a city

```bash
node dev/shot.mjs "dev/view.html?city=rome" /tmp/rome.png 1280 800        # as the player sees it
node dev/shot.mjs "dev/view.html?city=rome" /tmp/rome-phone.png 420 860   # upright phone
node dev/shot.mjs "dev/view.html?city=rome&view=close" /tmp/rome-close.png
```

Then look at the image and judge it against the art guide. More viewer options are in [tooling.md](tooling.md).

Rules that matter most:

- Every skyline meets [the skyline standard](art-guide.md#the-skyline-standard) set by Rio.
- Nothing may hide the playing field (limits in the art guide).
- Stay within the performance budget; measure with `stage.renderer.info`.
- Keep the file valid at every save if others are working at the same time.
- Bake field art into `ctx.bake` (every city now does, Paris included) rather than a `Bake` of your own, so all the static field detail shares a few draw calls.
- If the backdrop uses a canvas `filter: blur()`, clip each blurred fill to its own box first (see Rome's `within()` and [rendering.md](rendering.md)); an unclipped blur is filtered over the whole 4096 × 1024 sky wall and can stall the first frame for many seconds.
- No allocations in `update(t, dt)`: use plain `for` loops rather than `forEach` closures there.

## Known rough edges

See [COLLABORATION.md](COLLABORATION.md) for the current list.
