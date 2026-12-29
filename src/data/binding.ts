// Quantitative binding/potency matrix for the melanocortin receptors.
//
// Checked against the IUPHAR/BPS Guide to PHARMACOLOGY interactions export
// v2026.3.1 and the primary literature where indicated. p = −log10(molar value).
// Species means receptor species. Blank cells have no measurement in this matrix.
import type { Ligand, ReceptorId } from './ligands';

export type Param = 'pKi' | 'pKd' | 'pIC50';
export type ReceptorSpecies = 'human' | 'mouse' | 'rat' | 'mixed' | 'uncertain';
export const speciesMarker: Record<ReceptorSpecies, string> = {
  human: '', mouse: 'ᵐ', rat: 'ʳ', mixed: '*', uncertain: '?',
};
export const speciesKey = 'Unmarked values are for human receptors. Symbols indicate mouse (ᵐ) or unresolved (?) species.';
export type BindAction = 'agonist' | 'antagonist' | 'unclassified';

export interface Cell {
  p: number; // representative value (midpoint of any range); drives size + color
  display: string; // e.g. "8.4" or "7.4–8.0"
  param: Param;
  action: BindAction;
  species?: ReceptorSpecies; // omitted = human in the cited record
  pmid: number;
  otherPmids?: number[]; // additional sources listed for the same curated record
  nM?: number; // concentration as reported in the linked source
  lowerLimit?: boolean; // original concentration is reported as greater than this limit
  panel?: keyof typeof panelLabels; // comparable human Ki assay panels only
  note?: string;
  competition?: boolean; // IC50 of radioligand displacement where identified
  chemblActivity?: number; // secondary cross-check of a reported measurement
  secondaryReport?: boolean; // numerical result quoted by another paper
  apparent?: boolean; // apparent inhibition constant
  verifiedPrimary?: boolean; // measurement verified in the primary report

}

export interface BindingRow {
  id: string;
  name: string;
  kind: Ligand['kind'];
  role: string; // short descriptor for the row
  href?: string;
  cells: Partial<Record<ReceptorId, Cell>>;
}

const A = 'agonist' as const;
const X = 'antagonist' as const;

// Durek et al., Table 1, BreMT. Only MC1R, MC3R and MC4R have a reported pKᵢ.
function bremelanotideBinding(param: 'pKi' | 'pIC50', p: number, error: number, chemblActivity: number): Cell {
  const competition = param === 'pIC50';
  const endpoint = competition ? 'pIC₅₀' : 'pKᵢ';
  return { p, display: p.toFixed(2), param, action: A, pmid: 29605997,
    chemblActivity, verifiedPrimary: true, competition,
    note: `BreMT, Table 1. Competition with 100 pM labeled NDP-α-MSH. Mean ${endpoint} ${p} ± ${error.toFixed(2)} (SE, at least three experiments).` +
      (competition ? ' The authors did not calculate Kᵢ for MC5R.' : '') };
}

// Preserve the evidence trail for a withdrawn estimate without creating a sortable value.
export function missingAttributes(id: string, rid: ReceptorId) {
  if (id !== 'asip' || rid !== 'MC5R') return {};
  return {
    'data-note': 'No verified mouse MC5R Kᴅ. Yang et al. reported inhibition at human MC5R, a different species and endpoint.',
    'data-sources': 'https://pubmed.ncbi.nlm.nih.gov/9454589/ https://pubmed.ncbi.nlm.nih.gov/9058374/',
  };
}

// Møller et al., Table 1. Calculate ratios from the reported means before rounding.
function alphaMshKi(nM: number, sem: number, experiments: number): Cell {
  const p = 9 - Math.log10(nM);
  return { p, display: p.toFixed(2), nM, param: 'pKi', action: A, pmid: 26459134,
    panel: 'moller-2015', verifiedPrimary: true,
    note: `Mean Kᵢ ± SEM: ${nM} ± ${sem} nM (${experiments} independent experiments).` };
}

