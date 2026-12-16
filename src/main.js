import '@fontsource/amiri/700.css';
import '@fontsource/marcellus/400.css';
import '@fontsource/amiri-quran/400.css';
import './style.css';
import { createSky } from './scene/sky.js';
import { hourNow, skyTint } from './time.js';
import { T, matches, findVerses, fold } from './i18n.js';
import { createAmbience } from './ambience.js';
import surahs from './data/surahs.json';
import verses from './data/verses.json';
import juz from './data/juz.json';
import asma from './data/names.json';
import { grade, deck, mastered, choices, clean, today } from './learn.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const root = document.documentElement;
const canvas = $('#sky');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
const canHover = matchMedia('(hover: hover)').matches;
const wide = () => matchMedia('(min-width: 721px)').matches;

// Small saved preferences; the page works the same when storage is blocked.
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let sky = null;
let current = -1; // the open surah, or the first surah of the open juz
let juzOpen = -1; // the open juz (0-29), or -1 when a whole surah is open
// first visit: Arabic or English browsers get their language, everyone else French
const guess = { ar: 'ar', en: 'en' }[(navigator.language || '').slice(0, 2)] || 'fr';
let lang = ['fr', 'en', 'ar'].includes(load('langue')) ? load('langue') : guess;
let t = T[lang];
const saved = load('lues', []);
const read = new Set((Array.isArray(saved) ? saved : []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 114));

const sheet = $('.sheet');
const list = $('.list');
const label = $('.label');

// ---- language ----
function setLang(l) {
  lang = l; t = T[l]; save('langue', l);
  root.lang = l;
  root.dir = l === 'ar' ? 'rtl' : 'ltr';
  for (const el of $$('[data-t]')) {
    if (el.hasAttribute('data-html')) el.innerHTML = t[el.dataset.t]; // our own fixed strings (links in the credits)
    else el.textContent = t[el.dataset.t];
  }
  for (const b of $$('.langs button[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === l);
  for (const b of $$('.modes button[data-v]')) if (b.dataset.v) b.textContent = t.modes[b.dataset.v];
  $('.modes').setAttribute('aria-label', t.modesLabel);
  $('.sheet-nav').setAttribute('aria-label', t.around);
  for (const c of $$('.close')) c.setAttribute('aria-label', t.close);
  $('.sound').setAttribute('aria-label', t.sound);
  $('.sound').title = t.sound;
  $('.search').placeholder = t.search;
  $('.search').setAttribute('aria-label', t.search);
  $('.tabs').setAttribute('aria-label', t.tabs);
  if (qi < 0) setListen(false);
  updateCount();
  renderList();
  renderJuz();
  if (!$('.view-books').hidden) renderBooks();
  renderAsma();
  renderLearn();
  fillResume();
  fillNames();
  if (current >= 0) { fillSheet(); renderVerses(); if (wide()) slideName(sideShift(sheet)); }
  else if (!list.hidden && wide()) slideName(sideShift(list));
}
$('.langs').addEventListener('click', (e) => { const b = e.target.closest('button[data-lang]'); if (b) setLang(b.dataset.lang); });

// ---- night ambience, off until asked for ----
const ambience = createAmbience();
$('.sound').addEventListener('click', () => {
  ambience.set(!ambience.on);
  $('.sound').setAttribute('aria-pressed', ambience.on);
});

// ---- reading progress: read surahs turn gold ----
function updateCount() {
  for (const c of $$('.counter')) c.textContent = t.counter(read.size);
  $('.open-list').setAttribute('aria-label', t.counterLabel(read.size));
}
function setRead(n, on) {
  if (on && !read.has(n)) sky?.pulse(n - 1, true); // the star flares gold
  if (on) read.add(n); else read.delete(n);
  save('lues', [...read].sort((a, b) => a - b));
  sky?.setRead(read);
  updateCount();
  renderList();
  fillNames();
  if (current >= 0) fillReadToggle();
}
const isDone = () => (juzOpen >= 0 ? juzRead.has(juzOpen + 1) : read.has(current + 1));
function setDone(on) {
  if (juzOpen < 0) return setRead(current + 1, on);
  setJuzRead(juzOpen + 1, on);
  fillReadToggle();
}
function fillReadToggle() {
  const b = $('.read-toggle');
  b.textContent = isDone() ? t.unmark : t.markRead;
  b.classList.toggle('done', isDone());
}
$('.read-toggle').addEventListener('click', () => setDone(!isDone()));
// A surah counts as read once its last verse has been on screen and it has been open a few seconds.
let openedAt = 0, readTimer = 0;
new IntersectionObserver(([e]) => {
  clearTimeout(readTimer);
  if (!e.isIntersecting || current < 0 || isDone()) return;
  const was = `${current}/${juzOpen}`;
  readTimer = setTimeout(() => was === `${current}/${juzOpen}` && setDone(true), Math.max(1500, 5000 - (performance.now() - openedAt)));
}, { root: sheet }).observe($('.read-row'));

// ---- the list of surahs, with search ----
function renderList() {
  const q = $('.search').value;
  const items = surahs.filter((s) => matches(s, q)).map((s) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.i = s.n - 1;
    b.className = read.has(s.n) ? 'is-read' : '';
    const num = document.createElement('span'); num.className = 'li-num'; num.textContent = t.num(s.n);
    const tr = document.createElement('span'); tr.className = 'li-tr'; tr.lang = 'ar-Latn'; tr.textContent = s.translit;
    const mean = document.createElement('span'); mean.className = 'li-mean'; mean.textContent = t.meaning ? s[t.meaning] : '';
    const ar = document.createElement('span'); ar.className = 'li-ar'; ar.lang = 'ar'; ar.dir = 'rtl'; ar.textContent = s.name;
    b.append(num, tr, mean, ar);
    li.append(b);
    return li;
  });
  $('.surahs').replaceChildren(...items);
  $('.no-match').hidden = items.length > 0;
  renderFound(q);
}
// ---- search inside the verses, under the matching surahs ----
const KEYS = ['ar', 'fr', 'en'];
const nameOf = (s) => (lang === 'ar' ? s.name : s.translit);
function renderFound(q) {
  const { total, hits } = findVerses(verses, q);
  $('.found').hidden = !total;
  if (total) $('.no-match').hidden = true;
  if (!total) return;
  $('.found-count').textContent = t.found(total, hits.length);
  $('.found-list').replaceChildren(...hits.map(({ s, v, col }) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.dataset.s = s; b.dataset.v = v + 1;
    const ref = document.createElement('span'); ref.className = 'found-ref';
    ref.textContent = t.ref(nameOf(surahs[s]), surahs[s].n, v + 1);
    b.append(ref, line(KEYS[col], verses[s][v][col])); // the whole verse, never cut
    li.append(b);
    return li;
  }));
}
$('.found-list').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) openAt(Number(b.dataset.s), Number(b.dataset.v));
});
function openAt(i, v, k = -1) {
  closeList(false);
  if (k >= 0) showJuz(k); else show(i);
  goToVerse(i + 1, v);
}

