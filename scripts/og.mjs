// Renders a 1200×630 share image for each case study and the one-minute view, in the site's dark
// corpus look, from the built dist/corpus.json. Run after `npm run build`; commit the images.
//   node scripts/og.mjs
// Needs Playwright with Chromium (not a dependency of the site).

import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT ?? 'playwright');
const root = new URL('..', import.meta.url).pathname;
const corpus = JSON.parse(readFileSync(`${root}dist/corpus.json`, 'utf8'));
const avatar = `data:image/webp;base64,${readFileSync(`${root}public/img/avatar.webp`).toString('base64')}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const me = corpus.chunks.find((c) => c.id === 'p-me');

const card = ({ kicker, title, line, big, bigLabel }) => `<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  body { margin: 0; width: 1200px; height: 630px; background: #0b0c0f; color: #ece8df; font-family: 'Inter Tight'; position: relative; overflow: hidden; }
  .g { position: absolute; inset: 0; background: radial-gradient(circle at 88% 12%, rgba(255,90,104,.22), transparent 42%); }
  .k { position: absolute; left: 72px; top: 64px; font: 500 20px 'JetBrains Mono'; letter-spacing: .08em; text-transform: uppercase; color: #ff5a68; }
  h1 { position: absolute; left: 72px; right: 300px; top: 112px; margin: 0; font-weight: 600; font-size: ${title.length > 30 ? 66 : 78}px; line-height: .98; letter-spacing: -.045em; }
  p { position: absolute; left: 72px; right: 330px; bottom: 150px; margin: 0; font: italic 34px/1.22 'Instrument Serif'; color: #ece8df; }
  .big { position: absolute; right: 72px; top: 96px; text-align: right; }
  .big b { display: block; font-size: 132px; line-height: 1; letter-spacing: -.05em; font-weight: 600; color: #ff5a68; }
  .big span { font: 500 18px 'JetBrains Mono'; text-transform: uppercase; letter-spacing: .06em; color: #8a877f; display: block; max-width: 260px; margin-left: auto; margin-top: 10px; }
  .me { position: absolute; left: 72px; bottom: 56px; display: flex; align-items: center; gap: 18px; }
  .me img { width: 64px; height: 64px; border-radius: 50%; background: #c8102e; }
  .me b { display: block; font-size: 26px; letter-spacing: -.02em; }
  .me span { font: 400 17px 'JetBrains Mono'; color: #8a877f; text-transform: uppercase; letter-spacing: .06em; }
  .url { position: absolute; right: 72px; bottom: 74px; font: 400 18px 'JetBrains Mono'; color: #8a877f; }
</style></head><body><div class="g"></div>
  <div class="k">${esc(kicker)}</div>
  <h1>${esc(title)}</h1>
  ${big ? `<div class="big"><b>${esc(big)}</b><span>${esc(bigLabel)}</span></div>` : ''}
  <p>${esc(line)}</p>
  <div class="me"><img src="${avatar}"><div><b>${esc(me.title.split(' ').slice(0, 3).join(' '))}</b><span>${esc(me.text.replace(/\.$/, ''))}</span></div></div>
  <div class="url">vinaykumarreddyportfolio.vercel.app</div>
</body></html>`;

const projects = corpus.chunks.filter((c) => c.kind === 'project');
const jobs = projects.map((c, i) => {
  const [value, ...label] = (c.detail ?? '').split(' ');
  return { file: `${c.source.includes('github.com') ? c.id.slice(3) : c.id}`, kicker: `Case study · ${String(i + 1).padStart(2, '0')} of ${String(projects.length).padStart(2, '0')}`, title: c.title, line: c.text, big: value, bigLabel: label.join(' ') };
});
const now = corpus.chunks.find((c) => c.id === 'p-now');
jobs.push({ file: 'recruiter', kicker: 'The one-minute view', title: me.title, line: corpus.chunks.find((c) => c.id === 'p-mission').text, big: '', bigLabel: now.text });

mkdirSync(`${root}public/img/og`, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const j of jobs) {
  await page.setContent(card(j), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${root}public/img/og/${j.file}.jpg`, type: 'jpeg', quality: 86 });
  console.log('og:', j.file);
}
await browser.close();
