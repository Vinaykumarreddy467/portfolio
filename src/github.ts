// Live numbers from GitHub's public API, read when the site is built and saved to src/live.json.
// The committed live.json is the fallback: if GitHub is slow, down or rate-limited the build keeps
// the last numbers it had, so it never fails for this.

export type RepoLive = { stars: number; language: string | null; pushed: string };
export type Activity = { repo: string; what: string; at: string };
export type Live = {
  /** The day the numbers were read, or null if they never have been. */
  fetched: string | null;
  /** Original (not forked) public repositories. */
  repos: number | null;
  /** By project id. */
  projects: Record<string, RepoLive>;
  activity: Activity[];
};

type ApiRepo = { name: string; fork: boolean; stargazers_count: number; language: string | null; pushed_at: string };
type ApiEvent = { type: string; repo: { name: string }; created_at: string; payload?: { ref_type?: string; action?: string } };

const WHAT: Record<string, (e: ApiEvent) => string | null> = {
  PushEvent: () => 'pushed to',
  CreateEvent: (e) => (e.payload?.ref_type === 'repository' ? 'created' : null),
  ReleaseEvent: () => 'released',
  PublicEvent: () => 'open-sourced',
  PullRequestEvent: (e) => (e.payload?.action === 'opened' ? 'opened a pull request on' : null),
};

/** Turns the API's answers into what the site shows. `featured` maps project ids to repository names. */
export function summarise(repos: ApiRepo[], events: ApiEvent[], featured: Record<string, string>, day: string): Live {
  const byName = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const projects: Record<string, RepoLive> = {};
  for (const [id, name] of Object.entries(featured)) {
    const r = byName.get(name.toLowerCase());
    if (r) projects[id] = { stars: r.stargazers_count, language: r.language, pushed: r.pushed_at.slice(0, 10) };
  }
  const seen = new Set<string>();
  const activity: Activity[] = [];
  for (const e of events) {
    const what = WHAT[e.type]?.(e);
    const repo = e.repo.name.split('/')[1] ?? e.repo.name;
    if (!what || seen.has(repo)) continue;
    seen.add(repo);
    activity.push({ repo, what, at: e.created_at.slice(0, 10) });
    if (activity.length >= 5) break;
  }
  return { fetched: day, repos: repos.filter((r) => !r.fork).length, projects, activity };
}

/** Reads GitHub, or returns null on any failure. GITHUB_TOKEN, if set, lifts the rate limit. */
export async function readGitHub(user: string, featured: Record<string, string>, token?: string): Promise<Live | null> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build' };
  if (token) headers.authorization = `Bearer ${token}`;
  const get = async <T>(path: string): Promise<T> => {
    const res = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return (await res.json()) as T;
  };
  try {
    const repos: ApiRepo[] = [];
    for (let page = 1; page <= 5; page++) {
      const batch = await get<ApiRepo[]>(`/users/${user}/repos?type=owner&per_page=100&page=${page}`);
      repos.push(...batch);
      if (batch.length < 100) break;
    }
    const events = await get<ApiEvent[]>(`/users/${user}/events/public?per_page=60`).catch(() => []);
    if (!repos.length) return null;
    return summarise(repos, events, featured, new Date().toISOString().slice(0, 10));
  } catch {
    return null;
  }
}

/** The GitHub user and each project's repository, read from data.ts's source text (the build script runs before any bundler). */
export function reposIn(dataSource: string) {
  const user = dataSource.match(/const GH = 'https:\/\/github\.com\/([^']+)'/)?.[1] ?? null;
  // each project's repository is the last part of its url: `${GH}/<repo>`
  const repos = Object.fromEntries(
    [...dataSource.matchAll(/\n    id: '([a-z0-9-]+)',[\s\S]*?\n    url: `\$\{GH\}\/([^`]+)`/g)].map((m) => [m[1], m[2]]),
  );
  return { user, repos };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-23" → "23 Dec 2026". */
export const dayName = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
};
