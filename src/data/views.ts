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
    slug: 'alpha-msh',
    title: 'α-MSH in skin, appetite and metabolism',
    filter: { ligand: 'alpha-msh' },
    description: 'How does one POMC-derived peptide influence pigment cells and feeding? Follow α-MSH from its production to responses in different tissues.',
    articles: ['/alpha-msh', '/pomc', '/receptors/mc1r', '/receptors/mc4r'],
    reading: [
      { key: 'doi-s00109-010-0651-0-45d65a', label: 'Where does α-MSH come from?', note: 'Start with the enzymes that release α-MSH from its precursor and those that break it down. Both processes influence how much peptide reaches a receptor.' },
      { key: 'pmid-7878059', label: 'How do human pigment cells respond?', note: 'Researchers measured cell growth and pigment production in cultured melanocytes. These experiments isolate a cellular response, while tanning also depends on the surrounding skin.' },
      { key: 'pmid-37094550', label: 'How does the signal reach appetite circuits?', note: 'This review follows α-MSH signaling in the brain. Compare the role of MC4R in feeding with the role of MC1R in skin.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'acth',
    title: 'ACTH, adrenal signaling and corticotropin therapy',
    filter: { ligand: 'acth' },
    description: 'Trace the pituitary signal that drives cortisol production, then examine studies of repository corticotropin in inflammatory disease.',
    articles: ['/acth', '/receptors/mc2r', '/sarcoidosis', '/multiple-sclerosis-relapse', '/membranous-nephropathy'],
    reading: [
      { key: 'src-nbk500031', label: 'Where does ACTH fit in the stress response?', note: 'This physiology chapter connects pituitary ACTH release with adrenal cortisol production and the feedback that regulates both hormones.' },
      { key: 'pmid-36588120', label: 'How does MC2R recognize ACTH?', note: 'The receptor structure shows how the accessory protein MRAP1 helps stabilize bound ACTH. It explains recognition at the cell surface.' },
      { key: 'src-pmc10113127', label: 'What did a corticotropin trial measure?', note: 'The pulmonary sarcoidosis trial studied a repository preparation. Recruitment ended early, leaving uncertainty about the clinical benefit beyond standard care.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'agrp',
    title: 'AgRP, receptor antagonism and hunger',
    filter: { ligand: 'agrp' },
    description: 'AgRP neurons release several signals. Compare studies of the agouti-related peptide itself with experiments that activate the whole neuron.',
    articles: ['/agrp', '/melanocortin-antagonists', '/receptors/mc3r', '/glp1-appetite'],
    reading: [
      { key: 'pmid-9311920', label: 'Which receptors does AgRP block?', note: 'Ollmann and colleagues identified activity at both MC3R and MC4R. The mouse weight changes alone cannot establish how much each receptor contributed.' },
      { key: 'pmid-12860205', label: 'Can AgRP lower resting activity?', note: 'Inverse agonism means reducing a receptor’s baseline signal. This is a different question from whether AgRP blocks the response to an added agonist.' },
      { key: 'pmid-24093681', label: 'Why does the timing of feeding matter?', note: 'In mice, GABA or neuropeptide Y supported rapid feeding, while AgRP acting through MC4R produced a delayed, longer response.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'afamelanotide',
    title: 'Afamelanotide and light sensitivity',
    filter: { ligand: 'afamelanotide' },
    description: 'Compare the outcomes studied with afamelanotide in erythropoietic protoporphyria and vitiligo, then check the indication in regulatory documents.',
    articles: ['/afamelanotide', '/epp', '/vitiligo', '/topical-tanning'],
    reading: [
      { key: 'pmid-26132941', label: 'How much time outdoors was pain-free?', note: 'The European and US studies counted direct sunlight during different hours of the day. Compare treatment with placebo within each study before comparing totals across countries.' },
      { key: 'pmid-25230094', label: 'What changed in the vitiligo trial?', note: 'Both groups received narrowband UV-B. The trial tested the added effect of afamelanotide on repigmentation, a different outcome from time outdoors without pain.' },
      { key: 'src-scenesse-afamelanotide-epar-2014', label: 'Which use did European regulators assess?', note: 'The European assessment links the implant to prevention of phototoxicity in adults with erythropoietic protoporphyria. Check the product information for the exact indication.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'bremelanotide',
    title: 'Bremelanotide and PT-141 clinical research',
    filter: { ligand: 'bremelanotide' },
    description: 'Follow PT-141 from early studies in men to bremelanotide trials in women. The populations, formulations and outcomes changed across the programme.',
    articles: ['/bremelanotide', '/sexual-function', '/pt-141-vs-melanotan'],
    reading: [
      { key: 'pmid-14963471', label: 'What did early PT-141 research test?', note: 'Investigators studied erectile responses in men. These measurements answer a different question from questionnaires about desire or distress.' },
      { key: 'src-pmc6819021', label: 'What did women report in RECONNECT?', note: 'The trials followed premenopausal women with hypoactive sexual desire disorder for 24 weeks. Read the desire and distress scores separately alongside adverse events.' },
      { key: 'doi-jwh-2021-0191-4e3a7d', label: 'How was safety assessed across studies?', note: 'A programme-wide analysis brings together more exposures than a single trial. Check which populations and treatment periods contributed to each estimate.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'melanotan',
    title: 'Melanotan research and safety reports',
    filter: { ligand: 'melanotan' },
    description: 'Examine early Melanotan II research, testing of products sold online and reports of harm. Product identity and the strength of the evidence vary.',
    articles: ['/melanotan', '/pt-141-vs-melanotan', '/topical-tanning'],
    reading: [
      { key: 'pmid-24771717', label: 'Did the contents match the label?', note: 'Laboratory testing found that the amount of Melanotan II in sampled products differed from the amount advertised. A product name alone gives little assurance of its contents.' },
      { key: 'pmid-23121206', label: 'What can a case report establish?', note: 'Clinicians described severe muscle injury and kidney dysfunction after reported Melanotan II use. A single case can alert clinicians to a possible harm but cannot estimate its frequency.' },
      { key: 'pmid-28266027', label: 'How strong is the evidence on skin changes?', note: 'This review discusses changing moles and reports of melanoma after unregulated use. The reports leave causation uncertain, particularly when UV exposure also varies.' },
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
    filter: { ligand: 'setmelanotide' },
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
