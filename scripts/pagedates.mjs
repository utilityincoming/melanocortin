// Regenerate src/data/pagedates.json: one precise last-modified date per page
// URL, from FULL git history, and src/data/pagepublished.json: the date each
// page source was first added (JSON-LD datePublished). Vercel builds from a shallow clone where git
// can't answer for most files, so the build falls back to this manifest.
//
//   npm run pagedates          (run after content changes; commit the result)
//   npm run pagedates -- --check [--exempt-changed-since <ref>]
//
// --check writes nothing and exits 1 when the committed manifest differs from
// full history. A Vercel clone is about 10 commits deep, so git dates the
// newest changes itself and the manifest only has to be right for older ones.
// --exempt-changed-since skips pages whose source changed between <ref> and
// HEAD. Git dates those itself on Vercel, and in a pull request their final
// date is the squash-merge date, which does not exist yet. CI passes HEAD~5,
// half the observed clone depth, so a stale entry fails the check well
// before it can be published.
//
// Refuses to run in a shallow clone, since that would bake in the same bogus
// boundary dates the manifest exists to avoid.
//
// --check also fails on a date collapse: when more than COLLAPSE_SHARE of URLs
// (dist/sitemap.xml if built, else the manifest's pages) share one date, every
// commit that dates at least COMMIT_SHARE of all URLs must be reviewed. Either
// it changed nothing readers see, so it belongs in .git-blame-ignore-revs and
// stops dating pages, or it is a genuine site-wide edit listed in MASS_EDITS
// below. A shallow-clone boundary or an unreviewed sweep fails, by name.
//
// Method: dates are each page source's last commit in full history, skipping
// .git-blame-ignore-revs. The history is complete (293 commits back to
// 2026-06-23; Vercel clones are shallow, CI fetches it whole), so no date is
// inferred from page text. As of 2026-12-20 every page's real last change is
// 2026-12-16, a day of site-wide edits, so the collapse below is genuine.

import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gitAddedDate, gitDate, sourceCommit } from '../src/lib/pagedates.mjs';

const ROOT = process.cwd();
const OUT = join(ROOT, 'src/data/pagedates.json');
const OUT_PUBLISHED = join(ROOT, 'src/data/pagepublished.json');
const PAGES = join(ROOT, 'src/pages');

const shallow = execSync('git rev-parse --is-shallow-repository', { cwd: ROOT }).toString().trim();
if (shallow === 'true') {
  console.error('pagedates: refusing to regenerate from a shallow clone (git fetch --unshallow first)');
  process.exit(1);
}

// Reviewed site-wide edits whose shared date is genuine (full SHA → evidence).
const MASS_EDITS = {
  a5af4b6dd6c96fb9b1193154a57089e1a6fbc326:
    '#275 moved Jump to records into the ligand navigation for accessible target spacing in the shared collection template.',
  ae39f9646c1c70135a7fa4dbf4a72a7c0c235a85:
    '#271 changed the summaries, citation labels and metadata of 304 literature records.',
  '10c44eca5664f4217af4d98a2694918f9b083623':
    '#266 added reciprocal links between the pathway collections and evidence comparisons.',
  f4378703d90ad6f3172e1ee69ed83b2cc54e8a79:
    '#218 created the /literature routes (324 URLs). Its edits to older pages are in .git-blame-ignore-revs.',
  '3f50bd0dd3d3989c1c17880dfc2a05508f65ebd7':
    '#198/#199 rewrote descriptions and removed key-takeaway blocks on about 80 pages.',
  '17f494feadb68f18302af156af72024647e2c1e2':
    '#208 rewrote titles and descriptions and added question guides on 24 condition articles.',
  e71f4af389fa658c6411335252a02ce7f7251552:
    '#235 changed the default citation, its "Cite this paper" / "Cite this record" labels and the citation note on every literature record page (304 URLs).',
};
const COLLAPSE_SHARE = 0.4;
const COMMIT_SHARE = 0.05;

const args = process.argv.slice(2);
const check = args.includes('--check');
const sinceAt = args.indexOf('--exempt-changed-since');
const since = sinceAt === -1 ? null : args[sinceAt + 1];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(astro|mdx?)$/.test(name)) files.push(p);
  }
})(PAGES);

const dates = {};
const firsts = {};
const exempt = new Set();
const exemptFirsts = new Set();
const diffSince = (...flags) =>
  new Set(since ? execFileSync('git', ['diff', '--name-only', ...flags, since, 'HEAD', '--', 'src/pages'], { cwd: ROOT }).toString().split('\n').filter(Boolean) : []);
