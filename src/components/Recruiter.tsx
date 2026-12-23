import { useEffect, useMemo, useRef, useState } from 'react';
import { clusterOf, type Chunk } from '../corpus';
import { FEATURED, JOURNEY, PROFILE, PROJECTS, PROOF, STACK, asset } from '../data';
import { GENAI_JD } from '../fixtures/jds';
import { matchJD, type Grade } from '../match';
import { closeRecruiter, openStudy } from '../route';
import { ArrowUpRight } from './ui';

const LABEL: Record<Grade, string> = { strong: 'strong', partial: 'partial', gap: 'no match' };

/** One piece of evidence: a project opens its case study, anything with a link opens that. */
function Evidence({ c }: { c: Chunk }) {
  const what = clusterOf(c.kind)?.label ?? 'Group';
  if (c.kind === 'project' && c.src) return <button className="rev" onClick={() => openStudy(c.src!)}><b>{c.title}</b><small>{what} · case study</small></button>;
  if (c.url && !c.url.startsWith('mailto:')) return <a className="rev" href={c.url} target="_blank" rel="noreferrer"><b>{c.title}</b><small>{what} ↗</small></a>;
  return <span className="rev"><b>{c.title}</b><small>{what}</small></span>;
}

function Matcher() {
  const [jd, setJd] = useState('');
  const [ran, setRan] = useState('');
  const res = useMemo(() => (ran ? matchJD(ran) : null), [ran]);
  return (
    <section className="rmatch" aria-labelledby="rmatch-t">
      <h2 id="rmatch-t">Match a job description</h2>
      <p className="rmatch-lede">
        Paste one in. Each requirement is searched against everything on this site, in your browser, and comes back with
        the evidence, or as a gap. <b>Nothing you paste is stored or sent anywhere.</b>
      </p>
      <form onSubmit={(e) => { e.preventDefault(); setRan(jd); }}>
        <label htmlFor="rmatch-jd" className="sr-only">Job description</label>
        <textarea id="rmatch-jd" value={jd} onChange={(e) => setJd(e.target.value)} rows={7} maxLength={12000}
          placeholder={'- 2+ years building RAG systems\n- LangGraph or similar agent frameworks\n- Spring Boot or FastAPI…'} />
        <div className="rmatch-go">
          <button className="btn solid" type="submit" disabled={!jd.trim()}>Match</button>
          <button className="btn" type="button" onClick={() => { setJd(GENAI_JD); setRan(GENAI_JD); }}>Try a sample</button>
        </div>
      </form>
      {res && (
        <div className="rmatch-res" aria-live="polite">
          {res.rows.length ? (
            <>
              <p className="mono rmatch-sum">
                {res.rows.length} requirements · <i className="g-strong">{res.strong} strong</i> · <i className="g-partial">{res.partial} partial</i> · <i className="g-gap">{res.gap} no match</i>
              </p>
              <table>
                <thead className="mono"><tr><th>requirement</th><th>evidence on this site</th><th>match</th></tr></thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.req} className={`g-${r.grade}`}>
                      <td>{r.req}</td>
                      <td>
                        {r.hits.length ? <span className="revs">{r.hits.map((c) => <Evidence key={c.id} c={c} />)}</span> : <span className="mono rnone">nothing here</span>}
                        {r.grade !== 'strong' && !!r.missing.length && <small className="mono rmiss">not found: {r.missing.join(', ')}</small>}
                      </td>
                      <td><span className={`rgrade mono g-${r.grade}`}>{LABEL[r.grade]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mono rmatch-note">Keyword and trigram search over this site’s facts, no model. A gap means it isn’t written here, not that he can’t learn it.</p>
            </>
          ) : <p className="mono">No requirement lines found. Try pasting the list of requirements.</p>}
        </div>
      )}
    </section>
  );
}

export function Recruiter({ onCopy }: { onCopy: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const featured = FEATURED.map((id) => PROJECTS.find((p) => p.id === id)!).filter(Boolean);
  const roles = JOURNEY.filter((j) => j.from).slice(0, 4);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    close.current?.focus();
    document.body.style.overflow = 'hidden';
    document.documentElement.dataset.print = 'recruiter';
    const t = document.title;
    document.title = `${PROFILE.short} · one-minute view`;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.study') && closeRecruiter();
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      delete document.documentElement.dataset.print;
      document.title = t;
      prev?.focus?.();
    };
  }, []);

  return (
    <div className="recruit" role="dialog" aria-modal="true" aria-labelledby="recruit-t">
      <div className="recruit-in">
        <header className="recruit-bar mono">
          <span>one-minute view</span>
          <span className="recruit-tools">
            <button onClick={() => print()}>print / pdf</button>
            <button ref={close} onClick={closeRecruiter}>full site ✕</button>
          </span>
        </header>

        <section className="rwho">
          <img src={asset('img/avatar.webp')} alt="" width="96" height="96" />
          <div>
            <h1 id="recruit-t">{PROFILE.name}</h1>
            <p className="rrole">{PROFILE.role} · {PROFILE.location}</p>
            <p className="rnow"><span className="rdot" aria-hidden="true" />{PROFILE.current} · open to {PROFILE.openTo}</p>
            <p className="rmission">{PROFILE.mission}</p>
          </div>
          <div className="ract">
            <a className="btn solid" href={PROFILE.resume} target="_blank" rel="noreferrer">Résumé <ArrowUpRight /></a>
            <button className="btn" onClick={onCopy}>Copy email</button>
            <a className="btn" href={PROFILE.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight /></a>
            <a className="btn" href={PROFILE.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight /></a>
          </div>
          <p className="rprint mono">{PROFILE.email} · {PROFILE.linkedin.replace('https://www.', '')} · {PROFILE.github.replace('https://', '')}</p>
        </section>

        <section aria-labelledby="rproj-t">
          <h2 id="rproj-t" className="mono rh">Three projects</h2>
          <ol className="rproj">
            {featured.map((p) => (
              <li key={p.id}>
                <b className="rnum">{p.metric.value}</b>
                <span className="mono rnum-l">{p.metric.label}</span>
                <h3>{p.title}</h3>
                <p>{p.hook}</p>
                <p className="mono rstack">{p.stack.slice(0, 4).join(' · ')}</p>
                <span className="rlinks">
                  <button className="mono" onClick={() => openStudy(p.id)}>case study →</button>
                  <a className="mono" href={p.url} target="_blank" rel="noreferrer">source ↗</a>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="rgrid">
          <section aria-labelledby="rexp-t">
            <h2 id="rexp-t" className="mono rh">Experience</h2>
            <ol className="rexp">
              {roles.map((j) => (
                <li key={j.hash}>
                  <span className="mono">{j.from} – {j.to}</span>
                  <b>{j.role}</b>
                  <span>{j.org}</span>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="rstack-t">
            <h2 id="rstack-t" className="mono rh">Stack</h2>
            <p className="rchips">{STACK.map((t) => <span key={t}>{t}</span>)}</p>
            <h2 className="mono rh">Certified</h2>
            <p className="rcerts">{PROOF.certs.slice(0, 5).map((c) => `${c.title} (${c.by})`).join(' · ')}</p>
          </section>
        </div>

        <Matcher />
      </div>
    </div>
  );
}
