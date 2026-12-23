// Builds the site with Vercel's own CLI (offline) and runs each serverless function the way Vercel
// will: the Node one from the build output exactly as Vercel ships it, the edge one bundled and
// with code generation from strings disabled, as the edge runtime does. Unit tests run the source;
// this runs what gets deployed. Twice a function passed its tests and failed on Vercel:
// /api/mcp crashed on Node (an extensionless import), then failed to deploy on the edge.
//   node scripts/functions-check.mjs

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const fail = (m) => { console.error(`functions-check: ${m}`); process.exit(1); };
const post = (h, body) => h(new Request('https://x/api', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(body) }));
const INIT = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'functions-check', version: '1' } } };
const SEARCH = { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_portfolio', arguments: { query: 'redis rate limiting' } } };

// 1. Vercel's build. Offline it needs only a local project file; a linked checkout already has one.
if (!existsSync(join(root, '.vercel/project.json'))) {
  mkdirSync(join(root, '.vercel'), { recursive: true });
  writeFileSync(join(root, '.vercel/project.json'), JSON.stringify({ projectId: 'local', orgId: 'local', settings: { framework: 'vite', nodeVersion: '22.x' } }));
}
execFileSync('npx', ['-y', 'vercel@69.8.0', 'build', '--yes'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, OFFLINE: '1' } });

// 2. /api/mcp: the Node function, from the build output, as shipped.
const fn = join(root, '.vercel/output/functions/api/mcp.func');
const cfg = JSON.parse(readFileSync(join(fn, '.vc-config.json'), 'utf8'));
if (!cfg.runtime?.startsWith('nodejs')) fail(`/api/mcp should run on Node, the build says ${cfg.runtime}`);
const mcp = (await import(join(fn, cfg.handler))).POST;
if (!mcp) fail('/api/mcp exports no POST handler');
const i = await post(mcp, INIT);
if (i.status !== 200) fail(`/api/mcp initialize: ${i.status} ${await i.text()}`);
const text = (await (await post(mcp, SEARCH)).json()).result?.content?.[0]?.text ?? '';
if (!text.includes('pr-redis')) fail(`/api/mcp search did not find pr-redis: ${text.slice(0, 200)}`);

// 3. /api/ask: the edge function, bundled, with eval and new Function switched off.
const dir = mkdtempSync(join(tmpdir(), 'edge-'));
await build({
  entryPoints: [join(root, 'api/ask.ts')], bundle: true, format: 'esm', platform: 'neutral',
  conditions: ['worker', 'browser'], mainFields: ['module', 'main'], outfile: join(dir, 'ask.mjs'), logLevel: 'error',
});
writeFileSync(join(dir, 'probe.mjs'), `
const ask = (await import('./ask.mjs')).default;
const r = await ask(new Request('https://x/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q: 'redis', ids: ['pr-redis'] }) }));
if (r.status !== 503) { console.error('functions-check: /api/ask without a key should answer 503, got ' + r.status); process.exit(1); }
`);
execFileSync(process.execPath, ['--disallow-code-generation-from-strings', join(dir, 'probe.mjs')], { stdio: 'inherit', env: { ...process.env, GROQ_API_KEY: '' } });

console.log('functions-check: /api/mcp (Node, as Vercel built it) and /api/ask (edge) load and answer');
