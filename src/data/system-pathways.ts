import { ligands, type ReceptorId } from './ligands';

// A representative agonist and a receptor phenotype for each branch.
// Receptor loss alone does not establish which ligand drives a phenotype.
const branches = [
  { peptide: 'acth', targets: [
    { receptor: 'MC2R', label: 'Cortisol' },
  ] },
  { peptide: 'g-msh', targets: [
    { receptor: 'MC3R', label: 'Salt balance' },
  ] },
  { peptide: 'a-msh', targets: [
    { receptor: 'MC1R', label: 'Pigmentation' },
    { receptor: 'MC4R', label: 'Appetite' },
    { receptor: 'MC5R', label: 'Secretion' },
  ] },
] satisfies { peptide: string; targets: { receptor: ReceptorId; label: string }[] }[];

export const pathways = branches.flatMap(({ peptide, targets }) => {
  const ligand = ligands.find(l => l.id === peptide);
  if (!ligand) throw new Error('Missing ligand ' + peptide);
  return targets.map(({ receptor, label }, i) => {
    if (ligand.actions[receptor] !== 'agonist') throw new Error('Check ' + peptide + ' at ' + receptor);
    const slug = receptor.toLowerCase();
    return {
      ligand, receptor, label, slug, id: 'path-' + slug,
      groupSize: i === 0 ? targets.length : 0,
    };
  });
});
