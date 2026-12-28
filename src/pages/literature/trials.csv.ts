import type { APIRoute } from 'astro';
import { trials } from '../../data/trial-tracker';
import { registryUrl } from '../../lib/trial-disclosures';
import { csvField } from '../../lib/literature';

export const GET: APIRoute = () => {
  const rows = [
    ['NCT ID', 'Study', 'Treatment', 'Population', 'Phase', 'Status', 'Registry updated', 'Enrollment',
      'Enrollment type', 'Lead sponsor', 'Publication funding', 'Primary outcomes', 'Results posted',
      'Registry', 'Publication', 'Publication cohort', 'Program stage', 'Program record', 'Library record', 'Reporting note', 'Related report or context'],
    ...trials.map(t => [t.id, t.label, t.drug, t.population, t.phase, t.statusLabel, t.updated, t.enrollment,
      t.estimated ? 'Estimated' : 'Actual', t.sponsor, t.paper?.funding, t.endpoint, t.posted ? 'Yes' : 'No',
      registryUrl(t.id), t.paper ? t.source : '', t.paper?.cohort, t.program?.stage,
      t.program && 'https://melanocortin.com/pipeline#' + t.program.id, 'https://melanocortin.com/literature/' + t.key,
      t.reporting?.text, t.reporting?.report && new URL(t.reporting.report.url, 'https://melanocortin.com').href]),
  ];
  return new Response(rows.map(row => row.map(csvField).join(',')).join('\r\n') + '\r\n',
    { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
