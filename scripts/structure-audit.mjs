import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export const accessions = { MC1R:'Q01726', MC2R:'Q01718', MC3R:'P41968', MC4R:'P32245', MC5R:'P33032' };
const json = path=>JSON.parse(readFileSync(path,'utf8'));
export const digest = value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function local(id) {
  return {
    snapshot: json('public/structures-data/'+id+'.json'),
    calcium: json('src/data/mc4r-calcium.json').find(site=>site.id===id),
    tail: id==='7F53' ? json('src/data/7F53-Gs.json') : undefined,
  };
}

async function request(url) {
  for (let attempt=1; ; attempt++) {
    try {
      const res = await fetch(url,{signal:AbortSignal.timeout(15000)});
      if (!res.ok || res.status===204) throw Error('RCSB HTTP '+res.status);
      return await res.json();
    } catch (error) {
      if (attempt>=3) throw error;
      await new Promise(resolve=>setTimeout(resolve,attempt*1000));
    }
  }
}
export async function entry(id) {
  const data = await request('https://data.rcsb.org/rest/v1/core/entry/'+id);
  const info = data.rcsb_accession_info;
  assert.equal(data.rcsb_id,id);
  const date = info.revision_date.slice(0,10);
  assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
  assert.ok(Number.isInteger(info.major_revision) && Number.isInteger(info.minor_revision));
  assert.ok(Number.isFinite(data.rcsb_entry_info.resolution_combined[0]));
  const pmid = data.rcsb_primary_citation?.pdbx_database_id_PubMed;
  return { revision:date, version:info.major_revision+'.'+info.minor_revision,
    released:info.initial_release_date.slice(0,10), method:data.exptl[0].method,
    resolution:data.rcsb_entry_info.resolution_combined[0],
    pmid:pmid ? String(pmid) : null };
}

export async function discover(accession) {
  const query = {query:{type:'terminal',service:'text',parameters:{
    attribute:'rcsb_polymer_entity_container_identifiers.reference_sequence_identifiers.database_accession',
    operator:'exact_match',value:accession}},return_type:'entry',
    request_options:{return_all_hits:true,results_content_type:['experimental']}};
  const result = await request('https://search.rcsb.org/rcsbsearch/v2/query?json='+encodeURIComponent(JSON.stringify(query)));
  const hits = result.result_set.map(r=>r.identifier).sort();
  assert.ok(hits.every(id=>/^(?:[A-Z0-9]{4}|PDB_[A-Z0-9]{8})$/i.test(id)));
  assert.ok(hits.length>0 && new Set(hits).size===result.total_count,'Incomplete RCSB results');
  return hits;
}

// Report differences without changing the reviewed baseline. A failed lookup
// is an incomplete scan, never a zero-result search or a clean comparison.
export async function monitor(baseline, api) {
  const changes = [], errors = [];
  async function check(label, work) {
    try { await work(); }
    catch (error) { errors.push(label+' — '+error.message); }
  }
  for (const [id,expected] of Object.entries(baseline.entries)) {
    await check(id+' metadata',async()=>{
      const current = await api.entry(id);
      for (const key of ['version','revision','released','method','resolution','pmid']) {
        if (current[key]!==expected[key])
          changes.push(id+' '+key+' changed from '+expected[key]+' to '+current[key]);
      }
    });
    if (expected.hash===null) continue;
    await check(id+' coordinates',async()=>{
      const hash = digest(await api.coordinates(id));
      if (hash!==expected.hash) changes.push(id+' derived coordinates changed. New SHA-256 '+hash);
    });
  }
  for (const [receptor,known] of Object.entries(baseline.discovery)) {
    await check(receptor+' search',async()=>{
      const ids = await api.discover(accessions[receptor]);
      for (const id of ids) if (!known.includes(id))
        changes.push(receptor+' newly indexed candidate https://www.rcsb.org/structure/'+id);
      for (const id of known) if (!ids.includes(id))
        changes.push(receptor+' no longer returned by accession search: '+id);
    });
  }
  return {changes,errors};
}
