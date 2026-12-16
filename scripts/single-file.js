// Builds dist/ then packs it into one HTML file that opens with a double-click (no server needed).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const dir = 'dist/assets/';
if (readdirSync(dir).filter((f) => f.endsWith('.js')).length !== 1) throw new Error('code was split into several files; the single file would be incomplete');
// the page's security policy only allows script files, and this copy carries its code inside the page
let html = readFileSync('dist/index.html', 'utf8').replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
for (const f of readdirSync(dir)) {
  const code = readFileSync(dir + f, 'utf8');
  if (f.endsWith('.js')) {
    html = html.replace(new RegExp(`<script[^>]*src="\\./assets/${f}"[^>]*></script>`), () => `<script type="module">${code}</script>`);
  } else if (f.endsWith('.css')) {
    html = html.replace(new RegExp(`<link[^>]*href="\\./assets/${f}"[^>]*>`), () => `<style>${code}</style>`);
  }
}
if (/\.\/assets\//.test(html)) throw new Error('an asset was not inlined');
// the tafsir and the books ride along inside the page, since a file opened by double-click cannot fetch it
for (const name of ['tafsir-ar', 'tafsir-fr', 'tafsir-en', 'book-qudsi', 'book-nawawi', 'book-jardins', 'book-jardins-en']) {
  const data = readFileSync(`dist/${name}.json`, 'utf8').replace(/</g, '\\u003c');
  html = html.replace('</body>', () => `<script type="application/json" id="${name}">${data}</script></body>`);
}
writeFileSync(process.argv[2] || 'dist/al-quran.html', html);
console.log('ok', (html.length / 1e6).toFixed(1), 'MB');
