// Saved views of the literature explorer: a named, citable filter. Each view
// gets an indexed page at /literature/view/<slug> and its own CSV and BibTeX
// exports. check-references fails on an empty view or an unknown filter key.
import type { LiteratureFilter } from '../lib/literature-filter';

export interface SavedView {
  slug: string;
  title: string;
  filter: LiteratureFilter;
  description: string;
  articles: string[];
  reading: { key: string; label: string; note: string }[];
  /** YYYY-MM-DD the view was defined. */
  created: string;
}

export const views: SavedView[] = [
  {
    slug: 'randomized-trials',
    title: 'Randomized trials in melanocortin research',
    filter: { grade: 'rct' },
    description: 'Compare what randomized trials measured in dry eye, adrenal disease and obesity.',
    articles: ['/pipeline', '/therapeutics', '/pl-9643', '/congenital-adrenal-hyperplasia', '/dry-eye-disease'],
    reading: [
      { key: 'pmid-37677000', label: 'Dry eye and PL-9643', note: 'This Phase 2 paper reports the comparison with vehicle. Distinguish the full trial population from the subgroup with moderate to severe disease.' },
      { key: 'pmid-38828955', label: 'Crinecerfont in adults', note: 'The trial assessed how far glucocorticoid doses could fall while androstenedione remained controlled. Both parts matter when interpreting the result.' },
      { key: 'pmid-36356613', label: 'Setmelanotide in rare syndromes', note: 'The placebo comparison lasted 14 weeks. The 52-week weight outcome included open-label treatment.' },
    ],
    created: '2026-12-17',
  },
  {
    slug: 'mc4r',
    title: 'MC4R evidence',
    filter: { receptor: 'MC4R' },
    description: 'Follow the melanocortin-4 receptor from appetite signaling to human genetics and drug trials.',
    articles: ['/alpha-msh', '/agrp', '/bivamelagon', '/hypothalamic-obesity', '/genetics'],
    reading: [
      { key: 'pmid-17077189', label: 'How does MC4R fit into the system?', note: 'Cone’s 2006 review connects appetite regulation to the wider physiology of the five receptors. Use it for the biology, then turn to later trials for treatment outcomes.' },
      { key: 'pmid-12646665', label: 'What does human genetics show?', note: 'Farooqi and colleagues studied 500 people selected for severe childhood obesity. The frequency of MC4R mutations in this group cannot be generalized to the whole population.' },
      { key: 'pmid-32327598', label: 'How do ligands bind?', note: 'Yu and colleagues identified a role for calcium in ligand binding. The receptor structure helps explain molecular recognition, while clinical trials measure effects in people.' },
    ],
    created: '2026-12-17',
  },
  {
    slug: 'setmelanotide',
    title: 'Setmelanotide sources',
    filter: { compound: 'setmelanotide' },
    description: 'Compare the populations and study designs behind setmelanotide treatment for obesity.',
    articles: ['/setmelanotide', '/bardet-biedl', '/pomc-deficiency', '/hypothalamic-obesity', '/receptors/mc4r'],
    reading: [
      { key: 'pmid-33137293', label: 'POMC or LEPR deficiency', note: 'The open-label studies enrolled people with specific genetic diagnoses. Their outcomes cannot predict the response in every form of obesity.' },
      { key: 'pmid-42418774', label: 'Acquired hypothalamic obesity', note: 'TRANSCEND examined obesity following hypothalamic injury. Read the study population and follow-up alongside the reported change in BMI.' },
      { key: 'src-setmelanotide-acquired-hypothalamic-obesity-2026', label: 'US regulatory decision', note: 'The FDA letter documents the change in the approved indication. The trial publication provides the analysis behind the efficacy estimate.' },
    ],
    created: '2026-12-17',
  },
  {
    slug: 'labels-and-agency-notices',
    title: 'Drug labels and regulatory decisions',
    filter: { kind: 'label' },
    description: 'Read regulatory decisions and prescribing information by drug and jurisdiction.',
    articles: ['/therapeutics', '/afamelanotide', '/bremelanotide', '/setmelanotide', '/acth'],
    reading: [
      { key: 'src-scenesse-afamelanotide-implant-prescribing-information-2019', label: 'Afamelanotide in the United States', note: 'The US label identifies the patient population and describes the endpoint of pain-free light exposure. Check the revision date before relying on label wording.' },
      { key: 'src-scenesse-afamelanotide-epar-2014', label: 'Afamelanotide in Europe', note: 'Compare the European assessment with the US label for the same implant. Each document applies to its own jurisdiction.' },
      { key: 'src-vyleesi-bremelanotide-injection-prescribing-information-2019', label: 'Bremelanotide in the United States', note: 'The prescribing information defines the approved use and its limitations. Other research on the same compound may address different outcomes.' },
    ],
    created: '2026-12-17',
  },
];
