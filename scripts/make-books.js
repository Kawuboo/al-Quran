// Builds public/book-*.json from the sources in sources/books/.
// The French PDFs were turned into text once with poppler (the hadith-data branch keeps the PDFs):
//   pdftotext -layout fr-jardins-vertueux.pdf   pdftotext -layout fr-40-nawawi.pdf   pdftotext fr-40-qudsi.pdf
// The words are kept exactly; only line breaks, page numbers and layout spaces are undone.
// Footnote calls become [[n]] and the notes are kept beside the hadith that calls them.
import { readFileSync, writeFileSync } from 'node:fs';

const src = (f) => readFileSync(`sources/books/${f}`, 'utf8');
// hadith-api marks its line breaks with <br>, its only markup
const api = (e) => JSON.parse(src(`${e}.json`)).hadiths.filter((h) => h.hadithnumber > 0).map((h) => h.text.trim().replace(/\s*<br>\s*/g, '\n'));
// The PDFs write the honorifics with the AGA Arabesque font, whose letters land in the private use area.
const GLYPHS = { '': 'ﷺ', '': 'رضي الله عنه', '': 'عليه السلام', '': 'عز وجل' };
const glyphs = (s) => s.replace(/[-]/g, (c) => { if (!GLYPHS[c]) throw new Error(`unknown glyph ${c.codePointAt(0).toString(16)}`); return GLYPHS[c]; });
// a line ending in a hyphen glued to a word (Al-|Boukhâri, lui-|même) joins without a space; the book has no word-splitting hyphens
const join = (a, b) => (!a ? b : /\S-$/.test(a) ? a + b : `${a} ${b}`);
const tidy = (s) => s.replace(/\s+/g, ' ').trim();

// a note's call: its number glued to the end of a word, or after a closing bracket;
// a few calls stand one space after a word, so that is tried only when no glued call is on the page
const call = (n, loose = false) => new RegExp(`([\\p{L}»”’.,;:!?)]${loose ? ' ?' : ''}|\\] ?)${n}(?!\\d)`, 'u');

// One page: its body lines and its footnotes (numbered across the whole book).
function splitPage(page, fn, warn) {
  const lines = page.split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (lines.length && /^\s*\d+\s*$/.test(lines[lines.length - 1])) lines.pop(); // page number
  const isNote = (l, n) => { const m = /^\s{0,2}(\d+)(?:\s+(\S.*))?$/.exec(l); return m && Number(m[1]) === n ? m : null; };
  let start = lines.length;
  for (let i = 0; i < lines.length; i++) {
    const above = lines.slice(0, i).join('\n');
    if (isNote(lines[i], fn.next) && (call(fn.next).test(above) || call(fn.next, true).test(above))) { start = i; break; }
  }
  const body = lines.slice(0, start), notes = [];
  for (const l of lines.slice(start)) {
    const m = isNote(l, fn.next);
    if (m) { notes.push({ n: fn.next++, text: m[2] || '' }); continue; }
    if (l.trim()) notes[notes.length - 1].text = join(notes[notes.length - 1].text, l.trim());
  }
  // the call of each note: the number glued to the end of a word
  for (const { n } of notes) {
    let re = call(n), i = body.findIndex((l) => re.test(l));
    if (i < 0) { re = call(n, true); i = body.findIndex((l) => re.test(l)); }
    if (i < 0) warn(`note ${n}: call not found`);
    else body[i] = body[i].replace(re, `$1[[${n}]]`);
  }
  return { body, notes: notes.map((x) => ({ n: x.n, text: glyphs(tidy(x.text)) })) };
}
const attach = (items, notes) => {
  for (const note of notes) {
    const it = items.findLast((x) => x.text.includes(`[[${note.n}]]`)) ?? items[items.length - 1];
    (it.notes ??= []).push(note);
  }
};

