// Regenerate src/data/pagedates.json: one precise last-modified date per page
// URL, from FULL git history. Vercel builds from a shallow clone where git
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

import { execSync } from 'node:child_process';
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gitDate } from '../src/lib/pagedates.mjs';

const ROOT = process.cwd();
const OUT = join(ROOT, 'src/data/pagedates.json');
const PAGES = join(ROOT, 'src/pages');

const shallow = execSync('git rev-parse --is-shallow-repository', { cwd: ROOT }).toString().trim();
if (shallow === 'true') {
  console.error('pagedates: refusing to regenerate from a shallow clone (git fetch --unshallow first)');
  process.exit(1);
}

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
const exempt = new Set();
const changed = since
  ? new Set(
      execSync(`git diff --name-only ${JSON.stringify(since)} HEAD -- src/pages`, { cwd: ROOT })
        .toString()
        .split('\n')
        .filter(Boolean),
    )
  : new Set();
for (const abs of files) {
  const rel = relative(ROOT, abs).split(sep).join('/');
  let route = relative(PAGES, abs).split(sep).join('/').replace(/\.(astro|mdx?)$/, '');
  if (route === '404') continue;
  route = route.replace(/(^|\/)index$/, '');
  const key = route ? `/${route}` : '/';
  if (changed.has(rel)) for (const k of [key, ...expandDynamic(key)]) exempt.add(k);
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
let prev = '';
try {
  prev = readFileSync(OUT, 'utf8');
} catch {}
if (check) {
  const committed = prev ? JSON.parse(prev) : {};
  const keys = [...new Set([...Object.keys(committed), ...Object.keys(sorted)])].sort();
  const wrong = keys.filter((k) => !exempt.has(k) && committed[k] !== sorted[k]);
  for (const k of wrong) console.error(`  ${k}: manifest ${committed[k] ?? '(missing)'}, history ${sorted[k] ?? '(no page)'}`);
  if (wrong.length) {
    console.error(`pagedates: ${wrong.length} stale manifest entr${wrong.length === 1 ? 'y' : 'ies'}. Run \`npm run pagedates\` with full history and commit src/data/pagedates.json.`);
    process.exit(1);
  }
  console.log(`pagedates: manifest current (${keys.length} pages, ${exempt.size} dated by git after merge)`);
  process.exit(0);
}
writeFileSync(OUT, next);
console.log(`pagedates: ${Object.keys(sorted).length} pages → ${relative(ROOT, OUT)}${prev === next ? ' (unchanged)' : ''}`);
