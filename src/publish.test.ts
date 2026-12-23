import { describe, expect, it } from 'vitest';
import { JOURNEY, PROJECTS } from './data';
import { headFor, pages } from './publish';

// every share image a page points at, as shipped in public/
const shipped = new Set(Object.keys(import.meta.glob('../public/img/**/*.jpg')).map((f) => f.replace('../public/', '')));

describe('published pages', () => {
  it('has one per case study, plus the home page and the one-minute view', () => {
    expect(pages().map((p) => p.path).sort()).toEqual(['/', '/for/recruiter', ...PROJECTS.map((p) => `/p/${p.id}`)].sort());
  });
  it('points every page at a share image that exists', () => {
    pages().forEach((p) => expect(shipped, p.path).toContain(p.image));
  });
  it('writes the title, an absolute share image and JSON-LD into the head', () => {
    const html = '<head><title>x</title><meta name="description" content="x" /><meta property="og:image" content="/img/og.jpg" /><link rel="canonical" href="x" /></head>';
    const out = headFor(html, pages().find((p) => p.path === '/p/redis')!);
    expect(out).toContain('<title>Redis Rate Limiting &amp; DDoS Protection · case study');
    expect(out).toContain('og:image" content="https://vinaykumarreddyportfolio.vercel.app/img/og/redis.jpg"');
    expect(out).toContain('"@type":"SoftwareSourceCode"');
    expect(out).toContain('canonical" href="https://vinaykumarreddyportfolio.vercel.app/p/redis"');
  });

  it('gives the job title he holds at the employer it names', () => {
    const person = pages()[0].jsonLd[0] as { jobTitle: string; worksFor: { name: string } };
    const head = JOURNEY.find((j) => j.head)!;
    expect(person.worksFor.name).toBe(head.org);
    expect(person.jobTitle).toBe(head.role);
  });
});
