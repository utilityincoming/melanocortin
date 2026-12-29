import { gunzipSync } from 'node:zlib';

export const chainsById = { '7F4D':'M', '8GY7':'M', '8IOC':'L', '7PIU':'P', '8INR':'L', '7F4F':'F', '7F54':'L', '7F55':'L', '7F53':'L', '6W25':'B',
  '8W8W':'L', '8W8X':'L', '8W8Y':'L', '7F4I':'U', '8KIG':'L',
  '9K3P':null, '9K3L':null, '9K3F':null, '9K3K':null, '9K3H':null };

// Shared by the read-only monitor and explicit local snapshot refresh.
export async function coordinates(id) {
  const peptide = chainsById[id];
  if (!Object.hasOwn(chainsById,id)) throw Error('Unmapped PDB entry');
  let calcium, tail;
  let pdb;
  for (const url of [
    'https://files.rcsb.org/download/' + id + '.pdb',
    'https://www.ebi.ac.uk/pdbe/entry-files/download/pdb' + id.toLowerCase() + '.ent',
    'https://files.rcsb.org/download/' + id + '.pdb.gz'
  ]) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw Error(String(res.status));
      const raw = Buffer.from(await res.arrayBuffer());
      const data = (url.endsWith('.gz') ? gunzipSync(raw) : raw).toString();
      if (data.startsWith('HEADER') && data.slice(0,80).includes(id)) {
        pdb = data;
        break;
      }
    } catch (error) { console.warn(url, error.message); }
  }
  if (!pdb) throw Error('No coordinates for ' + id);
  console.log('MAP',id,JSON.stringify(pdb.split('\n').filter(l=>/^DBREF .{5}R /.test(l))));
  const protein = id === '6W25' ? 'A' : 'R';
  // The 6W25 receptor has a glycogen synthase insertion. Keep MC4R spans only.
  const spans = pdb.split('\n').filter(l => l.startsWith('DBREF ') && l.includes('P32245'))
    .map(l => [Number(l.slice(14,18)), Number(l.slice(20,24))]);
  if (id === '6W25' && JSON.stringify(spans) !== '[[16,222],[236,320]]')
    throw Error('Review 6W25 fusion boundaries');
  const chains = { [protein]: new Map() };
  if (peptide) chains[peptide] = new Map();
  if (id === '7F53') chains.A = new Map();
  for (const line of pdb.split('\n')) {
    if (line.startsWith('ENDMDL')) break;
    const chain = chains[line[21]];
    if (!chain || !/^(ATOM  |HETATM)/.test(line) || !' A'.includes(line[16])) continue;
    if (['H','D'].includes(line.slice(76,78).trim())) continue;
    const number = Number(line.slice(22,26));
    if (id === '6W25' && line[21] === protein && !spans.some(([lo,hi]) => number >= lo && number <= hi)) continue;
    // Exclude terminal fusions and the engineered 8KIG loop, including insertion codes.
    if (line[21] === protein) {
      if (id === '7F4I' && (number < 1 || number > 317)) continue;
      if (['8W8W','8W8X','8W8Y','8KIG'].includes(id) && (number < 2 || number > 323)) continue;
      if (id === '8KIG' && (line[26] !== ' ' || (number > 214 && number < 236))) continue;
    }
    const key = line.slice(17,20).trim() + ' ' + line.slice(22,27).trim();
    if (!chain.has(key)) chain.set(key, { key, atoms: new Map() });
    chain.get(key).atoms.set(line.slice(12,16).trim(), [30,38,46].map(i => Number(line.slice(i,i+8))));
  }
  const residues = chain => [...chain.values()].filter(r => ['CA','C','N'].every(a => r.atoms.has(a)));
  const receptor = residues(chains[protein]), ligand = peptide ? residues(chains[peptide]) : [];
  // Calcium is a HETATM with element CA, distinct from a backbone Cα.
  if (['7F53','7F54','7F55','7PIU','6W25'].includes(id)) {
    const ions = pdb.split('\n').filter(l => l.startsWith('HETATM') &&
      l.slice(76,78).trim() === 'CA' && ' A'.includes(l[16]));
    const sites = ions.map(line => {
      const center = [30,38,46].map(i=>Number(line.slice(i,i+8)));
      const atoms = [];
      for (const [chain, group] of [[protein,receptor],[peptide,ligand]]) {
        for (const r of group) for (const [name, xyz] of r.atoms) {
          if (!name.startsWith('O')) continue;
          const distance = Math.hypot(...xyz.map((v,i)=>v-center[i]));
          if (distance <= 4) atoms.push({chain, residue:r.key, name, xyz});
        }
      }
      return {id, protein, peptide, ion:line.slice(21,27).trim(), center, atoms};
    }).filter(site=>site.atoms.some(a=>a.chain===protein));
    if (sites.length !== 1 || !sites[0].atoms.some(a=>a.chain===peptide))
      throw Error('Review calcium site in ' + id);
    calcium = sites[0];
  }
  const point = r => [...r.atoms.get('CA').map(n => Math.round(n * 100) / 100), r.key];
  if (id === '7F53') {
    tail = residues(chains.A).slice(-15).map(point);
    if (tail[0][3] !== 'ARG 380' || tail.at(-1)[3] !== 'LEU 394') throw Error('Review Gαs tail');
  }
  const trace = receptor.map(r => {
    let min = Infinity, nearest;
    for (const l of ligand) for (const a of r.atoms.values()) for (const b of l.atoms.values()) {
      const d = Math.hypot(...a.map((n,i) => n - b[i]));
      if (d < min) { min = d; nearest = l.key; }
    }
    return min <= 4 ? [...point(r), nearest, Number(min.toFixed(2))] : point(r);
  });
  if (trace.length < 200 || (peptide && (ligand.length < 6 || !trace.some(p=>p.length===6)))) throw Error('Check chains for ' + id);
  return { snapshot:{id, peptide, receptor:trace, ligand:ligand.map(point)}, calcium, tail };
}