// ---- juz and the 30-day plan ----
// A juz as pieces of surahs: [{ i (0-based surah), from, to }] with 1-based verses, ends included.
function juzParts(k) {
  const [s0, v0] = juz[k];
  const [s1, v1] = k < 29 ? juz[k + 1] : [115, 1];
  const parts = [];
  for (let i = s0 - 1; i < s1 && i < 114; i++) {
    const from = i === s0 - 1 ? v0 : 1;
    const to = i === s1 - 1 ? v1 - 1 : surahs[i].verses;
    if (to >= from) parts.push({ i, from, to });
  }
  return parts;
}
function juzSpan(k) {
  const parts = juzParts(k), a = parts[0], b = parts[parts.length - 1];
  if (a === b) return t.at(nameOf(surahs[a.i]), `${a.from}–${a.to}`);
  return t.range(t.at(nameOf(surahs[a.i]), a.from), t.at(nameOf(surahs[b.i]), b.to));
}
const savedJuz = load('juzLus', []);
const juzRead = new Set((Array.isArray(savedJuz) ? savedJuz : []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 30));
let plan = load('plan', null); // { start: local midnight in ms }
if (!Number.isFinite(plan?.start)) plan = null;
const midnight = () => new Date().setHours(0, 0, 0, 0);
// day 1 is the day the plan started; rounding absorbs the hour lost or gained when clocks change
const planDay = () => Math.min(30, Math.max(1, Math.round((midnight() - plan.start) / 864e5) + 1));
function renderJuz() {
  const today = plan ? planDay() : 0;
  const p = $('.plan');
  if (plan) {
    const s = document.createElement('span'); s.textContent = t.planDay(today, today);
    const stop = document.createElement('button'); stop.type = 'button'; stop.className = 'plan-stop'; stop.textContent = t.planStop;
    p.replaceChildren(s, stop);
  } else {
    const go = document.createElement('button'); go.type = 'button'; go.className = 'plan-start'; go.textContent = t.planStart;
    p.replaceChildren(go);
  }
  $('.juz-list').replaceChildren(...juz.map(([s, v], k) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'juz-open' + (juzRead.has(k + 1) ? ' is-read' : ''); b.dataset.k = k;
    const num = document.createElement('span'); num.className = 'li-num'; num.textContent = t.juz(k + 1);
    const from = document.createElement('span'); from.className = 'li-tr'; // each end stays on one line; only the arrow may wrap
    from.replaceChildren(...juzSpan(k).split(/( [→←] )/).map((x, j) => (j % 2 ? x : Object.assign(document.createElement('span'), { className: 'end-of', textContent: x }))));
    const day = document.createElement('span'); day.className = 'juz-today'; day.textContent = today === k + 1 ? t.today : '';
    b.append(num, from, day);
    const mark = document.createElement('button');
    mark.type = 'button'; mark.className = 'juz-mark'; mark.dataset.k = k; mark.textContent = '✓';
    mark.setAttribute('aria-pressed', juzRead.has(k + 1));
    mark.setAttribute('aria-label', t.juzMark(k + 1));
    li.append(b, mark);
    return li;
  }));
  const count = document.createElement('span'); count.className = 'counter'; count.textContent = t.juzCounter(juzRead.size);
  $('.tabs [data-view=juz]').replaceChildren(t.juzTab, count);
}
$('.view-juz').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.classList.contains('juz-open')) { closeList(false); showJuz(Number(b.dataset.k)); return; }
  if (b.classList.contains('plan-start')) { plan = { start: midnight() }; save('plan', plan); }
  if (b.classList.contains('plan-stop')) { plan = null; save('plan', null); }
  if (b.classList.contains('juz-mark')) {
    const n = Number(b.dataset.k) + 1;
    setJuzRead(n, !juzRead.has(n));
  }
  renderJuz();
});
function setJuzRead(n, on) {
  if (on) juzRead.add(n); else juzRead.delete(n);
  save('juzLus', [...juzRead].sort((a, c) => a - c));
  renderJuz();
}
$('.tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  for (const x of $$('button', $('.tabs'))) x.setAttribute('aria-pressed', x === b);
  $('.view-surahs').hidden = b.dataset.view !== 'surahs';
  $('.view-juz').hidden = b.dataset.view !== 'juz';
  $('.view-books').hidden = b.dataset.view !== 'books';
  $('.view-asma').hidden = b.dataset.view !== 'asma';
  $('.view-learn').hidden = b.dataset.view !== 'learn';
  list.classList.toggle('in-book', b.dataset.view === 'books' && !!shelf.id);
  if (wide()) slideName(sideShift(list));
  if (b.dataset.view === 'books') renderBooks();
});

