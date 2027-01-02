// Read-only. New, changed and missing notices all require editorial review.
// Europe PMC answers first. It does not index every conference abstract or
// older paper, so a record known only by DOI falls back to Crossref, whose
// updated-by field lists publisher notices and Retraction Watch entries.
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

async function crossref(doi) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi),
        { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error('Crossref HTTP ' + response.status);
      return (await response.json()).message;
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 1500 * attempt));
    }
  }
}

/** Notices on a Crossref work. Throws when the answer is not about this DOI. */
function crossrefNotices(work, doi) {
  const updates = work?.['updated-by'] ?? [];
  if (work?.DOI?.toLowerCase() !== doi.toLowerCase() || !Array.isArray(work.title) || !Array.isArray(updates)
    || updates.some(u => !u?.type)) throw new Error('malformed Crossref record');
  const notices = updates.map(u => ({ type: u.type, doi: u.DOI ?? '' }));
  if (!notices.length && /^\W*(retracted|withdrawn|removed)\b/i.test(work.title[0] ?? ''))
    notices.push({ type: 'title marked ' + work.title[0].match(/\w+/)[0], doi: '' });
  return notices;
}

export async function screen(library, baseline, lookup = query, fallback = crossref) {
  const records = library.filter(r => r.pmid || r.pmcid || r.doi);
  const scientific = [], technical = [];
  let screened = 0, viaCrossref = 0;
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
      if (!matches.length && !r.pmid && !r.pmcid) {
        try {
          const notices = crossrefNotices(await fallback(r.doi), r.doi);
          const reviewed = baseline.filter(c => c.key === r.key);
          const same = (c, n) => !!n.doi && c.doi?.toLowerCase() === n.doi.toLowerCase();
          for (const n of notices) if (!reviewed.some(c => same(c, n))) scientific.push([r.key, n.type, n.doi].join(' ').trim());
          for (const c of reviewed) if (!notices.some(n => same(c, n)))
            scientific.push('Recheck previously indexed correction for ' + c.key + ' ' + c.citation);
          screened++;
          viaCrossref++;
        } catch (error) {
          technical.push(r.key + ' — not in Europe PMC, and Crossref failed: ' + error.message);
        }
        continue;
      }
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
  return { screened, viaCrossref, eligible: records.length, scientific, technical };
}

export function report({ screened, viaCrossref, eligible, scientific, technical }, total) {
  const lines = [`Screened ${screened} of ${eligible} records with a PMID, PMCID or DOI (${viaCrossref} through Crossref). `
    + `${total - eligible} others have no identifier to screen.`];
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
