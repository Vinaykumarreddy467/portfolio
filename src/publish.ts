// What the build writes for readers other than people: an HTML file per address with its own title,
// description and JSON-LD, /llms.txt, /corpus.json and the sitemap. All of it comes from data.ts
// through the corpus, so the phone number, which is not in the corpus, is not in any of it.

import { CHUNKS, tokensOf } from './corpus';
import { linkOf } from './mcp';
import { ARCHIVE, JOURNEY, PROFILE, PROJECTS, PROOF, SITE, STACK, STUDIES } from './data';

/** `image` is the share card, under public/: one per case study and one for the one-minute view (scripts/og.mjs). */
export type Page = { path: string; title: string; description: string; image: string; jsonLd: object[] };

const now = () => JOURNEY.find((j) => j.head) ?? JOURNEY[0];

const person = () => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: PROFILE.name,
  alternateName: PROFILE.short,
  // the title he holds at his employer, from the same journey entry as the employer itself
  jobTitle: now().role,
  worksFor: { '@type': 'Organization', name: now().org },
  address: { '@type': 'PostalAddress', addressLocality: 'Bengaluru', addressCountry: 'IN' },
  email: `mailto:${PROFILE.email}`,
  url: `${SITE}/`,
  image: `${SITE}/img/og.jpg`,
  sameAs: [PROFILE.github, PROFILE.linkedin],
  knowsAbout: STACK,
  hasCredential: PROOF.certs.map((c) => ({ '@type': 'EducationalOccupationalCredential', name: c.title, recognizedBy: { '@type': 'Organization', name: c.by } })),
  alumniOf: { '@type': 'CollegeOrUniversity', name: JOURNEY[JOURNEY.length - 1].org },
});

const code = (id: string) => {
  const p = PROJECTS.find((x) => x.id === id)!;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: p.title,
    description: `${p.hook} ${p.body}`,
    codeRepository: p.url,
    url: `${SITE}/p/${p.id}`,
    keywords: p.stack.join(', '),
    author: { '@type': 'Person', name: PROFILE.name, url: `${SITE}/` },
  };
};

export function pages(): Page[] {
  return [
    {
      path: '/',
      title: `${PROFILE.short} · ${PROFILE.role}`,
      description: `${PROFILE.name} builds grounded LLM systems: hybrid-search RAG, LangGraph multi-agent pipelines and MCP servers, with Spring Boot and FastAPI backends. ${PROFILE.location}.`,
      image: 'img/og.jpg',
      jsonLd: [person(), { '@context': 'https://schema.org', '@type': 'WebSite', name: `${PROFILE.short} · Portfolio`, url: `${SITE}/` }],
    },
    {
      path: '/for/recruiter',
      title: `${PROFILE.short} · one-minute view`,
      description: `${PROFILE.role}, ${PROFILE.location}. ${PROFILE.current}. Three projects, experience, stack and a job-description matcher on one page.`,
      image: 'img/og/recruiter.jpg',
      jsonLd: [person()],
    },
    ...PROJECTS.map((p) => ({
      path: `/p/${p.id}`,
      title: `${p.title} · case study · ${PROFILE.short}`,
      description: `${p.hook} ${p.metric.value} ${p.metric.label}. ${STUDIES[p.id]?.path ?? ''}`.trim().slice(0, 300),
      image: `img/og/${p.id}.jpg`,
      jsonLd: [code(p.id)],
    })),
  ];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The built index.html, rewritten for one page: title, description, canonical, Open Graph and JSON-LD. */
export function headFor(html: string, page: Page): string {
  const url = `${SITE}${page.path === '/' ? '/' : page.path}`;
  const ld = page.jsonLd.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n    ');
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${esc(page.description)}"`)
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${esc(page.title)}"`)
    .replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${esc(page.description)}"`)
    .replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${url}"`)
    .replace(/<meta property="og:image" content="[^"]*"/, `<meta property="og:image" content="${SITE}/${page.image}"`)
    .replace('</head>', `    <meta property="og:url" content="${url}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta name="twitter:image" content="${SITE}/${page.image}" />\n    ${ld}\n  </head>`);
}

/** /corpus.json: every chunk with its source link, for tools and crawlers. */
export function corpusJson() {
  return {
    name: `${PROFILE.name} · portfolio corpus`,
    description: 'Every fact on the site, as the chunks its search and its AI answers use. Each one carries a source link.',
    site: `${SITE}/`,
    mcp: `${SITE}/api/mcp`,
    generated: new Date().toISOString().slice(0, 10),
    chunks: CHUNKS.map((c) => ({
      id: c.id, kind: c.kind, title: c.title, text: c.text,
      ...(c.meta && { detail: c.meta }), ...(c.body && { body: c.body }), ...(c.notes?.length && { notes: c.notes }),
      ...(c.stack && { stack: c.stack }), source: linkOf(c), tokens: tokensOf(c),
    })),
  };
}

/** /llms.txt, in the llmstxt.org shape: a title, a summary, then sections of links. */
export function llmsTxt() {
  const lines = [
    `# ${PROFILE.name}`,
    '',
    `> ${PROFILE.role} in ${PROFILE.location}. ${PROFILE.current}. ${PROFILE.mission} Open to ${PROFILE.openTo}.`,
    '',
    'Every fact below links to the repository or page that backs it. The whole site is also an MCP server and a JSON file.',
    '',
    '## Machine-readable',
    '',
    `- [MCP server](${SITE}/api/mcp): streamable HTTP, read-only. Tools: search_portfolio, list_projects, get_project, get_experience, get_contact, get_search_scorecard`,
    `- [corpus.json](${SITE}/corpus.json): all ${CHUNKS.length} facts, each with its source`,
    `- [One-minute view](${SITE}/for/recruiter): the short version, for recruiters`,
    '',
    '## Projects',
    '',
    ...PROJECTS.map((p) => `- [${p.title}](${SITE}/p/${p.id}): ${p.hook} ${p.metric.value} ${p.metric.label}. Stack: ${p.stack.join(', ')}. Source: ${p.url}`),
    '',
    '## Experience',
    '',
    ...JOURNEY.map((j) => `- ${j.role}, ${j.org}${j.from ? ` (${j.from} – ${j.to})` : ` (${j.to})`}${j.notes.length ? `: ${j.notes.join(' ')}` : ''}`),
    '',
    '## Skills',
    '',
    STACK.join(', '),
    '',
    '## Certifications',
    '',
    ...PROOF.certs.map((c) => `- ${c.title}, ${c.by}`),
    '',
    '## Contact',
    '',
    `- Email: ${PROFILE.email}`,
    `- [GitHub](${PROFILE.github})`,
    `- [LinkedIn](${PROFILE.linkedin})`,
    `- [Résumé](${PROFILE.resume})`,
    '',
    '## Optional',
    '',
    ...ARCHIVE.map((a) => `- [${a.name}](${a.url}): ${a.what}. ${a.stack}`),
    '',
  ];
  return lines.join('\n');
}

export function sitemap() {
  // no lastmod: the weekly rebuild would otherwise claim every page changed each week
  const urls = pages().map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}
