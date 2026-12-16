// Walks through every feature on a phone and a desktop, in the three languages, and reports any page error
// or Content Security Policy violation. Start the built site first: npm run build && npm run preview, then npm run smoke.
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');

  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  let problems = 0;
  for (const [name, opts] of [['phone', { ...devices['iPhone 13'] }], ['desktop', { viewport: { width: 1440, height: 900 } }]]) for (const lang of ['fr', 'en', 'ar']) {
    const page = await browser.newPage(opts);
    const say = (m) => { problems++; console.log(name, lang, m); };
    page.on('pageerror', (e) => say('pageerror: ' + e.message));
    page.on('console', (m) => m.type() === 'error' && !/islamic\.network|ERR_|Failed to load resource/.test(m.text()) && say('console: ' + m.text()));
    await page.addInitScript((l) => { localStorage.setItem('langue', JSON.stringify(l)); document.addEventListener('securitypolicyviolation', (e) => console.error('CSP', e.violatedDirective, e.blockedURI)); }, lang);
    await page.goto('http://localhost:4173/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2500);
    const step = async (label, fn) => { try { await fn(); } catch (e) { say(`${label}: ${e.message.split('\n')[0]}`); } };
    await step('open list', () => page.click('.open-list'));
    await step('search', async () => { await page.fill('.search', 'misericord'); await page.waitForTimeout(200); await page.fill('.search', ''); });
    await step('open surah', () => page.click('.surahs button[data-i="1"]'));
    await step('verse tafsir', async () => { await page.click('.verses li[data-v="2"]'); await page.waitForSelector('.extra'); });
    await step('modes', async () => { for (const v of ['fr', 'en', 'tr', 'ar']) await page.click(`.modes-row[data-key=main] button[data-v="${v}"]`); });
    await step('next/prev', async () => { await page.click('.sheet .next'); await page.click('.sheet .prev'); });
    await step('listen', async () => { await page.click('.listen'); await page.waitForTimeout(300); await page.click('.listen'); });
    await step('mark read', () => page.click('.read-toggle'));
    await step('close sheet', () => page.click('.sheet .close'));
    await step('juz', async () => { await page.click('.open-list'); await page.click('.tabs [data-view=juz]'); await page.click('.plan-start'); await page.click('.juz-open[data-k="0"]'); await page.click('.sheet .next'); await page.click('.sheet .close'); });
    await step('books', async () => { await page.click('.open-list'); await page.click('.tabs [data-view=books]'); await page.click('.book-open[data-id=jardins]'); await page.waitForSelector('.chapter-open'); await page.click('.chapter-open[data-ch="1"]'); await page.waitForSelector('.hadiths li'); await page.click('.book-back'); await page.click('.book-back'); await page.click('.book-open[data-id=nawawi]'); await page.waitForSelector('.hadiths li'); await page.click('.book-back'); });
    await step('names', async () => { await page.click('.tabs [data-view=asma]'); await page.click('.asma-open[data-n="3"]'); await page.fill('.asma-search', '99'); });
    await step('language switch', async () => { await page.click('.list .close'); for (const l of ['en', 'ar', lang]) await page.click(`.langs [data-lang=${l}]`); });
    await step('resume', async () => { if (await page.isVisible('.resume')) { await page.click('.resume'); await page.click('.sheet .close'); } });
    await step('study', async () => {
      await page.click('.open-study'); await page.click('.set-open');
      await page.click('.flash'); await page.click('.learn-yes'); await page.waitForTimeout(400); await page.click('.learn-no'); await page.waitForTimeout(400); await page.click('.learn-undo');
      await page.click('.opt-front'); await page.click('.opt-shuffle'); await page.click('.opt-restart');
      await page.click('.study-mode[data-mode=quiz]'); for (let i = 0; i < 10; i++) { await page.locator('.quiz-opt').first().click(); await page.click('.quiz-next'); } await page.click('.quiz-new');
      await page.click('.study-back'); await page.click('.study-close');
    });
    await step('activity', async () => { await page.click('.open-list'); if (!(await page.locator('.activity .day').count())) throw new Error('no grid'); });
    await page.close();
  }
  // broken saved data must not break the page
  const page = await browser.newPage();
  page.on('pageerror', (e) => { problems++; console.log('junk storage pageerror:', e.message); });
  await page.addInitScript(() => { for (const k of ['lues', 'juzLus', 'plan', 'position', 'livre', 'lecture', 'langue', 'etude', 'lecturesJour', 'apprentissage']) localStorage.setItem(k, k === 'position' ? '{"s":"<img src=x onerror=alert(1)>","v":1}' : '{"__proto__":{"x":1},"a":[1,"b"]}'); localStorage.setItem('etude', '{"asma":{"round":{"order":["x"],"hist":[1]},"front":"<b>"}}'); });
  await page.goto('http://localhost:4173/'); await page.waitForTimeout(1500);
  await page.click('.open-list'); await page.click('.tabs [data-view=books]'); await page.click('.list .close');
  await page.click('.open-study'); await page.click('.set-open'); await page.click('.flash');
  console.log('done, problems:', problems);
await browser.close();
process.exitCode = problems ? 1 : 0;
