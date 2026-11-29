import { useState } from 'react';

// UniProt P01189 coordinates minus the 26-residue signal peptide.
const residues = 241;
const width = 482;
const origin = 9;
const domains = [
  { name: 'γ-MSH', start: 51, end: 61, color: 'mc3', pc2: true },
  { name: 'ACTH', start: 112, end: 150, color: 'mc2', pc2: false },
  { name: 'α-MSH', start: 112, end: 124, color: 'mc1', pc2: true },
  { name: 'β-MSH', start: 191, end: 208, color: 'mc4', pc2: true },
  { name: 'β-endorphin', start: 211, end: 241, color: 'mc5', pc2: true },
];
// Boundaries after basic cleavage motifs; final peptide ends reflect trimming.
const firstCuts = [78, 111, 152];
const secondCuts = [50, 64, 129, 190, 210];
const modes = ['Pituitary · PC1/3 only', 'Skin & hypothalamus · PC1/3 + PC2'];
const x = (boundary: number) => origin + boundary / residues * width;

export default function PomcSequenceMap() {
  const [pc2, setPC2] = useState(false);
  return <figure className="plate interactive-figure sequence-preview">
    <h3>Where POMC is cut</h3>
    <div className="preview-controls" role="group" aria-label="Tissue and convertases">
      {modes.map((label, i) => (
        <button key={label} type="button" aria-pressed={pc2 === Boolean(i)} onClick={() => setPC2(Boolean(i))}>{label}</button>
      ))}
    </div>
    <svg viewBox="0 0 500 107" role="img" aria-label={`241-residue POMC after signal-peptide removal. ${domains.map(d => `${d.name} ${d.start}–${d.end}`).join(', ')}. ${pc2 ? 'PC1/3 and PC2 processing highlighted.' : 'PC1/3 processing highlighted.'}`}>
      <rect className="preview-empty" x={origin} y="31" width={width} height="23" rx="3" />
      {domains.map(d => {
        const left = x(d.start - 1);
        const span = x(d.end) - left;
        const center = left + span / 2;
        const nested = d.name === 'α-MSH';
        const terminal = d.name === 'β-endorphin';
        const below = nested || terminal;
        const active = d.pc2 === pc2;
        return <g key={d.name} className={d.color}>
          <rect className={active ? 'preview-node' : 'preview-empty'} x={left} y={nested ? 42 : 31}
            width={span} height={nested ? 12 : 23} rx="2" />
          <path className="preview-axis" d={`M${center} ${below ? '55v10' : '30v-8'}`} />
          <text className="tag" x={terminal ? x(residues) : center} y={below ? 82 : 15}
            textAnchor={terminal ? "end" : "middle"}>{d.name}</text>
        </g>;
      })}
      {firstCuts.map(cut => <path key={cut} className="preview-stroke mc2" d={`M${x(cut)} 28v-7`} />)}
      {pc2 && secondCuts.map(cut => <path key={cut} className="preview-stroke mc1" d={`M${x(cut)} 56v7`} />)}
      <text className="tag" x={origin} y="103">1</text>
      <text className="tag" x={x(residues)} y="103" textAnchor="end">241</text>
    </svg>
    <p className="preview-note" aria-live="polite">
      {pc2 ? 'PC2 processing of ACTH yields α-MSH after trimming and modification. α-MSH signals through MC1R and MC4R, among other receptors.' :
        'Anterior pituitary corticotrophs release ACTH, which activates adrenal MC2R to stimulate cortisol production.'}
    </p>
    <figcaption className="preview-note">
      Selected peptides and processing boundaries. Numbering starts after the 26-residue signal peptide.
      {' '}<a href="https://www.uniprot.org/uniprotkb/P01189/entry">UniProt P01189</a>
      {' '}· <a href="/pomc">Explore the full cleavage tree →</a>
    </figcaption>
  </figure>;
}
