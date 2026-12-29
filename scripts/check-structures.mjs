import {accessions,discover,entry,digest,local} from './structure-audit.mjs';
import {coordinates,chainsById} from './structure-source.mjs';
for(const [receptor,accession] of Object.entries(accessions)) {
  try { console.log('SEARCH',receptor,JSON.stringify(await discover(accession))); }
  catch(e){console.log('SCAN_ERROR',receptor,e.message)}
}
for (const id of Object.keys(chainsById)){
  const hash=digest(local(id));
  try {console.log('ENTRY',id,JSON.stringify({...await entry(id),hash}));}
  catch(e){console.log('SCAN_ERROR',id,e.message,hash)}
  try { console.log('MATCH',id,hash===digest(await coordinates(id))); }
  catch(e){console.log('SCAN_ERROR',id,e.message)}
}
