// Independent of the rendered-text snapshot. Only public identifiers leave the build.
import { references } from '../src/data/references.ts';

const books = references.filter(r => r.key.startsWith('src-nbk') && r.pmid);
const records = references.filter(r => (r.pmid || r.pmcid || r.doi) && !books.includes(r));
const normalize = s => s.toLowerCase().replace(/<[^>]+>/g, '')
  .replaceAll('α', 'alpha').replaceAll('β', 'beta').replaceAll('γ', 'gamma')
  .normalize('NFKD').replace(/[^a-z0-9]/g, '');
const errors = [];
async function read(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise(resolve => setTimeout(resolve, attempt * 1500));
    }
  }
}

function check(r, hit) {
  if (!hit) return errors.push(`${r.key} did not resolve`);
  const fail = (field, value) => errors.push(`${r.key} ${field} mismatch, index returned ${value}`);
  if (r.pmid && (hit.source !== 'MED' || r.pmid !== hit.id)) fail('PMID', hit.id);
  if (r.pmcid && r.pmcid !== hit.pmcid) fail('PMCID', hit.pmcid);
  if (r.doi && r.doi.toLowerCase() !== hit.doi?.toLowerCase()) fail('DOI', hit.doi);
  // Europe PMC omits the beta in the indexed title of Candille et al.
  const title = r.pmid === '17947548' ? r.title.replace('β-defensin', '-defensin') : r.title;
  if (!hit.title || normalize(hit.title) !== normalize(title)) fail('title', hit.title);
  // Gong was published online in 2011 and in the February 2012 issue.
  if (r.year !== Number(hit.pubYear) && !(r.pmid === '22143333' && r.year === 2012 && hit.pubYear === '2011'))
    fail('year', hit.pubYear);
  if (r.key.startsWith('src-nbk')) {
    if (hit.bookid !== r.key.slice(4).toUpperCase() || !r.url.endsWith('/' + hit.bookid + '/'))
      fail('Bookshelf ID', hit.bookid);
    if (normalize(hit.authorString ?? '') !== normalize(r.authors.join(' '))) fail('authors', hit.authorString);
    return;
  }
  const journal = normalize(hit.journalTitle ?? '');
  const source = normalize(r.source.split('. ')[0]);
  if (!journal || source !== journal) fail('journal', hit.journalTitle);
}

for (let i = 0; i < records.length; i += 20) {
  const batch = records.slice(i, i + 20);
  const query = batch.map(r => r.pmid ? `(SRC:MED AND EXT_ID:${r.pmid})`
    : r.pmcid ? `PMCID:${r.pmcid}` : `DOI:"${r.doi}"`).join(' OR ');
  const params = new URLSearchParams({query, format: 'json', pageSize: '100'});
  const {resultList} = await read('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + params);
  for (const r of batch) {
    let hit = resultList.result.find(x => r.pmid ? x.id === r.pmid && x.source === 'MED'
      : r.pmcid ? x.pmcid === r.pmcid : x.doi?.toLowerCase() === r.doi.toLowerCase());
    if (!hit && r.doi && !r.pmid && !r.pmcid) {
      const {message: work} = await read('https://api.crossref.org/works/' + encodeURIComponent(r.doi));
      hit = { title: work.title[0], doi: work.DOI, pubYear: work.published['date-parts'][0][0],
        journalTitle: work['short-container-title']?.[0] || work['container-title'][0] };
    }
    // Europe PMC prefixes the meeting code but omits this abstract's DOI.
    // Require Crossref to corroborate the indexed title and publication year.
    if (r.pmcid === 'PMC12545094' && hit?.title) {
      if (!hit.doi && r.doi) {
        const {message: work} = await read('https://api.crossref.org/works/' + encodeURIComponent(r.doi));
        if (normalize(work.title[0]) === normalize(hit.title) &&
            work.published['date-parts'][0][0] === Number(hit.pubYear)) hit.doi = work.DOI;
      }
      hit.title = hit.title.replace(/^OR07-06\s+/, '');
    }
    check(r, hit);
  }
}
// Core results include the NCBI Bookshelf accession, absent in journal summaries.
if (books.length) {
  const query = books.map(r => `(SRC:MED AND EXT_ID:${r.pmid})`).join(' OR ');
  const params = new URLSearchParams({query, format: 'json', resultType: 'core'});
  const {resultList} = await read('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + params);
  for (const r of books) check(r, resultList.result.find(x => x.id === r.pmid));
}
if (errors.length) throw new Error(errors.join('\n'));
console.log(`Verified identifiers, titles, journals and years for ${records.length} journal records and verified ${books.length} Bookshelf chapters.`);
