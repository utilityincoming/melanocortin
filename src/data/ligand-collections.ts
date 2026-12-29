// A compound tag can come from the citing article. These narrower reading
// lists are selected by work, so a shared receptor alone cannot add a paper.
import type { ReferenceRecord } from './references';

const members = {
  'beta-msh': [
    'pmid-7774675', 'pmid-12732337', 'pmid-16459314', 'pmid-16459315',
    'pmid-27157046', 'pmid-38446876', 'pmid-30201275', 'pmid-2432601',
  ],
  'gamma-msh': [
    'pmid-8415620', 'pmid-7774675', 'pmid-9227612', 'pmid-12697744',
    'pmid-16195498', 'pmid-17679034', 'pmid-17053546', 'pmid-21335042',
    'pmid-17143069', 'pmid-14761863', 'pmid-37524700',
  ],
  'asip': [
    'pmid-1473152', 'pmid-8449404', 'pmid-7935841', 'pmid-7544613', 'pmid-8990120',
    'pmid-9047307', 'pmid-9454589', 'pmid-11137996', 'pmid-15701517', 'pmid-11833005',
    'pmid-18488027', 'pmid-18488028', 'pmid-22572817', 'pmid-36536132',
    'pmid-12860205',
  ],
  'pomc': [
    'pmid-7078651', 'pmid-3286233', 'pmid-11874690', 'pmid-17584964',
    'src-pmc4899099', 'pmid-30156493', 'pmid-34333593', 'pmid-9620771',
    'pmid-16459314', 'pmid-16459315', 'pmid-27157046', 'pmid-38446876',
    'pmid-33137293',
  ],
  'alpha-msh': [
    'pmid-26459134', 'pmid-31100979',
    'doi-s00109-010-0651-0-45d65a', 'pmid-37608347', 'pmid-7878059', 'pmid-22572817',
    'pmid-1333575', 'pmid-16274844', 'pmid-17127674', 'pmid-24046867', 'src-pmc5034615',
    'pmid-34252414', 'pmid-37094550', 'pmid-32327598',
  ],
  acth: [
    'pmid-26459134', 'pmid-9390008', 'pmid-15466451',
    'pmid-7774675', 'pmid-8884876', 'pmid-33684608', 'pmid-36291616',
    'src-nbk500031', 'src-nbk538239', 'pmid-8094489', 'pmid-15654338', 'pmid-36588120',
    'src-pmc5292628', 'src-pmc2635546', 'pmid-8754753', 'pmid-16303835', 'pmid-19456331',
    'pmid-22143333', 'pmid-22722778', 'src-pmc5437201', 'src-pmc10113127', 'src-pmc8841301',
    'src-pmc3573675', 'src-pmc2697107', 'src-acthar-repository-corticotropin-injection-prescribing-information-2024',
  ],
  agrp: [
    'pmid-33684608', 'pmid-36291616',
    'pmid-9311920', 'pmid-9299416', 'pmid-9892020', 'pmid-9819197', 'pmid-12860205',
    'pmid-33470098', 'pmid-31845801',
    'pmid-17909095', 'pmid-24093681', 'pmid-34469623', 'doi-fendo-2012-00169-9161bd', 'src-pmc8590079',
  ],
  afamelanotide: [
    'pmid-35665216',
    'pmid-6777774', 'pmid-16763547', 'pmid-26132941', 'pmid-25230094',
    'src-scenesse-afamelanotide-epar-2014', 'src-scenesse-afamelanotide-implant-prescribing-information-2019',
    'src-fda-approves-afamelanotide-treat-erythropoietic-protoporphyria-2019',
    'src-fda-approves-scenesse-implant-erythropoietic-protoporphyria-2019',
    'src-scenesse-afamelanotide-fda-approval-history-2019',
    'src-clinuvel-completes-enrollment-phase-iii-afamelanotide-2025',
  ],
  bremelanotide: [
    'pmid-29605997',
    'pmid-12851303', 'pmid-14963471', 'src-pmc6819021', 'doi-jwh-2021-0191-4e3a7d',
    'src-vyleesi-bremelanotide-injection-prescribing-information-2019',
    'src-fda-approves-new-treatment-hypoactive-sexual-2019', 'pmid-35170192',
    'src-palatin-announces-mc4r-agonist-bremelanotide-co-2025',
  ],
  melanotan: [
    'pmid-18088090',
    'pmid-8637402', 'pmid-9679884', 'pmid-19224885', 'pmid-19174439', 'pmid-19380666',
    'pmid-21564053', 'pmid-23121206', 'pmid-23648958', 'pmid-24355990', 'pmid-24771717',
    'pmid-28266027', 'pmid-31953620', 'pmid-33460908', 'pmid-34464955',
    'src-melanotan-ii-tanning-peptide-products-found-2026',
    'src-tan-jab-is-unlicensed-medicine-may-2008',
    'src-warning-letter-melanopharmacy-com-ref-610314-2020',
  ],
};

export type LigandCollection = keyof typeof members | 'setmelanotide';
export const ligandNames: Record<LigandCollection, string> = {
  'alpha-msh': 'α-MSH', 'beta-msh': 'β-MSH', 'gamma-msh': 'γ-MSH',
  pomc: 'POMC (precursor)', acth: 'ACTH', asip: 'ASIP', agrp: 'AgRP', afamelanotide: 'Afamelanotide',
  bremelanotide: 'Bremelanotide', melanotan: 'Melanotan', setmelanotide: 'Setmelanotide',
};

export const ligandCollections = Object.keys(ligandNames) as LigandCollection[];

export function inLigandCollection(r: ReferenceRecord, id: LigandCollection) {
  // Keep the original setmelanotide collection and compound filter equivalent.
  return id === 'setmelanotide' ? !!r.compounds?.includes(id) : members[id]?.includes(r.key) ?? false;
}

export const ligandsFor = (r: ReferenceRecord) => ligandCollections.filter(id => inLigandCollection(r, id));
export { members as selectedLigandRecords };
