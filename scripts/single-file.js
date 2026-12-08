// Builds dist/ then packs it into one HTML file that opens with a double-click (no server needed).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = 'dist/assets/';
if (readdirSync(dir).filter((f) => f.endsWith('.js')).length !== 1) throw new Error('code was split into several files; the single file would be incomplete');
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
// the tafsir rides along inside the page, since a file opened by double-click cannot fetch it
for (const k of ['ar', 'fr']) {
  const tafsir = readFileSync(`dist/tafsir-${k}.json`, 'utf8').replace(/</g, '\\u003c');
  html = html.replace('</body>', () => `<script type="application/json" id="tafsir-${k}">${tafsir}</script></body>`);
}
writeFileSync(process.argv[2] || 'dist/al-quran.html', html);
console.log('ok', (html.length / 1e6).toFixed(1), 'MB');
