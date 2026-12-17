import { pipeline, stageId, stageLabel } from './pipeline';
import { CONDITIONS } from './conditions';

// The pipeline reports the furthest stage of a program. CALM-CAH does
// not establish the stage for the second indication in its program row.
export const programs = pipeline.flatMap(entry => {
  const common = {
    entry, phase: stageLabel(entry) as string, milestone: entry.milestone,
    compound: entry.name, receptor: entry.target, indication: entry.indication,
    stage: (entry.status === 'discontinued' ? 'Discontinued · ' : '') + stageLabel(entry),
    source: entry.href, record: '/pipeline#' + stageId(entry.name),
    order: entry.status === 'discontinued' ? -1 : entry.stage,
  };
  if (entry.milestone !== 'atumelnant-calm-cah-phase-3-start') return [common];
  const second = CONDITIONS.find(c => c.href === '/cushings-disease')!;
  return [{ ...common, indication: 'Congenital adrenal hyperplasia' },
    { ...common, indication: second.name, stage: 'Early cohorts', phase: 'Early cohorts', milestone: undefined,
      order: 1, source: second.href, record: common.record + '-cushings' }];
});
