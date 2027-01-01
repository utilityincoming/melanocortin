import { programs } from './programs';
import { CONDITIONS, records } from './conditions';
import { bindingRows } from './binding';

// A profile may cover several programs, including different formulations.
// Keep these joins explicit so a new indication never inherits another's label.
interface Profile {
  name: string;
  alias: string;
  peer: string;
  programs: string[];
  context?: string;
  target?: string;
}

const profiles: Record<string, Profile> = {
  setmelanotide: { name: 'Setmelanotide', alias: 'Imcivree', peer: 'bivamelagon', programs: ['Setmelanotide'] },
  afamelanotide: { name: 'Afamelanotide', alias: 'Scenesse · Melanotan I', peer: 'dersimelagon', programs: ['Afamelanotide', 'Afamelanotide (vitiligo)'] },
  bremelanotide: { name: 'Bremelanotide', alias: 'Vyleesi · PT-141', peer: 'melanotan', programs: ['Bremelanotide', 'Bremelanotide + tirzepatide', 'Bremelanotide (intranasal)'] },
  corticotropin: { name: 'Repository corticotropin', alias: 'Acthar Gel · ACTH', peer: 'atumelnant', programs: ['Repository corticotropin'] },
  dersimelagon: { name: 'Dersimelagon', alias: 'MT-7117', peer: 'afamelanotide', programs: ['Dersimelagon', 'Dersimelagon (immunology)'] },
  atumelnant: { name: 'Atumelnant', alias: 'CRN04894', peer: 'corticotropin', programs: ['Atumelnant (CRN04894)'] },
  'pl-9643': { name: 'PL-9643', alias: 'PL9643', peer: 'pl-8177', programs: ['PL-9643'] },
  bivamelagon: { name: 'Bivamelagon', alias: 'LB54640', peer: 'setmelanotide', programs: ['Bivamelagon (LB54640)'] },
  resomelagon: { name: 'Resomelagon', alias: 'AP1189', peer: 'pl-8177', programs: ['Resomelagon (AP1189)'] },
  'pl-8177': { name: 'PL-8177', alias: 'PL8177', peer: 'pl-9643', programs: ['PL-8177'] },
  tcmcb07: { name: 'Mifomelatide', alias: 'TCMCB07', peer: 'pf-07258669', programs: ['Mifomelatide (TCMCB07)'] },
  'pf-07258669': { name: 'PF-07258669', alias: '', peer: 'tcmcb07', programs: ['PF-07258669'] },
  '710go': { name: '710GO', alias: 'EBMC-710GO', peer: 'setmelanotide', programs: ['Dual MC3R/MC4R agonists (710GO)'] },
  shu9119: { name: 'SHU9119', alias: '', peer: 'tcmcb07', programs: [], context: 'Research ligand', target: 'MC3R and MC4R antagonist · MC1R agonist' },
  melanotan: { name: 'Melanotan II', alias: 'MT-II', peer: 'bremelanotide', programs: [], context: 'Unapproved peptide', target: 'Non-selective melanocortin agonist' },
};

const uses: Record<string, string> = {
  Afamelanotide: 'Erythropoietic protoporphyria (EPP)',
  Setmelanotide: 'Obesity associated with POMC, PCSK1 or LEPR deficiency, Bardet–Biedl syndrome or acquired hypothalamic injury',
  Bremelanotide: 'Acquired, generalized HSDD in premenopausal women',
  'Bremelanotide + tirzepatide': 'Obesity · with tirzepatide',
  'Bremelanotide (intranasal)': 'Erectile dysfunction · intranasal',
  'Repository corticotropin': 'Infantile spasms · acute MS relapses · symptomatic sarcoidosis',
};

export const compounds = Object.entries(profiles).map(([id, profile]) => {
  const href = id === 'corticotropin' ? '/therapeutics#corticotropin' : '/' + id;
  const studies = profile.programs.flatMap(name => {
    const matches = programs.filter(p => p.compound === name);
    if (!matches.length) throw new Error('Missing pipeline record for ' + name);
    return matches.map(p => ({
      stage: p.stage,
      indication: uses[name] ?? p.indication,
      href: p.record,
    }));
  });
  const target = profile.target ?? programs.find(p => p.compound === profile.programs[0])!.receptor;
  const conditions = CONDITIONS.filter(c => records[c.record] === href ||
    (id === 'dersimelagon' && c.href === '/epp') ||
    (id === 'bivamelagon' && c.href === '/hypothalamic-obesity') ||
    (id === 'bremelanotide' && c.href === '/glp1-appetite'));
  const binding = bindingRows.find(row => row.href === href);
  return {
    id, href, studies, target, conditions, name: profile.name, alias: profile.alias, context: profile.context,
    peer: { id: profile.peer, name: profiles[profile.peer].name },
    binding: binding && `/binding-matrix?ligand=${binding.id}#binding-values`,
    sources: id === 'corticotropin' ? '/therapeutics#ref-9' : href + '#sources',
  };
});

export type Compound = typeof compounds[number];
