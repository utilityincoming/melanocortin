import sharp from 'sharp';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = existsSync('.vercel/output/static/structures/atlas.json') ? '.vercel/output/static' : 'dist';
const read = name=>readFileSync(root+'/structures/'+name,'utf8');
const rows = JSON.parse(read('atlas.json'));
const {entries} = JSON.parse(readFileSync('src/data/structure-provenance.json','utf8'));
assert.deepEqual(rows.map(row=>row.pdb_id).sort(),Object.keys(entries).sort());
const ids = new Set();
const csv = read('atlas.csv').split('\r\n');
assert.equal(csv.pop(),'');
const fields = Object.keys(rows[0]);
assert.equal(csv.shift(),fields.join(','));
assert.equal(csv.length,rows.length);

for (const [index,row] of rows.entries()) {
  const source = entries[row.pdb_id];
  assert.equal(row.pmid,source.pmid);
  assert.equal(row.pdb_version,source.version);
  assert.equal(row.revised,source.revision);
  assert.equal(row.local_3d,source.hash!==null);
  assert.equal(row.derived_snapshot_sha256,source.hash);
  assert.equal(row.trace_url,source.hash ? 'https://melanocortin.com/structures-data/'+row.pdb_id+'.json' : null);
  if (row.pmid) ids.add(row.pmid);
  else for (const key of ['publication_year','paper_doi','paper_url']) assert.equal(row[key],null);
  const expected = fields.map(key=>{
    const value = String(row[key] ?? '');
    assert.doesNotMatch(value,/^\s*[-+=@]/);
    return /[",]/.test(value) ? '"'+value.replaceAll('"','""')+'"' : value;
  });
  assert.equal(csv[index],expected.join(','));
}
const keys = name=>Array.from(read(name).matchAll(/^@\w+\{([^,]+),/gm),m=>m[1]).sort();
assert.deepEqual(keys('atlas.bib'),Object.keys(entries).map(id=>'pdb-'+id).sort());
assert.deepEqual(keys('papers.bib'),[...ids].map(id=>'pmid-'+id).sort());
console.log('Verified atlas CSV, JSON and BibTeX for '+rows.length+' structures and '+ids.size+' papers.');

// The six aligned positions are checked independently against the raw
// nearest-partner assignments, including explicit outside-cutoff rows.
const contacts = read('contacts.csv').trimEnd().split('\r\n');
const columns = contacts.shift().split(',');
const seen = new Set();
let hits = 0;
for (const line of contacts) {
  const parts = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  assert.equal(parts.length,columns.length);
  const cell = Object.fromEntries(columns.map((key,i)=>[key,parts[i].replace(/^"|"$/g,'').replaceAll('""','"')]));
  const {pdb_id:id,mc4r_reference:ref,receptor_residue:label} = cell;
  const source = rows.find(row=>row.pdb_id===id);
  assert.equal(source.complex_type,'Peptide');
  assert.ok(source.local_3d);
  assert.ok(['PHE 51','TRP 258','PHE 261','HIS 264','PRO 272','PHE 284'].includes(ref));
  const trace = JSON.parse(readFileSync('public/structures-data/'+id+'.json','utf8'));
  const point = trace.receptor.find(p=>p[3]===label);
  assert.ok(point,id+' missing '+label);
  assert.equal(cell.nearest_peptide_residue,point[4]??'');
  assert.equal(cell.distance_angstrom,point[5]?.toFixed(2)??'');
  assert.equal(cell.within_4_angstrom,String(Boolean(point[4])));
  assert.equal(new URL(cell.comparison_url).searchParams.get('site'),ref.replace(' ','').toLowerCase());
  assert.ok(rows.some(row=>row.pdb_id===cell.comparison_pdb && row.receptor===source.receptor && row.pdb_id!==id));
  if (point[4]) hits++;
  seen.add(id+'/'+ref);
}
assert.equal(contacts.length,90);
assert.equal(seen.size,90);
assert.equal(hits,59);
console.log('Verified 59 contacts and 31 outside-cutoff comparisons.');

const library = readFileSync(root + '/illustrations/index.html','utf8');
for (const [slug, count, route = 'structures'] of [
  ['receptor-fold',3], ['calcium-binding',5], ['activation-switch',2],
  ['agouti-expression',4,'asip'], ['salt-response',4,'gamma-msh'],
]) {
  const page = readFileSync(root + '/' + route + '/index.html','utf8');
  for (const ext of ['svg','txt']) assert.ok(library.includes('/structures/figures/' + slug + '.' + ext));
  const svg = read('figures/' + slug + '.svg');
  const text = read('figures/' + slug + '.txt');
  assert.ok(page.includes('id="figure-' + slug + '"'));
  for (const ext of ['svg','txt']) assert.ok(page.includes('/structures/figures/' + slug + '.' + ext));
  assert.ok(text.includes('https://melanocortin.com/' + route + '#figure-' + slug));
  const pmids = [...text.matchAll(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\//g)].map(m=>m[1]);
  assert.equal(new Set(pmids).size, count);
  for (const pmid of pmids) {
    if (route === 'structures') assert.ok(rows.some(row=>row.pmid===pmid));
    else assert.ok(page.includes('pmid-' + pmid), 'Missing source ' + pmid);
    assert.ok(svg.includes(pmid));
  }
  assert.equal((svg.match(/<svg\b/g) || []).length, 1);
  assert.match(svg, /<title\b/);
  assert.match(svg, /<desc\b/);
  assert.doesNotMatch(svg, /var\(|@import|<script|<image|<foreignObject|\bhref=|-narrow/);
  const png = await sharp(Buffer.from(svg)).png().toBuffer({resolveWithObject:true});
  assert.equal(png.info.width, route === 'structures' ? 1536 : 1376);
  assert.ok(png.info.height > (route === 'structures' ? 900 : 680));
}
console.log('Verified five standalone vector figures and their reference files.');
