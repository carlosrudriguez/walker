import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { CITIES } from '../js/cities.js';

const scope = 'https://example.org/walker/';
const read = path => readFileSync(new URL('../' + path, import.meta.url));

const offline = async () => { throw new Error('Offline'); };

// Time runs forty times faster inside the worker.
function worker(caches, fetch = offline) {
  const handlers = {};
  const self = {
    registration: { scope },
    addEventListener(type, handler) { handlers[type] = handler; },
  };
  const time = {
    Date: { now: () => performance.now() * 40 },
    setTimeout: (run, ms) => setTimeout(run, ms / 40),
    clearTimeout,
  };
  runInNewContext(read('sw.js').toString(), { self, caches, fetch, URL, Request, Response, AbortController, ...time });
  return handlers;
}

test('home-screen shortcuts stay inside the project and declare real PNG sizes', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const start = new URL(manifest.start_url, scope);
  assert.equal(start.href, scope);
  assert.equal(new URL(manifest.scope, scope).href, scope);
  assert.equal(new URL(manifest.id ?? start.href, start.origin).href, scope);
  assert.equal(manifest.display, 'standalone');
  for (const icon of manifest.icons) {
    const png = read(icon.src);
    assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20));
  }
});

test('installation caches all runtime files, including every skyline and treat', async () => {
  const manifests = readdirSync(new URL('../', import.meta.url)).filter(name => name.endsWith('.webmanifest'));
  const expected = ['index.html', ...manifests];
  for (const dir of ['css', 'js', 'assets', 'vendor']) {
    const files = readdirSync(new URL('../' + dir, import.meta.url), { recursive: true });
    for (const path of files) {
      if (/\.(js|css|woff2|png|webp)$/.test(path)) expected.push(dir + '/' + path);
    }
  }
  const cached = [];
  const { install } = worker({
    open: async () => ({ addAll: requests => cached.push(...requests.map(r => r.url)) }),
  });
  await new Promise(resolve => install({ waitUntil: resolve }));
  assert.deepEqual(cached.sort(), expected.map(path => new URL(path, scope).href).sort());
});

test('offline city links share the menu HTML and unrelated requests pass through', async () => {
  const { fetch } = worker({ match: async key => key });
  function request(path, mode = 'navigate') {
    let result;
    fetch({
      request: { method: 'GET', url: new URL(path, scope).href, mode },
      respondWith(response) { result = response; },
    });
    return result;
  }
  assert.equal(await request('?city=11'), scope + 'index.html');
  assert.equal(await request('index.html?debug'), scope + 'index.html');
  assert.equal(await request('js/main.js', 'cors'), scope + 'js/main.js');
  assert.equal(request('../another-project/'), undefined);
  assert.equal(request('dev/view.html'), undefined);
});

test('the page preloads exactly the modules a first visit needs for the title screen', () => {
  const preloaded = [...read('index.html').toString().matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]);
  // the three model modules and the first city are loaded by name, so that one may fail alone
  const pending = ['js/i18n.js', 'js/main.js', 'js/gfx/vehicles.js', 'js/gfx/walker.js', 'js/gfx/props.js', `js/gfx/cities/${CITIES[0].id}.js`];
  const needed = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (needed.has(file)) continue;
    needed.add(file);
    for (const [, from] of read(file).toString().matchAll(/(?:^|[};])\s*(?:import|export)\b[^'"`;]*?from\s*['"]([^'"]+)['"]/gm)) {
      pending.push(from === 'three' ? 'vendor/three.module.min.js' : new URL(from, 'https://x/' + file).pathname.slice(1));
    }
  }
  assert.deepEqual(preloaded.sort(), [...needed].sort());
});

test('the loading screen counts every file of the city art', () => {
  const files = readdirSync(new URL('../js/gfx/cities', import.meta.url), { recursive: true }).filter(name => name.endsWith('.js'));
  const [, counted] = read('js/loading.js').toString().match(/ART_FILES = (\d+)/);
  assert.equal(+counted, files.length);
});

test('a connection that hangs gives the whole visit the saved copy; a slow one does not', async () => {
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms / 40));
  const saved = { match: async () => 'saved' };
  function visit(fetch) {
    const asked = [];
    const worked = worker(saved, request => { asked.push(request.url); return fetch(request); });
    const get = (path, page) => {
      let result;
      worked.fetch({
        request: { method: 'GET', url: new URL(path, scope).href, mode: 'cors' },
        clientId: page,
        respondWith(response) { result = response; },
      });
      return result;
    };
    return { asked, get };
  }
  const body = (chunks, gap, end) => new Response(new ReadableStream({
    async start(stream) {
      for (let i = 0; i < chunks; i++) {
        await pause(gap);
        stream.enqueue(new Uint8Array(1));
      }
      if (end) stream.close();
    },
  }));

  const silent = visit(() => new Promise(() => {}));
  assert.equal(await silent.get('js/main.js', 'a'), 'saved');
  assert.equal(await silent.get('js/world.js', 'a'), 'saved');
  assert.equal(silent.asked.length, 1, 'the same page does not wait twice');
  await silent.get('js/main.js', 'b');
  assert.equal(silent.asked.length, 2, 'the next visit asks the server again');

  const halfway = visit(async () => body(1, 0, false));
  assert.equal(await halfway.get('js/main.js', 'a'), 'saved');

  // Eight seconds for one file, but never four without a byte. Another file
  // that is still waiting its turn must not be given up either.
  let turn;
  const slow = visit(request => (request.url.endsWith('main.js')
    ? Promise.resolve(turn = body(4, 2000, true))
    : pause(9000).then(() => body(1, 0, true))));
  const [first, second] = await Promise.all([slow.get('js/main.js', 'a'), slow.get('js/world.js', 'a')]);
  assert.equal(first, turn);
  assert.notEqual(second, 'saved');
});
