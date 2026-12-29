import archive from '../data/structure-provenance.json' with { type: 'json' };
import { evidence } from '../data/structure-evidence';
import { references } from '../data/references';
import { bibEscape } from './literature';
import { SITE, recordUrl, bibtexFile } from './literature-pages';
import { structureCsv } from './structure-csv';

const entries: Record<string,(typeof archive.entries)[keyof typeof archive.entries]> = archive.entries;
const byKey = new Map(references.map(r=>[r.key,r]));
const pmids = new Set<string>();

export const atlas = evidence.map(r=>{
  const source = entries[r.pdb];
  const paper = source.pmid ? byKey.get('pmid-'+source.pmid) : undefined;
  if (source.pmid) {
    if (!paper || paper.pmid !== source.pmid) throw Error('Check primary citation for '+r.pdb);
    pmids.add(source.pmid);
  }
  return {
    pdb_id:r.pdb, receptor:r.id, complex_type:r.category, complex_label:r.ligand,
    note:r.note || null, method:r.method, resolution_angstrom:source.resolution,
    pdb_version:source.version, released:source.released, revised:source.revision,
    pdb_url:r.record, viewer_url:r.viewer,
    citation_author:r.paper.author, publication_year:r.paper.year || null,
    pmid:source.pmid, paper_doi:paper?.doi ?? null,
    paper_url:paper ? recordUrl(paper.key) : null,
    local_3d:source.hash!==null,
    trace_url:source.hash ? SITE+'/structures-data/'+r.pdb+'.json' : null,
    derived_snapshot_sha256:source.hash,
  };
});

const papers = [...pmids].map(id=>byKey.get('pmid-'+id)!);
export const paperCount = papers.length;
export const missingCount = atlas.filter(row=>!row.pmid).length;

// Cite the deposition independently of its article. Use an atlas label
// and an accession URL, never a guessed author, paper DOI or issue year.
function pdbReference(row:typeof atlas[number]) {
  const title = bibEscape([row.receptor,row.complex_label].join(' · '));
  return [
    '@misc{pdb-'+row.pdb_id+',',
    '  title = {{PDB '+row.pdb_id+': '+title+'}},',
    '  howpublished = {Protein Data Bank},',
    '  year = {'+row.released.slice(0,4)+'},',
    '  url = {'+row.pdb_url+'},',
    '  note = {Version '+row.pdb_version+', revised '+row.revised+
      (row.pmid ? '. Primary PMID '+row.pmid : '')+'}',
    '}',
  ].join('\n');
}

export const files = {
  'atlas.csv': structureCsv(atlas),
  'atlas.json': JSON.stringify(atlas,null,2)+'\n',
  'atlas.bib': atlas.map(pdbReference).join('\n\n')+'\n',
  'papers.bib': bibtexFile(papers,'Melanocortin structural atlas primary papers'),
};

export function download(name:keyof typeof files) {
  const mime = name.endsWith('.bib') ? 'application/x-bibtex' :
    name.endsWith('.csv') ? 'text/csv' : 'application/json';
  return new Response(files[name], {headers:{
    'Content-Type':mime+'; charset=utf-8',
    'Content-Disposition':'attachment; filename="melanocortin-'+name+'"',
  }});
}
