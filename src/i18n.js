// Interface words in the three languages. The Quran text and its translations never pass through here.
export const arDigits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

const CREDITS = {
  fr: 'Texte arabe uthmani et translittération : paquet <a href="https://github.com/risan/quran-json">quran-json</a> de Risan Bagja Pradana (CC BY-SA 4.0), d’après <a href="https://quranenc.com">QuranEnc.com</a> et <a href="https://tanzil.net">Tanzil</a>. Traductions et notes, reproduites sans modification depuis <a href="https://quranenc.com">QuranEnc.com</a> (téléchargées le 8 décembre 2026) : traduction française de Muhammad Hamidullah, version 1.0.2, révisée sous la supervision du Centre de traduction Rowwad ; traduction anglaise Saheeh International, Noor International Center, version 1.1.2 ; tafsir al-Muyassar (en arabe) ; traduction française de l’abrégé al-Mukhtasar, Centre Tafsir d’études coraniques, version 1.0.0. Récitation de Mishary Rashid Alafasy, diffusée depuis <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) pour un usage éducatif. Classement La Mecque / Médine selon Tanzil. Début des juz selon <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). Polices Amiri, Amiri Quran et Marcellus (SIL Open Font License). Rendu 3D avec three.js (MIT). Bibliothèque : <i>Le jardin des vertueux</i> et <i>Les 40 hadiths</i> de l’imam An-Nawawi, traduction de Rachid Maach (collection Découverte de l’islam, libre de droits) ; <i>40 hadiths qudsi</i> en français depuis <a href="https://www.hadithdujour.com">hadithdujour.com</a>, reproduits sans modification ; version anglaise du tafsir al-Muyassar : traduction automatique depuis l’arabe, non vérifiée par un savant ; version anglaise du <i>Jardin des vertueux</i> : traduction automatique depuis le français de Rachid Maach, non vérifiée par un savant ; textes arabes et traductions anglaises des 40 hadiths depuis <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (domaine public). Les 99 noms d’Allah : liste, noms arabes, phonétique et traduction anglaise de Jami at-Tirmidhi n° 3507 depuis <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (domaine public) ; traduction française, sens et explications en français et en arabe rédigés pour ce site, non vérifiées par un savant.',
  en: 'Uthmani Arabic text and transliteration: the <a href="https://github.com/risan/quran-json">quran-json</a> package by Risan Bagja Pradana (CC BY-SA 4.0), from <a href="https://quranenc.com">QuranEnc.com</a> and <a href="https://tanzil.net">Tanzil</a>. Translations and notes, reproduced unchanged from <a href="https://quranenc.com">QuranEnc.com</a> (downloaded 8 December 2026): French translation by Muhammad Hamidullah, version 1.0.2, revised under the supervision of the Rowwad Translation Center; English translation Saheeh International, Noor International Center, version 1.1.2; Tafsir al-Muyassar (in Arabic); French translation of al-Mukhtasar, Tafsir Center for Quranic Studies, version 1.0.0. Recitation by Mishary Rashid Alafasy, streamed from <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) for educational use. Meccan / Medinan classification per Tanzil. Juz boundaries from <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). Amiri, Amiri Quran and Marcellus fonts (SIL Open Font License). 3D rendering with three.js (MIT). Library: <i>Riyad as-Salihin</i> (French) and <i>The Forty Hadith</i> of Imam an-Nawawi, translated into French by Rachid Maach (Découverte de l’islam series, free of rights); <i>Forty Hadith Qudsi</i> in French from <a href="https://www.hadithdujour.com">hadithdujour.com</a>, reproduced unchanged; English text of Tafsir al-Muyassar: machine translation from the Arabic, not checked by a scholar. English text of <i>Riyad as-Salihin</i>: machine translation from Rachid Maach’s French, not checked by a scholar. Arabic texts and English translations of the forty hadith from <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (public domain). The 99 names of Allah: list, Arabic names, transliteration and English translation from Jami at-Tirmidhi no. 3507 via <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (public domain); French translation, and meanings and explanations in French and Arabic, written for this site, not checked by a scholar.',
  ar: 'النص العثماني والنطق اللاتيني: حزمة <a href="https://github.com/risan/quran-json">quran-json</a> لريسان باجا برادانا (CC BY-SA 4.0)، عن <a href="https://quranenc.com">QuranEnc.com</a> و<a href="https://tanzil.net">Tanzil</a>. الترجمات وحواشيها منقولة دون تعديل من <a href="https://quranenc.com">QuranEnc.com</a> (نُزّلت في ٨ ديسمبر ٢٠٢٦): الترجمة الفرنسية لمحمد حميد الله، الإصدار 1.0.2، بإشراف مركز رواد الترجمة؛ والترجمة الإنجليزية Saheeh International، مركز نور الدولي، الإصدار 1.1.2؛ والتفسير الميسر؛ والترجمة الفرنسية للمختصر في التفسير، مركز تفسير للدراسات القرآنية، الإصدار 1.0.0. تلاوة الشيخ مشاري راشد العفاسي من <a href="https://alquran.cloud">alquran.cloud</a> (Islamic Network) للاستخدام التعليمي. تصنيف المكي والمدني حسب Tanzil. بدايات الأجزاء من <a href="https://github.com/quran-center/quran-meta">quran-meta</a> (MIT). خطوط Amiri وAmiri Quran وMarcellus (رخصة SIL المفتوحة). العرض ثلاثي الأبعاد بمكتبة three.js (MIT). المكتبة: «رياض الصالحين» و«الأربعون النووية» للإمام النووي بترجمة رشيد معاش الفرنسية (سلسلة Découverte de l’islam، حقوقها حرة)؛ «الأحاديث القدسية الأربعون» بالفرنسية من <a href="https://www.hadithdujour.com">hadithdujour.com</a> دون تعديل؛ النسخة الإنجليزية من التفسير الميسر ترجمة آلية لم يراجعها عالم؛ النسخة الإنجليزية من «رياض الصالحين» ترجمة آلية عن الفرنسية لم يراجعها عالم؛ النصوص العربية والترجمات الإنجليزية للأربعينيتين من <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (ملكية عامة). أسماء الله الحسنى: القائمة والأسماء العربية والنطق اللاتيني والترجمة الإنجليزية من جامع الترمذي رقم ٣٥٠٧ عن <a href="https://github.com/fawazahmed0/hadith-api">hadith-api</a> (ملكية عامة)؛ الترجمة الفرنسية والمعاني والشروح بالعربية والفرنسية كُتبت لهذا الموقع ولم يراجعها عالم.',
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
    verseHint: 'Touchez un verset pour lire son explication (tafsir) et les notes du traducteur',
    notes: 'Notes du traducteur', tafsirFr: 'Tafsir al-Mukhtasar · en français', tafsirAr: 'Tafsir al-Muyassar · en arabe', tafsirEn: 'Tafsir al-Muyassar · traduction automatique en anglais, non vérifiée par un savant', noEnTafsir: 'aucun tafsir en anglais n’est publié par QuranEnc', tafsirLoading: 'Chargement du tafsir…', tafsirError: 'Le tafsir n’a pas pu être chargé.',
    listen: 'Écouter · Mishary Alafasy', pause: 'Pause', audioError: 'La récitation n’a pas pu être chargée',
    booksTab: 'Livres', backBooks: 'Livres', backChapters: 'Chapitres', bookLoading: 'Chargement…', bookError: 'Le livre n’a pas pu être chargé. Touchez pour réessayer.',
    books: { qudsi: ['40 hadiths qudsi', 'Traduction française : hadithdujour.com'], nawawi: ['Les 40 hadiths de l’imam An-Nawawi', 'Traduction de Rachid Maach'], jardins: ['Le jardin des vertueux', 'Riyâd As-Sâlihîn · imam An-Nawawi · traduction de Rachid Maach'] },
    hadith: (n) => `Hadith ${n}`, chapter: (n) => `Chapitre ${n}`, nChapters: (n, h) => `${n} chapitres · ${h} hadiths`, nHadiths: (n) => `${n} hadiths`,
    searchChapter: 'Chercher un chapitre', bookNotes: 'Notes', frOnly: '',
    asmaTab: '99 noms', asmaSearch: 'Chercher un nom', asmaNone: 'Aucun nom trouvé', asmaOther: { fr: (s) => `En français : ${s}`, en: (s) => `En anglais : ${s}` },
    asmaHadith: '« Allah a quatre-vingt-dix-neuf noms, cent moins un : quiconque les dénombre entrera au Paradis. » (al-Bukhari 2736, Muslim 2677). Touchez un nom pour lire sa signification.',
    asmaSource: 'Liste, nom arabe, phonétique et traduction anglaise : Jami at-Tirmidhi n° 3507, la liste la plus répandue ; plusieurs savants, dont Ibn Hajar, estiment qu’elle a été ajoutée au hadith par un transmetteur. Traduction française, sens et explications en français et en arabe rédigés pour ce site d’après les commentaires classiques des noms, non vérifiées par un savant.',
    activityTitle: 'Lecture des 6 derniers mois', activityDay: (d, n) => `${d} : ${n ? `${n} verset${n > 1 ? 's' : ''} lu${n > 1 ? 's' : ''}` : 'aucune lecture'}`,
    activitySum: (d, s) => `${d} jour${d > 1 ? 's' : ''} de lecture · série : ${s} jour${s > 1 ? 's' : ''}`, less: 'Moins', more: 'Plus',
    studyOpen: 'Apprendre', sets: 'Séries', setAsma: 'Les 99 noms d’Allah', setAsmaSub: '99 cartes · arabe, phonétique, traduction et signification',
    setProgress: (d, n) => d ? `Tour en cours : ${d} / ${n} cartes` : `${n} cartes à découvrir`,
    studyIntro: 'Choisissez une série. Retournez chaque carte, puis classez-la : « Je sais » ou « Encore à apprendre ». Vous recommencez ensuite avec celles qui restent, jusqu’à toutes les savoir.',
    cards: 'Cartes', quiz: 'Quiz', step: (i, n) => `${i} / ${n}`, flipHint: 'Touchez la carte pour la retourner',
    know: 'Je sais', stillLearning: 'Encore à apprendre', undo: 'Annuler la dernière carte',
    frontIs: (s) => `Recto : ${s}`, frontAr: 'arabe', frontMean: 'traduction', shuffle: 'Mélanger', restart: 'Recommencer',
    keys: 'Espace : retourner · → je sais · ← encore à apprendre · Ctrl+Z : annuler',
    endAll: 'Bravo ! Vous savez toutes les cartes.', endSome: 'Bien joué, la série est terminée.', endCounts: (k, l) => `${k} je sais · ${l} encore à apprendre`,
    continueWith: (n) => `Continuer avec les ${n} cartes à revoir`, restartAll: (n) => `Recommencer les ${n} cartes`,
    question: 'Que signifie ce nom ?', nextQ: 'Suivant', score: (s, n) => `Score : ${s} sur ${n}`, newQuiz: 'Nouveau quiz',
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
    verseHint: 'Touch a verse to read its tafsir and the translator’s notes',
    notes: 'Translator’s notes', tafsirFr: 'Tafsir al-Mukhtasar · in French', tafsirAr: 'Tafsir al-Muyassar · in Arabic', tafsirEn: 'Tafsir al-Muyassar · machine translation from the Arabic, not checked by a scholar', noEnTafsir: 'QuranEnc publishes no English tafsir', tafsirLoading: 'Loading the tafsir…', tafsirError: 'The tafsir could not be loaded.',
    listen: 'Listen · Mishary Alafasy', pause: 'Pause', audioError: 'The recitation could not be loaded',
    booksTab: 'Books', backBooks: 'Books', backChapters: 'Chapters', bookLoading: 'Loading…', bookError: 'The book could not be loaded. Touch to try again.',
    books: { qudsi: ['Forty Hadith Qudsi', 'Arabic with English translation'], nawawi: ['The Forty Hadith of Imam an-Nawawi', 'Arabic with English translation'], jardins: ['Riyad as-Salihin', 'The Gardens of the Righteous · Imam an-Nawawi · machine translation'] },
    hadith: (n) => `Hadith ${n}`, chapter: (n) => `Chapter ${n}`, nChapters: (n, h) => `${n} chapters · ${h} hadiths`, nHadiths: (n) => `${n} hadiths`,
    searchChapter: 'Search a chapter', bookNotes: 'Notes', frOnly: 'Machine translation into English from the French translation by Rachid Maach. It has not been checked by a scholar: for study, rely on a published translation.',
    asmaTab: '99 Names', asmaSearch: 'Search a name', asmaNone: 'No name found', asmaOther: { fr: (s) => `In French: ${s}`, en: (s) => `In English: ${s}` },
    asmaHadith: '“Allah has ninety-nine names, one hundred less one; whoever counts them will enter Paradise.” (al-Bukhari 2736, Muslim 2677). Touch a name to read its meaning.',
    asmaSource: 'List, Arabic names, transliteration and English translation: Jami at-Tirmidhi no. 3507, the most widely known list; several scholars, Ibn Hajar among them, consider that a narrator added it to the hadith. French translation, and meanings and explanations in French and Arabic, written for this site from the classical commentaries on the names, not checked by a scholar.',
    activityTitle: 'Reading over the last 6 months', activityDay: (d, n) => `${d}: ${n ? `${n} verse${n > 1 ? 's' : ''} read` : 'no reading'}`,
    activitySum: (d, s) => `${d} reading day${d === 1 ? '' : 's'} · streak: ${s} day${s === 1 ? '' : 's'}`, less: 'Less', more: 'More',
    studyOpen: 'Learn', sets: 'Sets', setAsma: 'The 99 Names of Allah', setAsmaSub: '99 cards · Arabic, transliteration, translation and meaning',
    setProgress: (d, n) => d ? `Round in progress: ${d} / ${n} cards` : `${n} cards to discover`,
    studyIntro: 'Choose a set. Flip each card, then sort it: “I know it” or “Still learning”. Then go round again with the ones left, until you know them all.',
    cards: 'Cards', quiz: 'Quiz', step: (i, n) => `${i} / ${n}`, flipHint: 'Touch the card to flip it',
    know: 'I know it', stillLearning: 'Still learning', undo: 'Undo the last card',
    frontIs: (s) => `Front: ${s}`, frontAr: 'Arabic', frontMean: 'translation', shuffle: 'Shuffle', restart: 'Start over',
    keys: 'Space: flip · → I know it · ← still learning · Ctrl+Z: undo',
    endAll: 'Well done! You know every card.', endSome: 'Nice work, the round is over.', endCounts: (k, l) => `${k} known · ${l} still learning`,
    continueWith: (n) => `Keep going with the ${n} cards to review`, restartAll: (n) => `Restart all ${n} cards`,
    question: 'What does this name mean?', nextQ: 'Next', score: (s, n) => `Score: ${s} of ${n}`, newQuiz: 'New quiz',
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
    verseHint: 'المس آية لتقرأ تفسيرها وحواشي الترجمة',
    notes: 'حواشي الترجمة', tafsirFr: 'المختصر في التفسير · بالفرنسية', tafsirAr: 'التفسير الميسر', tafsirEn: 'التفسير الميسر · ترجمة آلية إلى الإنجليزية لم يراجعها عالم', noEnTafsir: 'لا ينشر QuranEnc تفسيرًا بالإنجليزية', tafsirLoading: 'جارٍ تحميل التفسير…', tafsirError: 'تعذّر تحميل التفسير.',
    listen: 'استمع · مشاري العفاسي', pause: 'إيقاف مؤقت', audioError: 'تعذّر تحميل التلاوة',
    booksTab: 'الكتب', backBooks: 'الكتب', backChapters: 'الأبواب', bookLoading: 'جارٍ التحميل…', bookError: 'تعذّر تحميل الكتاب. المس لإعادة المحاولة.',
    books: { qudsi: ['الأحاديث القدسية الأربعون', 'النص العربي'], nawawi: ['الأربعون النووية', 'للإمام النووي'], jardins: ['رياض الصالحين', 'للإمام النووي · بالفرنسية'] },
    hadith: (n) => `الحديث ${arDigits(n)}`, chapter: (n) => `الباب ${arDigits(n)}`, nChapters: (n, h) => `${arDigits(n)} بابًا · ${arDigits(h)} حديثًا`, nHadiths: (n) => `${arDigits(n)} حديثًا`,
    searchChapter: 'ابحث عن باب', bookNotes: 'حواشٍ', frOnly: 'النص العربي لهذا الكتاب غير متوفر هنا بعد، فيُعرض بترجمة رشيد معاش الفرنسية.',
    asmaTab: 'الأسماء الحسنى', asmaSearch: 'ابحث عن اسم', asmaNone: 'لا يوجد اسم بهذا البحث', asmaOther: { fr: (s) => `بالفرنسية: ${s}`, en: (s) => `بالإنجليزية: ${s}` },
    asmaHadith: '«إنّ لله تسعةً وتسعين اسمًا، مائةً إلا واحدًا، من أحصاها دخل الجنة» (البخاري ٢٧٣٦، مسلم ٢٦٧٧). المس اسمًا لتقرأ معناه.',
    asmaSource: 'القائمة والأسماء بالعربية والنطق اللاتيني والترجمة الإنجليزية: جامع الترمذي رقم ٣٥٠٧، وهي القائمة الأشهر؛ ويرى عدد من العلماء، منهم ابن حجر، أنها مدرجة في الحديث من كلام أحد الرواة. الترجمة الفرنسية والمعاني والشروح بالعربية والفرنسية كُتبت لهذا الموقع اعتمادًا على شروح الأسماء المعروفة، ولم يراجعها عالم.',
    activityTitle: 'القراءة في الأشهر الستة الأخيرة', activityDay: (d, n) => `${d}: ${n ? `قُرئت ${arDigits(n)} آية` : 'لا قراءة'}`,
    activitySum: (d, s) => `أيام القراءة: ${arDigits(d)} · أيام متتالية: ${arDigits(s)}`, less: 'أقل', more: 'أكثر',
    studyOpen: 'التعلّم', sets: 'المجموعات', setAsma: 'أسماء الله الحسنى', setAsmaSub: '٩٩ بطاقة · الاسم والنطق والمعنى والشرح',
    setProgress: (d, n) => d ? `الجولة الحالية: ${arDigits(d)} / ${arDigits(n)} بطاقة` : `${arDigits(n)} بطاقة للاكتشاف`,
    studyIntro: 'اختر مجموعة. اقلب كل بطاقة ثم صنّفها: «أعرفه» أو «ما زلت أتعلّمه». ثم أعد الجولة بما بقي حتى تعرفها كلها.',
    cards: 'البطاقات', quiz: 'اختبار', step: (i, n) => `${arDigits(i)} / ${arDigits(n)}`, flipHint: 'المس البطاقة لتقلبها',
    know: 'أعرفه', stillLearning: 'ما زلت أتعلّمه', undo: 'تراجع عن آخر بطاقة',
    frontIs: (s) => `الوجه: ${s}`, frontAr: 'الاسم', frontMean: 'المعنى', shuffle: 'خلط', restart: 'البدء من جديد',
    keys: 'المسافة: قلب · ← أعرفه · → ما زلت أتعلّمه · Ctrl+Z: تراجع',
    endAll: 'أحسنت! تعرف كل البطاقات.', endSome: 'أحسنت، انتهت الجولة.', endCounts: (k, l) => `${arDigits(k)} أعرفها · ${arDigits(l)} ما زلت أتعلّمها`,
    continueWith: (n) => `تابع مع ${arDigits(n)} بطاقة للمراجعة`, restartAll: (n) => `أعد كل البطاقات (${arDigits(n)})`,
    question: 'ما معنى هذا الاسم؟', nextQ: 'التالي', score: (s, n) => `النتيجة: ${arDigits(s)} من ${arDigits(n)}`, newQuiz: 'اختبار جديد',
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
