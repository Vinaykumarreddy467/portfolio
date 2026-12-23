import { useEffect, useMemo, useRef, useState } from 'react';
import { LIVE, PROJECTS, SOURCES, STUDIES, sourceIndex, type FlowEdge, type FlowNode, type Study } from '../data';
import { dayName } from '../github';
import { reducedMotion, useDialog, useInView } from '../hooks';
import { closeStudy, openStudy } from '../route';
import { ArrowUpRight } from './ui';

// ---------------------------------------------------------------------------
// One drawing for every project: a diagram is data (nodes and edges), laid out on a grid of
// columns, left to right on wide screens and top to bottom on phones. Dots run the request path.

const NH = 54; // node box height
const GAP = 52; // between steps along the path
const LANE = 70; // wide screens: between rows, centre to centre
const PAD = 14;

type Box = FlowNode & { x: number; y: number; w: number };

/**
 * Wide: columns run left to right and rows stack. Narrow: columns run top to bottom, and the
 * steps that share one sit side by side, two to a line, so it fits a 360 px phone.
 */
export function layout(s: Study, vertical: boolean) {
  const cols = Math.max(...s.nodes.map((n) => n.col)) + 1;
  if (!vertical) {
    const w = 148;
    const lo = Math.min(0, ...s.nodes.map((n) => n.row ?? 0));
    const hi = Math.max(0, ...s.nodes.map((n) => n.row ?? 0));
    const boxes = new Map<string, Box>(s.nodes.map((n) => [n.id, { ...n, w, x: PAD + n.col * (w + GAP), y: PAD + ((n.row ?? 0) - lo) * LANE }]));
    return { boxes, w: PAD * 2 + cols * w + (cols - 1) * GAP, h: PAD * 2 + (hi - lo) * LANE + NH };
  }
  const W = 330;
  const boxes = new Map<string, Box>();
  let y = PAD;
  for (let c = 0; c < cols; c++) {
    // the steps that run side by side share one line, however many there are, so no arrow seems to join them
    const line = s.nodes.filter((n) => n.col === c).sort((a, b) => (a.row ?? 0) - (b.row ?? 0));
    const w = Math.min(152, (W - (line.length - 1) * 8) / line.length);
    const span = line.length * w + (line.length - 1) * 8;
    line.forEach((n, j) => boxes.set(n.id, { ...n, w, x: (W - span) / 2 + j * (w + 8), y }));
    y += NH + GAP;
  }
  return { boxes, w: W, h: y - GAP + PAD };
}