function afamelanotideKi(nM: number): Cell {
  const p = 9 - Math.log10(nM);
  return { p, display: p.toFixed(2), nM, param: 'pKi', action: A, pmid: 35665216,
    panel: 'suzuki-2022', verifiedPrimary: true };
}

function mtIICompetition(nM: number, error: number): Cell {
  const p = 9 - Math.log10(nM);
  return { p, display: p.toFixed(2), nM, param: 'pIC50', action: A, pmid: 18088090,
    competition: true, verifiedPrimary: true,
    note: `MT-II displacement of labeled NDP-α-MSH in HEK293 cells expressing human receptors (Table 2). IC₅₀: ${nM} ± ${error} nM.` };
}

// Yeo Table 1, human columns, ref. 199 and footnote c. Yuan & Tao Table 2
// identifies the endpoint. Yang's abstract specifies the tracer, not the IC₅₀s.
function agrpDisplacement(nM: number, action: BindAction): Cell {
  const p = 9 - Math.log10(nM);
  return {
    p, display: p.toFixed(2), param: 'pIC50', action, nM, competition: true,
    pmid: 33684608, otherPmids: [36291616, 9892020], secondaryReport: true,
    note: 'Displacement of labeled human AgRP(87–132). Yeo Table 1, footnote c, and Yuan and Tao Table 2 cite Yang. The unlabeled competitor is unresolved. The IC₅₀ comes from the reviews.',
  };
}