// ---- Riyâd As-Sâlihîn, translated by Rachid Maach ----
function jardins(warn) {
  const pages = src('fr-jardins-vertueux.txt').split('\f');
  const fn = { next: 1 }, paras = [], notes = [];
  let expect = 1; // the next hadith number: its line always opens a paragraph, indented or not
  for (const page of pages.slice(2)) {
    if (/\.{8,}\s*\d+\s*$/m.test(page)) break; // the table of contents closes the book
    const p = splitPage(page, fn, warn);
    notes.push(...p.notes);
    for (const raw of p.body) {
      const l = tidy(raw);
      if (!l) continue;
      const last = paras[paras.length - 1];
      if (/^CHAPITRE \d+\./.test(l)) paras.push({ head: true, text: l });
      else if (last?.head && !/[a-zàâäéèêëîïôöùûüç]/.test(l)) last.text = join(last.text, l);
      else if (Number(/^(\d+)\. /.exec(l)?.[1]) === expect) { paras.push({ text: l }); expect++; }
      else if (/^\s{2,}/.test(raw) || !last || last.head) paras.push({ text: l });
      else last.text = join(last.text, l);
    }
  }
  const book = { opening: [], chapters: [] };
  let ch = null, nextH = 1;
  for (const p of paras) {
    const text = glyphs(p.text);
    if (p.head) {
      const m = /^CHAPITRE (\d+)\. (.*)$/.exec(text);
      if (Number(m[1]) !== book.chapters.length + 1) warn(`chapter ${m[1]} out of order`);
      book.chapters.push(ch = { n: Number(m[1]), title: m[2], intro: [], hadiths: [] });
      continue;
    }
    const h = /^(\d+)\. (.*)$/.exec(text);
    if (h && Number(h[1]) === nextH) { ch.hadiths.push({ n: nextH++, text: h[2], more: [] }); continue; }
    if (h && Number(h[1]) > nextH - 5 && Number(h[1]) < nextH + 50) warn(`hadith ${h[1]} where ${nextH} was expected`);
    if (!ch) book.opening.push(text);
    else if (ch.hadiths.length) ch.hadiths[ch.hadiths.length - 1].more.push(text); // An-Nawawi's own remarks after a hadith
    else ch.intro.push(text);
  }
  // notes go with the hadith (or chapter opening) that calls them
  for (const c of book.chapters) {
    const items = [{ text: c.intro.join('\n'), ref: c }, ...c.hadiths.map((x) => ({ text: [x.text, ...x.more].join('\n'), ref: x }))];
    const mine = notes.filter((x) => items.some((it) => it.text.includes(`[[${x.n}]]`)));
    for (const note of mine) (items.find((it) => it.text.includes(`[[${note.n}]]`)).ref.notes ??= []).push(note);
  }
  for (const c of book.chapters) for (const x of c.hadiths) if (!x.more.length) delete x.more;
  return book;
}

// ---- the forty hadiths of An-Nawawi: Arabic and English from hadith-api, French by Rachid Maach ----
function nawawi(warn) {
  const pages = src('fr-40-nawawi.txt').split('\f');
  const fn = { next: 1 }, items = [], notes = [];
  let title = [], cur = null;
  const titles = pages.slice(2, 5).join('\n').split('\n').map((l) => /^\s*(\S.*?)\s*\.{3,}\s*\d+\s*$/.exec(l)?.[1]).filter(Boolean);
  if (titles.length !== 42) warn(`nawawi contents: ${titles.length} titles`);
  for (const page of pages.slice(6)) { // after the cover, contents and introduction
    const p = splitPage(page, fn, warn);
    notes.push(...p.notes);
    for (const raw of p.body) {
      const l = tidy(raw);
      if (!l || l.startsWith('Au nom d’Allah')) continue;
      const m = /^(\d+)- (.*)$/.exec(l);
      if (m && Number(m[1]) === items.length + 1) { items.push(cur = { title: title.join(' '), text: m[2] }); title = []; }
      else if (l === titles[items.length]) title.push(l); // the title of the next hadith, as in the contents
      else if (cur) cur.text = join(cur.text, l);
    }
  }
  if (title.length) warn(`title without a hadith: ${title}`);
  attach(items, notes);
  const ar = api('ara-nawawi'), en = api('eng-nawawi');
  if (items.length !== 42 || ar.length !== 42 || en.length !== 42) warn(`nawawi counts ${items.length} ${ar.length} ${en.length}`);
  return { hadiths: items.map((x, i) => ({ n: i + 1, title: glyphs(x.title), ar: ar[i], fr: glyphs(x.text), en: en[i], ...(x.notes && { notes: x.notes }) })) };
}

// ---- forty hadith qudsi: Arabic and English from hadith-api, French from hadithdujour.com ----
function qudsi(warn) {
  const text = src('fr-40-qudsi.txt').replace(/\f/g, '\n');
  const parts = text.split(/Hadith Qudsi (\d+)\s*:/);
  const intro = tidy(parts[0].split('\n').filter((l) => l.trim()).reduce(join, ''));
  const fr = [];
  for (let i = 1; i < parts.length; i += 2) {
    if (Number(parts[i]) !== fr.length + 1) warn(`qudsi ${parts[i]} out of order`);
    fr.push(tidy(parts[i + 1].split('\n').filter((l) => l.trim()).reduce(join, '')));
  }
  const ar = api('ara-qudsi'), en = api('eng-qudsi');
  if (fr.length !== 40 || ar.length !== 40 || en.length !== 40) warn(`qudsi counts ${fr.length} ${ar.length} ${en.length}`);
  return { intro, hadiths: fr.map((t, i) => ({ n: i + 1, ar: ar[i], fr: t, en: en[i] })) };
}

const warnings = [];
const warn = (w) => warnings.push(w);
const out = { jardins: jardins(warn), nawawi: nawawi(warn), qudsi: qudsi(warn) };
for (const [k, v] of Object.entries(out)) writeFileSync(`public/book-${k}.json`, JSON.stringify(v));
if (warnings.length) { console.error(warnings.join('\n')); process.exitCode = 1; }
console.log('jardins', out.jardins.chapters.length, 'chapters', out.jardins.chapters.reduce((a, c) => a + c.hadiths.length, 0), 'hadiths;',
  'nawawi', out.nawawi.hadiths.length, '; qudsi', out.qudsi.hadiths.length);
