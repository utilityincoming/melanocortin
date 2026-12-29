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

export const evidence = structureModels.map(model => {
  const matches = papers.filter(p=>p.ids.includes(model.pdb));
  if (matches.length !== 1) throw Error('Review primary citation for ' + model.pdb);
  const paper = matches[0];
  const method = model.pdb === '6W25' ? 'X-ray' : 'Cryo-EM';
  const ligand = model.ligand.replace('α','alpha').replace('γ','gamma');
  const search = [model.id, model.ligand, ligand, model.pdb, model.resolution,
    method, paper.author, paper.year, paper.pmid, model.id==='MC2R'?'MRAP1':''].join(' ');
  return { ...model, paper, method, search };
});
