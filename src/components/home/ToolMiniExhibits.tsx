import { missingRecord } from '../../lib/record-labels';
import { useId, useState } from 'react';
import { assayNote, bindingRefs, bindingRows, concentration, measurementLabel, measurementType, receptorSpecies } from '../../data/binding';
import { ACTION_LABEL, ligands, receptorIds, type Action } from '../../data/ligands';
import { buildLigands, widthPct } from '../../data/selectivity';

type Tool = 'explorer' | 'selectivity' | 'binding-matrix' | 'dose-curve';
const colors = ['mc1', 'mc2', 'mc3', 'mc4', 'mc5'];
const explorerLigands = [
  ...ligands.filter(({ id }) => id === 'a-msh' || id === 'setmelanotide'),
  { name: 'Atumelnant', actions: { MC1R: null, MC2R: 'antagonist', MC3R: null, MC4R: null, MC5R: null } as const },
];
const sign: Record<Exclude<Action, null>, string> = {
  agonist: '+', partial: '±', antagonist: '⊥', inverse: '−',
};

function Explorer() {
  const [selected, setSelected] = useState(0);
  const ligand = explorerLigands[selected];
  const [dial, setDial] = useState(0);
  const titleId = useId();
  const action = ligand.actions[receptorIds[dial]];
  return <>
    <div className="preview-controls" role="group" aria-label="Select a ligand">
      {explorerLigands.map(({ name }, i) => (
        <button key={name} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}>{name}</button>
      ))}
    </div>
    <svg viewBox="0 0 320 79" role="group" aria-labelledby={titleId}>
      <title id={titleId}>{`Five receptor dials for ${ligand.name}`}</title>
      <path className="preview-axis" d="M32 30h256" />
      {receptorIds.map((id, i) => {
        const state = ligand.actions[id];
        return <g key={id} className={colors[i]} transform={`translate(${32 + i * 64} 0)`}
          role="button" tabIndex={0} aria-pressed={dial === i} aria-label={`${id}: ${state ? ACTION_LABEL[state] : missingRecord}`}
          onClick={() => setDial(i)} onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setDial(i);
            }
          }}>
          <circle className="dial-hit" cy="30" r="24" />
          <path className="preview-stroke" d="M-14 17l-3-3m17-3V7m14 10 3-3" />
          <circle className={state ? 'preview-node' : 'preview-empty'} cy="30" r="15" />
          <text className="preview-sign" y="36" textAnchor="middle">{state ? sign[state] : '·'}</text>
          <text className="tag" y="70" textAnchor="middle">{id}</text>
        </g>;
      })}
    </svg>
    <p className="preview-note" aria-live="polite">
      {ligand.name} · <strong>{receptorIds[dial]}</strong> · {action ? ACTION_LABEL[action] : missingRecord}
      <br /><span className="dial-legend">+ Agonist</span> <span className="dial-legend">± Partial</span> <span className="dial-legend">⊥ Antagonist</span> <span className="dial-legend">· {missingRecord}</span>
    </p>
  </>;
}

const comparisonIds = ['melanotan-2', 'setmelanotide', 'bremelanotide', 'atumelnant'];
const gaps = buildLigands().filter(({ id }) => comparisonIds.includes(id));
function Selectivity() {
  const [selected, setSelected] = useState('setmelanotide');
  const titleId = useId();
  const ligand = gaps.find(({ id }) => id === selected);
  const gap = ligand?.window ? ligand : undefined;
  const x = (fold: number) => 19 + 281 * Math.log10(fold) / 2;
  const affinities = gap && [gap.primary, gap.secondRid].map(id => {
    const row = gap.rows.find(row => row.rid === id);
    return row ? `${id} ${row.nm}` : id;
  }).join(' vs. ');
  return <>
    <div className="preview-controls" role="group" aria-label="Select a scaffold">
      {comparisonIds.map(id => <button key={id} type="button" aria-pressed={selected === id} onClick={() => setSelected(id)}>
        {gaps.find(entry => entry.id === id)?.name ?? 'Atumelnant'}
      </button>)}
    </div>
    <svg viewBox="0 0 320 83" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{gap ? `${gap.name}, ${gap.windowDisplay} affinity gap` : `${ligand?.name ?? 'Atumelnant'}: no matched affinity comparison in this matrix`}</title>
      <rect className="selectivity-band" x="19" y="17" width={x(3) - 19} height="27" rx="3" />
      <path className="preview-axis" d="M19 44h281" />
      {gap && <g className="mc4">
        <path className="preview-stroke" d={`M19 29H${x(gap.window)}`} />
        <circle className="preview-node" cx={x(gap.window)} cy="29" r="5" />
      </g>}
      {[1, 10, 100].map(fold => <g key={fold} transform={`translate(${x(fold)} 0)`}>
        <path className="preview-axis" d="M0 44v7" />
        <text className="tag" y="68" textAnchor="middle">{fold}×</text>
      </g>)}
      <text x="94" y="32">Low affinity separation</text>
    </svg>
    <p className="preview-note" aria-live="polite">
      {gap ? <><strong>{gap.windowDisplay}</strong> · {affinities} ·{' '}
          <a href={`https://pubmed.ncbi.nlm.nih.gov/${gap.id === 'setmelanotide' ? 19646498 : 22335602}/`}>Human Kᵢ panel</a></> :
        selected === 'melanotan-2'
          ? 'Melanotan II has mixed assay records. No matched affinity fold-gap is shown.'
          : <>Atumelnant: human MC2R Kᵦ 0.34 nM (functional antagonism).{' '}
              <a href="https://pubmed.ncbi.nlm.nih.gov/38628803/">Discovery study</a>.</>}
    </p>
    <p className="preview-note">Broad receptor engagement can contribute to tanning and nausea. The shaded band marks a small assay gap (&lt;3×). Clinical effects also depend on exposure and signaling.</p>
  </>;
}

