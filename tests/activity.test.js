import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, grid, streak, level } from '../src/activity.js';

const wed = new Date(2026, 11, 16, 22, 15); // Wednesday 16 December 2026, evening
test('the grid: whole weeks from Monday, today in the last column, later days marked future', () => {
  const g = grid({ '2026-12-16': 12, '2026-12-14': 1 }, wed, 3);
  assert.equal(g.length, 21);
  assert.equal(g[0].key, '2026-11-30'); // a Monday
  assert.equal(g[14].key, '2026-12-14');
  assert.equal(g[14].level, 1);
  assert.equal(g[16].key, '2026-12-16');
  assert.equal(g[16].level, 2);
  assert.ok(!g[16].future && g[17].future);
});
test('a Sunday sits at the bottom of the last column', () => {
  const g = grid({}, new Date(2026, 11, 20), 1);
  assert.equal(g[6].key, '2026-12-20');
  assert.ok(!g.some((c) => c.future));
});
test('levels and streaks', () => {
  assert.deepEqual([0, 1, 4, 5, 19, 20, 50].map(level), [0, 1, 1, 2, 2, 3, 4]);
  assert.equal(streak({ '2026-12-16': 1, '2026-12-15': 3, '2026-12-13': 2 }, wed), 2);
  assert.equal(streak({ '2026-12-15': 3, '2026-12-14': 1 }, wed), 2); // not read yet today: the streak still stands
  assert.equal(streak({ '2026-12-14': 1 }, wed), 0);
  assert.equal(dayKey(new Date(2026, 0, 5)), '2026-01-05');
});
