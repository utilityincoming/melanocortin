import { receptorIds, ligands, type ReceptorId } from '../../data/ligands';
import { pipeline, stages } from '../../data/pipeline';

const catalog = [
  { name: 'Afamelanotide', modality: 'Injectable', targets: ['MC1R'] },
  { name: 'Setmelanotide', modality: 'Injectable', targets: ['MC4R'] },
  { name: 'Bremelanotide', modality: 'Injectable', targets: receptorIds.filter(id => ligands.find(li => li.id === 'bremelanotide')?.actions[id]) },
  { name: 'Atumelnant', modality: 'Oral', targets: ['MC2R'] },
  { name: 'Bivamelagon', modality: 'Oral', targets: ['MC4R'] },
  { name: 'Dersimelagon', modality: 'Oral', targets: ['MC1R'] },
  { name: 'Resomelagon', modality: 'Oral', targets: ['MC1R', 'MC3R'] },
  { name: 'PL-8177', modality: 'Oral', targets: ['MC1R'] },
  { name: 'PL-9643', modality: 'Local', targets: ['MC1R', 'MC3R', 'MC4R', 'MC5R'] },
] satisfies { name: string; modality: string; targets: ReceptorId[] }[];

export const programs = catalog.flatMap(program => {
  const entry = pipeline.find(row => row.name === program.name || row.name.startsWith(`${program.name} (`));
  return entry ? [{ ...entry, ...program, indication: entry.indication.split(' · ')[0] }] : [];
});
const filters = ['All', 'MC1R', 'MC2R', 'MC3R', 'MC4R'] as const;
const stageX = (stage: number) => `${12.5 + (stage - 1) * 25}%`;

export default function PipelinePreviewStrip() {
  return <div className="plate interactive-figure pipeline-preview">
    <h3>Where the programs stand</h3>
    <div className="preview-controls" role="group" aria-label="Filter by receptor">
      {filters.map(id => <button key={id} type="button" disabled aria-pressed={id === 'All'}>{id}</button>)}
    </div>
    <div className="pipeline-lane pipeline-head" aria-hidden="true">
      <span>Program</span><div>{stages.slice(1).map(stage => <span key={stage}>{stage}</span>)}</div>
    </div>
    <ul aria-label="Selected clinical programs">
      {programs.map(program => {
        const stage = program.status === 'approved' ? 'approved' : program.stage === 3 ? 'late' : program.stage === 2 ? 'mid' : 'early';
        return <li className="pipeline-lane" key={program.name}
          data-targets={program.targets.join(' ')}>
          <button type="button" disabled className="pipeline-program" aria-pressed="false"
            aria-description={`${stages[program.stage]}. Lead indication: ${program.indication}`}>
            <strong>{program.name}</strong><span>{program.modality}</span>
          </button>
          <svg data-tier={stage} aria-hidden="true">
            <line className="preview-axis" x1={stageX(1)} x2={stageX(4)} y1="11" y2="11" />
            {stages.slice(1).map(stage => {
              const i = stages.indexOf(stage);
              return <circle key={stage} className="preview-empty" cx={stageX(i)} cy="11" r="2.5" />;
            })}
            {program.stage > 1 && <line className="preview-stroke" x1={stageX(1)} x2={stageX(program.stage)} y1="11" y2="11" />}
            <circle className="preview-node" cx={stageX(program.stage)} cy="11" r="5.5" />
          </svg>
          <span hidden className="pipeline-tooltip">{program.indication}</span>
        </li>;
      })}
    </ul>
    <p className="preview-note pipeline-readout" aria-live="polite">
      {programs.length} programs shown. Select a program for its lead indication.
    </p>
    <p className="preview-note">
      Furthest stage reached for selected programs.{' '}<a href="/pipeline">View the full pipeline and sources →</a>
    </p>
  </div>;
}
