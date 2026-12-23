// The portfolio as an MCP server: any MCP client can search these facts and read them with their
// sources. Read-only, built from the same corpus as the page, and the phone number is never in it.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CfWorkerJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/cfworker';
import { z } from 'zod';
import { CHUNKS, search, type Chunk } from './corpus';
import { runEvals, K } from './evals';
import { JOURNEY, PROFILE, PROJECTS, SITE, SOURCES, STUDIES } from './data';

const sourceUrl = (id?: string) => SOURCES.find((s) => s.id === id)?.url;

/** Where a chunk's claim can be checked: its own link, its source, or the page that shows it. */
export const linkOf = (c: Chunk) => (c.url && !c.url.startsWith('mailto:') ? c.url : sourceUrl(c.src) ?? (c.kind === 'project' ? `${SITE}/p/${c.src}` : SITE));

const text = (data: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] });

const project = (id: string) => {
  const p = PROJECTS.find((x) => x.id === id);
  if (!p) return null;
  const s = STUDIES[id];
  return {
    id: p.id,
    title: p.title,
    problem: p.hook,
    summary: p.body,
    stack: p.stack,
    headline_number: `${p.metric.value} ${p.metric.label}`,
    design_decisions: s?.decisions.map((d) => (d.why ? `${d.what}. ${d.why}` : `${d.what}.`)) ?? [],
    request_path: s?.path,
    measured: s?.measured ?? [],
    source: p.url,
    case_study: `${SITE}/p/${p.id}`,
  };
};

export function createServer() {
  const server = new McpServer(
    { name: 'vinay-kumar-reddy-portfolio', version: '1.0.0' },
    {
      // the default validator (Ajv) compiles code at runtime, which the edge runtime forbids
      jsonSchemaValidator: new CfWorkerJsonSchemaValidator(),
      instructions: `Facts about ${PROFILE.name}, a ${PROFILE.role} in ${PROFILE.location}, from his portfolio. Every result carries a source link; cite it. If a tool returns nothing, say the portfolio does not cover it rather than guessing.`,
    },
  );

  server.registerTool(
    'search_portfolio',
    {
      title: 'Search the portfolio',
      description: `Hybrid search (BM25 + character trigrams, fused with RRF) over ${CHUNKS.length} facts about ${PROFILE.short}'s projects, roles, skills, certifications and contact details. Returns the best matches with a source link each, or nothing when no fact matches.`,
      inputSchema: { query: z.string().min(1).max(300).describe('What to look for, e.g. "LangGraph agents" or "Spring Boot"'), limit: z.number().int().min(1).max(10).optional().describe('How many results, default 6') },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) => {
      const r = search(query, limit ?? 6);
      return text({
        query,
        results: r.hits.map((h) => ({ id: h.c.id, kind: h.c.kind, title: h.c.title, text: [h.c.text, h.c.meta, h.c.body].filter(Boolean).join(' '), source: linkOf(h.c), score: Number(h.rrf.toFixed(4)) })),
        note: r.hits.length ? undefined : 'Nothing in the portfolio matches. Say so; do not guess.',
      });
    },
  );

  server.registerTool(
    'list_projects',
    { title: 'List projects', description: 'The main projects, each with its problem, headline number and source repository.', inputSchema: {}, annotations: { readOnlyHint: true, openWorldHint: false } },
    async () => text(PROJECTS.map((p) => ({ id: p.id, title: p.title, problem: p.hook, headline_number: `${p.metric.value} ${p.metric.label}`, stack: p.stack, source: p.url, case_study: `${SITE}/p/${p.id}` }))),
  );

  server.registerTool(
    'get_project',
    {
      title: 'Get a project',
      description: 'One project in full: summary, design decisions and their reasons, request path and what was measured.',
      inputSchema: { id: z.enum(PROJECTS.map((p) => p.id) as [string, ...string[]]).describe('A project id from list_projects') },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => text(project(id)),
  );

  server.registerTool(
    'get_experience',
    { title: 'Get experience', description: 'Roles and education, newest first.', inputSchema: {}, annotations: { readOnlyHint: true, openWorldHint: false } },
    async () => text({ current: PROFILE.current, roles: JOURNEY.map((j) => ({ role: j.role, organisation: j.org, from: j.from || undefined, to: j.to, notes: j.notes })), source: PROFILE.linkedin }),
  );

  server.registerTool(
    'get_contact',
    { title: 'Get contact details', description: `How to reach ${PROFILE.short}, and what he is open to.`, inputSchema: {}, annotations: { readOnlyHint: true, openWorldHint: false } },
    async () => text({ name: PROFILE.name, open_to: PROFILE.openTo, location: PROFILE.location, timezone: PROFILE.timezone, email: PROFILE.email, linkedin: PROFILE.linkedin, github: PROFILE.github, resume: PROFILE.resume, site: SITE }),
  );

  server.registerTool(
    'get_search_scorecard',
    { title: 'Get the search scorecard', description: 'How well search_portfolio does on its own test questions: hit rate, recall, MRR and honest misses.', inputSchema: {}, annotations: { readOnlyHint: true, openWorldHint: false } },
    async () => {
      const r = runEvals();
      return text({ questions: r.n, unanswerable_on_purpose: r.n - r.answerable, [`hit_at_${K}`]: r.hit, [`recall_at_${K}`]: r.recall, mrr: r.mrr, honest_misses: r.miss, page: `${SITE}/#evals` });
    },
  );

  return server;
}