// ---- the library: hadith collections, read inside the list ----
// The texts are shown as published; [[n]] marks where a translator's note is called.
const BOOKS = ['qudsi', 'nawawi', 'jardins'];
const shelf = load('livre', {}); // the book (and chapter) last open, to come back to it
if (!BOOKS.includes(shelf.id)) { shelf.id = null; shelf.ch = null; }
const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text != null ? { textContent: text } : {});
function rich(tag, cls, text, l) {
  const p = el(tag, cls);
  p.lang = l; p.dir = l === 'ar' ? 'rtl' : 'ltr';
  for (const [j, part] of String(text).split(/\[\[(\d+)\]\]/).entries()) p.append(j % 2 ? el('sup', 'call', part) : part);
  return p;
}
function notesOf(notes) {
  if (!notes?.length) return [];
  const box = el('div', 'book-notes');
  box.append(el('p', 'extra-title', t.bookNotes));
  for (const x of notes) box.append(rich('p', 'book-note', `${x.n}. ${x.text}`, lang === 'en' ? 'en' : 'fr'));
  return [box];
}
function openBook(id, ch = null) {
  Object.assign(shelf, { id, ch });
  save('livre', shelf);
  list.classList.toggle('in-book', !!id);
  if (wide()) slideName(sideShift(list)); // the list widens while a book is open
  renderBooks();
  list.scrollTop = 0;
}
function renderBooks() {
  const view = $('.view-books');
  if (!shelf.id) {
    view.replaceChildren(el('ol', 'book-list'));
    $('.book-list').append(...BOOKS.map((id) => {
      const li = el('li'), b = el('button', 'book-open');
      b.type = 'button'; b.dataset.id = id;
      b.append(el('span', 'book-title', t.books[id][0]), el('span', 'book-sub', t.books[id][1]));
      li.append(b);
      return li;
    }));
    return;
  }
  const id = shelf.id;
  const back = el('button', 'book-back', shelf.ch ? t.backChapters : t.backBooks); back.type = 'button';
  const head = [back, el('h3', 'book-name', t.books[id][0]), el('p', 'book-by', t.books[id][1])];
  const body = el('div', 'book-body', t.bookLoading);
  view.replaceChildren(...head, body);
  // Le jardin des vertueux in English is the machine translation the site's owner asked for; the page says so
  loadData(`book-${id}${id === 'jardins' && lang === 'en' ? '-en' : ''}`).then((b) => {
    if (shelf.id !== id) return;
    body.textContent = '';
    if (id === 'jardins') return fillJardins(body, b);
    // the forty: Arabic, with the translation of the interface language beneath (French titles from Rachid Maach)
    const tr = lang === 'ar' ? null : lang;
    if (id === 'qudsi' && tr === 'fr') body.append(rich('p', 'book-intro', b.intro, 'fr'));
    body.append(el('ol', 'hadiths'));
    $('.hadiths', body).append(...b.hadiths.map((h) => {
      const li = el('li');
      li.append(el('p', 'hadith-num', t.hadith(h.n)));
      if (h.title && tr === 'fr') li.append(el('p', 'hadith-title', h.title));
      li.append(rich('p', 'hadith-ar t-ar', h.ar, 'ar'));
      if (tr) li.append(rich('p', 'hadith-tr', h[tr], tr));
      if (tr === 'fr') li.append(...notesOf(h.notes));
      return li;
    }));
  }, () => { if (shelf.id === id) { body.textContent = t.bookError; body.classList.add('retry'); } });
}
function fillJardins(body, b) {
  const book = lang === 'en' ? 'en' : 'fr';
  // French in French and Arabic, the machine translation in English; both say what they are
  if (t.frOnly) body.append(el('p', 'book-only', t.frOnly));
  const c = b.chapters[shelf.ch - 1];
  if (!c) {
    const q = el('input', 'search book-search'); q.type = 'search'; q.placeholder = t.searchChapter; q.setAttribute('aria-label', t.searchChapter);
    const ol = el('ol', 'chapters');
    const fill = () => {
      const f = fold(q.value);
      ol.replaceChildren(...b.chapters.filter((x) => !f || fold(x.title).includes(f) || String(x.n) === q.value.trim()).flatMap((x) => {
        const li = el('li'), btn = el('button', 'chapter-open');
        // the book's larger parts head their first chapter, unless a search has picked chapters out
        const part = x.part && !f ? [Object.assign(rich('li', 'book-part', x.part.replace(/\[\[\d+\]\]/g, ''), book))] : [];
        btn.type = 'button'; btn.dataset.ch = x.n;
        btn.append(el('span', 'li-num', t.num(x.n)), Object.assign(el('span', 'chapter-title', x.title), { lang: book }));
        li.append(btn);
        return [...part, li];
      }));
    };
    q.addEventListener('input', fill);
    fill();
    body.append(el('p', 'book-count', t.nChapters(b.chapters.length, b.chapters.at(-1).hadiths.at(-1).n)), q, ol);
    return;
  }
  if (c.part) body.append(rich('p', 'book-part', c.part, book));
  body.append(el('p', 'hadith-num', t.chapter(c.n)), Object.assign(el('h4', 'chapter-name', c.title), { lang: book }));
  for (const p of c.intro) body.append(rich('p', 'chapter-intro', p, book));
  body.append(...notesOf(c.notes));
  const ol = el('ol', 'hadiths');
  ol.append(...c.hadiths.map((h) => {
    const li = el('li');
    li.append(el('p', 'hadith-num', t.hadith(h.n)), rich('p', 'hadith-tr', h.text, book));
    for (const m of h.more || []) li.append(rich('p', 'hadith-more', m, book));
    li.append(...notesOf(h.notes));
    return li;
  }));
  const nav = el('nav', 'sheet-nav');
  for (const [cls, n] of [['prev', c.n - 1], ['next', c.n + 1]]) {
    const btn = el('button', `chapter-step ${cls}-ch`, n >= 1 && n <= b.chapters.length ? t.chapter(n) : '');
    btn.type = 'button'; btn.dataset.ch = n; btn.disabled = n < 1 || n > b.chapters.length;
    nav.append(btn);
  }
  body.append(ol, nav);
}
$('.view-books').addEventListener('click', (e) => {
  const b = e.target.closest('button, .retry');
  if (!b) return;
  if (b.classList.contains('retry')) return renderBooks();
  if (b.classList.contains('book-open')) openBook(b.dataset.id);
  else if (b.classList.contains('book-back')) openBook(shelf.ch ? shelf.id : null);
  else if (b.dataset.ch) openBook(shelf.id, Number(b.dataset.ch));
});

