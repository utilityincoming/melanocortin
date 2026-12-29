import { readFileSync, appendFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { evidence } from '../src/data/structure-evidence.ts';
import { coordinates, chainsById } from './structure-source.mjs';
import { accessions, digest, discover, entry, local, monitor } from './structure-audit.mjs';

const baseline = JSON.parse(readFileSync('src/data/structure-provenance.json','utf8'));
const ids = evidence.map(r=>r.pdb).sort();
assert.deepEqual(Object.keys(baseline.entries).sort(),ids);
assert.deepEqual(Object.keys(chainsById).sort(),ids);
assert.deepEqual(Object.keys(baseline.discovery).sort(),Object.keys(accessions).sort());
assert.deepEqual(readdirSync('public/structures-data').filter(s=>s.endsWith('.json')).sort(),ids.map(id=>id+'.json'));
const calcium = JSON.parse(readFileSync('src/data/mc4r-calcium.json','utf8'));
assert.deepEqual(calcium.map(s=>s.id).sort(),evidence.filter(r=>r.id==='MC4R').map(r=>r.pdb).sort());
for (const { pdb:id, id:receptor, resolution, method, paper } of evidence) {
  const source = baseline.entries[id];
  assert.ok(baseline.discovery[receptor].includes(id),id+' missing from '+receptor);
  assert.equal(source.resolution,Number(resolution),id+' resolution');
  assert.equal(source.pmid,paper.pmid,id+' citation');
  assert.equal(source.method,method==='X-ray'?'X-RAY DIFFRACTION':'ELECTRON MICROSCOPY',id+' method');
  assert.match(source.version,/^\d+\.\d+$/);
  assert.ok(Date.parse(source.revision)>=Date.parse(source.released));
  const data = local(id);
  assert.equal(data.snapshot.id,id);
  assert.equal(data.snapshot.peptide,chainsById[id]);
  for (const point of [...data.snapshot.receptor,...data.snapshot.ligand]) {
    assert.ok(point.slice(0,3).every(Number.isFinite),id+' non-finite coordinates');
    assert.ok(point.length===4 || (point.length===6 && point[5]>0 && point[5]<=4 &&
      data.snapshot.ligand.some(p=>p[3]===point[4])),id+' invalid contact');
  }
  assert.equal(digest(data),source.hash,id+' local snapshot differs from reviewed SHA-256');
}
console.log('Verified '+ids.length+' structural snapshots, including calcium and Gαs data.');
if (process.argv.includes('--live')) {
  const {changes,errors} = await monitor(baseline,{coordinates,discover,entry});
  const status = errors.length ? 'Incomplete' : changes.length ? 'Review required' : 'No changes';
  const report = [
    '## Structural evidence — '+status, new Date().toISOString(),
    ids.length+' atlas records · '+Object.keys(accessions).length+' human receptor searches',
    ...changes.map(line=>'- Review: '+line), ...errors.map(line=>'- Unavailable: '+line),
    'The baseline and published coordinates were left unchanged.'
  ].join('\n\n')+'\n';
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,report);
  if (errors.length || changes.length) process.exitCode = 1;
}
