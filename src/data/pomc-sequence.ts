// UniProt P01189, human canonical sequence version 2, checked 2026-12-28.
// https://rest.uniprot.org/uniprotkb/P01189.txt — one-based inclusive coordinates.
export const precursor =
  'MPRSCCSRSGALLLALLLQASMEVRGWCLESSQCQDLTTESNLLECIRACKPDLSAETPM' +
  'FPGNGDEQPLTENPRKYVMGHFRWDRFGRRNSSSSGSSGAGQKREDVSAGEDCGPLPEGG' +
  'PEPRSDGAKPGPREGKRSYSMEHFRWGKPVGKKRRPVKVYPNGAEDESAEAFPLEFKREL' +
  'TGQRLREGDGPDGPADDGAGAQADLEHSLLVAAEKKDEGPYRMEHFRWGSPPKDKRYGGF' +
  'MTSEKSQTPLVTLFKNAIIKNAYKKGE';

function segment(start: number, end: number, form?: string) {
  return { start, end, form, letters: precursor.slice(start - 1, end) };
}

export const regions = {
  pomc: segment(1, 267, 'Full precursor'),
  npp: segment(27, 102),
  'g-msh': segment(77, 87, 'γ1-MSH'),
  jp: segment(105, 134, 'Potential peptide'),
  acth: segment(138, 176),
  'a-msh': segment(138, 150),
  clip: segment(156, 176),
  'b-lph': segment(179, 267),
  'g-lph': segment(179, 234),
  'b-msh': segment(217, 234),
  'b-endorphin': segment(237, 267),
};

// Glycine extends the γ1 backbone by one position in γ2.
export const gamma2 = segment(77, 88).letters;
export function regionFor(id: string) {
  if (!Object.hasOwn(regions, id)) throw new Error('Missing POMC coordinates for ' + id);
  return regions[id as keyof typeof regions];
}
