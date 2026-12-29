import archive from './structure-provenance.json' with { type: 'json' };
import { structureModels } from './structure-models';

// RCSB primary citations. Use journal issue years and the site's PMID records.
const papers = [
  { author:'Ma', year:2021, pmid:'34453129', ids:['7F4D','7F4F'] },
  { author:'Luo', year:2023, pmid:'36588120', ids:['8GY7'] },
  { author:'Feng', year:2023, pmid:'37524700', ids:['8IOC','8INR'] },
  { author:'Heyder', year:2021, pmid:'34561620', ids:['7PIU'] },
  { author:'Zhang', year:2021, pmid:'34433901', ids:['7F53','7F54','7F55'] },
  { author:'Yu', year:2020, pmid:'32327598', ids:['6W25'] },
];

const references = structureModels.map(model => {
  const matches = papers.filter(p=>p.ids.includes(model.pdb));
  if (matches.length !== 1) throw Error('Review primary citation for ' + model.pdb);
  const paper = matches[0];
  const method = model.pdb === '6W25' ? 'X-ray' : 'Cryo-EM';
  const ligand = model.ligand.replace('α','alpha').replace('γ','gamma');
  const search = [model.id, model.ligand, ligand, model.pdb, model.resolution,
    method, paper.author, paper.year, paper.pmid, model.id==='MC2R'?'MRAP1':''].join(' ');
  return { ...model, paper, method, search, category:'Peptide', note:model.pdb==='8GY7'?'MRAP1':'', local:true };
});

// Additional archive records. The local flag selects the citation route. Keep publication
// year separate from release year. Zero sorts undated records last.
const additions = [
  ['7F4H', 'MC1R', 'Afamelanotide', 'Peptide', '', 'Ma', 2021],
  ['7F4I', 'MC1R', 'SHU9119', 'Peptide', '', 'Ma', 2021],
  ['9K3P', 'MC1R', 'Unliganded', 'Unliganded', 'Gs', 'Feng', 2025],
  ['9K3L', 'MC2R', 'Unliganded', 'Unliganded', 'Gs', 'Feng', 2025],
  ['9ZJE', 'MC2R', 'CRN04894', 'Small molecule', 'BRAL fusion', 'Vo', 2026],
  ['8KIG', 'MC3R', 'SHU9119', 'Peptide', '', 'Jingpeng', 0],
  ['8W8W', 'MC3R', 'α-MSH', 'Peptide', '', 'Jingpeng', 0],
  ['8W8X', 'MC3R', 'β-MSH', 'Peptide', '', 'Jingpeng', 0],
  ['8W8Y', 'MC3R', 'γ-MSH', 'Peptide', '', 'Jingpeng', 0],
  ['9K3F', 'MC3R', 'Unliganded', 'Unliganded', 'Gs', 'Feng', 2025],
  ['21LT', 'MC4R', 'Setmelanotide', 'Peptide', 'Gq', 'Feng', 2026],
  ['40BF', 'MC4R', 'Gs complex', 'Other complex', 'Ligand unspecified', 'Catalano', 0],
  ['40BG', 'MC4R', 'Setmelanotide', 'Peptide', 'Gs', 'Catalano', 0],
  ['7AUE', 'MC4R', 'Setmelanotide', 'Peptide', 'Gs', 'Israeli', 2021],
  ['7F58', 'MC4R', 'THIQ', 'Small molecule', '', 'Zhang', 2021],
  ['7PIV', 'MC4R', 'Afamelanotide', 'Peptide', 'NDP-α-MSH', 'Heyder', 2021],
  ['8QJ2', 'MC4R', 'pN162', 'Nanobody', 'Chimeric receptor', 'Fontaine', 2024],
  ['8WKY', 'MC4R', 'S25', 'Peptide', '', 'Gimenez', 2024],
  ['8WKZ', 'MC4R', 'S31', 'Peptide', '', 'Gimenez', 2024],
  ['9K3K', 'MC4R', 'Unliganded', 'Unliganded', 'Gs', 'Feng', 2025],
  ['8IOD', 'MC5R', 'PG-901', 'Peptide', '', 'Feng', 2023],
  ['9K3H', 'MC5R', 'Unliganded', 'Unliganded', 'Gs', 'Feng', 2025],
] as const;

const paths: Record<string,string> = {
  ...Object.fromEntries(references.map(r=>[r.ligand,r.ligandPath])),
  'β-MSH':'/beta-msh', CRN04894:'/atumelnant',
};
const records = additions.map(([pdb,id,ligand,category,note,author,year])=>{
  const source = archive.entries[pdb];
  const method = source.method==='X-RAY DIFFRACTION'?'X-ray':'Cryo-EM';
  const resolution = source.resolution.toFixed(2);
  const paper = { author, year, pmid:source.pmid };
  const alias = ligand.replace('α','alpha').replace('β','beta').replace('γ','gamma');
  const search = [id,ligand,alias,ligand==='CRN04894'?'atumelnant':'',pdb,resolution,method,author,year||'',paper.pmid,note==='NDP-α-MSH'?'NDP':note,
    category==='Unliganded'?'apo':''].join(' ');
  return { id, slug:id.toLowerCase(), pdb, ligand, ligandPath:paths[ligand], category, note,
    method, resolution, paper, search, local:false,
    record:'https://www.rcsb.org/structure/'+pdb, viewer:'https://www.rcsb.org/3d-view/'+pdb };
});

export const evidence = [...references,...records];

// Keep the first two pocket tables and the original receptor slugs stable.
// Coordinate coverage is independent of local literature coverage.
export const comparisonModels = [
  ...structureModels.map(model=>({ ...model, active:model.pdb!=='6W25' })),
  ...['8W8W','8W8X','8W8Y','7F4I','8KIG'].map(pdb=>{
    const model = records.find(r=>r.pdb===pdb);
    if (!model?.ligandPath) throw Error('Missing comparison model '+pdb);
    return { ...model, key:pdb.toLowerCase(), active:undefined };
  }),
];

// Each unliganded trace uses one same-receptor reference in the peptide frame.
// Keep these models out of peptide motif and contact denominators.
export const occupancyPairs = [
  ['9K3P','7F4D'], ['9K3L','8GY7'], ['9K3F','8IOC'], ['9K3K','7F53'], ['9K3H','8INR'],
].map(([pdb,partner])=>{
  const apo = records.find(r=>r.pdb===pdb);
  const bound = comparisonModels.find(r=>r.pdb===partner);
  if (!apo || apo.category!=='Unliganded' || !bound || bound.id!==apo.id)
    throw Error('Review occupancy pair '+pdb);
  return { apo:{...apo, key:pdb.toLowerCase(), active:undefined}, bound };
});

export const explorerModels = [...comparisonModels,...occupancyPairs.map(pair=>pair.apo)];
