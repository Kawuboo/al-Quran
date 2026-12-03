import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverAt, NAME_SIZE } from '../src/scene/cover.js';

// Fraction of the Name's area buried by sand at time t.
function buriedFraction(t) {
  let sum = 0, n = 0;
  for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) {
    const x = (i / 39 - 0.5) * NAME_SIZE * 0.8, z = (j / 39 - 0.5) * NAME_SIZE * 0.8;
    sum += coverAt(x, z, t); n++;
  }
  return sum / n;
}

test('sand covers part of the Name but never all of it', () => {
  for (let t = 0; t < 6000; t += 7) {
    const f = buriedFraction(t);
    assert.ok(f > 0.05, `t=${t} too little sand: ${f}`);
    assert.ok(f < 0.5, `t=${t} too much sand: ${f}`);
  }
});

test('buried parts reappear: cover at a point changes over time', () => {
  let changed = 0;
  for (let k = 0; k < 20; k++) {
    const x = (k / 19 - 0.5) * 6, z = Math.sin(k) * 3;
    const vals = [0, 60, 120, 180, 240].map((t) => coverAt(x, z, t));
    if (Math.max(...vals) - Math.min(...vals) > 0.5) changed++;
  }
  assert.ok(changed >= 8, `only ${changed}/20 points changed`);
});

test('cover stays in [0,1]', () => {
  for (let t = 0; t < 100; t += 13) for (let x = -8; x < 8; x += 0.7) {
    const c = coverAt(x, x * 0.3, t);
    assert.ok(c >= 0 && c <= 1);
  }
});
