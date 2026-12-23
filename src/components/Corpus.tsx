import { forwardRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  CHAPTERS, CHUNKS, CLUSTERS, DOTS, MAP, chunk, clusterOf, dotOf, freeAnswer, search, tokensOf,
  type Chapter, type Chunk, type Hit, type Kind, type Seg,
} from '../corpus';
import { askModel, parseAnswer } from '../ask';
import { PROFILE, SOURCES, pose, sourceIndex } from '../data';
import { reducedMotion, useClock } from '../hooks';
import { CORPUS_READY } from '../sections';
import { Connect } from './Connect';
import { Evals } from './Evals';
import { ArrowUpRight } from './ui';
import { askedInUrl, openStudy, setAskedInUrl } from '../route';

type View = {
  key: string;
  q: string;
  kinds: Kind[] | null;
  cards: Chunk[];
  lit: Set<string>;
  answer: Seg[];
  hits?: Map<string, Hit>;
  ms?: number;
  typed: boolean; // a guided question types itself out; a visitor's own doesn't
  pending?: boolean; // retrieval is done, the model is still writing
  ai?: { ms: number; kept: number; total: number; sources: number }; // a model wrote this, and every claim passed the citation check
};

type Actions = { onOpen: (c: Chunk) => void; onCopy: () => void; tee: string };

const BUDGET = 4096;
const TRY = ['langgraph', 'redis', 'accessibility', 'mcp', 'hackathon', 'spring boot'];
const wideQuery = '(min-width: 1000px)';

const chapterView = (ch: Chapter): View => ({
  key: `ch-${ch.id}`,
  q: ch.q,
  kinds: ch.kinds,
  cards: ch.cards.map(chunk),
  lit: new Set(CHUNKS.filter((c) => ch.kinds.includes(c.kind)).map((c) => c.id)),
  answer: ch.answer,
  typed: true,
});

let runs = 0;
const askView = (q: string): View => {
  const r = search(q);
  return {
    key: `q-${++runs}`,
    q,
    kinds: null,
    cards: r.hits.map((h) => h.c),
    lit: new Set(r.hits.map((h) => h.c.id)),
    answer: freeAnswer(r),
    hits: new Map(r.hits.map((h) => [h.c.id, h])),
    ms: r.ms,
    typed: false,
  };
};

/** A visitor's question: retrieval shows at once, then a model answers from those chunks. Any failure keeps the retrieval-only answer. */
function useAsked() {
  const [asked, setAsked] = useState<View | null>(null);
  const seq = useRef(0);
  const ask = useCallback((q: string) => {
    setAskedInUrl(q);
    const v = askView(q);
    const mine = ++seq.current;
    if (!v.cards.length) return setAsked(v);
    setAsked({ ...v, pending: true });
    const ids = v.cards.map((c) => c.id);
    askModel(q, ids).then((r) => {
      if (seq.current !== mine) return;
      const p = r && parseAnswer(r.text, ids);
      setAsked(p && r ? { ...v, answer: p.segs, ai: { ms: r.ms, kept: p.kept, total: p.total, sources: p.sources } } : { ...v });
    });
  }, []);
  const clear = useCallback(() => { seq.current += 1; setAsked(null); setAskedInUrl(null); }, []);
  return [asked, ask, clear] as const;
}

// Group cards point at the dots they gather.
const GROUP_DOTS: Record<string, string> = { 'g-stack': 'tl-', 'g-certs': 'ct-', 'g-rooms': 'rm-', 'g-writing': 'wr-' };
const anchorOf = (c: Chunk) => {
  const d = dotOf.get(c.id);
  if (d) return d;
  const pre = GROUP_DOTS[c.id];
  const ds = pre ? DOTS.filter((x) => x.id.startsWith(pre)) : [];
  if (!ds.length) return null;
  return { x: ds.reduce((s, x) => s + x.x, 0) / ds.length, y: ds.reduce((s, x) => s + x.y, 0) / ds.length };
};

const wordsIn = (segs: Seg[]) =>
  segs.reduce((n, s) => n + (typeof s === 'string' ? s.split(/\s+/).filter(Boolean).length : 'b' in s ? s.b.split(/\s+/).length : 1), 0);

// ---------------------------------------------------------------------------

