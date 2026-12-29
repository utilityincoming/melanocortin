import {writeFile} from 'node:fs/promises';
import {coordinates} from './structure-source.mjs';
import {digest} from './structure-audit.mjs';
for (const id of ["8W8W","8W8X","8W8Y","7F4I","8KIG"]) {
 const result=await coordinates(id);
 const {receptor,ligand}=result.snapshot;
 console.log('SNAP',id,JSON.stringify({hash:digest(result),n:receptor.length,start:receptor[0][3],end:receptor.at(-1)[3],lig:ligand.map(p=>p[3]),contacts:receptor.filter(p=>p[4]).length}));
 await writeFile('public/extra-'+id+'.json',JSON.stringify(result.snapshot)+'\n');
}