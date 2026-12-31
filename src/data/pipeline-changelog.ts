// Dates mark the documented event, not the date the site added the entry.
// Keep IDs stable for inbound links. Use the indication from the source record.
// Event type describes what happened. Source badges describe the cited document.
export const milestoneTypes = {
  results: 'Registry results',
  update: 'Sponsor update',
  decision: 'Regulatory decision',
  start: 'Trial start',
} as const;

interface Milestone {
  kind: keyof typeof milestoneTypes;
  id: string;
  date: `${number}-${number}-${number}`;
  drug: string;
  href: `/${string}`;
  indication: string;
  milestone: string;
  summary: string;
  source: string;
  sourceUrl: `https://${string}`;
}

export const rhythmQ1 = {
  authors: 'Rhythm Pharmaceuticals.',
  title: 'Rhythm Pharmaceuticals reports first quarter 2026 financial results and business update.',
  source: 'Sponsor update, May 5. See “Upcoming Milestones” for RM-718 Part C.',
  year: '2026',
  url: 'https://ir.rhythmtx.com/news-releases/news-release-details/rhythm-pharmaceuticals-reports-first-quarter-2026-financial',
} as const;

export const setmelanotideApproval = {
  authors: 'US FDA.',
  title: 'Setmelanotide for acquired hypothalamic obesity.',
  source: 'Supplement approval letter, NDA 213793/S-009.',
  year: '2026',
  url: 'https://www.accessdata.fda.gov/drugsatfda_docs/appletter/2026/213793Orig1s009ltr.pdf',
} as const;

export const pipelineChangelog = [
  {
    id: 'bivamelagon-phase-2-results',
    kind: 'results',
    date: '2026-10-30',
    drug: 'Bivamelagon',
    href: '/bivamelagon',
    indication: 'Hypothalamic obesity',
    milestone: 'Phase 2 results posted',
    summary: 'ClinicalTrials.gov posted results from SIGNAL, including the primary outcome of change in BMI at 14 weeks.',
    source: 'ClinicalTrials.gov results · NCT06046443',
    sourceUrl: 'https://clinicaltrials.gov/study/NCT06046443?tab=results',
  },
  {
    id: 'dual-mc3r-mc4r-710go-phase-1-dosing',
    kind: 'update',
    date: '2026-05-28',
    drug: '710GO',
    href: '/pipeline#dual-mc3r-mc4r',
    indication: 'Obesity',
    milestone: 'First Phase 1 dosing announced',
    summary: 'Kalohexis announced that the first participants had been dosed in a randomized, placebo-controlled trial of the oral MC3R/MC4R agonist in Australia. The announcement gives no dosing date and reports no human results.',
    source: 'Kalohexis · Press release',
    sourceUrl: 'https://www.biospace.com/press-releases/kalohexis-announces-first-patients-dosed-in-first-in-human-phase-1-clinical-trial-of-710go-for-general-obesity',
  },
  {
    id: 'rm-718-part-c-update',
    kind: 'update',
    date: '2026-05-05',
    drug: 'RM-718',
    href: '/bivamelagon#rm-718',
    indication: 'Acquired hypothalamic obesity',
    milestone: 'Sponsor update on Part C',
    summary: 'Rhythm described Part C as Phase 1/2 and listed results as an upcoming milestone.',
    source: 'Rhythm Pharmaceuticals · First quarter update',
    sourceUrl: rhythmQ1.url,
  },
  {
    id: 'setmelanotide-hypothalamic-obesity-approval',
    kind: 'decision',
    date: '2026-03-19',
    drug: 'Setmelanotide',
    href: '/setmelanotide',
    indication: 'Acquired hypothalamic obesity',
    milestone: 'FDA label expansion',
    summary: 'The FDA added an indication for reducing excess body weight and maintaining weight reduction long term in adults and children aged 4 years and older with acquired hypothalamic obesity.',
    source: 'FDA approval letter · NDA 213793/S-009',
    sourceUrl: setmelanotideApproval.url,
  },
  {
    id: 'atumelnant-calm-cah-phase-3-start',
    kind: 'start',
    date: '2025-12-11',
    drug: 'Atumelnant',
    href: '/atumelnant',
    indication: 'Classic congenital adrenal hyperplasia in adults',
    milestone: 'Phase 3 trial started',
    summary: 'The CALM-CAH registry lists this as the actual start of the randomized, placebo-controlled adult trial.',
    source: 'ClinicalTrials.gov study record · NCT07144163',
    sourceUrl: 'https://clinicaltrials.gov/study/NCT07144163',
  },
] as const satisfies readonly Milestone[];