const pathOf = (a: Box, b: Box, vertical: boolean) => {
  if (vertical) {
    if (Math.abs(b.y - a.y) < 4) {
      // side by side on one line: across
      const [l, r] = a.x < b.x ? [a, b] : [b, a];
      const y1 = l.y + NH / 2;
      return a.x < b.x ? `M${l.x + l.w},${y1} L${r.x},${y1}` : `M${r.x},${y1} L${l.x + l.w},${y1}`;
    }
    const x1 = a.x + a.w / 2, y1 = a.y + NH, x2 = b.x + b.w / 2, y2 = b.y;
    const my = (y1 + y2) / 2;
    return `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
  }
  if (b.x <= a.x + 4) {
    // same column: down to the side path
    const x1 = a.x + a.w / 2, y1 = a.y + NH, x2 = b.x + b.w / 2, y2 = b.y;
    return `M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}`;
  }
  const x1 = a.x + a.w, y1 = a.y + NH / 2, x2 = b.x, y2 = b.y + NH / 2;
  const mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
};

export function Diagram({ study, vertical }: { study: Study; vertical: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { threshold: 0.3 });
  const [hot, setHot] = useState<string | null>(null);
  const { boxes, w, h } = useMemo(() => layout(study, vertical), [study, vertical]);
  const still = reducedMotion();
  const near = (e: FlowEdge) => hot !== null && (e.from === hot || e.to === hot);
  return (
    <figure className={`sdia${seen ? ' in' : ''}${hot ? ' focus' : ''}`} ref={ref}>
      <div className="sdia-scroll">
        <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={study.path}>
          <defs>
            <marker id="sdia-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L8,4 L0,8 z" fill="currentColor" />
            </marker>
          </defs>
          {study.edges.map((e, i) => {
            const a = boxes.get(e.from)!;
            const b = boxes.get(e.to)!;
            const d = pathOf(a, b, vertical);
            const lx = (a.x + a.w / 2 + b.x + b.w / 2) / 2;
            const ly = (a.y + b.y + NH) / 2;
            return (
              <g key={`${e.from}-${e.to}`} className={`sedge${e.dashed ? ' dash' : ''}${near(e) ? ' hot' : ''}`} style={{ ['--i' as string]: a.col + i * 0.05 }}>
                <path d={d} pathLength={1} markerEnd="url(#sdia-arr)" />
                {e.label && <text x={lx} y={ly - 6} textAnchor="middle">{e.label}</text>}
                {seen && !still && !e.dashed && (
                  <circle r="3.4" className="spkt">
                    <animateMotion dur="1.6s" begin={`${0.5 + a.col * 0.55}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.2 1" />
                  </circle>
                )}
              </g>
            );
          })}
          {[...boxes.values()].map((n) => (
            <g key={n.id} className={`snode${hot === n.id ? ' hot' : ''}`} transform={`translate(${n.x},${n.y})`} style={{ ['--i' as string]: n.col }}
              onMouseEnter={() => setHot(n.id)} onMouseLeave={() => setHot(null)}>
              <rect width={n.w} height={NH} rx="10" />
              <text x={n.w / 2} y={n.sub && n.w > 120 ? 23 : 32} textAnchor="middle" className={`snode-l${n.w < 100 ? ' tight' : ''}`}>{n.label}</text>
              {n.sub && n.w > 120 && <text x={n.w / 2} y={40} textAnchor="middle" className="snode-s">{n.sub.length > 26 ? `${n.sub.slice(0, 25)}…` : n.sub}</text>}
              <title>{n.sub ? `${n.label}: ${n.sub}` : n.label}</title>
            </g>
          ))}
        </svg>
      </div>
      <figcaption className="mono">{study.path}</figcaption>
    </figure>
  );
}

// ---------------------------------------------------------------------------
// The Redis project's headline, run for real in miniature: a fixed window with a limit of 100,
// 120 requests, and the first 429 lands at request 101.

const LIMIT = 100;
const FIRE = 120;

