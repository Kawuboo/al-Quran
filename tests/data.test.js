import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const surahs = JSON.parse(readFileSync(new URL('../src/data/surahs.json', import.meta.url)));
const MEDINAN = [2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 76, 98, 99, 110];

test('exactly 114 surahs, numbered 1..114', () => {
  assert.equal(surahs.length, 114);
  surahs.forEach((s, i) => assert.equal(s.n, i + 1));
});
test('6236 verses in total', () => {
  assert.equal(surahs.reduce((a, s) => a + s.verses, 0), 6236);
});
test('28 Medinan surahs, exactly the Tanzil list', () => {
  assert.deepEqual(surahs.filter((s) => s.type === 'medinan').map((s) => s.n), MEDINAN);
});
test('every verse of the full text is present', () => {
  const full = JSON.parse(readFileSync(new URL('../node_modules/quran-json/dist/quran.json', import.meta.url)));
  assert.equal(full.reduce((a, s) => a + s.verses.length, 0), 6236);
  full.forEach((s, i) => assert.equal(s.verses.length, surahs[i].verses));
});

const verses = JSON.parse(readFileSync(new URL('../src/data/verses.json', import.meta.url)));
const QE = (k) => JSON.parse(readFileSync(new URL(`../sources/quranenc/${k}.json`, import.meta.url)));
const Q = (f) => JSON.parse(readFileSync(new URL(`../node_modules/quran-json/dist/${f}`, import.meta.url)));
test('every verse is shown exactly as in the source (6236, unchanged)', () => {
  const ar = Q('quran.json'), tr = Q('quran_transliteration.json');
  const fr = QE('french_hameedullah'), en = QE('english_saheeh');
  assert.equal(verses.flat().length, 6236);
  verses.forEach((s, i) => {
    assert.equal(s.length, surahs[i].verses);
    s.forEach((v, j) => {
      assert.equal(v[0], ar[i].verses[j].text);
      assert.equal(v[1], fr[i][j].translation);
      assert.equal(v[2], en[i][j].translation);
      assert.equal(v[4], fr[i][j].footnotes); // the translators' notes come with their text, never dropped
      assert.equal(v[5], en[i][j].footnotes);
      assert.equal(v[3], tr[i].verses[j].transliteration);
      // Ta-Ha 20:1 (طه) is written with no marks in the Madani mushaf; every other verse has them.
      if (i !== 19 || j !== 0) assert.ok(/[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(v[0]), `vowel marks in ${i + 1}:${j + 1}`);
    });
  });
});

for (const [file, key] of [['ar', 'arabic_moyassar'], ['fr', 'french_mokhtasar']]) {
  test(`tafsir ${key}: one explanation per verse, exactly as QuranEnc gives it`, () => {
    const tafsir = JSON.parse(readFileSync(new URL(`../public/tafsir-${file}.json`, import.meta.url)));
    const src = QE(key);
    assert.equal(tafsir.flat().length, 6236);
    tafsir.forEach((s, i) => s.forEach((x, j) => {
      assert.equal(x, src[i][j].translation);
      assert.ok(x.length > 10, `tafsir ${i + 1}:${j + 1}`);
    }));
  });
}
test('the translations are the QuranEnc versions credited on the site', () => {
  const list = QE('list-all').translations;
  const credits = readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
  for (const key of ['french_hameedullah', 'english_saheeh']) {
    const v = list.find((t) => t.key === key).version;
    assert.ok(credits.includes(v), `${key} version ${v} named in the credits`);
  }
});
test('tafsir en: one English explanation per verse, beside the Arabic it translates', () => {
  const ar = JSON.parse(readFileSync(new URL('../public/tafsir-ar.json', import.meta.url)));
  const en = JSON.parse(readFileSync(new URL('../public/tafsir-en.json', import.meta.url)));
  assert.deepEqual(en.map((s) => s.length), ar.map((s) => s.length));
  en.forEach((s, i) => s.forEach((x, j) => {
    assert.ok(typeof x === 'string' && x.length > 10, `tafsir en ${i + 1}:${j + 1}`);
    assert.ok(!/[ء-ي]/.test(x.replace(/ﷺ/g, '')), `Arabic left in ${i + 1}:${j + 1}`);
    // verses that share one Arabic explanation share one English one
    if (j && ar[i][j] === ar[i][j - 1]) assert.equal(x, s[j - 1], `${i + 1}:${j + 1}`);
  }));
});
