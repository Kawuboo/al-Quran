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
import { grid, streak, dayKey } from './activity.js';
import { startRound, current as cardNow, mark, undo, counts, again, toLearn, choices, clean } from './learn.js';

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
  if (!list.hidden) renderActivity();
  renderAsma();
  if (!study.hidden) renderStudy();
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
  list.classList.toggle('in-book', b.dataset.view === 'books' && !!shelf.id);
  if (wide()) slideName(sideShift(list));
  if (b.dataset.view === 'books') renderBooks();
});

// ---- the library: hadith collections, read inside the list ----
// The texts are shown as published; [[n]] marks where a translator's note is called.
const BOOKS = ['qudsi', 'nawawi', 'jardins'];
const shelf = ((x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}))(load('livre', {})); // the book (and chapter) last open, to come back to it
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
// meanings and explanations follow the interface language
const asmaLang = () => (lang === 'en' || lang === 'ar' ? lang : 'fr');
const MEAN = { fr: 'fr', en: 'en', ar: 'mar' }, DEF = { fr: 'dfr', en: 'den', ar: 'dar' };
const dirOf = (k) => (k === 'ar' ? 'rtl' : 'ltr');
function renderAsma() {
  const q = fold($('.asma-search').value), k = asmaLang();
  const items = asma.filter((x) => !q || String(x.n) === $('.asma-search').value.trim() || [x.ar, x.tr, x.fr, x.en, x.mar].some((s) => fold(s).includes(q))).map((x) => {
    const li = el('li'), b = el('button', 'asma-open');
    b.type = 'button'; b.dataset.n = x.n; b.setAttribute('aria-expanded', 'false');
    b.append(el('span', 'li-num', t.num(x.n)), Object.assign(el('span', 'li-tr', x.tr), { lang: 'ar-Latn' }),
      Object.assign(el('span', 'li-mean', x[MEAN[k]]), { lang: k }), Object.assign(el('span', 'li-ar', x.ar), { lang: 'ar', dir: 'rtl' }));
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
  box.append(Object.assign(el('p', 'extra-text', x[DEF[k]]), { lang: k, dir: dirOf(k) }),
    Object.assign(el('p', 'asma-other', t.asmaOther[other](x[other])), { lang: other }));
  li.append(box);
});

// ---- studying, full screen: sets of cards, gone through as with Quizlet's flashcards, and a quiz ----
// One set for now (the 99 names); another set only needs an entry in SETS.
const study = $('.study');
const SETS = {
  asma: {
    items: asma,
    title: () => t.setAsma, sub: () => t.setAsmaSub,
    // the two sides: the Arabic name, or its meaning in the interface language
    side: (x, which) => {
      const k = asmaLang();
      const box = el('div', 'side');
      if (which === 'ar') box.append(el('p', 'side-num', t.num(x.n)), Object.assign(el('p', 'side-ar', x.ar), { lang: 'ar', dir: 'rtl' }), Object.assign(el('p', 'side-tr', x.tr), { lang: 'ar-Latn' }));
      else box.append(Object.assign(el('p', 'side-big', x[MEAN[k]]), { lang: k, dir: dirOf(k) }));
      return box;
    },
    back: (x, front) => {
      const k = asmaLang();
      const box = el('div', 'side');
      if (front !== 'ar') box.append(Object.assign(el('p', 'side-ar small', x.ar), { lang: 'ar', dir: 'rtl' }));
      if (front !== 'ar') box.append(Object.assign(el('p', 'side-tr', x.tr), { lang: 'ar-Latn' })); // with the Arabic in front, the transliteration is already there
      if (front === 'ar') box.append(Object.assign(el('p', 'side-mean', x[MEAN[k]]), { lang: k, dir: dirOf(k) }));
      box.append(Object.assign(el('p', 'side-def', x[DEF[k]]), { lang: k, dir: dirOf(k) }));
      return box;
    },
    answer: (x) => x[MEAN[asmaLang()]],
  },
};
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const progress = ((x) => (isObj(x) ? x : {}))(load('etude', {})); // { [set]: { round, front, shuffle } }
const st = { set: null, mode: 'cards', flipped: false, quiz: null };
const ids = (id) => SETS[id].items.map((x) => x.n);
function setState(id) {
  if (!isObj(progress[id])) progress[id] = {}; // saved data is checked: it may come from an older version
  const p = progress[id];
  p.round = clean(p.round, ids(id));
  if (!['ar', 'mean'].includes(p.front)) p.front = 'ar';
  p.shuffle = p.shuffle === true;
  return p;
}
const keep = () => save('etude', progress);
function openStudy() {
  hide(); closeList();
  study.hidden = false;
  root.classList.add('studying');
  renderStudy();
  $('.study-close').focus({ preventScroll: true });
}
function closeStudy() {
  study.hidden = true;
  root.classList.remove('studying');
}
$('.open-study').addEventListener('click', openStudy);
$('.study-close').addEventListener('click', closeStudy);
$('.study-back').addEventListener('click', () => { st.set = null; renderStudy(); });

const btn = (cls, text, label) => { const b = el('button', cls, text); b.type = 'button'; if (label) { b.setAttribute('aria-label', label); b.title = label; } return b; };
function renderStudy() {
  $('.study-back').hidden = !st.set;
  $('.study-back').textContent = t.sets;
  $('.study-close').setAttribute('aria-label', t.close);
  const body = $('.study-body');
  if (!st.set) {
    $('.study-title').textContent = t.studyOpen;
    const ol = el('ol', 'set-list');
    ol.append(...Object.keys(SETS).map((id) => {
      const s = SETS[id], r = setState(id).round, li = el('li'), b = btn('set-open');
      b.dataset.set = id;
      b.append(el('span', 'set-title', s.title()), el('span', 'set-sub', s.sub()), el('span', 'set-progress', t.setProgress(r.hist.length, r.order.length)));
      li.append(b);
      return li;
    }));
    body.replaceChildren(el('p', 'study-intro', t.studyIntro), ol);
    return;
  }
  const s = SETS[st.set], p = setState(st.set);
  $('.study-title').textContent = s.title();
  const modes = el('p', 'study-modes');
  for (const m of ['cards', 'quiz']) { const b = btn('study-mode', t[m === 'cards' ? 'cards' : 'quiz']); b.dataset.mode = m; b.setAttribute('aria-pressed', st.mode === m); modes.append(b); }
  body.replaceChildren(modes, ...(st.mode === 'cards' ? cardsView(s, p) : quizView(s, p)));
}

// Flashcards: touch to flip, swipe (or the buttons, or the arrow keys) to sort.
function cardsView(s, p) {
  const r = p.round, n = cardNow(r), c = counts(r), total = r.order.length;
  const bar = el('div', 'study-bar'); bar.style.setProperty('--done', `${(r.hist.length / total) * 100}%`);
  const tally = el('p', 'tally');
  tally.append(Object.assign(el('span', 'tally-learn', t.num(c.learn)), { title: t.stillLearning }), el('span', 'tally-pos', t.step(Math.min(r.hist.length + 1, total), total)), Object.assign(el('span', 'tally-know', t.num(c.know)), { title: t.know }));
  const labels = el('p', 'tally-labels');
  labels.append(el('span', '', t.stillLearning), el('span', '', t.know));
  if (n === undefined) return [bar, tally, labels, endView(r)];
  const x = s.items[n - 1];
  const card = btn('flash' + (st.flipped ? ' flipped' : ''), null, t.flipHint);
  const inner = el('div', 'flash-inner');
  const front = el('div', 'flash-face flash-front'), back = el('div', 'flash-face flash-back');
  front.append(s.side(x, p.front)); back.append(s.back(x, p.front));
  front.append(el('span', 'flash-tip', t.flipHint));
  inner.append(front, back, el('span', 'stamp stamp-know', t.know), el('span', 'stamp stamp-learn', t.stillLearning));
  card.append(inner);
  const row = el('p', 'flash-row');
  row.append(btn('round-btn learn-no', '✕', t.stillLearning), btn('round-btn learn-undo', '↶', t.undo), btn('round-btn learn-yes', '✓', t.know));
  $('.learn-undo', row).disabled = !r.hist.length;
  const opts = el('p', 'study-opts');
  const front2 = btn('opt-toggle opt-front', t.frontIs(p.front === 'ar' ? t.frontAr : t.frontMean));
  const mix = btn('opt-toggle opt-shuffle', t.shuffle); mix.setAttribute('aria-pressed', p.shuffle);
  opts.append(front2, mix, btn('opt-toggle opt-restart', t.restart));
  const keys = canHover ? [el('p', 'study-keys', t.keys)] : [];
  return [bar, tally, labels, card, row, opts, ...keys];
}
function endView(r) {
  const c = counts(r), box = el('div', 'study-end');
  box.append(el('p', 'end-title', c.learn ? t.endSome : t.endAll), el('p', 'end-sub', t.endCounts(c.know, c.learn)));
  const row = el('p', 'end-row');
  if (c.learn) row.append(btn('pill-btn primary end-again', t.continueWith(c.learn)));
  row.append(btn('pill-btn end-restart', t.restartAll(ids(st.set).length)));
  box.append(row);
  return box;
}
function sortCard(ok) {
  const p = setState(st.set);
  if (cardNow(p.round) === undefined) return;
  p.round = mark(p.round, ok);
  st.flipped = false;
  keep();
  renderStudy();
}
// the card flies off to its side before the next one comes
function flyOut(card, ok) {
  if (reduced) return sortCard(ok);
  card.style.transition = 'transform 0.28s ease-in, opacity 0.28s';
  const side = ok !== (root.dir === 'rtl') ? 1 : -1; // "know" sits on the right, on the left in Arabic
  card.style.transform = `translateX(${side * 120}%) rotate(${side * 14}deg)`;
  card.style.opacity = '0';
  setTimeout(() => sortCard(ok), 230);
}

// Quiz: ten questions, four meanings each, the cards still to learn asked first.
function quizView(s, p) {
  const q = st.quiz ||= (() => {
    const first = toLearn(p.round), rest = ids(st.set).filter((n) => !first.includes(n)).sort(() => Math.random() - 0.5);
    return { list: [...first.sort(() => Math.random() - 0.5), ...rest].slice(0, 10), i: 0, score: 0, picked: null, opts: null };
  })();
  const total = q.list.length, n = q.list[q.i];
  const bar = el('div', 'study-bar'); bar.style.setProperty('--done', `${(q.i / total) * 100}%`);
  if (n === undefined) {
    const box = el('div', 'study-end');
    box.append(el('p', 'end-title', t.score(q.score, total)), el('p', 'end-row'));
    box.lastChild.append(btn('pill-btn primary quiz-new', t.newQuiz));
    return [bar, box];
  }
  const x = s.items[n - 1];
  q.opts ||= choices(s.items, n, MEAN[asmaLang()]);
  const head = el('p', 'tally'); head.append(el('span', 'tally-pos', t.step(q.i + 1, total)));
  const card = el('div', 'quiz-face'); card.append(el('p', 'quiz-q', t.question), s.side(x, 'ar'));
  const ol = el('ol', 'quiz-opts');
  ol.append(...q.opts.map((o) => {
    const li = el('li'), b = btn('quiz-opt', s.answer(o));
    b.dataset.n = o.n; b.lang = asmaLang(); b.dir = dirOf(b.lang); b.disabled = q.picked != null;
    if (q.picked != null) { b.classList.toggle('right', o.n === n); b.classList.toggle('wrong', o.n === q.picked && o.n !== n); }
    li.append(b);
    return li;
  }));
  const out = [bar, head, card, ol];
  if (q.picked != null) {
    const more = el('div', 'quiz-more'); more.append(s.back(x, 'ar'));
    const row = el('p', 'end-row'); row.append(btn('pill-btn primary quiz-next', t.nextQ));
    out.push(row, more);
  }
  return out;
}

study.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.matches('.study-close, .study-back')) return;
  const p = st.set && setState(st.set);
  if (b.dataset.set) { st.set = b.dataset.set; st.mode = 'cards'; st.flipped = false; st.quiz = null; }
  else if (b.dataset.mode) { st.mode = b.dataset.mode; st.quiz = null; st.flipped = false; }
  else if (b.classList.contains('flash')) { if (!b.dataset.dragged) st.flipped = !st.flipped; delete b.dataset.dragged; }
  else if (b.classList.contains('learn-yes') || b.classList.contains('learn-no')) return flyOut($('.flash', study), b.classList.contains('learn-yes'));
  else if (b.classList.contains('learn-undo')) { p.round = undo(p.round); st.flipped = false; keep(); }
  else if (b.classList.contains('opt-front')) { p.front = p.front === 'ar' ? 'mean' : 'ar'; st.flipped = false; keep(); }
  else if (b.classList.contains('opt-shuffle')) { p.shuffle = !p.shuffle; p.round = startRound(ids(st.set), p.shuffle); st.flipped = false; keep(); }
  else if (b.classList.contains('opt-restart') || b.classList.contains('end-restart')) { p.round = startRound(ids(st.set), p.shuffle); st.flipped = false; keep(); }
  else if (b.classList.contains('end-again')) { p.round = again(p.round); keep(); }
  else if (b.classList.contains('quiz-opt')) {
    const q = st.quiz; q.picked = Number(b.dataset.n);
    if (q.picked === q.list[q.i]) q.score++;
  }
  else if (b.classList.contains('quiz-next')) { Object.assign(st.quiz, { i: st.quiz.i + 1, picked: null, opts: null }); }
  else if (b.classList.contains('quiz-new')) st.quiz = null;
  else return;
  const flip = b.classList.contains('flash');
  if (flip) $('.flash', study).classList.toggle('flipped', st.flipped); // keep the same card so the turn animates
  else renderStudy();
  if (!flip && !b.isConnected) ($('.flash', study) || $('.quiz-opt:not(:disabled), .pill-btn', study) || $('.study-close'))?.focus({ preventScroll: true });
});
// swipe the card: right for "know", left for "still learning"
let drag = null;
study.addEventListener('pointerdown', (e) => {
  const card = e.target.closest('.flash');
  if (card) drag = { card, x: e.clientX, y: e.clientY, dx: 0 };
});
study.addEventListener('pointermove', (e) => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x;
  if (Math.abs(drag.dx) < 8 && !drag.moving) return;
  drag.moving = true;
  drag.card.style.transition = 'none';
  drag.card.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx / 22}deg)`;
  const toward = root.dir === 'rtl' ? -drag.dx : drag.dx; // positive: toward the "know" side
  drag.card.classList.toggle('to-know', toward > 60);
  drag.card.classList.toggle('to-learn', toward < -60);
});
const endDrag = () => {
  if (!drag) return;
  const { card, dx, moving } = drag;
  drag = null;
  if (!moving) return;
  card.dataset.dragged = '1'; // the click that follows is not a flip
  if (Math.abs(dx) > 100) return flyOut(card, (dx > 0) !== (root.dir === 'rtl'));
  card.style.transition = ''; card.style.transform = '';
  card.classList.remove('to-know', 'to-learn');
};
study.addEventListener('pointerup', endDrag);
study.addEventListener('pointercancel', endDrag);
function studyKey(e) {
  if (e.key === 'Escape') { if (st.set) { st.set = null; renderStudy(); } else closeStudy(); return; }
  const card = $('.flash', study);
  if (!card || e.target.closest('input')) return;
  if ((e.key === ' ' || e.key === 'Enter') && e.target.closest('button')) return; // the button handles it
  const rtl = root.dir === 'rtl';
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); st.flipped = !st.flipped; card.classList.toggle('flipped', st.flipped); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') flyOut(card, (e.key === 'ArrowRight') !== rtl);
  else if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('.learn-undo', study)?.click();
}

// ---- reading activity, like GitHub's contribution graph: verses read each day, the last 26 weeks ----
const days = ((x) => (isObj(x) ? x : {}))(load('lecturesJour', {}));
const seenToday = new Set(); // a verse counts once per day while the page stays open
function countVerse(s, v) {
  const key = dayKey(new Date());
  if (seenToday.has(`${key}:${s}:${v}`)) return;
  seenToday.add(`${key}:${s}:${v}`);
  days[key] = (Number(days[key]) || 0) + 1;
  save('lecturesJour', days);
}
function renderActivity() {
  const now = new Date(), cells = grid(days, now, 26);
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : lang, { weekday: 'short', day: 'numeric', month: 'long' });
  const box = el('div', 'activity-grid');
  box.setAttribute('role', 'img');
  const active = cells.filter((c) => c.n).length;
  box.setAttribute('aria-label', t.activitySum(active, streak(days, now)));
  box.append(...cells.map((c) => { const d = el('span', `day l${c.level}${c.future ? ' future' : ''}`); if (!c.future) d.title = t.activityDay(fmt.format(c.date), c.n); return d; }));
  const legend = el('p', 'activity-foot');
  const scale = el('span', 'activity-scale');
  scale.append(t.less, ...[0, 1, 2, 3, 4].map((l) => el('span', `day l${l}`)), t.more);
  legend.append(el('span', '', t.activitySum(active, streak(days, now))), scale);
  $('.activity').replaceChildren(Object.assign(el('h3', 'activity-title', t.activityTitle), { id: 'activity-title' }), box, legend);
}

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
    const was = pos && `${pos.s}:${pos.v}`;
    pos = { s: Number(li.dataset.s), v: Number(li.dataset.v), j: juzOpen };
    save('position', pos);
    if (was !== `${pos.s}:${pos.v}`) countVerse(pos.s, pos.v);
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
  renderActivity();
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
  if (!study.hidden) return studyKey(e);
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
