import { useState } from 'react';
import { CHUNKS } from '../corpus';
import { PROFILE, SITE } from '../data';

const MCP = `${SITE}/api/mcp`;

const SETUPS = [
  { id: 'claude-code', label: 'Claude Code', code: `claude mcp add --transport http vinay ${MCP}` },
  { id: 'json', label: 'Cursor · VS Code · others', code: JSON.stringify({ mcpServers: { vinay: { url: MCP } } }, null, 2) },
  {
    id: 'curl', label: 'curl',
    code: `curl -s ${MCP} \\\n  -H 'content-type: application/json' \\\n  -H 'accept: application/json, text/event-stream' \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call",\n       "params":{"name":"get_contact","arguments":{}}}'`,
  },
];

const TOOLS = [
  ['search_portfolio', 'query', 'hybrid search, each hit with its source'],
  ['list_projects', '', 'the projects, with their numbers'],
  ['get_project', 'id', 'one project: decisions, path, measures'],
  ['get_experience', '', 'roles and education'],
  ['get_contact', '', 'how to reach him'],
  ['get_search_scorecard', '', 'the grades from the section above'],
];

/** The site as an MCP server, with copy-paste setup for common clients. */
export function Connect() {
  const [tab, setTab] = useState(SETUPS[0].id);
  const [copied, setCopied] = useState('');
  const copy = async (what: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); setTimeout(() => setCopied(''), 1600); } catch { /* select it by hand */ }
  };
  const setup = SETUPS.find((s) => s.id === tab)!;
  const reply = { name: PROFILE.name, open_to: PROFILE.openTo, email: PROFILE.email, github: PROFILE.github, linkedin: PROFILE.linkedin };
  return (
    <section className="cconn wrap" id="connect" aria-labelledby="connect-title">
      <p className="mono c-kicker"><span>(04)</span> Read by machines</p>
      <h3 id="connect-title">Connect your AI to <span className="serif">this portfolio.</span></h3>
      <p className="cevals-lede">
        The same {CHUNKS.length} facts are an MCP server. Add it to Claude, Cursor or any MCP client and ask about my work from
        there: every answer comes with its source link. Read-only, no sign-in.
      </p>
      <div className="cconn-url">
        <code className="mono">{MCP}</code>
        <button className="mono" onClick={() => copy('url', MCP)}>{copied === 'url' ? 'copied' : 'copy'}</button>
      </div>
      <div className="cconn-grid">
        <div className="cconn-setup">
          <div className="cconn-tabs mono" role="tablist" aria-label="MCP client">
            {SETUPS.map((s) => (
              <button key={s.id} role="tab" id={`conn-${s.id}`} aria-selected={tab === s.id} aria-controls="conn-panel" onClick={() => setTab(s.id)}>{s.label}</button>
            ))}
          </div>
          <div id="conn-panel" role="tabpanel" aria-labelledby={`conn-${tab}`} className="cconn-code">
            <pre className="mono">{setup.code}</pre>
            <button className="mono" onClick={() => copy(tab, setup.code)}>{copied === tab ? 'copied' : 'copy'}</button>
          </div>
          <p className="mono cconn-reply-h">get_contact returns</p>
          <pre className="mono cconn-reply">{JSON.stringify(reply, null, 2)}</pre>
        </div>
        <div>
          <ul className="cconn-tools">
            {TOOLS.map(([name, arg, what]) => (
              <li key={name}><code className="mono">{name}({arg})</code><span>{what}</span></li>
            ))}
          </ul>
          <p className="mono cconn-files">
            Plain files too: <a href={`${import.meta.env.BASE_URL}llms.txt`}>/llms.txt</a> · <a href={`${import.meta.env.BASE_URL}corpus.json`}>/corpus.json</a>
          </p>
        </div>
      </div>
    </section>
  );
}