const changed = diffSince();
const added = diffSince('--no-renames', '--diff-filter=A');
for (const abs of files) {
  const rel = relative(ROOT, abs).split(sep).join('/');
  let route = relative(PAGES, abs).split(sep).join('/').replace(/\.(astro|mdx?)$/, '');
  if (route === '404') continue;
  route = route.replace(/(^|\/)index$/, '');
  const key = route ? `/${route}` : '/';
  if (changed.has(rel)) for (const k of [key, ...expandDynamic(key)]) exempt.add(k);
  if (added.has(rel)) for (const k of [key, ...expandDynamic(key)]) exemptFirsts.add(k);
  const first = gitAddedDate(rel, { trustRoot: true });
  if (first) for (const k of [key, ...expandDynamic(key)]) firsts[k] = first;
  const date = gitDate(rel, { trustRoot: true });
  if (date) {
    dates[key] = date;
    // Concrete sitemap paths, not the bracket filename. A shallow Vercel
    // clone cannot date [ligand].astro, and lastmod() looks the built URL
    // up in this manifest. Without these keys every selectivity page falls
    // through to the 2026-01-01 fallback.
    for (const concrete of expandDynamic(key)) dates[concrete] = date;
  }
}

/**
 * Concrete URLs of the /literature dynamic routes, from the same data and
 * helpers their getStaticPaths use (needs the ts-resolve loader, which the
 * npm scripts pass). Used only to weigh the collapse check by real URLs; the
 * manifest keeps the bracket keys, which lastmod() already falls back to.
 */
async function literatureUrls(key) {
  if (!key.startsWith('/literature/')) return [];
  const { references } = await import('../src/data/references.ts');
  if (key === '/literature/[key]') return references.map((r) => `/literature/${r.key}`);
  // The letter indexes are noindex and outside the sitemap, so they carry no
  // <lastmod> and do not count (inSitemap in astro.config.mjs).
  if (key === '/literature/letter/[letter]') return [];
  if (key === '/literature/view/[slug]') {
    const { views } = await import('../src/data/views.ts');
    return views.map((v) => `/literature/view/${v.slug}`);
  }
  return [];
}

/** Param values for the dynamic routes this site actually builds. */
function expandDynamic(key) {
  if (key === '/selectivity/[ligand]') {
    const src = readFileSync(join(ROOT, 'src/data/binding.ts'), 'utf8');
    return [...src.matchAll(/^\s+id: '([^']+)',/gm)].map((m) => `/selectivity/${m[1]}`);
  }
  if (key === '/selectivity/receptor/[rid]') {
    const src = readFileSync(join(ROOT, 'src/data/ligands.ts'), 'utf8');
    const block = src.match(/export const receptorIds[\s\S]*?\[([^\]]+)\]/);
    if (!block) return [];
    return [...block[1].matchAll(/'([^']+)'/g)].map(
      (m) => `/selectivity/receptor/${m[1].toLowerCase()}`,
    );
  }
  return [];
}

const sorted = Object.fromEntries(Object.entries(dates).sort(([a], [b]) => a.localeCompare(b)));
const next = JSON.stringify(sorted, null, 2) + '\n';
const sortedFirsts = Object.fromEntries(Object.entries(firsts).sort(([a], [b]) => a.localeCompare(b)));
const nextFirsts = JSON.stringify(sortedFirsts, null, 2) + '\n';
let prevFirsts = '';
try {
  prevFirsts = readFileSync(OUT_PUBLISHED, 'utf8');
} catch {}
let prev = '';
try {
  prev = readFileSync(OUT, 'utf8');
} catch {}
if (check) {
  const committed = prev ? JSON.parse(prev) : {};
  const keys = [...new Set([...Object.keys(committed), ...Object.keys(sorted)])].sort();
  const wrong = keys.filter((k) => !exempt.has(k) && committed[k] !== sorted[k]);
  // First-published dates never change once a page exists, so only pages added
  // since <ref> are exempt: theirs is the squash-merge date too.
  const committedFirsts = prevFirsts ? JSON.parse(prevFirsts) : {};
  const firstKeys = [...new Set([...Object.keys(committedFirsts), ...Object.keys(sortedFirsts)])].sort();
  for (const k of firstKeys.filter((k) => !exemptFirsts.has(k) && committedFirsts[k] !== sortedFirsts[k])) {
    console.error(`  ${k}: published manifest ${committedFirsts[k] ?? '(missing)'}, history ${sortedFirsts[k] ?? '(no page)'}`);
    wrong.push(k);
  }
  for (const k of firstKeys.filter((k) => sortedFirsts[k] && sorted[k] && sortedFirsts[k] > sorted[k])) {
    console.error(`  ${k}: first published ${sortedFirsts[k]} after last modified ${sorted[k]}`);
    wrong.push(k);
  }
  for (const k of wrong) console.error(`  ${k}: manifest ${committed[k] ?? '(missing)'}, history ${sorted[k] ?? '(no page)'}`);
  if (wrong.length) {
    console.error(`pagedates: ${wrong.length} stale manifest entr${wrong.length === 1 ? 'y' : 'ies'}. Run \`npm run pagedates\` with full history and commit src/data/pagedates.json and src/data/pagepublished.json.`);
  } else {
    console.log(`pagedates: manifest current (${keys.length} pages, ${exempt.size} dated by git after merge)`);
  }
  const collapsed = await collapse();
  process.exit(wrong.length || collapsed ? 1 : 0);
}
writeFileSync(OUT, next);
console.log(`pagedates: ${Object.keys(sorted).length} pages → ${relative(ROOT, OUT)}${prev === next ? ' (unchanged)' : ''}`);
writeFileSync(OUT_PUBLISHED, nextFirsts);
console.log(`pagedates: ${Object.keys(sortedFirsts).length} first-published dates → ${relative(ROOT, OUT_PUBLISHED)}${prevFirsts === nextFirsts ? ' (unchanged)' : ''}`);

