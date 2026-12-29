import test from 'node:test';
import assert from 'node:assert/strict';
import { digest, monitor } from './structure-audit.mjs';

const model = {snapshot:[1,2,3],calcium:[4],tail:[5]};
const record = {version:'1.2',revision:'2025-01-01',released:'2023-01-01',method:'ELECTRON MICROSCOPY',pmid:'12345',resolution:3};
const baseline = {entries:{ABCD:{...record,hash:digest(model)}},discovery:{MC1R:['ABCD','EFGH']}};
const api = {entry:async()=>record,coordinates:async()=>model,discover:async()=>['ABCD','EFGH']};

test('no drift and no baseline writes',async()=>{
  const before = structuredClone(baseline);
  assert.deepEqual(await monitor(baseline,api),{changes:[],errors:[]});
  assert.deepEqual(baseline,before);
});
test('revision, coordinate and accession changes remain distinct',async()=>{
  const result = await monitor(baseline,{
    entry:async()=>({...record,version:'1.3'}),
    coordinates:async()=>({...model,calcium:[8]}),
    discover:async()=>['ABCD','IJKL']
  });
  assert.equal(result.changes.length,4);
  for (const text of ['version','SHA-256','EFGH','IJKL']) assert.ok(result.changes.some(c=>c.includes(text)));
});
test('a service failure never becomes removal or suppresses other checks',async()=>{
  const fail = async()=>{throw Error('timeout');};
  const result = await monitor(baseline,{entry:fail,discover:fail,coordinates:async()=>({...model,tail:[]})});
  assert.equal(result.errors.length,2);
  assert.equal(result.changes.length,1);
  assert.match(result.changes[0],/coordinates/);
});

test('an archive-only entry can gain a PMID without a local trace',async()=>{
  const expected = {...record,pmid:null,hash:null};
  const archive = {entries:{EFGH:expected},discovery:{}};
  const metadata = {entry:async()=>expected};
  assert.deepEqual(await monitor(archive,metadata),{changes:[],errors:[]});
  const result = await monitor(archive,{entry:api.entry});
  assert.deepEqual(result.errors,[]);
  assert.deepEqual(result.changes,['EFGH pmid changed from null to 12345']);
});
