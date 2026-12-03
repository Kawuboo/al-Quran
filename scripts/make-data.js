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

// Every verse, values unchanged: verses[s][v] = [arabic, french, english, transliteration].
const verses = ar.map((s) => {
  const f = JSON.parse(readFileSync(`node_modules/quran-json/dist/chapters/fr/${s.id}.json`, 'utf8')).verses;
  const e = JSON.parse(readFileSync(`node_modules/quran-json/dist/chapters/en/${s.id}.json`, 'utf8')).verses;
  return f.map((v, i) => {
    if (e[i].text !== v.text || e[i].transliteration !== v.transliteration) throw new Error(`fr/en disagree at ${s.id}:${v.id}`);
    return [v.text, v.translation, e[i].translation, v.transliteration];
  });
});
writeFileSync('src/data/verses.json', JSON.stringify(verses));
console.log('verses', verses.flat().length);
