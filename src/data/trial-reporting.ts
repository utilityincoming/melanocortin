// Editorial comparisons against the registry snapshot, keyed by registration.
// Supplemental reports do not count as primary trial papers or registry results.
interface ReportingNote {
  heading: string;
  text: string;
  report?: { label: string; url: string };
}

export const reportingNotes = new Map<string, ReportingNote>([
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
