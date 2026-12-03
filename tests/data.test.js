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
