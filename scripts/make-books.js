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
  // a note too long for its page goes on at the foot of the next one, unnumbered, after a gap
  let more = [];
  const first = start; // where the numbered notes begin
  for (let i = start - 1; i >= 2; i--) {
    if (lines[i].trim() || lines[i - 1].trim()) continue;
    const block = lines.slice(i + 1, start).filter((l) => l.trim());
    if (fn.last && block.length && /^[a-zàâäéèêëîïôöùûüç(]/.test(block[0].trim())) { more = block; start = i; }
    break;
  }
  for (const l of more) fn.last.text = join(fn.last.text, l.trim());
  if (more.length) fn.carried = (fn.carried || 0) + 1;
  const body = lines.slice(0, start), notes = [];
  for (const l of lines.slice(first)) {
    const m = isNote(l, fn.next);
    if (m) { notes.push(fn.last = { n: fn.next++, text: m[2] || '' }); continue; }
    if (l.trim()) notes[notes.length - 1].text = join(notes[notes.length - 1].text, l.trim());
  }
  // the call of each note: the number glued to the end of a word
  for (const { n } of notes) {
    let re = call(n), i = body.findIndex((l) => re.test(l));
    if (i < 0) { re = call(n, true); i = body.findIndex((l) => re.test(l)); }
    if (i < 0) warn(`note ${n}: call not found`);
    else body[i] = body[i].replace(re, `$1[[${n}]]`);
  }
  return { body, notes }; // note texts are tidied once the book is read, since a note can run onto the next page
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
  shelfFn.push(fn); // to report how many notes ran onto a next page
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
  for (const x of notes) x.text = glyphs(tidy(x.text));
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
  book.parts = liftParts(book.chapters, warn);
  // notes go with the hadith (or chapter opening) that calls them
  for (const c of book.chapters) {
    const items = [{ text: [c.part ?? '', ...c.intro].join('\n'), ref: c }, ...c.hadiths.map((x) => ({ text: [x.text, ...x.more].join('\n'), ref: x }))];
    const mine = notes.filter((x) => items.some((it) => it.text.includes(`[[${x.n}]]`)));
    for (const note of mine) (items.find((it) => it.text.includes(`[[${note.n}]]`)).ref.notes ??= []).push(note);
  }
  for (const c of book.chapters) for (const x of c.hadiths) if (!x.more.length) delete x.more;
  return book;
}

// The book's larger parts (« LES SALUTATIONS », « LE PÈLERINAGE »…) are printed in capitals at the end of the
// chapter before them, sometimes over several lines. They become the `part` of the chapter they open.
// `at` lists where they sit ([chapter index, hadith index or -1 for the opening, paragraph index]); without it,
// the French capitals decide, and the places found are returned so the English can be cut at the same places.
function liftParts(chapters, warn, at = null) {
  const caps = (t) => !/[a-zàâäéèêëîïôöùûüœç]/.test(t.replace(/\[\[\d+\]\]/g, '')) && /[A-ZÀ-Ÿ]{3}/.test(t);
  const found = at ?? chapters.flatMap((c, ci) => [[-1, c.intro], ...c.hadiths.map((h, hi) => [hi, h.more])]
    .flatMap(([hi, ps]) => ps.flatMap((t, pi) => (caps(t) ? [[ci, hi, pi]] : []))));
  for (const [ci, hi, pi] of [...found].reverse()) {
    const c = chapters[ci], ps = hi < 0 ? c.intro : c.hadiths[hi].more;
    const last = hi < 0 ? !c.hadiths.length : hi === c.hadiths.length - 1;
    if (!last || !chapters[ci + 1]) warn(`part heading not at the end of chapter ${c.n}`);
    const [t] = ps.splice(pi, 1);
    chapters[ci + 1].part = chapters[ci + 1].part ? `${t} ${chapters[ci + 1].part}` : t;
  }
  return found;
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
  for (const x of notes) x.text = glyphs(tidy(x.text));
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

const shelfFn = [];
const warnings = [];
const warn = (w) => warnings.push(w);
const out = { jardins: jardins(warn), nawawi: nawawi(warn), qudsi: qudsi(warn) };
console.log('notes carried onto a next page:', shelfFn.reduce((a, f) => a + (f.carried || 0), 0));
for (const [k, v] of Object.entries(out)) writeFileSync(`public/book-${k}.json`, JSON.stringify(v));

// An English version of Le jardin des vertueux, machine-translated from Rachid Maach's French at the reader's
// request (sources/books/en-jardins.json, same chapters, hadiths, remarks and notes). It takes the French
// book's shape exactly, so the page shows it the same way; the page says it is a machine translation.
function english(fr, warn) {
  const en = JSON.parse(src('en-jardins.json'));
  for (const c of en) for (const h of c.hadiths) h.more ??= [];
  liftParts(en, warn, fr.parts); // the part headings sit where the French has them
  const note = new Map(en.flatMap((c) => c.notes.map((x) => [x.n, x.text])));
  const same = (a = [], b = [], what) => { if (a.length !== b.length) warn(`${what}: ${a.length} French, ${b.length} English`); };
  same(fr.chapters, en, 'chapters');
  const calls = (s) => (s.match(/\[\[\d+\]\]/g) || []).join();
  const tr = (f, e, what) => { if (typeof e !== 'string' || !e.trim()) warn(`${what}: missing`); else if (calls(f) !== calls(e)) warn(`${what}: note calls differ`); return e; };
  const notes = (ns) => ns && ns.map((x) => ({ n: x.n, text: note.get(x.n) ?? (warn(`note ${x.n}: missing`), '') }));
  return {
    opening: ['In the name of Allah, the Most Merciful, the Bestower of Mercy'],
    chapters: fr.chapters.map((c, i) => {
      const e = en[i] || {};
      if (e.n !== c.n) warn(`chapter ${c.n}: English has ${e.n}`);
      same(c.intro, e.intro, `chapter ${c.n} opening`); same(c.hadiths, e.hadiths, `chapter ${c.n} hadiths`);
      return {
        n: c.n, ...(c.part && { part: tr(c.part, e.part, `chapter ${c.n} part`) }), title: tr(c.title, e.title, `chapter ${c.n} title`),
        intro: c.intro.map((p, j) => tr(p, e.intro?.[j], `chapter ${c.n} opening ${j}`)),
        ...(c.notes && { notes: notes(c.notes) }),
        hadiths: c.hadiths.map((h, j) => {
          const eh = e.hadiths?.[j] || {};
          if (eh.n !== h.n) warn(`hadith ${h.n}: English has ${eh.n}`);
          same(h.more, eh.more, `hadith ${h.n} remarks`);
          return { n: h.n, text: tr(h.text, eh.text, `hadith ${h.n}`),
            ...(h.more && { more: h.more.map((m, k) => tr(m, eh.more?.[k], `hadith ${h.n} remark ${k}`)) }),
            ...(h.notes && { notes: notes(h.notes) }) };
        }),
      };
    }),
  };
}
writeFileSync('public/book-jardins-en.json', JSON.stringify(english(out.jardins, warn)));
delete out.jardins.parts;
writeFileSync('public/book-jardins.json', JSON.stringify(out.jardins));
if (warnings.length) { console.error(warnings.join('\n')); process.exitCode = 1; }
console.log('jardins', out.jardins.chapters.length, 'chapters', out.jardins.chapters.reduce((a, c) => a + c.hadiths.length, 0), 'hadiths;',
  'nawawi', out.nawawi.hadiths.length, '; qudsi', out.qudsi.hadiths.length);