export const bindingRows: BindingRow[] = [
  {
    id: 'a-msh', name: 'α-MSH', kind: 'endogenous', role: 'broad agonist', href: '/alpha-msh',
    cells: {
      MC1R: alphaMshKi(1.5, 0.4, 18),
      MC3R: alphaMshKi(46, 5, 9),
      MC4R: alphaMshKi(10.16, 3.4, 3),
      MC5R: alphaMshKi(150, 30, 7),
    },
  },
  {
    id: 'g-msh', name: 'γ-MSH', kind: 'endogenous', role: 'MC3R-preferring', href: '/gamma-msh',
    cells: {
      MC3R: { p: 7.04, display: '7.04', param: 'pIC50', action: A, pmid: 37524700,
        competition: true, verifiedPrimary: true,
        note: 'Feng et al., Supplementary Table S6. Whole-cell competition with labeled NDP-MSH at wild-type human MC3R in HEK293 cells. Mean pIC₅₀ 7.04 ± 0.07 (SEM).' },
    },
  },
  {
    id: 'acth', name: 'ACTH', kind: 'endogenous', role: 'physiological MC2R agonist', href: '/acth',
    cells: {
      MC1R: { p: 9 - Math.log10(2.5), display: '8.60', param: 'pKi', action: A, nM: 2.5,
        pmid: 33684608, otherPmids: [36291616, 7774675], secondaryReport: true,
        note: 'ACTH(1–39). Blocking peptide breakdown with phosphoramidon reduced apparent affinity at MC1R. The reviews give the numerical Kᵢ.' },
      MC2R: { p: 9 - Math.log10(0.84), display: '9.08', param: 'pKd', action: A, species: 'mouse', pmid: 8754753, nM: 0.84, verifiedPrimary: true, note: 'Full-length ACTH(1–39), radioligand displacement and Scatchard analysis in HeLa cells expressing mouse MC2R.' },
      MC3R: { p: 9 - Math.log10(86.9), display: '7.06', param: 'pKi', action: A, nM: 86.9,
        pmid: 33684608, otherPmids: [36291616, 7774675], secondaryReport: true,
        note: 'ACTH(1–39) in the human MC3R column of Yeo et al., Table 1. The shorter ACTH(1–24) has a separate entry.' },
      MC4R: { p: 9 - Math.log10(693), display: '6.16', param: 'pKi', action: A, nM: 693,
        pmid: 33684608, otherPmids: [36291616, 8884876], secondaryReport: true,
        note: 'ACTH(1–39) competed with labeled NDP-MSH in COS cells. The Kᴅ of 3.84 nM is for the tracer. The reviews report ACTH Kᵢ of 693 nM.' },
      MC5R: { p: 5.0, display: '<5.0', param: 'pKi', action: A, pmid: 7774675,
        otherPmids: [33684608, 36291616], lowerLimit: true,
        note: 'ACTH(1–39). The curated Kᵢ is above 10 µM. Two reviews list 17 µM for the Schiöth data. The matrix retains the curated limit.' },
    },
  },
  {
    id: 'afamelanotide', name: 'Afamelanotide', kind: 'approved', role: 'MC1R first in this panel', href: '/afamelanotide',
    cells: {
      MC1R: afamelanotideKi(0.028),
      MC3R: afamelanotideKi(0.17),
      MC4R: afamelanotideKi(0.20),
      MC5R: afamelanotideKi(0.21),
    },
  },
  {
    id: 'melanotan-2', name: 'Melanotan II', kind: 'unapproved', role: 'broad agonist', href: '/melanotan',
    cells: {
      MC1R: mtIICompetition(0.2, 0.01),
      MC3R: mtIICompetition(1.25, 0.2),
      MC4R: mtIICompetition(1.07, 0.3),
      MC5R: mtIICompetition(7.47, 0.23),
    },
  },
  {
    id: 'bremelanotide', name: 'Bremelanotide', kind: 'approved', role: 'MC5R measured as IC₅₀', href: '/bremelanotide',
    cells: {
      MC1R: bremelanotideBinding('pKi', 8.72, 0.07, 18227612),
      MC3R: bremelanotideBinding('pKi', 6.72, 0.04, 18227903),
      MC4R: bremelanotideBinding('pKi', 7.61, 0.10, 18227651),
      MC5R: bremelanotideBinding('pIC50', 6.71, 0.03, 18227672),
    },
  },
  {
    id: 'setmelanotide', name: 'Setmelanotide', kind: 'approved', role: 'MC4R drug, broad binder', href: '/setmelanotide',
    cells: {
      MC1R: { p: 9 - Math.log10(3.9), display: '8.41', param: 'pKi', action: A, pmid: 19646498, nM: 3.9, panel: 'kumar-2009', verifiedPrimary: true },
      MC3R: { p: 9 - Math.log10(10), display: '8.00', param: 'pKi', action: A, pmid: 19646498, nM: 10, panel: 'kumar-2009', verifiedPrimary: true },
      MC4R: { p: 9 - Math.log10(2.1), display: '8.68', param: 'pKi', action: A, pmid: 19646498, nM: 2.1, panel: 'kumar-2009', verifiedPrimary: true },
      MC5R: { p: 9 - Math.log10(430), display: '6.37', param: 'pKi', action: A, pmid: 19646498, nM: 430, panel: 'kumar-2009', verifiedPrimary: true },
    },
  },
  {
    id: 'agrp', name: 'AgRP', kind: 'endogenous', role: 'blocks MC3R/MC4R', href: '/agrp',
    cells: {
      MC3R: agrpDisplacement(11.2, X),
      MC4R: { p: 9 - Math.log10(12), display: '7.92', param: 'pIC50', action: X, pmid: 33470098,
        nM: 12, competition: true, verifiedPrimary: true,
        note: 'Ericson et al., Table 1. Human AgRP(86–132) displaced labeled AgRP at human MC4R in HEK293 cells. IC₅₀ 12 ± 1 nM (SEM).' },
      MC5R: agrpDisplacement(25.6, 'unclassified'),
    },
  },
  {
    id: 'asip', name: 'Agouti (ASIP)', kind: 'endogenous', role: 'the pigment brake', href: '/asip',
    cells: {
      MC1R: { p: 9 - Math.log10(1.9), display: '8.72', param: 'pKi', action: X, species: 'mouse',
        nM: 1.9, pmid: 7544613, verifiedPrimary: true,
        note: 'Blanchard et al., abstract. Competitive inhibition of radiolabeled melanocortin binding in mouse B16F10 melanoma cells. The 0.9 nM estimate describes inhibition of receptor activation.' },
      MC3R: { p: 9 - Math.log10(190), display: '6.72', param: 'pKi', action: 'unclassified', species: 'uncertain',
        nM: 190, pmid: 9047307, apparent: true, verifiedPrimary: true,
        note: 'Mouse agouti protein, apparent Kᵢ 190 ± 74 nM. The abstract does not specify receptor species or the type of uncertainty.' },
      MC4R: { p: 9 - Math.log10(54), display: '7.27', param: 'pKi', action: X, species: 'uncertain',
        nM: 54, pmid: 9047307, apparent: true, verifiedPrimary: true,
        note: 'Mouse agouti protein, apparent Kᵢ 54 ± 18 nM. The abstract does not specify receptor species or the type of uncertainty.' },
    },
  },
];

