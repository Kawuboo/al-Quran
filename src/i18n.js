// Interface words in the three languages. The Quran text and its translations never pass through here.
export const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const CREDITS = {
  fr: 'Texte arabe uthmani et translittération : paquet <a href="https://github.com/risan/quran-json">quran-json</a> de Risan Bagja Pradana (CC BY-SA 4.0), d’après <a href="https://quranenc.com">QuranEnc.com</a> et <a href="https://tanzil.net">Tanzil</a>. Traductions et notes, reproduites sans modification depuis <a href="https://quranenc.com">QuranEnc.com</a> (téléchargées le 8 décembre 2026) : traduction française de Muhammad Hamidullah, version 1.0.2, révisée sous la supervision du Centre de traduction Rowwad ; traduction anglaise Saheeh International, Noor International Center, version 1.1.2 ; tafsir al-Muyassar (en arabe) ; traduction française de l’abrégé al-Mukhtasar, Centre Tafsir d’études coraniques, version 1.0.0, d’où viennent aussi les objectifs de chaque sourate. Récitation de Mishary Rashid Alafasy, diffusée depuis <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) pour un usage éducatif. Classement La Mecque / Médine selon Tanzil. Début des juz selon <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). Polices Amiri, Amiri Quran et Marcellus (SIL Open Font License). Rendu 3D avec three.js (MIT).',
  en: 'Uthmani Arabic text and transliteration: the <a href="https://github.com/risan/quran-json">quran-json</a> package by Risan Bagja Pradana (CC BY-SA 4.0), from <a href="https://quranenc.com">QuranEnc.com</a> and <a href="https://tanzil.net">Tanzil</a>. Translations and notes, reproduced unchanged from <a href="https://quranenc.com">QuranEnc.com</a> (downloaded 8 December 2026): French translation by Muhammad Hamidullah, version 1.0.2, revised under the supervision of the Rowwad Translation Center; English translation Saheeh International, Noor International Center, version 1.1.2; Tafsir al-Muyassar (in Arabic); French translation of al-Mukhtasar, Tafsir Center for Quranic Studies, version 1.0.0, which also gives each surah’s aims. Recitation by Mishary Rashid Alafasy, streamed from <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) for educational use. Meccan / Medinan classification per Tanzil. Juz boundaries from <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). Amiri, Amiri Quran and Marcellus fonts (SIL Open Font License). 3D rendering with three.js (MIT).',
  ar: 'النص العثماني والنطق اللاتيني: حزمة <a href="https://github.com/risan/quran-json">quran-json</a> لريسان باجا برادانا (CC BY-SA 4.0)، عن <a href="https://quranenc.com">QuranEnc.com</a> و<a href="https://tanzil.net">Tanzil</a>. الترجمات وحواشيها منقولة دون تعديل من <a href="https://quranenc.com">QuranEnc.com</a> (نُزّلت في ٨ ديسمبر ٢٠٢٦): الترجمة الفرنسية لمحمد حميد الله، الإصدار 1.0.2، بإشراف مركز رواد الترجمة؛ والترجمة الإنجليزية Saheeh International، مركز نور الدولي، الإصدار 1.1.2؛ والتفسير الميسر؛ والترجمة الفرنسية للمختصر في التفسير، مركز تفسير للدراسات القرآنية، الإصدار 1.0.0، ومنه مقاصد السور. تلاوة الشيخ مشاري راشد العفاسي من <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) للاستخدام التعليمي. تصنيف المكي والمدني حسب Tanzil. بدايات الأجزاء من <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). خطوط Amiri وAmiri Quran وMarcellus (رخصة SIL المفتوحة). العرض ثلاثي الأبعاد بمكتبة three.js (MIT).',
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
    aims: 'Objectifs de la sourate',
    verseHint: 'Touchez un verset pour lire son explication (tafsir) et les notes du traducteur',
    notes: 'Notes du traducteur', tafsirFr: 'Tafsir al-Mukhtasar · en français', tafsirAr: 'Tafsir al-Muyassar · en arabe', noEnTafsir: 'aucun tafsir en anglais n’est publié par QuranEnc', tafsirLoading: 'Chargement du tafsir…', tafsirError: 'Le tafsir n’a pas pu être chargé.',
    listen: 'Écouter · Mishary Alafasy', pause: 'Pause', audioError: 'La récitation n’a pas pu être chargée',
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
    aims: 'Aims of the surah · in Arabic',
    verseHint: 'Touch a verse to read its tafsir and the translator’s notes',
    notes: 'Translator’s notes', tafsirFr: 'Tafsir al-Mukhtasar · in French', tafsirAr: 'Tafsir al-Muyassar · in Arabic', noEnTafsir: 'QuranEnc publishes no English tafsir', tafsirLoading: 'Loading the tafsir…', tafsirError: 'The tafsir could not be loaded.',
    listen: 'Listen · Mishary Alafasy', pause: 'Pause', audioError: 'The recitation could not be loaded',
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
    aims: 'من مقاصد السورة',
    verseHint: 'المس آية لتقرأ تفسيرها وحواشي الترجمة',
    notes: 'حواشي الترجمة', tafsirFr: 'المختصر في التفسير · بالفرنسية', tafsirAr: 'التفسير الميسر', noEnTafsir: 'لا ينشر QuranEnc تفسيرًا بالإنجليزية', tafsirLoading: 'جارٍ تحميل التفسير…', tafsirError: 'تعذّر تحميل التفسير.',
    listen: 'استمع · مشاري العفاسي', pause: 'إيقاف مؤقت', audioError: 'تعذّر تحميل التلاوة',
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
