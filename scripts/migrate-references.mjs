// One-time migration of per-page reference arrays into the canonical store.
//
//   npm run build                         # on the pre-migration tree
//   node --import ./scripts/ts-resolve.mjs scripts/migrate-references.mjs --from dist
//
// Reads every rendered reference list (what each page's <References> actually
// received, including the two computed lists on /genetics and /binding-matrix),
// resolves identifiers that are present in the citation itself (PMID or DOI in
// the URL or source text; PMCID), merges citations of the same work, and writes:
//
//   src/data/references.ts          canonical records, one per work
//   src/data/citations.ts           page path → ordered citations (key + verbatim text)
//   scripts/references-baseline.json the pre-migration path → [refs] snapshot
//
// Identity: union of PMID, DOI, PMCID, normalised URL and folded title + year.
// Two different PMIDs or DOIs in one group, or one PMID/DOI with different
// titles or years, is a hard error unless scripts/reference-resolutions.json
// records a reviewed resolution for that group. Nothing is fetched: a record
// with no PMID or DOI in its citation ships with `unresolved` set.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extractReferences } from './reference-lists.mjs';
import { gradeFor } from '../src/data/evidence.ts';
import { KIND_OF_GRADE, fold, buildSynonyms, canonicalize } from '../src/lib/literature.ts';
import { compounds } from '../src/data/compounds.ts';
import { CONDITIONS } from '../src/data/conditions.ts';

const from = process.argv[process.argv.indexOf('--from') + 1];
if (!process.argv.includes('--from') || !from) {
  console.error('usage: node scripts/migrate-references.mjs --from <pre-migration dist>');
  process.exit(2);
}
const VERIFIED = process.env.REFERENCES_VERIFIED ?? new Date().toISOString().slice(0, 7);
const resolutions = JSON.parse(readFileSync('scripts/reference-resolutions.json', 'utf8'));
const synonyms = buildSynonyms(compounds);
const titleKey = (t) => canonicalize(t, synonyms);

const baseline = await extractReferences(from);
const items = [];
for (const [path, list] of Object.entries(baseline)) for (const r of list) items.push({ path, ...r });

