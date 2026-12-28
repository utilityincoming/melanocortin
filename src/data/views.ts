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
    slug: 'mc1r',
    title: 'MC1R evidence on pigmentation and skin genetics',
    filter: { receptor: 'MC1R' },
    description: 'How do variants in the melanocortin-1 receptor influence hair colour and tanning? Compare human genetics with studies of pigment cells.',
    articles: ['/receptors/mc1r', '/red-hair-mc1r', '/mc1r-selectivity', '/asip', '/mc1r-pain'],
    reading: [
      { key: 'pmid-7581459', label: 'Red hair and fair skin', note: 'Valverde and colleagues linked MC1R variants to red hair and poor tanning. The association leaves room for other genes to influence pigmentation.' },
      { key: 'pmid-22572817', label: 'How pigment cells respond', note: 'Experiments in human melanocytes show how agonists and antagonists regulate MC1R activity. These cells allow researchers to isolate signaling from other influences on skin colour.' },
      { key: 'pmid-17616515', label: 'Why variants differ', note: 'Compare the activity of individual receptor variants in cell assays with the pigmentation traits observed in people. A single assay cannot predict an individual’s skin colour.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'mc2r',
    title: 'MC2R evidence on ACTH and adrenal function',
    filter: { receptor: 'MC2R' },
    description: 'Adrenal cells need both the ACTH receptor and its partner MRAP to respond to ACTH. How can defects in either lead to cortisol deficiency?',
    articles: ['/receptors/mc2r', '/acth', '/familial-glucocorticoid-deficiency', '/atumelnant'],
    reading: [
      { key: 'pmid-8094489', label: 'ACTH resistance in one family', note: 'Investigators traced a change in the ACTH receptor gene through a family affected by glucocorticoid deficiency. A family study cannot tell us how common the variant is.' },
      { key: 'pmid-15654338', label: 'A second genetic cause', note: 'Mutations in MRAP helped explain cases in which the receptor gene was intact. The authors also examined how MRAP helps MC2R reach the cell surface.' },
      { key: 'pmid-36588120', label: 'The receptor and its partner', note: 'The structure of the ACTH-bound complex shows how MRAP1 helps the receptor recognize its hormone. Clinical studies are needed to assess treatment outcomes.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'mc3r',
    title: 'MC3R evidence on growth, puberty and fasting',
    filter: { receptor: 'MC3R' },
    description: 'How does the melanocortin-3 receptor connect nutrition to growth? Human studies track development over years, while mouse studies examine responses to fasting.',
    articles: ['/receptors/mc3r', '/mc3r-physiology', '/gamma-msh', '/agrp'],
    reading: [
      { key: 'src-mc3r-links-nutritional-state-childhood-growth-2021', label: 'Growth and puberty in people', note: 'Lam and colleagues linked reduced MC3R function to shorter stature and later puberty. The association cannot predict when an individual child will enter puberty.' },
      { key: 'doi-pnas-1201994109-d82e2c', label: 'What changes during a fast?', note: 'Mice lacking MC3R showed altered fat mobilization during fasting. This experiment addresses a short-term metabolic response in mice.' },
      { key: 'pmid-9311920', label: 'A signal shared with MC4R', note: 'Agouti-related protein blocked both MC3R and MC4R in receptor assays. The weight gain seen in the transgenic mice therefore cannot be attributed to MC3R alone.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'mc4r',
    title: 'MC4R evidence on appetite and obesity',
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
    slug: 'mc5r',
    title: 'MC5R evidence on exocrine glands and sebum',
    filter: { receptor: 'MC5R' },
    description: 'What role does the melanocortin-5 receptor play in skin oil production? Follow the evidence from mouse genetics to human sebaceous glands.',
    articles: ['/receptors/mc5r', '/structures', '/receptor-antibodies'],
    reading: [
      { key: 'pmid-9413988', label: 'Why mouse fur lost water resistance', note: 'Mice lacking MC5R produced fewer sebaceous lipids and had trouble repelling water. The study connects a gland secretion to a measurable change in the animal.' },
      { key: 'pmid-16309786', label: 'Where MC5R appears in human skin', note: 'Researchers detected MC5R as human sebocytes matured. Expression identifies cells of interest but does not establish what activates the receptor in those cells.' },
      { key: 'pmid-21602033', label: 'Can receptor blockade reduce sebum?', note: 'Researchers tested an antagonist in human cells and skin grafts on mice. The compound blocks both MC1R and MC5R, so the experiment cannot isolate the contribution of MC5R.' },
    ],
    created: '2026-12-27',
  },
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
