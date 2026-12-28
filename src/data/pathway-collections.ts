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
  {
    id: 'adrenal-steroidogenesis' as const,
    name: 'Adrenal steroidogenesis',
    anchor: 'path-mc2r',
    keys: [
      'src-nbk500031', 'src-nbk538239', 'pmid-8094489', 'pmid-8754753',
      'pmid-15654338', 'pmid-18077336', 'src-pmc2635546', 'src-pmc5292628',
      'pmid-26760044', 'pmid-28576284', 'pmid-30272171', 'pmid-33961029',
      'pmid-36588120', 'pmid-38828955', 'pmid-42639844',
    ],
  },
  {
    id: 'inflammation' as const,
    name: 'Inflammation',
    anchor: 'path-inflammation',
    keys: [
      'pmid-15001661', 'src-pmc3342072', 'src-pmc6794349', 'pmid-11200074',
      'src-pmc3123798', 'src-pmc3796047', 'pmid-35196505', 'pmid-36050717',
      'pmid-36505403', 'pmid-36891301', 'src-pmc3573675', 'src-pmc8841301',
      'src-pmc5437201', 'src-pmc10113127', 'pmid-16274844',
    ],
  },
  {
    id: 'cardiovascular-renal' as const,
    name: 'Cardiovascular and renal regulation',
    anchor: 'path-mc3r',
    gap: 'mc4r',
    keys: [
      'pmid-9227612', 'pmid-12697744', 'pmid-14761863', 'pmid-16195498',
      'pmid-17053546', 'pmid-17143069', 'pmid-17679034', 'pmid-19092146',
      'pmid-21335042', 'pmid-36356613',
    ],
  },
  {
    id: 'exocrine-function' as const,
    name: 'Exocrine function and MC5R',
    anchor: 'path-mc5r',
    gap: 'mc5r',
    keys: [
      'pmid-9413988', 'pmid-11286624', 'pmid-16309786', 'pmid-21602033',
      'src-pmc7511443', 'pmid-37524700', 'pmid-40157361',
    ],
  },
];

export type PathwayId = typeof pathwayCollections[number]['id'];
export const pathwaysFor = (r: ReferenceRecord) =>
  pathwayCollections.filter(p => p.keys.includes(r.key)).map(p => p.id);
