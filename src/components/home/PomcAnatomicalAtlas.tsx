
import type { CSSProperties } from 'react';
import { round } from './release';
import { figureSources } from './figureSources';
const organs = [
  { name: 'Pituitary', tag: 'ACTH', palette: 'mc2', alpha: false, x: 106, y: 162,
    insight: 'Anterior pituitary corticotrophs process POMC through PC1/3 and release ACTH into the circulation.',
    ...figureSources.processing },
  { name: 'Adrenal cortex', tag: 'MC2R', palette: 'mc2', alpha: false, x: 314, y: 162,
    insight: 'ACTH activates MC2R on adrenal cortical cells to stimulate cortisol synthesis.',
    label: 'Mountjoy et al., Science (1992)', url: 'https://doi.org/10.1126/science.1325670' },
  { name: 'Epidermal melanocyte', tag: 'MC1R', palette: 'mc1', alpha: true, x: 106, y: 282,
    insight: 'In epidermal melanocytes, α-MSH activates MC1R to promote production of eumelanin.',
    ...figureSources.pigmentation },
  { name: 'Hypothalamus', tag: 'MC4R', palette: 'mc4', alpha: true, x: 314, y: 282,
    insight: 'In the brain, melanocortin signaling through MC4R helps restrain food intake.',
    label: 'Huszar et al., Cell (1997)', url: 'https://pubmed.ncbi.nlm.nih.gov/9019399/' },
];

function Anatomy({ index }: { index: number }) {
  if (index === 0) return <>
    <path className="ink-wash" d="M-57 0c-9-20 6-37 25-36 10-14 36-12 49-1 18-2 36 11 36 28 1 17-16 28-34 24l-9-7-5 13c-10 9-28 4-28-6-18 1-29-4-34-15Z" />
    <path className="ink-line" d="M-36-18c9-10 21-2 28-8m8-8c-4 12 6 18 15 17m4-16c7 4 13 9 14 17m-67 13c6-9 19-8 24-3m-13 21c1-10 9-12 14-12l8-13" />
    <ellipse className="ink-pigment" cx="-10" cy="17" rx="10" ry="6" />
  </>;
  // Raised 8 units so the gland's lower outline clears the "Adrenal cortex" label.
  if (index === 1) return <g transform="translate(0 -8)">
    <path className="ink-wash" d="M-58 8c6-12 25-16 38-7 10-19 31-24 48-16 15 7 27 15 30 27-23 15-32-3-51 2-22 6-43 12-65-6Z" />
    <path className="ink-line" d="M-28 10C-9 9 9-13 26-8 36-5 41 2 48 5M-8 19c21-12 26-9 39-5m-60 5c-16 16 8 28 32 15 15-9 36-8 47-11" />
    <path className="ink-pigment" d="M-53 7C-29 5-21 7-8-6 12-26 36-17 52 3 28-9 22-12 6-2-15 13-35 18-53 7Z" />
  </g>;
  if (index === 2) return <>
    <path className="ink-wash" d="M-64-28q16-12 32 0 16-12 32 0 16-12 32 0 16-12 32 0v38q-17 12-32 0-16 12-32 0-16 12-32 0-16 12-32 0Z" />
    <path className="ink-line" d="M-64-16h128m-96-12V8M0-28v39m32-39v39M-65 23q32-8 63-4t66 0" />
    <path className="ink-pigment" d="M-10 17q-3-11 11-15l14-15 4 2L8 4q15 1 36-17l3 3Q31 10 11 13 4 24-10 17Z" />
    <circle className="ink-dot" cx="19" cy="-17" r="2" /><circle className="ink-dot" cx="27" cy="-21" r="2" /><circle className="ink-dot" cx="42" cy="-17" r="2" />
  </>;
  return <>
    <path className="ink-wash" d="M-57-4c-6-16 8-34 23-34 14-15 37-10 48-3 20-5 40 10 41 26 3 14-7 24-20 30-4 10-26 15-36 6l-9-11c-16 9-42 4-47-14Z" />
    <path className="ink-line" d="M-38-24q12-8 21 3m5-16c-4 12 7 11 10 19m10-19q3 10 15 9m1 2c16-8 24 10 15 18M-45 0q8-13 23-6m0 18q5-18 26-18 14 0 22 12M8 4l6 14 1 12" />
    <path className="ink-pigment" d="M-9 5q14-11 25 4l-2 9Q2 18-9 5Z" />
  </>;
}

