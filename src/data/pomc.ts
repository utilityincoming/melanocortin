// A simplified processing map. PC2 denotes a required step in a branch,
// not evidence that every tissue expressing PC2 secretes the mature peptide.
import type { ReceptorId } from './ligands';

export type Enzyme = 'none' | 'PC1/3' | 'PC2';

export type PomcClass =
  | 'precursor'
  | 'intermediate'
  | 'melanocortin'
  | 'opioid'
  | 'other';

export interface PomcNode {
  id: string;
  /** Display name (may contain unicode, e.g. α-MSH). */
  name: string;
  /** Alternative names / shorthand. */
  aka?: string;
  /** The convertase that cuts this peptide out of its parent. */
  enzyme: Enzyme;
  /** Functional family, used for the color key. */
  nodeClass: PomcClass;
  /** One line shown under the node in the tree. */
  tagline: string;
  /** Paragraph shown in the detail panel. */
  detail: string;
  /** Selected physiological examples, not a complete activity profile. */
  signals?: { receptor: ReceptorId; effect: string; ref: number }[];
  /** Internal page link, when one exists. */
  href?: string;
  children?: PomcNode[];
}

export const CLASS_LABEL: Record<PomcClass, string> = {
  precursor: 'Precursor',
  intermediate: 'Processing intermediate',
  melanocortin: 'Melanocortin',
  opioid: 'Opioid peptide',
  other: 'Other fragment',
};

// The cascade, in N-terminal → C-terminal order of the precursor.
export const POMC_TREE: PomcNode = {
  id: 'pomc',
  name: 'POMC',
  aka: 'pro-opiomelanocortin',
  enzyme: 'none',
  nodeClass: 'precursor',
  tagline: 'Precursor protein',
  detail: 'Proopiomelanocortin is a prohormone. The sequence contains several peptides that cells release through tissue-dependent processing.',
  children: [
    {
      id: 'npp',
      name: 'pro-γ-MSH',
      aka: 'N-terminal peptide of POMC (NPP)',
      enzyme: 'PC1/3',
      nodeClass: 'intermediate',
      tagline: 'N-terminal fragment',
      detail: 'The N-terminal fragment contains the γ-MSH sequence. Further processing can release γ-MSH peptides.',
      children: [
        {
          id: 'g-msh',
          name: 'γ-MSH',
          aka: 'gamma-melanocyte-stimulating hormone',
          enzyme: 'PC2',
          nodeClass: 'melanocortin',
          tagline: 'MC3R signaling',
          detail: 'γ-MSH peptides derive from the N-terminal region of POMC. Their effects on salt balance have been studied in animal models.',
          signals: [{ receptor: 'MC3R', effect: 'Salt-sensitive blood pressure in mice', ref: 4 }],
          href: '/gamma-msh',
        },
      ],
    },
    {
      id: 'jp',
      name: 'Joining peptide',
      aka: 'JP',
      enzyme: 'PC1/3',
      nodeClass: 'other',
      tagline: 'Connecting sequence',
      detail: 'The joining peptide lies between the N-terminal fragment and ACTH in the POMC sequence.',
    },
    {
      id: 'acth',
      name: 'ACTH',
      aka: 'adrenocorticotropic hormone, ACTH(1–39)',
      enzyme: 'PC1/3',
      nodeClass: 'melanocortin',
      tagline: 'Adrenal signaling',
      detail: 'Anterior pituitary corticotrophs release ACTH, a 39-residue peptide. Its first 13 residues form the peptide sequence of α-MSH.',
      signals: [{ receptor: 'MC2R', effect: 'Adrenal cortisol production', ref: 3 }],
      href: '/acth',
      children: [
        {
          id: 'a-msh',
          name: 'α-MSH',
          aka: 'acetyl-ACTH(1–13)-amide',
          enzyme: 'PC2',
          nodeClass: 'melanocortin',
          tagline: 'Pigmentation and appetite',
          detail: 'PC2 cleavage of ACTH produces an intermediate. Trimming, amidation and N-terminal acetylation yield mature α-MSH.',
          signals: [
            { receptor: 'MC1R', effect: 'Pigment production', ref: 3 },
            { receptor: 'MC4R', effect: 'Appetite regulation', ref: 3 },
          ],
          href: '/alpha-msh',
        },
        {
          id: 'clip',
          name: 'CLIP',
          aka: 'corticotropin-like intermediate lobe peptide, ACTH(18–39)',
          enzyme: 'PC2',
          nodeClass: 'other',
          tagline: 'ACTH residues 18–39',
          detail: 'CLIP is the C-terminal fragment of ACTH released during PC2-dependent processing.',
        },
      ],
    },
    {
      id: 'b-lph',
      name: 'β-lipotropin',
      aka: 'β-LPH',
      enzyme: 'PC1/3',
      nodeClass: 'intermediate',
      tagline: 'C-terminal fragment',
      detail: 'β-Lipotropin contains both the γ-lipotropin and β-endorphin sequences. Further cleavage separates them.',
      children: [
        {
          id: 'g-lph',
          name: 'γ-lipotropin',
          aka: 'γ-LPH, β-LPH(1–58)',
          enzyme: 'PC2',
          nodeClass: 'intermediate',
          tagline: 'β-MSH precursor',
          detail: 'γ-Lipotropin is the N-terminal portion of β-lipotropin. It contains the β-MSH sequence.',
          children: [
            {
              id: 'b-msh',
              name: 'β-MSH',
              aka: 'beta-melanocyte-stimulating hormone',
              enzyme: 'PC2',
              nodeClass: 'melanocortin',
              tagline: 'Energy balance',
              detail: 'Further processing of γ-lipotropin can release β-MSH in humans. Common laboratory mice and rats lack the corresponding cleavage site.',
              signals: [{ receptor: 'MC4R', effect: 'Human energy balance', ref: 5 }],
              href: '/beta-msh',
            },
          ],
        },
        {
          id: 'b-endorphin',
          name: 'β-endorphin',
          aka: 'β-LPH(61–91)',
          enzyme: 'PC2',
          nodeClass: 'opioid',
          tagline: 'Opioid signaling',
          detail: 'β-Endorphin derives from the C-terminal portion of β-lipotropin. It acts at opioid receptors, including the μ-opioid receptor, in pathways involved in pain modulation.',
          href: '/glossary#beta-endorphin',
        },
      ],
    },
  ],
};

export interface Tissue {
  id: string;
  label: string;
  short: string;
  /** Which convertases this tissue carries. */
  enzymes: Enzyme[];
  note: string;
}

export const TISSUES: Tissue[] = [
  {
    id: 'anterior',
    label: 'Anterior pituitary',
    short: 'PC1/3 predominates',
    enzymes: ['PC1/3'],
    note: 'Corticotrophs express little PC2. Processing usually stops at ACTH and β-lipotropin. Dashed branches require further processing.',
  },
  {
    id: 'brain-skin',
    label: 'Hypothalamus and skin',
    short: 'PC1/3 + PC2',
    enzymes: ['PC1/3', 'PC2'],
    note: 'Some hypothalamic neurons and skin cells express PC2. The tree shows possible processing steps. The peptides released vary by cell type and species.',
  },
];
