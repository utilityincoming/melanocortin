import { receptors, type ReceptorId } from './receptors';
import { atlasEntry } from './receptor-atlas';

// Keep the original receptor slugs as stable deep links. Additional
// complexes use PDB IDs so one pair can show the same receptor twice.
function complex(id: ReceptorId, pdb: string, ligand: string, ligandPath: string, resolution: string) {
  return {
    id, slug: id.toLowerCase(), key: pdb.toLowerCase(), pdb, ligand, ligandPath, resolution,
    record: 'https://www.rcsb.org/structure/' + pdb,
    viewer: 'https://www.rcsb.org/3d-view/' + pdb,
  };
}

export const structureModels = [
  ...receptors.map(r => ({ ...r, ...atlasEntry(r.id), key: r.slug })),
  complex('MC1R', '7F4F', 'Afamelanotide', '/afamelanotide#binding-pocket', '2.90'),
  complex('MC4R', '7F54', 'Afamelanotide', '/afamelanotide#binding-pocket', '3.00'),
  complex('MC4R', '7F55', 'Bremelanotide', '/bremelanotide#binding-pocket', '3.10'),
  complex('MC4R', '7F53', 'α-MSH', '/alpha-msh#binding-pocket', '3.00'),
  complex('MC4R', '6W25', 'SHU9119', '/shu9119#binding-pocket', '2.75'),
];