export function RateDemo() {
  const [sent, setSent] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);
  const fire = () => {
    clearInterval(timer.current);
    if (reducedMotion()) return setSent(FIRE);
    setSent(0);
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 2;
      setSent(Math.min(FIRE, n));
      if (n >= FIRE) clearInterval(timer.current);
    }, 16);
  };
  const ok = Math.min(sent, LIMIT);
  const blocked = Math.max(0, sent - LIMIT);
  return (
    <div className="srate">
      <div className="srate-head">
        <button className="btn solid" onClick={fire}>{sent ? 'Fire again' : `Fire ${FIRE} requests`}</button>
        <p className="mono" aria-hidden="true">
          {sent ? <>{ok} allowed · {blocked} blocked{sent > LIMIT && <> · first 429 at <b>#{LIMIT + 1}</b></>}</> : `fixed window · limit ${LIMIT}`}
        </p>
        {/* screen readers hear the result once, not every count on the way */}
        <p className="sr-only" aria-live="polite">{sent === FIRE ? `${LIMIT} allowed, ${FIRE - LIMIT} blocked. The first 429 came at request ${LIMIT + 1}.` : ''}</p>
      </div>
      <ol className="srate-grid" aria-hidden="true">
        {Array.from({ length: FIRE }, (_, i) => <li key={i} className={i < sent ? (i < LIMIT ? 'ok' : 'no') : ''} />)}
      </ol>
      {sent > LIMIT && (
        <pre className="srate-res mono">HTTP/1.1 429 Too Many Requests{'\n'}Retry-After: …{'\n'}X-RateLimit-Limit: {LIMIT}{'\n'}X-RateLimit-Remaining: 0</pre>
      )}
      <p className="srate-note mono">A fixed window simulated in your browser. The real one runs atomically in Redis, so the limit holds across two JVMs.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------

const narrowQuery = '(max-width: 760px)';

export function CaseStudy({ id }: { id: string }) {
  const p = PROJECTS.find((x) => x.id === id)!;
  const study = STUDIES[id];
  const i = PROJECTS.indexOf(p);
  const prev = PROJECTS[(i + PROJECTS.length - 1) % PROJECTS.length];
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  const [narrow, setNarrow] = useState(() => matchMedia(narrowQuery).matches);
  const [copied, setCopied] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const n = sourceIndex(p.id);

  useEffect(() => {
    const m = matchMedia(narrowQuery);
    const f = () => setNarrow(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);

  const root = useRef<HTMLDivElement>(null);
  useDialog(root, closeStudy);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { if (!document.querySelector('.recruit')) document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    close.current?.focus();
    body.current?.scrollTo({ top: 0 });
    const t = document.title;
    document.title = `${p.title} · case study · Vinay Kumar Reddy`;
    return () => { document.title = t; };
  }, [p]);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* no clipboard: the address bar has it */ }
  };

  return (
    <div className="study dk" ref={root} role="dialog" aria-modal="true" aria-labelledby="study-t" onClick={closeStudy}>
      <article onClick={(e) => e.stopPropagation()} ref={body}>
        <header className="study-bar mono">
          <span>case study · {p.n} of {String(PROJECTS.length).padStart(2, '0')}</span>
          <span className="study-tools">
            <button onClick={share}>{copied ? 'link copied' : 'copy link'}</button>
            <button ref={close} onClick={closeStudy}>close ✕</button>
          </span>
        </header>

        <p className="mono study-kicker">{p.tag ?? p.stack.slice(0, 2).join(' · ')}</p>
        <h2 id="study-t">{p.title}</h2>
        <p className="study-hook">{p.hook}<a className="ccite mono" href={`#ref-${n}`} onClick={closeStudy} aria-label={`Source ${n}: ${SOURCES[n - 1].label}`}>{n}</a></p>
        <p className="study-metric"><b>{p.metric.value}</b><span className="mono">{p.metric.label}</span></p>
        {LIVE.projects[p.id] && LIVE.fetched && (
          <p className="mono study-live">
            <span className="rdot" aria-hidden="true" />on GitHub: {LIVE.projects[p.id].language && <>{LIVE.projects[p.id].language} · </>}
            {LIVE.projects[p.id].stars} star{LIVE.projects[p.id].stars === 1 ? '' : 's'} · last push {dayName(LIVE.projects[p.id].pushed)}
            <small> · read {dayName(LIVE.fetched)}</small>
          </p>
        )}

        {study && (
          <>
            <h3 className="mono study-h">The request path</h3>
            <Diagram study={study} vertical={narrow} />
            {id === 'redis' && <RateDemo />}

            <h3 className="mono study-h">How it’s built</h3>
            <ol className="study-dec">
              {study.decisions.map((d) => (
                <li key={d.what}><b>{d.what}.</b>{d.why && <span> {d.why}</span>}</li>
              ))}
            </ol>

            {!!study.measured.length && (
              <>
                <h3 className="mono study-h">Measured</h3>
                <ul className="study-meas">{study.measured.map((m) => <li key={m}>{m}</li>)}</ul>
              </>
            )}
          </>
        )}

        <h3 className="mono study-h">The full write-up</h3>
        <p className="study-body">{p.body}</p>
        <p className="ccard-chips">{p.stack.map((t) => <span key={t}>{t}</span>)}</p>

        <footer className="study-foot">
          <a className="btn solid" href={p.url} target="_blank" rel="noreferrer">Read the source <ArrowUpRight /></a>
          <span className="mono study-src">every line above is from source [{n}] {SOURCES[n - 1].label}</span>
          <nav className="study-nav mono" aria-label="Other case studies">
            <button onClick={() => openStudy(prev.id, true)}>← {prev.title}</button>
            <button onClick={() => openStudy(next.id, true)}>{next.title} →</button>
          </nav>
        </footer>
      </article>
    </div>
  );
}
