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
