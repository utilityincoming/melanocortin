import { cuv105Results } from './cuv105';
import { pipelineChangelog } from './pipeline-changelog';
import { programs } from './programs';

type Source = [label: string, url: string];

// Cite the finding shown for this use. A trial record, sponsor announcement
// and label support different claims, even when they describe the same drug.
const sources: Record<string, Source[]> = {
  'stage-setmelanotide': [['Sponsor report', 'https://ir.rhythmtx.com/news-releases/news-release-details/rhythm-pharmaceuticals-announces-fda-approval-imcivreer-1'], ['TRANSCEND paper', 'https://www.nejm.org/doi/full/10.1056/NEJMoa2512275']],
  'stage-afamelanotide': [['FDA label', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210797s000lbl.pdf']],
  'stage-bremelanotide': [['FDA label', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210557s000lbl.pdf'], ['Trial report', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6819021/']],
  'stage-repository-corticotropin': [['DailyMed label', 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7b48ddec-e815-45f4-9ca0-5c0daaf56f30']],
  'stage-dersimelagon': [['INSPIRE announcement', 'https://www.prnewswire.com/news-releases/tanabe-pharma-america-announces-positive-topline-results-for-dersimelagon-in-erythropoietic-protoporphyria-epp-and-x-linked-protoporphyria-xlp-302663740.html'], ['Review coverage', 'https://www.dermatologytimes.com/view/dersimelagon-nda-accepted-fda-priority-review-epp-xlp']],
  'stage-bremelanotide-tirzepatide': [['Sponsor report', 'https://palatin.com/press_releases/palatin-announces-mc4r-agonist-bremelanotide-co-administered-with-glp-1-gip-tirzepatide-meets-primary-endpoint-in-phase-2-obesity-study/']],
  'stage-pl-9643': [['MELODY-1 announcement', 'https://palatin.com/press_releases/palatin-announces-results-of-pl9643-melody-1-pivotal-phase-3-clinical-trial-in-patients-with-dry-eye-disease-ded/']],
  'stage-pl-8177': [['Enrollment report', 'https://www.prnewswire.com/news-releases/palatin-announces-completion-of-patient-enrollment-in-phase-2-study-of-orally-administered-melanocortin-agonist-pl8177-in-ulcerative-colitis-302314718.html'], ['Sponsor results', 'https://palatin.com/press_releases/palatin-announces-positive-topline-results-from-phase-2-ulcerative-colitis-uc-study-of-oral-melanocortin-1-receptor-agonist-pl8177/']],
  'stage-pl-7737': [['Designation announcement', 'https://www.prnewswire.com/news-releases/palatins-oral-mc4r-agonist-pl7737-receives-fda-orphan-drug-designation-for-obesity-due-to-leptin-receptor-deficiency-302409657.html']],
  'stage-mifomelatide-tcmcb07': [['Review', 'https://pubmed.ncbi.nlm.nih.gov/42057680/']],
  'stage-resomelagon-ap1189': [['Sponsor update', 'https://www.synactpharma.com/en/synact-pharma-publishes-q2-2026-interim-results/']],
  'stage-dersimelagon-immunology': [['Registry · NCT04440592', 'https://clinicaltrials.gov/study/NCT04440592']],
  'stage-dual-mc3r-mc4r-agonists-710go': [['WHO registry copy · ACTRN12626000541303', 'https://trialsearch.who.int/Trial2.aspx?TrialID=ACTRN12626000541303'], ['Primate study', 'https://pubmed.ncbi.nlm.nih.gov/42215442/']],
  'stage-biased-next-gen-mc4r-agonists': [['Review', 'https://pubmed.ncbi.nlm.nih.gov/42508632/']],
  'stage-atumelnant-crn04894': [['Phase 2 abstract', 'https://academic.oup.com/jes/article/9/Supplement_1/bvaf149.272/8298490']],
  'stage-atumelnant-crn04894-cushings': [['Sponsor findings', 'https://www.biospace.com/crinetics-announces-positive-initial-findings-at-endo-2024-for-atumelnant-in-two-ongoing-open-label-studies-for-the-treatment-of-congenital-adrenal-hyperplasia-cah-and-acth-dependent-cushing-s-syndrome-adcs']],
  'stage-afamelanotide-vitiligo': [['CUV105 results', cuv105Results], ['Enrollment coverage', 'https://www.dermatologytimes.com/view/clinuvel-completes-enrollment-in-phase-iii-afamelanotide-vitiligo-trial']],
  'stage-pf-07258669': [['Registry · NCT07086664', 'https://clinicaltrials.gov/study/NCT07086664']],
  'stage-ly2112688': [['Clinical study', 'https://pubmed.ncbi.nlm.nih.gov/19092146/']],
  'stage-bremelanotide-intranasal': [['Intranasal study', 'https://pubmed.ncbi.nlm.nih.gov/14963471/'], ['FDA label', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2019/210557s000lbl.pdf']],
};

export const register = programs.map(program => {
  const id = program.record.split('#')[1];
  const milestone = pipelineChangelog.find(event => event.id === program.milestone);
  const evidence = [...(sources[id] ?? [])];
  if (milestone) evidence.push([milestone.source, milestone.sourceUrl]);
  if (!evidence.length) throw new Error('Missing pipeline evidence for ' + id);
  const finding = program.source === '/cushings-disease'
    ? 'The sponsor reported initial open-label findings in ACTH-dependent Cushing’s syndrome.'
    : program.entry.note;
  return { ...program, id, milestone, evidence, finding };
}).sort((a, b) => b.order - a.order);

export const programStatus = { active: 'Investigational', approved: 'Approved', discontinued: 'Discontinued' };
export const programTargets = (name: string) => name.replace(' (MC1R-sparing)', '').match(/MC[1-5]R/g) ?? ['Other'];

// The snapshot and register share the same mutually exclusive groups.
export const pipelineGroups = [
  { id: 'group-approved', label: 'Approved', orders: [4] },
  { id: 'group-phase-3', label: 'Phase 3', orders: [3] },
  { id: 'group-phase-2', label: 'Phase 2', orders: [2] },
  { id: 'group-early', label: 'Early stage', orders: [1, 0] },
  { id: 'group-discontinued', label: 'Discontinued', orders: [-1] },
].map(group => ({
  ...group, records: register.filter(p => group.orders.includes(p.order)),
})).filter(group => group.records.length);
if (new Set(pipelineGroups.flatMap(group => group.records)).size !== register.length ||
    pipelineGroups.reduce((n, group) => n + group.records.length, 0) !== register.length) {
  throw new Error('Each pipeline record must belong to exactly one group');
}

export const pipelineTargets = ['MC1R', 'MC2R', 'MC3R', 'MC4R', 'MC5R', 'Other']
  .filter(target => register.some(p => programTargets(p.receptor).includes(target)));

export const pipelineMatrix = pipelineGroups.map(group => ({
  ...group,
  cells: pipelineTargets.map(receptor => {
    const count = group.records.filter(p => programTargets(p.receptor).includes(receptor)).length;
    const params = new URLSearchParams({ receptor });
    if (group.id === 'group-approved') params.set('status', 'approved');
    else if (group.id === 'group-discontinued') params.set('status', 'discontinued');
    else {
      params.set('stage', group.label);
      params.set('status', 'active');
    }
    return { receptor, count, href: '/pipeline?' + params.toString() + '#register' };
  }),
}));
