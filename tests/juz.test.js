import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const juz = read('juz.json'), surahs = read('surahs.json');

test('30 juz start at real verses, in order, at the known boundaries', () => {
  assert.equal(juz.length, 30);
  const abs = juz.map(([s, v]) => {
    assert.ok(v >= 1 && v <= surahs[s - 1].verses, `${s}:${v}`);
    return surahs.slice(0, s - 1).reduce((a, x) => a + x.verses, 0) + v;
  });
  abs.forEach((a, k) => k && assert.ok(a > abs[k - 1]));
  assert.deepEqual(juz[0], [1, 1]);
  assert.deepEqual(juz[1], [2, 142]);
  assert.deepEqual(juz[2], [2, 253]);
  assert.deepEqual(juz[29], [78, 1]);
});
