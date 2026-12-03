// Copies the surah list from quran-json, field values unchanged, into a small file the page loads.
import { readFileSync, writeFileSync } from 'node:fs';
const ar = JSON.parse(readFileSync('node_modules/quran-json/dist/chapters/index.json', 'utf8'));
const fr = JSON.parse(readFileSync('node_modules/quran-json/dist/chapters/fr/index.json', 'utf8'));
const en = JSON.parse(readFileSync('node_modules/quran-json/dist/chapters/en/index.json', 'utf8'));
const list = ar.map((s, i) => ({
  n: s.id, name: s.name, translit: s.transliteration, type: s.type, verses: s.total_verses,
  fr: fr[i].translation, en: en[i].translation,
}));
writeFileSync('src/data/surahs.json', JSON.stringify(list));
console.log('ok', list.length);
