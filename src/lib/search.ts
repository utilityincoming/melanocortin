// Match Greek peptide names, subscripted indices and punctuation consistently.
export function normalize(text: string) {
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
    .replaceAll('α', 'alpha').replaceAll('β', 'beta').replaceAll('γ', 'gamma')
    .replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
