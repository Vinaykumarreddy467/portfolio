import { LIVE, PROFILE, SOURCES, pose } from '../data';
import { dayName } from '../github';

export function Footer({ onPalette, tee }: { onPalette: () => void; tee: string }) {
  return (
    <footer className="footer" id="references">
      <div className="wrap">
        <div className="refs-grid">
          <h2>References <span className="serif">({SOURCES.length})</span></h2>
          <ol className="refs">
            {SOURCES.map((s, i) => (
              <li key={s.id} id={`ref-${i + 1}`}>
                <span>[{i + 1}]</span>
                <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
              </li>
            ))}
          </ol>
        </div>

        {!!LIVE.activity.length && LIVE.fetched && (
          <div className="lately">
            <h2 className="mono">Lately on GitHub <span>read {dayName(LIVE.fetched)}</span></h2>
            <ol>
              {LIVE.activity.map((a) => (
                <li key={a.repo}>
                  <span className="mono">{dayName(a.at)}</span>
                  {a.what} <a href={`${PROFILE.github}/${a.repo}`} target="_blank" rel="noreferrer">{a.repo}</a>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="giant" aria-hidden="true">
          Vinay <span className="serif">Reddy</span>
          <span className="walk" data-reveal>
            <img src={pose(tee, 't180')} alt="" loading="lazy" width="640" height="1280" />
            <span className="mono">That's me, back to work.</span>
          </span>
        </div>

        <div className="colophon mono mute">
          <span>© {new Date().getFullYear()} {PROFILE.name}</span>
          <span>Inter Tight · Instrument Serif · JetBrains Mono · React + Vite · photos cut out and dyed by hand-written scripts</span>
          <button onClick={onPalette}>Press ⌘K / Ctrl K for anything</button>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
