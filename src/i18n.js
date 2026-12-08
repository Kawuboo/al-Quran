// Interface words in the three languages. The Quran text and its translations never pass through here.
export const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const CREDITS = {
  fr: 'Texte, translittération et traductions : paquet <a href="https://github.com/risan/quran-json">quran-json</a> de Risan Bagja Pradana (CC BY-SA 4.0). Texte uthmani de <a href="https://quranenc.com">QuranEnc</a> ; translittération, traduction française de Muhammad Hamidullah et traduction anglaise Saheeh International via <a href="https://tanzil.net">Tanzil</a>. Classement La Mecque / Médine selon Tanzil. Polices Amiri, Amiri Quran et Marcellus (SIL Open Font License). Rendu 3D avec three.js (MIT). Début des juz selon <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT).',
  en: 'Text, transliteration and translations: the <a href="https://github.com/risan/quran-json">quran-json</a> package by Risan Bagja Pradana (CC BY-SA 4.0). Uthmani text from <a href="https://quranenc.com">QuranEnc</a>; transliteration, French translation by Muhammad Hamidullah and English translation by Saheeh International via <a href="https://tanzil.net">Tanzil</a>. Meccan / Medinan classification per Tanzil. Amiri, Amiri Quran and Marcellus fonts (SIL Open Font License). 3D rendering with three.js (MIT). Juz boundaries from <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT).',
  ar: 'النص والنطق اللاتيني والترجمات: حزمة <a href="https://github.com/risan/quran-json">quran-json</a> لريسان باجا برادانا (CC BY-SA 4.0). النص العثماني من <a href="https://quranenc.com">QuranEnc</a>، والنطق اللاتيني والترجمة الفرنسية لمحمد حميد الله والترجمة الإنجليزية Saheeh International عن <a href="https://tanzil.net">Tanzil</a>. تصنيف المكي والمدني حسب Tanzil. خطوط Amiri وAmiri Quran وMarcellus (رخصة SIL المفتوحة). العرض ثلاثي الأبعاد بمكتبة three.js (MIT). بدايات الأجزاء من <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT).',
};

