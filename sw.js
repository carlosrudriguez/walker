// Keep a complete offline copy, including cities the player has yet to visit.
// Cache storage is shared with other projects on the same GitHub Pages host.
const scope = self.registration.scope;
const prefix = 'walker:' + scope + ':';
const version = prefix + '28';
const files = [
  'index.html',
  'manifest.webmanifest',
  'manifest.es-MX.webmanifest',
  'manifest.fr-FR.webmanifest',
  'manifest.it-IT.webmanifest',
  'manifest.pt-BR.webmanifest',
  'assets/fonts/bricolage-grotesque-condensed-latin.woff2',
  'assets/fonts/figtree-latin.woff2',
  'assets/icons/walker-180.png',
  'assets/icons/walker-192.png',
  'assets/icons/walker-512.png',
  'assets/icons/walker-maskable.png',
  'assets/souvenirs/amsterdam.webp',
  'assets/souvenirs/barcelona.webp',
  'assets/souvenirs/belgrade.webp',
  'assets/souvenirs/berlin.webp',
  'assets/souvenirs/buenosaires.webp',
  'assets/souvenirs/copenhagen.webp',
  'assets/souvenirs/geneve.webp',
  'assets/souvenirs/lima.webp',
  'assets/souvenirs/london.webp',
  'assets/souvenirs/mexico.webp',
  'assets/souvenirs/paris.webp',
  'assets/souvenirs/rio.webp',
  'assets/souvenirs/rome.webp',
  'assets/souvenirs/santiago.webp',
  'assets/souvenirs/tbilisi.webp',
  'css/style.css',
  'css/team.css',
  'js/audio.js',
  'js/music.js',
  'js/cities.js',
  'js/fx2d.js',
  'js/gfx/cities/amsterdam.js',
  'js/gfx/cities/amsterdam/gables.js',
  'js/gfx/cities/amsterdam/horizon.js',
  'js/gfx/cities/amsterdam/houses.js',
  'js/gfx/cities/amsterdam/nave.js',
  'js/gfx/cities/amsterdam/roofs.js',
  'js/gfx/cities/amsterdam/skyline.js',
  'js/gfx/cities/amsterdam/street.js',
  'js/gfx/cities/amsterdam/westerkerk.js',
  'js/gfx/cities/barcelona.js',
  'js/gfx/cities/belgrade.js',
  'js/gfx/cities/belgrade/blocks.js',
  'js/gfx/cities/belgrade/danube.js',
  'js/gfx/cities/belgrade/fortress.js',
  'js/gfx/cities/belgrade/genex.js',
  'js/gfx/cities/belgrade/masonry.js',
  'js/gfx/cities/belgrade/pobednik.js',
  'js/gfx/cities/belgrade/portal.js',
  'js/gfx/cities/belgrade/river.js',
  'js/gfx/cities/belgrade/roofs.js',
  'js/gfx/cities/belgrade/shore.js',
  'js/gfx/cities/belgrade/signs.js',
  'js/gfx/cities/belgrade/skyline.js',
  'js/gfx/cities/belgrade/temple.js',
  'js/gfx/cities/belgrade/town.js',
  'js/gfx/cities/belgrade/victor.js',
  'js/gfx/cities/berlin.js',
  'js/gfx/cities/berlin/club.js',
  'js/gfx/cities/berlin/dusk.js',
  'js/gfx/cities/berlin/gate.js',
  'js/gfx/cities/berlin/houses.js',
  'js/gfx/cities/berlin/quadriga.js',
  'js/gfx/cities/berlin/reichstag.js',
  'js/gfx/cities/berlin/shapes.js',
  'js/gfx/cities/berlin/skyline.js',
  'js/gfx/cities/berlin/tower.js',
  'js/gfx/cities/berlin/victory.js',
  'js/gfx/cities/berlin/wall.js',
  'js/gfx/cities/buenosaires.js',
  'js/gfx/cities/copenhagen.js',
  'js/gfx/cities/geneve.js',
  'js/gfx/cities/geneve/cathedral.js',
  'js/gfx/cities/geneve/garden.js',
  'js/gfx/cities/geneve/harbour.js',
  'js/gfx/cities/geneve/hotels.js',
  'js/gfx/cities/geneve/lake.js',
  'js/gfx/cities/geneve/signs.js',
  'js/gfx/cities/geneve/skyline.js',
  'js/gfx/cities/geneve/swans.js',
  'js/gfx/cities/index.js',
  'js/gfx/cities/lima.js',
  'js/gfx/cities/london.js',
  'js/gfx/cities/mexico.js',
  'js/gfx/cities/paris.js',
  'js/gfx/cities/rio.js',
  'js/gfx/cities/rio/bay.js',
  'js/gfx/cities/rio/buildings.js',
  'js/gfx/cities/rio/cathedral.js',
  'js/gfx/cities/rio/hills.js',
  'js/gfx/cities/rio/lapa.js',
  'js/gfx/cities/rio/museum.js',
  'js/gfx/cities/rio/redeemer.js',
  'js/gfx/cities/rio/skyline.js',
  'js/gfx/cities/rio/tram.js',
  'js/gfx/cities/rome.js',
  'js/gfx/cities/santiago.js',
  'js/gfx/cities/shared/front.js',
  'js/gfx/cities/shared/palms.js',
  'js/gfx/cities/shared/people.js',
  'js/gfx/cities/shared/plants.js',
  'js/gfx/cities/shared/roofs.js',
  'js/gfx/cities/shared/shapes.js',
  'js/gfx/cities/shared/skins.js',
  'js/gfx/cities/shared/sky.js',
  'js/gfx/cities/shared/streets.js',
  'js/gfx/cities/shared/surfaces.js',
  'js/gfx/cities/shared/trees.js',
  'js/gfx/cities/shared/water.js',
  'js/gfx/cities/tbilisi.js',
  'js/gfx/fallback.js',
  'js/gfx/ground.js',
  'js/gfx/kit.js',
  'js/gfx/props.js',
  'js/gfx/stage.js',
  'js/gfx/vehicles.js',
  'js/gfx/visitors.js',
  'js/gfx/walker.js',
  'js/i18n.js',
  'js/language-ui.js',
  'js/locales/en-GB.js',
  'js/locales/es-MX.js',
  'js/locales/fr-FR.js',
  'js/locales/it-IT.js',
  'js/locales/pt-BR.js',
  'js/main.js',
  'js/progress.js',
  'js/rome.js',
  'js/star-ui.js',
  'js/stars.js',
  'js/team-ui.js',
  'js/team.js',
  'js/world.js',
  'vendor/BufferGeometryUtils.js',
  'vendor/RoundedBoxGeometry.js',
  'vendor/three.module.min.js',
];
const urls = new Set(files.map(file => new URL(file, scope).href));

self.addEventListener('install', event => {
  // Reuse fresh responses from the first page load. Refresh the full set on updates.
  const policy = self.registration.active ? 'reload' : 'default';
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, { cache: policy })))
  ));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key))
  )));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // City and debug links use the same HTML. Keep the original address for main.js.
  if (request.mode === 'navigate') url.search = '';
  const key = url.href === scope ? scope + 'index.html' : url.href;
  if (!urls.has(key)) return;

  // Prefer the live checkout, including during local development. Revalidate
  // every file, so a release never mixes with stale copies in the HTTP cache.
  // An error page (404, 5xx) is no better than no network: use the snapshot then too.
  const snapshot = () => caches.match(key, { cacheName: version });
  event.respondWith(fetch(request, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok || response.type === 'opaqueredirect') return response;
    return (await snapshot()) || response;
  }).catch(async () => (await snapshot()) || Response.error()));
});
