// The conditions map: every disease the melanocortin system is being used to
// treat (or plainly explains), grouped by regulatory and development status.
//
// This is the data behind /conditions. It is deliberately a hand-kept list and
// not derived from pipeline.ts: the pipeline is organized by drug, this is
// organized by disease, and the tier is an editorial call about the *condition*
// (an approval for one disease does not lift a sister indication with it).
// When a pipeline entry moves stage, move its condition here in the same PR.
//
// `href` points at the dedicated condition page where one exists; where it does
// not, it points at the best existing page and `dedicated` is false, which is
// the standing backlog of condition pages still to write.

export type Tier = 'approved' | 'late' | 'mid' | 'mechanism';

export interface TierMeta {
  id: Tier;
  title: string;
  blurb: string;
}

export const TIERS: TierMeta[] = [
  {
    id: 'approved',
    title: 'Approved',
    blurb:
      'A label covers a specific use and population. Trial size and design vary across these indications.',
  },
  {
    id: 'late',
    title: 'Late-stage',
    blurb:
      'Phase 3 studies are underway or have reported results. Check the primary endpoint for each program.',
  },
  {
    id: 'mid',
    title: 'Mid-stage',
    blurb:
      'Phase 2 or earlier clinical studies, including programs that missed a primary endpoint.',
  },
  {
    id: 'mechanism',
    title: 'Mechanism only',
    blurb:
      'Physiology and genetics only. These entries describe a pathway without a corresponding melanocortin treatment.',
  },
];

export const topics = {
  skin: 'Pigmentation and light',
  energy: 'Appetite and energy balance',
  adrenal: 'Adrenal function',
  immune: 'Inflammation and fibrosis',
  neuro: 'Nervous system and behavior',
};

export const records = {
  'Afamelanotide': '/afamelanotide',
  'Setmelanotide': '/setmelanotide',
  'Bremelanotide': '/bremelanotide',
  'Repository corticotropin': '/therapeutics#corticotropin',
  'Dersimelagon': '/dersimelagon',
  'Atumelnant': '/atumelnant',
  'PL-9643': '/pl-9643',
  'Mifomelatide': '/tcmcb07',
  'PL-8177': '/pl-8177',
  'Resomelagon': '/resomelagon',
  'GLP-1 pathways': '/glp1-and-melanocortin',
  'ACTH': '/acth',
  'α-MSH': '/alpha-msh',
  'γ-MSH': '/gamma-msh',
};

export interface Condition {
  topic: keyof typeof topics;
  record: keyof typeof records;
  related: string;
  name: string;
  tier: Tier;
  /** The receptor the approach runs through. */
  receptor: string;
  /** What is actually being done, in one line. */
  approach: string;
  /** The honest one-line state of play. */
  status: string;
  href: string;
  /** False when `href` is a shared page rather than a page about this condition. */
  dedicated: boolean;
}

