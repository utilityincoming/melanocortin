// Read-only, optional network check. A newer registry revision requires an
// editorial comparison of primary outcomes before updating the snapshot.
import registrations from '../src/data/trial-registrations.json' with { type: 'json' };
import disclosures from '../src/data/trial-disclosures.json' with { type: 'json' };
import { setTimeout as pause } from 'node:timers/promises';

let checked = 0;
for (const [key, study] of Object.entries({ ...disclosures, ...registrations })) {
  for (const trial of study.registrations) {
    const response = await fetch('https://clinicaltrials.gov/api/v2/studies/' + trial.id,
      { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`${trial.id}: HTTP ${response.status}`);
    const { protocolSection: p, hasResults } = await response.json();
    const enrollment = p.designModule.enrollmentInfo;
    if (hasResults !== trial.posted || p.identificationModule.nctId !== trial.id ||
        p.statusModule.lastUpdatePostDateStruct.date !== trial.updated ||
        p.statusModule.overallStatus !== trial.status ||
        p.sponsorCollaboratorsModule.leadSponsor.name !== trial.sponsor ||
        !p.designModule.phases.includes('PHASE' + trial.phase) ||
        enrollment.count !== trial.enrollment ||
        enrollment.type !== (trial.estimated ? 'ESTIMATED' : 'ACTUAL')) {
      console.error(`${key}: review https://clinicaltrials.gov/study/${trial.id} and its outcome history`);
      process.exitCode = 1;
    }
    checked++;
    await pause(200);
  }
}
console.log(`Checked ${checked} ClinicalTrials.gov records.`);
