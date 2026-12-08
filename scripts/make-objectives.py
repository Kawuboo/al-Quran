# Reads the 114 al-Mukhtasar pages saved from QuranEnc (french_mokhtasar) and keeps, for each surah,
# the "objectives of the surah" box exactly as shown there: the Arabic line and its French translation.
# Usage: python3 -I scripts/make-objectives.py <folder with fr-1.html .. fr-114.html> src/data/objectives.json
import html, json, re, sys
folder, out = sys.argv[1], sys.argv[2]
text = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()  # as a browser renders it
rows = []
for n in range(1, 115):
    page = open(f'{folder}/fr-{n}.html', encoding='utf8').read()
    box = page[page.index('objectifs de la sourate'):]
    box = box[:box.index('note_mokhtasar')]
    ar = re.search(r'<div class="rtl text-info">(.*?)</div>', box, re.S)
    fr = re.search(r'<div class="aligner">\s*<span>(.*?)</span>', box, re.S)
    rows.append({'ar': text(ar.group(1)) if ar else '', 'fr': text(fr.group(1)) if fr else ''})
    if not rows[-1]['ar'] or not rows[-1]['fr']:
        raise SystemExit(f'objectives missing for surah {n}')
json.dump(rows, open(out, 'w', encoding='utf8'), ensure_ascii=False)
print('ok', len(rows))
