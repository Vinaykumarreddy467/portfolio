import { describe, expect, it } from 'vitest';
import { PROJECTS } from './data';
import { dayName, reposIn, summarise } from './github';
import dataSource from './data.ts?raw';

describe('live GitHub numbers', () => {
  it('finds every project’s repository in data.ts the way the build script does', () => {
    const { user, repos } = reposIn(dataSource);
    expect(user).toBe('Vinaykumarreddy467');
    expect(repos).toEqual(Object.fromEntries(PROJECTS.map((p) => [p.id, p.url.split('/').pop()])));
  });

  it('counts original repos, matches projects by name and keeps one event per repo', () => {
    const repos = [
      { name: 'Context_Layer', fork: false, stargazers_count: 4, language: 'Python', pushed_at: '2026-12-01T10:00:00Z' },
      { name: 'some-fork', fork: true, stargazers_count: 0, language: null, pushed_at: '2026-01-01T00:00:00Z' },
      { name: 'voice-assistant', fork: false, stargazers_count: 2, language: 'Python', pushed_at: '2026-11-20T09:00:00Z' },
    ];
    const events = [
      { type: 'PushEvent', repo: { name: 'u/portfolio' }, created_at: '2026-12-22T10:00:00Z' },
      { type: 'PushEvent', repo: { name: 'u/portfolio' }, created_at: '2026-12-21T10:00:00Z' },
      { type: 'WatchEvent', repo: { name: 'u/other' }, created_at: '2026-12-20T10:00:00Z' },
      { type: 'CreateEvent', repo: { name: 'u/new-thing' }, created_at: '2026-12-19T10:00:00Z', payload: { ref_type: 'repository' } },
      { type: 'CreateEvent', repo: { name: 'u/branchy' }, created_at: '2026-12-18T10:00:00Z', payload: { ref_type: 'branch' } },
    ];
    const live = summarise(repos, events, { 'context-layer': 'context_layer', voice: 'voice-assistant', gone: 'nope' }, '2026-12-23');
    expect(live.repos).toBe(2);
    expect(live.projects['context-layer']).toEqual({ stars: 4, language: 'Python', pushed: '2026-12-01' });
    expect(live.projects.gone).toBeUndefined();
    expect(live.activity).toEqual([
      { repo: 'portfolio', what: 'pushed to', at: '2026-12-22' },
      { repo: 'new-thing', what: 'created', at: '2026-12-19' },
    ]);
  });

  it('writes dates the site’s way', () => {
    expect(dayName('2026-12-03')).toBe('3 Dec 2026');
  });
});
