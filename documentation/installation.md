# Home-screen installation and offline play

See the [player instructions](../README.md#save-walker-to-your-home-screen). Use HTTPS or localhost. The manifest's start URL and scope are relative to its directory. Leave `id` unset so the resolved start URL also identifies the app. An explicit `./` ID would identify the entire GitHub Pages host. Launching from the icon opens the menu in a standalone window in either orientation.

The [language dropdown](localisation.md) selects a manifest with a description in the chosen language. Every language uses the same app identity and offline files. Players can change language offline once the game is cached.

On iPhone, check rotation by launching from the Home Screen, rotating between portrait and landscape, and tapping the route tabs, Settings switches and the in-game Pause and Resume buttons. Check that the top edge remains sharp. The [Chromium rotation checks](tooling.md#collision-and-touch-regression-checks) exercise the [installed app’s pointer handling](controls.md#home-screen-taps-on-iphone).

## Home-screen icons

Both use the game's 3D tourist. The owner chose **B, Zebra Hop**, with the stripes perpendicular to the tourist’s path. **A, Holiday Snap**, is the alternative portrait.

![Holiday Snap](icons/holiday-snap.png)
![Zebra Hop](../assets/icons/walker-512.png)

Use opaque square PNGs without rounded corners. Safari uses the 180 px Apple touch icon in `index.html`. The manifest includes 192 and 512 px icons and a separate 512 px maskable image with extra space around the tourist. Keep essential details inside a centred circle 80% of the image width. The browser tab retains the passport stamp.

## Air Mail

The operating system controls any initial launch image. Walker shows the [Air Mail introduction](interface.md#air-mail) as soon as its page opens. The manifest uses a cream launch background to match the paper. Browser and standalone launches share the same introduction.

## Updating the offline copy

`index.html` registers `sw.js` once the game has started and the art of every city has arrived, or once start-up has failed, so that the offline copy does not compete with the first visit for bandwidth. The worker installs a complete snapshot using Cache Storage. Online requests still fetch the live files, and revalidate each one with the server (`cache: 'no-cache'`). Without this, a phone could combine a fresh file with a stale copy from its ten-minute HTTP cache; the game then fails to start with an error such as ‘Importing binding name … is not found’. Unchanged files return 304 and cost little. If the network fails, or the server answers with an error page (404, 5xx), the worker serves the snapshot for known game URLs.

A connection can also hang, with no answer and no error. When the server has not sent a single byte, for any file, for four seconds (`SILENCE`), the worker cancels the request and gives that page the snapshot of everything until it is reloaded. A slow connection that still delivers does not count as silent. The next visit asks the server first again. If the connection hangs halfway through loading just after a release, old and new files can mix; if that stops the game from starting, the splash offers a reload, and while the connection still hangs that reload comes from the snapshot alone. On a first visit there is no snapshot to fall back on.

Both the directory and `index.html` use the same cached page, including when a city query is present. Saved progress stays in local storage. The browser may reclaim offline storage.

1. When releasing changes to game files, increment the version suffix in `sw.js`. Update the file list when adding, moving or removing runtime assets. If you add or remove a module that the game imports at start-up, or one of Copenhagen's, update the `modulepreload` links in `index.html` too. Include every city module and treat. Run `node --test tools/installation.test.mjs` to check both lists. A new worker revalidates each file, so an update downloads only what has changed.
2. Open the game online. The new worker waits until previous tabs and standalone windows close before replacing their offline copy. A failed download leaves the previous worker in place.
3. Reopen Walker and check the manifest and service worker in browser developer tools. Switch offline and reload the menu and `?city=11` (Rome). Check the icon and launch from the home screen on both platforms.
