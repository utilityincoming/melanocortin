// Read-only. New, changed and missing notices all require editorial review.
import { appendFileSync } from 'node:fs';
import { references } from '../src/data/references.ts';
import { corrections } from '../src/data/publication-notices.mjs';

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
      if (!Array.isArray(resultList?.result) || hitCount !== resultList.result.length) throw new Error('Incomplete Europe PMC response');
      return resultList.result;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
    }
  }
}

export async function screen(library, baseline, lookup = query) {
  const records = library.filter(r => r.pmid || r.pmcid || r.doi);
  const scientific = [], technical = [];
  let screened = 0;
  for (let i = 0; i < records.length; i += 20) {
    const batch = records.slice(i, i + 20);
    let hits;
    try {
      hits = await lookup(batch);
    } catch (error) {
      technical.push('Screening stopped at ' + batch[0].key + ' — ' + error.message);
      break;
    }
    for (const r of batch) {
      const matches = hits.filter(h => r.pmid ? h.source === 'MED' && h.id === r.pmid
        : r.pmcid ? h.pmcid === r.pmcid : h.doi?.toLowerCase() === r.doi.toLowerCase());
      if (r.key === 'doi-s0168-3659-96-01586-6-0ef91d' && !matches.length) continue;
      if (matches.length !== 1) {
        technical.push(r.key + ' — expected one match, got ' + matches.length);
        continue;
      }
      const hit = matches[0];
      const types = hit.pubTypeList?.pubType ?? [];
      const links = hit.commentCorrectionList?.commentCorrection ?? [];
      if (!Array.isArray(types) || !Array.isArray(links) || links.some(l => !l?.type)) {
        technical.push(r.key + ' — malformed notice data');
        continue;
      }
      screened++;
      const pending = new Set(baseline.filter(c => c.key === r.key));
      for (const type of types) {
        if (/retract|expression of concern|corrected and republished/i.test(type))
          scientific.push(r.key + ' — ' + type);
      }
      for (const link of links) {
        if (!/erratum|correct|retract|concern|withdraw/i.test(link.type)) continue;
        const citation = (link.reference ?? '').split(' doi:')[0].replace(/\.$/, '');
        const known = baseline.find(c => c.key === r.key && link.type === 'Erratum in'
          && c.pmid === (link.id ?? '') && c.citation === citation);
        if (!known || !pending.delete(known))
          scientific.push([r.key, link.type, link.id, citation].join(' '));
      }
      for (const c of pending) scientific.push('Recheck previously indexed correction for ' + c.key + ' ' + c.citation);
    }
  }
  return { screened, scientific, technical };
}

export function report({ screened, scientific, technical }, total) {
  const lines = ['Europe PMC screened ' + screened + ' of ' + total + ' records.'];
  for (const [heading, issues] of [
    ['Scientific alert — review the publication and affected claims', scientific],
    ['Technical failure — rerun the check and investigate persistent lookup errors', technical],
  ]) {
    if (!issues.length) continue;
    lines.push('', '### ' + heading, ...issues.map(issue => '    ' + issue.replace(/[\r\n]/g, ' ')));
  }
  if (!scientific.length && !technical.length) lines.push('No changes detected in screened records.');
  return { summary: lines.join('\n') + '\n', code: (scientific.length ? 10 : 0) + (technical.length ? 20 : 0) };
}

if (import.meta.main) {
  const { summary, code } = report(await screen(references, corrections), references.length);
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  process.exitCode = code;
}