// Approximate molar affinity from a −log molar value: nM = 10^(9 − p).
// Two significant figures, but plain decimals rather than exponential notation
// for the 100–1000 range (so e.g. 316 nM reads "316 nM", not "3.2e+2 nM").
export function toNanomolar(p: number): string {
  const nM = Math.pow(10, 9 - p);
  if (nM >= 1000) {
    const uM = nM / 1000;
    return `${uM >= 100 ? Math.round(uM) : Number(uM.toPrecision(2))} µM`;
  }
  if (nM >= 100) return `${Math.round(nM)} nM`;
  return `${nM.toPrecision(2)} nM`;
}

const ligandIds: Record<string, number> = {
  'a-msh': 1320, 'g-msh': 1333, acth: 3633, afamelanotide: 1324, 'melanotan-2': 1323,
  bremelanotide: 10408, setmelanotide: 9272, agrp: 1335, asip: 1329,
};

export const bindingExport = 'https://www.guidetopharmacology.org/DATA/interactions.csv';
export const ligandEvidenceUrl = (id: string) =>
  `https://www.guidetopharmacology.org/GRAC/LigandDisplayForward?ligandId=${ligandIds[id]}`;

export const panelLabels = {
  'kumar-2009': 'Kumar · 2009',
  'suzuki-2022': 'Suzuki · 2022',
  'moller-2015': 'Møller · 2015',
};
export const panelAssays: Record<keyof typeof panelLabels, string> = {
  'suzuki-2022': 'Afamelanotide (NDP-α-MSH) competed with radiolabeled NDP-α-MSH at recombinant human receptors (Table 1).',
  'moller-2015': 'Competition with labeled NDP-α-MSH in BHK570 membranes expressing human receptors, with receptor-specific buffers (Table 1).',
  'kumar-2009': 'Radioligand binding in CHO-K1 cells expressing human receptors (Table 1).',
};

export const activityUrl = (id: number) => `https://www.ebi.ac.uk/chembl/api/data/activity/${id}.json`;
export const assayNote = (cell: Cell) => [cell.panel && panelAssays[cell.panel], cell.note,
  cell.action === 'unclassified' && 'Binding was measured. These data alone cannot establish functional antagonism.'].filter(Boolean).join(' ') || undefined;
export const measurementType = (cell: Cell) => cell.apparent ? 'Apparent inhibition constant' : cell.param !== 'pIC50' ? 'Binding affinity' :
  cell.competition ? 'Binding inhibition' : 'IC₅₀ assay not specified';
export const receptorSpecies = (cell: Cell) => ({
  human: 'Human receptor', mouse: 'Mouse receptor', rat: 'Rat receptor',
  mixed: 'Mixed receptor species', uncertain: 'Receptor species unresolved',
})[cell.species ?? 'human'];
export const measurementLabel = (cell: Cell) => ({
  pKi: cell.apparent ? 'Apparent Kᵢ' : 'Kᵢ', pKd: 'Kᴅ', pIC50: 'IC₅₀',
})[cell.param];

