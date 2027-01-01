// Integrity guard for the reference store and everything built from it.
//
//   node --import ./scripts/ts-resolve.mjs scripts/check-references.mjs
//
// Store: unique keys, key form matches identifiers, every record has a PMID, a
// DOI or an `unresolved` reason, grade and kind are valid, tags are known ids,
// no orphan records, every citation names a record, and each page's citation
// still identifies the same work (PMID in its link, same grade).
// Build: every page's rendered reference list equals the pre-migration
// snapshot position by position (scripts/references-baseline.json), record
// pages exist and stay under the size cap, "Cited by" counts and "Cited on"
// lists match the store in both directions, excerpts are short and non-empty,
// saved views are valid and non-empty, and the exports list every record.
import { clinicalLandmarks } from '../src/data/clinical-landmarks.mjs';
import { sourceGuides } from '../src/data/source-guides.mjs';
import { publishedSourceDois, publishedSourcePmids } from '../src/data/identifier-updates.mjs';
import { landmarks } from '../src/data/landmarks.mjs';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extractReferences } from './reference-lists.mjs';
import { attr, descendants, pages } from './rendered-html.mjs';

const { registryUrl, trialDisclosure } = await import('../src/lib/trial-disclosures.ts');
const { relatedResearch, readingPairs } = await import('../src/lib/related-research.ts');
const { reportingNotes } = await import('../src/data/trial-reporting.ts');
const { trials } = await import('../src/data/trial-tracker.ts');
const { trialCases } = await import('../src/data/negative-trials.ts');
const { evidenceGaps } = await import('../src/data/evidence-gaps.ts');
const { receptorTimelines } = await import('../src/data/receptor-timelines.ts');
const { corrections } = await import('../src/data/publication-notices.mjs');
const { references } = await import('../src/data/references.ts');
const { cited, citations, citedBy } = await import('../src/data/citations.ts');
const { evidence, gradeFor } = await import('../src/data/evidence.ts');
const { KIND_OF_GRADE } = await import('../src/lib/literature.ts');
const { pathwayCollections } = await import('../src/data/pathway-collections.ts');
const { ligandCollections, selectedLigandRecords } = await import('../src/data/ligand-collections.ts');
const { receptorIds } = await import('../src/data/ligands.ts');
const { compounds } = await import('../src/data/compounds.ts');
const { CONDITIONS } = await import('../src/data/conditions.ts');
const { views, VIEW_FILTER_KEYS, matchesView, byStrength } = await import('../src/lib/literature-filter.ts');

const errors = [];
const fail = (message) => errors.push(message);
const resolutions = JSON.parse(readFileSync('scripts/reference-resolutions.json', 'utf8'));
const wrongIdentifiers = new Set(Object.values(resolutions).flatMap((r) => r.wrongIdentifiers ?? []));

