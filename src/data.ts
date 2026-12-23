// Single source of truth for every fact on the page.
// Every claim on the site footnotes back to an entry in SOURCES.

import live from './live.json' with { type: 'json' };
import type { Live } from './github';

const GH = 'https://github.com/Vinaykumarreddy467';

/** Read from GitHub at build time (see github.ts); empty until the first build that reaches GitHub. */
export const LIVE = live as Live;

/** Where the site lives. Links that leave the page (llms.txt, the MCP server, structured data) start here. */
export const SITE = 'https://vinaykumarreddyportfolio.vercel.app';

export const PROFILE = {
  name: 'Vinay Kumar Reddy Molakathala',
  short: 'Vinay Kumar Reddy',
  initials: 'VKR',
  role: 'Gen AI Engineer',
  current: 'Applied AI Engineer @ Lifetrenz',
  location: 'Bengaluru, India',
  timezone: 'Asia/Kolkata',
  mission: 'Make LLMs grounded, measurable, and actually useful in production.',
  email: 'vinaykumarreddy467@gmail.com',
  github: GH,
  linkedin: 'https://www.linkedin.com/in/molakathala-vinay-kumar-reddy/',
  linkedinPosts: 'https://www.linkedin.com/in/molakathala-vinay-kumar-reddy/recent-activity/all/',
  resume: 'https://drive.google.com/file/d/1g_BfEvK83Hlc1Lct1kZE9HLYVove_6R6/view?usp=sharing',
  openTo: 'Gen AI / AI Engineer roles',
};

// ---------------------------------------------------------------------------
// Photos. One studio contact sheet, cut out and re-dyed per tee colour.
// ---------------------------------------------------------------------------

/** Resolves a file in /public against Vite's base, so the build also works from a sub-path. */
// `?.`: the serverless functions import this file and have no import.meta.env
export const asset = (p: string) => `${import.meta.env?.BASE_URL ?? '/'}${p}`;

export type Tee = { id: string; name: string; swatch: string };

export const TEES: Tee[] = [
  { id: 'crimson', name: 'Crimson', swatch: '#c11a2e' },
  { id: 'cobalt', name: 'Cobalt', swatch: '#2a4bb0' },
  { id: 'forest', name: 'Forest', swatch: '#2f6342' },
  { id: 'marigold', name: 'Marigold', swatch: '#e6a417' },
];

/** Turnaround shots t000…t315 (camera angle around me, in degrees), plus two older head studies. */
export type Pose = 't000' | 't045' | 't090' | 't180' | 't315' | 'portrait' | 'profile';
export const pose = (tee: string, p: Pose) => asset(`img/${tee}/${p}.webp`);

/** 3D model: the mesh and camera angles are shared; each tee has its own 4×2 atlas of the eight shots. */
export const modelTex = (tee: string) => asset(`model/${tee}/${smallScreen() ? 'atlas-s' : 'atlas'}.webp`);
/** Phones draw the figure at about 75% of the photos' size, so they get a 75% atlas: about half the bytes. */
const smallScreen = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 760px)').matches;

export type Frame = { id: Pose; code: string; label: string; deg?: string; alt: string };

export const FRAMES: Frame[] = [
  { id: 't000', code: 'A', label: 'Front', deg: '0°', alt: 'Vinay facing the camera, arms relaxed, in a red tee, jeans, glasses and a khaki cap' },
  { id: 't045', code: 'B', label: 'Three-quarter', deg: '45°', alt: 'Vinay seen from the front right, three-quarters on' },
  { id: 't090', code: 'C', label: 'Right profile', deg: '90°', alt: 'Vinay in right profile, facing right' },
  { id: 't180', code: 'D', label: 'Back', deg: '180°', alt: 'Vinay seen from behind, in a red tee, jeans and a khaki cap' },
  { id: 'portrait', code: 'E', label: 'Close-up', alt: 'Close-up portrait of Vinay smiling, in glasses and a khaki cap' },
  { id: 'profile', code: 'F', label: 'Profile', alt: 'Side profile of Vinay in glasses and a khaki cap' },
];

/** What the hero headline cycles through. Each one is backed by a project below. */
export const ABILITIES = ['cites its sources.', 'reasons in graphs.', 'remembers context.', 'measures itself.'];


export type Source = { id: string; label: string; url: string };

export const SOURCES: Source[] = [
  { id: 'context-layer', label: 'Context_Layer', url: `${GH}/Context_Layer` },
  { id: 'kbms', label: 'knowledge-base-management-system', url: `${GH}/knowledge-base-management-system` },
  { id: 'redis', label: 'redis-api-rate-limiting-ddos-protection-poc', url: `${GH}/redis-api-rate-limiting-ddos-protection-poc` },
  { id: 'travel', label: 'travel-assistant', url: `${GH}/travel-assistant` },
  { id: 'rag', label: 'Enterprise_RAG_Assistant', url: `${GH}/Enterprise_RAG_Assistant` },
  { id: 'taskqa', label: 'task-manager', url: `${GH}/task-manager` },
  { id: 'research', label: 'Research-Assistant-With-Memory', url: `${GH}/Research-Assistant-With-Memory` },
  { id: 'voice', label: 'voice-assistant', url: `${GH}/voice-assistant` },
  { id: 'quickbite', label: 'quickbite-coo-dashboard', url: `${GH}/quickbite-coo-dashboard` },
  { id: 'profile', label: 'github.com/Vinaykumarreddy467', url: GH },
  { id: 'linkedin', label: 'LinkedIn: molakathala-vinay-kumar-reddy', url: 'https://www.linkedin.com/in/molakathala-vinay-kumar-reddy/' },
];