export function concentration(cell: Cell): string {
  if (cell.nM !== undefined) return `${cell.nM} nM`;
  if (cell.lowerLimit) return `> ${toNanomolar(cell.p)}`;
  if (cell.display.includes('–')) {
    return cell.display.split('–').reverse().map(p => toNanomolar(Number(p))).join(' to ');
  }
  return `≈ ${toNanomolar(cell.p)}`;
}

// References identified by the primary report or listed on the curated record.
export const bindingRefs: Record<number, string> = {
  37524700: "Feng W et al. Structural insights into ligand recognition and subtype selectivity of the human melanocortin-3 and melanocortin-5 receptors. Cell Discov (2023).",
  12007532: "MacNeil DJ et al. The role of melanocortins in body weight regulation: opportunities for the treatment of obesity. Eur J Pharmacol (2002). Review.",
  3286233: "Smith AI et al. Proopiomelanocortin processing in the pituitary, central nervous system, and peripheral tissues. Endocr Rev (1988). Review.",
  11101306: "Yang YK et al. Molecular determinants of ligand binding to the human melanocortin-4 receptor. Biochemistry (2000).",
  6777774: "Sawyer TK et al. 4-Norleucine, 7-D-phenylalanine-alpha-melanocyte-stimulating hormone: a highly potent alpha-melanotropin with ultralong biological activity. Proc Natl Acad Sci U S A (1980).",
  10358030: "Oosterom J et al. Conformation of the core sequence in melanocortin peptides directs selectivity for the melanocortin MC3 and MC4 receptors. J Biol Chem (1999).",
  10493100: "Adan RA et al. Characterization of melanocortin receptor ligands on cloned brain melanocortin receptors and on grooming behavior in the rat. Eur J Pharmacol (1999).",
  15466451: "Ling MK et al. The melanocortin receptor subtypes in chicken have high preference to ACTH-derived peptides. Br J Pharmacol (2004).",
  9390008: "Schiöth HB et al. The melanocortin 1, 3, 4 or 5 receptors do not have a binding epitope for ACTH beyond the sequence of alpha-MSH. J Endocrinol (1997).",
  7774675: "Schiöth HB et al. Characterisation of melanocortin receptor subtypes by radioligand binding analysis. Eur J Pharmacol (1995).",
  8754753: "Kapas S et al. Agonist and receptor binding properties of adrenocorticotropin peptides using the cloned mouse adrenocorticotropin receptor expressed in a stably transfected HeLa cell line. Endocrinology (1996).",
  8884876: "Schiöth HB et al. Characterisation of the melanocortin 4 receptor by radioligand binding. Pharmacol Toxicol (1996).",
  19646498: "Kumar KG et al. Analysis of the therapeutic functions of novel melanocortin receptor agonists in MC3R- and MC4R-deficient C57BL/6J mice. Peptides (2009).",
  29605997: "Durek T et al. Development of Novel Melanocortin Receptor Agonists Based on the Cyclic Peptide Framework of Sunflower Trypsin Inhibitor-1. J Med Chem (2018).",
  22335602: "Conde-Frieboes K et al. Identification and in vivo and in vitro characterization of long acting and melanocortin 4 receptor (MC4-R) selective α-melanocyte-stimulating hormone (α-MSH) analogues. J Med Chem (2012).",
  2535874: "Al-Obeidi F et al. Design of potent linear alpha-melanotropin 4-10 analogues modified in positions 5 and 10. J Med Chem (1989).",
  9819197: "Rosenfeld RD et al. Biochemical, biophysical, and pharmacological characterization of bacterially expressed human agouti-related protein. Biochemistry (1998).",
  9299416: "Fong TM et al. ART (protein product of agouti-related transcript) as an antagonist of MC-3 and MC-4 receptors. Biochem Biophys Res Commun (1997).",
  31100979: "Sharma S et al. Current Mechanistic and Pharmacodynamic Understanding of Melanocortin-4 Receptor Activation. Molecules (2019).",
  26459134: "Møller CL et al. Melanocortin agonists stimulate lipolysis in human adipose tissue explants but not in adipocytes. BMC Res Notes (2015).",
  35665216: "Suzuki T et al. Melanogenic effect of dersimelagon (MT-7117), a novel oral melanocortin 1 receptor agonist. Skin Health Dis (2022).",
  18088090: "Mayorov AV et al. Structure-activity relationships of cyclic lactam analogues of alpha-melanocyte-stimulating hormone (alpha-MSH) targeting the human melanocortin-3 receptor. J Med Chem (2008).",
  33684608: "Yeo GSH et al. The melanocortin pathway and energy homeostasis: From discovery to obesity therapy. Mol Metab (2021).",
  36291616: "Yuan XC, Tao YX. Ligands for Melanocortin Receptors: Beyond Melanocyte-Stimulating Hormones and Adrenocorticotropin. Biomolecules (2022).",
  33470098: "Ericson MD et al. Discovery of Molecular Interactions of the Human Melanocortin-4 Receptor (hMC4R) Asp189 (D189) Amino Acid with the Endogenous G-Protein-Coupled Receptor (GPCR) Antagonist Agouti-Related Protein (AGRP) Provides Insights to AGRP's Inverse Agonist Pharmacology at the hMC4R. ACS Chem Neurosci (2021).",
  31845801: "Koerperich ZM et al. Incorporation of Agouti-Related Protein (AgRP) Human Single Nucleotide Polymorphisms (SNPs) in the AgRP-Derived Macrocyclic Scaffold c[Pro-Arg-Phe-Phe-Asn-Ala-Phe-dPro] Decreases Melanocortin-4 Receptor Antagonist Potency and Results in the Discovery of Melanocortin-5 Receptor Antagonists. J Med Chem (2020).",
  9892020: "Yang YK et al. Characterization of Agouti-related protein binding to melanocortin receptors. Mol Endocrinol (1999).",
  7935841: "Lu D et al. Agouti protein is an antagonist of the melanocyte-stimulating-hormone receptor. Nature (1994).",
  9047307: "Kiefer LL et al. Mutations in the carboxyl terminus of the agouti protein decrease agouti inhibition of ligand binding to the melanocortin receptors. Biochemistry (1997).",
  7544613: "Blanchard SG et al. Agouti antagonism of melanocortin binding and action in the B16F10 murine melanoma cell line. Biochemistry (1995).",
  23790489: "Nix MA et al. Molecular and functional analysis of human β-defensin 3 action at melanocortin receptors. Chem Biol (2013).",
  9454589: "Kiefer LL et al. Melanocortin receptor binding determinants in the agouti protein. Biochemistry (1998).",
};

