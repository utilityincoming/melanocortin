import {writeFile} from 'node:fs/promises';
import {coordinates} from './structure-source.mjs';
import {digest} from './structure-audit.mjs';
for(const id of ["9K3P","9K3L","9K3F","9K3K","9K3H"]){
 try{
 const r=await coordinates(id), t=r.snapshot.receptor;
 console.log('SNAP',id,JSON.stringify([digest(r),t.length,t[0][3],t.at(-1)[3]]));
 await writeFile('public/extra-'+id+'.json',JSON.stringify(r.snapshot)+'\n');
 }catch(e){console.log('ERROR',id,e.message)}
}