export function Corpus({ tee, onCopy }: { tee: string; onCopy: () => void }) {
  const [wide, setWide] = useState(() => matchMedia(wideQuery).matches);
  const [open, setOpen] = useState<Chunk | null>(null);
  useEffect(() => {
    const m = matchMedia(wideQuery);
    const f = () => setWide(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  const act: Actions = { onOpen: setOpen, onCopy, tee };
  const section = useRef<HTMLElement>(null);
  // Loaded after the hero: tell the nav its anchors exist, and finish a jump to one of them.
  useEffect(() => {
    dispatchEvent(new Event(CORPUS_READY));
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && id !== 'top' && section.current?.querySelector(`[id="${CSS.escape(id)}"]`)) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }, []);
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const root = document.documentElement;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) root.dataset.zone = 'corpus';
      else delete root.dataset.zone;
    }, { rootMargin: '0px 0px -94% 0px' });
    io.observe(el);
    return () => { io.disconnect(); delete root.dataset.zone; };
  }, []);

  return (
    <section className="corpus" id="corpus" ref={section} aria-labelledby="corpus-title">
      <header className="corpus-intro wrap">
        <p className="mono c-kicker"><span>(02)</span> Inside the thinking cap</p>
        <h2 id="corpus-title">
          Everything I’ve built, <span className="serif">indexed.</span>
        </h2>
        <div className="corpus-lede">
          <p>
            The rest of this page is a small retrieval system over my work. {CHUNKS.length} chunks, real BM25 and vector
            search, running in your browser. Scroll and it asks the obvious questions, then answers with citations.
            Or ask it your own.
          </p>
          <dl className="mono">
            <div><dt>chunks</dt><dd>{CHUNKS.length}</dd></div>
            <div><dt>clusters</dt><dd>{CLUSTERS.length}</dd></div>
            <div><dt>questions</dt><dd>{CHAPTERS.length}</dd></div>
            <div><dt>graded</dt><dd><a href="#evals">below ↓</a></dd></div>
          </dl>
        </div>
      </header>
      {wide ? <Stage {...act} /> : <Steps {...act} />}
      <Evals />
      <Connect />
      {open && <Inspector c={open} onClose={() => setOpen(null)} {...act} />}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Desktop: a pinned stage. Scrolling steps through the questions.

function Stage(act: Actions) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const map = useRef<SVGSVGElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const cardEls = useRef(new Map<string, HTMLElement>());
  const [ci, setCi] = useState(0);
  const [asked, askIt, clearAsked] = useAsked();
  const [draft, setDraft] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = track.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const step = (r.height - innerHeight) / CHAPTERS.length;
        setCi(Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(-r.top / step))));
      });
    };
    on();
    addEventListener('scroll', on, { passive: true });
    const bump = () => setSize((s) => s + 1);
    const ro = new ResizeObserver(() => { on(); bump(); });
    const st = stage.current;
    if (st) { ro.observe(st); st.addEventListener('scroll', bump, true); }
    return () => { removeEventListener('scroll', on); ro.disconnect(); st?.removeEventListener('scroll', bump, true); cancelAnimationFrame(raf); };
  }, []);

  // A question in the address (?q=…) is asked on arrival. Read before the effect below clears it.
  const [arrived] = useState(askedInUrl);

  // Scrolling to another question drops the visitor's own.
  useEffect(() => { clearAsked(); setDraft(null); }, [ci, clearAsked]);

  useEffect(() => {
    if (!arrived) return;
    document.getElementById(`q-${CHAPTERS[0].id}`)?.scrollIntoView({ behavior: 'instant' });
    const t = setTimeout(() => { setDraft(arrived); askIt(arrived); }, 120);
    return () => clearTimeout(t);
  }, [arrived, askIt]);

  const view = useMemo(() => asked ?? chapterView(CHAPTERS[ci]), [asked, ci]);
  const { typed, phase, words } = usePlay(view);

  const ask = (q: string) => {
    if (!q.trim()) return;
    askIt(q.trim());
  };

  // Threads from each retrieved dot to its card, once the cards are in.
  const [links, setLinks] = useState<{ id: string; d: string }[]>([]);
  useLayoutEffect(() => {
    if (phase !== 'show') return setLinks([]);
    const st = stage.current?.getBoundingClientRect();
    const m = map.current?.getBoundingClientRect();
    if (!st || !m) return;
    const s = Math.min(m.width / MAP.w, m.height / MAP.h);
    const ox = m.left - st.left + (m.width - MAP.w * s) / 2;
    const oy = m.top - st.top + (m.height - MAP.h * s) / 2;
    setLinks(view.cards.flatMap((c) => {
      const el = cardEls.current.get(c.id);
      const a = anchorOf(c);
      if (!el || !a) return [];
      const r = el.getBoundingClientRect();
      const list = el.parentElement?.getBoundingClientRect();
      if (list && (r.top < list.top - 2 || r.top + 24 > list.bottom)) return [];
      const x1 = ox + a.x * s;
      const y1 = oy + a.y * s;
      const x2 = r.left - st.left;
      const y2 = r.top - st.top + Math.min(24, r.height / 2);
      const mx = x1 + (x2 - x1) * 0.55;
      return [{ id: c.id, d: `M${x1.toFixed(1)},${y1.toFixed(1)} C${mx.toFixed(1)},${y1.toFixed(1)} ${mx.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}` }];
    }));
  }, [view, phase, size]);

  const refCard = useCallback((id: string) => (el: HTMLElement | null) => {
    if (el) cardEls.current.set(id, el);
    else cardEls.current.delete(id);
  }, []);

  return (
    <div className="ctrack" ref={track} style={{ ['--n' as string]: CHAPTERS.length }}>
      {CHAPTERS.map((c, i) => (
        <span key={c.id} id={`q-${c.id}`} className="canchor" style={{ ['--i' as string]: i }} aria-hidden="true" />
      ))}
      <div className="cstage" ref={stage}>
        <div className="cbar-top">
          <form className="cquery" role="search" onSubmit={(e) => { e.preventDefault(); ask(draft ?? ''); }}>
            <label htmlFor="cq" className="mono">ask</label>
            <span className="cq-caret" aria-hidden="true">›</span>
            <input
              id="cq"
              ref={input}
              value={draft ?? typed}
              placeholder="ask me anything about my work…"
              autoComplete="off"
              spellCheck={false}
              onFocus={() => setDraft((d) => d ?? '')}
              onBlur={() => setDraft((d) => (d ? d : null))}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Escape') { setDraft(null); clearAsked(); input.current?.blur(); } }}
            />
            {phase === 'type' && draft === null && <span className="cq-cursor" aria-hidden="true" />}
            <button type="submit" className="mono">ask ↵</button>
          </form>
          <nav className="crail" aria-label="Questions">
            {CHAPTERS.map((c, i) => (
              <a key={c.id} href={`#q-${c.id}`} className={i === ci && !asked ? 'on' : ''}>
                <span className="mono">0{i + 1}</span>{c.nav}
              </a>
            ))}
          </nav>
        </div>

        <div className="cmap-wrap">
          <CorpusMap ref={map} view={view} phase={phase} hot={hot} onHot={setHot} onOpen={act.onOpen} />
          <p className="cmap-try mono">
            try
            {TRY.map((t) => <button key={t} onClick={() => { setDraft(t); ask(t); }}>{t}</button>)}
          </p>
        </div>

        <Panel view={view} phase={phase} words={words} hot={hot} onHot={setHot} refCard={refCard} {...act} />

        <svg className="clinks" aria-hidden="true">
          {links.map((l, i) => (
            <path key={`${view.key}-${l.id}`} d={l.d} pathLength={1} className={hot === l.id ? 'hot' : ''} style={{ ['--i' as string]: i }} />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** Types the question, then streams the answer a couple of words at a time. */
function usePlay(view: View, on = true) {
  const [typed, setTyped] = useState(on ? view.q : '');
  const [phase, setPhase] = useState<'type' | 'show'>(on ? 'show' : 'type');
  const [words, setWords] = useState(on ? Infinity : 0);
  useEffect(() => {
    if (!on) {
      setTyped('');
      setPhase('type');
      setWords(0);
      return;
    }
    if (reducedMotion()) {
      setTyped(view.q);
      setPhase('show');
      setWords(Infinity);
      return;
    }
    const total = wordsIn(view.answer);
    let id = 0;
    const stream = () => {
      setPhase('show');
      setWords(0);
      let w = 0;
      id = window.setInterval(() => {
        w += 2;
        setWords(w);
        if (w >= total) clearInterval(id);
      }, 34);
    };
    if (!view.typed) {
      setTyped(view.q);
      const t = window.setTimeout(stream, 60);
      return () => { clearTimeout(t); clearInterval(id); };
    }
    setTyped('');
    setPhase('type');
    let i = 0;
    let t = 0;
    id = window.setInterval(() => {
      i += 1;
      setTyped(view.q.slice(0, i));
      if (i >= view.q.length) {
        clearInterval(id);
        t = window.setTimeout(stream, 200);
      }
    }, 34);
    return () => { clearInterval(id); clearTimeout(t); };
  }, [view, on]);
  return { typed, phase, words };
}

// ---------------------------------------------------------------------------

type MapProps = {
  view: View | null; phase: string; hot: string | null; onHot: (id: string | null) => void; onOpen: (c: Chunk) => void;
  small?: boolean; onCluster?: (id: string) => void; zoom?: string | null;
};

const CorpusMapInner = ({ view, phase, hot, onHot, onOpen, small, onCluster, zoom }: MapProps, ref: Ref<SVGSVGElement>) => {
  const reach = useMemo(() => new Map(CLUSTERS.map((cl) => {
    const ds = DOTS.filter((d) => d.cluster === cl.id);
    return [cl.id, Math.max(...ds.map((d) => Math.hypot(d.x - cl.x, d.y - cl.y) + d.r))];
  })), []);
  const on = (id: string) => !!view && phase === 'show' && view.lit.has(id);
  const hotDot = hot ? dotOf.get(hot) : null;
  const hotChunk = hotDot ? CHUNKS.find((c) => c.id === hotDot.id) : null;
  const zc = zoom ? CLUSTERS.find((c) => c.id === zoom) : null;
  const zs = zc ? Math.min(3.2, (MAP.h * 0.44) / (reach.get(zc.id)! + 24)) : 1;
  const zt = zc ? `translate(${MAP.w / 2}px, ${MAP.h / 2}px) scale(${zs}) translate(${-zc.x}px, ${-zc.y}px)` : 'none';

  return (
    <svg ref={ref} className={`cmap${small ? ' small' : ''}`} viewBox={`0 0 ${MAP.w} ${MAP.h}`} preserveAspectRatio="xMidYMid meet" role="img"
      aria-label={`Map of ${CHUNKS.length} chunks in ${CLUSTERS.length} clusters: ${CLUSTERS.map((c) => c.label).join(', ')}`}>
      <g className="cmap-z" style={{ transform: zt }} data-zoom={zoom ?? undefined}>
      <g className="cmap-grid" aria-hidden="true">
        {[120, 240, 360].map((r) => <circle key={r} cx={MAP.w / 2} cy={MAP.h / 2} r={r} />)}
        <path d={`M${MAP.w / 2} 20V${MAP.h - 20}M20 ${MAP.h / 2}H${MAP.w - 20}`} />
      </g>
      {CLUSTERS.map((cl) => {
        const lit = DOTS.some((d) => d.cluster === cl.id && on(d.id));
        const n = DOTS.filter((d) => d.cluster === cl.id).length;
        const r = reach.get(cl.id)!;
        return (
          <g key={cl.id} className={`ccl${lit ? ' on' : ''}${onCluster ? ' go' : ''}${zoom === cl.id ? ' in' : ''}`} onClick={onCluster && !zoom ? () => onCluster(cl.id) : undefined}>
            <circle className="ccl-ring" cx={cl.x} cy={cl.y} r={r + 10} />
            <text x={cl.x} y={cl.y - r - 20} textAnchor="middle">{cl.label.toUpperCase()} <tspan>{n}</tspan></text>
          </g>
        );
      })}
      {DOTS.map((d) => {
        const c = CHUNKS.find((x) => x.id === d.id)!;
        return (
          <g key={d.id} className={`cfloat${zoom && d.cluster !== zoom ? ' out' : ''}`} style={{ ['--d' as string]: d.d }}>
            <circle
              className={`cdot k-${c.kind}${on(d.id) ? ' on' : ''}${hot === d.id ? ' hot' : ''}${zoom === d.cluster ? ' tap' : ''}`}
              cx={d.x}
              cy={d.y}
              r={d.r}
              onMouseEnter={() => onHot(d.id)}
              onMouseLeave={() => onHot(null)}
              onClick={onCluster && zoom !== d.cluster ? undefined : () => onOpen(c)}
            />
          </g>
        );
      })}
      </g>
      {hotDot && hotChunk && (
        <g className="ctip" transform={`translate(${hotDot.x},${hotDot.y - hotDot.r - 12})`} pointerEvents="none">
          <rect x={-(hotChunk.title.length * 7.4 + 20) / 2} y={-22} width={hotChunk.title.length * 7.4 + 20} height={26} rx={6} />
          <text textAnchor="middle" y={-4}>{hotChunk.title}</text>
        </g>
      )}
    </svg>
  );
};
const CorpusMap = forwardRef(CorpusMapInner);

// ---------------------------------------------------------------------------

type PanelProps = Actions & {
  view: View;
  phase: string;
  words: number;
  hot: string | null;
  onHot: (id: string | null) => void;
  refCard?: (id: string) => (el: HTMLElement | null) => void;
  swipe?: boolean; // phones: the cards sit in a row you swipe through
  onCite?: (id: string) => void; // phones: a citation points at its card instead of opening it
};

function Panel({ view, phase, words, hot, onHot, refCard, swipe, onCite, ...act }: PanelProps) {
  const shown = phase === 'show';
  const tok = shown ? view.cards.reduce((s, c) => s + tokensOf(c), 0) : 0;
  const num = new Map(view.cards.map((c, i) => [c.id, i + 1]));
  const writing = <span className="cthink mono">writing from {view.cards.length} source{view.cards.length === 1 ? '' : 's'}…</span>;
  return (
    <div className="cctx" aria-live="polite">
      <header className="cctx-head">
        <span className="mono">context window</span>
        <span className="mono"><b>{tok.toLocaleString('en-IN')}</b> / {BUDGET.toLocaleString('en-IN')} tokens</span>
        <i className="cmeter" aria-hidden="true"><b style={{ width: `${(tok / BUDGET) * 100}%` }} /></i>
        <p className="mono cfilter">
          {view.kinds
            ? <>filter: kind ∈ {'{'}{view.kinds.join(', ')}{'}'} · {view.lit.size} of {CHUNKS.length} chunks</>
            : <>bm25 + trigram vectors · rrf k=60 · {view.cards.length} hits in {(view.ms ?? 0).toFixed(1)} ms
              {view.ai && <> · model {Math.round(view.ai.ms)} ms · {view.ai.kept}/{view.ai.total} claims cited</>}</>}
        </p>
      </header>
      {shown && !swipe && (
        <ol className="ccards" key={view.key} data-many={view.cards.length > 5 || undefined} data-dense={view.cards.length > 7 || undefined}>
          {view.cards.map((c, i) => (
            <Card key={c.id} c={c} n={i + 1} i={i} hit={view.hits?.get(c.id)} top={view.hits ? view.cards.map((x) => view.hits!.get(x.id)!.bm25) : null}
              hot={hot === c.id} onHot={onHot} refEl={refCard?.(c.id)} {...act} />
          ))}
        </ol>
      )}
      {swipe && !!view.cards.length && <Swipe view={view} wait={!shown} hot={hot} onHot={onHot} {...act} />}
      {shown && !view.cards.length && <p className="cempty mono">0 chunks retrieved</p>}
      <div className="cans">
        <span className="mono">
          {view.typed ? 'answer' : view.pending ? 'answer · writing' : view.ai ? `answer · AI, speaking for Vinay · ${view.ai.sources} source${view.ai.sources === 1 ? '' : 's'}` : 'answer · retrieval only'}
        </span>
        {swipe ? (
          // phones: the whole answer holds its space while it streams, so nothing below jumps
          <p className="cans-hold">
            <span className="cans-ghost" aria-hidden="true"><AnswerText segs={view.answer} words={Infinity} num={num} onHot={onHot} onOpen={act.onOpen} /></span>
            <span>{view.pending ? writing : shown ? <AnswerText segs={view.answer} words={words} num={num} onHot={onHot} onOpen={(c) => (onCite ? onCite(c.id) : act.onOpen(c))} /> : <span className="cthink mono">retrieving…</span>}</span>
          </p>
        ) : (
          <p>{view.pending ? writing : shown ? <AnswerText segs={view.answer} words={words} num={num} onHot={onHot} onOpen={act.onOpen} /> : <span className="cthink mono">retrieving…</span>}</p>
        )}
      </div>
    </div>
  );
}

type AnswerProps = { segs: Seg[]; words: number; num: Map<string, number>; onHot: (id: string | null) => void; onOpen: (c: Chunk) => void };

function AnswerText({ segs, words, num, onHot, onOpen }: AnswerProps) {
  let left = words;
  const out: ReactNode[] = [];
  segs.forEach((s, i) => {
    if (left <= 0) return;
    if (typeof s === 'string') {
      const parts = s.split(/(\s+)/);
      let txt = '';
      for (const p of parts) {
        if (!p.trim()) { txt += p; continue; }
        if (left <= 0) break;
        txt += p;
        left -= 1;
      }
      out.push(txt);
    } else if ('b' in s) {
      const ws = s.b.split(/\s+/);
      out.push(<b key={i}>{ws.slice(0, Math.max(0, left)).join(' ')}</b>);
      left -= ws.length;
    } else {
      left -= 1;
      const n = num.get(s.cite);
      out.push(
        <button key={i} className="ccite mono" onClick={() => onOpen(chunk(s.cite))}
          onMouseEnter={() => onHot(s.cite)} onMouseLeave={() => onHot(null)} onFocus={() => onHot(s.cite)} onBlur={() => onHot(null)}
          aria-label={`Citation ${n}: ${chunk(s.cite).title}`}>
          {n}
        </button>,
      );
    }
  });
  return <>{out}{words < wordsIn(segs) && <span className="cstream" aria-hidden="true" />}</>;
}

// ---------------------------------------------------------------------------

type CardProps = Actions & {
  c: Chunk; n: number; i: number; hit?: Hit; top: number[] | null; hot: boolean;
  onHot: (id: string | null) => void; refEl?: (el: HTMLElement | null) => void;
};

function Card({ c, n, i, hit, top, hot, onHot, refEl, onOpen, onCopy, tee }: CardProps) {
  const time = useClock(PROFILE.timezone);
  const maxBm = top ? Math.max(...top, 1e-6) : 1;
  const hit2 = c.kind === 'contact' && c.url && c.id !== 'c-local';
  return (
    <li ref={refEl} data-id={c.id} className={`ccard k-${c.kind}${hot ? ' hot' : ''}`} style={{ ['--i' as string]: i }}
      onMouseEnter={() => onHot(c.id)} onMouseLeave={() => onHot(null)}>
      {c.id === 'c-email' ? (
        <button className="ccard-hit" onClick={onCopy} aria-label={`Copy email address ${PROFILE.email}`} />
      ) : hit2 ? (
        <a className="ccard-hit" href={c.url} target="_blank" rel="noreferrer" aria-label={`${c.title}: ${c.text}`} />
      ) : (
        <button className="ccard-hit" onClick={() => (c.kind === 'project' ? openStudy(c.src!) : onOpen(c))} aria-label={c.kind === 'project' ? `Open the ${c.title} case study` : `Open ${c.title}`} />
      )}
      <span className="ccard-n mono">[{n}]</span>
      <div className="ccard-body">
        {c.photo && <img className="ccard-face" src={pose(tee, 'portrait')} alt="" />}
        <b className={`ccard-title${c.kind === 'metric' ? ' big' : ''}`}>
          {c.title}
          {c.tag && <em className="mono">{c.tag}</em>}
        </b>
        <span className="ccard-text">{c.id === 'c-local' ? `${time} IST · ${c.text}` : c.text}</span>
        {c.items && (
          <span className="ccard-chips">
            {c.items.map((t) => <span key={t}>{t}</span>)}
          </span>
        )}
      </div>
      <span className="ccard-side mono">
        {hit ? (
          <span className="cscore" title={`bm25 ${hit.bm25.toFixed(2)} · trigram cosine ${hit.tri.toFixed(2)} · rrf ${hit.rrf.toFixed(4)}`}>
            <i><b style={{ width: `${(hit.bm25 / maxBm) * 100}%` }} /></i>
            <i><b style={{ width: `${Math.min(1, hit.tri / 0.6) * 100}%` }} /></i>
            <em>{(hit.rrf * 1000).toFixed(1)}</em>
          </span>
        ) : c.id === 'c-email' ? 'copy' : hit2 ? <>open <ArrowUpRight size={10} /></> : c.kind === 'project' ? 'case study' : `${tokensOf(c)} tok`}
      </span>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Narrow screens: the same questions, one after another. Each one asks itself as it
// scrolls in, a sticky bar follows along, the map zooms, and the cards swipe.

const buzz = () => { try { navigator.vibrate?.(8); } catch { /* not allowed */ } };
const smooth = (): ScrollBehavior => (reducedMotion() ? 'auto' : 'smooth');
/** Where a swipe row must scroll to put this card first. */
const leftOf = (ol: HTMLElement, li: HTMLElement) =>
  Math.max(0, Math.min(ol.scrollWidth - ol.clientWidth, li.offsetLeft - ol.offsetLeft - parseFloat(getComputedStyle(ol).paddingLeft)));

function Swipe({ view, wait, hot, onHot, ...act }: Actions & { view: View; wait: boolean; hot: string | null; onHot: (id: string | null) => void }) {
  const row = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);
  const n = view.cards.length;
  const go = (i: number) => {
    const el = row.current?.children[i] as HTMLElement | undefined;
    if (el && row.current) row.current.scrollTo({ left: leftOf(row.current, el), behavior: smooth() });
  };
  const onScroll = () => {
    const el = row.current;
    if (!el || !el.children.length) return;
    const w = (el.children[0] as HTMLElement).offsetWidth + 10;
    setAt(el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 ? n - 1 : Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / w))));
  };
  return (
    <div className={`cswipe${wait ? ' wait' : ''}`} aria-hidden={wait || undefined}>
      <ol className="ccards swipe" ref={row} onScroll={onScroll} key={`${view.key}-${wait}`} aria-label={`${n} retrieved chunks, swipe for more`}>
        {view.cards.map((c, i) => (
          <Card key={c.id} c={c} n={i + 1} i={i} hit={view.hits?.get(c.id)} top={view.hits ? view.cards.map((x) => view.hits!.get(x.id)!.bm25) : null}
            hot={hot === c.id} onHot={onHot} {...act} />
        ))}
      </ol>
      {n > 1 && (
        <div className="cpager mono">
          <span>{at + 1} / {n}</span>
          <span className="cpager-dots">
            {view.cards.map((c, i) => (
              <button key={c.id} className={i === at ? 'on' : ''} onClick={() => { buzz(); go(i); }} aria-label={`Card ${i + 1}: ${c.title}`} />
            ))}
          </span>
          <span>{at < n - 1 ? 'swipe →' : '← back'}</span>
        </div>
      )}
    </div>
  );
}

type StepProps = Actions & {
  view: View; id?: string; n: string; hot: string | null; onHot: (id: string | null) => void; now?: boolean;
};

/** One question. It types itself and answers the first time it scrolls into view. */
function Step({ view, id, n, hot, onHot, now, ...act }: StepProps) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(!!now);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (seen || !el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: '0px 0px -30% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  const played = useMemo(() => ({ ...view, key: `${view.key}-${run}` }), [view, run]);
  const { typed, phase, words } = usePlay(played, seen);
  const done = phase === 'show' && words >= wordsIn(view.answer);
  const [flash, setFlash] = useState<string | null>(null);
  // A citation slides its card into view and lights it.
  const cite = (cid: string) => {
    buzz();
    const li = ref.current?.querySelector<HTMLElement>(`.ccards.swipe [data-id="${cid}"]`);
    const ol = li?.parentElement;
    if (!li || !ol) return act.onOpen(chunk(cid));
    if (flash === cid || Math.abs(ol.scrollLeft - leftOf(ol, li)) < 4) return act.onOpen(chunk(cid)); // already there: open it
    ol.scrollTo({ left: leftOf(ol, li), behavior: smooth() });
    const r = ol.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight) ol.scrollIntoView({ block: 'center', behavior: smooth() });
    setFlash(cid);
    window.setTimeout(() => setFlash((f) => (f === cid ? null : f)), 1400);
  };
  return (
    <section ref={ref} id={id} className={`cstep${seen ? ' seen' : ''}`} aria-label={view.q}>
      <h3 className="cstep-q">
        <span className="mono">{n}</span> <span className="cq-caret">›</span>{' '}
        <span aria-hidden="true">{typed}{phase === 'type' && seen && <span className="cstream" />}<span className="cstep-rest">{view.q.slice(typed.length)}</span></span>
        <span className="sr-only">{view.q}</span>
      </h3>
      <Panel view={view} phase={phase} words={words} hot={flash ?? hot} onHot={onHot} swipe onCite={cite} {...act} />
      {!reducedMotion() && (
        <button className={`creplay mono${done ? '' : ' wait'}`} onClick={() => { buzz(); setRun((r) => r + 1); }} tabIndex={done ? undefined : -1} aria-hidden={!done || undefined}>↻ ask again</button>
      )}
    </section>
  );
}

function Steps(act: Actions) {
  const [asked, askIt, clearAsked] = useAsked();
  const [draft, setDraft] = useState('');
  const [hot, setHot] = useState<string | null>(null);
  const [cur, setCur] = useState(-1);
  const [zoom, setZoom] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);
  const askBox = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const views = useMemo(() => CHAPTERS.map(chapterView), []);

  const ask = (q: string) => {
    if (!q.trim()) return;
    buzz();
    askIt(q.trim());
    setZoom(null);
    input.current?.blur();
  };
  // A question in the address (?q=…) is asked on arrival.
  useEffect(() => {
    const q = askedInUrl();
    if (q) { setDraft(q); askIt(q); }
  }, [askIt]);
  useEffect(() => {
    if (asked) requestAnimationFrame(() => askBox.current?.scrollIntoView({ block: 'start', behavior: smooth() }));
  }, [asked]);

  // Which question is on screen, for the bar.
  useEffect(() => {
    const els = CHAPTERS.map((c) => document.getElementById(`q-${c.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setCur(els.indexOf(e.target as HTMLElement));
    }, { rootMargin: '-35% 0px -60% 0px' });
    els.forEach((el) => io.observe(el));
    const top = new IntersectionObserver(([e]) => { if (e.isIntersecting) setCur(-1); }, { rootMargin: '-35% 0px -60% 0px' });
    if (mapBox.current) top.observe(mapBox.current);
    return () => { io.disconnect(); top.disconnect(); };
  }, []);

  // Bars that follow the finger: --sp is how far through the questions you are (the bar's line);
  // each question's --fill grows as it rises into view (its context-window meter).
  useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const box = root.current;
        if (!box) return;
        const clamp = (v: number) => Math.max(0, Math.min(1, v));
        const steps = box.querySelectorAll<HTMLElement>('.cstep');
        const first = document.getElementById(`q-${CHAPTERS[0].id}`);
        const last = document.getElementById(`q-${CHAPTERS[CHAPTERS.length - 1].id}`);
        if (first && last) {
          const a = first.getBoundingClientRect().top;
          const b = last.getBoundingClientRect().bottom;
          box.style.setProperty('--sp', clamp((innerHeight * 0.45 - a) / Math.max(1, b - a - innerHeight * 0.1)).toFixed(4));
        }
        steps.forEach((el) => {
          const t = el.getBoundingClientRect().top;
          el.style.setProperty('--fill', clamp((innerHeight - t) / (innerHeight * 0.55)).toFixed(3));
        });
      });
    };
    on();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [asked]);

  const toQ = (i: number) => {
    buzz();
    document.getElementById(`q-${CHAPTERS[i].id}`)?.scrollIntoView({ behavior: smooth() });
  };
  const zc = zoom ? CLUSTERS.find((c) => c.id === zoom) : null;
  const zChunks = zoom ? DOTS.filter((d) => d.cluster === zoom).map((d) => chunk(d.id)) : [];
  const zChapter = zoom ? CHAPTERS.findIndex((c) => c.kinds.some((k) => clusterOf(k)?.id === zoom)) : -1;
  const lit = cur >= 0 ? views[cur] : asked;

  return (
    <div className="csteps wrap" ref={root}>
      <Bar cur={cur} lit={lit} onQ={toQ} onMap={() => { buzz(); mapBox.current?.scrollIntoView({ block: 'center', behavior: smooth() }); }} />
      <div className="csteps-map" ref={mapBox}>
        <CorpusMap view={asked} phase="show" hot={hot} onHot={setHot} onOpen={(c) => { buzz(); act.onOpen(c); }}
          onCluster={(id) => { buzz(); setZoom(id); }} zoom={zoom} small />
        {zc ? (
          <div className="czoom">
            <div className="czoom-bar mono">
              <button onClick={() => { buzz(); setZoom(null); }}>← all clusters</button>
              <b>{zc.label} · {zChunks.length}</b>
              {zChapter >= 0 && <button onClick={() => toQ(zChapter)}>its question ↓</button>}
            </div>
            <p className="czoom-list">
              {zChunks.map((c) => (
                <button key={c.id} className={`k-${c.kind}`} onClick={() => { buzz(); act.onOpen(c); }}
                  onPointerEnter={() => setHot(c.id)} onPointerLeave={() => setHot(null)}>{c.title}</button>
              ))}
            </p>
          </div>
        ) : (
          <p className="mono cmap-hint">tap a cluster to zoom in · tap a dot to open it</p>
        )}
      </div>
      <form className="cquery" role="search" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <label htmlFor="cq-m" className="mono">ask</label>
        <span className="cq-caret" aria-hidden="true">›</span>
        <input id="cq-m" ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="ask me about my work…"
          autoComplete="off" spellCheck={false} enterKeyHint="search" />
        {draft && <button type="button" className="cq-clear mono" onClick={() => { setDraft(''); clearAsked(); }} aria-label="Clear">✕</button>}
        <button type="submit" className="mono">↵</button>
      </form>
      <p className="cmap-try mono">
        try
        {TRY.slice(0, 4).map((t) => <button key={t} onClick={() => { setDraft(t); ask(t); }}>{t}</button>)}
      </p>
      {asked && (
        <div ref={askBox} className="cstep-ask">
          <Step key={asked.key} view={asked} n="you" now hot={hot} onHot={setHot} {...act} />
        </div>
      )}
      {CHAPTERS.map((ch, i) => (
        <Step key={ch.id} id={`q-${ch.id}`} view={views[i]} n={`0${i + 1}`} hot={hot} onHot={setHot} {...act} />
      ))}
    </div>
  );
}

/** Follows you down the section: where you are, a live mini map, and a tap to any question. */
function Bar({ cur, lit, onQ, onMap }: { cur: number; lit: View | null; onQ: (i: number) => void; onMap: () => void }) {
  const rail = useRef<HTMLElement>(null);
  useEffect(() => {
    const r = rail.current;
    const a = r?.children[cur] as HTMLElement | undefined;
    if (r && a) r.scrollTo({ left: a.offsetLeft - r.offsetLeft - (r.clientWidth - a.offsetWidth) / 2, behavior: smooth() });
  }, [cur]);
  return (
    <div className="cbar-m">
      <button className="cmini" onClick={onMap} aria-label="Back to the map">
        <svg viewBox={`0 0 ${MAP.w} ${MAP.h}`} aria-hidden="true">
          {DOTS.map((d) => <circle key={d.id} cx={d.x} cy={d.y} r={d.r * 1.6} className={lit?.lit.has(d.id) ? 'on' : ''} />)}
        </svg>
      </button>
      <nav className="cbar-rail" ref={rail} aria-label="Questions">
        {CHAPTERS.map((c, i) => (
          <button key={c.id} className={i === cur ? 'on' : ''} onClick={() => onQ(i)} aria-current={i === cur || undefined}>
            <span className="mono">0{i + 1}</span>{c.nav}
          </button>
        ))}
      </nav>
      <i className="cbar-prog" aria-hidden="true" />
    </div>
  );
}

// ---------------------------------------------------------------------------

function Inspector({ c, onClose, tee }: Actions & { c: Chunk; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [onClose]);
  const ref = c.src ? sourceIndex(c.src) : 0;
  return (
    <div className="cinsp" role="dialog" aria-modal="true" aria-labelledby="cinsp-t" onClick={onClose}>
      <article onClick={(e) => e.stopPropagation()}>
        <header className="mono">
          <span>{clusterOf(c.kind)?.label ?? 'Group'} · chunk {c.id} · {tokensOf(c)} tokens</span>
          <button ref={close} onClick={onClose}>close ✕</button>
        </header>
        {c.photo && <img className="cinsp-face" src={pose(tee, 'portrait')} alt="Close-up portrait of Vinay smiling, in glasses and a khaki cap" />}
        <h3 id="cinsp-t">{c.title}{c.tag && <em className="mono">{c.tag}</em>}</h3>
        {c.meta && <p className="mono cinsp-meta">{c.meta}</p>}
        <p className="cinsp-lead">{c.text}</p>
        {c.body && <p>{c.body}</p>}
        {!!c.notes?.length && <ul>{c.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        {(c.stack || c.items) && <p className="ccard-chips">{(c.stack ?? c.items ?? []).map((t) => <span key={t}>{t}</span>)}</p>}
        <footer>
          {c.kind === 'project' && <button className="btn solid" onClick={() => { onClose(); openStudy(c.src!); }}>Case study</button>}
          {c.url && <a className={`btn${c.kind === 'project' ? '' : ' solid'}`} href={c.url} target="_blank" rel="noreferrer">{c.url.includes('github.com') ? 'Read the source' : 'Open'} <ArrowUpRight /></a>}
          {c.live && <a className="btn" href={c.live} target="_blank" rel="noreferrer">Live demo <ArrowUpRight /></a>}
          {ref > 0 && <a className="mono cinsp-ref" href={`#ref-${ref}`} onClick={onClose}>source [{ref}] {SOURCES[ref - 1].label}</a>}
        </footer>
      </article>
    </div>
  );
}