// ---- identifiers present in the citation -----------------------------------
function identifiers(r) {
  const text = [r.source ?? '', r.citation ?? '', r.title ?? ''].join(' ');
  const url = decodeURIComponent(r.url);
  const pmid = r.pmid ? String(r.pmid)
    : url.match(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\/?$/)?.[1] ?? text.match(/\bPMID:?\s*(\d{5,9})\b/)?.[1];
  const doi = (url.match(/\b(10\.\d{4,9}\/[^\s?#]+)/)?.[1] ?? text.match(/\bdoi:?\s*(10\.\d{4,9}\/\S+)/i)?.[1])
    ?.replace(/[.,;)]+$/, '').replace(/\/(?:full|abstract|pdf|epdf)$/, '');
  const pmcid = (url + ' ' + text).match(/\b(PMC\d+)\b/)?.[1];
  return { pmid, doi, pmcid };
}
const normUrl = (u) => u.replace(/^https?:\/\/(?:www\.)?/, '').replace(/^ncbi\.nlm\.nih\.gov\/pmc\/articles\//, 'pmc.ncbi.nlm.nih.gov/articles/').replace(/\/$/, '');

// Structured fields of a citation-form entry ("Author et al. Title. Journal (Year). Note").
function parseCitation(c) {
  const m = c.match(/^(.*?(?: et al\.|\.)) (.+?)\. ([^.]+?) \((\d{4})\)\.?\s*(.*)$/);
  if (!m) throw new Error('Cannot parse citation: ' + c);
  return { authors: m[1].replace(/\.$/, ''), title: m[2] + '.', source: m[3], year: m[4] };
}
for (const it of items) {
  Object.assign(it, identifiers(it));
  it.fields = it.citation ? parseCitation(it.citation) : { authors: it.authors, title: it.title, source: it.source, year: it.year };
}

// ---- union-find over identity tokens ---------------------------------------
const parent = new Map();
const find = (x) => { while (parent.get(x) !== x) x = parent.get(x); return x; };
const union = (a, b) => { for (const x of [a, b]) if (!parent.has(x)) parent.set(x, x); parent.set(find(a), find(b)); };
for (const it of items) {
  const tokens = [
    it.pmid && 'pmid:' + it.pmid,
    it.doi && 'doi:' + it.doi.toLowerCase(),
    it.pmcid && 'pmc:' + it.pmcid,
    'url:' + normUrl(it.url),
    // A sponsor page that reprints a paper's title is a different record.
    'ty:' + titleKey(it.fields.title) + '|' + it.fields.year + '|' + gradeFor(it.url),
  ].filter(Boolean);
  it.token = tokens[0];
  for (const t of tokens) union(tokens[0], t);
}
const groups = Map.groupBy(items, (it) => find(it.token));

// ---- build records ---------------------------------------------------------
const errors = [];
const records = [];
const keyOf = new Map();
const receptorPage = (p) => p.match(/^\/receptors\/mc([1-5])r$/)?.[1];
const compoundPage = new Map(compounds.map((c) => [c.href, c.id]));
const conditionPage = new Map(CONDITIONS.filter((c) => c.dedicated).map((c) => [c.href, c.href.slice(1)]));
const compoundTokens = new Map(compounds.map((c) => [c.id.replace(/-/g, ''), c.id]));
const slug = (s) => fold(s).split(' ').filter((w) => !['a', 'an', 'the', 'of', 'and', 'in', 'for', 'on', 'to', 'with'].includes(w)).slice(0, 6).join('-');
const used = new Set();

for (const group of groups.values()) {
  const one = (field) => [...new Set(group.map((g) => g[field]).filter(Boolean))];
  const tokens = new Set(group.flatMap((g) => [g.pmid && 'pmid:' + g.pmid, g.doi && 'doi:' + g.doi.toLowerCase(), g.pmcid && 'pmc:' + g.pmcid, 'url:' + normUrl(g.url)]).filter(Boolean));
  const resolution = Object.entries(resolutions).find(([id]) => tokens.has(id))?.[1] ?? {};
  const wrong = new Set(resolution.wrongIdentifiers ?? []);
  let [pmids, dois, pmcids] = [one('pmid'), one('doi'), one('pmcid')];
  dois = [...new Map(dois.map((d) => [d.toLowerCase(), d])).values()];
  pmids = pmids.filter((p) => !wrong.has('pmid:' + p));
  dois = dois.filter((d) => !wrong.has('doi:' + d.toLowerCase()));
  if (resolution.pmid) pmids = [resolution.pmid];
  const ident = pmids[0] ? 'pmid:' + pmids[0] : dois[0] ? 'doi:' + dois[0] : pmcids[0] ? 'pmc:' + pmcids[0] : 'url:' + normUrl(group[0].url);
  if (pmids.length > 1) errors.push(`${ident}: several PMIDs in one work: ${pmids}`);
  if (dois.length > 1) errors.push(`${ident}: several DOIs in one work: ${dois}`);

  // Canonical text: the most cited form, ties to the shortest title.
  const forms = Map.groupBy(group, (g) => JSON.stringify(g.fields));
  const primary = [...forms.values()].sort((a, b) => b.length - a.length || a[0].fields.title.length - b[0].fields.title.length)[0][0].fields;
  const title = resolution.title ?? primary.title;
  const years = [...new Set(group.map((g) => g.fields.year))];
  const titles = [...new Set(group.map((g) => titleKey(g.fields.title)))];
  const strong = pmids.length || dois.length;
  if (years.length > 1 && !resolution.year) errors.push(`${ident}: cited with different years ${years.join(', ')} (${group.map((g) => g.path).join(', ')})`);
  if (strong && titles.length > 1) {
    const accepted = new Set([titleKey(title), ...(resolution.titles ?? []).map(titleKey)]);
    const citationForm = (t) => group.some((g) => g.citation && titleKey(g.fields.title) === t);
    const odd = titles.filter((t) => !accepted.has(t) && !(citationForm(t) && titles.some((u) => u !== t && (u.includes(t) || t.includes(u)))));
    if (odd.length) errors.push(`${ident}: one identifier, different titles: ${titles.join(' | ')}`);
  }
  const grades = [...new Set(group.map((g) => gradeFor(g.url)))];
  if (grades.length > 1) errors.push(`${ident}: citations graded differently: ${grades}`);
  const grade = grades[0];

  // Authors, as cited. A list of "Surname AB" names splits; anything else is one name.
  const rawAuthors = primary.authors.replace(/\.$/, '');
  const person = /^(?:(?:van|von|de|der|den|del|da|di|le|la|al)[- ])*[\p{Lu}][\p{L}'’ -]*\s[\p{Lu}](?:[\p{Lu}-]{0,4})(?: Jr| Sr| II| III)?$/u;
  const [people, ...publisher] = rawAuthors.split(' / ');
  const etAl = /,? et al\.?$/.test(people);
  const names = people.replace(/\.$/, '').replace(/,? et al\.?$/, '').split(/, /);
  const authors = names.every((n) => person.test(n))
    ? [...names, ...(etAl ? ['et al.'] : []), ...publisher.map((x) => x.replace(/\.$/, ''))] : [rawAuthors];

  // Journal, volume(issue) and pages when the source reads as a journal citation.
  // Per-page annotations follow an em dash; the canonical source omits them.
  const src = primary.source.split(' — ')[0].trim();
  const j = src.match(/^(.+?)\.?\s+(\d+[A-Za-z]?(?:\s?\([^)]+\))?)\s*:\s*([A-Za-z]?\d+[A-Za-z]?(?:[–-][A-Za-z]?\d+[A-Za-z]?)?)\.?(?:\s|$)/);
  const source = j ? j[1].trim() : src.replace(/\s*\bPMID:?\s*\d+\.?/g, '').replace(/\s*\bdoi:?\s*\S+/gi, '').replace(/\.$/, '').trim() || src;

  // Key.
  const nct = group.map((g) => g.url.match(/\b(NCT\d{8})\b/)?.[1]).find(Boolean);
  const nbk = group.map((g) => g.url.match(/\b(NBK\d+)\b/)?.[1]).find(Boolean);
  let key;
  if (pmids[0]) key = 'pmid-' + pmids[0];
  else if (dois[0]) key = 'doi-' + dois[0].toLowerCase().split('/').slice(1).join('-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + createHash('sha1').update(dois[0].toLowerCase()).digest('hex').slice(0, 6);
  else key = 'src-' + (pmcids[0] ?? nct ?? nbk ?? slug(title) + '-' + (resolution.year ?? years[0])).toLowerCase();
  if (used.has(key)) {
    let n = 2;
    while (used.has(key + '-' + n)) n++;
    key += '-' + n;
  }
  used.add(key);

  const url = dois[0] ? 'https://doi.org/' + dois[0]
    : pmids[0] ? `https://pubmed.ncbi.nlm.nih.gov/${pmids[0]}/`
    : pmcids[0] ? `https://pmc.ncbi.nlm.nih.gov/articles/${pmcids[0]}/`
    : [...Map.groupBy(group, (g) => g.url)].sort((a, b) => b[1].length - a[1].length)[0][0];

  // Tags: entity pages that cite the work, plus receptors and compounds named in its title.
  const canonTitle = ' ' + titleKey(title) + ' ';
  const receptors = new Set();
  const compoundIds = new Set();
  const indications = new Set();
  for (const g of group) {
    if (receptorPage(g.path)) receptors.add('MC' + receptorPage(g.path) + 'R');
    if (compoundPage.has(g.path)) compoundIds.add(compoundPage.get(g.path));
    if (conditionPage.has(g.path)) indications.add(conditionPage.get(g.path));
  }
  for (const m of canonTitle.matchAll(/ mc([1-5])r(?= )/g)) receptors.add('MC' + m[1] + 'R');
  for (const [token, id] of compoundTokens) if (canonTitle.includes(' ' + token + ' ')) compoundIds.add(id);

  const kindLabel = { label: 'Regulatory document', registry: 'Trial registry record', release: 'Press release', record: 'Database record',
    model: 'Model', abstract: 'Conference abstract', notice: 'Agency notice', report: 'Secondary report', sponsor: 'Sponsor material',
    paper: 'Publisher page', review: 'Publisher page', clinical: 'Publisher page', case: 'Publisher page' }[KIND_OF_GRADE[grade]];
  const archived = group.every((g) => g.url.startsWith('https://web.archive.org/')) ? ' (archived copy)' : '';
  const unresolved = pmids[0] || dois[0] ? undefined
    : pmcids[0] ? `PubMed Central article ${pmcids[0]}; the citation gives no PMID or DOI`
    : nbk ? `NCBI Bookshelf chapter ${nbk}; the citation gives no PMID or DOI`
    : nct ? `${kindLabel} ${nct}; registries carry no PMID or DOI`
    : `${kindLabel}${archived}; the citation gives no PMID or DOI`;

  const notes = [resolution.reason, years.length > 1 && `Cited with years ${years.join(' and ')}.`,
    titles.length > 1 && `Cited under ${titles.length} title forms; each page keeps its own wording.`].filter(Boolean).join(' ') || undefined;

  const record = {
    key, authors, title, source, year: Number(resolution.year ?? years[0]),
    ...(j ? { volume: j[2].replace(/\s+/g, ''), pages: j[3] } : {}),
    ...(pmids[0] ? { pmid: pmids[0] } : {}), ...(dois[0] ? { doi: dois[0] } : {}), ...(pmcids[0] ? { pmcid: pmcids[0] } : {}),
    url, grade, kind: KIND_OF_GRADE[grade],
    ...(receptors.size ? { receptors: [...receptors].sort() } : {}),
    ...(compoundIds.size ? { compounds: [...compoundIds].sort() } : {}),
    ...(indications.size ? { indications: [...indications].sort() } : {}),
    verified: VERIFIED,
    ...(unresolved ? { unresolved } : {}),
    ...(notes ? { notes } : {}),
  };
  records.push(record);
  for (const g of group) keyOf.set(g, key);
}
for (const id of Object.keys(resolutions)) {
  if (![...groups.values()].some((g) => g.some((it) => [it.pmid && 'pmid:' + it.pmid, it.doi && 'doi:' + it.doi.toLowerCase(), it.pmcid && 'pmc:' + it.pmcid, 'url:' + normUrl(it.url)].includes(id)))) {
    errors.push(`resolution ${id} matches no citation`);
  }
}
if (errors.length) {
  console.error('migrate-references: ' + errors.length + ' unresolved collision(s)');
  for (const e of errors) console.error('  ✗ ' + e);
  process.exit(1);
}

// ---- write -----------------------------------------------------------------
records.sort((a, b) => a.key.localeCompare(b.key));
const banner = '// Generated by scripts/migrate-references.mjs, then maintained by hand.\n// See docs/literature-explorer.md for identity rules and guards.\n';
writeFileSync('src/data/references.ts', banner + `import type { Grade } from './evidence';
import type { ReceptorId } from './ligands';
import type { ReferenceKind } from '../lib/literature';

/** The site's evidence grade union from evidence.ts, unchanged. */
export type EvidenceGrade = Grade;
export type { ReceptorId };
/** Compound ids in compounds.ts. */
export type CompoundId = ${compounds.map((c) => `'${c.id}'`).join(' | ')};
/** Dedicated condition pages in conditions.ts, by slug. */
export type ConditionId = ${[...conditionPage.values()].map((c) => `'${c}'`).join(' | ')};

export type ReferenceRecord = {
  key: string;                  // pmid-<id> | doi-<slughash> | src-<slug>
  authors: string[]; title: string; source: string; year: number;
  volume?: string; pages?: string;
  pmid?: string; doi?: string; pmcid?: string;
  url: string;                  // doi.org > pubmed > primary
  grade: EvidenceGrade;
  kind: ReferenceKind;
  receptors?: ReceptorId[]; compounds?: CompoundId[]; indications?: ConditionId[];
  verified: string;             // YYYY-MM: identity and metadata last checked against the citing pages
  unresolved?: string;          // reason a canonical ID is absent
  notes?: string;
};

export const references: ReferenceRecord[] = [
${records.map((r) => '  ' + JSON.stringify(r) + ',').join('\n')}
];

export const referenceByKey = new Map(references.map((r) => [r.key, r]));
`);

const cited = Object.fromEntries(Object.entries(baseline).map(([path, list]) => [path, list.map((r) => {
  const it = items.find((i) => i.path === path && i.n === r.n);
  const text = r.citation !== undefined
    ? { citation: r.citation, pmid: r.pmid, url: r.url }
    : { authors: r.authors, title: r.title, source: r.source, year: r.year, url: r.url };
  return { key: keyOf.get(it), ...text };
})]));
writeFileSync('src/data/citations.ts', banner + `// Each page's bibliography in its published order. Position N renders as
// #ref-N, so never reorder or remove an entry without renumbering the page.
// The text fields are the page's own wording for the work and render verbatim;
// identity and metadata live in references.ts under \`key\`.

export type Citation =
  | { key: string; authors: string; title: string; source: string; year: string; url: string }
  | { key: string; citation: string; pmid: number; url: string };

export const cited: Record<string, readonly Citation[]> = {
${Object.entries(cited).map(([path, list]) => `  ${JSON.stringify(path)}: [\n${list.map((c) => '    ' + JSON.stringify(c) + ',').join('\n')}\n  ],`).join('\n')}
};

/** Page path → ordered reference keys. */
export const citations: Record<string, readonly string[]> = Object.fromEntries(
  Object.entries(cited).map(([path, list]) => [path, list.map((c) => c.key)]),
);

/** 1-based position of a cited URL on a page, for pages that number citations from data. */
export function citationNumber(path: string, url: string): number {
  const n = (cited[path] ?? []).findIndex((c) => c.url === url) + 1;
  if (!n) throw new Error(\`\${path} does not cite \${url}\`);
  return n;
}

/** Pages citing each key, in page order. */
export const citedBy: Map<string, string[]> = new Map();
for (const [path, keys] of Object.entries(citations)) {
  for (const key of new Set(keys)) citedBy.set(key, [...(citedBy.get(key) ?? []), path]);
}
`);
writeFileSync('scripts/references-baseline.json', JSON.stringify(
  Object.fromEntries(Object.entries(baseline).map(([p, list]) => [p, list.map((r) => ({ ...r, key: cited[p][r.n - 1].key }))])), null, 1) + '\n');

const unresolved = records.filter((r) => r.unresolved);
console.log(`migrate-references: ${items.length} citations on ${Object.keys(baseline).length} pages → ${records.length} records ` +
  `(${records.filter((r) => r.pmid).length} PMID, ${records.filter((r) => !r.pmid && r.doi).length} DOI only, ${unresolved.length} unresolved).`);

// ---- --rewrite-pages: move each page's inline array into the store ---------
// Parses the page frontmatter with the TypeScript compiler, checks every
// literal entry against the rendered list it produced, then removes the array
// and lets <References /> read the store. Computed lists (/genetics,
// /binding-matrix) are edited by hand and asserted against the store.
if (process.argv.includes('--rewrite-pages')) {
  const ts = (await import('typescript')).default;
  const { readdirSync } = await import('node:fs');
  const files = readdirSync('src/pages', { recursive: true }).filter((f) => String(f).endsWith('.astro')).map((f) => 'src/pages/' + f);
  let rewritten = 0;
  for (const file of files) {
    let source = readFileSync(file, 'utf8');
    if (!source.includes('<References items={references} />') || file.endsWith('/genetics.astro')) continue;
    const path = '/' + file.slice('src/pages/'.length).replace(/\.astro$/, '').replace(/(^|\/)index$/, '');
    const start = source.indexOf('---') + 3;
    const end = source.indexOf('\n---', start);
    const front = source.slice(start, end);
    const sf = ts.createSourceFile(file + '.ts', front, ts.ScriptTarget.Latest, true);
    const statement = sf.statements.find((s) => ts.isVariableStatement(s) &&
      s.declarationList.declarations[0].name.getText(sf) === 'references');
    const array = statement?.declarationList.declarations[0].initializer;
    if (!array || !ts.isArrayLiteralExpression(array)) throw new Error(file + ': no literal references array');
    const rendered = baseline[path];
    if (rendered.length !== array.elements.length) throw new Error(`${file}: ${array.elements.length} entries, ${rendered.length} rendered`);
    array.elements.forEach((el, i) => {
      if (!ts.isObjectLiteralExpression(el)) return; // imported record; checked by its rendered form
      const value = Object.fromEntries(el.properties.map((p) => [p.name.getText(sf), p.initializer.text]));
      for (const field of ['authors', 'title', 'source', 'year', 'url']) {
        if (value[field] !== rendered[i][field]) throw new Error(`${file} [${i + 1}] ${field}: source and rendered text differ`);
      }
    });
    // Remove the statement and the blank line that followed it.
    let from = start + statement.getFullStart();
    let to = start + statement.getEnd();
    while (source[from] === '\n' && source[from - 1] === '\n') from++;
    if (source[to] === '\n' && source[to + 1] === '\n') to++;
    source = source.slice(0, from) + source.slice(to);
    source = source.replace('<References items={references} />', '<References />');
    if (source.includes('references.indexOf(')) {
      source = source.replace(/references\.indexOf\((\w+)\) \+ 1/g, 'citationNumber(Astro.url.pathname, $1.url)')
        .replace(/^(import References from '[^']+';)$/m, (m) => m + "\nimport { citationNumber } from '" + m.match(/'([^']+)\/components\/References\.astro'/)[1] + "/data/citations';");
    }
    // Drop named imports the array was the only user of.
    source = source.replace(/^import \{([^}]+)\} from '([^']+)';$/gm, (_line, names, from) => {
      const kept = names.split(',').map((n) => n.trim()).filter(Boolean)
        .filter((n) => source.split(new RegExp('\\b' + n.replace(/^type /, '') + '\\b')).length > 2);
      return kept.length ? `import { ${kept.join(', ')} } from '${from}';` : '';
    }).replace(/\n\n\n+/g, '\n\n');
    writeFileSync(file, source);
    rewritten++;
  }
  console.log(`migrate-references: rewrote ${rewritten} pages to read the store.`);
}
