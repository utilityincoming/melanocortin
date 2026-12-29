import {writeFile} from 'node:fs/promises';
const ids=["7F4H","7F4I","9K3P","9K3L","9ZJE","8KIG","8W8W","8W8X","8W8Y","9K3F","21LT","40BF","40BG","7AUE","7F58","7PIV","8QJ2","8WKY","8WKZ","9K3K","8IOD","9K3H"];
for(const id of ids) {
 try{
 const data=await (await fetch('https://data.rcsb.org/rest/v1/core/entry/'+id)).json();
 const c=data.rcsb_primary_citation;
 const a=data.rcsb_accession_info;
 const meta={revision:a.revision_date.slice(0,10),version:a.major_revision+'.'+a.minor_revision,released:a.initial_release_date.slice(0,10),method:data.exptl[0].method,resolution:data.rcsb_entry_info.resolution_combined[0],pmid:c?.pdbx_database_id_PubMed?String(c.pdbx_database_id_PubMed):null,author:c?.rcsb_authors?.[0],year:c?.year,title:data.struct.title};
 console.log('META',id,JSON.stringify(meta));
 const res=await fetch('https://files.rcsb.org/download/'+id+'.pdb');
 const s=await res.text();
 console.log('MAP',id,JSON.stringify([res.status,s.split('\n').filter(l=>/^DBREF |^HET   |^SEQRES   1 /.test(l)&&!l.includes('HOH')).map(l=>l.replace(/ +/g,' ').slice(0,75)).slice(0,24)]));
 }catch(e){console.log('ERROR',id,e.message)}
}
