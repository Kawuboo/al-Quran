import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const book = (k) => JSON.parse(read(`public/book-${k}.json`));
// Letters only: numbers, spaces and line breaks are what the extraction is allowed to touch.
const HON = { 'ﷺ': '', 'رضي الله عنه': '', 'عليه السلام': '', 'عز وجل': '' };
const letters = (s) => s.replace(/ﷺ|رضي الله عنه|عليه السلام|عز وجل/g, (h) => HON[h]).replace(/[^\p{L}-]/gu, '');
const allText = (x) => (typeof x === 'string' ? x : Array.isArray(x) ? x.map(allText).join('') : x && typeof x === 'object' ? Object.entries(x).filter(([k]) => !['ar', 'en'].includes(k)).map(([, v]) => allText(v)).join('') : '');

test('Le jardin des vertueux: 372 chapters, hadiths 1 to 1896 in order', () => {
  const b = book('jardins');
  assert.equal(b.chapters.length, 372);
  b.chapters.forEach((c, i) => assert.equal(c.n, i + 1));
  assert.deepEqual(b.chapters.flatMap((c) => c.hadiths.map((h) => h.n)), Array.from({ length: 1896 }, (_, i) => i + 1));
});
test('Le jardin des vertueux: its 142 notes, each beside the text that calls it', () => {
  const b = book('jardins');
  const owners = b.chapters.flatMap((c) => [{ text: [c.part ?? '', ...c.intro].join(' '), notes: c.notes }, ...c.hadiths.map((h) => ({ text: [h.text, ...(h.more || [])].join(' '), notes: h.notes }))]);
  const ns = owners.flatMap((o) => (o.notes || []).map((x) => { assert.ok(o.text.includes(`[[${x.n}]]`), `call ${x.n}`); return x.n; }));
  assert.deepEqual(ns, Array.from({ length: 142 }, (_, i) => i + 1));
});
test('Le jardin des vertueux: every letter of the book is kept', () => {
  const pages = read('sources/books/fr-jardins-vertueux.txt').split('\f');
  const end = pages.findIndex((p) => /\.{8,}\s*\d+\s*$/m.test(p));
  const src = pages.slice(2, end).join('\n');
  const b = book('jardins');
  // notes move from the foot of their page to their hadith, so the letters are compared as a whole
  const ours = letters(allText(b).replace(/CHAPITRE|\[\[\d+\]\]/g, ''));
  const theirs = letters(src.replace(/CHAPITRE/g, ''));
  assert.equal(ours.length, theirs.length);
  assert.equal([...ours].sort().join(''), [...theirs].sort().join(''));
});
test('the forty hadiths of An-Nawawi: 42, in three languages', () => {
  const b = book('nawawi');
  assert.equal(b.hadiths.length, 42);
  for (const h of b.hadiths) for (const k of ['title', 'ar', 'fr', 'en']) assert.ok(h[k]?.length > 5, `${h.n} ${k}`);
  assert.equal(b.hadiths[0].title, 'Les actes ne valent que par leurs intentions');
  assert.equal(b.hadiths[41].title, 'L’infini pardon d’Allah');
  const api = (e) => JSON.parse(read(`sources/books/${e}.json`)).hadiths.filter((h) => h.hadithnumber > 0);
  assert.deepEqual(b.hadiths.map((h) => h.ar), api('ara-nawawi').map((h) => h.text.trim().replace(/\s*<br>\s*/g, '\n')));
  assert.deepEqual(b.hadiths.map((h) => h.en), api('eng-nawawi').map((h) => h.text.trim().replace(/\s*<br>\s*/g, '\n')));
});
test('the forty hadiths of An-Nawawi: every French letter is kept', () => {
  const pages = read('sources/books/fr-40-nawawi.txt').split('\f').slice(6).join('\n').replace(/Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux/g, '');
  const ours = letters(book('nawawi').hadiths.map((h) => h.title + h.fr + (h.notes || []).map((x) => x.text).join('')).join(''));
  assert.equal([...ours].sort().join(''), [...letters(pages)].sort().join(''));
});
test('forty hadith qudsi: 40, French exactly as published', () => {
  const b = book('qudsi');
  assert.equal(b.hadiths.length, 40);
  for (const h of b.hadiths) for (const k of ['ar', 'fr', 'en']) assert.ok(h[k]?.length > 5, `${h.n} ${k}`);
  const src = read('sources/books/fr-40-qudsi.txt').replace(/Hadith Qudsi \d+\s*:/g, '');
  assert.equal(letters(b.intro + b.hadiths.map((h) => h.fr).join('')), letters(src));
});

test('Le jardin des vertueux in English: same chapters, hadiths, remarks, notes, honorifics and verse references', () => {
  const fr = book('jardins'), en = JSON.parse(read('public/book-jardins-en.json'));
  const count = (s, r) => (s.match(r) || []).length;
  const same = (f, e, where) => {
    assert.ok(typeof e === 'string' && e.trim(), `${where}: missing`);
    for (const r of [/\[\[\d+\]\]/g, /ﷺ/g, /رضي الله عنه/g, /عليه السلام/g, /\(\d+, [\d-]+\)/g]) assert.equal(count(e, r), count(f, r), `${where} ${r}`);
  };
  assert.equal(en.chapters.length, fr.chapters.length);
  fr.chapters.forEach((c, i) => {
    const e = en.chapters[i];
    assert.equal(e.n, c.n);
    same(c.title, e.title, `chapter ${c.n}`);
    if (c.part) same(c.part, e.part, `part ${c.n}`); else assert.equal(e.part, undefined);
    assert.equal(e.intro.length, c.intro.length);
    c.intro.forEach((p, j) => same(p, e.intro[j], `chapter ${c.n} opening`));
    assert.deepEqual((e.notes || []).map((x) => x.n), (c.notes || []).map((x) => x.n));
    assert.deepEqual(e.hadiths.map((h) => h.n), c.hadiths.map((h) => h.n));
    c.hadiths.forEach((h, j) => {
      const eh = e.hadiths[j];
      same(h.text, eh.text, `hadith ${h.n}`);
      assert.equal((eh.more || []).length, (h.more || []).length, `hadith ${h.n} remarks`);
      (h.more || []).forEach((m, k) => same(m, eh.more[k], `hadith ${h.n} remark`));
      assert.deepEqual((eh.notes || []).map((x) => x.n), (h.notes || []).map((x) => x.n));
      (h.notes || []).forEach((x, k) => same(x.text, eh.notes[k].text, `note ${x.n}`));
    });
  });
});
