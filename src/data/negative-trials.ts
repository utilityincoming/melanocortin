interface TrialCase {
  slug: string;
  title: string;
  outcome: string;
  question: string;
  findings: string[];
  interpretation: string;
  sources: { key: string; label: string }[];
}

// Keep the study outcome separate from the status of the drug or indication.
export const trialCases: TrialCase[] = [
  {
    slug: 'resomelagon',
    title: 'Resomelagon in rheumatoid arthritis',
    outcome: 'Missed primary endpoints',
    question: 'Can a subgroup explain an overall result?',
    findings: [
      'In EXPAND, both groups received methotrexate. At week 12, 54.7% of participants taking resomelagon and 55.7% taking placebo met ACR20, a response threshold that includes improvement in tender and swollen joint counts.',
      'SynAct reported a larger difference in a subgroup of 55 people with a recent diagnosis and elevated inflammation markers. In that group, 82% responded on resomelagon and 52% on placebo.',
      'ADVANCE asked a different primary question. Resomelagon did not significantly outperform placebo on the change in DAS28-CRP, a measure of joint disease activity. The sponsor reported improvement on a secondary disease activity measure at one dose.',
    ],
    interpretation: 'Both trials missed their primary endpoints. The subgroup suggests a population for a new test. A convincing follow-up would define that population in advance and specify which response measure determines success.',
    sources: [
      { key: 'src-synact-interim-report-june-2026', label: 'SynAct report on EXPAND and ADVANCE' },
    ],
  },
  {
    slug: 'pl-9643',
    title: 'PL-9643 eye drops for dry eye',
    outcome: 'Missed primary endpoints',
    question: 'What changed after statistical adjustment?',
    findings: [
      'In a phase 2 trial of 160 people, PL-9643 showed no statistically significant advantage over the vehicle drops on either primary measure at 12 weeks. Investigators saw improvements on several measures in 53 participants with moderate or severe disease.',
      'The phase 3 MELODY-1 trial enrolled 575 people. Its two primary outcomes were eye pain and conjunctival staining, a sign of damage to the eye surface. Palatin reported that neither reached statistical significance in the planned unadjusted analyses.',
      'After adjustment for age and sex, the pain difference reached statistical significance. The staining difference still fell short. The announcement leaves unclear when the investigators chose the adjustment.',
    ],
    interpretation: 'Adjustment can improve precision. To judge how much weight to give the pain result, readers need the dated analysis plan and the size and uncertainty of the difference between groups. Improvement from baseline alone could also occur with the vehicle drops.',
    sources: [
      { key: 'pmid-37677000', label: 'Phase 2 publication' },
      { key: 'src-nct05201170', label: 'MELODY-1 registration' },
      { key: 'src-palatin-announces-results-pl9643-melody-1-2024', label: 'Palatin results announcement' },
    ],
  },
  {
    slug: 'sarcoidosis',
    title: 'Corticotropin for pulmonary sarcoidosis',
    outcome: 'Enrollment fell short',
    question: 'How can a completed trial stop early?',
    findings: [
      'ClinicalTrials.gov lists the phase 4 study as completed. The paper explains that investigators planned to randomize 100 people. Recruitment slowed during the COVID-19 pandemic and the study ended early with 55 participants.',
      'At week 24, the average improvement in a composite sarcoidosis score was 1.4 points with repository corticotropin and 0.7 with placebo. The authors reported that low enrollment prevented the planned statistical analysis.',
    ],
    interpretation: 'The registry records the study’s final status. The paper explains how far enrollment fell short of the design. The observed difference leaves the size and reliability of any treatment benefit uncertain.',
    sources: [{ key: 'src-pmc10113127', label: 'Pulmonary sarcoidosis trial report' }],
  },
  {
    slug: 'multiple-sclerosis-relapse',
    title: 'Corticotropin after a multiple sclerosis relapse',
    outcome: 'Early termination',
    question: 'What can a smaller trial tell us about recovery?',
    findings: [
      'Investigators planned to enroll 66 people whose relapses had responded inadequately to high-dose corticosteroids. Recruitment difficulties and pandemic disruptions prompted the sponsor to stop after 35 enrolled.',
      'At day 42, 61% of the corticotropin group and 12% of the placebo group met the clinician-rated disability response criterion. Participants reported no meaningful difference between groups on the MS Impact Scale. The authors reported descriptive results without formal statistical testing.',
    ],
    interpretation: 'The clinical examination and the questionnaire capture different aspects of recovery. The small sample makes the apparent advantage difficult to quantify reliably. The trial also leaves prevention of future relapses unanswered.',
    sources: [{ key: 'src-pmc8841301', label: 'Multiple sclerosis relapse trial report' }],
  },
  {
    slug: 'pf-07258669',
    title: 'PF-07258669 and appetite loss',
    outcome: 'Sponsor business decision',
    question: 'Why did Pfizer stop the phase 1 trial?',
    findings: [
      'Pfizer enrolled seven older adults in a study of this MC4R antagonist. The registered primary outcome counted participants with adverse events emerging during treatment.',
      'Pfizer attributed termination to a business decision and explicitly said a safety concern did not prompt the decision. The registry update dated 6 February 2026 contained no posted results or more specific commercial explanation.',
    ],
    interpretation: 'The stated reason explains the decision to stop. It leaves the drug’s safety and its ability to improve appetite unresolved. This trial cannot settle whether blocking MC4R helps people at risk of malnutrition.',
    sources: [{ key: 'src-nct07086664', label: 'Pfizer trial registration' }],
  },
];
