import { describe, expect, it } from 'vitest';
import { GENAI_JD, JAVA_JD, NURSE_JD } from './fixtures/jds';
import { matchJD, requirements } from './match';

describe('job-description matcher', () => {
  it('reads requirement lines and skips headings and the offer', () => {
    const reqs = requirements(GENAI_JD);
    expect(reqs.some((r) => /LangGraph/.test(r))).toBe(true);
    expect(reqs.some((r) => /insurance|equal opportunity/i.test(r))).toBe(false);
    expect(reqs.some((r) => /:$/.test(r))).toBe(false);
  });

  it('finds strong evidence for a Gen AI role', () => {
    const m = matchJD(GENAI_JD);
    console.log('genai', m.rows.map((r) => `${r.grade.padEnd(7)} ${r.req} | ${r.hits.map((h) => h.id).join(',')} | +${r.matched.join(",")} -${r.missing.join(',')}`).join('\n'));
    expect(m.strong).toBeGreaterThanOrEqual(Math.ceil(m.rows.length * 0.6));
    expect(m.gap).toBeLessThanOrEqual(2);
  });

  it('finds most of a Java backend role, and names the gaps', () => {
    const m = matchJD(JAVA_JD);
    console.log('java', m.rows.map((r) => `${r.grade.padEnd(7)} ${r.req} | ${r.hits.map((h) => h.id).join(',')} | +${r.matched.join(",")} -${r.missing.join(',')}`).join('\n'));
    expect(m.strong + m.partial).toBeGreaterThanOrEqual(4);
    const k8s = m.rows.find((r) => /Kubernetes/.test(r.req))!;
    expect(k8s.missing).toContain('Kubernetes');
  });

  it('shows mostly gaps for an unrelated role', () => {
    const m = matchJD(NURSE_JD);
    console.log('nurse', m.rows.map((r) => `${r.grade.padEnd(7)} ${r.req} | ${r.hits.map((h) => h.id).join(',')} | +${r.matched.join(",")} -${r.missing.join(',')}`).join('\n'));
    expect(m.gap).toBeGreaterThanOrEqual(m.rows.length - 1);
    expect(m.strong).toBe(0);
  });
});
