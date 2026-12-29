import type { CSSProperties } from 'react';
import { releaseCurve, round, y, threshold, lowerWindow } from './release';
import { missingRecord } from '../../lib/record-labels';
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
  agonist: '+', weaker: '±', unclassified: '?', antagonist: '⊥', inverse: '−',
};

// The dials' geometry, shared by the drawing and the buttons laid over it.
const dial = { width: 320, height: 79, y: 30, r: 24, x: (i: number) => 32 + i * 64 };
const percent = (n: number, of: number) => `calc(${n} / ${of} * 100%)`;
const dialBox = { '--dial-top': percent(dial.y - dial.r, dial.height), '--dial-width': percent(2 * dial.r, dial.width), '--dial-height': percent(2 * dial.r, dial.height) } as CSSProperties;

function Explorer() {
  return <>
    <div className="preview-controls" role="group" aria-label="Select a compound">
      {explorerLigands.map(({ name }, i) => (
        <button key={name} type="button" disabled aria-pressed={!i}>{name}</button>
      ))}
    </div>
    {explorerLigands.map((ligand, selected) => {
      const titleId = 'dials-' + selected;
      return <div data-panel="" key={ligand.name} hidden={selected !== 0}>
    <div className="dials" style={dialBox}>
    <svg viewBox={`0 0 ${dial.width} ${dial.height}`} role="img" aria-labelledby={titleId}>
      <title id={titleId}>{`Five receptor dials for ${ligand.name}`}</title>
      <path className="preview-axis" d="M32 30h256" />
      {receptorIds.map((id, i) => {
        const state = ligand.actions[id];
        return <g key={id} className={colors[i]} transform={`translate(${dial.x(i)} 0)`}>
          <path className="preview-stroke" d="M-14 17l-3-3m17-3V7m14 10 3-3" />
          <circle className={state ? 'preview-node' : 'preview-empty'} cy="30" r="15" />
          <text className="preview-sign" y="36" textAnchor="middle">{state ? sign[state] : '·'}</text>
          <text className="tag" y="70" textAnchor="middle">{id}</text>
        </g>;
      })}
    </svg>
    <div className="dial-targets" role="group" aria-label={`Receptors for ${ligand.name}`}>
      {receptorIds.map((id, i) => {
        const state = ligand.actions[id];
        return <button key={id} type="button" disabled aria-pressed={!i} aria-label={`${id}: ${state ? ACTION_LABEL[state] : missingRecord}`}
          style={{ '--dial-left': percent(dial.x(i) - dial.r, dial.width) } as CSSProperties} />;
      })}
    </div>
    </div>
    <p className="preview-note" aria-live="polite">
      {receptorIds.map((rid, i) => {
        const action = ligand.actions[rid];
        return <span key={rid} data-dial="" hidden={i !== 0}>{ligand.name} · <strong>{rid}</strong> · {action ? ACTION_LABEL[action] : missingRecord}</span>;
      })}
      <br /><span className="dial-legend">+ Agonist</span> <span className="dial-legend">± Partial</span> <span className="dial-legend">⊥ Antagonist</span> <span className="dial-legend">· {missingRecord}</span>
    </p></div>;
    })}
  </>;
}

const comparisonIds = ['melanotan-2', 'setmelanotide', 'bremelanotide', 'atumelnant'];
const gaps = buildLigands().filter(({ id }) => comparisonIds.includes(id));
function Selectivity() {
  return <>
    <div className="preview-controls" role="group" aria-label="Select a scaffold">
      {comparisonIds.map(id => <button key={id} type="button" disabled aria-pressed={id === 'setmelanotide'}>
        {gaps.find(entry => entry.id === id)?.name ?? 'Atumelnant'}
      </button>)}
    </div>
    {comparisonIds.map(selected => <div data-panel="" key={selected} hidden={selected !== 'setmelanotide'}>
      <Gap selected={selected} />
    </div>)}
    <p className="preview-note">The shaded band marks a small assay gap (&lt;3×). Clinical effects also depend on exposure and signaling.</p>
  </>;
}