export const sourceIndex = (id: string) => SOURCES.findIndex((s) => s.id === id) + 1;

export type Project = {
  id: string;
  n: string;
  title: string;
  tag?: string;
  hook: string;
  body: string;
  stack: string[];
  metric: { value: string; label: string };
  url: string;
};

export const PROJECTS: Project[] = [
  {
    id: 'context-layer',
    n: '01',
    title: 'Context Layer',
    hook: 'AI work loses momentum when the conversation gets too long, the model changes, or you switch platforms.',
    body: 'Persistent, model-agnostic project memory for AI coding agents. Structured handoffs and a ledger of settled decisions and dead ends in SurrealDB, full-text + vector + hybrid search (BM25 and vectors fused with RRF), token-budgeted context assembly and handoff lineage. Local bge-small embeddings, no API key. Ships adapters for Codex, OpenCode, GitHub Copilot, Cursor and Claude Desktop, plus a retrieval-evaluation harness reporting MRR, recall@k and hit rate.',
    stack: ['Python', 'MCP', 'SurrealDB', 'Hybrid search', 'fastembed', 'Retrieval evals'],
    metric: { value: '19', label: 'MCP tools' },
    url: `${GH}/Context_Layer`,
  },
  {
    id: 'kbms',
    n: '02',
    title: 'Knowledge Base Management System',
    hook: 'An assistant that only answers from what it retrieved, and shows you the exact chunks.',
    body: 'Grounded AI chat with citations built from the retrieved rows, PostgreSQL full-text + pgvector semantic search, Apache Tika ingestion with chunking, and Admin / Editor / Viewer roles enforced on the backend, with visibility filtered in SQL. Audit log, Flyway migrations, JWT auth. Local Ollama embeddings and answers by default, and the embedding dimension is verified at startup so a wrong model can’t corrupt the index.',
    stack: ['Spring Boot 3.5', 'Java 21', 'pgvector', 'Apache Tika', 'Angular 22', 'PrimeNG', 'Ollama'],
    metric: { value: '3', label: 'roles, enforced in SQL' },
    url: `${GH}/knowledge-base-management-system`,
  },
  {
    id: 'redis',
    n: '03',
    title: 'Redis Rate Limiting & DDoS Protection',
    hook: 'First 429 at request #101 for a limit of 100, enforced across two separate JVMs.',
    body: 'Six atomic Redis algorithms: fixed window, exact sliding window, sliding-window counter, token bucket, leaky-bucket policing and distributed concurrency leases. Dynamic admin-managed policy groups, per-policy fail-open / fail-closed when Redis dies, standard 429 headers (Retry-After, X-RateLimit-*), and an Angular console that shows the limit being hit live. Testcontainers-backed suite: 153 backend + 84 frontend tests green.',
    stack: ['Spring Boot 3.5', 'Java 21', 'Redis 7', 'Angular 22', 'Testcontainers'],
    metric: { value: '237', label: 'green tests' },
    url: `${GH}/redis-api-rate-limiting-ddos-protection-poc`,
  },
  {
    id: 'rag',
    n: '05',
    title: 'Enterprise RAG Assistant',
    tag: 'Hackathon · Part 1',
    hook: 'Semantic or keyword? Both, fused and tunable live.',
    body: 'A hand-written, weighted Reciprocal Rank Fusion engine over ChromaDB (dense) and BM25 (sparse). Layout-aware Docling ingestion for PDF, DOCX, Markdown and text, live sliders for retriever weights and the RRF constant, a score inspector that breaks every chunk’s rank down by retriever, and source-cited answers.',
    stack: ['FastAPI', 'ChromaDB', 'BM25', 'Docling', 'Hugging Face'],
    metric: { value: '2', label: 'retrievers, one ranking' },
    url: `${GH}/Enterprise_RAG_Assistant`,
  },
  {
    id: 'travel',
    n: '04',
    title: 'AI Travel Assistant',
    tag: 'Hackathon · Part 2',
    hook: 'From “plan me a trip” to a budget-aware, day-by-day itinerary in seconds.',
    body: 'An LLM router turns a chat message into a structured trip request, then a deterministic LangGraph state graph fans out to flight, hotel, weather and activity agents in parallel and fans back in to an itinerary composer. Live Duffel, OpenTripMap and OpenWeather data, dual-key Groq failover with an Ollama fallback, and every node traced in LangSmith. Built in Streamlit, with a React + Express port.',
    stack: ['LangGraph', 'LangSmith', 'Groq', 'Streamlit', 'React', 'Duffel API'],
    metric: { value: '4', label: 'agents in parallel' },
    url: `${GH}/travel-assistant`,
  },
  {
    id: 'taskqa',
    n: '06',
    title: 'Task Manager with AI QA',
    hook: 'LLMs draft the test cases. Humans approve them. Nothing runs unreviewed.',
    body: 'Generates positive, negative, validation, boundary and business-rule test cases for any task, then enforces Draft → Approve → Execute: unapproved cases can’t run. Pick Ollama, Groq or Gemini explicitly, or let auto mode fall back through them in order. Angular 22 with SSR, Spring Boot 4, PostgreSQL and Playwright end-to-end tests.',
    stack: ['Spring Boot 4', 'Angular SSR', 'PostgreSQL', 'Ollama', 'Groq', 'Gemini'],
    metric: { value: '3', label: 'LLM providers' },
    url: `${GH}/task-manager`,
  },
  {
    id: 'research',
    n: '07',
    title: 'Research Assistant with Memory',
    hook: 'Drop in URLs. Ask questions across all of them like they’re one document.',
    body: 'n8n webhook ingestion (with a direct backend fallback) scrapes, chunks and embeds pages locally with Ollama into ChromaDB. A citation-backed RAG on FastAPI answers with Groq and fails over to local Ollama. Chat sessions persist in SQLite, the full Q&A exports to PDF, and it runs with React or Streamlit front ends via Docker Compose.',
    stack: ['n8n', 'FastAPI', 'ChromaDB', 'Ollama', 'Groq', 'React', 'Docker'],
    metric: { value: '2', label: 'front ends' },
    url: `${GH}/Research-Assistant-With-Memory`,
  },
  {
    id: 'voice',
    n: '08',
    title: 'Voice Assistant',
    hook: 'Speak, and your words are typed into whatever window has focus. Nothing leaves the machine.',
    body: 'Offline, real-time dictation for the Linux desktop. Silero VAD cuts speech at pauses so each sentence is transcribed whole, by NVIDIA Parakeet (English) or faster-whisper (about 100 languages), on the CPU. It types through a virtual keyboard or the desktop portal on Wayland and X11, with a hotkey daemon, push-to-talk, voice commands, a personal vocabulary and optional cleanup by a local Ollama model. A built-in benchmark measures word error rate, speed and memory: Parakeet scored 2.9% on a laptop CPU, faster than real time. 58 tests and CI.',
    stack: ['Python', 'Parakeet', 'faster-whisper', 'Silero VAD', 'Ollama', 'pytest'],
    metric: { value: '2.9%', label: 'word error rate, laptop CPU' },
    url: `${GH}/voice-assistant`,
  },
  {
    id: 'quickbite',
    n: '09',
    title: 'QuickBite COO Dashboard',
    tag: 'Snowflake · Cortex Code',
    hook: 'Refunds jumped 40%. One page shows the COO why, and what it isn’t.',
    body: 'A root-cause dashboard in Streamlit on Snowflake, built from Snowflake’s Cortex Code hands-on workshop, over its food-delivery dataset. It walks from the headline numbers down to the cause: one rider-assignment release that pulled riders from about 6 km away in a single Bengaluru zone, which explains 78% of the increase. It tests and rules out a launch that happened the same week, then backs the finding with customer support chats classified and summarised in SQL by Snowflake Cortex AI (AI_CLASSIFY, AI_SUMMARIZE_AGG), run once as a batch so the page never re-runs a model. Aggregation is pushed down to the warehouse, queries are parameterised and results are cached.',
    stack: ['Snowflake', 'Cortex AI', 'Streamlit', 'Altair', 'pandas', 'SQL'],
    metric: { value: '78%', label: 'of the spike traced to one zone' },
    url: `${GH}/quickbite-coo-dashboard`,
  },
];

