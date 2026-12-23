// Match a job description against the corpus, in the browser, with no model. Each requirement in
// the description goes through the same search() as the ask box; how many of its words the top
// chunks actually contain decides strong, partial or no match. Gaps are shown, not hidden.

import { SYN, indexedTerms, search, termsOf, type Chunk } from './corpus';

export type Grade = 'strong' | 'partial' | 'gap';
/** `matched` and `missing` are the requirement's own words, as written. */
export type Row = { req: string; grade: Grade; hits: Chunk[]; matched: string[]; missing: string[] };

// Lines that describe the employer or the offer, not what the candidate needs to have.
const NOISE = /\b(equal opportunity|benefits?|salary|compensation|perks|insurance|holidays?|about (us|the company)|apply|application|we offer|visa|relocation|diversity|disabilit|ctc|lpa|stipend)\b/i;
// Words that make a line read like a requirement.
const ASK = /\b(experience|knowledge|familiar|proficien|understanding|skills?|ability|hands-on|expertise|strong|background|degree|build|design|develop|implement|work with|using|years?)\b/i;
// Words a requirement is made of that say nothing about the skill itself.
const FILLER = new Set(
  'experience experienced knowledge familiarity familiar proficiency proficient understanding skill ability hands-on handson expertise strong solid good excellent deep working work background year plus least must nice preferred required requirement bonus candidate team role using use build building develop developing design designing implement implementing able including etc such like other related similar various modern best practice practices production level via'.split(' ').map((w) => termsOf(w)[0] ?? w),
);

/** Splits a job description into its requirement lines: bullets, short sentences, comma-free clauses. */
export function requirements(jd: string, max = 16): string[] {
  const lines = jd
    .replace(/\r/g, '')
    .split(/\n|•|·|;|(?<=[a-z0-9)])\.\s+(?=[A-Z])/)
    .map((l) => l.replace(/^\s*(?:[-*–—>]+|\d+[.)](?=\s))\s*/, '').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 3 && l.length <= 260 && !/:$/.test(l) && !NOISE.test(l));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const l of lines) {
    const key = termsOf(l).join(' ');
    if (!key || seen.has(key)) continue;
    // a one- or two-word line is a skill in a list; a longer one must read like a requirement
    const short = l.split(/\s+/).length <= 4;
    if (!short && !ASK.test(l) && termsOf(l).length > 10) continue;
    seen.add(key);
    out.push(l);
    if (out.length >= max) break;
  }
  return out;
}

export function grade(req: string): Row {
  const want = [...new Set(termsOf(req).filter((t) => !FILLER.has(t) && t.length > 1 && /[a-z]/.test(t)))];
  const hits = search(req, 3).hits.map((h) => h.c);
  const known = new Set(hits.flatMap((c) => [...indexedTerms(c)]));
  // a word counts when the chunks hold it or one of the search's own synonyms for it
  const has = (t: string) => known.has(t) || (SYN[t] ?? []).some((x) => known.has(termsOf(x)[0] ?? x));
  // show the words as the description wrote them, not as stems
  const raw = new Map<string, string>();
  for (const w of req.split(/[^A-Za-z0-9+#.-]+/)) {
    const t = termsOf(w)[0];
    if (t && !raw.has(t)) raw.set(t, w.replace(/[.-]+$/, ''));
  }
  const say = (t: string) => raw.get(t) ?? t;
  const matched = want.filter(has).map(say);
  const missing = want.filter((t) => !has(t)).map(say);
  const share = want.length ? matched.length / want.length : 0;
  const g: Grade = !hits.length || !matched.length ? 'gap' : share >= 0.5 || matched.length >= 3 ? 'strong' : share > 0.34 || matched.length >= 2 ? 'partial' : 'gap';
  return { req, grade: g, hits: g === 'gap' ? [] : hits, matched, missing };
}

export function matchJD(jd: string) {
  const rows = requirements(jd).map(grade);
  const count = (g: Grade) => rows.filter((r) => r.grade === g).length;
  return { rows, strong: count('strong'), partial: count('partial'), gap: count('gap') };
}
