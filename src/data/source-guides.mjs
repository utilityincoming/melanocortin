// Each companion covers a specific claim. Keep the original citation intact.
export const guideDate = '2026-12-28';
const scenesse = {
  key: 'src-scenesse-afamelanotide-implant-prescribing-information-2019',
  label: 'FDA prescribing information for Scenesse (2019)',
  note: 'The original US label gives the indication for adults with erythropoietic protoporphyria, the dosing schedule and safety warnings.',
};

/** @type {Map<string, {label: string, note: string, key?: string, url?: string}>} */
export const sourceGuides = new Map([
  ['src-fda-approval-imcivree-setmelanotide-acquired-hypothalamic-2026', {
    key: 'src-setmelanotide-acquired-hypothalamic-obesity-2026',
    label: 'FDA approval letter for Imcivree (NDA 213793/S-009)',
    note: 'Use the FDA letter to verify the decision on acquired hypothalamic obesity and the population covered by the approval.',
  }],
  ['src-dersimelagon-nda-accepted-by-fda-priority-2026', {
    key: 'src-nct04402489',
    label: 'Dersimelagon trial registration (NCT04402489)',
    note: 'The registry describes the EPP and XLP trial and its week 26 assessment. It cannot confirm FDA priority review or approval.',
  }],
  ['src-fda-approves-new-treatment-hypoactive-sexual-2019', {
    key: 'src-vyleesi-bremelanotide-injection-prescribing-information-2019',
    label: 'Vyleesi prescribing information on DailyMed',
    note: 'The announcement gives the approval date. Consult the label for the indication, limitations of use and contraindications.',
  }],
  ['src-synact-pharma-advance-data-support-continued-2026', {
    key: 'src-synact-interim-report-june-2026',
    label: 'SynAct interim report on ADVANCE',
    note: 'ADVANCE missed its primary endpoint. Compare the analyst’s interpretation with the sponsor’s account of the results before drawing conclusions about subgroups.',
  }],
  ['src-clinuvel-completes-enrollment-phase-iii-afamelanotide-2025', {
    url: 'https://clinicaltrials.gov/study/NCT06109649',
    label: 'CUV105 on ClinicalTrials.gov (NCT06109649)',
    note: 'The trial compares afamelanotide plus narrowband UVB with narrowband UVB alone in vitiligo. Completing enrollment tells us nothing about treatment benefit.',
  }],
  ['src-fda-confirms-acceptability-palatin-s-remaining-2024', {
    key: 'src-fda-confirms-acceptability-remaining-phase-3-2024',
    label: 'Palatin announcement on the remaining PL9643 trials',
    note: 'Palatin describes its discussions with the FDA about trial design. The announcement reports the sponsor’s account and does not establish marketing approval.',
  }],
  ['src-results-phase-iii-trial-show-promise-2024', {
    key: 'src-palatin-announces-results-pl9643-melody-1-2024',
    label: 'Palatin’s MELODY-1 results announcement',
    note: 'The planned unadjusted analysis found no significant difference in pain or conjunctival staining. Check which analysis supports each reported benefit.',
  }],
  ['src-fda-approves-afamelanotide-treat-erythropoietic-protoporphyria-2019', scenesse],
  ['src-scenesse-afamelanotide-fda-approval-history-2019', scenesse],
  ['src-fda-approves-scenesse-implant-erythropoietic-protoporphyria-2019', scenesse],
  ['src-new-england-journal-medicine-publication-phase-2026', {
    key: 'pmid-42418774',
    url: 'https://pubmed.ncbi.nlm.nih.gov/42418774/',
    label: 'TRANSCEND trial report on PubMed',
    note: 'Use the published trial report to check the comparison with placebo, the size of the treatment effect and adverse events.',
  }],
  ['src-pfizer-halts-phase-1-trial-nxera-2025', {
    key: 'src-nct07086664',
    label: 'PF-07258669 trial registration (NCT07086664)',
    note: 'The sponsor attributes termination to a business decision. The termination alone does not establish a safety problem.',
  }],
]);