export const CONDITIONS: Condition[] = [
  // ---- Approved ----------------------------------------------------------
  {
    name: 'Erythropoietic protoporphyria (EPP)',
    tier: 'approved',
    receptor: 'MC1R',
    approach: 'Afamelanotide implant builds protective pigment without sunlight',
    status: 'Afamelanotide was approved in 2019. Dersimelagon is investigational.',
    topic: 'skin', record: 'Afamelanotide', related: '/x-linked-protoporphyria',
    href: '/epp',
    dedicated: true,
  },
  {
    name: 'POMC, PCSK1 & LEPR deficiency obesity',
    tier: 'approved',
    receptor: 'MC4R',
    approach: 'Setmelanotide replaces the missing satiety signal at the receptor',
    status: 'Approved in 2020 for obesity due to POMC, PCSK1 or LEPR deficiency.',
    topic: 'energy', record: 'Setmelanotide', related: '/bardet-biedl',
    href: '/pomc-deficiency',
    dedicated: true,
  },
  {
    name: 'Bardet–Biedl syndrome (BBS)',
    tier: 'approved',
    receptor: 'MC4R',
    approach: 'Setmelanotide, for the obesity and hunger of a ciliopathy',
    status: 'Approved in 2022 for obesity associated with Bardet–Biedl syndrome.',
    topic: 'energy', record: 'Setmelanotide', related: '/pomc-deficiency',
    href: '/bardet-biedl',
    dedicated: true,
  },
  {
    name: 'Acquired hypothalamic obesity (aHO)',
    tier: 'approved',
    receptor: 'MC4R',
    approach: 'Setmelanotide activates the MC4R that survives hypothalamic injury',
    status: 'Approved 2026 on the Phase 3 TRANSCEND trial.',
    topic: 'energy', record: 'Setmelanotide', related: '/pomc-deficiency',
    href: '/hypothalamic-obesity',
    dedicated: true,
  },
  {
    name: 'Hypoactive sexual desire disorder (HSDD)',
    tier: 'approved',
    receptor: 'MC4R',
    approach: 'Bremelanotide for acquired, generalized HSDD',
    status: 'Approved in 2019 for acquired, generalized HSDD in premenopausal women.',
    topic: 'neuro', record: 'Bremelanotide', related: '/hypothalamic-obesity',
    href: '/sexual-function',
    dedicated: true,
  },
  {
    name: 'Symptomatic sarcoidosis',
    tier: 'approved',
    receptor: 'MC2R and others',
    approach: 'Repository corticotropin — an older ACTH preparation',
    status: 'In a small pulmonary trial, average steroid dose reductions were similar with the gel and placebo.',
    topic: 'immune', record: 'Repository corticotropin', related: '/multiple-sclerosis-relapse',
    href: '/sarcoidosis',
    dedicated: true,
  },
  {
    name: 'Acute multiple sclerosis (MS) relapse',
    tier: 'approved',
    receptor: 'MC2R and others',
    approach: 'Repository corticotropin, for exacerbations rather than the disease itself',
    status: 'The adult indication concerns faster recovery from an acute relapse. Long-term benefit is unproven.',
    topic: 'immune', record: 'Repository corticotropin', related: '/sarcoidosis',
    href: '/multiple-sclerosis-relapse',
    dedicated: true,
  },
  {
    name: 'Infantile spasms',
    tier: 'approved',
    receptor: 'MC2R and others',
    approach: 'Repository corticotropin in infants under two',
    status: 'Labeled as monotherapy under age two. The pivotal trial measured spasm cessation and EEG response at two weeks.',
    topic: 'neuro', record: 'Repository corticotropin', related: '/multiple-sclerosis-relapse',
    href: '/infantile-spasms',
    dedicated: true,
  },

  // ---- Late-stage --------------------------------------------------------
  {
    name: 'X-linked protoporphyria (XLP)',
    tier: 'late',
    receptor: 'MC1R',
    approach: 'Dersimelagon, studied alongside EPP in the same program',
    status: 'Phase 3 met its primary endpoint. The US afamelanotide label covers EPP.',
    topic: 'skin', record: 'Dersimelagon', related: '/epp',
    href: '/x-linked-protoporphyria',
    dedicated: true,
  },
  {
    name: 'Vitiligo',
    tier: 'late',
    receptor: 'MC1R',
    approach: 'Afamelanotide added to narrowband UVB phototherapy',
    status: 'Phase 3 CUV105 found no significant added repigmentation benefit over narrowband UVB alone.',
    topic: 'skin', record: 'Afamelanotide', related: '/epp',
    href: '/vitiligo',
    dedicated: true,
  },
  {
    name: 'Congenital adrenal hyperplasia (CAH)',
    tier: 'late',
    receptor: 'MC2R',
    approach: 'Atumelnant blocks ACTH at the adrenal',
    status: 'Pivotal adult Phase 3 enrolling; no results yet.',
    topic: 'adrenal', record: 'Atumelnant', related: '/cushings-disease',
    href: '/congenital-adrenal-hyperplasia',
    dedicated: true,
  },
  {
    name: 'Dry eye disease',
    tier: 'late',
    receptor: 'MC1R / MC3R / MC4R / MC5R',
    approach: 'PL-9643, a melanocortin agonist eye drop',
    status: 'MELODY-1 found a significant pain difference only after adjustment. Staining did not differ significantly.',
    topic: 'immune', record: 'PL-9643', related: '/ulcerative-colitis',
    href: '/dry-eye-disease',
    dedicated: true,
  },

  // ---- Mid-stage ---------------------------------------------------------
  {
    name: 'Cushing’s disease (ACTH-dependent)',
    tier: 'mid',
    receptor: 'MC2R',
    approach: 'Atumelnant, paired with cortisol replacement',
    status: 'Atumelnant has been studied in small early-phase cohorts.',
    topic: 'adrenal', record: 'Atumelnant', related: '/congenital-adrenal-hyperplasia',
    href: '/cushings-disease',
    dedicated: true,
  },
  {
    name: 'Cachexia',
    tier: 'mid',
    receptor: 'MC4R',
    approach: 'MC4R antagonists are being studied for appetite loss',
    status: 'Mifomelatide (TCMCB07) is in Phase 2 in cancer cachexia.',
    topic: 'energy', record: 'Mifomelatide', related: '/hypothalamic-obesity',
    href: '/cachexia',
    dedicated: true,
  },
  {
    name: 'Ulcerative colitis',
    tier: 'mid',
    receptor: 'MC1R',
    approach: 'PL-8177, an oral agonist released in the colon',
    status: 'Phase 2 enrollment stopped at 12 participants. Benefit remains uncertain.',
    topic: 'immune', record: 'PL-8177', related: '/dry-eye-disease',
    href: '/ulcerative-colitis',
    dedicated: true,
  },
  {
    name: 'Rheumatoid arthritis',
    tier: 'mid',
    receptor: 'MC1R / MC3R',
    approach: 'Resomelagon, an oral biased agonist aimed at resolving inflammation',
    status: 'EXPAND and ADVANCE both missed their primary endpoints.',
    topic: 'immune', record: 'Resomelagon', related: '/membranous-nephropathy',
    href: '/rheumatoid-arthritis',
    dedicated: true,
  },
  {
    name: 'Systemic sclerosis',
    tier: 'mid',
    receptor: 'MC1R',
    approach: 'Dersimelagon, repurposed for inflammation and fibrosis',
    status: 'Phase 2 completed. Only 58 of 76 participants had week 52 scores. Median scores were similar.',
    topic: 'immune', record: 'Dersimelagon', related: '/epp',
    href: '/systemic-sclerosis',
    dedicated: true,
  },
  {
    name: 'Membranous nephropathy',
    tier: 'mid',
    receptor: 'MC1R / MC3R',
    approach: 'Resomelagon, following an old ACTH clue in the kidney',
    status: 'The sponsor describes an investigational Phase 2a program.',
    topic: 'immune', record: 'Resomelagon', related: '/rheumatoid-arthritis',
    href: '/membranous-nephropathy',
    dedicated: true,
  },
  {
    name: 'Common obesity',
    tier: 'mid',
    receptor: 'MC4R',
    approach: 'Low-dose MC4R agonism added to a GLP-1 drug',
    status: 'One Phase 2 study combined an MC4R agonist with a GLP-1 drug for common obesity.',
    topic: 'energy', record: 'GLP-1 pathways', related: '/pomc-deficiency',
    href: '/glp1-appetite',
    dedicated: false,
  },

  // ---- Mechanism only ----------------------------------------------------
  {
    name: 'Familial glucocorticoid deficiency',
    tier: 'mechanism',
    receptor: 'MC2R',
    approach: 'Impaired adrenal response to ACTH',
    status: 'MC2R and MRAP variants can impair signaling.',
    topic: 'adrenal', record: 'ACTH', related: '/addisons-disease',
    href: '/familial-glucocorticoid-deficiency',
    dedicated: true,
  },
  {
    name: 'Addison’s disease (the bronzing)',
    tier: 'mechanism',
    receptor: 'MC1R',
    approach: 'Elevated ACTH stimulates pigmentation',
    status: 'Treated with hormone replacement, not through this system.',
    topic: 'adrenal', record: 'ACTH', related: '/familial-glucocorticoid-deficiency',
    href: '/addisons-disease',
    dedicated: true,
  },
  {
    name: 'Red hair and the MC1R alleles',
    tier: 'mechanism',
    receptor: 'MC1R',
    approach: 'Loss-of-function alleles shift pigment from eumelanin to pheomelanin',
    status: 'Genetics of complexion and melanoma risk; no drug program.',
    topic: 'skin', record: 'α-MSH', related: '/mc1r-pain',
    href: '/red-hair-mc1r',
    dedicated: true,
  },
  {
    name: 'The MC3R fasting and puberty axis',
    tier: 'mechanism',
    receptor: 'MC3R',
    approach: 'Nutritional signals, meal timing and growth',
    status: 'Evidence from mouse physiology and rare human variants.',
    topic: 'energy', record: 'γ-MSH', related: '/pomc-deficiency',
    href: '/mc3r-physiology',
    dedicated: true,
  },
  {
    name: 'Red hair, pain & anesthesia',
    tier: 'mechanism',
    receptor: 'MC1R',
    approach: 'MC1R variation and sensitivity to pain',
    status: 'Genetics and physiology; no drug program.',
    topic: 'neuro', record: 'α-MSH', related: '/red-hair-mc1r',
    href: '/mc1r-pain',
    dedicated: true,
  },
];

export interface Dropped {
  name: string;
  what: string;
  why: string;
  href: string;
}

// The programs that were tried and stopped. Kept on the hub on purpose: a
// field that only lists its wins is a brochure.
export const DROPPED: Dropped[] = [
  {
    name: 'LY2112688',
    what: 'MC4R agonist for common obesity',
    why: 'Raised blood pressure and heart rate in a 2009 trial, which set the whole approach back a decade.',
    href: '/effects',
  },
  {
    name: 'Intranasal bremelanotide',
    what: 'Erectile dysfunction',
    why: 'Halted over blood-pressure increases; the drug was later reformulated as an injection for a different condition.',
    href: '/bremelanotide',
  },
  {
    name: 'PF-07258669',
    what: 'Oral MC4R antagonist for appetite loss',
    why: 'Stopped in Phase 1 in 2025 for a business decision, not a safety finding.',
    href: '/pf-07258669',
  },
];
