// Screenshots on a phone and a desktop screen: node scripts/shots.js <url> <outDir> [suffix]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const [url = 'http://localhost:4173/', out = 'shots', suffix = ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const targets = [
  ['telephone', { ...devices['iPhone 13'] }],
  ['ordinateur', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }],
];
for (const [name, opts] of targets) {
  const page = await browser.newPage(opts);
  page.on('console', (m) => m.type() === 'error' && console.log(name, 'console:', m.text()));
  page.on('pageerror', (e) => console.log(name, 'pageerror:', e.message));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${out}/${name}${suffix}.png` });
  await page.close();
}
await browser.close();
console.log('ok');
