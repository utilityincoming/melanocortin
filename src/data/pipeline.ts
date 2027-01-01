// Melanocortin therapeutics pipeline — a dated snapshot.
// Advance the snapshot year only after an editorial review of the programs.
// Keep event dates in the changelog separate from this year and build dates.
import type { pipelineChangelog } from './pipeline-changelog';
export const snapshotYear = '2026';

// Link each program to its specific discussion. For shared drug profiles,
// prefer the relevant indication or a cited passage in the pipeline.
export const stages = ['Preclinical', 'Phase 1', 'Phase 2', 'Phase 3', 'Approved'] as const;

export type PipelineEntry = {
  name: string;
  target: string;
  indication: string;
  sponsor: string;
  // Link by event ID, since separate programs can share a drug profile.
  milestone?: (typeof pipelineChangelog)[number]['id'];
  note?: string;
  href?: string;
} & (
  | { status: 'approved'; stage: 4; since: `${number}` }
  | { status: 'active' | 'discontinued'; stage: 0 | 2 | 3; since?: never }
  | { status: 'active' | 'discontinued'; stage: 1; combinedPhase?: 'Phase 1/2'; since?: never }
);
export type Status = PipelineEntry['status'];

// Group a combined Phase 1/2 study with early programs in the chart. Keep
// the sponsor's exact phase in the badge, comparison tables and FAQs.
export const stageLabel = (entry: PipelineEntry) =>
  entry.stage === 1 && entry.combinedPhase ? entry.combinedPhase : stages[entry.stage];

export const rm718 = {
  name: 'RM-718',
  target: 'MC4R agonist (MC1R-sparing)',
  indication: 'Acquired hypothalamic obesity',
  sponsor: 'Rhythm',
  stage: 1,
  combinedPhase: 'Phase 1/2',
  status: 'active',
  milestone: 'rm-718-part-c-update',
  href: '/bivamelagon#rm-718',
} satisfies PipelineEntry;

