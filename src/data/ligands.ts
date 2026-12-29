import type { Receptor, ReceptorId } from './receptors';

export type Action = 'agonist' | 'weaker' | 'unclassified' | 'antagonist' | 'inverse' | null;

export interface Ligand {
  id: string;
  name: string;
  kind: 'endogenous' | 'approved' | 'investigational' | 'unapproved';
  note: string;
  actions: Record<ReceptorId, Action>;
  href?: string;
}

export const ACTION_LABEL: Record<Exclude<Action, null>, string> = {
  agonist: 'Agonist',
  weaker: 'Weaker agonist',
  unclassified: 'Binding measured, action unclassified',
  antagonist: 'Antagonist',
  inverse: 'Inverse agonist',
};

// Weaker activity does not establish a reduced maximal response.
export const ligands: Ligand[] = [
  {
    id: 'a-msh',
    name: 'α-MSH',
    kind: 'endogenous',
    note: 'The broad-spectrum melanocortin agonist; the classic pigment and appetite signal.',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/alpha-msh',
  },
  {
    id: 'b-msh',
    name: 'β-MSH',
    kind: 'endogenous',
    note: 'A POMC-derived melanocortin with broad agonist activity.',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/beta-msh',
  },
  {
    id: 'g-msh',
    name: 'γ-MSH',
    kind: 'endogenous',
    note: 'Relatively selective for MC3R; weaker at the other subtypes.',
    actions: { MC1R: 'weaker', MC2R: null, MC3R: 'agonist', MC4R: 'weaker', MC5R: 'weaker' },
    href: '/gamma-msh',
  },
  {
    id: 'acth',
    name: 'ACTH',
    kind: 'endogenous',
    note: 'The only natural agonist of MC2R; also activates the other receptors.',
    actions: { MC1R: 'agonist', MC2R: 'agonist', MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/acth',
  },
  {
    id: 'asip',
    name: 'Agouti (ASIP)',
    kind: 'endogenous',
    note: 'Endogenous antagonist at MC1R (coat color) and MC4R.',
    actions: { MC1R: 'antagonist', MC2R: null, MC3R: 'unclassified', MC4R: 'antagonist', MC5R: null },
    href: '/asip',
  },
  {
    id: 'agrp',
    name: 'AgRP',
    kind: 'endogenous',
    note: 'The hunger peptide; opposes α-MSH at MC3R and MC4R, where it is an inverse agonist.',
    actions: { MC1R: null, MC2R: null, MC3R: 'antagonist', MC4R: 'inverse', MC5R: 'unclassified' },
    href: '/agrp',
  },
  {
    id: 'setmelanotide',
    name: 'Setmelanotide',
    kind: 'approved',
    note: 'MC4R agonist for rare genetic and hypothalamic obesity. It also activates MC1R, which can darken skin.',
    actions: { MC1R: 'weaker', MC2R: null, MC3R: 'weaker', MC4R: 'agonist', MC5R: 'weaker' },
    href: '/therapeutics#setmelanotide',
  },
  {
    id: 'afamelanotide',
    name: 'Afamelanotide',
    kind: 'approved',
    note: 'A superpotent α-MSH analogue used for MC1R-driven pigmentation in erythropoietic protoporphyria.',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/afamelanotide',
  },
  {
    id: 'bremelanotide',
    name: 'Bremelanotide',
    kind: 'approved',
    note: 'Activates several receptors, including MC4R. How it improves hypoactive sexual desire disorder remains unknown.',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/bremelanotide',
  },
  {
    id: 'dersimelagon',
    name: 'Dersimelagon',
    kind: 'investigational',
    note: 'Investigational oral, selective MC1R agonist (MT-7117).',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: null, MC4R: null, MC5R: null },
    href: '/dersimelagon',
  },
  {
    id: 'melanotan-2',
    name: 'Melanotan II',
    kind: 'unapproved',
    note: 'Unapproved gray-market tanning peptide; non-selective across MC1R/MC3R/MC4R/MC5R.',
    actions: { MC1R: 'agonist', MC2R: null, MC3R: 'agonist', MC4R: 'agonist', MC5R: 'agonist' },
    href: '/melanotan',
  },
];

export const KIND_LABEL: Record<Ligand['kind'], string> = {
  endogenous: 'Endogenous',
  approved: 'Approved drug',
  investigational: 'Investigational',
  unapproved: 'Unapproved',
};

export const receptorIds: ReceptorId[] = ['MC1R', 'MC2R', 'MC3R', 'MC4R', 'MC5R'];

// Short tissue tag per receptor for the explorer header/panel.
export const receptorTag: Record<ReceptorId, string> = {
  MC1R: 'skin · pigment',
  MC2R: 'adrenal · cortisol',
  MC3R: 'energy balance',
  MC4R: 'appetite · satiety',
  MC5R: 'exocrine glands',
};

export type { Receptor, ReceptorId };
