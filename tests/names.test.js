import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const names = JSON.parse(readFileSync(new URL('../src/data/names.json', import.meta.url), 'utf8'));
const hadith = JSON.parse(readFileSync(new URL('../sources/names/ara-tirmidhi-3507.json', import.meta.url), 'utf8')).hadiths[0].text;

test('the 99 names: numbered 1 to 99, every field filled', () => {
  assert.deepEqual(names.map((x) => x.n), Array.from({ length: 99 }, (_, i) => i + 1));
  for (const x of names) for (const k of ['ar', 'tr', 'en', 'fr', 'dfr', 'den', 'mar', 'dar']) assert.ok(x[k]?.length > 1, `${x.n} ${k}`);
});
test('the 99 names: the Arabic is word for word the list of at-Tirmidhi 3507, in its order', () => {
  assert.ok(hadith.includes(names.slice(1).map((x) => x.ar).join(' ')));
  assert.ok(hadith.split(/\s+/).includes(names[0].ar)); // Allah, from "huwa Allahu alladhi la ilaha illa huwa"
  assert.equal(names[98].tr, 'Aṣ-Ṣabūr');
});
