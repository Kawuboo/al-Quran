// Builds dist/ then packs it into one HTML file that opens with a double-click (no server needed).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = 'dist/assets/';
let html = readFileSync('dist/index.html', 'utf8');
for (const f of readdirSync(dir)) {
  const code = readFileSync(dir + f, 'utf8');
  if (f.endsWith('.js')) {
    html = html.replace(new RegExp(`<script[^>]*src="\\./assets/${f}"[^>]*></script>`), () => `<script type="module">${code}</script>`);
  } else if (f.endsWith('.css')) {
    html = html.replace(new RegExp(`<link[^>]*href="\\./assets/${f}"[^>]*>`), () => `<style>${code}</style>`);
  }
}
if (/\.\/assets\//.test(html)) throw new Error('an asset was not inlined');
writeFileSync(process.argv[2] || 'dist/al-quran.html', html);
console.log('ok', (html.length / 1e6).toFixed(1), 'MB');
