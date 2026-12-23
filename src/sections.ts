// The guided questions' anchors, for the nav and the palette. Kept apart from corpus.ts so the
// page's first bundle doesn't carry the search index; a test keeps the two in step.

export const SECTIONS = [
  { id: 'q-who', label: 'Who' },
  { id: 'q-shipped', label: 'Shipped' },
  { id: 'q-method', label: 'Method' },
  { id: 'q-history', label: 'History' },
  { id: 'q-toolbox', label: 'Toolbox' },
  { id: 'q-proof', label: 'Proof' },
  { id: 'q-contact', label: 'Contact' },
];

/** Fired once the corpus section is on the page, so anything that looks for its anchors can look again. */
export const CORPUS_READY = 'vkr-corpus-ready';
