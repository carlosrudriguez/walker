# City art (`js/gfx/cities/`)

One module per city holds everything that makes it that city (its models live in a folder of the same name): light and weather, the painted far backdrop, 3D landmarks and street dressing. The contract every file follows (exports, coordinates, what the camera sees, style rules, performance budget) is in [art-guide.md](art-guide.md). Read that before editing any of these.

`index.js` loads city art through `loadCity(id)` and caches it in `CITY_GFX`. The game loads the menu's city before the title and the others [behind the menu](game-loop.md#start-up). The art viewer requests only its selected city. `loadCity()` resolves to whether the art is here. If it is not, the game [asks the player to reload](interface.md#waiting-for-a-city); a city that fails behind the menu is tried again, unseen, when it is chosen.

`shared/` holds the helpers that several cities use: textures, plants, roofs, sculpting, people, water, street scenery, the painted far city and the timing of cable cars. The [art guide](art-guide.md#shared-helpers-for-skylines) lists them. No city imports from another city's folder.

## Front-facing 3D skylines

The owner wants one skyline per city, in real 3D, seen from the front (Linear PER-281). All fifteen have it, each approved in the running game. Rio, Geneve, Berlin, Belgrade and Amsterdam came first and are the reference: follow [the skyline standard](art-guide.md#the-skyline-standard).

The stage leans the whole landmark band back 30° about the far kerb, so the camera sees it from 17° above the horizon. The road, camera and rules do not change. What it shows and hides is measured in [the art guide](art-guide.md#the-front-view).
Each city sets three values on its default export:

- `wallZ` moves the sky wall further back (all fifteen use -20 instead of the stage's own -7.5) for a deeper scene.
- `span` is the width in units that shows every landmark. A narrow screen that is not upright shrinks the band as one piece to fit it.
- `upright` frames the skyline on upright screens, where it is not shrunk to `span` but fills the height below the HUD: `x` is the middle of the part to show and `width` the least to show. With `rearranged: true` the city is built again when the screen is turned, and `buildSkyline({ upright })` places some landmarks differently:
  - Rio brings Corcovado and Sugarloaf closer together (`CLOSER`).
  - Berlin puts the Reichstag behind the gate, on the left, and moves the Victory Column (`UPRIGHT`).
  - Belgrade puts the Genex Tower behind the old town (`GENEX_UPRIGHT`).

Rio's skyline lives in `js/gfx/cities/rio/`: `skyline.js` holds the composition and animation, `buildings.js` the street fronts, `lapa.js` the aqueduct, `tram.js` the Bondinho, `cathedral.js` the cathedral, `redeemer.js` the Christ statue, `hills.js` the high ground and cable car, `bay.js` the island and painted far shore, and `museum.js` Niterói's museum across the bay. Its coordinates start at the pavement (`y = 0`). The leaning band faces the sun squarely, which bleaches colours, so `grade()` in `shared/front.js` deepens every vertex colour once after baking. Points to keep:

- Surfaces come from `clad()`: plaster on the town blocks and the hillside houses, concrete on the towers, the cathedral and the statue's terrace, clay tiles, leaves, setts, and `rioRock`, the streaked granite painted in `hills.js`. `rocky()` lays it over a hill as seen from the street, so that streaks run on across the facets.
- `tenants()` in `buildings.js` gives curtains, plants, washing and air conditioners random numbers of their own. The numbers passed in as `rand` place things; never draw extra ones from them. `range()` in `bay.js` keeps `grain` apart for the same reason.
- `bayWater()` in `bay.js` paints the ripples and the reflected shore. The sailing boats are one instanced mesh.
- Rio sits just under the triangle budget at 844 × 390. Paint new detail, or draw it as flat panes.

Geneve's skyline lives in `js/gfx/cities/geneve/`: `skyline.js` holds the composition and animation, `hotels.js` the hotel blocks and corner towers, `signs.js` the watchmakers' rooftop signs, `cathedral.js` Saint-Pierre, `garden.js` the flower clock, `harbour.js` the basin, quays and yachts, `lake.js` the Jet d'Eau and the painted Alps, `swans.js` the swan family. Points to keep:

- Surfaces come from `clad()`: `geneveStone` (dressed blocks, painted in `hotels.js`) on the hotels, `molasse` (the shared masonry in larger blocks, added in `cathedral.js`) on Saint-Pierre, the terrace and the harbour walls, and the shared slate, tile, copper, paving and leaves elsewhere. `buildSkyline()` peels them before `build()`.
- The strip of darker wall under each cornice repeats the wall's own pattern. Keep its offset equal to the wall's, or the joints no longer meet.
- The paving leaves out the harbour basin, whose water lies almost at pavement level.
- `lakeWater()` in `harbour.js` paints the ripples and the reflected shore of the lake.
- Saint-Pierre stands on a terrace (`HILL` in `skyline.js`) so that its portal clears the garden's balustrade.
- The ground plane is opaque, so the harbour water lies at pavement level and the quays rise around it.
- The jet is two veils and a rising core: transparent sheets whose streak textures scroll under fixed masks, with 150 drops along the crest.
- The three watch signs are invented houses: Piéton, Patience & Fils and Zébrault. Never use a real brand, or a mark that resembles one, and search for a new name before using it ("Zebrette" turned out to be a Swatch model).
- The swans follow `COURSE` in `swans.js` in line, cygnet in the middle, on the open water between the mole and the jet.
- The orange second hand of the flower clock ticks; the cream hands keep the 10:10 of the picture.

Berlin's skyline lives in `js/gfx/cities/berlin/`: `skyline.js` holds the composition and animation, `reichstag.js` the parliament and its glass dome, `gate.js` the Brandenburg Gate, `quadriga.js` the bronze group on top, `tower.js` the Fernsehturm, `victory.js` the Siegessäule, `wall.js` the East Side Gallery and the lettering, `club.js` the brick works with its neon door, `houses.js` the town houses, `dusk.js` the painted sky, the plaza and the lamplight, and `shapes.js` the helpers for floodlit stone, lit windows and swept figures. Points to keep:

- `uplit()` paints floodlight into the vertex colours, so a column is bright at its foot at no lighting cost. The stone wears `berlinLit`, a skin that shines by itself; gold and paint pass `skin: null` and go into the unlit `glow` material.
- Other surfaces come from `clad()`: `berlinStone` (sandstone, through `masonry()`) on the Reichstag and the gate, `berlinBrick` on the club, and the shared slate, plaster, leaves and setts. The painted surfaces are deepened for sunlit cities, so `EVENING_AIR` in `skyline.js` gives them their blue back.
- `farCity()` in `dusk.js` paints the distant city on two panels: terraces with lit windows, the cathedral dome, the town hall, twin spires, towers and cranes.
- The evening sun is pink. Stone has to be mixed yellower, and leaves greener, than they should look.
- Distance is a colour: `houses.js` has near, mid and far palettes that sink into the violet haze.
- The murals and the Reichstag's dedication share one canvas texture and one draw call. The kissing profiles are invented faces in the style of the picture.
- The glass dome is opaque: each pane has its own colour, golden around the mirrored cone in the middle.
- The Siegessäule stands left of the gate, not on its axis, where the attic would hide it. Keep the gap between the houses and the low trees in front of it, and no painted spire behind it.
- All pools and halos of lamplight are one instanced mesh.
- The equaliser dances, the beacon shows for a quarter of a second every two seconds, and the flags ripple.

Belgrade's skyline lives in `js/gfx/cities/belgrade/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: positions, planting, people, flags |
| `fortress.js`, `masonry.js` | Kalemegdan's hill and terraces; its walls, buttresses, gate and tiled towers |
| `pobednik.js`, `victor.js` | The column and pedestal; the bronze figure with its falcon and sword |
| `temple.js`, `portal.js` | Saint Sava; its mosaics, bronze doors and steps |
| `town.js`, `roofs.js` | Street fronts, back houses and cafés; tiled roofs and dormers |
| `genex.js` | The Genex Tower and the kiosk |
| `river.js` | The painted water sheet, glints, sailing boats, the barge and the near bank |
| `shore.js`, `blocks.js` | The far bank on two painted panels; New Belgrade, villages and Zemun |
| `danube.js` | The sunset on the sky wall |
| `signs.js` | Shop signs, as an extra surface for `clad()` |

Points to keep:

- `ground(x, z)` in `fortress.js` is the height of the lawn. Trees and people on the hill use it. The lawn steps up behind two lines, `FRONT` and `INNER`, which must follow the walls that hold the terraces; move both together.
- The sunset is orange. Copper has to be mixed bluer, tiles and stone greyer, and water much bluer, than they should look.
- `clad()` adds geometry with a skin to a `Bake`; `peel()` takes it out again as one mesh per skin and must run before `build()`. `clad()` deepens its own tints, because `grade()` skips textured parts.
- The far bank has its own panels because the sky wall is too coarse for windows and trees. They dip behind the water by `SINK`; less than that shows a pale line at the join.
- Trees nearer than `z = -4.5` get boughs and full crowns; those behind get the simple tree.
- `hideBacks()` in `shared/front.js` sorts triangles that no screen can show to the end of each mesh. This saves about 78,000 triangles and does not change the picture. Shadows still use them all. It relies on the camera staying on the skyline's centre line: if the camera changes, update `EYES`. Use it on still models only.
- `hideBacks()` also takes the texture off three.js's shared shadow material. Without that, one texture leaks each time the player leaves Belgrade.
- The shop signs carry generic words (bakery, tavern, bookshop, florist). No real brands.
- Saint Sava's rear towers stand wider than the front pair, so perspective does not hide them.
- The two flags ripple, the sailing boats and the barge move, the sun's path glints, and it lies left of the Genex Tower.

Amsterdam's skyline lives in `js/gfx/cities/amsterdam/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: both rows of houses, planting, people, flags |
| `houses.js` | One canal house from its description, and the plainer houses behind |
| `gables.js` | Bell, neck, step, spout, curved and renaissance gables, hoist beams, gable stones |
| `roofs.js` | Slate and tiled roofs, dormers, skylights and chimneys |
| `westerkerk.js`, `nave.js` | The Westertoren with its clock and imperial crown; the church behind it |
| `street.js` | Tulips, bicycles, benches, lamps and bollards |
| `horizon.js` | The spring sky, and the hazy far city on two painted panels |

Points to keep:

- `LEFT` and `RIGHT` in `skyline.js` list the houses outwards from the church, in the order of the approved picture. Houses beyond the picture's edges only show on wide screens.
- The tower is scaled to 92.5% of its height so that the weathercock clears the HUD at 1280 × 800.
- Sunlight warms every wall. Black brick needs its own light end (`CHARCOAL`), or it turns brown.
- The far city stands on panels, because the sky wall is too coarse for windows. `FOOT` lifts it above the roofs. It holds the Oude Kerk, Zuiderkerk, the palace dome, Saint Nicholas, the Munttoren and a windmill.
- The sills carry gable stones and flowers, never shop names. No real brands.
- The two flags ripple. Everything else stands still, so `hideBacks()` applies to it.

Rome's skyline and field live in `js/gfx/cities/rome/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: landmarks, houses, streets behind, planting, street life, flags and starlings |
| `surfaces.js`, `stonework.js` | Travertine, Roman brick, rounded tiles and lettering; columns, pediments, windows, statues and domes |
| `colosseum.js`, `trajan.js`, `forum.js`, `vittoriano.js`, `castle.js` | One monument or group each; `forum.js` also holds the Tabularium, `castle.js` the covered wall |
| `peters.js`, `colonnade.js` | Saint Peter's; the square with its obelisk and fountains |
| `bronzes.js` | Horses, the king, the quadrigas and the archangel |
| `palazzi.js`, `churches.js` | Houses for the front row and the streets behind; two churches, a bell tower and distant domes |
| `street.js`, `pines.js` | The terrace wall, lamps, scooters, cafés, people, pots and fountains; umbrella pines |
| `horizon.js` | The sunset, and the hazy hills of the city on two painted panels |
| `field-*.js` | The labyrinth of houses and the four piazzas, unchanged from the earlier single file |

Points to keep:

- The skyline stands on a terrace, `LIFT` above the pavement. Its low wall is the join between the field's rooftops, seen from above, and the streets behind, seen from the front. Keep street furniture behind z = -0.8, or the balustrade hides it.
- The Vittoriano stands on the Tabularium so that it shows above the Forum. The bridge of Castel Sant'Angelo widens towards the viewer so that every angel shows.
- The seating hides the lower storeys on the far side of the Colosseum, so they are not built. Nor is the arena floor.
- Signs are generic Italian words, and the scooters carry no badge. No real brands.
- Balusters, figures under 0.22 units and passers-by are simplified on purpose: the field alone takes about 52,000 triangles on wide screens.
- The flags ripple and the starlings circle. Everything else stands still, so `hideBacks()` applies to it.

Buenos Aires's skyline and dock live in `js/gfx/cities/buenosaires/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: landmarks, blocks, warehouses, towers, planting, street life |
| `rosada.js`, `mayo.js` | The Casa Rosada; the Pirámide de Mayo, fence, palms, grenadiers and Belgrano on horseback |
| `biblioteca.js`, `floralis.js`, `obelisco.js`, `aguas.js`, `ministry.js` | One landmark each: the library on its terrace, the steel flower, the Obelisco with the BA letters, the water palace, the block with the portrait |
| `caminito.js`, `lane.js` | The painted tin houses; paper flags, easels, lamps and the tango couple |
| `madero.js`, `cranes.js` | Brick warehouses, parasols and glass towers; the portal cranes |
| `belle.js`, `suburb.js` | Belle Époque blocks with cupolas; ordinary flats behind |
| `parts.js`, `rods.js` | Windows, balustrades, railings and mouldings; rods, tapered blocks and prisms |
| `street.js`, `trees.js`, `flags.js` | Lamps, cars, kiosks and passers-by; jacarandas, tipas and a palo borracho; flags and birds |
| `ground.js`, `horizon.js` | The pavements and Avenida 9 de Julio; the sky, and the hazy far city on two panels |
| `dock.js`, `dockwall.js`, `boats.js`, `mujer.js`, `hedge.js` | The playing field: the dock and its walls, the Sarmiento and yachts, the Puente de la Mujer, the hedge jacarandas |

Points to keep:

- The dock in the field is the only canal (owner's decision). The skyline has no other water than the pool of Floralis Genérica.
- The Biblioteca stands on a terrace so that it shows above the Casa Rosada. Floralis, the Obelisco and the water palace each have their own gap.
- The Casa Rosada is drawn 1.15 times larger, and its arch stands between two jacarandas of the field's hedge at 1280 × 800. Check that gap if you move either.
- Jacarandas are trees with boughs and crowns in several violets, never loose spots, and stand only where they hide nothing. `hedge.js` holds the lighter ones of the field.
- `span` is 23.5, to show the portrait block and the first crane. An upright screen shows neither.
- The Obelisco is plain white, without a stone skin, so that it stands out from the haze.
- Shop signs and stalls carry no real brands.
- The flags ripple, the birds circle the Obelisco and the couple dances. Everything else stands still, so `hideBacks()` applies to it.

Paris's skyline and river live in `js/gfx/cities/paris/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: landmarks, blocks, rear houses, moving parts |
| `louvre.js`, `pyramid.js` | The palace with its open wings; the courtyard with the glass pyramid |
| `arc.js` | The Arc de Triomphe, the Place de l'Étoile and the Champs-Élysées |
| `eiffel.js` | The tower, in open lattice |
| `notredame.js`, `nave.js`, `island.js` | The west front; the nave, apse and square; the island with its quay, river arm and footbridge |
| `sacrecoeur.js`, `montmartre.js`, `moulin.js` | The basilica; the hill with its steps and funicular; the Moulin Rouge and its sails |
| `houses.js`, `houselist.js`, `facade.js`, `shops.js`, `roofs.js` | Haussmann blocks: the builders, the list of houses, façade details, shopfronts, zinc and slate roofs |
| `street.js`, `gardens.js`, `figures.js` | Cars, lamps, the Métro entrance, kiosks and trees; the gardens and the pavement; people and statues |
| `forms.js`, `materials.js` | Shape helpers; skins, ironwork, signs and trim without shadows |
| `horizon.js` | The sky, and the hazy far city on two panels |
| `river.js`, `bridges.js` | The playing field: the Seine, its boats and the three bridges, unchanged from the earlier single file |

Points to keep:

- The Arc stands on a rise in the gap between the Louvre and the Eiffel Tower, at the head of the Champs-Élysées. Its opening stays empty, without a flag (owner's decision).
- Nothing tall stands behind the Eiffel Tower, so that its lattice shows against the haze.
- The Louvre's wings open towards the viewer so that the courtyard and pyramid show. Notre-Dame is turned to show its south side.
- Montmartre lifts the Sacré-Cœur above the roofs, behind the Moulin Rouge. The sails turn close to the corner tower beside them: check that gap if you move either.
- "Moulin Rouge" is the only real name on a sign. The shops carry generic French words.
- At its widest views the city is close to the triangle limit. Measure before you add anything.
- The sails turn and the Louvre's flag ripples. Everything else in the skyline stands still, so `hideBacks()` applies to it.

Barcelona's skyline and field art live in `js/gfx/cities/barcelona/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: landmarks, houses, rows behind, planting, street life, the slewing crane |
| `sagrada.js`, `nativity.js`, `towers.js`, `crane.js` | The Sagrada Família: nave, apse and crossing; the Nativity front; the towers; the tower crane |
| `batllo.js`, `amatller.js`, `pedrera.js` | Casa Batlló, Casa Amatller and La Pedrera |
| `cathedral.js`, `gothic.js`, `reial.js` | The Cathedral; old houses and Carrer del Bisbe with its bridge; Plaça Reial |
| `modern.js` | The sail-shaped hotel on its quay, and Torre Glòries |
| `guell.js` | Park Güell: gatehouses, dragon stair, hall of columns, serpentine bench, pines |
| `eixample.js`, `openings.js`, `rooftops.js` | Apartment houses; their windows, shutters, balconies and awnings; crowns, turrets and roof terraces |
| `sea.js`, `beach.js` | The water, breakers, yachts and gulls; the sand, promenade, palms, bars and bathers |
| `street.js`, `folk.js` | Plane and orange trees, bench lamps, cars, the pond, sardana dancers and the Canaletes fountain; passers-by |
| `hills.js` | The sky with its ships, and Collserola and the upper town on two painted panels |
| `faces.js`, `patterns.js`, `skins.js`, `sculpt.js` | The painted sheet for façades and its painters; stone, mosaic and paving skins; carved stone, figures and distant objects without shadows |
| `field.js`, `decals.js` | The playing field: La Rambla and its painted decals, unchanged from the earlier single file |

Points to keep:

- The front row holds every landmark side by side. The Cathedral stands beside the Sagrada Família, and Torre Glòries behind Casa Batlló, whose roof covers only its foot.
- Gaudí's stone is a relief: `relief()` in `sculpt.js` pushes a sheet in and out. A solid block behind it must stand clear of the deepest hollow, or it fills the windows and doors.
- The mosaics, the scales of Casa Batlló and the skin of Torre Glòries share one painted sheet and one draw call.
- The sail-shaped hotel carries no name or logo. No real brands.
- The church on Tibidabo and the Collserola tower stand in gaps between the towers in front. Check both if you move anything tall.
- The yachts sail closed courses clear of the hotel's quay, and the ships are painted on the horizon. Check the courses if you move the quay.
- La Rambla's signs are translated (`localisedSigns`); the label is part of the texture key.
- `faded()` draws distant models without shadows. At its widest views the city is close to the triangle limit. Measure before you add anything.
- The crane slews, the yachts and gulls circle and the breakers roll. The rest stands still, so `hideBacks()` applies to it.

México City's skyline and field art live in `js/gfx/cities/mexico/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: landmarks, town houses, towers, rows behind, moving parts, colour balance |
| `chapultepec.js`, `castle.js`, `lake.js` | The wooded hill with its ramp; the castle; the lake with its fountain, landing stage, ducks and rowing boats |
| `towers.js`, `latino.js`, `offices.js` | Torre Reforma and Torre BBVA; the Torre Latinoamericana; the other glass towers |
| `bellasartes.js`, `bellasdome.js` | The palace; its tiled domes, eagle and forecourt |
| `cathedral.js`, `sagrario.js`, `palacio.js`, `zocalo.js` | The Zócalo's buildings, one per file; the square with its flagpole and people |
| `revolucion.js` | The Monumento a la Revolución and its plaza |
| `town.js` | Town houses for the front row, the tiled house, and the blocks and roof terraces behind |
| `promenade.js`, `street.js`, `plants.js`, `people.js` | Where street life and trees stand; lamps, papel picado, the taco stand, kiosks and shoeshine chairs; jacarandas and ashes; passers-by |
| `flags.js` | The three flags with the coat of arms, in one mesh |
| `dusk.js`, `volcanoes.js`, `farcity.js` | The evening sky; the volcanoes on two painted panels, with the smoke; the hazy city in front of them |
| `parts.js`, `surfaces.js` | Windows, columns, cornices, statues and balustrades; stone, tezontle, tile and façade skins |
| `field.js`, `glorietas.js`, `paint.js`, `bits.js` | The playing field: Reforma, its three roundabouts and its painted markings, which look as they did in the earlier single file |

Points to keep:

- The evening sun is nearly all orange. `BALANCE` and `SKIN_BALANCE` in `skyline.js` keep marble white, copper green and glass blue. Glowing meshes and flags are not balanced.
- The Monumento a la Revolución has its real materials: pale chiluca stone, black volcanic stone and a green copper dome.
- Torre BBVA keeps its shape and carries no logo. No real brands.
- Torre Reforma, Torre BBVA and the Torre Latinoamericana stand apart against the sky. Iztaccíhuatl lies between them and Popocatépetl rises over the Cathedral. Check the gaps if you move anything tall.
- The lake is unlit (`glow`) so that it mirrors the sky; lit by the evening it turns indigo or brown. Each boat carries its own patch of shade.
- The boats follow one another round the lake with their oars out. The ducks and lily pads keep to the edge, clear of them.
- The field is painted again when the language changes (`localisedSigns`).
- At its widest views the city is close to the triangle limit. Measure before you add anything.
- Boats, flags, paper strings, smoke and the beacon move. The rest stands still, so `hideBacks()` applies to it, and to the still parts of the field.

Copenhagen's skyline and field art live in `js/gfx/cities/copenhagen/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: where everything stands, the boats and what moves |
| `land.js` | The ground, the quay and the near kerb; `SIZE` and the height of the ground and the open water |
| `cityhall.js`, `square.js`, `boulevard.js` | City Hall; its square with the Dragon Fountain, the Lur Blowers and Andersen; the boulevard to the west, seen on wide screens |
| `tivoli.js`, `gate.js`, `nimb.js`, `pagoda.js`, `coaster.js`, `rides.js` | Tivoli: grounds, lake and booths; the gate; Nimb; the Pagoda; the roller coaster in its mountain; the Star Flyer and the balloon wheel |
| `diamond.js`, `christiansborg.js`, `borsen.js` | The Black Diamond, Christiansborg and Børsen with its dragon spire |
| `opera.js`, `amalienborg.js`, `equestrian.js`, `marblechurch.js` | The line across the water: the Opera, the palaces and Amaliehaven, Frederik V on horseback, the Marble Church |
| `saviour.js`, `mermaid.js` | The Church of Our Saviour; the Little Mermaid |
| `nyhavn.js`, `cafes.js` | Nyhavn's houses; the cafés in front of them |
| `roundtower.js`, `rosenborg.js` | The Round Tower with Trinitatis Church; Rosenborg and the King's Garden |
| `town.js` | Ordinary streets, shops and the smaller churches |
| `water.js`, `ships.js`, `ferries.js`, `pier.js` | The harbour, Tivoli's lake and the Sound; sailing ships and the dinghy; the tour boat and harbour bus; the mole, lighthouse, crane, warehouses, buoys and turbines |
| `folk.js`, `flags.js` | People, bicycles, swans and gulls; every flag in one mesh |
| `horizon.js` | The painted sky and the far city on panels in front of the sky wall |
| `parts.js` | The palette, windows, rods, cornices, spires and small figures |
| `field.js` | The playing field: chalk, leaves, parked bicycles and lamps, unchanged from the earlier single file |

Points to keep:

- The city is built at 0.9 (`SIZE` in `land.js`) about x = 6.5, so that City Hall fits on the left at 1280 × 800 and the spires stay below the score bar. Only the far city panels keep full size. Use `ground(x, z)` and `sea(z)` for heights.
- The Opera, Amalienborg and the Marble Church share one line (`AXIS` in `skyline.js`). The ground climbs behind the quay so that the palaces, the statue and the church show above the Opera roof. Check all four palaces if you move Our Saviour's or Børsen.
- The harbour and Tivoli's lake share one painted sheet. Their reflections are painted from the positions of the houses and ships, so they follow `ROW`, `SHIPS` and `MIRROR`. Update the short list in `buildSkyline()` if you move the Opera or a ferry.
- Nyhavn is one district among several, at 0.7. Do not let it take over again.
- TIVOLI on the gate is the only name on a building. No real brands.
- The rides, the coaster train, the turbines, gulls, flags and water move, and the boats rock at their moorings. The train passes through the mountain. The rest stands still, so `hideBacks()` applies to it.
- In the running game the widest views and a phone on its side take about 260,000 triangles in 160 draw calls. Measure before you add anything.

Tbilisi's skyline and field art live in `js/gfx/cities/tbilisi/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: where every landmark stands, and what moves |
| `ridge.js`, `river.js`, `bridge.js` | The land, the quays and `ground(x, z)`; the Mtkvari with its reflections, tour boats and old stone bridge; the Bridge of Peace |
| `narikala.js`, `deda.js` | The fortress with Saint Nicholas; Kartlis Deda |
| `cablecar.js`, `mtatsminda.js` | The cable car and its two stations; the mountain with the wheel, mast and funicular |
| `opera.js`, `parliament.js`, `square.js`, `horsemen.js` | Rustaveli Avenue; Freedom Square and its column; Saint George and King Vakhtang |
| `baths.js`, `clock.js` | The blue bath, the brick domes and the mosque; the leaning clock tower |
| `church.js`, `sameba.js` | Metekhi and the small churches; the cathedral and its bell tower |
| `rike.js`, `tubes.js` | Rike Park; the two steel horns of its concert hall |
| `town.js`, `houses.js`, `balconies.js`, `carving.js` | Streets, lamps and people; one house; seven kinds of balcony; the sheet of fretwork, tiles and shop words |
| `planting.js`, `flags.js`, `shapes.js` | Trees and cypresses; three flags in one mesh; walls, windows and gables |
| `night.js`, `dusk.js` | The lamplight; the painted sky |
| `field.js` | The playing field: lamp-light pools, leaves, crosses and lamps, unchanged from the earlier single file |

Points to keep:

- Light comes from `Night` in `night.js`. Build a part with `place()` and give it `lamp()`, `halo()` and `pool()`; `kindle()` then lights every still vertex once, at no cost per frame. All halos and pools share one instanced mesh.
- The river stays dark behind the Bridge of Peace, so that its net of light shows.
- Rike Park's tubes follow the owner's photograph: solid horns clad in steel diamonds that swell into one body, one mouth of amber glass and one pale throat with steps. They are not open nets on legs.
- The cabins and the funicular cars turn round inside their stations, out of sight. The cable clears the ridge by 0.26 units: check the whole ride if you move a tree, tower or roof near it.
- Shop signs are ordinary Georgian words (wine, bread, café). No real brands.
- `veil()` must run after `peel()`, or the fretwork turns solid.
- The cabins, funicular, wheel, flags, river glints and the lights of the bridge move. The rest stands still, so `hideBacks()` applies to it.
- In the running game the widest views and a phone on its side take about 260,000 triangles in 180 draw calls. Measure before you add anything.

London's skyline and field art live in `js/gfx/cities/london/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: where every landmark stands, planting, people, and what moves |
| `elizabeth.js`, `victoria.js`, `palace.js` | Elizabeth Tower; the Victoria and Central Towers; the long front of the Palace of Westminster |
| `abbey.js`, `nave.js` | The west front of Westminster Abbey; the church behind it |
| `trafalgar.js`, `gallery.js` | Nelson's Column, lions and fountains; the National Gallery and St Martin-in-the-Fields |
| `buckingham.js`, `parks.js` | Buckingham Palace and the Victoria Memorial; St James's Park, Parliament Square, lawns and plane trees |
| `eye.js` | The London Eye, its deck and County Hall |
| `stpauls.js`, `dome.js` | St Paul's Cathedral; its dome |
| `tower.js`, `city.js` | The Tower of London; the glass towers of the City, a Wren steeple and the BT Tower |
| `rows.js`, `terraces.js`, `shops.js` | Where the ordinary streets stand; one house; shopfronts, the pub and the station |
| `street.js`, `traffic.js`, `people.js`, `statues.js`, `flags.js` | Paving, the Embankment wall and lamplight; buses, cabs, phone boxes and shelters; Londoners and pigeons; bronze and marble; the two flags |
| `gothic.js`, `classic.js`, `forms.js` | Tracery, pinnacles and turrets; columns, pediments and sashes; the palette and smallest parts |
| `skins.js`, `signs.js` | London's own painted surfaces; clocks, shop names and pictograms in one atlas |
| `sky.js`, `horizon.js` | The overcast sky; the far city on two painted panels |
| `field.js`, `bridges.js`, `towerbridge.js`, `boats.js` | The playing field, unchanged from the earlier single file |

Points to keep:

- The Palace of Westminster and Elizabeth Tower are warm tan, matched to the owner's photograph (`HONEY` in `gothic.js`). Never pale grey, never yellow. The Abbey stays pale (`PEARL`).
- The Gherkin, the Walkie-Talkie and the Shard are larger than their neighbours (owner's request). The Shard's tip ends just below the score bar at 1280 × 800, and Tower 42 stands beside the Walkie-Talkie because the Gherkin would hide it.
- Buckingham Palace stands on a slope so that it shows over the Parliament roofs, and the Central Tower stands to the left to clear it.
- The Eye needs a quiet background: keep County Hall low and pale. Its capsules clear the boarding deck (`DECK`) and the drive wheels; check a whole turn if you move either.
- The Embankment wall hides the first 1.45 units of ground behind it.
- The shop names stay in English in every language, as no skyline is translated (owner's decision, 2026-12-23). `localisedSigns` is for the paint on the road. The station and bus stops carry plain pictograms, not the roundel. The Crown is a generic pub name. No real brands.
- The flags cast no shadow. If they did, one texture would leak at each change of city.
- `peelFine()` moves tiny and distant parts into a mesh that casts no shadow. Run it before `peel()`.
- The Eye, two flags and the light on Canary Wharf move. The rest stands still, so `hideBacks()` applies to it.
- In the running game a phone on its side peaks at about 269,000 triangles, just under the limit, in about 160 draw calls. Measure before you add anything.

Santiago's skyline and field art live in `js/gfx/cities/santiago/`:

| File | Holds |
| --- | --- |
| `skyline.js` | The composition: where every landmark stands, street life, flags, and what moves |
| `church.js`, `lucia.js` | San Francisco, Torre Entel and the lattice masts; Cerro Santa Lucía with the Neptune terrace and the Hidalgo castle |
| `cathedral.js`, `armas.js` | The Cathedral; the Plaza de Armas with its statue, fountain and bandstand, the Portal and the Real Audiencia |
| `moneda.js`, `plaza.js` | La Moneda and the courtyard behind its gate; the Plaza de la Ciudadanía, the mast of the big flag (`MAST`) and the park |
| `hill.js`, `virgin.js`, `transport.js` | Cerro San Cristóbal with `height(x, z)` and `track(k)`; the Virgin; the funicular, the cable car and what rides on them |
| `towers.js`, `gam.js` | Costanera and its mall, Titanium La Portada and the towers round them; the GAM |
| `town.js`, `blocks.js` | Where the ordinary streets and towers stand; one block with its balconies, awnings and roof |
| `glass.js`, `fronts.js`, `atlas.js` | Painters of curtain walls; painters of house fronts and shops; the atlas that carries both |
| `andes.js`, `horizon.js` | The snowy ranges as painted height fields; the sky, foothills and mist, and the hazy far city |
| `condors.js`, `street.js`, `parts.js` | Three condors; paving, lamps, kiosk, bus shelter and trees; rods, balustrades, windows, clocks and people in winter coats |
| `field.js` | The playing field: the localised warning, puddles, leaves and lamps, unchanged from the earlier single file |

Points to keep:

- The Andes are the signature: two snowy ranges with ridges and blue shadow, mist at the foot, green foothills in front. They rise well above the city but stay clear of the score bar.
- The funicular cars pass on a loop halfway and rest behind their stations. The six cabins circulate, down the near cable and up the far one, and change cables behind the stations. No pixel shows at either end at any of the seven sizes: check again if you move a station, `track()` or the cable. The funicular cars cast no shadow, because it showed beside the station.
- `height()` keeps the ground in front of the track below the rails, and `woods()` keeps trees off it. The road and the pylons also stand on `height()`.
- Titanium La Portada has level floors that all bow the same way, a flat roof and a round helipad above it. The owner rejected floors that bent up to follow an arched roof.
- The big flag stands left of the palace's centre, or it covers the hill. Nothing tall may stand between the hill and Costanera, where the cable car runs.
- The front view hides the courtyards of La Moneda. One is seen through the open gate, and the orange trees stand before the wings.
- Shop signs are generic Spanish words. No real brands. The towers and the GAM keep their names as landmarks.
- Small parts go into the Bake `n`, which casts no shadow; only the main bodies go into `b`, because what casts a shadow is drawn twice. The second drawing is not in `renderer.info`.
- The two flags, the condors, the funicular, the cabins and the warning lights move. The rest stands still, so `hideBacks()` applies to it.
- In the running game a phone on its side takes about 264,000 triangles in 204 draw calls. Measure before you add anything.

Lima's skyline and field art live in `js/gfx/cities/lima/`:

| File | Holds |
| --- | --- |
| `skyline.js`, `land.js` | The composition: where every landmark stands, and what moves; the lie of the land, with the levels all the others ask for |
| `sea.js`, `cliff.js`, `coast.js` | The Pacific with surfers, boats and groynes; the painted beds of the cliffs; the beach and the clifftop walk |
| `lighthouse.js`, `amor.js`, `towers.js`, `gliders.js` | The lighthouse and its beams; the Parque del Amor; the towers of Miraflores; the paragliders |
| `ravine.js`, `flora.js`, `cycleway.js` | The Quebrada de Armendáriz, its plants, and the path the cyclists take into it |
| `bajada.js`, `suspiros.js`, `ermita.js` | The terrace of Barranco with its flowering wall, the double stair and the Bajada de los Baños; the Puente de los Suspiros; La Ermita |
| `quarter.js`, `casona.js`, `openings.js` | Where the houses stand; the painted mansions; their windows, doors and balconies |
| `park.js`, `library.js`, `promenade.js`, `street.js` | The square and its fountain; the clock-tower library; the promenade with its people; lamps and the anticucho cart |
| `cathedral.js`, `palace.js`, `plaza.js`, `cerro.js` | The old city in the haze: the Cathedral, the Archbishop's Palace, the Plaza Mayor and the low roofs; Cerro San Cristóbal and its cross |
| `horizon.js` | The evening sky, the towers round the bay and the foothills |
| `prints.js`, `murals.js`, `oldtown-prints.js` | The atlas of everything painted; the murals; carved portals and lattices |
| `forms.js`, `skim.js` | Rods, arches, balustrades, the limewashed plaster, lamplight and haze; what leaves out facets too small to see and joins meshes |
| `bridge.js` | The Puente de la Paz |
| `avenue.js`, `flats.js`, `verge.js` | The playing field: lamps, light pools, puddles and the localised bus stop; its atlas; the beds along both pavements |

Points to keep:

- Every wall wears one skin, `limewash`, added with `plaster()` in `forms.js`: houses, churches, the library, the Miraflores towers, the lighthouse, the promenade's paving and the bare slopes of the Cerro. Its `seed` moves the stains along, so that neighbours differ. Reuse it before adding a skin: each one costs a draw call for every group it is in. `gather()` puts the skins of the far group into the near one to save them, and `clear()` floodlights skins too.
- The Puente de la Paz stands on the left (`at: -0.8` in `js/cities.js`) and has **no tunnels** at its end. The owner rejected an earlier version that had them. The cyclists follow a red path that bends out of sight behind a planted bank.
- The bridge has a different place on every screen, so `ravine()` is built to fit it by `escort()` in `cycleway.js`, before the first frame and again only when the field's shape changes. `settle()` frees the old one. Check 768 × 1024 as well as the seven sizes: there the path has to stop short of Barranco (`EAST`).
- The bank must stay tall enough to hide a rider (`BANK`), and `LAST` far enough along the path to hide the headlight too.
- The beds of `verge.js` replace the plain hedge (`plain: { hedge: false }`). They stay open at the photo spots and in the cyclists' lanes. The strip on the near pavement stays below the walker's knees.
- Barranco leads. The Cathedral and the palace stay small in the haze. The cross on Cerro San Cristóbal keeps its halos behind it and stands on level ground; in front, they burnt out its middle.
- `localisedSigns` must keep working: the bus stop box in the road follows the player's language.
- `col()` in `kit.js` returns shared colours. Clone one before changing it, or every vehicle changes tint.
- People and plants keep their small facets through `fine()`; without it `skim()` takes off their faces. Small plants cast no shadow.
- The paragliders cross from beyond one edge of the widest screen to beyond the other. The sea, beams, flag, boats, mist and mast lights also move.
- In the running game a phone on its side takes about 267,000 triangles in 235 draw calls. Measure before you add anything.

## The fifteen cities

| File | Mood (`night` / `wet` / `rain`) | Landmark band | In the field (`feature`, `field`) |
| --- | --- | --- | --- |
| `copenhagen.js` | Crisp morning (0 / 0 / 0) | Front view (`copenhagen/`): City Hall and its square, Tivoli (Nimb, the Pagoda and its lake, the gate, the turning Star Flyer and balloon wheel, the roller coaster with a moving train), the Black Diamond, Christiansborg, Børsen, the Opera, Amalienborg and the Marble Church on one line, the Church of Our Saviour, the Little Mermaid, Nyhavn, the Round Tower, Rosenborg, wind turbines (moving) in the Sound | Chalk drawings, leaves, green cycle-lane lights; parked bikes and lamps on hedge cells |
| `geneve.js` | Alpine daylight (0 / 0 / 0) | Grand hotels with corner domes and invented watch signs on their roofs, Saint-Pierre Cathedral, the flower clock (moving second hand), the harbour with yachts, the Jet d’Eau (moving), Lake Geneva with sailing boats and a family of swans (moving), the Alps | Tram tracks |
| `paris.js` | Golden hour (0.15 / 0 / 0) | Front view (`paris/`): Haussmann blocks with corner domes, the Louvre and its pyramid, the Champs-Élysées climbing to the Arc de Triomphe, the Eiffel Tower and the Champ de Mars, Notre-Dame on its island, the Moulin Rouge (turning sails) below Montmartre and the Sacré-Cœur; Saint-Sulpice, the Tour Saint-Jacques and the Grande Arche in the haze | Pont Alexandre III, Pont Neuf, Pont des Arts; boats and houseboats on the Seine |
| `amsterdam.js` | Spring daylight (0 / 0 / 0) | Two rows of gabled canal houses, the Westerkerk with its blue crown, elms, tulip beds, bicycles, flags (moving), the old town's spires and a windmill in the haze | Two canals, five bridges and boats |
| `london.js` | Drizzly afternoon (0.3 / 0.85 / 0.5) | Front view (`london/`): Trafalgar Square with the National Gallery, Westminster Abbey, the Palace of Westminster and Elizabeth Tower (warm tan limestone), Buckingham Palace across St James's Park, the London Eye (turning), St Paul's, the Tower of London, the City with the Gherkin, the Walkie-Talkie and the Shard, terraces, shops, pubs and a station; the BT Tower behind; the Albert Hall, a power station and Canary Wharf (blinking light) in the haze | Tower Bridge (towers fade while the walker crosses), Westminster and Millennium bridges; clippers, tug and barges, HMS Belfast; LOOK RIGHT paint; Abbey Road NW8 sign |
| `barcelona.js` | Mediterranean midday (0 / 0 / 0) | Front view (`barcelona/`): the beach with yachts and gulls (moving), a sail-shaped hotel, Plaça Reial, Carrer del Bisbe with its bridge, the Cathedral, the Sagrada Família with its crane (moving), Casa Amatller, Casa Batlló, La Pedrera, Torre Glòries, Park Güell and streets of the Eixample, Collserola with Tibidabo behind | La Rambla: Miró mosaic, tree grilles and shade, translated stall signs, chalk, pigeons |
| `berlin.js` | Wet dusk (0.68 / 0.64 / 0) | The Reichstag with its glowing dome and flags, the Brandenburg Gate with the Quadriga, the Fernsehturm (blinking beacon), the Siegessäule in the distance, the East Side Gallery, a club in a brick works (moving equaliser), town houses with lit windows | Three-section tram, lit boarding shelters and blue cycle lane |
| `buenosaires.js` | Late-spring afternoon (0 / 0 / 0) | Front view (`buenosaires/`): Belle Époque blocks and the ministry block with the portrait, the Casa Rosada with the Pirámide de Mayo and Belgrano, the Biblioteca Nacional on its terrace, Floralis Genérica, the Obelisco with the BA letters (circling birds), the Palacio de Aguas Corrientes, Caminito with a dancing couple, Puerto Madero's warehouses, cranes and glass towers, jacarandas; the Congreso, Barolo and Kavanagh in the haze | Puerto Madero's dock (brick and granite walls, the frigate Sarmiento, yachts) with the Puente de la Mujer; jacarandas in the far hedges; tram rails |
| `mexico.js` | Sunset (0.35 / 0 / 0) | Front view (`mexico/`): Chapultepec Castle on its wooded hill above the lake with rowing boats (moving), Torre Reforma, Torre BBVA, Bellas Artes, Torre Latinoamericana (blinking beacon), the Zócalo with its flag (moving), Cathedral, Sagrario and Palacio Nacional, the Monumento a la Revolución, old town houses and glass towers, Iztaccíhuatl and smoking Popocatépetl | The Diana, Ángel and Palma roundabouts; Reforma's planted reservation with young jacarandas; jacarandas in the far hedges; green Ecobici lanes |
| `belgrade.js` | Sunset (0 / 0 / 0) | Kalemegdan with its walls, towers and Pobednik, the Temple of Saint Sava on its square, the old town with its cafés, the Genex Tower, the Sava and Danube with sailing boats and a barge (moving), the Great War Island and New Belgrade | Green steel trusses over timber decks, stone end posts and river barges |
| `rome.js` | Golden dusk (0.2 / 0 / 0) | Front view (`rome/`): Colosseum, Trajan's Column, the Forum below the Vittoriano, St Peter's and its square, Castel Sant'Angelo, two churches and a bell tower, streets of palazzi, umbrella pines and cypresses, on a terrace with cafés and scooters | Palazzo rooftops over the whole labyrinth (`plain: { palazzo: false, fountain: false }`); the Trevi Fountain, Spanish Steps, Four Rivers fountain and Pantheon in their piazzas |
| `tbilisi.js` | Blue hour (0.75 / 0 / 0) | Front view (`tbilisi/`): the old town with its carved balconies, Rustaveli with the Opera and Parliament, Freedom Square and St George, the sulphur baths, the leaning clock tower, Narikala, Kartlis Deda and the cable car (moving) on the ridge, the Mtkvari with the Bridge of Peace, Metekhi with King Vakhtang, Rike Park's tubes, Sameba, and Mtatsminda with its wheel, mast and funicular (moving) | Lamp-light pools, leaves, painted crosses; lamps on hedge cells |
| `rio.js` | Tropical daylight (0 / 0 / 0) | Christ the Redeemer on Corcovado, the Santa Teresa hillside, the Arcos da Lapa with the moving Bondinho, the Metropolitan Cathedral, Sugarloaf and Morro da Urca with moving cable cars, Guanabara Bay with an island and sailing boats | Wave mosaics, planted islands and a stone crossing, with palms, parasols and striped deckchairs at the surf |
| `santiago.js` | Clear winter morning (0 / 0.15 / 0) | Front view (`santiago/`): San Francisco, Cerro Santa Lucía, Torre Entel, the Plaza de Armas with the Cathedral, La Moneda with the big flag (moving), Cerro San Cristóbal with the Virgin, funicular and cable car (moving), condors (circling), the Gran Torre Costanera and its mall, Titanium La Portada and the Sanhattan towers, the GAM, ordinary streets with shops, the snowy Andes | Localised warning at the two-way cycle track, puddles |
| `lima.js` | Misty evening (0.6 / 0.4 / 0) | Front view (`lima/`): Barranco (Bajada de los Baños, Puente de los Suspiros, La Ermita, painted casonas, murals, the library park), the green Quebrada de Armendáriz, the Miraflores cliffs with lighthouse, paragliders (moving) and Parque del Amor, the Pacific with boats and surfers; the Cathedral and Archbishop's Palace small in the haze; Cerro San Cristóbal with its glowing cross | The Puente de la Paz on the left (celeste tube truss, red two-way cycle track, glass strip); planted beds along both pavements; sodium light pools, puddles and localised bus stop markings |

The `walkThrough` helper in `shared/streets.js` fades individual trusses, shelters and planted areas while a walker occupies them. Test both sides of a hop and the waiting partner in two-player mode. Decks and paths stay visible. The centre bridge in Belgrade keeps its two playable columns.

`night` above 0.4 switches vehicle headlights on (Berlin, Tbilisi and Lima).

## How the files are organised

Each city is a short module, with its models in small files in a folder of the same name. Together they follow the same shape:

1. A header comment describing the scene.
2. Local helpers and texture painters.
3. One function per landmark or district, each adding geometry to a `Bake`.
4. `backdrop(c, o)`: 2D painting on the sky wall.
5. The default export: `env`, `backdrop`, `build(ctx)` returning `{ object, update(t, dt) }`.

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
- If the backdrop uses a canvas `filter: blur()`, clip each blurred fill to its own box first (see [rendering.md](rendering.md)); an unclipped blur is filtered over the whole 4096 × 1024 sky wall and can stall the first frame for many seconds.
- No allocations in `update(t, dt)`: use plain `for` loops rather than `forEach` closures there.

## Known rough edges

See [COLLABORATION.md](COLLABORATION.md) for the current list.
