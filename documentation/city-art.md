# City art (`js/gfx/cities/`)

One file per city holds everything that makes it that city: light and weather, the painted far backdrop, 3D landmarks and street dressing. The contract every file follows (exports, coordinates, what the camera sees, style rules, performance budget) is in [art-guide.md](art-guide.md). Read that before editing any of these.

`index.js` loads a city on demand (`loadCity(id)`) and caches it in `CITY_GFX`. A file that fails to load is replaced by an empty module, so the level still plays on bare ground.

## The ten cities

| File | Mood (`night` / `wet` / `rain`) | Hero landmarks |
| --- | --- | --- |
| `copenhagen.js` | Crisp morning (0 / 0 / 0) | Nyhavn townhouses and boats, Church of Our Saviour spire, the Little Mermaid, offshore wind turbines |
| `paris.js` | Golden hour (0.15 / 0 / 0) | Eiffel Tower, Arc de Triomphe, Sacré-Cœur on its mound, Haussmann blocks |
| `london.js` | Drizzly afternoon (0.3 / 0.85 / 0.5) | Elizabeth Tower and the Palace of Westminster, London Eye (turning), Tower Bridge, the Thames |
| `barcelona.js` | Mediterranean midday (0 / 0 / 0) | Sagrada Família with crane, Torre Glòries, W Hotel, beach and sea |
| `buenosaires.js` | Late-spring afternoon (0 / 0 / 0) | Obelisco, Casa Rosada, Caminito, jacarandas in bloom |
| `mexico.js` | Sunset (0.35 / 0 / 0) | Ángel de la Independencia, Palacio de Bellas Artes, Torre Latinoamericana, the volcanoes |
| `rome.js` | Golden dusk (0.2 / 0 / 0) | Colosseum, St Peter's, Pantheon, umbrella pines |
| `tbilisi.js` | Blue hour (0.75 / 0 / 0) | Narikala fortress, Kartlis Deda, Bridge of Peace, Sameba, cable car (moving) |
| `santiago.js` | Clear winter morning (0 / 0.15 / 0) | Gran Torre Costanera and Sanhattan, La Moneda, Cerro San Cristóbal, the Andes |
| `lima.js` | Misty evening (0.6 / 0.4 / 0) | Cathedral and Archbishop's Palace, Costa Verde cliffs and lighthouse, Cerro San Cristóbal, paragliders (moving) |

`night` above 0.4 switches vehicle headlights on (Tbilisi and Lima).

## How the files are organised

Each file is long (1,200 to 1,900 lines) but follows the same shape:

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

- Nothing may hide the playing field (limits in the art guide).
- Stay within the performance budget; measure with `stage.renderer.info`.
- Keep the file valid at every save if others are working at the same time.

## Known rough edges

See [COLLABORATION.md](COLLABORATION.md) for the current list.
