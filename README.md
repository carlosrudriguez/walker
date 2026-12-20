# Walker

[![Walker: a road-crossing arcade game set in fifteen cities](documentation/images/cover.jpg)](https://carlosrudriguez.github.io/walker/)

A road-crossing arcade game set in fifteen cities. Guide a tourist across ever busier roads, photograph the landmarks, and fill your passport with stamps and gold stars.

**Play it:** https://carlosrudriguez.github.io/walker/

Open **EN** beside **How to play** and choose **English**, **Español**, **Français**, **Italiano** or **Português**. Walker starts in English and remembers your choice in this browser or installed app.

Para jugar en español, abre **EN** junto a **How to play** y elige **Español**. Walker recordará tu elección.

Pour jouer en français, ouvre **EN** à côté de **How to play** et choisis **Français**. Walker retiendra ton choix.

Per giocare in italiano, apri **EN** accanto a **How to play** e scegli **Italiano**. Walker ricorderà la tua scelta.

Para jogar em português, abra **EN** ao lado de **How to play** e escolha **Português**. Walker vai lembrar da sua escolha.

## Save Walker to your home screen

- **iPhone** — Open Walker in Safari, tap Share, then Add to Home Screen. Leave Open as Web App on if offered, then tap Add.
- **Android** — Open Walker in Chrome, tap ⋮, then Add to Home screen and Install. Some versions show Install app directly.

Launch Walker from its icon while online the first time. Give it a moment to save all fifteen cities for offline play. Progress is local to the browser or app, so your existing stamps may stay in the browser.

## The cities

From easiest to hardest:

1. Copenhagen
2. Geneve
3. Paris
4. Amsterdam
5. London
6. Barcelona
7. Berlin
8. Buenos Aires
9. México City
10. Belgrade
11. Rome
12. Tbilisi
13. Rio de Janeiro
14. Santiago
15. Lima

Each city has its own skyline, its own traffic (trams in Geneve, bicycles in Amsterdam, double-deckers in London, mototaxis in Lima) and something new to learn: left-hand traffic, stop-and-go waves, and express lanes with a warning light.

## How to play

- **Start a city** by tapping anywhere or pressing any key to dismiss the boarding pass. Traffic and the timer wait for you.
- **Move** with the arrow keys or WASD. On a phone, drag anywhere on the field to move. Keep dragging to turn or reverse. Lift to stop.
- **Solo** players visit every glowing camera spot to finish a city.
- **Two players** share a device. Choose your walkers and who starts. Take turns reaching a gold diamond, then take turns reaching any camera. Press Ready after each handoff. You can use the same camera.
- In pairs, each player has three lives and a separate timer. A hit or timeout sends that player back to the start with a fresh clock. If either runs out of lives, retry together. Both must finish to earn the stamp.
- Collect **three gold coins** in one city attempt to keep its treat. View your collection under **Treats** on the main menu. Select an earned treat for a close-up and a short note about it. Each coin earns 100 points. Stepping out of a lane just ahead of a bumper earns a **close-call** bonus.
- In solo you get **three lives** per city and a clock on every crossing. Run out of lives and you retry that city.
- **City Stars** represent their home cities. Look for one standing on a pavement, median, quay or bridge. Tap or click the character within three seconds, or press **C** to earn an optional gold star. Each city has one star shared across solo and pairs. Open **Encounters** on the main menu to see the portraits you have collected. Replay a city for another chance. [Meet the fifteen City Stars](https://carlosrudriguez.github.io/walker/dev/visitors.html).
- Tap **Pause** or press **P** or **Esc** to pause. Switching apps or tabs pauses play automatically. Choose **Resume** when you return.
- Open **Settings** with the cog to switch music and effects on or off independently and choose your solo character. The browser remembers these choices, progress and best score.
- **M** toggles all audio. [Listen to the three city loops](https://carlosrudriguez.github.io/walker/dev/music.html).

## How it is built

Plain HTML, CSS and JavaScript modules. There is no build step and nothing to install: GitHub Pages serves the repository root as it is.

The world is rendered in real 3D with [three.js](https://threejs.org) (vendored in `vendor/`, MIT licence). The roads, vehicles and walkers are built in code. Geneve, Amsterdam, Berlin, Belgrade and Rio combine illustrated skylines with 3D playfields. All sounds are synthesised. The menu and HUD reuse rendered views of the treat models from `assets/souvenirs/`.

| File | Purpose |
| --- | --- |
| `index.html`, `css/style.css` | Page, menus, HUD and layout |
| `manifest.webmanifest`, `sw.js`, `assets/icons/` | [Home-screen installation and offline play](documentation/installation.md) |
| `js/main.js`, `js/progress.js` | Game loop, input, menus, saved progress |
| `js/cities.js` | The fifteen levels: lanes, speeds, traffic mix, colours |
| `js/team.js`, `js/team-ui.js`, `css/team.css` | [Pass-and-play](documentation/pass-and-play.md) rules and interface |
| `js/world.js` | Game rules and simulation (no browser code) |
| `js/gfx/stage.js` | The 3D stage: camera, light, sky, and everything that moves |
| `js/gfx/ground.js` | Roads, pavements, kerbs and lane markings |
| `js/gfx/kit.js` | Shared modelling toolkit and materials |
| `js/gfx/cities/*.js` | One file per city: landmarks, light, weather, street dressing |
| `js/gfx/vehicles.js`, `walker.js`, `props.js` | Vehicles, the walker, photo spots and pick-ups |
| `js/fx2d.js`, `js/audio.js`, `js/music.js` | Screen effects and sound |
| `tools/verify.mjs`, `tools/playthrough.mjs` | Check that every city can be beaten, and that the real game plays end to end |
| `dev/` | Viewer and screenshot helpers for working on the art |

Developer documentation lives in [`documentation/`](documentation/); agents and contributors should start from [`AGENTS.md`](AGENTS.md).

## Tuning the difficulty

Levels live in `js/cities.js`. After changing one, run:

```bash
node tools/verify.mjs
```

It searches for a safe route to every camera spot from a spread of starting moments, using a deliberately slow player with a safety margin, and fails if any city has become too tight for human play.

To try a city directly, add `?city=7` (any number from 1 to 15) to the address.

## Running locally

Browsers do not load JavaScript modules from `file://`, so serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Licence

Walker © 2026 Carlos Rodríguez, licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). You may play, share and adapt it for non-commercial purposes if you credit Walker by Carlos Rodríguez, link to this repository and the licence, and say whether you made changes. Commercial use needs the owner's permission. three.js (`vendor/`, MIT) and the fonts (`assets/fonts/`, SIL Open Font Licence) keep their own licences. Full terms: [LICENSE](LICENSE).
