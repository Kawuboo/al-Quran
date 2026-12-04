// Interface words in the three languages. The Quran text and its translations never pass through here.
export const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const CREDITS = {
  fr: 'Texte, translittération et traductions : paquet <a href="https://github.com/risan/quran-json">quran-json</a> de Risan Bagja Pradana (CC BY-SA 4.0). Texte uthmani de <a href="https://quranenc.com">QuranEnc</a> ; translittération, traduction française de Muhammad Hamidullah et traduction anglaise Saheeh International via <a href="https://tanzil.net">Tanzil</a>. Classement La Mecque / Médine selon Tanzil. Polices Amiri, Amiri Quran et Marcellus (SIL Open Font License). Rendu 3D avec three.js (MIT).',
  en: 'Text, transliteration and translations: the <a href="https://github.com/risan/quran-json">quran-json</a> package by Risan Bagja Pradana (CC BY-SA 4.0). Uthmani text from <a href="https://quranenc.com">QuranEnc</a>; transliteration, French translation by Muhammad Hamidullah and English translation by Saheeh International via <a href="https://tanzil.net">Tanzil</a>. Meccan / Medinan classification per Tanzil. Amiri, Amiri Quran and Marcellus fonts (SIL Open Font License). 3D rendering with three.js (MIT).',
  ar: 'النص والنطق اللاتيني والترجمات: حزمة <a href="https://github.com/risan/quran-json">quran-json</a> لريسان باجا برادانا (CC BY-SA 4.0). النص العثماني من <a href="https://quranenc.com">QuranEnc</a>، والنطق اللاتيني والترجمة الفرنسية لمحمد حميد الله والترجمة الإنجليزية Saheeh International عن <a href="https://tanzil.net">Tanzil</a>. تصنيف المكي والمدني حسب Tanzil. خطوط Amiri وAmiri Quran وMarcellus (رخصة SIL المفتوحة). العرض ثلاثي الأبعاد بمكتبة three.js (MIT).',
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
    list: 'Sourates', search: 'Chercher une sourate', counter: (r) => `${r} / 114`, counterLabel: (r) => `Sourates, ${r} lues sur 114`, noMatch: 'Aucune sourate trouvée',
    note: 'Écrit normalement, le mot الله ne porte aucun point. Les 114 étoiles sont un choix artistique : une pour chacune des 114 sourates, placées dans l’ordre du mushaf.',
    credits: CREDITS.fr,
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
    list: 'Surahs', search: 'Search for a surah', counter: (r) => `${r} / 114`, counterLabel: (r) => `Surahs, ${r} of 114 read`, noMatch: 'No surah found',
    note: 'Written normally, the word الله carries no dots. The 114 stars are an artistic choice: one for each of the 114 surahs, placed in the order of the mushaf.',
    credits: CREDITS.en,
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
    list: 'السور', search: 'ابحث عن سورة', counter: (r) => `${arDigits(r)} / ${arDigits(114)}`, counterLabel: (r) => `السور، قُرئ منها ${arDigits(r)} من ${arDigits(114)}`, noMatch: 'لا توجد سورة بهذا الاسم',
    note: 'لا يحمل اسم «الله» أي نقاط في كتابته المعتادة. النجوم المئة والأربع عشرة اختيار فني: نجمة لكل سورة، مرتبة حسب ترتيب المصحف.',
    credits: CREDITS.ar,
    meaning: null, num: arDigits,
  },
};

// Loose matching for the search: case, accents, hyphens, apostrophes and Arabic vowel marks are ignored.
export const fold = (s) => String(s).toLowerCase().normalize('NFD')
  .replace(/[̀-ًͯ-ٰٟۖ-ۭـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[-'’ʿʾ`\s]/g, '');

// Does surah s match the query q? Number, transliteration, French/English meaning or Arabic name.
export function matches(s, q) {
  const f = fold(q);
  if (!f) return true;
  const digits = f.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  if (/^\d+$/.test(digits)) return String(s.n) === digits || String(s.n).startsWith(digits);
  return [s.translit, s.fr, s.en, s.name].some((x) => fold(x).includes(f));
}