export const T = {
  fr: {
    sound: 'Ambiance de nuit',
    hint: 'Touchez une étoile pour découvrir une sourate · zoomez pour lire les noms',
    fallback: 'Votre navigateur ne peut pas afficher le ciel en 3D. Ouvrez la liste des sourates en bas de l’écran.',
    surah: (n) => `Sourate ${n}`,
    verses: (n) => `${n} versets`,
    meccan: 'Révélée à La Mecque', medinan: 'Révélée à Médine',
    modes: { ar: 'Arabe', fr: 'Français', en: 'Anglais', tr: 'Phonétique' },
    under: 'Sous l’arabe', none: 'Rien', modesLabel: 'Mode de lecture',
    close: 'Fermer', prev: (s) => `Sourate précédente : ${s}`, next: (s) => `Sourate suivante : ${s}`, around: 'Sourates voisines',
    markRead: 'Marquer comme lue', isRead: 'Lue', unmark: 'Lue · annuler',
    list: 'Sourates', search: 'Chercher une sourate ou un mot', counter: (r) => `${r} / 114`, counterLabel: (r) => `Sourates, ${r} lues sur 114`, noMatch: 'Aucune sourate trouvée',
    note: 'Écrit normalement, le mot الله ne porte aucun point. Les 114 étoiles sont un choix artistique : une pour chacune des 114 sourates, placées dans l’ordre du mushaf.',
    credits: CREDITS.fr,
    resume: (name, v) => `Continuer · ${name}, verset ${v}`,
    tabs: 'Affichage de la liste', juzTab: 'Juz', juz: (n) => `Juz ${n}`, juzCounter: (r) => `${r} / 30`,
    juzMark: (n) => `Juz ${n} lu`, at: (name, v) => `${name} ${v}`, range: (a, b) => `${a} → ${b}`,
    planStart: 'Commencer un plan : un juz par jour pendant 30 jours', planDay: (d, j) => `Plan de lecture · jour ${d} sur 30 · aujourd’hui le juz ${j}`, planStop: 'Arrêter le plan', today: 'Aujourd’hui',
    inVerses: 'Dans les versets', found: (n, shown) => n > shown ? `${n} versets, les ${shown} premiers affichés` : `${n} verset${n > 1 ? 's' : ''}`,
    ref: (name, s, v) => `${name} · ${s}:${v}`,
    meaning: 'fr', num: String,
  },
  en: {
    sound: 'Night ambience',
    hint: 'Touch a star to discover a surah · zoom in to read the names',
    fallback: 'Your browser cannot show the 3D sky. Open the list of surahs at the bottom of the screen.',
    surah: (n) => `Surah ${n}`,
    verses: (n) => `${n} verses`,
    meccan: 'Revealed in Mecca', medinan: 'Revealed in Medina',
    modes: { ar: 'Arabic', fr: 'French', en: 'English', tr: 'Transliteration' },
    under: 'Under the Arabic', none: 'Nothing', modesLabel: 'Reading mode',
    close: 'Close', prev: (s) => `Previous surah: ${s}`, next: (s) => `Next surah: ${s}`, around: 'Neighbouring surahs',
    markRead: 'Mark as read', isRead: 'Read', unmark: 'Read · undo',
    list: 'Surahs', search: 'Search a surah or a word', counter: (r) => `${r} / 114`, counterLabel: (r) => `Surahs, ${r} of 114 read`, noMatch: 'No surah found',
    note: 'Written normally, the word الله carries no dots. The 114 stars are an artistic choice: one for each of the 114 surahs, placed in the order of the mushaf.',
    credits: CREDITS.en,
    resume: (name, v) => `Continue · ${name}, verse ${v}`,
    tabs: 'List view', juzTab: 'Juz', juz: (n) => `Juz ${n}`, juzCounter: (r) => `${r} / 30`,
    juzMark: (n) => `Juz ${n} read`, at: (name, v) => `${name} ${v}`, range: (a, b) => `${a} → ${b}`,
    planStart: 'Start a plan: one juz a day for 30 days', planDay: (d, j) => `Reading plan · day ${d} of 30 · today juz ${j}`, planStop: 'Stop the plan', today: 'Today',
    inVerses: 'In the verses', found: (n, shown) => n > shown ? `${n} verses, first ${shown} shown` : `${n} verse${n > 1 ? 's' : ''}`,
    ref: (name, s, v) => `${name} · ${s}:${v}`,
    meaning: 'en', num: String,
  },
  ar: {
    sound: 'أجواء الليل',
    hint: 'المس نجمة لتكتشف سورة · كبّر لترى الأسماء',
    fallback: 'لا يستطيع متصفحك عرض السماء ثلاثية الأبعاد. افتح قائمة السور أسفل الشاشة.',
    surah: (n) => `السورة ${arDigits(n)}`,
    verses: (n) => `عدد الآيات: ${arDigits(n)}`,
    meccan: 'مكية', medinan: 'مدنية',
    modes: { ar: 'العربية', fr: 'الفرنسية', en: 'الإنجليزية', tr: 'النطق اللاتيني' },
    under: 'تحت النص العربي', none: 'لا شيء', modesLabel: 'طريقة القراءة',
    close: 'إغلاق', prev: (s) => `السورة السابقة: ${s}`, next: (s) => `السورة التالية: ${s}`, around: 'السور المجاورة',
    markRead: 'تحديد كمقروءة', isRead: 'مقروءة', unmark: 'مقروءة · إلغاء',
    list: 'السور', search: 'ابحث عن سورة أو كلمة', counter: (r) => `${arDigits(r)} / ${arDigits(114)}`, counterLabel: (r) => `السور، قُرئ منها ${arDigits(r)} من ${arDigits(114)}`, noMatch: 'لا توجد سورة بهذا الاسم',
    note: 'لا يحمل اسم «الله» أي نقاط في كتابته المعتادة. النجوم المئة والأربع عشرة اختيار فني: نجمة لكل سورة، مرتبة حسب ترتيب المصحف.',
    credits: CREDITS.ar,
    resume: (name, v) => `متابعة · ${name}، الآية ${arDigits(v)}`,
    tabs: 'طريقة عرض القائمة', juzTab: 'الأجزاء', juz: (n) => `الجزء ${arDigits(n)}`, juzCounter: (r) => `${arDigits(r)} / ${arDigits(30)}`,
    juzMark: (n) => `قُرئ الجزء ${arDigits(n)}`, at: (name, v) => `${name} ${arDigits(v)}`, range: (a, b) => `${a} ← ${b}`,
    planStart: 'ابدأ خطة: جزء كل يوم لمدة ٣٠ يومًا', planDay: (d, j) => `خطة القراءة · اليوم ${arDigits(d)} من ${arDigits(30)} · جزء اليوم ${arDigits(j)}`, planStop: 'إيقاف الخطة', today: 'اليوم',
    inVerses: 'في الآيات', found: (n, shown) => n > shown ? `${arDigits(n)} آية، تُعرض أول ${arDigits(shown)}` : `عدد الآيات: ${arDigits(n)}`,
    ref: (name, s, v) => `${name} · ${arDigits(s)}:${arDigits(v)}`,
    meaning: null, num: arDigits,
  },
};

// Loose matching for the search: case, accents, hyphens, apostrophes and Arabic vowel marks are ignored.
export const fold = (s) => String(s).toLowerCase().normalize('NFD')
  .replace(/[̀-ًͯ-ٰٟۖ-ۭـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[\p{P}ʿʾ`\s]/gu, ''); // punctuation and spaces too, so a phrase matches whatever the translation's commas

// Does surah s match the query q? Number, transliteration, French/English meaning or Arabic name.
export function matches(s, q) {
  const f = fold(q);
  if (!f) return true;
  const digits = f.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  if (/^\d+$/.test(digits)) return String(s.n) === digits || String(s.n).startsWith(digits);
  return [s.translit, s.fr, s.en, s.name].some((x) => fold(x).includes(f));
}

// Verses whose Arabic, French or English text contains the query (3 letters or more), in mushaf order.
// hits: { s, v, col } with 0-based surah and verse, and the column that matched.
let index = null;
export function findVerses(verses, q, max = 30) {
  const f = fold(q);
  if (f.length < 3) return { total: 0, hits: [] };
  index ??= verses.flatMap((vs, s) => vs.map((v, j) => ({ s, v: j, keys: [v[0], v[1], v[2]].map(fold) })));
  const hits = [];
  let total = 0;
  for (const e of index) {
    const col = e.keys.findIndex((k) => k.includes(f));
    if (col < 0) continue;
    if (total++ < max) hits.push({ s: e.s, v: e.v, col });
  }
  return { total, hits };
}
