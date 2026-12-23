// Runs before the build: reads GitHub and refreshes src/live.json. On any failure it leaves the
// file as it was, so the build goes on with the last numbers it had. Plain Node, no dependencies.

import { readFileSync, writeFileSync } from 'node:fs';
import { readGitHub, reposIn } from '../src/github.ts';

const file = new URL('../src/live.json', import.meta.url);
const data = readFileSync(new URL('../src/data.ts', import.meta.url), 'utf8');
const { user, repos: featured } = reposIn(data);

if (!user || process.env.OFFLINE) {
  console.log('live: skipped');
} else {
  const live = await readGitHub(user, featured, process.env.GITHUB_TOKEN);
  if (live) {
    writeFileSync(file, `${JSON.stringify(live, null, 2)}\n`);
    console.log(`live: ${live.repos} repos, ${Object.keys(live.projects).length} projects, ${live.activity.length} events`);
  } else {
    const kept = JSON.parse(readFileSync(file, 'utf8'));
    console.log(`live: GitHub unreachable, keeping the numbers from ${kept.fetched ?? 'the fallback'}`);
  }
}