// The four organ fields, centred on their x and y above. The buttons laid over
// them take their grid from the same numbers.
const view = { width: 420, height: 334 };
const field = { width: 186, height: 102 };
const xs = organs.map(o => o.x), ys = organs.map(o => o.y);
const left = Math.min(...xs) - field.width / 2, right = view.width - Math.max(...xs) - field.width / 2;
const top = Math.min(...ys) - field.height / 2, bottom = view.height - Math.max(...ys) - field.height / 2;
const percent = (n: number, of: number) => `calc(${n} / ${of} * 100%)`;
const targetGrid = {
  '--atlas-inset': [percent(top, view.height), percent(right, view.width), percent(bottom, view.height), percent(left, view.width)].join(' '),
  // Gaps are percentages of the grid itself, not of the drawing.
  '--atlas-column-gap': percent(Math.max(...xs) - Math.min(...xs) - field.width, view.width - left - right),
  '--atlas-row-gap': percent(Math.max(...ys) - Math.min(...ys) - field.height, view.height - top - bottom),
} as CSSProperties;

const ribbonX = (residueBoundary: number) => round(20 + residueBoundary * 380 / 241);
const arcPaths = ['M226 96Q191 96 174 123', 'M226 96Q345 91 384 123',
  'M205 96C217 135 207 229 176 252', 'M205 96C225 145 204 218 318 222Q364 222 384 252'];

export default function PomcAnatomicalAtlas() {
  const titleId = 'atlas-diagram-title';
  const cutMaskId = 'cut-mask';
  const activeStart = ribbonX(111);
  return <div className="atlas plate">
    <div className="preview-controls" role="group" aria-label="Processing enzyme">
      {(['PC1/3', 'PC2'] as const).map(item => <button key={item} type="button" disabled aria-pressed={item === 'PC1/3'}>{item}</button>)}
    </div>
    <div className="atlas-svg">
      <svg viewBox={`0 0 ${view.width} ${view.height}`} role="img" aria-labelledby={titleId}>
        <title id={titleId}>Anatomical atlas of POMC, from peptide cleavage to organ signaling</title>
        <text className="tag atlas-label" x="20" y="20">POMC</text>
        <text className="atlas-label" x="400" y="16" textAnchor="end">241 residues after signal peptide removal</text>
        {[false, true].map(alpha => {
          const activeEnd = ribbonX(alpha ? 124 : 150);
          const cutX = ribbonX(alpha ? 129 : 152);
          const enzyme = alpha ? 'PC2' : 'PC1/3';
          const mask = cutMaskId + Number(alpha);
          return <g key={enzyme} data-cut="" display={alpha ? 'none' : undefined}>
        <defs><mask id={mask}>
          <rect x="0" y="28" width="420" height="48" fill="white" />
          <rect x={round(cutX-2.5)} y="28" width="5" height="48" fill="black" />
        </mask></defs>
        <path className="atlas-ribbon" mask={`url(#${mask})`} d="M20 53Q50 40 80 53T140 53T200 53T260 53T320 53T380 53l20-4" />
        <rect className={`ribbon-fragment ${alpha ? 'mc1' : 'mc2'}`} x={activeStart} y="39" width={round(activeEnd-activeStart)} height="26" rx="4" />
        <path className="ink-line" d={`M${activeStart} 69v6h${round(activeEnd-activeStart)}v-6`} />
        <text className="tag atlas-label" x={round((activeStart+activeEnd)/2)} y="91" textAnchor="middle">{alpha ? 'α-MSH' : 'ACTH'}</text>
        <line className="cut-guide" x1={cutX} x2={cutX} y1="33" y2="68" />
        <g transform={`translate(${cutX} 39)`}>
          <g className="atlas-scissors" key={enzyme}>
            <circle className="ink-line" cx="-7" cy="-12" r="4" /><circle className="ink-line" cx="7" cy="-12" r="4" />
            <path className="ink-line" d="M-5-8 6 12M5-8-6 12" />
          </g>
        </g>
        </g>;
        })}
        {organs.map(({ name, tag, palette, x, y }, i) => <g key={name} className={palette} data-active={i === 0}>
          <path className="signal-arc" d={arcPaths[i]} />
          <g transform={`translate(${x} ${y})`}>
            <rect className="anatomy-field" x={-field.width / 2} y={-field.height / 2} width={field.width} height={field.height} rx="9" />
            <Anatomy index={i} />
            <circle className="signal-pulse" cx="70" cy="-30" r="8" />
            <circle className="ink-dot" cx="70" cy="-30" r="3.5" />
            <text className="tag atlas-label" x="70" y="-15" textAnchor="middle">{tag}</text>
            <text className="atlas-organ" y="43" textAnchor="middle">{name}</text>
          </g>
        </g>)}
      </svg>
      <div className="atlas-targets" style={targetGrid} role="group" aria-label="Trace a signal to an organ">
        {organs.map(({ name, alpha }, i) => <button key={name} type="button" disabled data-enzyme={Number(alpha)} aria-pressed={i === 0}><span className="sr-only">{name}</span></button>)}
      </div>
    </div>
    <div aria-live="polite">{organs.map((organ, i) =>
      <p key={organ.name} hidden={i !== 0} className="preview-note atlas-readout">{organ.insight}{' '}<a href={organ.url}>{organ.label}</a></p>)}</div>
  </div>;
}