/** The three projects the recruiters' one-minute view leads with. TODO(vinay): confirm the pick. */
export const FEATURED = ['context-layer', 'kbms', 'travel'];

export type ArchiveItem = { name: string; what: string; stack: string; kind: 'AI' | 'Java' | 'Web' | 'ML'; url: string; live?: string };

export const ARCHIVE: ArchiveItem[] = [
  { name: 'yt-summarizer', what: 'MCP server: YouTube transcripts as tools, resources and prompts', stack: 'FastMCP', kind: 'AI', url: `${GH}/yt-summarizer` },
  { name: 'Multi-Agent Research System', what: 'Search → read → write → critique, self-reviewing reports', stack: 'LangChain, Groq', kind: 'AI', url: `${GH}/Multi-agent-research-system` },
  { name: 'n8n Workflows', what: 'Zero-paid-API Maps lead scraper, Google-tools AI agent', stack: 'n8n, Make, Groq', kind: 'AI', url: `${GH}/n8n-workflows` },
  { name: 'Doc-Intelligent', what: 'Classify → extract → summarise, with human verification', stack: 'Spring Boot, Ollama', kind: 'AI', url: `${GH}/Doc-Intelligent` },
  { name: 'Chat with Files', what: 'Talk to PDFs, DOCX and XLSX with local models', stack: 'Spring Boot, Angular', kind: 'AI', url: `${GH}/Chat_with_files` },
  { name: 'LangChain4j RAG Document Ingestion', what: 'Extracts 8 document formats and splits them into RAG-ready chunks; CLI + library', stack: 'Java, LangChain4j', kind: 'AI', url: `${GH}/langchain4j-rag-document-ingestion` },
  { name: 'AI Resume Analyzer', what: 'ATS-style resume vs. JD scoring in ~2 s', stack: 'FastAPI, Groq', kind: 'AI', url: `${GH}/Ai_Resume_Analyzer` },
  { name: 'Hybrid Search RAG', what: 'The original RRF hybrid-search prototype', stack: 'FastAPI, Chroma', kind: 'AI', url: `${GH}/Hybrid_Search_RAG_over_Internal_Docs` },
  { name: 'AI Travel Planner', what: 'Where it all started: the first Gen AI project', stack: 'FastAPI, Groq', kind: 'AI', url: `${GH}/Travel_Planner` },
  { name: 'TeamTask Manager', what: 'Team task management', stack: 'Spring Boot, React', kind: 'Java', url: `${GH}/TeamTask-Manager`, live: 'https://team-task-manager-seven-jade.vercel.app' },
  { name: 'E-Commerce Website', what: '30+ endpoints, JWT RBAC, Razorpay payments', stack: 'Spring Boot, React', kind: 'Java', url: `${GH}/E-Commerce_Website` },
  { name: 'Insight Admin Panel', what: 'Full-stack admin dashboard', stack: 'Spring Boot, Angular, MySQL', kind: 'Java', url: `${GH}/insight-admin-panel` },
  { name: 'ZymSync', what: 'Gym management: auth, profiles, mailing, Actuator monitoring', stack: 'Spring Boot, Angular', kind: 'Java', url: `${GH}/Zym-Management-System` },
  { name: 'SympAI', what: 'Symptom-based disease prediction at 85% accuracy + nearby hospitals', stack: 'Flask, scikit-learn', kind: 'ML', url: `${GH}/Sympai`, live: 'https://sym-ai-v8.vercel.app' },
  { name: 'Music Recommendation System', what: 'NLP query analysis + knowledge-graph recommendations', stack: 'Python, NLTK', kind: 'ML', url: `${GH}/Music-Recommendation-System` },
  { name: 'Weather Analysis', what: 'Cleaning, correlation analysis and visualisation of weather data', stack: 'Pandas, Matplotlib', kind: 'ML', url: `${GH}/Weather_analysis` },
  { name: 'Scale Blueprint', what: 'System design course you watch run: 29 topics, 19 live simulations, 10 case studies', stack: 'HTML, CSS, JavaScript', kind: 'Web', url: `${GH}/scale-blueprint-lab` },
  { name: 'E-commerce Storefront', what: 'Deployed storefront front end', stack: 'JavaScript', kind: 'Web', url: `${GH}/E-commerce`, live: 'https://e-commerce-smoky-delta-84.vercel.app' },
  { name: 'Coffee Shop Admin', what: 'Back-end admin for a coffee shop’s products', stack: 'Flask, SQLAlchemy', kind: 'Web', url: `${GH}/coffee` },
];

