import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDuneData, duneHeight } from '../src/scene/dunes.js';

test('dune texture encodes height without wrap-around', () => {
  const res = 64, plane = 80;
  const { data, hMax } = buildDuneData(res, plane);
  let lo = Infinity;
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++)
    lo = Math.min(lo, duneHeight((i / (res - 1) - 0.5) * plane, (j / (res - 1) - 0.5) * plane));
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const h = duneHeight((i / (res - 1) - 0.5) * plane, (j / (res - 1) - 0.5) * plane) - lo;
    assert.ok(Math.abs(data[(j * res + i) * 4 + 2] - (h / hMax) * 255) <= 1);
  }
});

test('ground under the Name is much flatter than open desert', () => {
  let center = 0, open = 0;
  for (let k = 0; k < 50; k++) {
    center = Math.max(center, Math.abs(duneHeight(Math.cos(k) * 3, Math.sin(k) * 3) - duneHeight(0, 0)));
    open = Math.max(open, Math.abs(duneHeight(20 + Math.cos(k) * 3, 20 + Math.sin(k) * 3) - duneHeight(20, 20)));
  }
  assert.ok(center < open * 0.4, `center ${center} open ${open}`);
});
