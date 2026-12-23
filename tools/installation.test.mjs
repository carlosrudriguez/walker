import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const scope = 'https://example.org/walker/';
const read = path => readFileSync(new URL('../' + path, import.meta.url));

function worker(caches) {
  const handlers = {};
  const self = {
    registration: { scope },
    addEventListener(type, handler) { handlers[type] = handler; },
  };
  const fetch = async () => { throw new Error('Offline'); };
  runInNewContext(read('sw.js').toString(), { self, caches, fetch, URL, Request, Response });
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

test('the page preloads exactly the modules it needs before the city art', () => {
  const preloaded = [...read('index.html').toString().matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(m => m[1]);
  // stage.js loads the three model modules by name, so that one may fail alone
  const pending = ['js/i18n.js', 'js/main.js', 'js/gfx/vehicles.js', 'js/gfx/walker.js', 'js/gfx/props.js'];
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
