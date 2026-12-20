# Vehicles (`js/gfx/vehicles.js`)

All fourteen vehicle types as toy-scale 3D models, built in code.

## Contract

```js
createVehicle(v, theme, env) // returns a THREE.Object3D
```

- `v` is `{ type, len, variant }` from the simulation. `variant` is a stable random number in `0..1` used to pick colours and body styles.
- `theme` is the city's `theme` from `js/cities.js`; `env.night` is `0..1`.
- The model faces `+x` (the stage turns it for left-moving lanes), is centred on x and z, has its wheels on `y = 0`, and is exactly `v.len` long.
- Optional `object.userData.update = (t, speed) => {}` for animation (pedalling, the ambulance light bar).
- A mesh that swaps between cached geometries (the pedalling frames) lists every one of them in `mesh.userData.geometries`, so the stage can tell which are still in use when it frees an old scene.

Size limits, so vehicles do not hide the lane behind them: cars about 0.48 high, vans 0.7, buses and lorries about 0.95, the double-decker at most 1.15; width up to about 0.66.

## The fourteen types

| Type | Model | Livery source |
| --- | --- | --- |
| `car` | Hatchback, saloon or small SUV by variant | `theme.cars` |
| `taxi` | Saloon with roof sign; London's is a black cab | `theme.taxi` (`body`, `roof`, `doors`, `hood`, `sign`) |
| `beetle` | Rounded classic "bug" | `theme.beetle` or `theme.cars` |
| `van` | Minibus / panel van | `theme.van` |
| `bus` | City bus; double-decker when `theme.bus.double` | `theme.bus` |
| `tram` | Geneve’s two-section tram with diamond pantograph | `theme.tram` |
| `longTram` | Berlin’s three-section tram with tapered cabs, two bellows, lit passenger windows and a single-arm pantograph | `theme.tram` |
| `artic` | Articulated bus | `theme.bus` |
| `truck` | Cab and box body | by variant |
| `bike` | Cyclist | by variant |
| `cargo` | Cargo bike with a front box | by variant |
| `moto` | Scooter with rider | by variant |
| `mototaxi` | Three-wheeled motor rickshaw | by variant |
| `express` | Ambulance with flashing light bar | fixed |

Lengths are in `VTYPES` in `js/world.js`. A new type needs an entry there, a builder here and a stand-in in `fallback.js`.

## How it stays fast

About 200 vehicle objects exist at once (four copies of each; see [rendering.md](rendering.md)).

- Each distinct look (type, livery, body style, day or night) is modelled once, merged into **one geometry** and kept in a `cache`. Copies share it.
- A per-vertex `surf` attribute (roughness, metalness, glow) lets paint, glass, rubber, chrome and lamps share **one material** (`vehicleMaterial`). A vehicle is therefore one draw call, plus one ground decal with a shared material (contact shadow, and at night a soft pool of light ahead of the bumper).
- Triangles per vehicle run from about 1,300 (bike) to about 2,500 (beetle); the budget is 2,600 for four-wheelers and 1,500 for two-wheelers (the mototaxi, at about 1,730, is over).
- Detail on every type: lamp housings, indicators, grilles, badges, number plates, mirrors, handles, shut lines, wipers, people behind the glass; liveries, blinds and roof kit by type. Vehicles are seen from every side now (they turn corners in Rome and ride along the bridge in Lima), so detail goes all round.

## Night

When `env.night > 0.4` (`NIGHT_AT`), lamps glow and the ground decal adds a faint warm pool from the front bumper to about 1.2 cells ahead. Keep it faint: an earlier version had bright blobs that hid the road.

## Working on vehicles

`dev/vehicles.html` is a showroom that lines up every type and livery:

```bash
node dev/shot.mjs "dev/vehicles.html?wait=dev/view.html&types=bus,artic" /tmp/buses.png 1280 800
node dev/shot.mjs "dev/vehicles.html?wait=dev/view.html&night=0.8&stats=1" /tmp/night.png 1280 800
```

(`wait=dev/view.html` only makes the screenshot script wait for the page's "ready" signal.) Options are listed at the top of the page: `types`, `night`, `n`, `cam`, `pos`/`look`, `t`, `live`, `stats`.

Always also check at game-camera size (`dev/view.html?city=london`): vehicles are small on screen, so the silhouette must read from above and behind.

## Known rough edges

See [COLLABORATION.md](COLLABORATION.md).
