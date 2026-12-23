// The few addresses this one-page site answers to, with the History API and no router:
//   /p/<project-id>      a case study, over the page
//   /for/recruiter       the one-minute view (?for=recruiter works too)
//   /?q=<question>       a question, asked in the corpus section
// The build writes a real HTML file for each path, with its own title and description.

import { useEffect, useState } from 'react';
import { PROJECTS } from './data';

const BASE = import.meta.env.BASE_URL; // '/' in production
const here = () => location.pathname.slice(BASE.length - 1) || '/';
const ping = () => dispatchEvent(new Event('vkr-route'));
const known = (id: string | undefined) => (id && PROJECTS.some((p) => p.id === id) ? id : null);

const studyIn = () => known(here().match(/^\/p\/([a-z0-9-]+)\/?$/)?.[1]) ?? known(location.hash.match(/^#p\/([a-z0-9-]+)$/)?.[1]);
const recruiterIn = () => /^\/for\/recruiter\/?$/.test(here()) || new URLSearchParams(location.search).get('for') === 'recruiter';

/** The address with the overlays removed: what closing them returns to. */
const home = () => {
  const q = new URLSearchParams(location.search);
  q.delete('for');
  return `${BASE}${q.size ? `?${q}` : ''}`;
};

// An old #p/<id> link becomes /p/<id>.
if (typeof location !== 'undefined' && /^#p\//.test(location.hash) && studyIn()) history.replaceState(null, '', `${BASE}p/${studyIn()}`);

/** `swap` moves from one open case study to another without stacking history entries. */
export function openStudy(id: string, swap = false) {
  if (studyIn() === id) return;
  // from the one-minute view, the view stays open underneath (with its pasted job description)
  const to = `${BASE}p/${id}${recruiterIn() ? '?for=recruiter' : ''}`;
  if (swap && studyIn()) history.replaceState(history.state, '', to);
  else history.pushState({ overlay: true, under: location.pathname + location.search }, '', to);
  ping();
}

/** Back to where the visitor was: history if we put them here, the home page if they arrived here. */
function leave() {
  const st = history.state as { overlay?: boolean; under?: string } | null;
  if (st?.overlay) return history.back();
  history.replaceState(null, '', recruiterIn() && studyIn() ? `${BASE}for/recruiter` : home());
  ping();
}

export const closeStudy = leave;

export function openRecruiter() {
  if (recruiterIn()) return;
  history.pushState({ overlay: true }, '', `${BASE}for/recruiter`);
  ping();
}

export const closeRecruiter = leave;

function useRoute<T>(read: () => T) {
  const [v, setV] = useState(read);
  useEffect(() => {
    const on = () => setV(read);
    addEventListener('popstate', on);
    addEventListener('vkr-route', on);
    return () => { removeEventListener('popstate', on); removeEventListener('vkr-route', on); };
  }, [read]);
  return v;
}

/** The project whose case study is open, or null. */
export const useStudy = () => useRoute(studyIn);
export const useRecruiter = () => useRoute(recruiterIn);

/** True when the page was opened straight into an overlay: the intro is skipped. */
export const startsInOverlay = () => recruiterIn() || !!studyIn();

/** A question in the address (?q=…), read once on arrival. */
export const askedInUrl = () => new URLSearchParams(location.search).get('q')?.trim().slice(0, 300) || null;

/** Keeps ?q= in step with the visitor's own question, so the address can be shared. */
export function setAskedInUrl(q: string | null) {
  const p = new URLSearchParams(location.search);
  if (q) p.set('q', q);
  else p.delete('q');
  const s = p.toString();
  history.replaceState(history.state, '', `${location.pathname}${s ? `?${s}` : ''}${location.hash}`);
}
