// Melanocortin therapeutics pipeline — a dated snapshot.
// Advance the snapshot year only after an editorial review of the programs.
// Keep event dates in the changelog separate from this year and build dates.
import type { pipelineChangelog } from './pipeline-changelog';
export const snapshotYear = '2026';

// Coverage convention: an `href` that is not the agent's own page is a backlog
// candidate. Shared on purpose, until each has a distinct citeable story:
//   /glp1-appetite        bremelanotide + tirzepatide, PL-7737
//   /bivamelagon          RM-718
//   /receptors/mc3r       dual MC3R/MC4R agonists (710GO)
//   /effects              biased / next-gen MC4R agonists; the discontinued obesity agonist
//   /afamelanotide        the vitiligo program (the condition has /vitiligo)
//   /bremelanotide        the sexual-function program (the condition has /sexual-function)
//   /therapeutics#...     only when no condition page exists yet
// When a row earns its own page, point `href` at it in the same change.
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
    note: 'Phase 3 INSPIRE met its primary endpoint; NDA accepted with FDA priority review in 2026, decision expected early 2027; would be the first oral EPP therapy',
    href: '/dersimelagon',
  },
  {
    name: 'Bremelanotide + tirzepatide',
    target: 'MC4R agonist + GLP-1/GIP',
    indication: 'Obesity (combination)',
    sponsor: 'Palatin',
    stage: 2,
    status: 'active',
    note: 'Phase 2 (BMT-801) met its primary endpoint in 2025; low-dose MC4R activation added to a GLP-1 also curbed weight regain',
    href: '/glp1-appetite',
  },
  {
    name: 'PL-9643',
    target: 'Ophthalmic MC agonist',
    indication: 'Dry eye disease',
    sponsor: 'Palatin → Altanispac',
    stage: 3,
    status: 'active',
    note: 'MELODY-1 Phase 3 hit its co-primary symptom endpoint but missed the co-primary sign endpoint (conjunctival staining); FDA accepted the remaining MELODY-2/3 design, now sublicensed and awaiting funding',
    href: '/dry-eye-disease',
  },
  {
    name: 'PL-8177',
    target: 'Oral MC1R agonist',
    indication: 'Ulcerative colitis',
    sponsor: 'Palatin',
    stage: 2,
    status: 'active',
    note: 'Positive Phase 2 topline (2025); Palatin capped enrollment to out-license and refocus on its obesity program',
    href: '/ulcerative-colitis',
  },
  {
    name: 'PL-7737',
    target: 'Oral MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Palatin',
    stage: 1,
    status: 'active',
    note: 'Oral MC4R agonist entering the clinic (2026) as an obesity monotherapy and GLP-1 add-on',
    href: '/glp1-appetite',
  },
  {
    name: 'Bivamelagon (LB54640)',
    milestone: 'bivamelagon-phase-2-results',
    target: 'Oral MC4R agonist',
    indication: 'Acquired hypothalamic & genetic obesity',
    sponsor: 'Rhythm',
    stage: 2,
    status: 'active',
    note: 'Oral small-molecule alternative to setmelanotide; Phase 2 SIGNAL cut BMI 9.3% at 14 weeks (2025) and 16.6% at one year on continued 600 mg; pivotal Phase 3 in acquired hypothalamic obesity expected by year-end 2026',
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
    note: 'Appetite-restoring — the mirror of MC4R agonism; Phase 2 PARADOX trial in advanced colorectal-cancer cachexia',
    href: '/tcmcb07',
  },
  {
    name: 'Resomelagon (AP1189)',
    target: 'Biased MC1R/MC3R agonist',
    indication: 'Rheumatoid arthritis · membranous nephropathy',
    sponsor: 'SynAct Pharma',
    stage: 2,
    status: 'active',
    note: 'Oral pro-resolution agonist; Phase 2b ADVANCE (2026) missed its primary DAS28-CRP endpoint on a high placebo response but showed a 40 mg ACR20 gap, subgroup significance and clean safety; SynAct is pursuing a Phase 3 discussion',
    href: '/resomelagon',
  },
  {
    name: 'Dersimelagon (immunology)',
    target: 'Oral MC1R agonist',
    indication: 'Diffuse cutaneous systemic sclerosis',
    sponsor: 'Tanabe',
    stage: 2,
    status: 'active',
    note: 'Repurposing MC1R’s anti-inflammatory action',
    href: '/systemic-sclerosis',
  },
  {
    name: 'Dual MC3R/MC4R agonists (710GO)',
    target: 'Dual MC3R/MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Kalohexis',
    stage: 0,
    status: 'active',
    note: 'Oral dual agonist cut body weight 11.7% in obese primates at 13 weeks, mostly as fat mass (Nat Commun 2026); IND-stage',
    href: '/receptors/mc3r',
  },
  {
    name: 'Biased / next-gen MC4R agonists',
    target: 'Biased MC4R agonist',
    indication: 'Obesity (cardiovascular-sparing)',
    sponsor: 'Research',
    stage: 0,
    status: 'active',
    note: 'Aiming for efficacy without the blood-pressure liability',
    href: '/effects',
  },
  {
    name: 'Atumelnant (CRN04894)',
    milestone: 'atumelnant-calm-cah-phase-3-start',
    target: 'Oral MC2R antagonist',
    indication: 'Congenital adrenal hyperplasia · ACTH-dependent Cushing’s',
    sponsor: 'Crinetics',
    stage: 3,
    status: 'active',
    note: 'The first drug built to block a melanocortin receptor at the adrenal; Phase 2 cut adrenal androgens by up to ~80%; pivotal CALM-CAH Phase 3 and a pediatric Phase 2/3 dosing in 2026',
    href: '/atumelnant',
  },
  {
    name: 'Afamelanotide (vitiligo)',
    target: 'MC1R agonist',
    indication: 'Vitiligo (with NB-UVB phototherapy)',
    sponsor: 'Clinuvel',
    stage: 3,
    status: 'active',
    note: 'Phase 3 CUV105 fully enrolled (200+ patients); topline expected late 2026 — a second indication for an already-approved MC1R agonist',
    href: '/afamelanotide',
  },
  {
    name: 'PF-07258669',
    target: 'Oral MC4R antagonist',
    indication: 'Appetite loss / malnutrition',
    sponsor: 'Pfizer',
    stage: 1,
    status: 'discontinued',
    note: 'Phase 1 terminated in 2025 “due to a business decision”, not a safety concern',
    href: '/pf-07258669',
  },
  {
    name: 'LY2112688',
    target: 'MC4R agonist',
    indication: 'Obesity',
    sponsor: 'Lilly',
    stage: 1,
    status: 'discontinued',
    note: 'The cautionary tale: raised blood pressure and heart rate in a 2009 trial of obese volunteers, which set back MC4R agonism for general obesity for a decade',
    href: '/effects',
  },
  {
    name: 'Bremelanotide (intranasal)',
    target: 'Non-selective MCR agonist',
    indication: 'Erectile dysfunction',
    sponsor: 'Palatin',
    stage: 2,
    status: 'discontinued',
    note: 'Intranasal program halted over blood-pressure increases (~2008); later reformulated subcutaneously',
    href: '/bremelanotide',
  },
];
