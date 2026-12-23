// The few places a URL can point inside this one-page site. A case study opens over the page at
// #p/<project-id>, so it can be shared and the back button closes it.

import { useEffect, useState } from 'react';
import { PROJECTS } from './data';

const studyIn = (hash: string) => {
  const id = hash.match(/^#p\/([a-z0-9-]+)$/)?.[1];
  return id && PROJECTS.some((p) => p.id === id) ? id : null;
};

const ping = () => dispatchEvent(new Event('vkr-route'));

/** `swap` moves from one open case study to another without stacking history entries. */
export function openStudy(id: string, swap = false) {
  if (studyIn(location.hash) === id) return;
  if (swap && studyIn(location.hash)) history.replaceState(history.state, '', `#p/${id}`);
  else history.pushState({ study: id }, '', `#p/${id}`);
  ping();
}

export function closeStudy() {
  if ((history.state as { study?: string } | null)?.study) history.back();
  else {
    history.replaceState(null, '', location.pathname + location.search);
    ping();
  }
}

/** The project whose case study is open, or null. */
export function useStudy() {
  const [id, setId] = useState(() => studyIn(location.hash));
  useEffect(() => {
    const on = () => setId(studyIn(location.hash));
    addEventListener('popstate', on);
    addEventListener('hashchange', on);
    addEventListener('vkr-route', on);
    return () => { removeEventListener('popstate', on); removeEventListener('hashchange', on); removeEventListener('vkr-route', on); };
  }, []);
  return id;
}

// The one-minute view for recruiters lives at ?for=recruiter.
const isRecruiter = () => new URLSearchParams(location.search).get('for') === 'recruiter';

export function openRecruiter() {
  if (isRecruiter()) return;
  const q = new URLSearchParams(location.search);
  q.set('for', 'recruiter');
  history.pushState({ recruiter: true }, '', `${location.pathname}?${q}`);
  ping();
}

export function closeRecruiter() {
  if ((history.state as { recruiter?: boolean } | null)?.recruiter) return history.back();
  const q = new URLSearchParams(location.search);
  q.delete('for');
  history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '') + location.hash);
  ping();
}

export function useRecruiter() {
  const [on, setOn] = useState(isRecruiter);
  useEffect(() => {
    const f = () => setOn(isRecruiter());
    addEventListener('popstate', f);
    addEventListener('vkr-route', f);
    return () => { removeEventListener('popstate', f); removeEventListener('vkr-route', f); };
  }, []);
  return on;
}

/** True when the page was opened straight into the recruiter view: the intro is skipped. */
export const startsInRecruiter = isRecruiter;
