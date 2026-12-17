// Sentence splitting for short excerpts. Common abbreviations in this site's
// prose ("e.g.", "vs.", "et al.", "approx.") do not end a sentence.
const ABBREVIATIONS = /(?:\b(?:e\.g|i\.e|vs|et al|approx|ca|cf|Fig|Figs|No|Dr|Mr|Ms|St|U\.S|Ph)|\b[A-Z])\.$/;

/** Splits text into sentences, keeping each sentence's final punctuation. */
export function sentences(text) {
  const out = [];
  let current = '';
  for (const part of text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?][”’")\]]?)\s+(?=[“"‘(\[]?[A-Z0-9α-ωΑ-Ω])/u)) {
    current = current ? current + ' ' + part : part;
    if (!ABBREVIATIONS.test(current.replace(/[”’")\]]+$/, ''))) {
      out.push(current);
      current = '';
    }
  }
  if (current) out.push(current);
  return out;
}