// ---- the 99 names of Allah: Arabic and transliteration, the meaning beneath; touch a name for its explanation ----
// French or English follows the interface; the Arabic interface shows the French, as the library does.
const asmaLang = () => (lang === 'en' ? 'en' : 'fr');
function renderAsma() {
  const q = fold($('.asma-search').value), k = asmaLang();
  const items = asma.filter((x) => !q || String(x.n) === $('.asma-search').value.trim() || [x.ar, x.tr, x.fr, x.en].some((s) => fold(s).includes(q))).map((x) => {
    const li = el('li'), b = el('button', 'asma-open');
    b.type = 'button'; b.dataset.n = x.n; b.setAttribute('aria-expanded', 'false');
    b.append(el('span', 'li-num', t.num(x.n)), Object.assign(el('span', 'li-tr', x.tr), { lang: 'ar-Latn' }),
      Object.assign(el('span', 'li-mean', x[k]), { lang: k }), Object.assign(el('span', 'li-ar', x.ar), { lang: 'ar', dir: 'rtl' }));
    li.append(b);
    return li;
  });
  $('.asma-list').replaceChildren(...items);
  $('.asma-none').hidden = items.length > 0;
  $('.asma-search').placeholder = t.asmaSearch;
  $('.asma-search').setAttribute('aria-label', t.asmaSearch);
}
$('.asma-search').addEventListener('input', renderAsma);
$('.asma-list').addEventListener('click', (e) => {
  const b = e.target.closest('.asma-open');
  if (!b) return;
  const li = b.parentElement, old = $('.extra', li);
  b.setAttribute('aria-expanded', !old);
  if (old) return old.remove();
  const x = asma[b.dataset.n - 1], k = asmaLang(), other = k === 'fr' ? 'en' : 'fr';
  const box = el('div', 'extra');
  box.append(Object.assign(el('p', 'extra-text', x[k === 'fr' ? 'dfr' : 'den']), { lang: k, dir: 'ltr' }),
    Object.assign(el('p', 'asma-other', t.asmaOther[other](x[other])), { lang: other }));
  li.append(box);
});

// ---- learning the names: flip cards and a quiz, both feeding the same spaced repetition (src/learn.js) ----
let cards = clean(load('apprentissage', {}));
const learn = { mode: 'cards', queue: null, i: 0, flipped: false, picked: null, score: 0, sure: false };
function newRound(practice = false) {
  const size = learn.mode === 'quiz' ? 10 : 20;
  let q = deck(cards, today(), size);
  // nothing due: practise a random handful anyway
  if (practice || !q.length) q = practice ? asma.map((x) => x.n).sort(() => Math.random() - 0.5).slice(0, size) : [];
  Object.assign(learn, { queue: q, i: 0, flipped: false, picked: null, score: 0, opts: null });
}
function answer(ok) {
  const n = learn.queue[learn.i];
  cards = grade(cards, n, ok, today());
  save('apprentissage', cards);
  // a missed card comes back a little later in the same round, as in Anki
  if (!ok && learn.mode === 'cards') learn.queue.splice(Math.min(learn.queue.length, learn.i + 4), 0, n);
}
function answerBox(x, k) {
  const box = el('div', 'card-back');
  box.append(Object.assign(el('p', 'card-tr', x.tr), { lang: 'ar-Latn' }), Object.assign(el('p', 'card-mean', x[k]), { lang: k, dir: 'ltr' }),
    Object.assign(el('p', 'card-def', x[k === 'fr' ? 'dfr' : 'den']), { lang: k, dir: 'ltr' }));
  return box;
}
function renderLearn() {
  $('.learn-count').textContent = t.mastered(mastered(cards));
  for (const b of $$('.learn-modes button')) b.setAttribute('aria-pressed', b.dataset.mode === learn.mode);
  $('.learn-reset').textContent = learn.sure ? t.resetSure : t.reset;
  $('.learn-reset').classList.toggle('sure', learn.sure);
  if (!learn.queue) newRound();
  const stage = $('.learn-stage'), k = asmaLang(), n = learn.queue[learn.i], x = asma[n - 1];
  if (!x) {
    const done = learn.mode === 'quiz' && learn.queue.length ? t.score(learn.score, learn.queue.length) : t.allDone;
    const again = el('button', 'learn-btn learn-again', learn.mode === 'quiz' ? t.newQuiz : t.practice); again.type = 'button';
    stage.replaceChildren(el('p', 'learn-done', done), again);
    return;
  }
  const step = el('p', 'learn-step', t.step(learn.i + 1, learn.queue.length));
  const ar = Object.assign(el('p', 'card-ar', x.ar), { lang: 'ar', dir: 'rtl' });
  if (learn.mode === 'cards') {
    const card = el('button', 'card' + (learn.flipped ? ' flipped' : ''));
    card.type = 'button'; card.setAttribute('aria-label', learn.flipped ? '' : t.flipHint);
    const front = el('div', 'card-face card-front'); front.append(el('p', 'card-num', t.num(x.n)), ar);
    const back = el('div', 'card-face card-back-face'); back.append(Object.assign(el('p', 'card-ar small', x.ar), { lang: 'ar', dir: 'rtl' }), answerBox(x, k));
    card.append(front, back);
    const row = el('p', 'learn-row');
    if (learn.flipped) {
      for (const [cls, text] of [['learn-no', t.again], ['learn-yes', t.know]]) { const b = el('button', `learn-btn ${cls}`, text); b.type = 'button'; row.append(b); }
    } else row.append(el('span', 'learn-hint', t.flipHint));
    stage.replaceChildren(step, card, row);
    return;
  }
  // quiz: the Arabic name, four meanings to choose from
  learn.opts ??= choices(asma, n, k);
  const ol = el('ol', 'quiz-opts');
  ol.append(...learn.opts.map((o) => {
    const li = el('li'), b = el('button', 'quiz-opt', o[k]);
    b.type = 'button'; b.dataset.n = o.n; b.lang = k; b.disabled = learn.picked != null;
    if (learn.picked != null) b.classList.toggle('right', o.n === n), b.classList.toggle('wrong', o.n === learn.picked && o.n !== n);
    li.append(b);
    return li;
  }));
  const parts = [step, el('p', 'quiz-q', t.question), Object.assign(el('div', 'quiz-card'), {}), ol];
  parts[2].append(el('p', 'card-num', t.num(x.n)), ar);
  if (learn.picked != null) {
    const next = el('button', 'learn-btn learn-next', t.next); next.type = 'button';
    parts.push(answerBox(x, k), Object.assign(el('p', 'learn-row'), {}));
    parts.at(-1).append(next);
  }
  stage.replaceChildren(...parts);
}
$('.view-learn').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (!b.classList.contains('learn-reset')) learn.sure = false;
  if (b.dataset.mode) { learn.mode = b.dataset.mode; learn.queue = null; }
  else if (b.classList.contains('card')) learn.flipped = !learn.flipped;
  else if (b.classList.contains('learn-yes') || b.classList.contains('learn-no')) { answer(b.classList.contains('learn-yes')); learn.i++; learn.flipped = false; }
  else if (b.classList.contains('quiz-opt')) {
    learn.picked = Number(b.dataset.n);
    const ok = learn.picked === learn.queue[learn.i];
    if (ok) learn.score++;
    answer(ok);
  }
  else if (b.classList.contains('learn-next')) { learn.i++; learn.picked = null; learn.opts = null; }
  else if (b.classList.contains('learn-again')) newRound(learn.mode === 'cards' || !deck(cards, today(), 10).length);
  else if (b.classList.contains('learn-reset')) {
    // two touches, so progress is never wiped by accident
    if (learn.sure) { cards = {}; save('apprentissage', cards); learn.queue = null; }
    learn.sure = !learn.sure;
  }
  renderLearn();
  if (b.matches('.learn-yes, .learn-no, .learn-next, [data-mode], .learn-again')) $('.learn-stage button')?.focus({ preventScroll: true });
});

