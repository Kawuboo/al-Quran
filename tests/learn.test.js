import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startRound, current, mark, undo, counts, again, toLearn, choices, clean } from '../src/learn.js';

const names = JSON.parse(readFileSync(new URL('../src/data/names.json', import.meta.url), 'utf8'));
const ids = names.map((x) => x.n);

test('a round, as in Quizlet: sort every card, then go again with the ones still to learn', () => {
  let r = startRound([1, 2, 3, 4]);
  assert.equal(current(r), 1);
  r = mark(r, true); r = mark(r, false); r = mark(r, true); r = mark(r, false);
  assert.equal(current(r), undefined);
  assert.deepEqual(counts(r), { know: 2, learn: 2 });
  assert.equal(mark(r, true), r); // nothing left to mark
  r = again(r);
  assert.deepEqual(r, { order: [2, 4], hist: [] });
});
test('undo takes back the last card only', () => {
  let r = mark(mark(startRound([5, 6, 7]), true), false);
  r = undo(r);
  assert.equal(current(r), 6);
  assert.deepEqual(toLearn(r), []);
  assert.deepEqual(undo(startRound([5])), startRound([5]));
});
test('shuffling keeps every card exactly once', () => {
  const r = startRound(ids, true);
  assert.notDeepEqual(r.order, ids);
  assert.deepEqual([...r.order].sort((a, b) => a - b), ids);
});
test('the quiz: four different answers, the right one among them', () => {
  for (const n of [1, 8, 44, 94, 98]) {
    const c = choices(names, n, 'en');
    assert.equal(c.length, 4);
    assert.ok(c.some((x) => x.n === n));
    assert.equal(new Set(c.map((x) => x.en)).size, 4); // "The Guide" and "The Watcher" appear twice in the list
  }
});
test('a saved round is kept only when it fits the set', () => {
  assert.deepEqual(clean({ order: [3, 1], hist: [true] }, ids), { order: [3, 1], hist: [true] });
  assert.deepEqual(clean({ order: [3, 3], hist: [] }, ids), startRound(ids));
  assert.deepEqual(clean({ order: [100], hist: [] }, ids), startRound(ids));
  assert.deepEqual(clean(null, ids), startRound(ids));
});
