import { readFileSync, appendFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { occupancyFit, receptorFit } from '../src/lib/receptor-fit.mjs';
import { evidence, comparisonModels, explorerModels, occupancyPairs } from '../src/data/structure-evidence.ts';
import { coordinates, chainsById } from './structure-source.mjs';
import { accessions, digest, discover, entry, local, monitor } from './structure-audit.mjs';

const baseline = JSON.parse(readFileSync('src/data/structure-provenance.json','utf8'));
const ids = evidence.map(r=>r.pdb).sort();
assert.deepEqual(Object.keys(baseline.entries).sort(),ids);
const models = explorerModels;
const {view} = receptorFit(comparisonModels.map(r=>r.pdb));
assert.deepEqual(occupancyPairs.map(({apo})=>apo.id),Object.keys(accessions));
assert.deepEqual(occupancyPairs.map(({apo,bound})=>{
  const {count,rms} = occupancyFit(view,apo.pdb,bound.pdb);
  return [count,rms.toFixed(2)];
}),[[257,'1.42'],[235,'1.35'],[267,'1.05'],[266,'1.04'],[271,'1.32']]);
const snapshots = models.map(r=>r.pdb).sort();
assert.ok(snapshots.every(id=>ids.includes(id)));
assert.equal(new Set(models.map(r=>r.key)).size,snapshots.length);
assert.deepEqual(Object.keys(chainsById).sort(),snapshots);
assert.deepEqual(Object.entries(baseline.entries).filter(([,r])=>r.hash!==null).map(([id])=>id).sort(),snapshots);
assert.deepEqual(Object.keys(baseline.discovery).sort(),Object.keys(accessions).sort());
assert.deepEqual(readdirSync('public/structures-data').filter(s=>s.endsWith('.json')).sort(),snapshots.map(id=>id+'.json'));
const calcium = JSON.parse(readFileSync('src/data/mc4r-calcium.json','utf8'));
assert.deepEqual(calcium.map(s=>s.id).sort(),comparisonModels.filter(r=>r.id==='MC4R').map(r=>r.pdb).sort());
for (const { pdb:id, id:receptor, resolution, method, paper } of evidence) {
  const source = baseline.entries[id];
  assert.ok(baseline.discovery[receptor].includes(id),id+' missing from '+receptor);
  assert.equal(source.resolution,Number(resolution),id+' resolution');
  assert.equal(source.pmid,paper.pmid,id+' citation');
  assert.equal(source.method,method==='X-ray'?'X-RAY DIFFRACTION':'ELECTRON MICROSCOPY',id+' method');
  assert.match(source.version,/^\d+\.\d+$/);
  assert.ok(Date.parse(source.revision)>=Date.parse(source.released));
  assert.ok(paper.pmid===null || /^\d+$/.test(paper.pmid));
  assert.equal(Boolean(paper.year),Boolean(paper.pmid),id+' publication year');
  if (source.hash===null) continue;
  const data = local(id);
  assert.equal(data.snapshot.id,id);
  assert.equal(data.snapshot.peptide,chainsById[id]);
  if (chainsById[id]===null) {
    assert.ok(occupancyPairs.some(pair=>pair.apo.pdb===id));
    assert.deepEqual(data.snapshot.ligand,[]);
    assert.ok(data.snapshot.receptor.every(p=>p.length===4),id+' unliganded contact');
  }
  for (const point of [...data.snapshot.receptor,...data.snapshot.ligand]) {
    assert.ok(point.slice(0,3).every(Number.isFinite),id+' non-finite coordinates');
    assert.ok(point.length===4 || (point.length===6 && point[5]>0 && point[5]<=4 &&
      data.snapshot.ligand.some(p=>p[3]===point[4])),id+' invalid contact');
  }
  assert.equal(digest(data),source.hash,id+' local snapshot differs from reviewed SHA-256');
}
console.log('Verified '+ids.length+' archive records and '+snapshots.length+' structural snapshots, including calcium and Gαs data.');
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
