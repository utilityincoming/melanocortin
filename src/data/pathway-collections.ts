import type { ReferenceRecord } from './references';

// Select studies by the biological question they address. A receptor tag
// alone can also describe unrelated outcomes such as pain or blood pressure.
export const pathwayCollections = [
  {
    id: 'pigmentation' as const,
    name: 'Pigmentation',
    anchor: 'path-mc1r',
    keys: [
      'pmid-1325670', 'pmid-7935841', 'pmid-7878059', 'pmid-7581459',
      'pmid-9620771', 'pmid-11833005', 'src-altered-cell-surface-expression-human-mc1r-2005',
      'pmid-16988713', 'pmid-17616515', 'pmid-18488028', 'pmid-19087231',
      'pmid-22572817', 'src-pmc5549921', 'pmid-18488027', 'pmid-30205559',
    ],
  },
  {
    id: 'energy-homeostasis' as const,
    name: 'Energy homeostasis',
    anchor: 'path-mc4r',
    keys: [
      'pmid-8990120', 'pmid-9311920', 'pmid-9620771', 'pmid-12646665',
      'pmid-16459314', 'pmid-16459315', 'src-melanocortin-3-receptor-is-required-entrainment-2008',
      'pmid-24093681', 'pmid-26814590', 'pmid-31002796', 'pmid-33137293',
      'pmid-34469623', 'pmid-37094550', 'pmid-38446876', 'pmid-42215442',
    ],
  },
];

export type PathwayId = typeof pathwayCollections[number]['id'];
export const pathwaysFor = (r: ReferenceRecord) =>
  pathwayCollections.filter(p => p.keys.includes(r.key)).map(p => p.id);
