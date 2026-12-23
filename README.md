# Vinay Kumar Reddy · Portfolio

**A portfolio that cites its sources.** I build grounded LLM systems, so every claim on this site carries a footnote that links to the repository that proves it.

Live: https://vinaykumarreddyportfolio.vercel.app

## What's inside

**Turnaround.** The photos are a character turnaround (front, three-quarter, profile, back), so the site is built like a living model sheet.

- **A 3D model of me.** The hero is a real-time WebGL model reconstructed from an 8-photo turnaround, not a video or a sprite. Drag to orbit, with inertia, and he settles on the nearest 45° photo. He leans toward your cursor and a light follows it. On desktop, scrolling scrubs a full turn while the camera pulls back from the close-up to the whole figure. A dial tracks the angle. At rest the call-out lines draw onto him: cap, lenses, core, and a watch with live Bengaluru time. Browsers without WebGL2 get the photo turntable instead.
- **Dye the tee.** Four swatches re-dye the tee (crimson, cobalt, forest, marigold), with a dye line rising up the 3D model from the hem. The whole site's accent colour follows, animated through `@property`. The choice is remembered per visitor.
- **Kinetic headline.** "I build AI that…" flips through *cites its sources*, *reasons in graphs*, *remembers context* and *measures itself*. Each one is backed by a project.
- **Ask the corpus.** Below the hero, the site is a small retrieval system over my work. Every fact in `data.ts` is a chunk (about a hundred), laid out as glowing dots in seven clusters on a dark map. Scrolling steps through seven guided questions (who, shipped, method, history, toolbox, proof, contact): each lights its chunks, threads them into a context window with a token budget, and streams an answer with `[n]` citations. Visitors can ask their own: BM25 plus character-trigram vectors, fused with reciprocal rank fusion, in the browser. The seven guided answers are written by hand. A typed question goes to a small open-weight model (Groq's free tier, through `api/ask.ts`) that sees only the retrieved chunks and answers as me; the page then deletes any claim that doesn't cite a retrieved chunk, and falls back to retrieval-only if the model is slow, unavailable or not configured. A question nothing matches gets an honest miss. Any card or dot opens the full chunk. Phones get the same questions stacked, and each one types itself and streams its answer as it scrolls in. A sticky bar with a live mini map follows along, the map zooms into a cluster on tap, the cards swipe, and a citation slides its card into view. Tilting the phone moves the hero.
- **Case studies.** Every project opens as a case study (a side panel, a sheet on phones) with its own link, `#p/<id>`: the request path drawn as a diagram from data, with dots running the path; the design decisions and why; what was measured. The Redis one fires 120 requests at a simulated limiter and the first 429 lands at #101.
- **One-minute view.** `?for=recruiter`, or “1-min view” in the nav: who, three projects with one number each, experience, stack, résumé and email, and it prints on one page. It also matches a pasted job description, requirement by requirement, against the facts on the site, in the browser: evidence with links, or an honest gap. Nothing pasted leaves the page.
- **The search, graded.** Under the corpus, 68 test questions ([`src/golden.ts`](src/golden.ts)) run against the search in the visitor's browser and report hit rate, recall@6, MRR and honest misses, with every question listed. The same run gates CI: a change that lowers the scores fails the build.
- **Readable by machines.** The site is an MCP server at `/api/mcp` (search, projects, experience, contact and the search scorecard, read-only, each result with its source), and the build publishes `/llms.txt`, `/corpus.json`, a sitemap, and an HTML file per address with its own title, description and JSON-LD. Links: `/p/<project>` opens a case study, `/for/recruiter` the one-minute view, `/?q=…` asks a question.
- **Live numbers.** Each build reads GitHub's public API for the repo count, every project's stars, language and last push, and recent activity, and shows the date it read them. If GitHub can't be reached, the build keeps the last numbers. A weekly workflow rebuilds the site through a Vercel deploy hook (`VERCEL_DEPLOY_HOOK` secret).
- **References and the ⌘K palette.** Sources link to their GitHub repositories; the palette jumps to any question and can dye the tee too.
- **Footer.** The back view walks off behind the footer name.
- **Light and dark themes**, remembered per visitor. The first visit follows the OS setting.
- **Fast on phones.** No intro on phones or slow connections, only the front photo with the first paint, the 3D model once the page is idle (or on a touch), the corpus section in its own chunk, and a smaller texture atlas for small screens. Lighthouse, phone profile with 3D off: performance 90, the rest 100.
- **Accessible and responsive.** Tested from 390 px phones to 1440 px desktops. Honours `prefers-reduced-motion`, and the turntable works with the keyboard.

## The 3D model

The hero model is reconstructed from an **8-shot turnaround**: full-body photos every 45° around me, same pose, with only the camera moving. [`scripts/turnaround.py`](scripts/turnaround.py) builds it:

1. **Cut-outs** with rembg.
2. **Calibration.** Each shot's rotation axis and angle are nudged until the shape carved from all eight silhouettes re-projects onto every photo as closely as possible (about 92% overlap). The shots are separate photos, not a camera rig.
3. **Visual hull.** Space is carved down to what lies inside every silhouette. A 3D opening removes thin sheets, a blur rounds the 8-sided slices toward the body's oval sections, then marching cubes, decimation and Taubin smoothing give 60k triangles.
4. **View weights.** For every vertex and every photo, the script works out whether that camera saw it: visible (z-buffer), inside the cut-out, facing the camera. It also builds a 4×2 atlas of the eight aligned shots for each tee colour.

In the browser ([`Figure3D`](src/components/Figure3D.tsx)), every pixel takes its colour from the photo that both saw that spot squarely and was taken closest to the current angle. In between stops, one photo wraps the turning geometry; points no camera saw borrow from their neighbours. Near each stop the photo itself, as a flat cut-out facing its own camera, fades in over the model, so standing still he is exactly that photo: every finger and the true outline. The page's 45° marks are mapped onto the photos' calibrated angles (two sit at 41° and 140°) so each stop lands on its photo.

To rebuild with new photos, put `000…315` (any image type) in a folder:

```bash
pip install rembg scipy pillow scikit-image fast-simplification
python scripts/turnaround.py path/to/turnaround/
```

[`scripts/og.mjs`](scripts/og.mjs) renders the share image for each case study and the one-minute view from the built `corpus.json` (`npm run build && node scripts/og.mjs`, needs Playwright). [`scripts/photos.py`](scripts/photos.py) builds the two head studies, the avatar and the share card from the original contact sheet. It also holds the tee re-dye (shading kept), which both scripts use.

## Edit the content

Everything (profile, photos and tee colours, projects, journey, metrics, certifications and sources) lives in one file: [`src/data.ts`](src/data.ts). [`src/corpus.ts`](src/corpus.ts) turns it into chunks, holds the search, the map layout and the guided questions with their written answers.

## The AI answers

Set `GROQ_API_KEY` in the Vercel project's environment variables (a free key from console.groq.com) and redeploy. `GROQ_MODEL` is optional and overrides the default open-weight model. Without the key the site works as before, retrieval only. There is no phone number anywhere in the site’s data, so none can reach the model, the bundle or the published files; a test checks this.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # corpus, answer parser, retrieval evals, matcher, MCP server, privacy
npm run build    # type-check + production build to dist/
```

React 19 · TypeScript · Vite 6 · three.js (lazy-loaded, hero only) · hand-written CSS (no UI framework). Typefaces: Inter Tight, Instrument Serif, JetBrains Mono.