export type Commit = { hash: string; from: string; to: string; role: string; org: string; where?: string; notes: string[]; head?: boolean };

export const JOURNEY: Commit[] = [
  {
    hash: 'a7f3e91',
    from: 'Sep 2026',
    to: 'now',
    role: 'Applied AI Engineer',
    org: 'Lifetrenz',
    where: 'Bengaluru',
    notes: [],
    head: true,
  },
  {
    hash: '5c21d08',
    from: 'Apr 2026',
    to: 'Aug 2026',
    role: 'Gen AI Intern',
    org: 'Dr. Reddy’s Foundation',
    notes: [],
  },
  {
    hash: 'e04b6ac',
    from: 'Jul 2025',
    to: 'Dec 2025',
    role: 'Frontend Developer · Infosys.com',
    org: 'NeoSOFT',
    where: 'Infosys client location',
    notes: [
      'Raised WCAG 2.1 AA compliance across 2,200+ Infosys.com pages.',
      'ARIA, semantic HTML, keyboard navigation and focus management for screen readers.',
      'Built reusable, accessible Adobe AEM components and templates.',
      'Shipped an AI Text-to-Speech feature for visually impaired users with the Java and AEM teams.',
    ],
  },
  {
    hash: '9d8e1f2',
    from: 'Mar 2025',
    to: 'Jun 2025',
    role: 'Java Full-Stack Trainee',
    org: 'EduBridge × Capgemini Digital Academy',
    where: 'Bangalore',
    notes: ['Three-month full-stack Java program, hands-on with Java-based applications.'],
  },
  {
    hash: '3b7c4d5',
    from: 'Aug 2023',
    to: 'Sep 2024',
    role: 'Python Full-Stack & Data Analysis Intern',
    org: 'Techno-hub Foundation · APSSDC',
    notes: [
      'Flask + SQLAlchemy back-end admin for a coffee shop on MySQL.',
      'Pandas / NumPy / Matplotlib preprocessing and correlation analysis for meteorological data.',
    ],
  },
  {
    hash: '0000001',
    from: '',
    to: 'May 2025',
    role: 'B.Tech, Data Science Engineering',
    org: 'Sri Venkateswara College of Engineering and Technology',
    notes: ['CGPA 7.69 · College hackathon runner-up.'],
  },
];

