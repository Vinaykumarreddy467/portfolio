// /api/mcp: the portfolio as an MCP server over streamable HTTP. Stateless: each request gets a
// fresh server and transport, which suits a serverless function. Read-only and public.
// Node runtime. Vercel runs Node functions as plain ES modules, unbundled, so every relative import
// on the way from here (src/mcp, corpus, evals, data) names its .js file, and JSON is imported with
// `with { type: 'json' }`. scripts/functions-check.mjs runs Vercel's own build output to keep it so.

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createServer } from '../src/mcp.js';

// Best-effort limit per instance: 60 requests a minute per address.
const seen = new Map<string, number[]>();
const limited = (ip: string) => {
  const now = Date.now();
  const hits = (seen.get(ip) ?? []).filter((t) => now - t < 60_000);
  hits.push(now);
  seen.set(ip, hits);
  if (seen.size > 5000) seen.clear();
  return hits.length > 60;
};

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, mcp-session-id, mcp-protocol-version, last-event-id',
  'access-control-expose-headers': 'mcp-session-id, mcp-protocol-version',
};

const withCors = (res: Response) => {
  const h = new Headers(res.headers);
  Object.entries(CORS).forEach(([k, v]) => h.set(k, v));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
};

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return withCors(Response.json({ jsonrpc: '2.0', error: { code: -32000, message: 'Too many requests' }, id: null }, { status: 429, headers: { 'retry-after': '60' } }));
  // A browser opening the address gets a short note instead of a protocol error.
  if (req.method === 'GET' && !(req.headers.get('accept') ?? '').includes('text/event-stream')) {
    return withCors(Response.json({ name: 'vinay-kumar-reddy-portfolio', protocol: 'MCP, streamable HTTP', how: 'Add this address to an MCP client as a remote server.', tools: ['search_portfolio', 'list_projects', 'get_project', 'get_experience', 'get_contact', 'get_search_scorecard'] }));
  }
  const server = createServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return withCors(await transport.handleRequest(req));
  } finally {
    void transport.close();
    void server.close();
  }
}

export const GET = handle;
export const POST = handle;
export const DELETE = handle;
export const OPTIONS = handle;
