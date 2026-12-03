import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hourNow, skyTint } from '../src/time.js';

const d = new Date(2026, 11, 3, 21, 30);

test('?heure= forces the hour; bad values fall back to the clock or are clamped', () => {
  assert.equal(hourNow('?heure=14', d), 14);
  assert.equal(hourNow('?heure=6.5', d), 6.5);
  assert.equal(hourNow('?heure=abc', d), 21.5);
  assert.equal(hourNow('', d), 21.5);
  assert.equal(hourNow('?heure=30', d), 24);
  assert.equal(hourNow('?heure=-3', d), 0);
});

test('sky tint changes smoothly through the whole day', () => {
  for (let h = 0; h < 24; h += 0.01) {
    const a = skyTint(h), b = skyTint(h + 0.01);
    for (const k of ['top', 'bottom']) for (let c = 0; c < 3; c++)
      assert.ok(Math.abs(a[k][c] - b[k][c]) < 0.01, `jump at ${h.toFixed(2)}h`);
  }
  assert.deepEqual(skyTint(0), skyTint(24));
});

test('always night: the sky never gets bright, dawn and dusk are a little lighter than midnight', () => {
  const lum = (h) => skyTint(h).top.reduce((a, b) => a + b);
  for (let h = 0; h < 24; h += 0.5) assert.ok(lum(h) < 0.5);
  assert.ok(lum(6) > lum(2));
  assert.ok(lum(19) > lum(23));
});