// ---- store -------------------------------------------------------------------
const byKey = new Map();
const identifiers = new Map();
for (const r of references) {
  if (byKey.has(r.key)) fail(`duplicate key ${r.key}`);
  byKey.set(r.key, r);
  if (!r.pmid && !r.doi && !r.unresolved) fail(`${r.key}: no PMID, DOI or unresolved reason`);
  if ((r.pmid || r.doi) && r.unresolved) fail(`${r.key}: resolved record has an unresolved reason`);
  for (const field of ['pmid', 'doi', 'pmcid']) {
    if (!r[field]) continue;
    const id = field + ':' + r[field].toLowerCase();
    if (identifiers.has(id)) fail(`${r.key}: shares ${id} with ${identifiers.get(id)}`);
    identifiers.set(id, r.key);
  }
  if (r.pmid && r.key !== 'pmid-' + r.pmid && publishedSourcePmids.get(r.key) !== r.pmid) fail(`${r.key}: key does not match PMID ${r.pmid}`);
  if (!r.pmid && r.doi && !r.key.startsWith('doi-') && publishedSourceDois.get(r.key) !== r.doi) fail(`${r.key}: DOI-only record needs a doi- key`);
  if (!r.pmid && !r.doi && !r.key.startsWith('src-')) fail(`${r.key}: unresolved record needs a src- key`);
  if (!/^(?:pmid-\d+|doi-[a-z0-9-]+-[0-9a-f]{6}|src-[a-z0-9-]+)$/.test(r.key)) fail(`${r.key}: malformed key`);
  if (!(r.grade in evidence)) fail(`${r.key}: grade ${r.grade} is not in the evidence union`);
  if (KIND_OF_GRADE[r.grade] !== r.kind) fail(`${r.key}: kind ${r.kind} does not match grade ${r.grade}`);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.verified)) fail(`${r.key}: verified must be YYYY-MM`);
  if (!Number.isInteger(r.year) || r.year < 1900 || r.year > 2100) fail(`${r.key}: implausible year ${r.year}`);
  if (!r.title || !r.source || !r.authors.length || !r.url.startsWith('https://')) fail(`${r.key}: incomplete metadata`);
  for (const id of r.receptors ?? []) if (!/^MC[1-5]R$/.test(id)) fail(`${r.key}: unknown receptor ${id}`);
  for (const id of r.compounds ?? []) if (!compounds.some((c) => c.id === id)) fail(`${r.key}: unknown compound ${id}`);
  for (const id of r.indications ?? []) if (!CONDITIONS.some((c) => c.dedicated && c.href === '/' + id)) fail(`${r.key}: unknown indication ${id}`);
  if (!citedBy.get(r.key)?.length) fail(`orphan record ${r.key}: no page cites it`);
}
for (const [key, guide] of sourceGuides) {
  if (!byKey.has(key) || (guide.key && (!byKey.has(guide.key) || guide.key === key)))
    fail(key + ': invalid evidence companion');
}
for (const [key, pmid] of publishedSourcePmids) {
  if (byKey.get(key)?.pmid !== pmid) fail(`${key}: published URL must still resolve to PMID ${pmid}`);
}
for (const [key, doi] of publishedSourceDois) {
  if (byKey.get(key)?.doi !== doi) fail(`${key}: published URL must still resolve to DOI ${doi}`);
}
let citationCount = 0;
for (const [path, list] of Object.entries(cited)) {
  list.forEach((c, i) => {
    citationCount++;
    const r = byKey.get(c.key);
    if (!r) return fail(`${path} [${i + 1}]: unknown key ${c.key}`);
    const pmid = 'pmid' in c ? String(c.pmid) : c.url.match(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\/?$/)?.[1];
    if (pmid && pmid !== r.pmid && !wrongIdentifiers.has('pmid:' + pmid)) fail(`${path} [${i + 1}]: links PMID ${pmid} but ${c.key} is PMID ${r.pmid}`);
    if (gradeFor(c.url) !== r.grade) fail(`${path} [${i + 1}]: graded ${gradeFor(c.url)} on the page, ${r.grade} in the store`);
  });
}
// Reverse counts, both directions.
const forward = Object.values(citations).reduce((n, keys) => n + new Set(keys).size, 0);
const reverse = [...citedBy.values()].reduce((n, paths) => n + paths.length, 0);
if (forward !== reverse) fail(`reverse-count drift: ${forward} page→record links, ${reverse} record→page links`);
for (const [key, paths] of citedBy) {
  for (const path of paths) if (!citations[path]?.includes(key)) fail(`reverse-count drift: ${key} lists ${path}`);
}

// ---- positional snapshot -----------------------------------------------------
const snapshot = JSON.parse(readFileSync('scripts/references-baseline.json', 'utf8'));
const rendered = await extractReferences('dist');
for (const path of new Set([...Object.keys(snapshot), ...Object.keys(rendered)])) {
  const before = snapshot[path] ?? [];
  const now = rendered[path] ?? [];
  if (before.length !== now.length) fail(`${path}: ${now.length} references rendered, ${before.length} in the snapshot`);
  before.forEach((entry, i) => {
    const { key, ...text } = entry;
    if (citations[path]?.[i] !== key) fail(`${path} [${i + 1}]: position now holds ${citations[path]?.[i]}, snapshot has ${key}`);
    if (now[i] && JSON.stringify(now[i]) !== JSON.stringify(text)) fail(`${path} [${i + 1}]: rendered text differs from the snapshot`);
  });
}

