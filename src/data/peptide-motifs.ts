import { readFileSync } from 'node:fs';
import { comparisonModels } from './structure-evidence';

type Point = [number, number, number, string, string?, number?];

// Match consecutive author-numbered residues, never a hard-coded offset
// from the N terminus (some structures omit unresolved residues).
export const motifs = comparisonModels.map(entry => {
  const { ligand, receptor }: { ligand: Point[]; receptor: Point[] } =
    JSON.parse(readFileSync('public/structures-data/' + entry.pdb + '.json', 'utf8'));
  const starts = ligand.map((_,i)=>i).filter(i => {
    const labels = ligand.slice(i,i+4).map(p=>p[3].split(' '));
    return /^HIS (PHE|DPN|4J2) ARG TRP$/.test(labels.map(l=>l[0]).join(' ')) &&
      labels.every((l,j)=>Number(l[1]) === Number(labels[0][1])+j);
  });
  if (starts.length !== 1) throw Error('Review peptide core for ' + entry.pdb);
  const core = ligand.slice(starts[0],starts[0]+4).map(p=>({
    label:p[3], count:receptor.filter(r=>r[4]===p[3]).length,
  }));
  return { ...entry, core };
});
export const motifLabels = Object.fromEntries(motifs.map(m=>[m.pdb,m.core.map(p=>p.label)]));