/** Date-collapse check (see the header). Returns true when it fails. */
async function collapse() {
  const sitemap = join(ROOT, 'dist/sitemap.xml');
  const fromSitemap = existsSync(sitemap);
  const urls = fromSitemap
    ? [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    : [...new Set((await Promise.all(Object.keys(sorted).map(async (k) => (k.includes('[') ? [...expandDynamic(k), ...(await literatureUrls(k))] : [k])))).flat())];
  const rows = urls.map((u) => {
    const c = sourceCommit(u);
    return { url: u, date: c?.date ?? sorted[u] ?? '(undated)', hash: c?.hash ?? '(manifest)' };
  });
  const byDate = new Map();
  for (const r of rows) byDate.set(r.date, [...(byDate.get(r.date) ?? []), r]);
  const [date, same] = [...byDate].sort((a, b) => b[1].length - a[1].length)[0];
  const share = same.length / rows.length;
  const source = fromSitemap ? 'dist/sitemap.xml' : 'manifest pages';
  const pct = (n) => `${Math.round((n / rows.length) * 100)}%`;
  if (share <= COLLAPSE_SHARE) {
    console.log(`pagedates: no date collapse (${byDate.size} dates over ${rows.length} URLs from ${source}; largest ${date} at ${pct(same.length)})`);
    return false;
  }
  const byCommit = new Map();
  for (const r of same) byCommit.set(r.hash, (byCommit.get(r.hash) ?? 0) + 1);
  const big = [...byCommit].filter(([, n]) => n / rows.length >= COMMIT_SHARE).sort((a, b) => b[1] - a[1]);
  // Squash merges rewrite the commit ID. Recognize only this exact template
  // transition, with no other page edits. All 24 collections gained follow-up readings.
  for (const [hash] of big) {
    if (MASS_EDITS[hash] || !/^[0-9a-f]{40}$/.test(hash)) continue;
    const diff = execFileSync('git', ['diff-tree', '--no-commit-id', '--raw', '--no-abbrev', '-r', hash, '--', 'src/pages'],
      { cwd: ROOT, encoding: 'utf8' }).trim();
    if (diff === ':100644 100644 18ed3d1a7d4c2e62b14d3feef15c3973b1c09a2a 7550884ad2cf84f92611c32bfe5a20d5c5e7e5c7 M\tsrc/pages/literature/view/[slug].astro')
      MASS_EDITS[hash] = 'Question-led reading paths across 24 literature collections.';
  }
  const unreviewed = big.filter(([h]) => !MASS_EDITS[h]);
  const label = (h) => (/^[0-9a-f]{40}$/.test(h) ? execSync(`git log -1 --format="%h %s" ${h}`, { cwd: ROOT }).toString().trim() : h);
  const lines = big.map(([h, n]) => `  ${MASS_EDITS[h] ? 'reviewed  ' : 'UNREVIEWED'} ${label(h)}: ${n} URLs (${pct(n)})`);
  if (unreviewed.length) {
    console.error(`pagedates: date collapse: ${same.length} of ${rows.length} URLs (${pct(same.length)}, from ${source}) share ${date}, over the ${COLLAPSE_SHARE * 100}% limit.`);
    for (const l of lines) console.error(l);
    console.error('  For each UNREVIEWED commit: if readers see no change, add its full SHA to .git-blame-ignore-revs with the evidence; if it is a genuine site-wide edit, add it to MASS_EDITS in scripts/pagedates.mjs. A shallow-clone boundary means the manifest is stale: run `npm run pagedates` with full history.');
    return true;
  }
  console.log(`pagedates: ${pct(same.length)} of ${rows.length} URLs (from ${source}) share ${date}; every commit behind it is a reviewed site-wide edit:`);
  for (const l of lines) console.log(l);
  return false;
}
