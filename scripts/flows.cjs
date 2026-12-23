// Drives the overlays in a real browser against a local preview: the paths a unit test can't reach.
// (Hidden parts the page makes inert itself, like the hero notes, carry aria-hidden and are ignored.)
//   npm run build && npx vite preview --port 4173 &   then   node scripts/flows.cjs [base-url]
// Needs Playwright with Chromium (not a dependency of the site).

const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');
const BASE = process.argv[2] ?? 'http://localhost:4173';
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };

(async () => {
  const b = await chromium.launch();
  for (const [name, opts] of [['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const p = await (await b.newContext(opts)).newPage();
    await p.addInitScript(() => sessionStorage.setItem('vkr-intro', '1'));
    const url = () => p.evaluate(() => location.pathname + location.search);

    // recruiter → matcher → case study → back keeps the pasted description and its results
    await p.goto(`${BASE}/for/recruiter`, { waitUntil: 'networkidle' });
    await p.click('text=Try a sample');
    const rows = await p.locator('.rmatch tbody tr').count();
    await p.locator('.rmatch button.rev').first().click();
    await p.waitForSelector('.study');
    check((await url()).includes('?for=recruiter') && !!(await p.$('.recruit')), `${name}: case study opens over the one-minute view`);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('.study'));
    check((await p.locator('.rmatch tbody tr').count()) === rows && rows > 0, `${name}: back in the view, ${rows} matcher rows kept`);
    check(await p.evaluate(() => document.activeElement?.classList.contains('rev')), `${name}: focus returns to the evidence clicked`);
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('.recruit'));
    check((await url()) === '/', `${name}: a second Escape closes the view`);

    // Escape closes only the top dialog: palette over a case study
    await p.goto(`${BASE}/p/kbms`, { waitUntil: 'networkidle' });
    await p.keyboard.press('Control+k');
    await p.waitForSelector('.pal');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    check(!(await p.$('.pal')) && !!(await p.$('.study')) && (await url()) === '/p/kbms', `${name}: Escape in the palette leaves the case study open`);

    // focus can't leave an open dialog: the page behind is inert
    for (let i = 0; i < 40; i++) await p.keyboard.press('Tab');
    check(await p.evaluate(() => !!document.activeElement?.closest('.study') || document.activeElement === document.body), `${name}: 40 Tabs stay inside the case study`);
    check(await p.evaluate(() => document.querySelector('main')?.closest('[inert]') !== null), `${name}: the page behind is inert`);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    const left = await p.evaluate(() => [...document.querySelectorAll('[inert]:not([aria-hidden="true"])')].map((e) => `${e.tagName}.${e.className}`));
    check(!left.length, `${name}: nothing is left inert after closing ${left.join(' ')}`);
    await p.context().close();
  }
  await b.close();
  if (failed) { console.log(`${failed} failed`); process.exit(1); }
})();
