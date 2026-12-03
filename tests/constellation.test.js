import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeStars, STROKES } from '../src/scene/constellation.js';

const surahs = JSON.parse(readFileSync(new URL('../src/data/surahs.json', import.meta.url)));
const ink = JSON.parse(readFileSync(new URL('./fixtures/ink128.json', import.meta.url))); // the Name drawn at 128 px
const stars = placeStars(surahs.map((s) => s.verses));

test('114 stars, one per surah, in mushaf order', () => {
  assert.equal(stars.length, 114);
  stars.forEach((s, i) => assert.equal(s.n, i + 1));
});

test('every star sits on the ink of the Name', () => {
  for (const s of stars) {
    const x = Math.round(s.x * 128), y = Math.round(s.y * 128);
    let hit = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (ink[(y + dy) * 128 + x + dx]) hit = true;
    assert.ok(hit, `surah ${s.n} at ${x},${y} is off the letters`);
  }
});

test('Al-Fatiha at the top of the alif (right), An-Nas at the end of the ha (left)', () => {
  const first = stars[0], last = stars[113];
  assert.equal(first.stroke, 'alif');
  assert.equal(last.stroke, 'ha');
  assert.ok(first.x > 0.7 && first.y < Math.min(...stars.filter((s) => s.stroke === 'alif').map((s) => s.y)) + 1e-9);
  assert.ok(last.x < 0.5);
});

test('strokes follow the agreed order and every stroke has stars', () => {
  const order = [...new Set(stars.map((s) => s.stroke))];
  assert.deepEqual(order, STROKES.map((s) => s.id));
});

test('stars are spread out, never piled up', () => {
  for (let i = 0; i < 114; i++) for (let j = i + 1; j < 114; j++) {
    const d = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
    assert.ok(d > 0.012, `surahs ${i + 1} and ${j + 1} too close: ${d}`);
  }
});

test('brightness grows with the number of verses; Al-Baqara is the brightest', () => {
  const max = Math.max(...stars.map((s) => s.mag));
  assert.equal(stars[1].mag, max);
  for (let i = 0; i < 114; i++) for (let j = 0; j < 114; j++)
    if (surahs[i].verses > surahs[j].verses) assert.ok(stars[i].mag >= stars[j].mag);
});

test('star dust lies inside the letters and is stable from one visit to the next', async () => {
  const { sampleDust } = await import('../src/scene/constellation.js');
  const size = 128, mask = new Uint8Array(size * size * 4);
  ink.forEach((v, i) => { mask[i * 4] = v * 255; mask[i * 4 + 1] = v * 255; });
  const a = sampleDust(mask, size, 500), b = sampleDust(mask, size, 500);
  assert.deepEqual(a, b);
  for (let k = 0; k < 500; k++) {
    assert.ok(ink[Math.floor(a[k * 3 + 1] * size) * size + Math.floor(a[k * 3] * size)] === 1);
    assert.ok(a[k * 3 + 2] >= 0 && a[k * 3 + 2] <= 1);
  }
});
