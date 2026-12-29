import { comparisonModels, occupancyPairs } from './structure-evidence';
import { receptorFit } from '../lib/receptor-fit.mjs';

type Site = { label:string; partner?:string; distance?:number };
export const peptideFit: {
  count:number; rms:number[]; rows:Site[][];
  view:{byId:Record<string,unknown>};
} = receptorFit(comparisonModels.map(r=>r.pdb));

const reference = comparisonModels.findIndex(r=>r.pdb==='7PIU');
export const positions = peptideFit.rows.map(row=>row[reference].label);
export const fingerprints = comparisonModels.map((model,i)=>{
  // Prefer a same-receptor peptide comparison. MC2R and MC5R each have
  // only one bound model, so their viewer companion is unliganded.
  const pair = occupancyPairs.find(p=>p.bound.id===model.id)!;
  const peer = model.pdb!==pair.bound.pdb ? pair.bound :
    comparisonModels.find(r=>r.id===model.id && r.pdb!==model.pdb) ?? pair.apo;
  const cells = peptideFit.rows.map((row,j)=>{
    const site = positions[j].replace(' ','').toLowerCase();
    const { label, partner, distance } = row[i];
    const href = '/structures?pair='+model.key+','+peer.key+'&site='+site+'#structure-explorer';
    return { label, partner, distance, href };
  });
  return { model, peer, cells, count:cells.filter(c=>c.partner).length };
}).sort((a,b)=>a.model.id.localeCompare(b.model.id));
