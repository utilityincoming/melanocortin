import type { ReceptorId } from './receptors';

interface Gap {
  receptor: ReceptorId;
  topic: string;
  question: string;
  issue: string;
  studies: { key: string; design: string; finding: string }[];
  interpretation: string;
  next: string;
}

export const evidenceGaps: Gap[] = [
  {
    receptor: 'MC1R',
    topic: 'Red hair and anesthesia',
    question: 'Does red hair predict a higher anesthetic requirement?',
    issue: 'Inconsistent findings',
    studies: [
      {
        key: 'pmid-15277908', design: 'Controlled study in 20 women',
        finding: 'The estimated desflurane concentration needed to prevent movement in response to electrical stimulation was 6.2% in the red-haired group and 5.2% in the dark-haired group. Each group included ten volunteers.',
      },
      {
        key: 'pmid-38929804', design: 'Narrative review',
        finding: 'Some studies found that red-haired participants required more medication to induce or maintain unconsciousness. Others found no statistically significant association. The reviewers judged the overall evidence inconclusive.',
      },
    ],
    interpretation: 'The often quoted 19% is a relative difference between two groups in one experiment. Movement under desflurane, awareness during surgery and pain relief are different outcomes. Hair colour alone cannot tell a clinician how much anesthetic an individual needs.',
    next: 'Larger studies that record both hair colour and MC1R genotype and compare the same anesthetic using the same clinical outcome.',
  },
  {
    receptor: 'MC2R',
    topic: 'Adrenal hormone control',
    question: 'Does lowering adrenal androgens mean patients can use less glucocorticoid?',
    issue: 'Different treatment targets and outcomes',
    studies: [
      {
        key: 'src-once-daily-oral-atumelnant-crn04894-induces-2025', design: 'Interim conference report',
        finding: 'In an open-label study of adults with classic congenital adrenal hyperplasia, investigators reported lower androstenedione and 17-hydroxyprogesterone during treatment with atumelnant, which blocks ACTH at MC2R.',
      },
      {
        key: 'pmid-38828955', design: 'Randomized phase 3 trial',
        finding: 'Crinecerfont acts further upstream at CRF1. In 182 adults, the mean glucocorticoid dose fell by an estimated 27.3% with crinecerfont and 10.3% with placebo at week 24 while participants maintained androstenedione control.',
      },
    ],
    interpretation: 'The crinecerfont trial tested whether participants could reduce glucocorticoids while keeping an adrenal androgen under control. A fall in hormone levels during MC2R blockade alone cannot establish the same benefit. These studies cannot rank the two drugs.',
    next: 'A controlled study of MC2R blockade that tracks glucocorticoid requirements, androgen control and episodes of adrenal insufficiency over the same period.',
  },
  {
    receptor: 'MC3R',
    topic: 'Appetite and growth',
    question: 'Does activating MC3R add to the effects of MC4R on appetite?',
    issue: 'Animal results and human genetics',
    studies: [
      {
        key: 'pmid-42215442', design: 'Rodent and primate experiments',
        finding: 'Combined MC3R and MC4R activation produced larger metabolic effects than selective MC4R activation in preclinical experiments. Male nonhuman primates with obesity ate less and lost weight on the dual agonist.',
      },
      {
        key: 'src-mc3r-links-nutritional-state-childhood-growth-2021', design: 'Human genetic study',
        finding: 'People carrying variants that reduced MC3R function tended to have less lean mass, shorter stature and later puberty. The study connects the receptor to growth and development.',
      },
    ],
    interpretation: 'A lifelong reduction in receptor activity and a drug that activates the receptor in adulthood answer different questions. The human genetic findings give a reason to measure body composition alongside weight. They cannot predict how much appetite will change.',
    next: 'A human comparison of dual and selective activation with similar MC4R activity, reporting food intake, fat mass and lean mass separately.',
  },
  {
    receptor: 'MC4R',
    topic: 'Blood pressure',
    question: 'Does every MC4R agonist raise blood pressure?',
    issue: 'Different drugs and observation periods',
    studies: [
      {
        key: 'pmid-19092146', design: 'Short placebo comparison',
        finding: 'In a drug study of 28 volunteers, the highest tolerated dose of an MC4R agonist raised systolic pressure by 9.3 mm Hg relative to placebo at 24 hours. A separate genetic comparison found less hypertension in people with reduced MC4R function.',
      },
      {
        key: 'pmid-36356613', design: 'Phase 3 trial with open-label follow-up',
        finding: 'In a setmelanotide trial enrolling people with Bardet–Biedl or Alström syndrome, investigators saw no clear average rise in blood pressure after 52 weeks of treatment. The placebo comparison lasted only the first 14 weeks.',
      },
    ],
    interpretation: 'A short-term difference from placebo and a year-long change from baseline can coexist. The studies also used different drugs in different populations. A stable group average at one year could miss an early rise or a response in individual patients.',
    next: 'Comparable blood pressure measurements soon after treatment begins and over longer follow-up, with a concurrent control group and individual changes reported alongside averages.',
  },
  {
    receptor: 'MC5R',
    topic: 'Sebum and acne',
    question: 'Would blocking MC5R alone improve acne?',
    issue: 'Uncertain receptor contribution',
    studies: [
      {
        key: 'pmid-9413988', design: 'Mouse genetics',
        finding: 'Mice lacking MC5R produced less sebaceous lipid. Their coats repelled water poorly, suggesting that reducing these lipids can also compromise a protective function.',
      },
      {
        key: 'pmid-21602033', design: 'Human cells and skin grafts in mice',
        finding: 'The antagonist JNJ-10229570 reduced lipid production in human sebocytes. Treated human skin grafts had smaller sebaceous glands. The compound blocks both MC1R and MC5R.',
      },
    ],
    interpretation: 'The mouse study isolates MC5R in another species. The human tissue study involves two receptors. Neither measured acne lesions in patients, so the evidence leaves both the responsible receptor and the clinical effect uncertain.',
    next: 'Evidence separating MC5R from MC1R effects, followed by clinical comparisons that measure lesions and skin irritation as well as sebum production.',
  },
];
