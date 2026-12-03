import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distanceField } from '../src/scene/distance.js';

test('distance field: inside a filled square grows toward the centre, outside grows away', () => {
  const n = 64, ink = new Uint8Array(n * n);
  for (let y = 16; y < 48; y++) for (let x = 16; x < 48; x++) ink[y * n + x] = 1;
  const { inside, outside } = distanceField(ink, n);
  assert.equal(inside[0], 0);                         // corner is outside
  assert.equal(outside[32 * n + 32], 0);              // centre is inside
  assert.ok(Math.abs(inside[32 * n + 32] - 16) < 1.5, `centre inside ${inside[32 * n + 32]}`);
  assert.ok(Math.abs(inside[32 * n + 17] - 2) < 0.6);  // near the edge
  assert.ok(Math.abs(outside[32 * n + 10] - 6) < 0.6); // 6 px left of the edge
});