export const METRICS = [
  // live when the build could read GitHub; the typed-in number otherwise
  { value: LIVE.repos ?? 56, suffix: '', label: 'original repos on GitHub', src: 'profile', live: !!LIVE.repos },
  { value: 237, suffix: '', label: 'green tests on one rate-limiter', src: 'redis' },
  { value: 2200, suffix: '+', label: 'Infosys.com pages made accessible', src: 'profile' },
  { value: 19, suffix: '', label: 'MCP tools in Context Layer', src: 'context-layer' },
  { value: 6, suffix: '', label: 'atomic Redis rate-limit algorithms', src: 'redis' },
  { value: 39, suffix: '', label: 'LinkedIn write-ups, learning in public', src: 'linkedin' },
];

export const LOOP = [
  { k: 'retrieve', title: 'Retrieve', text: 'Dense + sparse, fused with RRF. pgvector, ChromaDB, BM25, SurrealDB. The model only sees what earned its place in the context window.' },
  { k: 'reason', title: 'Reason', text: 'LangGraph state graphs with explicit routers, tools and memory. Deterministic where it matters, agentic where it pays.' },
  { k: 'cite', title: 'Cite', text: 'Every answer points at the exact chunk it came from. If it can’t cite, it doesn’t answer.' },
  { k: 'measure', title: 'Measure', text: 'Retrieval evals with MRR and recall@k, LangSmith traces, Testcontainers suites, human-in-the-loop review. Vibes are not a metric.' },
];

export const STACK = [
  'LangGraph', 'LangChain', 'LangChain4j', 'LangSmith', 'MCP', 'FastMCP', 'Ollama', 'Groq', 'Gemini', 'pgvector', 'ChromaDB', 'SurrealDB', 'Neo4j', 'Redis',
  'Spring Boot', 'Java', 'Python', 'FastAPI', 'Angular', 'React', 'TypeScript', 'n8n', 'Docling', 'PostgreSQL', 'MySQL', 'Adobe AEM',
];

export const PROOF = {
  wins: [
    { title: 'Beyond GenAI hackathon · Part 1', text: 'Amadeus × Contentstack. Shipped the Enterprise RAG Assistant.', src: 'rag' },
    { title: 'Beyond GenAI hackathon · Part 2', text: 'Shipped the AI Travel Assistant, then helped run the event.', src: 'travel' },
    { title: 'Neo4j Agentic AI Workshop', text: 'Volunteer mentor for Cypher and GraphRAG.', src: 'profile' },
    { title: 'Open Source Connect India 2026', text: 'Contributor.', src: 'profile' },
    { title: 'Snowflake Cortex Code Hands-on', text: 'Hands-on workshop by Snowflake, 31 October 2026. The QuickBite COO Dashboard came out of it.', src: 'quickbite' },
  ],
  certs: [
    { title: 'Neo4j Certified Professional', by: 'Neo4j', note: 'Cleared at 3 AM, taught Cypher at the workshop that same day.' },
    { title: 'Model Context Protocol', by: 'Anthropic' },
    { title: 'Agent Skills', by: 'Anthropic' },
    { title: 'Claude Code 101', by: 'Anthropic' },
    { title: 'Claude 101', by: 'Anthropic' },
    { title: 'Java Full Stack', by: 'Capgemini Digital Academy' },
    { title: 'Computer Vision 101', by: 'Infosys Springboard' },
    { title: 'Project Management Fundamentals', by: 'IBM SkillsBuild' },
  ],
  rooms: ['AI Dev Circle', 'KSUG.AI', 'null | OWASP', 'Claude Community BLR', 'Snowflake World Tour', 'IBM Bob-a-thon', 'n8n Builder Sessions', 'Local AI & Infra Meetup', 'Self-Learning Agents Mixer', 'Bengaluru Tech Week 2026'],
  writing: ['Inference engineering', 'Agent memory', 'Self-hosting SLMs', 'MCP server design', 'Honest reviews of AI coding tools'],
};

// ---------------------------------------------------------------------------
// Case studies. Built only from what the project write-ups above already say: each design decision
// keeps its reason when the write-up gives one, and nothing is added that isn't written there.
// TODO(vinay): for each project, the hardest problem, what you would change, and screenshots.
// ---------------------------------------------------------------------------

