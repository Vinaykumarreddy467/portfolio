import { useEffect, useRef, useState, type RefObject } from 'react';

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const finePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/**
 * Marks every [data-reveal] / [data-mask] element with a `data-in` attribute as it scrolls into view.
 * An attribute (not a class) so React re-renders that rewrite `className` can't undo the reveal.
 */
export function useRevealAll(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const els = document.querySelectorAll<HTMLElement>('[data-reveal], [data-mask]');
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute('data-in', '');
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [enabled]);
}

export function useInView<T extends Element>(ref: RefObject<T | null>, opts: IntersectionObserverInit = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), opts);
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);
  return inView;
}

/** Counts from 0 to `to` once `start` flips true. */
export function useCountUp(to: number, start: boolean, ms = 1800) {
  const [v, setV] = useState(0);
  const done = useRef(false);
  useEffect(() => {
    if (!start || done.current) return;
    done.current = true;
    if (reducedMotion()) return setV(to);
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - p, 4);
      setV(Math.round(to * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, to, ms]);
  return v;
}

export function useClock(timeZone: string) {
  const fmt = () =>
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone }).format(new Date());
  const [now, setNow] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setNow(fmt()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return now;
}

/** Read a CSS custom property from :root. */
export const cssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Phones, and any connection that asked to save data or is slow: the page skips extras up front. */
export const lightweight = () => {
  if (typeof window === 'undefined') return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return matchMedia('(max-width: 760px), (pointer: coarse)').matches || !!c?.saveData || /(^|-)2g|3g/.test(c?.effectiveType ?? '');
};

/** Runs `fn` once the browser is idle after load, or at `timeout` ms at the latest. Returns a cancel. */
export function whenIdle(fn: () => void, timeout = 2500) {
  let id = 0;
  let t = 0;
  const go = () => {
    if ('requestIdleCallback' in window) id = requestIdleCallback(fn, { timeout });
    else t = setTimeout(fn, 200) as unknown as number;
  };
  if (document.readyState === 'complete') go();
  else addEventListener('load', go, { once: true });
  return () => {
    removeEventListener('load', go);
    if (id) cancelIdleCallback(id);
    clearTimeout(t);
  };
}

// Open dialogs, innermost last. Escape closes only the top one.
const dialogs: HTMLElement[] = [];

/**
 * A modal dialog's housekeeping: everything outside it goes inert (so Tab can't wander behind it
 * and screen readers stay inside), Escape closes only the topmost dialog, and focus goes back to
 * where it was when the dialog closes. `onEscape` is optional for dialogs that handle keys themselves.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, onEscape?: () => void) {
  const esc = useRef(onEscape);
  esc.current = onEscape;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prev = document.activeElement as HTMLElement | null;
    dialogs.push(el);
    // every sibling of the dialog and of each of its ancestors, that isn't inert already
    const made: HTMLElement[] = [];
    for (let n: HTMLElement | null = el; n && n !== document.body; n = n.parentElement) {
      for (const sib of Array.from(n.parentElement?.children ?? [])) {
        if (sib !== n && sib instanceof HTMLElement && !sib.inert && sib.tagName !== 'SCRIPT') { sib.inert = true; made.push(sib); }
      }
    }
    const onKey = (e: KeyboardEvent) => {
      // defaultPrevented: a dialog above handled it and has already closed (React flushes that at once)
      if (e.key !== 'Escape' || e.defaultPrevented || dialogs[dialogs.length - 1] !== el || !esc.current) return;
      e.preventDefault();
      esc.current();
    };
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      dialogs.splice(dialogs.indexOf(el), 1);
      made.forEach((m) => (m.inert = false));
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
  }, [ref]);
}