// ---- built pages ---------------------------------------------------------------
const tracker = '/literature/trials';
const tracked = new Map();
const trialsPath = '/literature/negative-trials';
const trialLinks = new Map();
const recordPages = new Map();
const citedLines = [];
for await (const { path, nodes } of pages('dist')) {
  const record = path.match(/^\/literature\/((?:pmid|doi|src)-[a-z0-9-]+)$/)?.[1];
  if (record) recordPages.set(record, nodes);
  if (path === tracker) {
    for (const section of nodes.filter(n => n.tagName === 'section' && attr(n, 'id')?.startsWith('NCT'))) {
      tracked.set(attr(section, 'id'), new Set(descendants(section).map(n => attr(n, 'href'))));
    }
  }
  if (path === trialsPath) {
    for (const section of nodes.filter(n => n.tagName === 'section')) {
      const slug = attr(section, 'aria-labelledby');
      if (slug) trialLinks.set(slug, new Set(descendants(section).map(n => attr(n, 'href'))));
    }
  }
  for (const el of nodes) {
    if (attr(el, 'data-cited-by') !== undefined) citedLines.push({ path, el });
  }
}
const atlas = JSON.parse(readFileSync('dist/structures/atlas.json', 'utf8'));
const snippets = new Set();
for (const r of references) {
  const nodes = recordPages.get(r.key);
  if (!nodes) { fail(`no record page for ${r.key}`); continue; }
  const description = attr(nodes.find(n => attr(n, 'name') === 'description') ?? {}, 'content');
  if (!description || description.length > 160 || snippets.has(description) || !description.includes(String(r.year)))
    fail(r.key + ': missing, duplicate, undated or overlong snippet');
  snippets.add(description);
  const work = nodes.filter(n => attr(n, 'type') === 'application/ld+json')
    .map(n => JSON.parse(n.childNodes[0].value)).find(w => w['@id']?.endsWith('#work'));
  const journal = ['paper', 'clinical', 'case', 'review'].includes(r.kind) && !r.key.startsWith('src-nbk');
  if (!work?.genre || (work['@type'] === 'ScholarlyArticle') !== journal || Boolean(work.isPartOf) !== journal)
    fail(r.key + ': incorrect scholarly metadata');
  if (r.kind === 'registry') {
    const id = r.url.match(/NCT\d{8}|ACTRN\d{14}/)?.[0];
    if (!id || !description?.includes(id) || !work?.identifier?.some(i => i.value === id))
      fail(r.key + ': trial identifier missing from snippet or schema');
  }
  // The atlas export and the paper page must agree on every deposited structure.
  const expectedLinks = atlas.filter(row => row.pmid && row.pmid === r.pmid).map(row => row.pdb_url);
  const section = nodes.find(el => attr(el, 'aria-labelledby') === 'paper-structures');
  if (Boolean(section) !== Boolean(expectedLinks.length)) fail(r.key + ': unexpected or missing structure list');
  if (section) {
    const links = descendants(section).filter(el => el.tagName === 'a').map(el => attr(el, 'href'));
    expectedLinks.push('/structures?q=' + r.pmid + '#receptor-structures');
    if (JSON.stringify(links.sort()) !== JSON.stringify(expectedLinks.sort()))
      fail(r.key + ': structure links differ from the atlas');
  }
  const guide = sourceGuides.get(r.key);
  if (guide) {
    const url = guide.url ?? byKey.get(guide.key)?.url;
    if (!url || !nodes.some(el => attr(el, 'data-source-guide') !== undefined && attr(el, 'href') === url))
      fail(r.key + ': missing evidence companion link');
  }
  const file = `dist/literature/${r.key}/index.html`;
  const notices = corrections.filter(c => c.key === r.key);
  const panel = nodes.find(el => attr(el, 'id') === 'publication-notices');
  if (!!panel !== !!notices.length) fail(r.key + ': unexpected or missing journal notices');
  if (panel) {
    const elements = descendants(panel);
    const text = elements.filter(n => n.nodeName === '#text').map(n => n.value).join('');
    for (const c of notices) {
      const url = 'https://pubmed.ncbi.nlm.nih.gov/' + (c.pmid || r.pmid) + '/';
      if (!text.includes(c.citation) || !elements.some(el => attr(el, 'href') === url))
        fail(r.key + ': missing correction citation or source');
    }
  }
  if (statSync(file).size >= 90 * 1024) fail(`${file} is ${statSync(file).size} bytes (cap 90 KB)`);
  if (publishedSourceDois.has(r.key) || publishedSourcePmids.has(r.key)) {
    const links = new Set(nodes.map(el => attr(el, 'href')));
    for (const url of [r.url, r.pmid && `https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`,
      r.doi && 'https://doi.org/' + r.doi, r.pmcid && `https://pmc.ncbi.nlm.nih.gov/articles/${r.pmcid}/`]) {
      if (url && !links.has(url)) fail(`${r.key}: missing source link ${url}`);
    }
  }
  if (clinicalLandmarks.has(r.key)) {
    const study = trialDisclosure(r.key);
    if (!study?.cohort || !study.funding || !nodes.some(el => attr(el, 'id') === 'trial-details'))
      fail(`${r.key}: missing trial disclosures`);
    const ids = new Set();
    for (const trial of study?.registrations ?? []) {
      if (!/^NCT\d{8}$/.test(trial.id) || ids.has(trial.id) || !trial.endpoint || !trial.sponsor ||
          !Number.isInteger(trial.enrollment) || trial.enrollment <= 0 ||
          !nodes.some(el => attr(el, 'href') === registryUrl(trial.id)))
        fail(`${r.key}: incomplete or duplicated registration ${trial.id}`);
      ids.add(trial.id);
    }
  }
  const related = nodes.filter(el => attr(el, 'data-related-record') !== undefined)
    .map(el => (attr(el, 'href') ?? '').replace(/^\/literature\//, ''));
  const pick = readingPairs.get(r.key);
  if (pick && !related.includes(pick)) fail(r.key + ': missing editorial suggestion ' + pick);
  const expected = relatedResearch(r.key).map(item => item.record.key);
  if (!related.length || related.length > 3 || new Set(related).size !== related.length ||
      JSON.stringify(related) !== JSON.stringify(expected)) fail(`${r.key}: incorrect related research links`);
  for (const key of related) {
    const peer = byKey.get(key);
    if (!peer || key === r.key || key === landmarks.get(r.key)?.next) {
      fail(`${r.key}: invalid or repeated suggestion ${key}`);
      continue;
    }
    const tagged = ['receptors', 'compounds', 'indications'].some(field =>
      r[field]?.some(tag => peer[field]?.includes(tag)));
    if (!tagged && !citedBy.get(r.key)?.some(path => citations[path].includes(key)))
      fail(`${r.key}: no shared topic or citing article with ${key}`);
  }
  if (nodes.some(el => attr(el, 'data-excerpt-link') && attr(el, 'href')?.includes('#ref-')))
    fail(r.key + ': citation excerpt fell back to the page title');
  const listed = nodes.filter((el) => attr(el, 'data-citing-page') !== undefined).map((el) => attr(el, 'data-citing-page'));
  if (JSON.stringify(listed) !== JSON.stringify(citedBy.get(r.key))) fail(`/literature/${r.key}: "Cited on" lists ${listed.length} pages, store has ${citedBy.get(r.key)?.length}`);
  for (const el of nodes.filter((n) => attr(n, 'data-excerpt') !== undefined)) {
    const text = descendants(el).filter((n) => n.nodeName === '#text').map((n) => n.value).join('').replace(/\s+/g, ' ').trim();
    const sentences = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) ?? [];
    if (text.endsWith('?')) fail(r.key + ': citation excerpt ends in a question');
    if (!text) fail(`/literature/${r.key}: empty excerpt for ${attr(el, 'data-excerpt')}`);
    if (sentences.length > 2) fail(`/literature/${r.key}: excerpt for ${attr(el, 'data-excerpt')} has ${sentences.length} sentences`);
  }
}
for (const c of corrections) if (!byKey.has(c.key)) fail('Unknown corrected paper ' + c.key);
for (const key of readingPairs.keys()) if (!byKey.has(key)) fail('Unknown editorial source ' + key);
for (const key of recordPages.keys()) if (!byKey.has(key)) fail(`record page /literature/${key} has no record`);
for (const { path, el } of citedLines) {
  const href = attr(el, 'href') ?? '';
  const key = href.replace(/^\/literature\//, '');
  const n = Number(attr(el, 'data-cited-by'));
  if (!byKey.has(key)) fail(`${path}: "Cited by" links unknown record ${href}`);
  else if (n !== citedBy.get(key).length) fail(`${path}: "Cited by ${n}" for ${key}, store has ${citedBy.get(key).length}`);
}
const contentLists = Object.keys(cited).length;
const pagesWithLines = new Set(citedLines.map((c) => c.path)).size;
if (pagesWithLines !== contentLists) fail(`"Cited by" lines on ${pagesWithLines} pages, ${contentLists} pages have reference lists`);

// ---- saved views and exports ---------------------------------------------------------
const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
const featured = new Set(views.filter(v => v.filter.receptor).flatMap(v => v.reading.map(r => r.key)));
for (const key of clinicalLandmarks.keys()) {
  if (featured.has(key) || !byKey.has(key)) fail(`${key}: duplicate or unknown clinical landmark`);
  featured.add(key);
}
for (const r of references) {
  if (r.grade === 'rct' && !clinicalLandmarks.has(r.key)) fail(`${r.key}: missing randomized trial commentary`);
}
const hub = readFileSync('dist/literature/index.html', 'utf8');
for (const key of featured) {
  if (!landmarks.has(key) || !hub.includes(`href="/literature/${key}#landmark"`)) fail(`${key}: missing landmark or hub link`);
}
for (const [key, note] of landmarks) {
  if (!featured.has(key) || note.next === key || !landmarks.has(note.next)) fail(`${key}: invalid landmark connection`);
  const html = readFileSync(`dist/literature/${key}/index.html`, 'utf8');
  if (!html.includes('id="landmark"') || !html.includes(`href="/literature/${note.next}#landmark"`))
    fail(`${key}: missing rendered note or next paper`);
}
const systemPage = readFileSync('dist/system/index.html', 'utf8');
for (const { id, anchor, keys } of pathwayCollections) {
  const view = views.find(v => v.slug === id);
  const path = '/literature/view/' + id;
  if (view?.filter.pathway !== id || new Set(view.reading.map(r => r.key)).size < 3)
    fail(id + ': missing pathway collection or reading guide');
  if (new Set(keys).size !== keys.length) fail(id + ': duplicate pathway record');
  for (const key of keys) {
    if (!recordPages.get(key)?.some(n => attr(n, 'href') === path))
      fail(id + ': missing record or collection backlink for ' + key);
  }
  if (![hub, systemPage].every(html => html.includes('href="' + path + '"')) ||
      !sitemap.includes('<loc>https://melanocortin.com' + path + '</loc>') ||
      !readFileSync('dist' + path + '/index.html', 'utf8').includes('href="/system#' + anchor + '"'))
    fail(id + ': missing pathway link or sitemap entry');
}
for (const slug of ligandCollections) {
  const view = views.find(v => v.slug === slug);
  const path = `/literature/view/${slug}`;
  if (view?.filter.ligand !== slug || new Set(view.reading.map(r => r.key)).size < 3)
    fail(`${slug}: missing ligand collection or reading guide`);
  const keys = selectedLigandRecords[slug] ?? [];
  if (keys.some(key => !byKey.has(key)) || new Set(keys).size !== keys.length)
    fail(`${slug}: unknown or repeated ligand record`);
  if (!hub.includes(`href="${path}"`) || !sitemap.includes(`<loc>https://melanocortin.com${path}</loc>`) ||
      !view?.articles.includes('/' + slug) || !readFileSync(`dist${path}/index.html`, 'utf8').includes(`href="/${slug}"`))
    fail(`${slug}: missing ligand links or sitemap entry`);
}
const trialCsv = readFileSync('dist/literature/trials.csv', 'utf8').trim().split(/\r?\n/).slice(1);
if (!hub.includes(`href="${tracker}"`) || !sitemap.includes(`<loc>https://melanocortin.com${tracker}</loc>`) ||
    tracked.size !== trials.length || trialCsv.length !== trials.length) fail('Incomplete trial tracker or CSV');
for (const id of reportingNotes.keys()) {
  if (!tracked.has(id)) fail(`${id}: reporting note without a trial`);
}
for (const [index, t] of trials.entries()) {
  if (t.reporting && !trialCsv[index]?.includes(t.reporting.text.replaceAll('"', '""')))
    fail(`${t.id}: missing reporting note in export`);
  const links = tracked.get(t.id);
  const registry = registryUrl(t.id);
  if (t.reporting?.report && !links?.has(t.reporting.report.url)) fail(`${t.id}: missing reporting source`);
  if (!trialCsv[index]?.startsWith(t.id + ',') || !links?.has(registry) || !links.has(t.source) ||
      links.has(registry + '?tab=results') !== t.posted ||
      !links.has('/literature/' + t.key + (t.paper ? '#landmark' : '')) ||
      !recordPages.get(t.key)?.some(n => attr(n, 'href') === tracker + '#' + t.id))
    fail(`${t.id}: incomplete trial links or export`);
}
for (const r of references.filter(r => r.url.startsWith('https://clinicaltrials.gov/study/'))) {
  if (!trials.some(t => t.key === r.key && r.url.startsWith(registryUrl(t.id)))) fail('Untracked registry ' + r.key);
}
if (!hub.includes(`href="${trialsPath}"`) || !sitemap.includes(`<loc>https://melanocortin.com${trialsPath}</loc>`))
  fail('Missing negative trials guide in library or sitemap');
for (const { slug, sources } of trialCases) {
  const target = trialsPath + '#' + slug;
  const links = trialLinks.get(slug);
  if (!links?.has('/' + slug) || !sources.length ||
      !readFileSync(`dist/${slug}/index.html`, 'utf8').includes(`href="${target}"`))
    fail(`${slug}: incomplete trial guide navigation`);
  for (const { key } of sources) {
    const source = Object.values(cited).flat().find(c => c.key === key);
    if (!source || !links?.has(source.url) || !links.has('/literature/' + key) ||
        !recordPages.get(key)?.some(n => attr(n, 'href') === target))
      fail(`${slug}: missing trial source or return link for ${key}`);
    for (const r of trialDisclosure(key)?.registrations ?? []) {
      if (!links?.has(registryUrl(r.id))) fail(`${slug}: missing registration ${r.id}`);
    }
  }
}
const gapsPath = '/literature/evidence-gaps';
const guide = readFileSync(`dist${gapsPath}/index.html`, 'utf8');
if (!hub.includes(`href="${gapsPath}"`) || !sitemap.includes(`<loc>https://melanocortin.com${gapsPath}</loc>`))
  fail('Missing evidence guide in library or sitemap');
for (const id of receptorIds) {
  const slug = id.toLowerCase();
  const path = `/literature/view/${slug}`;
  const view = views.find(v => v.slug === slug);
  if (view?.filter.receptor !== id || new Set(view.reading.map(r => r.key)).size < 3)
    fail(`${id}: missing receptor collection or reading guide`);
  const hasLink = (from, to) => readFileSync(`dist${from}/index.html`, 'utf8').includes(`href="${to}"`);
  if (!hasLink('/literature', path) || !hasLink(`/receptors/${slug}`, path) || !hasLink(path, `/receptors/${slug}`))
    fail(`${id}: missing library or reciprocal receptor link`);
  if (!hasLink('/literature/timeline', path + '#timeline') || !hasLink(`/receptors/${slug}`, path + '#timeline'))
    fail(`${id}: missing timeline entry point`);
  const html = readFileSync(`dist${path}/index.html`, 'utf8');
  const gap = evidenceGaps.find(g => g.receptor === id);
  const section = guide.split(`<section aria-labelledby="${slug}"`)[1]?.split('</section>')[0];
  if (!section || !gap || new Set(gap.studies.map(s => s.key)).size < 2 ||
      !hasLink(path, gapsPath + '#' + slug) || !section.includes(`href="${path}#timeline"`))
    fail(`${id}: missing evidence comparison or timeline link`);
  for (const pathway of pathwayCollections.filter(p => p.gap === slug)) {
    const collection = '/literature/view/' + pathway.id;
    if (!section?.includes(`href="${collection}"`) || !hasLink(collection, gapsPath + '#' + slug) ||
        !gap?.studies.every(study => pathway.keys.includes(study.key)))
      fail(pathway.id + ': missing reciprocal evidence link or comparison study');
  }
  for (const { key } of gap?.studies ?? []) {
    if (!section?.includes(`href="/literature/${key}"`) || !hasLink('/literature/' + key, gapsPath + '#' + slug))
      fail(`${id}: missing evidence comparison link for ${key}`);
  }
  const { events, question } = receptorTimelines[id];
  if (events.length < 5 || !html.includes(question)) fail(`${id}: incomplete timeline`);
  let previous = -1;
  for (const { key, url } of events) {
    const index = html.indexOf(`id="${key}"`);
    const item = html.slice(index, html.indexOf('</li>', index));
    if (index <= previous || !item.includes(`href="/literature/${key}"`) || !item.includes(`href="${url}"`) ||
        !hasLink(`/literature/${key}`, path + '#' + key))
      fail(`${id}: missing, unlinked or out-of-order milestone ${key}`);
    previous = index;
  }
  if (!sitemap.includes(`<loc>https://melanocortin.com${path}</loc>`)) fail(`${id}: collection absent from sitemap`);
}
for (const view of views) {
  const collection = readFileSync(`dist/literature/view/${view.slug}/index.html`, 'utf8');
  for (const key of clinicalLandmarks.keys()) {
    if (collection.includes(`href="/literature/${key}#landmark"`) !== matchesView(byKey.get(key), view.filter))
      fail(`${view.slug}: incorrect clinical study link for ${key}`);
  }
  const next = view.followUp;
  if (!view.description.includes('?') || !collection.includes('id="records"') ||
      !collection.includes(`href="/literature/${next.key}"`) ||
      !collection.includes(`href="/literature/view/${next.collection}"`) ||
      view.reading.some(item => item.key === next.key))
    fail(view.slug + ': missing or repeated follow-up reading');
  for (const path of view.articles) {
    if (!cited[path] || !readFileSync(`dist${path}/index.html`, 'utf8').includes(`href="/literature/view/${view.slug}"`))
      fail(`${path}: missing collection link to ${view.slug}`);
  }
  for (const key of Object.keys(view.filter)) if (!VIEW_FILTER_KEYS.includes(key)) fail(`view ${view.slug}: unknown filter key ${key}`);
  if (!references.some((r) => matchesView(r, view.filter))) fail(`view ${view.slug} matches no records`);
  const expected = references.filter(r => matchesView(r, view.filter)).sort(byStrength).map(r => r.key);
  const base = 'dist/literature/view/' + view.slug;
  const csvKeys = readFileSync(base + '.csv', 'utf8').trim().split(/\r?\n/).slice(1).map(row => row.split(',', 1)[0]);
  const bibKeys = [...readFileSync(base + '.bib', 'utf8').matchAll(/^@\w+\{([^,]+),$/gm)].map(m => m[1]);
  for (const [ext, keys] of [['csv', csvKeys], ['bib', bibKeys]]) {
    if (keys.length !== expected.length || keys.some((key, i) => key !== expected[i]))
      fail(view.slug + '.' + ext + ': exported records or order differ from the collection');
  }
}
const bib = existsSync('dist/literature/library.bib') ? readFileSync('dist/literature/library.bib', 'utf8') : '';
const csv = existsSync('dist/literature/library.csv') ? readFileSync('dist/literature/library.csv', 'utf8') : '';
const bibKeys = [...bib.matchAll(/^@\w+\{([^,]+),$/gm)].map((m) => m[1]);
if (bibKeys.length !== references.length || new Set(bibKeys).size !== bibKeys.length) fail(`library.bib has ${bibKeys.length} entries for ${references.length} records`);
const csvRows = csv.split('\r\n').filter(Boolean).length - 1;
if (csvRows !== references.length) fail(`library.csv has ${csvRows} rows for ${references.length} records`);

if (errors.length) {
  console.error(`check-references: ${errors.length} problem(s)`);
  for (const e of errors.slice(0, 60)) console.error('  ✗ ' + e);
  process.exit(1);
}
const unresolved = references.filter((r) => r.unresolved).length;
console.log(`check-references: ${references.length} records, ${citationCount} citations on ${Object.keys(cited).length} pages, ` +
  `0 orphans, ${unresolved} unresolved, ${references.length} record pages, positions match the snapshot.`);
