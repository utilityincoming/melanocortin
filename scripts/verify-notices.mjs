// Read-only. New, changed and missing notices all require editorial review.
import { references } from '../src/data/references.ts';
import { corrections } from '../src/data/publication-notices.mjs';

const records = references.filter(r => r.pmid || r.pmcid || r.doi);
const errors = [];
const pending = new Set(corrections);
let screened = 0;

async function query(batch) {
  const query = batch.map(r => r.pmid ? '(EXT_ID:' + r.pmid + ' AND SRC:MED)'
    : r.pmcid ? 'PMCID:' + r.pmcid : 'DOI:"' + r.doi + '"').join(' OR ');
  const params = new URLSearchParams({ query, format: 'json', resultType: 'core', pageSize: '50' });
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch('https://www.ebi.ac.uk/europepmc/webservices/rest/search?' + params,
        { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error('Europe PMC HTTP ' + response.status);
      const { hitCount, resultList } = await response.json();
      if (hitCount !== resultList.result.length) throw new Error('Incomplete Europe PMC response');
      return resultList.result;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
    }
  }
}

for (let i = 0; i < records.length; i += 20) {
  const batch = records.slice(i, i + 20);
  const hits = await query(batch);
  for (const r of batch) {
    const matches = hits.filter(h => r.pmid ? h.source === 'MED' && h.id === r.pmid
      : r.pmcid ? h.pmcid === r.pmcid : h.doi?.toLowerCase() === r.doi.toLowerCase());
    // Crossref-only work at the last review. Revisit if it enters Europe PMC.
    if (r.key === 'doi-s0168-3659-96-01586-6-0ef91d' && !matches.length) continue;
    if (matches.length !== 1) {
      errors.push(r.key + ': expected one match, got ' + matches.length);
      continue;
    }
    screened++;
    const hit = matches[0];
    for (const type of hit.pubTypeList?.pubType ?? []) {
      if (/retract|expression of concern|corrected and republished/i.test(type))
        errors.push(r.key + ': ' + type);
    }
    for (const link of hit.commentCorrectionList?.commentCorrection ?? []) {
      if (!/erratum|correct|retract|concern|withdraw/i.test(link.type)) continue;
      const citation = (link.reference ?? '').split(' doi:')[0].replace(/\.$/, '');
      const known = corrections.find(c => c.key === r.key && link.type === 'Erratum in'
        && c.pmid === (link.id ?? '') && c.citation === citation);
      if (!known || !pending.delete(known)) errors.push([r.key, link.type, link.id, citation].join(' '));
    }
  }
}
for (const c of pending) errors.push('Missing correction for ' + c.key + ' ' + c.citation);
console.log('Europe PMC screened', screened, 'of', references.length, 'records.');
if (errors.length) throw new Error(errors.join('\n'));
