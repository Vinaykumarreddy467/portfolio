import { describe, expect, it } from 'vitest';
import { PROJECTS, STUDIES } from './data';
import { layout } from './components/Study';

describe('case studies', () => {
  it('has one for every project, and none for a project that does not exist', () => {
    expect(Object.keys(STUDIES).sort()).toEqual(PROJECTS.map((p) => p.id).sort());
  });

  for (const [id, s] of Object.entries(STUDIES)) {
    it(`${id}: every edge joins two of its nodes, and node ids are unique`, () => {
      const ids = s.nodes.map((n) => n.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const e of s.edges) {
        expect(ids).toContain(e.from);
        expect(ids).toContain(e.to);
      }
      expect(s.decisions.length).toBeGreaterThan(2);
    });

    for (const vertical of [false, true]) {
      it(`${id}: no two boxes overlap (${vertical ? 'phone' : 'wide'})`, () => {
        const { boxes, w } = layout(s, vertical);
        const bs = [...boxes.values()];
        for (const a of bs) {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(a.x + a.w).toBeLessThanOrEqual(w + 0.5);
          for (const b of bs) {
            if (a === b) continue;
            const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + 54 <= b.y || b.y + 54 <= a.y;
            expect(apart, `${a.id} overlaps ${b.id}`).toBe(true);
          }
        }
      });
    }
  }
});