// ---- where the reader stopped: the first verse still on screen ----
let pos = load('position', null);
function fillResume() {
  const s = surahs[pos?.s - 1];
  const ok = !!s && Number.isInteger(pos.v) && pos.v >= 1 && pos.v <= s.verses;
  $('.resume').hidden = !ok;
  root.classList.toggle('has-resume', ok);
  if (ok) $('.resume').textContent = t.resume(nameOf(s), pos.v);
}
$('.resume').addEventListener('click', () => openAt(pos.s - 1, pos.v, Number.isInteger(pos.j) && pos.j >= 0 && pos.j < 30 ? pos.j : -1));
let posTick = 0;
sheet.addEventListener('scroll', () => {
  cancelAnimationFrame(posTick);
  posTick = requestAnimationFrame(() => {
    if (current < 0) return;
    const top = sheet.getBoundingClientRect().top + 60;
    const li = $$('.verses li[data-v]').find((el) => el.getBoundingClientRect().bottom > top);
    if (!li) return;
    pos = { s: Number(li.dataset.s), v: Number(li.dataset.v), j: juzOpen };
    save('position', pos);
  });
}, { passive: true });
function goToVerse(s, v) {
  const li = $(`.verses li[data-s="${s}"][data-v="${v}"]`);
  if (!li || li === $('.verses li[data-v]')) return; // already at the top
  sheet.scrollTop += li.getBoundingClientRect().top - sheet.getBoundingClientRect().top - 24;
  li.classList.remove('here'); void li.offsetWidth; li.classList.add('here');
}
$('.search').addEventListener('input', renderList);
$('.surahs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  closeList(false);
  show(Number(b.dataset.i));
});
function openList() {
  hide(false);
  list.hidden = false;
  list.scrollTop = 0;
  root.classList.add('reading');
  label.hidden = true;
  if (wide()) slideName(sideShift(list));
  if (canHover) $('.search').focus({ preventScroll: true });
}
function closeList(slideBack = true) {
  if (list.hidden) return;
  list.hidden = true;
  root.classList.remove('reading');
  if (slideBack) slideName(0);
}
$('.open-list').addEventListener('click', openList);
$('.close', list).addEventListener('click', () => closeList());