function Gap({ selected }: { selected: string }) {
  const titleId = 'gap-' + selected;
  const ligand = gaps.find(({ id }) => id === selected);
  const gap = ligand?.window ? ligand : undefined;
  const x = (fold: number) => round(19 + 281 * Math.log10(fold) / 2);
  const affinities = gap && [gap.primary, gap.secondRid].map(id => {
    const row = gap.rows.find(row => row.rid === id);
    return row ? `${id} ${row.nm}` : id;
  }).join(' vs. ');
  return <>
    <svg viewBox="0 0 320 83" role="img" aria-labelledby={titleId}>
      <title id={titleId}>{gap ? `${gap.name}, ${gap.windowDisplay} affinity gap` : `${ligand?.name ?? 'Atumelnant'}: no matched affinity comparison in this matrix`}</title>
      <rect className="selectivity-band" x="19" y="17" width={round(x(3) - 19)} height="27" rx="3" />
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
          <a href="https://pubmed.ncbi.nlm.nih.gov/19646498/">Human Kᵢ panel</a></> :
        selected === 'bremelanotide'
          ? <a href="/binding-matrix#bremelanotide-evidence">Bremelanotide has Kᵢ estimates for three human receptors and an IC₅₀ for MC5R.</a> :
        selected === 'melanotan-2'
          ? 'Melanotan II has displacement IC₅₀ measurements. No matched affinity fold-gap is shown.'
          : <>Atumelnant: human MC2R Kᵦ 0.34 nM (functional antagonism).{' '}
              <a href="https://pubmed.ncbi.nlm.nih.gov/38628803/">Discovery study</a>.</>}
    </p>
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
  return <>
    <svg viewBox="0 0 320 124" role="group" aria-label="Binding matrix, four compounds across five receptors">
      {receptorIds.map((id, i) => <text key={id} className="tag" x={129 + i * 41} y="13" textAnchor="middle">{id}</text>)}
      {matrixRows.map(({ name, id }, row) => <text key={id} x="1" y={36 + row * 26}>{name}</text>)}
      {matrixCells.map(({ label, cell, column }, i) => (
        <g key={label} role="button" tabIndex={-1} aria-label={label} aria-pressed="false" className={colors[column]}>
          <rect className={cell ? 'preview-node' : 'preview-empty'} x={111 + column * 41}
            y={20 + Math.floor(i / 5) * 26} width="36" height="22" rx="3"
            fillOpacity={cell ? round(0.24 + 0.76 * widthPct(cell.p) / 100) : 1} />
        </g>
      ))}
    </svg>
    {/* Announces the selected cell only. The notes below also follow the
        pointer and focus, so they stay silent. */}
    <p className="sr-only" aria-live="polite" />
    <div data-cell-notes="">
      <p className="preview-note">Select a cell for its nM value. Darker cells indicate higher −log molar values in the cited assays.</p>
      {matrixCells.map(({label,cell}) => <p key={label} className="preview-note" hidden>
        {label}{cell && <> · {assayNote(cell)}{' '}
          <a href={`https://pubmed.ncbi.nlm.nih.gov/${cell.pmid}/`} title={bindingRefs[cell.pmid]}>
            {cell.verifiedPrimary ? 'Primary measurement' : 'Curated reference'} · PMID {cell.pmid}
          </a></>}
      </p>)}
    </div>
  </>;
}

function Dose() {
  const titleId = 'release-title';
  const release = 0;
  const curve = releaseCurve(release);
  return <>
    <label className="release-control">
      Release profile <input type="range" min="0" max="100" defaultValue={release} disabled
        aria-valuetext={`${release}% sustained-release profile`} />
    </label>
    <div className="release-endpoints"><span>Bolus</span><span>Sustained release</span></div>
    <svg viewBox="0 0 320 116" role="img" aria-labelledby={titleId}>
      <title id={titleId}>Illustrative relative concentration over 12 hours</title>
      <rect className="dose-window mc4" x="19" y={y(threshold)} height={round(y(lowerWindow) - y(threshold))} width="281" />
      <path className="preview-axis" d="M19 13v78h281" />
      <path className="preview-axis nausea-line" d={`M19 ${y(threshold)}h281`} />
      <polyline className={`preview-stroke ${curve.color}`} points={curve.points} />
      <text x="300" y={y(threshold) - 5} textAnchor="end">Model reference line</text>
      <text x="300" y={y(32)} textAnchor="end">Illustrative range</text>
      <text x="19" y="109">0 h</text><text x="300" y="109" textAnchor="end">12 h</text>
    </svg>
    <p className="preview-note" aria-live="polite">
      {curve.text}
    </p>
  </>;
}

const previews = { explorer: Explorer, selectivity: Selectivity, 'binding-matrix': Matrix, 'dose-curve': Dose };
export default function ToolMiniExhibits({ tool }: { tool: Tool }) {
  const Preview = previews[tool];
  return <div className="tool-preview" data-tool={tool}><Preview /></div>;
}