const matrixRows = bindingRows.filter(({ id }) => ['a-msh', 'acth', 'bremelanotide', 'setmelanotide'].includes(id));
const matrixCells = matrixRows.flatMap(row => receptorIds.map((id, column) => {
  const cell = row.cells[id];
  const value = cell
    ? `${measurementLabel(cell)} ${concentration(cell)} · ${receptorSpecies(cell)} · ${measurementType(cell)}`
    : missingRecord;
  return { label: `${row.name} · ${id} · ${value}`, cell, column };
}));

function Matrix() {
  const [pinned, setPinned] = useState<number | null>(null);
  const [lastCell, setLastCell] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const active = focus ?? lastCell ?? pinned;
  const cell = active === null ? undefined : matrixCells[active].cell;
  return <>
    <svg viewBox="0 0 320 124" role="group" aria-label="Binding matrix, four ligands across five receptors">
      {receptorIds.map((id, i) => <text key={id} className="tag" x={129 + i * 41} y="13" textAnchor="middle">{id}</text>)}
      {matrixRows.map(({ name, id }, row) => <text key={id} x="1" y={36 + row * 26}>{name}</text>)}
      {matrixCells.map(({ label, cell, column }, i) => (
        <g key={label} role="button" tabIndex={0} aria-label={label} aria-pressed={pinned === i}
          className={colors[column]} onPointerEnter={() => setLastCell(i)}
          onFocus={() => { setFocus(i); setLastCell(i); }} onBlur={() => setFocus(null)}
          onClick={() => { setLastCell(i); setPinned(pinned === i ? null : i); }}
          onKeyDown={event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            setPinned(pinned === i ? null : i);
          }}>
          <rect className={cell ? 'preview-node' : 'preview-empty'} x={111 + column * 41}
            y={20 + Math.floor(i / 5) * 26} width="36" height="22" rx="3"
            fillOpacity={cell ? 0.24 + 0.76 * widthPct(cell.p) / 100 : 1} />
          {active === i && <rect className="matrix-active" x={111 + column * 41}
            y={20 + Math.floor(i / 5) * 26} width="36" height="22" rx="3" />}
        </g>
      ))}
    </svg>
    <p className="preview-note" aria-live="polite">
      {active === null ? 'Select a cell for its nM value. Darker cells indicate higher −log molar values in the cited assays.' : matrixCells[active].label}
    </p>
    {cell && <p className="preview-note">
      {assayNote(cell)}{' '}
      <a href={`https://pubmed.ncbi.nlm.nih.gov/${cell.pmid}/`} title={bindingRefs[cell.pmid]}>
        {cell.verifiedPrimary ? 'Primary measurement' : 'Curated reference'} · PMID {cell.pmid}
      </a>
    </p>}
  </>;
}

const y = (c: number) => 91 - c * 0.94;
const threshold = 55;
const lowerWindow = 18;
const bolusShape = (t: number) => Math.exp(-0.35 * t) - Math.exp(-2.5 * t);
const bolusMax = bolusShape(Math.log(2.5 / 0.35) / (2.5 - 0.35));
const releaseSamples = Array.from({ length: 81 }, (_, i) => {
  const t = i * 12 / 80;
  return {
    x: 19 + i * 281 / 80,
    bolus: 78 * bolusShape(t) / bolusMax,
    sustained: 41 * (1 - Math.exp(-t / 1.65)),
  };
});

function Dose() {
  const [release, setRelease] = useState(0);
  const titleId = useId();
  const points = releaseSamples.map(sample => ({
    x: sample.x, c: sample.bolus * (1 - release / 100) + sample.sustained * release / 100,
  }));
  const peak = Math.max(...points.map(({ c }) => c));
  return <>
    <label className="release-control">
      Release profile <input type="range" min="0" max="100" value={release}
        aria-valuetext={`${release}% sustained-release profile`} onChange={event => setRelease(event.currentTarget.valueAsNumber)} />
    </label>
    <div className="release-endpoints"><span>Bolus</span><span>Sustained release</span></div>
    <svg viewBox="0 0 320 116" role="img" aria-labelledby={titleId}>
      <title id={titleId}>Illustrative relative concentration over 12 hours</title>
      <rect className="dose-window mc4" x="19" y={y(threshold)} height={y(lowerWindow) - y(threshold)} width="281" />
      <path className="preview-axis" d="M19 13v78h281" />
      <path className="preview-axis nausea-line" d={`M19 ${y(threshold)}h281`} />
      <polyline className={`preview-stroke ${peak > threshold ? 'mc1' : 'mc4'}`}
        points={points.map(point => `${point.x.toFixed(2)},${y(point.c).toFixed(2)}`).join(' ')} />
      <text x="300" y={y(threshold) - 5} textAnchor="end">Model nausea threshold</text>
      <text x="300" y={y(32)} textAnchor="end">Model therapeutic window</text>
      <text x="19" y="109">0 h</text><text x="300" y="109" textAnchor="end">12 h</text>
    </svg>
    <p className="preview-note" aria-live="polite">
      Peak {peak > threshold ? 'above the model threshold' : 'within the model window'}. Illustrative relative concentrations.
    </p>
  </>;
}

const previews = { explorer: Explorer, selectivity: Selectivity, 'binding-matrix': Matrix, 'dose-curve': Dose };
export default function ToolMiniExhibits({ tool }: { tool: Tool }) {
  const Preview = previews[tool];
  return <div className="tool-preview"><Preview /></div>;
}
