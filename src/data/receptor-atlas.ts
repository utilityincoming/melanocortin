import type { ReceptorId } from './receptors';

// Representative Gs complexes. Resolution is the deposited map resolution in Å
// from each RCSB entry, checked 2026-12-28. Evidence links are independent studies.
type AtlasEntry = {
  pdb: string;
  resolution: string;
  ligand: string;
  ligandPath: string;
  evidence: string;
  question: string;
  destination: string;
};

const entries: Record<ReceptorId, AtlasEntry> = {
  MC1R: {
    pdb: '7F4D', resolution: '3.00', ligand: 'α-MSH', ligandPath: '/alpha-msh#alpha-sequence',
    evidence: 'Human trials', question: 'Pain-free sunlight exposure with afamelanotide',
    destination: '/afamelanotide#sunlight-hours',
  },
  MC2R: {
    pdb: '8GY7', resolution: '3.30', ligand: 'ACTH', ligandPath: '/acth#acth-sequences',
    evidence: 'Clinical testing', question: 'Cortisol response to cosyntropin',
    destination: '/acth#adrenal-testing',
  },
  MC3R: {
    pdb: '8IOC', resolution: '2.86', ligand: 'γ-MSH', ligandPath: '/gamma-msh#gamma-forms',
    evidence: 'Human genetics', question: 'Growth and timing of puberty',
    destination: '/receptors/mc3r#section-how-does-mc3r-time-growth-and-puberty',
  },
  MC4R: {
    pdb: '7PIU', resolution: '2.58', ligand: 'Setmelanotide', ligandPath: '/setmelanotide',
    evidence: 'Human trial', question: 'BMI change in acquired hypothalamic obesity',
    destination: '/setmelanotide#transcend-results',
  },
  MC5R: {
    pdb: '8INR', resolution: '2.73', ligand: 'α-MSH', ligandPath: '/alpha-msh#alpha-sequence',
    evidence: 'Mouse knockout', question: 'Sebaceous lipids and water repellency',
    destination: '/receptors/mc5r#section-what-does-mc5r-do-in-sebaceous-glands',
  },
};

export function atlasEntry(id: ReceptorId) {
  const entry = entries[id];
  return {
    ...entry,
    record: 'https://www.rcsb.org/structure/' + entry.pdb,
    viewer: 'https://www.rcsb.org/3d-view/' + entry.pdb,
  };
}