export const valueForm = (c: Cell) => c.lowerLimit ? 'limit' : c.display.includes('–') ? 'range' : 'point';
export const provenance = (c: Cell) => c.verifiedPrimary ? 'primary' : c.secondaryReport ? 'secondary' : 'curated';
export function evidenceLabel(cell: Cell) {
  switch (provenance(cell)) {
    case 'primary': return 'Primary measurement';
    case 'secondary': return 'Secondary report';
    case 'curated': return cell.lowerLimit ? 'Curated limit' : 'Curated record';
  }
}
export const sourceIds = (c: Cell) => [c.pmid, ...c.otherPmids ?? []];

// Keep the printed range or inequality alongside the sorting key.
export function recordAttributes(c: Cell) {
  return {
    'data-value': c.p, 'data-limit': c.lowerLimit ? 'yes' : undefined,
    'data-metric': c.param, 'data-display': c.display, 'data-action': c.action,
    'data-species': receptorSpecies(c), 'data-concentration': concentration(c),
    'data-receptor-species': c.species ?? 'human', 'data-provenance': provenance(c),
    'data-form': valueForm(c), 'data-assay': measurementType(c), 'data-note': assayNote(c),
    'data-panel': c.panel, 'data-sources': [
      ...sourceIds(c).map(id => 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/'),
      ...(c.chemblActivity ? [activityUrl(c.chemblActivity)] : []),
    ].join(' '),
  };
}
