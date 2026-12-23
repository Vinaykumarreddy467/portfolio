// Bundles each serverless function the way Vercel's edge build does and runs it under the edge
// runtime's rule that code can't be generated from strings (no eval, no new Function). This is the
// check that would have caught /api/mcp crashing on deploy; unit tests run the source, not the bundle.
//   node scripts/edge-check.mjs

import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'edge-'));
const fns = ['ask', 'mcp'];
for (const fn of fns) {
  await build({
    entryPoints: [new URL(`../api/${fn}.ts`, import.meta.url).pathname],
    bundle: true, format: 'esm', platform: 'neutral', conditions: ['worker', 'browser'], mainFields: ['module', 'main'],
    outfile: join(dir, `${fn}.mjs`), logLevel: 'error',
  });
}

const probe = `
const post = (h, body) => h(new Request('https://x/api', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(body) }));
const fail = (m) => { console.error('edge-check: ' + m); process.exit(1); };
const ask = (await import('./ask.mjs')).default;
const a = await post(ask, { q: 'redis', ids: ['pr-redis'] });
if (a.status !== 503) fail('/api/ask without a key should answer 503, got ' + a.status); // and not crash
const mcp = (await import('./mcp.mjs')).default;
const i = await post(mcp, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'edge-check', version: '1' } } });
if (i.status !== 200) fail('/api/mcp initialize: ' + i.status + ' ' + (await i.text()));
const c = await post(mcp, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'search_portfolio', arguments: { query: 'redis rate limiting' } } });
const text = (await c.json()).result?.content?.[0]?.text ?? '';
if (!text.includes('pr-redis')) fail('/api/mcp search did not find pr-redis: ' + text.slice(0, 200));
console.log('edge-check: /api/ask and /api/mcp load and answer with code generation disabled');
`;
writeFileSync(join(dir, 'probe.mjs'), probe);
execFileSync(process.execPath, ['--disallow-code-generation-from-strings', join(dir, 'probe.mjs')], { stdio: 'inherit', env: { ...process.env, GROQ_API_KEY: '' } });
