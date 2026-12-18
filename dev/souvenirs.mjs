// Optional art export. Start Walker locally, then run node dev/souvenirs.mjs [port].
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { CITIES } from '../js/cities.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  await page.route('**/js/main.js', route => route.fulfill({ contentType:'text/javascript', body:'' }));
  await page.goto(`http://127.0.0.1:${Number(process.argv[2] || 3000)}/`);
  await page.evaluate(async () => { window.renderItem = (await import('/dev/souvenirs.js')).turntable(); });
  for (const {id} of CITIES) {
    if (process.argv[3] && id !== process.argv[3]) continue;
    const data = await page.evaluate(key => window.renderItem(key), id);
    await writeFile(new URL(`../assets/souvenirs/${id}.webp`,import.meta.url),Buffer.from(data,'base64'));
  }
} finally {
  await browser.close();
}
