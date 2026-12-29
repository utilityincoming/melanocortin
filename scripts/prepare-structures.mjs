// Manual refresh only. Restrict to specified PDB IDs when supplied.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chainsById, coordinates } from './structure-source.mjs';

const calciumPath = 'src/data/mc4r-calcium.json';
const dir = 'public/structures-data';
const ids = process.argv.length>2 ? process.argv.slice(2) : Object.keys(chainsById);
const sites = JSON.parse(await readFile(calciumPath,'utf8'));
await mkdir(dir, { recursive: true });
for (const id of ids) {
  const {snapshot, calcium, tail} = await coordinates(id);
  if (tail) await writeFile('src/data/7F53-Gs.json', JSON.stringify(tail)+'\n');
  if (calcium) {
    const index = sites.findIndex(site=>site.id===id);
    if (index<0) throw Error('Review calcium coverage for '+id);
    sites[index] = calcium;
  }
  await writeFile(dir+'/'+id+'.json', JSON.stringify(snapshot)+'\n');
}
await writeFile(calciumPath, JSON.stringify(sites,null,2)+'\n');