export const pipeline: PipelineEntry[] = [
  {
    name: 'Setmelanotide',
    milestone: 'setmelanotide-hypothalamic-obesity-approval',
    target: 'MC4R agonist',
    indication: 'Rare genetic & hypothalamic obesity',
    sponsor: 'Rhythm',
    stage: 4,
    status: 'approved',
    since: '2020',
    note: 'Label expanded to acquired hypothalamic obesity in 2026. The sponsor’s TRANSCEND report (N=142) gives a difference of 18.4 percentage points in mean BMI change at 52 weeks',
    href: '/setmelanotide',
  },
  {
    name: 'Afamelanotide',
    target: 'MC1R agonist',
    indication: 'Erythropoietic protoporphyria',
    sponsor: 'Clinuvel',
    stage: 4,
    status: 'approved',
    since: '2019',
    href: '/afamelanotide',
  },
  {
    name: 'Bremelanotide',
    target: 'Non-selective MCR agonist',
    indication: 'Hypoactive sexual desire disorder',
    sponsor: 'Palatin',
    stage: 4,
    status: 'approved',
    since: '2019',
    href: '/bremelanotide',
  },
  {
    name: 'Repository corticotropin',
    target: 'Pan-MCR agonist (ACTH)',
    indication: 'Infantile spasms · MS relapses · sarcoidosis',
    sponsor: 'Mallinckrodt',
    stage: 4,
    status: 'approved',
    since: '1952',
    href: '/therapeutics#corticotropin',
  },
  {
    name: 'Dersimelagon',
    target: 'Oral MC1R agonist',
    indication: 'Erythropoietic protoporphyria / XLP',
    sponsor: 'Tanabe → LEO Pharma',
    stage: 3,
    status: 'active',
    note: 'The sponsor reported that INSPIRE met its sunlight exposure endpoint. The FDA accepted the application for review.',
    href: '/dersimelagon',
  },
  {
    name: 'Bremelanotide + tirzepatide',
    target: 'MC4R agonist + GLP-1/GIP',
    indication: 'Obesity (combination)',
    sponsor: 'Palatin',
    stage: 2,
    status: 'active',
    note: 'The sponsor reported that BMT-801 met its primary endpoint. The combination remains investigational.',
    href: '/pipeline#section-where-each-receptor-stands',
  },
  {
    name: 'PL-9643',
    target: 'Ophthalmic MC agonist',
    indication: 'Dry eye disease',
    sponsor: 'Palatin → Altanispac',
    stage: 3,
    status: 'active',
    note: 'MELODY-1 found a significant pain difference only after adjustment. Staining did not differ significantly.',
    href: '/pl-9643',
  },
  {
    name: 'PL-8177',
    target: 'Oral MC1R agonist',
    indication: 'Ulcerative colitis',
    sponsor: 'Palatin',
    stage: 2,
    status: 'active',
    note: 'Enrollment stopped at 12 participants. The Phase 2 study was too small to establish efficacy.',
    href: '/pl-8177',
  },
  {
    name: 'PL-7737',
    target: 'Oral MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Palatin',
    stage: 1,
    status: 'active',
    note: 'The sponsor reported orphan drug designation for obesity due to leptin receptor deficiency. Designation alone does not establish efficacy.',
    href: '/bivamelagon#section-where-it-is-headed',
  },
  {
    name: 'Bivamelagon (LB54640)',
    milestone: 'bivamelagon-phase-2-results',
    target: 'Oral MC4R agonist',
    indication: 'Acquired hypothalamic & genetic obesity',
    sponsor: 'Rhythm',
    stage: 2,
    status: 'active',
    note: 'SIGNAL compared bivamelagon with placebo for 14 weeks. The one-year results came from an open-label extension.',
    href: '/bivamelagon',
  },
  rm718,
  {
    name: 'Mifomelatide (TCMCB07)',
    target: 'MC3R/MC4R antagonist',
    indication: 'Cancer cachexia / wasting',
    sponsor: 'Kalohexis (ex-Endevica)',
    stage: 2,
    status: 'active',
    note: 'Investigational MC4R antagonist studied for appetite loss in cancer cachexia.',
    href: '/tcmcb07',
  },
  {
    name: 'Resomelagon (AP1189)',
    target: 'Biased MC1R/MC3R agonist',
    indication: 'Rheumatoid arthritis · membranous nephropathy',
    sponsor: 'SynAct Pharma',
    stage: 2,
    status: 'active',
    note: 'In rheumatoid arthritis, ADVANCE missed its primary DAS28-CRP endpoint. The sponsor also reported subgroup findings.',
    href: '/resomelagon',
  },
  {
    name: 'Dersimelagon (immunology)',
    target: 'Oral MC1R agonist',
    indication: 'Diffuse cutaneous systemic sclerosis',
    sponsor: 'Tanabe',
    stage: 2,
    status: 'active',
    note: 'Phase 2 completed. Only 58 of 76 participants had week 52 scores. Median scores were similar.',
    href: '/systemic-sclerosis',
  },
  {
    name: 'Dual MC3R/MC4R agonists (710GO)',
    target: 'Dual MC3R/MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Kalohexis',
    stage: 1,
    status: 'active',
    milestone: 'dual-mc3r-mc4r-710go-phase-1-dosing',
    note: 'A placebo-controlled first-in-human trial is under way in Australia, with no human results reported. In obese primates, the published study reports 11.76% body weight lost relative to vehicle over 15 weeks.',
    href: '/710go',
  },
  {
    name: 'Biased / next-gen MC4R agonists',
    target: 'Biased MC4R agonist',
    indication: 'Obesity (cardiovascular-sparing)',
    sponsor: 'Research',
    stage: 0,
    status: 'active',
    note: 'Researchers are investigating whether signaling bias can separate appetite effects from cardiovascular effects.',
    href: '/biased-agonism#section-2-biased-agonism-pathway-selectivity',
  },
  {
    name: 'Atumelnant (CRN04894)',
    milestone: 'atumelnant-calm-cah-phase-3-start',
    target: 'Oral MC2R antagonist',
    indication: 'Congenital adrenal hyperplasia · ACTH-dependent Cushing’s',
    sponsor: 'Crinetics',
    stage: 3,
    status: 'active',
    note: 'The sponsor reported lower androstenedione levels in an open-label Phase 2 study. CALM-CAH is a placebo-controlled Phase 3 trial in adults.',
    href: '/atumelnant',
  },
  {
    name: 'Afamelanotide (vitiligo)',
    target: 'MC1R agonist',
    indication: 'Vitiligo (with NB-UVB phototherapy)',
    sponsor: 'Clinuvel',
    stage: 3,
    status: 'active',
    note: 'In CUV105, adding afamelanotide to narrowband UVB did not significantly improve repigmentation over UVB alone. Use in vitiligo remains investigational.',
    href: '/vitiligo',
  },
  {
    name: 'PF-07258669',
    target: 'Oral MC4R antagonist',
    indication: 'Appetite loss / malnutrition',
    sponsor: 'Pfizer',
    stage: 1,
    status: 'discontinued',
    note: 'The registry lists a business decision as the reason for termination.',
    href: '/pf-07258669',
  },
  {
    name: 'LY2112688',
    target: 'MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Lilly',
    stage: 1,
    status: 'discontinued',
    note: 'A 2009 study reported increases in blood pressure and heart rate with LY2112688.',
    href: '/pipeline#section-what-has-failed-and-what-it-taught',
  },
  {
    name: 'Bremelanotide (intranasal)',
    target: 'Non-selective MCR agonist',
    indication: 'Erectile dysfunction',
    sponsor: 'Palatin',
    stage: 2,
    status: 'discontinued',
    note: 'The early trial measured erectile responses in men. The later US approval covers a different formulation and indication.',
    href: '/bremelanotide',
  },
];

export const stageId = (name: string) => 'stage-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
