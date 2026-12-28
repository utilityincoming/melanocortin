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
    slug: 'pigmentation',
    title: 'Pigmentation from POMC to skin and hair color',
    filter: { pathway: 'pigmentation' },
    description: 'How do α-MSH and ASIP influence pigment production through MC1R? Follow the signal from cultured melanocytes to human variation in hair color and tanning.',
    articles: ['/receptors/mc1r', '/alpha-msh', '/asip', '/red-hair-mc1r', '/topical-tanning'],
    reading: [
      { key: 'pmid-9620771', label: 'Why can a change in POMC affect hair color?', note: 'Children with severe POMC deficiency had red hair as well as early-onset obesity. The precursor supplies several hormones, so this observation alone cannot isolate the signal that affects pigment cells.' },
      { key: 'pmid-22572817', label: 'What happens at the pigment cell?', note: 'In human melanocytes, researchers compared the effects of α-MSH and the antagonists ASIP and β-defensin 3 on MC1R. This experiment helps explain how different signals can change the response of the same receptor.' },
      { key: 'pmid-7581459', label: 'What predicts a poor tanning response?', note: 'MC1R variants were more common in people with red hair or fair skin that tanned poorly. The association leaves open how much each variant changes signaling.' },
      { key: 'pmid-16988713', label: 'Can pigment production bypass MC1R?', note: 'In mice with impaired Mc1r function, researchers stimulated pigment production downstream of the receptor. The mouse experiment leaves the safety and effectiveness of that approach in people unresolved.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'energy-homeostasis',
    title: 'Energy homeostasis, hunger and body weight',
    filter: { pathway: 'energy-homeostasis' },
    description: 'How do POMC and AgRP signals affect feeding and energy expenditure? Compare MC3R and MC4R research across animal experiments, human genetics and clinical trials.',
    articles: ['/receptors/mc4r', '/receptors/mc3r', '/agrp', '/pomc-deficiency', '/setmelanotide'],
    reading: [
      { key: 'pmid-24093681', label: 'How quickly does AgRP affect feeding?', note: 'In mice, signals from AgRP neurons acted on different timescales. The AgRP peptide produced a delayed, longer-lasting feeding response through MC4R. Neuron activity alone cannot tell us which signal drove a meal.' },
      { key: 'pmid-9620771', label: 'Where does POMC enter the circuit?', note: 'Children with POMC mutations developed severe obesity early in life. Their adrenal and pigmentation changes show how the loss of a shared hormone precursor can affect several tissues.' },
      { key: 'pmid-38446876', label: 'Can hunger and energy use change together?', note: 'Dogs with a POMC deletion showed greater hunger and lower resting energy expenditure. The deletion affects both β-MSH and β-endorphin, so their individual contributions remain uncertain.' },
      { key: 'pmid-33137293', label: 'Who might benefit from activating MC4R?', note: 'Small open-label trials tested setmelanotide in people with POMC or LEPR deficiency. Both conditions impair signals upstream of MC4R. Whether the receptor itself can respond matters when applying these findings to other causes of obesity.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'adrenal-steroidogenesis',
    title: 'Adrenal steroidogenesis from ACTH to cortisol',
    filter: { pathway: 'adrenal-steroidogenesis' },
    description: 'Why can cortisol stay low when ACTH is high? Compare defects in the adrenal response to ACTH with enzyme deficiencies that disrupt steroid production.',
    articles: ['/acth', '/receptors/mc2r', '/familial-glucocorticoid-deficiency', '/congenital-adrenal-hyperplasia', '/addisons-disease'],
    reading: [
      { key: 'pmid-8094489', label: 'Where can the ACTH signal fail?', note: 'Two siblings with familial glucocorticoid deficiency shared a mutation in the ACTH receptor. Their family helped researchers trace impaired cortisol production to a problem in how the adrenal gland receives the signal.' },
      { key: 'src-pmc2635546', label: 'Does the receptor reach the cell surface?', note: 'Most MC2R variants tested in cells failed to reach the surface. Of the six that did, four still failed to signal after exposure to ACTH. Receptor location explains only part of the loss of function.' },
      { key: 'pmid-36588120', label: 'How does MRAP1 help MC2R recognize ACTH?', note: 'The researchers combined a structure of the receptor complex with tests of individual mutations. Together these showed how the accessory protein MRAP1 helps hold ACTH in place as the receptor activates.' },
      { key: 'pmid-38828955', label: 'What changes when the problem is downstream?', note: 'In adults with congenital adrenal hyperplasia, crinecerfont reduced the glucocorticoid dose needed to maintain control of the adrenal androgen androstenedione compared with placebo. The trial measured dose reduction, leaving the underlying enzyme deficiency in place.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'inflammation',
    title: 'Melanocortins in inflammation and its resolution',
    filter: { pathway: 'inflammation' },
    description: 'How do melanocortins influence immune cells as inflammation subsides? Compare receptor studies in mice with drug distribution data and clinical outcomes in people.',
    articles: ['/inflammation', '/pl-8177', '/ulcerative-colitis', '/rheumatoid-arthritis', '/sarcoidosis', '/multiple-sclerosis-relapse'],
    reading: [
      { key: 'src-pmc3123798', label: 'How do immune cells clear damaged tissue?', note: 'The peptide AP214 increased the uptake of dying neutrophils by mouse macrophages. Macrophages lacking MC3R lost this response, linking the receptor to a specific step in resolving inflammation.' },
      { key: 'pmid-36505403', label: 'What did activating MC1R change in arthritis?', note: 'The MC1R agonist PL8177 reduced paw swelling and disease severity in a mouse model. Whether the same approach improves symptoms in people with rheumatoid arthritis remains open.' },
      { key: 'pmid-36891301', label: 'What did the human part of the colitis study measure?', note: 'Researchers tested oral PL8177 in rats with colitis. In people they tracked where the drug and its metabolite went. Those measurements cannot establish symptom relief in patients with colitis.' },
      { key: 'src-pmc10113127', label: 'What can a trial that stopped early tell us?', note: 'A placebo-controlled trial of repository corticotropin in pulmonary sarcoidosis tracked steroid use and lung function. Low enrollment prevented the planned statistical analysis, leaving the size of any treatment benefit uncertain.' },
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
    slug: 'beta-msh',
    title: 'β-MSH, appetite and energy expenditure',
    filter: { ligand: 'beta-msh' },
    description: 'What can a change in one POMC peptide tell us about hunger? Compare human genetic studies of β-MSH with canine studies in which two peptides are lost.',
    articles: ['/beta-msh', '/pomc', '/receptors/mc4r'],
    reading: [
      { key: 'pmid-16459314', label: 'How does a human variant affect MC4R?', note: 'Lee and colleagues found a rare variant in families with severe early-onset obesity. The altered β-MSH peptide bound MC4R less effectively and produced a weaker signal in cells.' },
      { key: 'pmid-16459315', label: 'Why do two papers use different variant names?', note: 'Y5C in the mature β-MSH peptide corresponds to Tyr221Cys in the POMC precursor. Read the two 2006 studies together as evidence about the same substitution.' },
      { key: 'pmid-38446876', label: 'Can the canine study isolate β-MSH?', note: 'Dogs carrying the deletion showed greater hunger and lower resting energy expenditure. The deletion also affects β-endorphin, leaving the contribution of each peptide uncertain.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'gamma-msh',
    title: 'γ-MSH, MC3R and salt balance',
    filter: { ligand: 'gamma-msh' },
    description: 'Follow γ-MSH from receptor discovery to experiments on sodium excretion. How far can mouse studies explain salt sensitivity in people?',
    articles: ['/gamma-msh', '/mc3r-physiology', '/receptors/mc3r'],
    reading: [
      { key: 'pmid-8415620', label: 'Which receptor responds to γ-MSH?', note: 'The original characterization of MC3R showed that γ-MSH can activate the cloned receptor. Other peptides from POMC also activate it.' },
      { key: 'pmid-12697744', label: 'What happens on a high-salt diet?', note: 'Mice with impaired γ-MSH production or disrupted MC3R signaling developed hypertension on a high-salt diet. How much this mechanism contributes to human hypertension remains open.' },
      { key: 'pmid-37524700', label: 'What does the receptor structure show?', note: 'A 2023 structure shows the end of γ-MSH fitting into a groove in MC3R. This gives a possible explanation for receptor preference while leaving the site of action in salt regulation unresolved.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'asip',
    title: 'ASIP in pigmentation and appetite',
    filter: { ligand: 'asip' },
    description: 'Where agouti signaling protein is expressed changes its effects. Compare local pigment regulation with the rare consequences of widespread ASIP expression.',
    articles: ['/asip', '/receptors/mc1r', '/agrp'],
    reading: [
      { key: 'pmid-7935841', label: 'How does agouti change coat color?', note: 'Early experiments showed that agouti protein antagonizes the receptor for melanocyte-stimulating hormone. This connects the mouse coat-color gene to MC1R signaling.' },
      { key: 'pmid-22572817', label: 'Does the effect extend to human pigment cells?', note: 'Researchers compared ASIP and β-defensin 3 in human melanocytes. The cell experiments let readers separate effects on MC1R signaling from population associations with pigmentation.' },
      { key: 'pmid-36536132', label: 'When might ASIP affect appetite?', note: 'A rare duplication led to widespread ASIP expression in a child with severe obesity. How often this mechanism contributes to childhood obesity remains uncertain.' },
    ],
    created: '2026-12-27',
  },
  {
    slug: 'pomc',
    title: 'POMC processing and hormone deficiency',
    filter: { ligand: 'pomc' },
    description: 'POMC is the precursor of ACTH, the melanocyte-stimulating hormones and β-endorphin. Compare tissue-specific processing with genetic changes that affect one or several products.',
    articles: ['/pomc', '/pomc-deficiency', '/acth', '/beta-msh'],
    reading: [
      { key: 'pmid-30156493', label: 'Why do tissues release different hormones?', note: 'Start with this review of the enzymes that cut POMC into active peptides. Measuring the precursor alone cannot tell us which hormones a tissue releases.' },
      { key: 'pmid-9620771', label: 'What does inherited POMC deficiency reveal?', note: 'The 1998 report linked early obesity, adrenal insufficiency and red hair to mutations in POMC. The combination points to the loss of several signals from one precursor.' },
      { key: 'pmid-33137293', label: 'Which effects can an MC4R agonist address?', note: 'The open-label trials measured weight and hunger in people with POMC or LEPR deficiency. Read the cohorts separately. Changes in weight cannot tell us whether adrenal hormone production has recovered.' },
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
