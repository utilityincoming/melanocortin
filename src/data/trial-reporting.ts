// Editorial comparisons against the registry snapshot, keyed by registration.
// Supplemental reports do not count as primary trial papers or registry results.
interface ReportingNote {
  heading: string;
  text: string;
  report?: { label: string; url: string };
}

export const reportingNotes = new Map<string, ReportingNote>([
  ['NCT02896192', {
    heading: 'Who contributed to the 8 of 10 result?',
    text: 'The protocol allowed POMC or PCSK1 deficiency. Of 15 enrolled, 10 were in the pivotal analysis. Eight of those 10 lost at least 10% of their starting weight at one year. Table 15 of the US label gives one estimate for the group.',
    report: { label: 'US prescribing information', url: '/setmelanotide#ref-9' },
  }],
  ['NCT03287960', {
    heading: 'One result, two rounding conventions',
    text: 'Five of 11 people in the pivotal LEPR group lost at least 10% of their weight at one year. The registry gives 45.5% and the paper gives 45%. The 15 enrolled across the study are a broader group.',
  }],
  ['NCT03746522', {
    heading: 'Which participants reached the weight threshold?',
    text: 'The paper describes 38 randomized participants. The primary analysis included 31 aged 12 or older across both syndromes. At 52 weeks, 32.3% had lost at least 10% of their weight (95% confidence interval 16.7% to 51.4%). All responders had Bardet–Biedl syndrome.',
    report: { label: 'How we checked the denominator', url: '/corrections#trial-denominator' },
  }],
  ['NCT05774756', {
    heading: 'Why TRANSCEND has two BMI estimates',
    text: 'The registry lists 143 enrolled. Its pivotal analysis and the paper cover 120 participants. At 52 weeks, mean BMI fell 16.5% with setmelanotide and rose 3.3% with placebo, a difference of 19.8 percentage points. The US label reports a difference of 18.4 percentage points among 142 participants in the same trial.',
    report: { label: 'Compare the publication and label', url: '/setmelanotide#section-what-the-pivotal-trial-showed' },
  }],
  ['NCT00979745', {
    heading: 'How Europe counted sunlight hours',
    text: 'The European study counted direct sunlight between 10 am and 3 pm on pain-free days over 270 days. The registry gives median totals of 6 hours with afamelanotide and 0.75 with placebo. The paper rounds the placebo median to 0.8 hours. The US trial used a different daily window and follow-up period.',
  }],
  ['NCT01605136', {
    heading: 'Two sources give different medians',
    text: 'The US registry reports diary results for 46 participants on afamelanotide and 43 on placebo. It agrees with the paper on median pain-free sunlight over six months, 69.4 and 40.8 hours respectively. The FDA label gives 64.1 and 40.5 hours for CUV039. The reason for the difference is unclear.',
    report: { label: 'Compare the study and label', url: '/afamelanotide#sunlight-hours' },
  }],
  ['NCT03520036', {
    heading: 'Group changes and adjusted comparisons',
    text: 'At week 16, average daily time to the first warning symptom increased by 74.7 minutes at the lower dose, 92.4 at the higher dose and 21.0 on placebo in the registry. The paper reports adjusted differences from placebo of 53.8 and 62.5 minutes. Subtracting the registry means cannot reproduce those model estimates.',
  }],
  ['NCT04490915', {
    heading: 'Dose reduction with androgen control',
    text: 'At week 24 the estimated average daily glucocorticoid dose fell 27.3% with crinecerfont and 10.3% with placebo while maintaining androstenedione control. The 17.0 percentage point difference describes dose reduction. Participants still needed steroid replacement.',
  }],
  ['NCT03320070', {
    heading: 'A composite score and its components',
    text: 'The registry reports lung function, imaging, symptoms and steroid tapering separately. The paper also reports a composite sarcoidosis score at week 24. Mean improvement was 1.4 points with corticotropin and 0.7 with placebo. Early termination prevented the planned statistical comparison.',
  }],
  ['NCT03126760', {
    heading: 'Average disability scores and response rates',
    text: 'At day 42, mean disability scores in the registry were 2.92 on corticotropin and 3.62 on placebo. The paper reports the proportion meeting an improvement threshold, 61.1% and 11.8% respectively. These are descriptive results from 35 participants. The authors did not test statistical significance.',
  }],
  ['NCT02333071', {
    heading: 'RECONNECT 301 and the pooled estimate',
    text: 'The registry lists 723 enrolled and 653 starting the core study. Over 24 weeks, desire scores increased 0.30 points more and distress scores fell 0.37 points more with bremelanotide than placebo. The paper also pools both trials, giving differences of 0.35 and 0.33 points respectively.',
  }],
  ['NCT02338960', {
    heading: 'RECONNECT 302 and the pooled estimate',
    text: 'The registry lists 714 enrolled and 614 starting the core study. Over 24 weeks, desire scores increased 0.42 points more and distress scores fell 0.29 points more with bremelanotide than placebo. Across both trials, 1,267 women were randomized, 1,202 contributed to the efficacy analysis and 1,247 to the safety analysis.',
  }],
  ['NCT02188017', {
    heading: 'Different primary outcomes',
    text: 'The registry names steroid toxicity at 24 weeks. The paper calls prednisone reduction the primary endpoint. Participants used less prednisone, but the authors found no significant difference in reported toxicity on the questionnaire. The two measures answer different questions. These sources do not explain the difference in emphasis.',
  }],
  ['NCT01430195', {
    heading: 'Enrollment and randomization',
    text: 'The registry counts 56 people enrolled. The paper describes 55 randomized to the two groups. Both identify the VASI and VETF pigmentation scales. Use the randomized groups when describing the treatment comparison.',
  }],
  ['NCT02834442', {
    heading: 'Safety and pigment changes',
    text: 'The registered primary measures concern safety and tolerability. The paper also describes changes in skin pigmentation among healthy volunteers. That biological response cannot establish relief from light-induced pain in people with protoporphyria.',
  }],
  ['NCT04268069', {
    heading: 'Overall results and subgroup findings',
    text: 'The paper and registry identify the same two primary measures at 12 weeks. Neither showed a significant advantage in the full study. Improvements on some measures in a subgroup of 53 people need independent confirmation.',
  }],
  ['NCT04402489', {
    heading: 'Two distinct phase 3 studies',
    text: 'The week 26 diary analysis included 183 of 184 participants. Neither dose showed a statistically significant advantage over placebo for time to the first warning symptom. The INSPIRE announcement describes a different study of 165 people with a week 16 assessment.',
    report: { label: 'Compare the two studies', url: '/dersimelagon#section-what-did-the-phase-3-trial-show-for-dersimelagon' },
  }],
  ['NCT04440592', {
    heading: 'Who contributed a week 52 score?',
    text: 'Of 76 enrolled participants, 58 had data for the primary composite score at week 52. The registry reports medians of 0.854 for 25 people receiving dersimelagon and 0.850 for 33 receiving placebo. Similar observed medians alone cannot establish equivalent effects.',
  }],
  ['NCT05907291', {
    heading: 'Interim abstract and full enrollment',
    text: 'The conference abstract describes 28 participants who completed treatment. The registry reports the week 12 hormone outcome separately for 28 people in evening dosing groups and 10 in a morning dosing group. The abstract cannot stand in for all 38 participants.',
    report: { label: 'Interim conference abstract', url: '/literature/src-once-daily-oral-atumelnant-crn04894-induces-2025' },
  }],
  ['NCT06046443', {
    heading: 'Conference abstract before final results',
    text: 'At submission, 21 of 28 participants had completed 14 weeks. The abstract identifies the primary BMI outcome and says results would follow. The registry provides the adjusted comparisons for all 28 participants across four groups.',
    report: { label: 'Conference abstract SAT-711', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12544505/' },
  }],
  ['NCT05201170', {
    heading: 'Sponsor report available',
    text: 'The registry lists eye pain and conjunctival staining. Palatin reported that neither met the significance threshold in the planned unadjusted analyses. The pain result reached significance after adjustment for age and sex. The announcement leaves the timing of that analysis decision unclear.',
    report: { label: 'MELODY-1 sponsor announcement', url: '/literature/src-palatin-announces-results-pl9643-melody-1-2024' },
  }],
]);
