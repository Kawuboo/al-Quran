// Builds src/data/names.json, the 99 names of Allah, from sources/names/.
// Arabic, transliteration and English: the list of Jami at-Tirmidhi 3507 as published by hadith-api
// (Arabic edition and the English translation, public domain), word for word.
// French names and the short meanings in French and English: names-fr-en.json, written for this site.
// Short meanings and definitions in Arabic: names-ar.json, written for this site.
import { readFileSync, writeFileSync } from 'node:fs';

const src = (f) => JSON.parse(readFileSync(`sources/names/${f}`, 'utf8'));
const ar = src('ara-tirmidhi-3507.json').hadiths[0].text;
const en = src('eng-tirmidhi-3507.json').hadiths[0].text;
const ours = src('names-fr-en.json');
const oursAr = src('names-ar.json');

// Arabic: the words between "illa huwa" and the end of the quote; two names are written in several words
const words = ar.split(/\s+/);
const bare = words.map((w) => w.replace(/[\u064B-\u0652\u200F]/g, '')); // vowel marks may come in any order
const start = bare.indexOf('الرحمن'), end = bare.indexOf('الصبور');
const arNames = [words[start - 6]]; // اللَّهُ, from "huwa Allahu alladhi la ilaha illa huwa"
for (let k = start; k <= end;) {
  const n = words[k] === 'مَالِكُ' ? 2 : words[k] === 'ذُو' ? 3 : 1;
  arNames.push(words.slice(k, k + n).join(' '));
  k += n;
}

// English: "the Name (Transliteration)", comma separated; a name may carry a note in brackets of its own
const tail = en.slice(en.indexOf('Illā Huwa),') + 'Illā Huwa),'.length, en.lastIndexOf(')') + 1);
const enNames = [['Allah', 'Allāh']];
for (const part of tail.split(/\),\s*/)) {
  const m = /^\s*(.+?)\s*\(([^()]+)\)?$/.exec(part.replace(/\)$/, ''));
  if (!m) throw new Error(`cannot read: ${part}`);
  const name = m[1].replace(/^the /, 'The ').replace(/^[a-z]/, (c) => c.toUpperCase());
  enNames.push([name, m[2]]);
}

if (arNames.length !== 99 || enNames.length !== 99 || ours.length !== 99 || oursAr.length !== 99) throw new Error(`counts ${arNames.length} ${enNames.length} ${ours.length} ${oursAr.length}`);
const names = arNames.map((a, i) => ({ n: i + 1, ar: a, tr: enNames[i][1], en: enNames[i][0], ...ours[i], ...oursAr[i] }));
writeFileSync('src/data/names.json', JSON.stringify(names));
console.log('ok', names.length, names[1], names[98]);