/** A step in a system's request path. `col` runs left to right; `row` stacks steps that run side by side. */
export type FlowNode = { id: string; label: string; sub?: string; col: number; row?: number };
/** `from → to`. A dashed edge is a fallback or a side path, not the main request. */
export type FlowEdge = { from: string; to: string; label?: string; dashed?: boolean };
export type Study = {
  /** What the diagram shows, in one line, for screen readers and the caption. */
  path: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  decisions: { what: string; why?: string }[];
  measured: string[];
};

export const STUDIES: Record<string, Study> = {
  'context-layer': {
    path: 'A coding agent calls the MCP server; a search over the ledger fuses full-text and vector results and returns a context that fits the token budget.',
    nodes: [
      { id: 'agent', label: 'Coding agent', sub: 'Codex · Copilot · Cursor · Claude', col: 0 },
      { id: 'mcp', label: 'MCP server', sub: '19 tools', col: 1 },
      { id: 'fts', label: 'Full-text', sub: 'BM25', col: 2, row: -0.6 },
      { id: 'vec', label: 'Vectors', sub: 'bge-small, local', col: 2, row: 0.6 },
      { id: 'rrf', label: 'RRF fusion', col: 3 },
      { id: 'ctx', label: 'Context', sub: 'token-budgeted', col: 4 },
      { id: 'db', label: 'Ledger', sub: 'SurrealDB', col: 2, row: 1.8 },
    ],
    edges: [
      { from: 'agent', to: 'mcp' }, { from: 'mcp', to: 'fts' }, { from: 'mcp', to: 'vec' },
      { from: 'fts', to: 'rrf' }, { from: 'vec', to: 'rrf' }, { from: 'rrf', to: 'ctx' },
      { from: 'mcp', to: 'db', label: 'handoffs, decisions', dashed: true },
    ],
    decisions: [
      { what: 'Memory that belongs to the project, not to one model or tool', why: 'AI work loses momentum when the conversation gets too long, the model changes, or you switch platforms.' },
      { what: 'A ledger of settled decisions and dead ends, with handoff lineage', },
      { what: 'Full-text, vector and hybrid search, fused with RRF' },
      { what: 'Local bge-small embeddings', why: 'No API key needed.' },
      { what: 'Adapters for Codex, OpenCode, GitHub Copilot, Cursor and Claude Desktop' },
    ],
    measured: ['A retrieval-evaluation harness reports MRR, recall@k and hit rate.'],
  },
  kbms: {
    path: 'Documents are ingested and chunked by Apache Tika; a question is filtered by role in SQL, searched by full-text and pgvector, and answered with citations from the retrieved rows.',
    nodes: [
      { id: 'doc', label: 'Documents', col: 0, row: -0.7 },
      { id: 'tika', label: 'Apache Tika', sub: 'ingest + chunk', col: 1, row: -0.7 },
      { id: 'q', label: 'Question', sub: 'JWT, role', col: 0, row: 0.7 },
      { id: 'pg', label: 'PostgreSQL', sub: 'full-text + pgvector', col: 2 },
      { id: 'role', label: 'Role filter', sub: 'in SQL', col: 1, row: 0.7 },
      { id: 'llm', label: 'Ollama', sub: 'local answer', col: 3 },
      { id: 'ans', label: 'Answer', sub: 'cites retrieved rows', col: 4 },
    ],
    edges: [
      { from: 'doc', to: 'tika' }, { from: 'tika', to: 'pg', label: 'embed' }, { from: 'q', to: 'role' },
      { from: 'role', to: 'pg' }, { from: 'pg', to: 'llm' }, { from: 'llm', to: 'ans' },
    ],
    decisions: [
      { what: 'Answer only from what was retrieved, and show the exact chunks', why: 'Citations are built from the retrieved rows.' },
      { what: 'Admin / Editor / Viewer roles enforced on the backend, with visibility filtered in SQL' },
      { what: 'The embedding dimension is checked at startup', why: 'So a wrong model can’t corrupt the index.' },
      { what: 'Local Ollama embeddings and answers by default' },
      { what: 'Audit log, Flyway migrations and JWT auth' },
    ],
    measured: [],
  },
  redis: {
    path: 'Requests from two separate JVMs share one Redis; an atomic algorithm per policy either allows the request or answers 429 with Retry-After.',
    nodes: [
      { id: 'a', label: 'JVM 1', sub: 'Spring Boot', col: 0, row: -0.7 },
      { id: 'b', label: 'JVM 2', sub: 'Spring Boot', col: 0, row: 0.7 },
      { id: 'pol', label: 'Policy group', sub: 'admin-managed', col: 1 },
      { id: 'redis', label: 'Redis 7', sub: '6 atomic algorithms', col: 2 },
      { id: 'ok', label: '200', sub: 'allowed', col: 3, row: -0.7 },
      { id: 'no', label: '429', sub: 'Retry-After, X-RateLimit-*', col: 3, row: 0.7 },
      { id: 'down', label: 'Redis down', sub: 'fail-open or fail-closed', col: 2, row: 1.9 },
    ],
    edges: [
      { from: 'a', to: 'pol' }, { from: 'b', to: 'pol' }, { from: 'pol', to: 'redis' },
      { from: 'redis', to: 'ok' }, { from: 'redis', to: 'no' }, { from: 'pol', to: 'down', label: 'per policy', dashed: true },
    ],
    decisions: [
      { what: 'Six algorithms: fixed window, exact sliding window, sliding-window counter, token bucket, leaky-bucket policing and concurrency leases' },
      { what: 'Each algorithm is atomic in Redis', why: 'The limit holds across two separate JVMs: the first 429 comes at request 101 for a limit of 100.' },
      { what: 'Fail-open or fail-closed, chosen per policy, when Redis dies' },
      { what: 'Standard 429 headers: Retry-After and X-RateLimit-*' },
      { what: 'An Angular console that shows the limit being hit live' },
    ],
    measured: ['153 backend and 84 frontend tests, backed by Testcontainers.', 'First 429 at request 101 for a limit of 100, across two JVMs.'],
  },
  rag: {
    path: 'Docling turns documents into chunks; ChromaDB and BM25 each rank them, and a weighted RRF engine fuses the two into one ranking for a cited answer.',
    nodes: [
      { id: 'doc', label: 'Documents', sub: 'PDF · DOCX · MD · TXT', col: 0 },
      { id: 'dl', label: 'Docling', sub: 'layout-aware', col: 1 },
      { id: 'dense', label: 'ChromaDB', sub: 'dense', col: 2, row: -0.6 },
      { id: 'sparse', label: 'BM25', sub: 'sparse', col: 2, row: 0.6 },
      { id: 'rrf', label: 'Weighted RRF', sub: 'live sliders', col: 3 },
      { id: 'ans', label: 'Cited answer', sub: 'score inspector', col: 4 },
    ],
    edges: [
      { from: 'doc', to: 'dl' }, { from: 'dl', to: 'dense' }, { from: 'dl', to: 'sparse' },
      { from: 'dense', to: 'rrf' }, { from: 'sparse', to: 'rrf' }, { from: 'rrf', to: 'ans' },
    ],
    decisions: [
      { what: 'Semantic and keyword search both, fused', why: 'Semantic or keyword? Both, fused and tunable live.' },
      { what: 'A hand-written, weighted Reciprocal Rank Fusion engine' },
      { what: 'Live sliders for the retriever weights and the RRF constant' },
      { what: 'A score inspector that breaks every chunk’s rank down by retriever' },
      { what: 'Layout-aware Docling ingestion for PDF, DOCX, Markdown and text' },
    ],
    measured: [],
  },
  travel: {
    path: 'An LLM router turns a chat message into a trip request; a LangGraph state graph fans out to four agents in parallel and fans back in to an itinerary composer.',
    nodes: [
      { id: 'chat', label: 'Chat message', col: 0 },
      { id: 'router', label: 'LLM router', col: 1 },
      { id: 'fl', label: 'Flights', col: 2, row: -1.5 },
      { id: 'ho', label: 'Hotels', col: 2, row: -0.5 },
      { id: 'we', label: 'Weather', col: 2, row: 0.5 },
      { id: 'ac', label: 'Activities', col: 2, row: 1.5 },
      { id: 'comp', label: 'Itinerary', sub: 'composer', col: 3 },
    ],
    edges: [
      { from: 'chat', to: 'router', label: 'structured request' }, { from: 'router', to: 'fl' }, { from: 'router', to: 'ho' },
      { from: 'router', to: 'we' }, { from: 'router', to: 'ac' }, { from: 'fl', to: 'comp' }, { from: 'ho', to: 'comp' },
      { from: 'we', to: 'comp' }, { from: 'ac', to: 'comp' },
    ],
    decisions: [
      { what: 'An LLM router in front, a deterministic LangGraph state graph behind it' },
      { what: 'Flight, hotel, weather and activity agents run in parallel, then fan back in' },
      { what: 'Live Duffel, OpenTripMap and OpenWeather data' },
      { what: 'Dual-key Groq failover, with an Ollama fallback' },
      { what: 'Every node traced in LangSmith' },
      { what: 'Built in Streamlit, with a React + Express port' },
    ],
    measured: [],
  },
  taskqa: {
    path: 'An LLM drafts test cases for a task; a person approves them, and only approved cases can run.',
    nodes: [
      { id: 'task', label: 'Task', col: 0 },
      { id: 'llm', label: 'LLM', sub: 'Ollama · Groq · Gemini', col: 1 },
      { id: 'draft', label: 'Draft', sub: '5 kinds of test case', col: 2 },
      { id: 'ok', label: 'Approve', sub: 'a person', col: 3 },
      { id: 'run', label: 'Execute', col: 4 },
    ],
    edges: [
      { from: 'task', to: 'llm' }, { from: 'llm', to: 'draft' }, { from: 'draft', to: 'ok' }, { from: 'ok', to: 'run' },
    ],
    decisions: [
      { what: 'Draft → Approve → Execute', why: 'Unapproved cases can’t run: nothing runs unreviewed.' },
      { what: 'Positive, negative, validation, boundary and business-rule cases for any task' },
      { what: 'Pick Ollama, Groq or Gemini, or let auto mode fall back through them in order' },
      { what: 'Angular 22 with SSR, Spring Boot 4 and PostgreSQL' },
    ],
    measured: ['Playwright end-to-end tests.'],
  },
  research: {
    path: 'URLs come in through an n8n webhook, are scraped, chunked and embedded locally into ChromaDB; a FastAPI RAG answers across all of them with citations.',
    nodes: [
      { id: 'urls', label: 'URLs', col: 0 },
      { id: 'n8n', label: 'n8n webhook', sub: 'or direct backend', col: 1 },
      { id: 'emb', label: 'Scrape · chunk · embed', sub: 'Ollama, local', col: 2 },
      { id: 'chroma', label: 'ChromaDB', col: 3 },
      { id: 'rag', label: 'RAG on FastAPI', sub: 'Groq → Ollama', col: 4 },
      { id: 'ans', label: 'Cited answer', sub: 'SQLite · PDF export', col: 5 },
    ],
    edges: [
      { from: 'urls', to: 'n8n' }, { from: 'n8n', to: 'emb' }, { from: 'emb', to: 'chroma' }, { from: 'chroma', to: 'rag' }, { from: 'rag', to: 'ans' },
    ],
    decisions: [
      { what: 'n8n webhook ingestion, with a direct backend fallback' },
      { what: 'Embeddings made locally with Ollama' },
      { what: 'Answers from Groq, failing over to local Ollama' },
      { what: 'Chat sessions kept in SQLite; the full Q&A exports to PDF' },
      { what: 'React or Streamlit front ends, run with Docker Compose' },
    ],
    measured: [],
  },
  voice: {
    path: 'Silero VAD cuts speech at pauses; Parakeet or faster-whisper transcribes each sentence on the CPU, and the text is typed into the focused window.',
    nodes: [
      { id: 'mic', label: 'Microphone', sub: 'hotkey, push-to-talk', col: 0 },
      { id: 'vad', label: 'Silero VAD', sub: 'cuts at pauses', col: 1 },
      { id: 'asr', label: 'Parakeet', sub: 'or faster-whisper, CPU', col: 2 },
      { id: 'clean', label: 'Cleanup', sub: 'local Ollama, optional', col: 3 },
      { id: 'type', label: 'Focused window', sub: 'Wayland · X11', col: 4 },
    ],
    edges: [
      { from: 'mic', to: 'vad' }, { from: 'vad', to: 'asr', label: 'whole sentence' }, { from: 'asr', to: 'clean' }, { from: 'clean', to: 'type' },
    ],
    decisions: [
      { what: 'Offline and on the CPU', why: 'Nothing leaves the machine.' },
      { what: 'Silero VAD cuts speech at pauses', why: 'So each sentence is transcribed whole.' },
      { what: 'NVIDIA Parakeet for English, faster-whisper for about 100 languages' },
      { what: 'Types through a virtual keyboard or the desktop portal, on Wayland and X11' },
      { what: 'Voice commands, a personal vocabulary and optional cleanup by a local model' },
    ],
    measured: ['A built-in benchmark measures word error rate, speed and memory.', 'Parakeet: 2.9% word error rate on a laptop CPU, faster than real time.', '58 tests and CI.'],
  },
  quickbite: {
    path: 'The page walks from headline numbers in Snowflake down to one zone and one release; support chats are classified and summarised once, in SQL, by Cortex AI.',
    nodes: [
      { id: 'data', label: 'Snowflake', sub: 'food-delivery data', col: 0 },
      { id: 'agg', label: 'Aggregation', sub: 'pushed to the warehouse', col: 1 },
      { id: 'head', label: 'Headline', sub: 'refunds +40%', col: 2 },
      { id: 'cause', label: 'Root cause', sub: 'one zone, one release: 78%', col: 3 },
      { id: 'chats', label: 'Support chats', col: 1, row: 1.4 },
      { id: 'cortex', label: 'Cortex AI', sub: 'AI_CLASSIFY · AI_SUMMARIZE_AGG', col: 2, row: 1.4 },
      { id: 'page', label: 'Streamlit page', sub: 'cached', col: 4 },
    ],
    edges: [
      { from: 'data', to: 'agg' }, { from: 'agg', to: 'head' }, { from: 'head', to: 'cause' }, { from: 'cause', to: 'page' },
      { from: 'data', to: 'chats', dashed: true }, { from: 'chats', to: 'cortex', label: 'one batch' }, { from: 'cortex', to: 'cause', label: 'backs it' },
    ],
    decisions: [
      { what: 'Walk from the headline numbers down to the cause' },
      { what: 'Test, and rule out, a launch that happened the same week' },
      { what: 'Support chats classified and summarised in SQL by Cortex AI, run once as a batch', why: 'So the page never re-runs a model.' },
      { what: 'Aggregation pushed down to the warehouse, queries parameterised, results cached' },
    ],
    measured: ['One rider-assignment release, in a single Bengaluru zone, explains 78% of the increase.'],
  },
};
