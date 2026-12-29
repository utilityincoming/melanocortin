import type { APIRoute } from 'astro';
import { fingerprints, positions } from '../../data/contact-fingerprints';
import { structureCsv } from '../../lib/structure-csv';

export const GET: APIRoute = () => {
  const rows = fingerprints.flatMap(({model,peer,cells})=>cells.map((cell,index)=>({
    pdb_id:model.pdb, receptor:model.id, ligand:model.ligand,
    mc4r_reference:positions[index], receptor_residue:cell.label,
    within_4_angstrom:Boolean(cell.partner), nearest_peptide_residue:cell.partner ?? null,
    distance_angstrom:cell.distance?.toFixed(2) ?? null, pdb_url:model.record,
    comparison_pdb:peer.pdb, comparison_url:'https://melanocortin.com'+cell.href,
  })));
  return new Response(structureCsv(rows),{headers:{'Content-Type':'text/csv; charset=utf-8'}});
};
