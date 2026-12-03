import '@fontsource/amiri/700.css';
import '@fontsource/marcellus/400.css';
import '@fontsource/amiri-quran/400.css';
import './style.css';
import { createSky } from './scene/sky.js';
import { hourNow, skyTint } from './time.js';
import surahs from './data/surahs.json';
import verses from './data/verses.json';

const $ = (s) => document.querySelector(s);
const canvas = $('#sky');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 4) <= 2;
const canHover = matchMedia('(hover: hover)').matches;
const wide = () => matchMedia('(min-width: 721px)').matches;
if (reduced) document.documentElement.classList.add('still');

const PLACE = { meccan: 'Révélée à La Mecque', medinan: 'Révélée à Médine' };
let sky = null;
let current = -1;

// ---- reading panel ----
const sheet = $('.sheet');
const label = $('.label');
function show(i) {
  current = i;
  const s = surahs[i];
  $('.sheet-num').textContent = `Sourate ${s.n}`;
  $('.sheet-ar').textContent = s.name;
  $('.sheet-tr').textContent = s.translit;
  $('.sheet-mean').textContent = s.fr;
  $('.sheet-verses').textContent = `${s.verses} versets`;
  $('.sheet-place').textContent = PLACE[s.type];
  const prev = surahs[i - 1], next = surahs[i + 1];
  $('.prev').disabled = !prev;
  $('.next').disabled = !next;
  $('.prev-name').textContent = prev ? prev.translit : '';
  $('.next-name').textContent = next ? next.translit : '';
  $('.prev').setAttribute('aria-label', prev ? `Sourate précédente : ${prev.translit}` : '');
  $('.next').setAttribute('aria-label', next ? `Sourate suivante : ${next.translit}` : '');
  const opening = sheet.hidden;
  sheet.hidden = false;
  sheet.scrollTop = 0;
  label.hidden = true;
  document.documentElement.classList.add('reading');
  renderVerses();
  sky?.select(i);
  if (opening) { slideName(wide() ? -sheet.offsetWidth / 2 : 0); $('.close').focus({ preventScroll: true }); }
}
function hide() {
  if (sheet.hidden) return;
  sheet.hidden = true;
  document.documentElement.classList.remove('reading');
  current = -1;
  sky?.select(-1);
  slideName(0);
}
$('.close').addEventListener('click', hide);
$('.prev').addEventListener('click', () => current > 0 && show(current - 1));
$('.next').addEventListener('click', () => current < 113 && show(current + 1));
addEventListener('keydown', (e) => {
  if (sheet.hidden) return;
  if (e.key === 'Escape') hide();
  if (e.key === 'ArrowLeft') $('.next').click();   // reading goes right to left: left = further on
  if (e.key === 'ArrowRight') $('.prev').click();
});
// phone: pull the panel down to close it
let pullY = null;
sheet.addEventListener('touchstart', (e) => { pullY = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
sheet.addEventListener('touchmove', (e) => { if (pullY !== null && e.touches[0].clientY - pullY > 90) { pullY = null; hide(); } }, { passive: true });

// ---- verses and reading modes ----
// verses[s][v] = [arabic, french, english, transliteration], shown exactly as stored.
const COL = { ar: 0, fr: 1, en: 2, tr: 3 };
const LANG = { ar: 'ar', fr: 'fr', en: 'en', tr: 'ar-Latn' };
const mode = { main: 'ar', sub: 'fr' };
try { Object.assign(mode, JSON.parse(localStorage.getItem('lecture'))); } catch {}
if (!(mode.main in COL)) mode.main = 'ar';
if (mode.sub && !(mode.sub in COL && mode.sub !== 'ar')) mode.sub = 'fr';
const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

function line(k, text) {
  const el = document.createElement('span');
  el.className = `t-${k}`;
  el.lang = LANG[k];
  if (k === 'ar') el.dir = 'rtl';
  el.textContent = text;
  return el;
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
  if (current < 0) return;
  const list = $('.verses'), bas = $('.basmala');
  const flow = mode.main === 'ar' && !mode.sub; // arabic alone flows like a page of the mushaf
  list.className = `verses m-${mode.main}${flow ? ' flow' : ''}`;
  list.lang = LANG[mode.main];
  list.dir = mode.main === 'ar' ? 'rtl' : 'ltr';
  list.replaceChildren(...verses[current].map((v, j) => verseNode('li', v, j + 1)));
  // Al-Fatiha's first verse is the basmala itself; At-Tawba has none.
  bas.replaceChildren(...(current === 0 || current === 8 ? [] : [verseNode('p', verses[0][0], 0)]));
  bas.className = `basmala m-${mode.main}`;
  for (const row of document.querySelectorAll('.modes-row')) {
    for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === mode[row.dataset.key]);
  }
  $('.modes-row.sub').hidden = mode.main !== 'ar';
}
for (const row of document.querySelectorAll('.modes-row')) {
  row.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    mode[row.dataset.key] = b.dataset.v;
    try { localStorage.setItem('lecture', JSON.stringify(mode)); } catch {}
    renderVerses();
  });
}

// move the Name aside so it stays visible next to the panel (desktop)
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
  label.innerHTML = '';
  label.append(`${s.n}  ${s.translit}`);
  const ar = document.createElement('span'); ar.className = 'ar'; ar.lang = 'ar'; ar.textContent = s.name;
  label.append(ar);
  label.style.left = `${p.x}px`;
  label.style.top = `${p.y}px`;
  label.hidden = false;
}
// The stars are close together on a phone, so a touch picks the nearest star in a generous radius;
// the arrows in the panel then step to its neighbours.
const reach = () => (canHover ? 26 : 44);
let down = null;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; if (!canHover) showLabel(sky.pick(e.offsetX, e.offsetY, reach())); });
canvas.addEventListener('pointermove', (e) => { if (sky && (canHover || down)) showLabel(sky.pick(e.offsetX, e.offsetY, reach())); });
canvas.addEventListener('pointerleave', () => sky && showLabel(-1));
canvas.addEventListener('pointercancel', () => { down = null; sky && showLabel(-1); });
canvas.addEventListener('pointerup', (e) => {
  if (!sky || !down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  down = null;
  const i = sky.pick(e.offsetX, e.offsetY, reach());
  if (!canHover) showLabel(-1);
  if (moved < 12 && i >= 0) show(i);
  else if (moved < 12 && !sheet.hidden) hide();
});
canvas.style.cursor = 'default';
canvas.addEventListener('pointermove', (e) => { if (sky) canvas.style.cursor = sky.pick(e.offsetX, e.offsetY, reach()) >= 0 ? 'pointer' : 'default'; });

// ---- start ----
createSky(canvas, { still: reduced, quality: weak ? 'low' : 'high' })
  .then((s) => {
    sky = s;
    canvas.classList.add('ready');
    const tint = () => sky.setTint(skyTint(hourNow(location.search)));
    tint();
    setInterval(tint, 60_000);
  })
  .catch((err) => {
    console.error(err);
    canvas.hidden = true;
    $('.fallback').hidden = false;
  });
