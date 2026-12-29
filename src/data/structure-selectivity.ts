import { evidence } from './structure-evidence';
import { fingerprints } from './contact-fingerprints';
import { bindingRows, concentration, evidenceLabel, measurementLabel, receptorSpecies, panelLabels, panelAssays } from './binding';
import { buildLigands } from './selectivity';
import { receptorIds } from './ligands';

// Join only exact curated compound identities. A missing matrix row is
// independent of structural coverage (in particular β-MSH and SHU9119).
const identities = [
  ['a-msh','α-MSH'], ['afamelanotide','Afamelanotide'], ['setmelanotide','Setmelanotide'],
  ['bremelanotide','Bremelanotide'], ['acth','ACTH'], ['b-msh','β-MSH'],
  ['g-msh','γ-MSH'], ['shu9119','SHU9119'],
] as const;
const profiles = buildLigands();

export const comparisons = identities.map(([id,name])=>{
  const assay = bindingRows.find(r=>r.id===id);
  const profile = profiles.find(r=>r.id===id);
  const models = fingerprints.filter(r=>r.model.ligand===name);
  if (!models.length || (assay && assay.name!==name)) throw Error('Review structural identity for '+id);
  // buildLigands gates comparisons on a single documented human Ki panel
  // with point measurements. Never infer comparability from a shared PMID.
  const panel = profile?.window && assay ? Object.values(assay.cells)[0]?.panel : undefined;
  const rows = receptorIds.map(rid=>{
    const cell = assay?.cells[rid];
    const structures = models.filter(r=>r.model.id===rid);
    return {
      rid, structures,
      records:evidence.filter(r=>r.id===rid && r.ligand===name),
      value:cell ? measurementLabel(cell)+' '+concentration(cell) : null,
      species:cell ? receptorSpecies(cell) : null,
      evidence:cell ? evidenceLabel(cell) : null,
      record:cell ? '/binding-matrix#cell-'+id+'-'+rid : null,
      ki:panel && cell?.panel===panel ? cell.nM : undefined,
    };
  });
  return {
    id,name,rows,href:models[0].model.ligandPath,
    panel:panel ? panelLabels[panel] : null,
    context:panel ? panelAssays[panel] : profile?.limitation || 'No measurement for this ligand in the binding matrix.',
    profile:profile ? '/selectivity/'+id : null,
  };
});

if (comparisons.flatMap(group=>group.rows.flatMap(row=>row.structures)).length!==fingerprints.length)
  throw Error('Every fingerprint needs one selectivity profile');

// Atlas coverage includes entries without a local 3D trace. Keep the assay
// source independent of the structure paper, even when the two coincide.
export const bindingLinks = comparisons.flatMap(group=>group.rows.flatMap(row=>{
  if (!row.record || !row.records.length) return [];
  const records = row.records.map(record=>{
    const trace = row.structures.find(s=>s.model.pdb===record.pdb);
    return {
      ...record,
      atlas:'/structures?q='+record.pdb+'#receptor-structures',
      compare:trace ? '/structures?pair='+trace.model.key+','+trace.peer.key+'#structure-explorer' : null,
      peer:trace?.peer.pdb,
    };
  });
  return [{
    ligand:group.id, rid:row.rid, href:row.record, value:row.value, species:row.species, records,
  }];
}));
