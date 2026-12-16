import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { T, matches, fold } from '../src/i18n.js';

const surahs = JSON.parse(readFileSync(new URL('../src/data/surahs.json', import.meta.url)));
const find = (q) => surahs.filter((s) => matches(s, q)).map((s) => s.n);

test('the three languages have the same keys', () => {
  const keys = Object.keys(T.fr).sort();
  assert.deepEqual(Object.keys(T.en).sort(), keys);
  assert.deepEqual(Object.keys(T.ar).sort(), keys);
});
test('search finds surahs by name, meaning, number and Arabic', () => {
  assert.deepEqual(find('yasin'), [36]);
  assert.deepEqual(find('Ya-Sin'), [36]);
  assert.ok(find('baqara').includes(2));
  assert.ok(find('vache').includes(2));
  assert.ok(find('cow').includes(2));
  assert.deepEqual(find('114'), [114]);
  assert.deepEqual(find('١١٤'), [114]);
  assert.ok(find('الفاتحة').includes(1));
  assert.ok(find('فاتحه').includes(1));
  assert.equal(find('').length, 114);
  assert.equal(find('zzzz').length, 0);
});
test('fold ignores accents and vowel marks', () => {
  assert.equal(fold('Révélée'), 'revelee');
  assert.equal(fold('ٱلۡفَاتِحَة'), fold('الفاتحه'));
});

test('verse search looks through Arabic, French and English', async () => {
  const { findVerses } = await import('../src/i18n.js');
  const verses = JSON.parse(readFileSync(new URL('../src/data/verses.json', import.meta.url)));
  assert.equal(findVerses(verses, 'ab').total, 0); // too short
  const kursi = findVerses(verses, 'Allah! There is no deity except Him, the Ever-Living');
  assert.ok(kursi.hits.some((h) => h.s === 1 && h.v === 254 && h.col === 2));
  assert.ok(findVerses(verses, 'الصمد').hits.some((h) => h.s === 111 && h.v === 1 && h.col === 0));
  const fr = findVerses(verses, 'miséricordieux', 5);
  assert.equal(fr.hits.length, 5);
  assert.ok(fr.total > 5);
});
test('quiz words do not shadow the surah navigation (t.next is a function)', async () => {
  const { T } = await import('../src/i18n.js');
  for (const l of ['fr', 'en', 'ar']) { assert.equal(typeof T[l].next, 'function', l); assert.equal(typeof T[l].prev, 'function', l); }
});