// ---- the surah sheet ----
// The sheet sits at the end of the reading direction (right in French/English, left in Arabic),
// the list at the start. The Name slides away from whichever panel is open.
function sideShift(panel) {
  const panelOnRight = (panel === sheet) !== (root.dir === 'rtl');
  return (panelOnRight ? -1 : 1) * panel.offsetWidth / 2;
}
function fillSheet() {
  if (juzOpen >= 0) return fillJuzSheet();
  const i = current, s = surahs[i];
  $('.sheet-num').textContent = t.surah(s.n);
  $('.sheet-ar').textContent = s.name;
  $('.sheet-tr').textContent = s.translit;
  $('.sheet-mean').textContent = t.meaning ? s[t.meaning] : '';
  $('.sheet-verses').textContent = t.verses(s.verses);
  $('.sheet-place').textContent = t[s.type];
  const prev = surahs[i - 1], next = surahs[i + 1];
  $('.prev').disabled = !prev;
  $('.next').disabled = !next;
  $('.prev-name').textContent = prev ? prev.translit : '';
  $('.next-name').textContent = next ? next.translit : '';
  $('.prev').setAttribute('aria-label', prev ? t.prev(prev.translit) : '');
  $('.next').setAttribute('aria-label', next ? t.next(next.translit) : '');
  fillReadToggle();
}
function fillJuzSheet() {
  const k = juzOpen, parts = juzParts(k);
  $('.sheet-num').textContent = t.juz(k + 1);
  $('.sheet-ar').textContent = `الجزء ${arDigits(k + 1)}`;
  $('.sheet-tr').textContent = juzSpan(k);
  $('.sheet-mean').textContent = '';
  $('.sheet-verses').textContent = t.verses(parts.reduce((a, p) => a + p.to - p.from + 1, 0));
  $('.sheet-place').textContent = '';
  $('.prev').disabled = k === 0;
  $('.next').disabled = k === 29;
  $('.prev-name').textContent = k > 0 ? t.juz(k) : '';
  $('.next-name').textContent = k < 29 ? t.juz(k + 2) : '';
  $('.prev').setAttribute('aria-label', k > 0 ? t.juz(k) : '');
  $('.next').setAttribute('aria-label', k < 29 ? t.juz(k + 2) : '');
  fillReadToggle();
}
function showJuz(k) {
  juzOpen = k;
  openSheet(juz[k][0] - 1);
}
function show(i) {
  juzOpen = -1;
  openSheet(i);
}
function openSheet(i) {
  current = i;
  openedAt = performance.now();
  fillSheet();
  const opening = sheet.hidden;
  sheet.hidden = false;
  sheet.scrollTop = 0;
  label.hidden = true;
  root.classList.add('reading');
  renderVerses();
  sky?.select(i);
  if (opening) { slideName(wide() ? sideShift(sheet) : 0); $('.close', sheet).focus({ preventScroll: true }); }
}
function hide(slideBack = true) {
  if (sheet.hidden) return;
  sheet.hidden = true;
  root.classList.remove('reading');
  stopAudio();
  current = -1;
  juzOpen = -1;
  clearTimeout(readTimer);
  fillResume();
  $('.resume').classList.add('soon');
  sky?.select(-1);
  if (slideBack) slideName(0);
}
$('.close', sheet).addEventListener('click', () => hide());
$('.prev').addEventListener('click', () => { if (juzOpen > 0) showJuz(juzOpen - 1); else if (juzOpen < 0 && current > 0) show(current - 1); });
$('.next').addEventListener('click', () => { if (juzOpen >= 0) juzOpen < 29 && showJuz(juzOpen + 1); else if (current < 113) show(current + 1); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { hide(); closeList(); return; }
  if (sheet.hidden || e.target.closest('input')) return;
  // the arrow keys follow the buttons on screen, which swap sides in Arabic
  const rtl = root.dir === 'rtl';
  if (e.key === 'ArrowLeft') (rtl ? $('.next') : $('.prev')).click();
  if (e.key === 'ArrowRight') (rtl ? $('.prev') : $('.next')).click();
});
// phone: pull a panel down to close it
for (const panel of [sheet, list]) {
  let pullY = null;
  panel.addEventListener('touchstart', (e) => { pullY = panel.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  panel.addEventListener('touchmove', (e) => {
    if (pullY === null || e.touches[0].clientY - pullY <= 90) return;
    pullY = null;
    if (panel === sheet) hide(); else closeList();
  }, { passive: true });
}

// ---- verses and reading modes ----
// verses[s][v] = [arabic, french, english, transliteration], shown exactly as stored.
const COL = { ar: 0, fr: 1, en: 2, tr: 3 };
const LANG = { ar: 'ar', fr: 'fr', en: 'en', tr: 'ar-Latn' };
const mode = { main: 'ar', sub: 'fr', ...load('lecture', {}) };
if (!(mode.main in COL)) mode.main = 'ar';
if (mode.sub && !(mode.sub in COL && mode.sub !== 'ar')) mode.sub = 'fr';
const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

function line(k, text) {
  const el = document.createElement('span');
  el.className = `t-${k}`;
  el.lang = LANG[k];
  el.dir = k === 'ar' ? 'rtl' : 'ltr';
  withCalls(el, text);
  return el;
}
// The translators' note numbers, written [437] in their text, are shown small and raised; the words stay as published.
function withCalls(el, text) {
  for (const [j, part] of String(text).split(/\[(\d+)\]/).entries()) el.append(j % 2 ? Object.assign(document.createElement('sup'), { className: 'call', textContent: part }) : part);
}
// One verse (or the basmala when num is 0) in the current mode.
function verseNode(tag, v, num) {
  const el = document.createElement(tag);
  if (mode.main === 'ar') {
    const ar = line('ar', v[0]);
    if (num) { const end = document.createElement('span'); end.className = 'end'; end.textContent = ` ۝${arDigits(num)}`; ar.append(end); }
    el.append(ar);
    if (mode.sub) el.append(line(mode.sub, v[COL[mode.sub]]));
  } else {
    if (num) { const n = document.createElement('span'); n.className = 'num'; n.textContent = num; el.append(n); }
    el.append(line(mode.main, v[COL[mode.main]]));
  }
  return el;
}
function renderVerses() {
  stopAudio();
  if (current < 0) return;
  const ol = $('.verses'), bas = $('.basmala');
  const flow = mode.main === 'ar' && !mode.sub; // arabic alone flows like a page of the mushaf
  ol.className = `verses m-${mode.main}${flow ? ' flow' : ''}`;
  ol.lang = LANG[mode.main];
  ol.dir = mode.main === 'ar' ? 'rtl' : 'ltr';
  const parts = juzOpen >= 0 ? juzParts(juzOpen) : [{ i: current, from: 1, to: surahs[current].verses }];
  ol.replaceChildren(...parts.flatMap(({ i, from, to }) => {
    const items = verses[i].slice(from - 1, to).map((v, j) => {
      const li = verseNode('li', v, from + j);
      li.dataset.s = i + 1; li.dataset.v = from + j;
      return li;
    });
    if (juzOpen < 0) return items;
    const head = document.createElement('li');
    head.className = 'part-head';
    const name = document.createElement('span'); name.className = 'part-ar'; name.lang = 'ar'; name.dir = 'rtl'; name.textContent = surahs[i].name;
    const sub = document.createElement('span'); sub.className = 'part-tr'; sub.textContent = `${t.surah(i + 1)} · ${surahs[i].translit}`;
    head.append(name, sub);
    // a surah that begins inside the juz opens with its basmala (not Al-Fatiha, where it is verse 1, nor At-Tawba)
    if (from === 1 && i !== 0 && i !== 8) head.append(verseNode('p', verses[0][0], 0));
    return [head, ...items];
  }));
  // the first verses rise in one after another; the rest are below the fold anyway
  [...ol.children].slice(0, 14).forEach((li, j) => li.style.setProperty('--i', j));
  sheet.classList.remove('fresh'); void sheet.offsetWidth; sheet.classList.add('fresh');
  // Al-Fatiha's first verse is the basmala itself; At-Tawba has none.
  bas.replaceChildren(...(juzOpen >= 0 || current === 0 || current === 8 ? [] : [verseNode('p', verses[0][0], 0)]));
  bas.className = `basmala m-${mode.main}`;
  for (const row of $$('.modes-row')) {
    for (const b of $$('button', row)) b.setAttribute('aria-pressed', b.dataset.v === mode[row.dataset.key]);
  }
  $('.modes-row.sub').hidden = mode.main !== 'ar';
}
for (const row of $$('.modes-row')) {
  row.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    mode[row.dataset.key] = b.dataset.v;
    save('lecture', mode);
    renderVerses();
  });
}

