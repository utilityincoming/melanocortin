// Compare reported values. A difference is a review candidate, never a correction.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { attr, descendants, pages } from './rendered-html.mjs';

const baselineFile = 'scripts/consistency-baseline.json';
const blocks = [];
const trials = new Set(['SIGNAL','TRANSCEND','INSPIRE','MELODY-1','MELODY-2','MELODY-3','CUV105','CALM-CAH','BALANCE-CAH','RECONNECT','STEADFAST','ACTION','GEMINI','ADVANCE']);
const drugs = new Set();
function prose(node) {
  if (node.nodeName === '#text') return node.value;
  if (['sup','script','style','nav','button','textarea'].includes(node.tagName) ||
      /(?:source-badge|claim-source|ref-back|page-source-count|pair-reading)/.test(attr(node,'class') ?? '')) return '';
  return (node.childNodes ?? []).map(prose).join('');
}
function inElement(el, predicate) {
  for (let p = el; p; p = p.parentNode) if (predicate(p)) return true;
  return false;
}
for await (const {path,nodes} of pages(process.env.CONSISTENCY_DIST)) {
  // Literature records quote other pages' sentences and bibliographic titles
  // verbatim. Those values are scanned on the page that states them.
  if (path === '/literature' || path.startsWith('/literature/')) continue;
  let section = '';
  for (const el of nodes) {
    if (!inElement(el,p => p.tagName === 'main')) continue;
    if (el.tagName === 'h2') section = attr(el,'id') || section;
    if (path === '/pipeline' && attr(el,'data-clinical-link') === 'entry') drugs.add(prose(el).split(/ \(/)[0].toLowerCase());
    const isCard = node => node.tagName === 'a' && (attr(node,'class') ?? '').split(' ').includes('plate');
    if (!(isCard(el) || ['p','li','tr','summary','div'].includes(el.tagName)) || inElement(el,p => ['nav','footer','astro-island'].includes(p.tagName))) continue;
    const children = descendants(el);
    if (children.some(c => isCard(c) || ['p','li','tr','div','section','h1','h2'].includes(c.tagName))) continue;
    const text = prose(el).replace(/\s+/g,' ').trim();
    if (!text) continue;
    for (const m of text.matchAll(/\b([A-Z][A-Z0-9-]{2,})\s+(?:trial|study|program)\b|\b(?:trial|study)\s+(?:called\s+)?([A-Z][A-Z0-9-]{2,})\b/g))
      if (!['FDA','III','NDA','BMI','CAH','EPP','GCP','POMC','ACTH'].includes(m[1] ?? m[2])) trials.add(m[1] ?? m[2]);
    const anchors = [...new Set(children.map(c => attr(c,'href')).filter(h => /^#ref-\d+$/.test(h ?? '')))];
    let ancestor = el;
    while (ancestor && !attr(ancestor,'id') && ancestor.tagName !== 'main') ancestor = ancestor.parentNode;
    const id = ancestor?.tagName !== 'main' && attr(ancestor ?? {},'id') || section;
    blocks.push({path, text, anchors, id});
  }
}
const groups = new Map();
function record(entity, field, value, b) {
  const key = entity + ' · ' + field;
  if (!groups.has(key)) groups.set(key,[]);
  groups.get(key).push({value, ...b});
}
const rxEscape = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const matcher = names => new RegExp('\\b(?:' + [...names].sort((a,b)=>b.length-a.length).map(rxEscape).join('|') + ')\\b','gi');
for (const name of trials) if (/^MC[1-5]R$/.test(name) || drugs.has(name.toLowerCase())) trials.delete(name);
const drugRE = matcher(drugs);
const trialRE = new RegExp(matcher(trials).source,'g');
const units = /([+−-]?\d+(?:\.\d+)?)\s*(%|percent\b|percentage points?\b|weeks?\b|months?\b|years?\b|days?\b|patients?\b|participants?\b|subjects?\b)|\b[Nn]\s*=\s*(\d+)|\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+(?:\d{1,2},?\s+)?(?:19|20)\d{2}\b|\b(?:19|20)\d{2}\b/g;
for (const b of blocks) {
  const names = new Set(b.text.match(trialRE)?.map(x=>x.toUpperCase()));
  for(const id of b.text.match(/\bNCT\d{8}\b/g) ?? []) names.add(id);
  for(const name of names) for (const m of b.text.matchAll(units)) {
    const unit=m[2]?.toLowerCase();
    const field=m[3] || /patient|participant|subject/.test(unit ?? '') ? 'sample size' :
      !unit ? 'reported date' : unit.startsWith('percentage point') ? 'percentage points' : /%|percent/.test(unit) ? 'percentage' : 'duration ('+unit.replace(/s$/,'')+')';
    record(name,field,m[3] ?? m[1] ?? m[0],b);
  }
  const mentions=[...new Set((b.text.match(drugRE) ?? []).map(x=>x.toLowerCase()))];
  if(mentions.length !== 1) continue;
  if (/approv|licens|label expan/i.test(b.text)) {
    for(const m of b.text.matchAll(/\b(?:19|20)\d{2}\b/g)) record(mentions[0],'approval-context year',m[0],b);
  }
  if (/agonist|antagonist|target|selectiv/i.test(b.text)) {
    const receptors=[...new Set(b.text.match(/\bMC[1-5]R\b/g))].sort();
    if(receptors.length) record(mentions[0],'receptors mentioned in target context',receptors.join(', '),b);
  }
}
const report=['# Cross-page consistency review','','Generated from prerendered article text and reference entries. Rows are candidates for editorial comparison. Different arms, indications, endpoints, jurisdictions, approximation and follow-up times can legitimately differ. A section link locates an uncited passage. A reference link locates the attached source.','','## TRANSCEND','','The [published analysis](https://melanocortin.com/setmelanotide#ref-7) reports 120 participants and a difference of 19.8 percentage points in mean BMI change at 52 weeks. The [sponsor’s approval announcement](https://melanocortin.com/pipeline#ref-3) reports 142 participants and a difference of 18.4 percentage points. Retain the participant count and source with each estimate.','','## Candidate differences',''];
const signatures=new Set();
for(const [key, rows] of [...groups].sort(([a],[b])=>a.localeCompare(b))) {
  if(new Set(rows.map(r=>r.path)).size<2 || new Set(rows.map(r=>r.value)).size<2) continue;
  const byPage=Map.groupBy(rows,r=>r.path);
  const values = records=>[...new Set(records.map(r=>r.value))].sort();
  if(new Set([...byPage.values()].map(rs=>JSON.stringify(values(rs)))).size===1) continue;
  report.push('### '+key,'');
  for(const [path, records] of byPage) {
    const seen=new Set();
    // Prefer the actual cited passage if the same value also appears in a summary.
    for(const r of records.sort((a,b)=>b.anchors.length-a.anchors.length)) {
      const hash=createHash('sha256').update(JSON.stringify([key,path,r.value])).digest('hex').slice(0,20);
      signatures.add(hash);
      if(seen.has(r.value)) continue;
      seen.add(r.value);
      const anchors=r.anchors.length?r.anchors:[r.id?'#'+r.id:''];
      report.push('- **'+r.value+'** · '+anchors.map(a=>'['+path+a+'](https://melanocortin.com'+path+a+')').join(', ') + ' — ' + r.text.slice(0,280).replaceAll('|','\\|') + (r.text.length > 280 ? '…' : ''));
    }
  }
  report.push('');
}
report.push('## Scope and triage','','The scanner finds named trials and registry IDs, quantities with units, calendar dates, approval-context years and drug–receptor mentions. It compares each field across distinct pages. A paragraph can mention several outcomes. Attribution across unnamed trials, implicit aliases or separate paragraphs requires editorial review. Identical text across pages is omitted. A new page/value combination in a divergent group fails CI. Update the reviewed baseline explicitly after editorial triage.','','Regenerate with `npm run consistency:report`. Record accepted findings with `node scripts/check-consistency.mjs --baseline` after review.','');
if(process.argv.includes('--report')) await writeFile('docs/consistency-report.md',report.join('\n'));
if(process.argv.includes('--baseline')) await writeFile(baselineFile,JSON.stringify([...signatures].sort(),null,2)+'\n');
const known=new Set(JSON.parse(await readFile(baselineFile,'utf8')));
const fresh=[...signatures].filter(x=>!known.has(x));
if(fresh.length){console.error('New differences found. Run npm run consistency:report and review docs/consistency-report.md.',fresh);process.exitCode=1;}
console.log(groups.size+' quantitative fields scanned, '+signatures.size+' page/value candidates, '+fresh.length+' new.');
