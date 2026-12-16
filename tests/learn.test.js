import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grade, deck, mastered, choices, clean, WAIT } from '../src/learn.js';

const names = JSON.parse(readFileSync(new URL('../src/data/names.json', import.meta.url), 'utf8'));

test('a known card climbs a box and comes back later; a missed one starts again today', () => {
  let s = grade({}, 5, true, 100);
  assert.deepEqual(s[5], { box: 1, due: 101 });
  s = grade(s, 5, true, 101);
  s = grade(s, 5, true, 103);
  assert.deepEqual(s[5], { box: 3, due: 103 + WAIT[3] });
  s = grade(s, 5, false, 104);
  assert.deepEqual(s[5], { box: 1, due: 104 });
});
test('the deck: due cards first, then new names in order, never more than asked', () => {
  const s = { 3: { box: 2, due: 10 }, 7: { box: 1, due: 8 }, 9: { box: 4, due: 30 } };
  assert.deepEqual(deck(s, 10, 5), [7, 3, 1, 2, 4]);
  assert.equal(deck({}, 0).length, 20);
  const all = Object.fromEntries(names.map((x) => [x.n, { box: 6, due: 99 }]));
  assert.deepEqual(deck(all, 10), []);
  assert.equal(mastered(all), 99);
});
test('the quiz: four different answers, the right one among them', () => {
  for (const n of [1, 8, 44, 94, 98]) {
    const c = choices(names, n, 'en');
    assert.equal(c.length, 4);
    assert.ok(c.some((x) => x.n === n));
    assert.equal(new Set(c.map((x) => x.en)).size, 4); // "The Guide" and "The Watcher" appear twice in the list
  }
});
test('saved progress: only sound entries are kept', () => {
  assert.deepEqual(clean({ 1: { box: 2, due: 5 }, 100: { box: 1, due: 1 }, 2: { box: 9, due: 1 }, x: 3 }), { 1: { box: 2, due: 5 } });
  assert.deepEqual(clean(null), {});
});
