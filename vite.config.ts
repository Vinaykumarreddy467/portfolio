import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { corpusJson, headFor, llmsTxt, pages, sitemap } from './src/publish';

/** After the build: one HTML file per address (each with its own head), llms.txt, corpus.json and the sitemap. */
function publish(): Plugin {
  let out = 'dist';
  return {
    name: 'publish',
    apply: 'build',
    configResolved(c) { out = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      const write = (file: string, text: string) => {
        mkdirSync(dirname(join(out, file)), { recursive: true });
        writeFileSync(join(out, file), text);
      };
      for (const page of pages()) write(page.path === '/' ? 'index.html' : `${page.path.slice(1)}/index.html`, headFor(html, page));
      write('llms.txt', llmsTxt());
      write('corpus.json', JSON.stringify(corpusJson(), null, 2));
      write('sitemap.xml', sitemap());
    },
  };
}

export default defineConfig({
  // BASE lets the same build run from a sub-path (e.g. a preview host); production stays at '/'.
  base: process.env.BASE ?? '/',
  plugins: [react(), publish()],
  // three.js ships in its own lazy chunk, loaded only when the browser has WebGL2
  build: { chunkSizeWarningLimit: 600 },
  server: { port: 3000, host: '0.0.0.0' },
});
