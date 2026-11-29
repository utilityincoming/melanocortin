import { useState } from 'react';
import { bindingRows } from '../../data/binding';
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
  const activeReceptors = receptorIds.flatMap(id => {
    const action = ligand.actions[id];
    return action ? [`${id} ${sign[action]}`] : [];
  });
  return <>
    <div className="preview-controls" role="group" aria-label="Select a ligand">
      {explorerLigands.map(({ name }, i) => (
        <button key={name} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}>{name}</button>
      ))}
    </div>
    <svg viewBox="0 0 320 74" role="img" aria-label={`${ligand.name}. ${receptorIds.map(id => {
      const action = ligand.actions[id];
      return `${id} ${action ? ACTION_LABEL[action] : 'inactive'}`;
    }).join(', ')}`}>
      <path className="preview-axis" d="M32 26h256" />
      {receptorIds.map((id, i) => {
        const action = ligand.actions[id];
        return <g key={id} className={colors[i]} transform={`translate(${32 + i * 64} 0)`}>
          <circle className={action ? 'preview-node' : 'preview-empty'} cy="26" r="17" />
          <text className="preview-sign" y="32" textAnchor="middle">{action ? sign[action] : '·'}</text>
          <text className="tag" y="66" textAnchor="middle">{id}</text>
        </g>;
      })}
    </svg>
    <p className="preview-note" aria-live="polite">
      {ligand.name} · {activeReceptors.join(' · ')}
      <br />+ Agonist · ± Partial · ⊥ Antagonist · · Inactive
    </p>
  </>;
}

const gaps = buildLigands().filter(({ id }) => id === 'setmelanotide' || id === 'bremelanotide');
function Selectivity() {
  const [selected, setSelected] = useState(0);
  const gap = gaps[selected];
  const affinities = [gap.primary, gap.secondRid].map(id => {
    const row = gap.rows.find(row => row.rid === id);
    return row ? `${id} ${row.nm}` : id;
  }).join(' vs. ');
  const x = (fold: number) => 19 + 281 * Math.log10(fold) / 2;
  return <>
    <div className="preview-controls" role="group" aria-label="Select a fold-gap comparison">
      {gaps.map(({ id, name }, i) => (
        <button key={id} type="button" aria-pressed={selected === i} onClick={() => setSelected(i)}>{name}</button>
      ))}
    </div>
    <svg viewBox="0 0 320 74" role="img" aria-label={`${gap.name}: ${gap.windowDisplay} binding-affinity gap, ${gap.primary} versus ${gap.secondRid}`}>
      <path className="preview-axis" d="M19 34h281" />
      <path className="preview-stroke mc4" d={`M19 26H${x(gap.window)}`} />
      <circle className="preview-node mc4" cx={x(gap.window)} cy="26" r="5" />
      {[1, 10, 100].map(fold => <g key={fold} transform={`translate(${x(fold)} 0)`}>
        <path className="preview-axis" d="M0 34v7" />
        <text className="tag" y="58" textAnchor="middle">{fold}×</text>
      </g>)}
    </svg>
    <p className="preview-note" aria-live="polite">
      <strong>{gap.windowDisplay}</strong> · {affinities}<br />
      Binding affinity (Kᵢ), log scale
    </p>
  </>;
}

const matrixRows = bindingRows.filter(({ id }) => ['a-msh', 'acth', 'bremelanotide', 'setmelanotide'].includes(id));
const matrixCells = matrixRows.flatMap(row => receptorIds.map((id, column) => {
  const cell = row.cells[id];
  const value = cell
    ? `${Number((10 ** (9 - cell.p)).toPrecision(2)).toLocaleString('en-US')} nM (${cell.param.slice(1)}${cell.species ? `, ${cell.species}` : ''})`
    : 'No curated value';
  return { label: `${row.name} · ${id} · ${value}`, cell, column };
}));

function Matrix() {
  const [pinned, setPinned] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const active = hover ?? focus ?? pinned;
  return <>
    <svg viewBox="0 0 320 124" role="group" aria-label="Binding matrix, four ligands across five receptors">
      {receptorIds.map((id, i) => <text key={id} className="tag" x={129 + i * 41} y="13" textAnchor="middle">{id}</text>)}
      {matrixRows.map(({ name, id }, row) => <text key={id} x="1" y={36 + row * 26}>{name}</text>)}
      {matrixCells.map(({ label, cell, column }, i) => (
        <g key={label} role="button" tabIndex={0} aria-label={label} aria-pressed={pinned === i}
          className={colors[column]} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}
          onFocus={() => setFocus(i)} onBlur={() => setFocus(null)}
          onClick={() => setPinned(pinned === i ? null : i)}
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
      {active === null ? 'Select a cell for its nM value. Darker cells indicate higher p-values in the cited assays.' : matrixCells[active].label}
    </p>
  </>;
}

const routes = [
  { name: 'Bolus injection', ka: 2.5, peak: 78, color: 'mc1' },
  { name: 'Slower oral input', ka: 0.8, peak: 44, color: 'mc4' },
];
const y = (c: number) => 91 - c * 0.94;
const curves = routes.map(({ ka, peak }) => {
  const raw = (t: number) => Math.exp(-0.35 * t) - Math.exp(-ka * t);
  const maximum = raw(Math.log(ka / 0.35) / (ka - 0.35));
  return Array.from({ length: 65 }, (_, i) =>
    `${i ? 'L' : 'M'}${19 + i * 4.39} ${y(raw(i * 12 / 64) * peak / maximum).toFixed(2)}`).join(' ');
});

function Dose() {
  const [selected, setSelected] = useState(0);
  return <>
    <div className="preview-controls" role="group" aria-label="Highlight a concentration profile">
      {routes.map(({ name }, i) => (
        <button key={name} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>{name}</button>
      ))}
    </div>
    <svg viewBox="0 0 320 116" role="img" aria-label="Illustrative concentration over 12 hours. The bolus peak crosses the model nausea threshold; the slower oral peak stays below it.">
      <rect className="dose-window mc4" x="19" y={y(55)} height={y(18) - y(55)} width="281" />
      <path className="preview-axis" d="M19 13v78h281" />
      <path className="preview-axis" strokeDasharray="4 3" d={`M19 ${y(55)}h281`} />
      {curves.map((d, i) => <path key={d} className={`preview-stroke ${routes[i].color}`} d={d} opacity={selected === i ? 1 : 0.48} />)}
      <text x="300" y={y(55) - 5} textAnchor="end">Model nausea threshold</text>
      <text x="300" y={y(32)} textAnchor="end">Model therapeutic window</text>
      <text x="19" y="109">0 h</text><text x="300" y="109" textAnchor="end">12 h</text>
    </svg>
    <p className="preview-note" aria-live="polite">
      {selected === 0 ? 'Bolus: peak above the model threshold.' : 'Slower oral input: peak within the model window.'}
      {' '}Illustrative relative concentrations.
    </p>
  </>;
}

const previews = { explorer: Explorer, selectivity: Selectivity, 'binding-matrix': Matrix, 'dose-curve': Dose };
export default function ToolCardPreviews({ tool }: { tool: Tool }) {
  const Preview = previews[tool];
  return <div className="tool-preview"><Preview /></div>;
}
