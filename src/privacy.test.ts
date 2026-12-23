import { describe, expect, it } from 'vitest';
import { CHUNKS } from './corpus';
import * as data from './data';
import { PHONE } from './fixtures/privacy';
import { corpusJson, headFor, llmsTxt, pages } from './publish';


describe('privacy', () => {
  it('keeps phone numbers out of data.ts, which ships in the page bundle', () => {
    expect(JSON.stringify(data)).not.toMatch(PHONE);
  });
  it('keeps them out of the corpus, corpus.json, llms.txt and every page head', () => {
    expect(JSON.stringify(CHUNKS)).not.toMatch(PHONE);
    expect(JSON.stringify(corpusJson())).not.toMatch(PHONE);
    expect(llmsTxt()).not.toMatch(PHONE);
    pages().forEach((p) => expect(headFor('<head><title>x</title></head>', p)).not.toMatch(PHONE));
  });
  it('would catch one', () => {
    expect('call +91 98765 43210').toMatch(PHONE);
    expect('9876543210').toMatch(PHONE);
  });
});
