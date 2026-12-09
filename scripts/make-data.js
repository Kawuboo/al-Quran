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

// Every verse, values unchanged:
// verses[s][v] = [arabic, french, english, transliteration, french notes, english notes].
// Arabic text and transliteration from quran-json; translations and their notes from QuranEnc.com
// (sources/quranenc, saved by the "QuranEnc data" workflow); the tafsir goes to its own file, loaded on demand.
const qe = (k) => JSON.parse(readFileSync(`sources/quranenc/${k}.json`, 'utf8'));
const qfr = qe('french_hameedullah'), qen = qe('english_saheeh');
const at = (src, s, i) => {
  const r = src[s.id - 1][i];
  if (Number(r.sura) !== s.id || Number(r.aya) !== i + 1) throw new Error(`QuranEnc out of order at ${s.id}:${i + 1}`);
  return r;
};
const verses = ar.map((s) => {
  const f = JSON.parse(readFileSync(`node_modules/quran-json/dist/chapters/fr/${s.id}.json`, 'utf8')).verses;
  if (qfr[s.id - 1].length !== f.length || qen[s.id - 1].length !== f.length) throw new Error(`verse count differs in ${s.id}`);
  return f.map((v, i) => {
    const fr = at(qfr, s, i), en = at(qen, s, i);
    return [v.text, fr.translation, en.translation, v.transliteration, fr.footnotes, en.footnotes];
  });
});
writeFileSync('src/data/verses.json', JSON.stringify(verses));
console.log('verses', verses.flat().length);
// tafsir: al-Muyassar in Arabic, and al-Mukhtasar in its French translation
for (const [file, key] of [['ar', 'arabic_moyassar'], ['fr', 'french_mokhtasar']]) {
  const src = qe(key);
  const tafsir = ar.map((s) => src[s.id - 1].map((r, i) => at(src, s, i).translation));
  writeFileSync(`public/tafsir-${file}.json`, JSON.stringify(tafsir));
  console.log(key, tafsir.flat().length);
}
// al-Muyassar in English: a machine translation of the Arabic, made at the site owner's request
// (sources/muyassar-en.json, one { s, v, en } per verse); the page labels it as such.
const muyassarEn = JSON.parse(readFileSync('sources/muyassar-en.json', 'utf8'));
const tafsirEn = ar.map((s) => Array.from({ length: s.total_verses }, () => null));
for (const { s, v, en } of muyassarEn) tafsirEn[s - 1][v - 1] = en;
if (tafsirEn.flat().some((x) => !x)) throw new Error('muyassar-en: a verse has no English');
writeFileSync('public/tafsir-en.json', JSON.stringify(tafsirEn));
console.log('muyassar en', tafsirEn.flat().length);
