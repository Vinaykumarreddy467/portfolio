import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from './mcp';
import { handle } from '../api/mcp';
import { PHONE } from './fixtures/privacy';

const connect = async () => {
  const [a, b] = InMemoryTransport.createLinkedPair();
  await createServer().connect(a);
  const client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(b);
  return client;
};
const body = (r: unknown) => JSON.parse((r as { content: { text: string }[] }).content[0].text);

describe('MCP server', () => {
  it('lists its tools', async () => {
    const c = await connect();
    const { tools } = await c.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(['get_contact', 'get_experience', 'get_project', 'get_search_scorecard', 'list_projects', 'search_portfolio']);
  });

  it('answers a search with sources, and a nonsense search with nothing', async () => {
    const c = await connect();
    const hit = body(await c.callTool({ name: 'search_portfolio', arguments: { query: 'redis rate limiting' } }));
    expect(hit.results[0].id).toBe('pr-redis');
    hit.results.forEach((r: { source: string }) => expect(r.source).toMatch(/^https:\/\//));
    const miss = body(await c.callTool({ name: 'search_portfolio', arguments: { query: 'blockchain' } }));
    expect(miss.results).toEqual([]);
  });

  it('returns a project with its design decisions', async () => {
    const c = await connect();
    const p = body(await c.callTool({ name: 'get_project', arguments: { id: 'redis' } }));
    expect(p.design_decisions.length).toBeGreaterThan(2);
    expect(p.source).toContain('github.com');
  });

  it('never gives out a phone number', async () => {
    const c = await connect();
    for (const name of ['get_contact', 'get_experience', 'list_projects', 'get_search_scorecard']) {
      expect(JSON.stringify(await c.callTool({ name, arguments: {} }))).not.toMatch(PHONE);
    }
  });

  it('speaks MCP over HTTP through the function', async () => {
    const post = (msg: object) =>
      handle(new Request('http://x/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(msg) }));
    const init = await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } });
    expect(init.status).toBe(200);
    expect((await init.json()).result.serverInfo.name).toBe('vinay-kumar-reddy-portfolio');
    const list = await post({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
    expect((await list.json()).result.tools.length).toBe(6);
    expect(list.headers.get('access-control-allow-origin')).toBe('*');
  });
});