// ---- touch a verse: the translator's notes and Tafsir al-Muyassar beneath it ----
// The tafsir follows the translation on screen: al-Mukhtasar in French beside the French translation,
// al-Muyassar in Arabic otherwise (QuranEnc publishes no English tafsir).
const tafsirs = {};
const shownTr = () => (mode.main === 'ar' ? mode.sub : mode.main);
// English: al-Muyassar machine-translated at the site owner's request (QuranEnc has no English tafsir); the title says so
const tafsirLang = () => { const k = shownTr() || lang; return k === 'fr' || k === 'en' ? k : 'ar'; };
// the single-file copy carries these files inside the page; the website fetches each the first time it is needed
function loadData(name) {
  const inline = document.getElementById(name);
  tafsirs[name] ??= inline ? Promise.resolve(JSON.parse(inline.textContent))
    : fetch(`${import.meta.env.BASE_URL}${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
  tafsirs[name].catch(() => { delete tafsirs[name]; }); // let a later touch try again
  return tafsirs[name];
}
const loadTafsir = (k) => loadData(`tafsir-${k}`);
function extraPart(title, text, k) {
  const h = document.createElement('p'); h.className = 'extra-title'; h.textContent = title; h.lang = lang; h.dir = root.dir;
  const p = document.createElement('p'); p.className = `extra-text t-${k}`; p.lang = LANG[k] || k; p.dir = k === 'ar' ? 'rtl' : 'ltr'; withCalls(p, text);
  return [h, p];
}
$('.verses').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-v]');
  if (!li || e.target.closest('.extra') || String(getSelection?.() || '')) return;
  const old = $('.extra', li);
  if (old) { old.remove(); li.classList.remove('open'); return; }
  const s = Number(li.dataset.s), v = Number(li.dataset.v), row = verses[s - 1][v - 1];
  const box = document.createElement('div');
  box.className = 'extra';
  // notes of the translations on screen, word for word as the translator wrote them
  for (const k of [mode.main, mode.main === 'ar' ? mode.sub : '']) {
    const note = row[{ fr: 4, en: 5 }[k]];
    if (note) box.append(...extraPart(t.notes, note, k));
  }
  const k = tafsirLang();
  const [h, p] = extraPart({ fr: t.tafsirFr, en: t.tafsirEn, ar: t.tafsirAr }[k], t.tafsirLoading, k);
  p.className = `extra-text ${k === 'ar' ? 'tafsir' : 'tafsir-fr'}`;
  box.append(h, p);
  li.append(box);
  li.classList.add('open');
  loadTafsir(k).then((d) => { p.textContent = d[s - 1][v - 1]; }, () => { p.textContent = t.tafsirError; p.lang = lang; p.dir = root.dir; });
});

// ---- recitation, verse by verse, the verse being recited lit up ----
// Mishary Alafasy from the alquran.cloud CDN (Islamic Network): streaming is allowed for educational use.
const firstOf = surahs.reduce((a, x) => [...a, a[a.length - 1] + x.verses], [0]); // verses before each surah
const audioUrl = (s, v) => `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${firstOf[s - 1] + v}.mp3`;
const player = new Audio();
player.preload = 'auto';
const ahead = new Audio(); // warms the next verse so there is no gap
ahead.preload = 'auto';
let queue = [], qi = -1, step = 'verse';
function setListen(on) {
  const b = $('.listen');
  b.setAttribute('aria-pressed', on);
  b.textContent = on ? t.pause : t.listen;
}
function unlight() { for (const li of $$('.verses li.playing')) li.classList.toggle('playing', false); }
function stopAudio() {
  player.pause();
  unlight();
  qi = -1;
  setListen(false);
}
function audioFailed() { stopAudio(); $('.listen').textContent = t.audioError; }
function playCurrent(withBasmala = true) {
  unlight();
  const li = queue[qi];
  if (!li || !li.isConnected) return stopAudio();
  const s = Number(li.dataset.s), v = Number(li.dataset.v);
  // a surah's recitation opens with the basmala, except Al-Fatiha (where it is verse 1) and At-Tawba
  step = withBasmala && v === 1 && s !== 1 && s !== 9 ? 'basmala' : 'verse';
  player.src = step === 'basmala' ? audioUrl(1, 1) : audioUrl(s, v);
  player.play().catch((err) => { if (err.name !== 'AbortError') audioFailed(); });
  li.classList.add('playing');
  const r = li.getBoundingClientRect(), box = sheet.getBoundingClientRect();
  if (r.top < box.top + 60 || r.bottom > box.bottom - 40) sheet.scrollTo({ top: sheet.scrollTop + r.top - box.top - 90, behavior: reduced ? 'auto' : 'smooth' });
  const next = queue[qi + 1];
  if (next) ahead.src = audioUrl(Number(next.dataset.s), Number(next.dataset.v));
  setListen(true);
}
player.addEventListener('ended', () => {
  if (step === 'basmala') return playCurrent(false);
  qi++;
  playCurrent();
});
player.addEventListener('error', () => { if (qi >= 0) audioFailed(); });
$('.listen').addEventListener('click', () => {
  if (qi >= 0) return stopAudio();
  queue = $$('.verses li[data-v]');
  // start from the first verse on screen, so it follows the reader
  const top = sheet.getBoundingClientRect().top + 60;
  qi = Math.max(0, queue.findIndex((li) => li.getBoundingClientRect().bottom > top));
  playCurrent();
});

// move the Name aside so it stays visible next to an open panel (desktop)
let shift = 0, shiftAnim = 0;
function slideName(target) {
  if (!sky) return;
  cancelAnimationFrame(shiftAnim);
  const from = shift, t0 = performance.now(), dur = reduced ? 0 : 600;
  const step = (now) => {
    const f = dur ? Math.min(1, (now - t0) / dur) : 1;
    shift = from + (target - from) * (1 - Math.pow(1 - f, 3));
    sky.setShift(shift);
    if (f < 1) shiftAnim = requestAnimationFrame(step);
  };
  shiftAnim = requestAnimationFrame(step);
}

// ---- touching and hovering stars ----
function showLabel(i) {
  sky.hover(i);
  if (i < 0) { label.hidden = true; return; }
  const p = sky.screenPos(i), s = surahs[i];
  label.replaceChildren(`${t.num(s.n)}  ${s.translit}`);
  const ar = document.createElement('span'); ar.className = 'ar'; ar.lang = 'ar'; ar.textContent = s.name;
  label.append(ar);
  label.classList.toggle('is-read', read.has(s.n));
  label.style.left = `${p.x}px`;
  label.style.top = `${p.y}px`;
  label.hidden = false;
}
// The stars are close together on a phone, so a touch picks the nearest star in a generous radius;
// zooming in spreads them apart, and the arrows in the panel step to neighbours.
const reach = () => (canHover ? 26 : 44);
const fingers = new Map(); // active pointers on the sky, for pinch-to-zoom
let down = null, pinch = 0;
const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
// once zoomed in, one finger moves around the Name instead of scrolling the page
const syncTouch = () => { canvas.style.touchAction = sky && sky.zoomLevel > 1.01 ? 'none' : 'pan-y'; };

canvas.addEventListener('pointerdown', (e) => {
  fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (fingers.size === 2) { pinch = spread().d; down = null; sky && showLabel(-1); return; }
  down = { x: e.clientX, y: e.clientY, lx: e.offsetX, ly: e.offsetY };
  if (sky && !canHover) showLabel(sky.pick(e.offsetX, e.offsetY, reach()));
});
canvas.addEventListener('pointermove', (e) => {
  if (!sky) return;
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pinch && fingers.size === 2) {
    const g = spread();
    sky.zoomAt(g.d / pinch, g.x, g.y);
    pinch = g.d;
    syncTouch();
    return;
  }
  // drag to move around once zoomed in
  if (down && sky.zoomLevel > 1.01 && Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 12) {
    sky.panBy(e.offsetX - down.lx, e.offsetY - down.ly);
    down.lx = e.offsetX; down.ly = e.offsetY;
    canvas.style.cursor = 'grabbing';
    showLabel(-1);
    return;
  }
  const i = sky.pick(e.offsetX, e.offsetY, reach());
  canvas.style.cursor = i >= 0 ? 'pointer' : sky.zoomLevel > 1.01 ? 'grab' : 'default';
  if (canHover || down) showLabel(i);
});
const lift = (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0; };
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') sky && showLabel(-1); });
canvas.addEventListener('pointercancel', (e) => { lift(e); down = null; sky && showLabel(-1); });
canvas.addEventListener('pointerup', (e) => {
  const wasPinch = fingers.size === 2 || pinch;
  lift(e);
  if (!sky || !down || wasPinch) { down = null; return; }
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  const i = sky.pick(e.offsetX, e.offsetY, reach());
  if (!canHover) showLabel(-1);
  if (moved >= 12) return;
  if (i >= 0) { closeList(false); show(i); } else { hide(); closeList(); }
});
// mouse wheel or trackpad pinch zooms; zoomed all the way out, the wheel scrolls the page again
canvas.addEventListener('wheel', (e) => {
  if (!sky || (sky.zoomLevel <= 1.001 && e.deltaY > 0)) return;
  e.preventDefault();
  sky.zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.offsetX, e.offsetY);
  showLabel(-1);
  syncTouch();
}, { passive: false });
// double click or double tap: zoom in there, or back out when already close
canvas.addEventListener('dblclick', (e) => {
  if (!sky) return;
  sky.zoomAt(sky.zoomLevel >= 3 ? 1 / sky.zoomLevel : 2.2, e.offsetX, e.offsetY);
  syncTouch();
});

// ---- names beside the stars once zoomed in ----
const names = $('.names');
const tags = surahs.map((s, i) => {
  const el = document.createElement('span');
  el.dataset.i = i;
  names.append(el);
  return el;
});
function fillNames() {
  tags.forEach((el, i) => { el.textContent = `${t.num(surahs[i].n)} ${surahs[i].translit}`; el.classList.toggle('is-read', read.has(i + 1)); });
}
names.addEventListener('click', (e) => { const el = e.target.closest('span'); if (el) { closeList(false); show(Number(el.dataset.i)); } });
// biggest surahs claim their place first; a name that would overlap another stays hidden until you zoom closer
const byMag = surahs.map((_, i) => i).sort((a, b) => surahs[b].verses - surahs[a].verses);
function placeNames() {
  requestAnimationFrame(placeNames);
  if (!sky) return;
  const fade = Math.min(1, Math.max(0, (sky.zoomLevel - 1.6) / 0.6));
  names.style.opacity = fade;
  names.hidden = fade === 0;
  if (!fade) return;
  const rtl = root.dir === 'rtl', W = canvas.clientWidth, H = canvas.clientHeight, taken = [];
  for (const i of byMag) {
    const el = tags[i], p = sky.screenPos(i);
    const w = el.textContent.length * 6.4 + 6, h = 16;
    const x = rtl ? p.x - 9 - w : p.x + 9, y = p.y - h / 2;
    // keep clear of the title at the top and the buttons at the bottom
    const free = x > 0 && y > 60 && x + w < W && y + h < H - 64 && i !== current
      && !taken.some((r) => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y);
    el.hidden = !free;
    if (!free) continue;
    taken.push({ x, y, w, h });
    el.style.transform = `translate(${x}px, ${y}px)`;
  }
}
requestAnimationFrame(placeNames);

// ---- the sky leans toward the mouse, or toward the tilt of the phone ----
if (!reduced) {
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') sky?.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  });
  // shortcut: iPhones only send tilt after a permission prompt, so there the sky just drifts on its own
  addEventListener('deviceorientation', (e) => {
    if (e.gamma != null) sky?.lean(e.gamma / 30, (e.beta - 40) / 30);
  });
}

// ---- start ----
setLang(lang);
createSky(canvas, { calm: reduced, quality: weak ? 'low' : 'high' })
  .then((s) => {
    sky = s;
    canvas.classList.add('ready');
    sky.setRead(read);
    const tint = () => sky.setTint(skyTint(hourNow(location.search)));
    tint();
    setInterval(tint, 60_000);
  })
  .catch((err) => {
    console.error(err);
    canvas.hidden = true;
    $('.fallback').hidden = false;
  });
