// Build-time freshness dates for pages, keyed by URL pathname.
//
// The site shows only year-level dates to readers (editorial policy: no false
// precision in the byline). But crawlers benefit from a genuine, precise
// last-modified signal, so we derive one here from each page's last git commit
// date and feed it to the sitemap <lastmod> and the JSON-LD `dateModified`.
// This is a machine-only signal; nothing here is rendered into the byline.
//
// Why there is a committed manifest (src/data/pagedates.json):
// Vercel builds from a SHALLOW clone. In a shallow clone `git log -1 -- file`
// returns the graft boundary commit for every file whose real last change lies
// beyond the clone depth, so most pages ended up sharing one identical date
// (33 of 46 URLs read 2026-08-27 on the live sitemap). Google discounts
// <lastmod> once it looks synthetic, which defeats the point. So:
//
// Resolution order per page:
//   1. git, but only when the answer is trustworthy (the commit has a parent,
//      i.e. it is not a shallow boundary), else
//   2. the committed manifest generated from full history by
//      `npm run pagedates`, else
//   3. for the page's own metadata only, the shallow-boundary commit date (never earlier than the real
//      change), else a fixed fallback. Never file mtime: in a fresh clone
//      that is the build day, which published false freshness.
// Everything is wrapped so a missing git history degrades gracefully.

import { doiUpdateDate, publishedSourceDois, publishedSourcePmids, identifierUpdateDate } from '../data/identifier-updates.mjs';
import { corrections } from '../data/publication-notices.mjs';
import { sourceGuides, guideDate } from '../data/source-guides.mjs';
import archive from '../data/structure-provenance.json' with { type: 'json' };
import { landmarks } from '../data/landmarks.mjs';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The build (and dev) always runs from the project root, and unlike
// import.meta.url this stays correct after Vite bundles this module into a
// component chunk — so the sitemap and BaseLayout resolve the same paths.
const ROOT = process.cwd();
// PaperStructures adds a new section only to records with a primary atlas citation.
const atlasPapers = new Set(Object.values(archive.entries).filter(r => r.pmid).map(r => 'pmid-' + r.pmid));
const MANIFEST = 'src/data/pagedates.json';
const PUBLISHED = 'src/data/pagepublished.json';
const FALLBACK = '2026-01-01';
const cache = new Map();

let manifest = null;
function readManifest() {
  if (manifest) return manifest;
  try {
    manifest = JSON.parse(readFileSync(join(ROOT, MANIFEST), 'utf8'));
  } catch {
    manifest = {};
  }
  return manifest;
}

/** Candidate source files for a given URL pathname, most-specific first. */
export function candidateFiles(pathname) {
  const clean = pathname.replace(/^\/+|\/+$/g, '');
  if (clean === '') return ['src/pages/index.astro'];
  return [
    `src/pages/${clean}.astro`,
    `src/pages/${clean}/index.astro`,
    `src/pages/${clean}.mdx`,
    `src/pages/${clean}.md`,
  ];
}

/**
 * Dynamic route that owns a concrete URL, e.g. /selectivity/a-msh is built
 * from src/pages/selectivity/[ligand].astro. The manifest key is the bracket
 * route the regenerator also writes, so a shallow clone can still date it.
 */
export function dynamicSource(pathname) {
  const parts = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (parts.length === 0) return null;
  const dir = join(ROOT, 'src/pages', ...parts.slice(0, -1));
  let names;
  try {
    names = readdirSync(dir);
  } catch {
    return null;
  }
  const dyn = names.find((n) => /^\[[^\]]+\]\.astro$/.test(n));
  if (!dyn) return null;
  const rel = ['src/pages', ...parts.slice(0, -1), dyn].join('/');
  const manifestKey = '/' + [...parts.slice(0, -1), dyn.replace(/\.astro$/, '')].join('/');
  return { file: rel, manifestKey };
}

/**
 * Commits that changed page sources without changing what readers see, one
 * full SHA per line in .git-blame-ignore-revs (the convention git blame and
 * GitHub already honour). A page's date skips them, unless such a commit is
 * the file's only one, i.e. the page was created by it.
 */
let ignoreRevs = null;
export function readIgnoreRevs() {
  if (ignoreRevs) return ignoreRevs;
  try {
    ignoreRevs = new Set(
      readFileSync(join(ROOT, '.git-blame-ignore-revs'), 'utf8')
        .split('\n')
        .map((l) => l.replace(/#.*/, '').trim())
        .filter((l) => /^[0-9a-f]{40}$/.test(l)),
    );
  } catch {
    ignoreRevs = new Set();
  }
  return ignoreRevs;
}

// Days are counted in US Central, where merges are made. Git's %cI keeps each
// committer's own offset, so work committed in a UTC container in the evening
// read as the next day, and its squash merge as the day before: the manifest
// written in a pull request stopped matching history once merged.
const centralDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' });
/** YYYY-MM-DD for a git %ct timestamp (Unix seconds), the same on every machine. */
export const commitDay = (seconds) => centralDay.format(Number(seconds) * 1000);

/**
 * Latest commit touching each file under src/pages, from ONE `git log` pass.
 * Spawning `git log -1 -- <file>` per lookup cost about 300 processes and
 * roughly 2 s per build. Walking history newest-first, the first commit that
 * names a file is its last change, as `git log -1 -- <file>` reports it,
 * except that commits in .git-blame-ignore-revs are passed over.
 */
let history = null;
function readHistory() {
  if (history) return history;
  history = new Map();
  const fallback = new Map();
  const ignore = readIgnoreRevs();
  try {
    const out = execSync('git log "--format=%x01%H %ct %P" --name-only -- src/pages', {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    }).toString();
    for (const entry of out.split('\x01').slice(1)) {
      const [header, ...names] = entry.split('\n');
      const [hash, time, ...parents] = header.trim().split(' ');
      const commit = { hash, date: commitDay(time), hasParent: parents.some(Boolean) };
      for (const name of names) {
        if (!name) continue;
        if (ignore.has(hash)) fallback.set(name, commit); // oldest wins: the creating commit
        else if (!history.has(name)) history.set(name, commit);
      }
    }
    for (const [name, commit] of fallback) if (!history.has(name)) history.set(name, commit);
  } catch {
    /* no git: every lookup falls through to the manifest */
  }
  return history;
}

/**
 * First commit that added each file under src/pages at its current path
 * (renames count as additions, so a moved page dates from its new URL). In a
 * shallow clone the boundary commit "adds" every file, so a commit with no
 * parent is trusted only from full history (trustRoot).
 */
let additions = null;
function readAdditions() {
  if (additions) return additions;
  additions = new Map();
  try {
    const out = execSync('git log --no-renames --diff-filter=A "--format=%x01%ct %P" --name-only -- src/pages', {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    }).toString();
    for (const entry of out.split('\x01').slice(1)) {
      const [header, ...names] = entry.split('\n');
      const [time, ...parents] = header.trim().split(' ');
      // Newest first, so the last write is the earliest addition.
      for (const name of names) if (name) additions.set(name, { date: commitDay(time), hasParent: parents.some(Boolean) });
    }
  } catch {
    /* no git: the published manifest answers */
  }
  return additions;
}

/** Date `file` was first added, or null when git can't answer reliably. */
export function gitAddedDate(file, { trustRoot = false } = {}) {
  const added = readAdditions().get(file);
  if (!added || (!added.hasParent && !trustRoot)) return null;
  return added.date;
}

let published = null;
/**
 * ISO first-published date for the page at `pathname`: the committed
 * src/data/pagepublished.json (generated from full history), else a trusted
 * git addition (a page newer than the manifest), else its last-modified date.
 */
export function firstPublished(pathname) {
  const key = pathname.replace(/\/+$/, '') || '/';
  if (!published) {
    try {
      published = JSON.parse(readFileSync(join(ROOT, PUBLISHED), 'utf8'));
    } catch {
      published = {};
    }
  }
  const own = candidateFiles(key).find((f) => existsSync(join(ROOT, f)));
  const dyn = own ? null : dynamicSource(key);
  const date = published[key] ?? (dyn && published[dyn.manifestKey]) ?? gitAddedDate(own ?? dyn?.file ?? '') ?? lastmod(pathname);
  // Never later than the last modification.
  const modified = lastmod(pathname);
  return date > modified ? modified : date;
}

/** Last counted commit ({ hash, date }) for the source of `pathname`, or null. */
export function sourceCommit(pathname) {
  const key = pathname.replace(/\/+$/, '') || '/';
  const own = candidateFiles(key).find((f) => existsSync(join(ROOT, f)));
  const file = own ?? dynamicSource(key)?.file;
  if (!file) return null;
  const commit = readHistory().get(file);
  return commit ? { hash: commit.hash, date: commit.date, file } : null;
}

/**
 * Last commit date for `file`, or null when git can't answer reliably.
 * A commit with no parent is either the repo root or a shallow-clone graft
 * boundary; in both cases the date is not evidence of when the page changed.
 */
export function gitDate(file, { trustRoot = false } = {}) {
  const commit = readHistory().get(file);
  if (!commit) return null;
  if (!commit.hasParent && !trustRoot) return null;
  return commit.date; // YYYY-MM-DD
}

/**
 * Recorded last-modified date (YYYY-MM-DD) for the page at `pathname`, from a
 * trusted git commit or the manifest, or null. The sitemaps use this: a page
 * without a record carries no <lastmod> rather than an approximate one.
 */
export function recordedLastmod(pathname) {
  const key = pathname.replace(/\/+$/, '') || '/';
  let date = null;
  for (const file of candidateFiles(pathname)) {
    date = gitDate(file);
    if (date) break;
  }
  // A dynamic route's template counts as the page's source, so a trusted git
  // date for it wins over the manifest exactly as it does for a plain page.
  const ownFile = candidateFiles(pathname).some((f) => existsSync(join(ROOT, f)));
  const dyn = ownFile ? null : dynamicSource(key);
  if (!date && dyn) date = gitDate(dyn.file);
  date ??= readManifest()[key] ?? null;
  if (!date && dyn) date = readManifest()[dyn.manifestKey] ?? null;
  // A note changes one record independently of the shared template.
  if (!key.startsWith('/literature/')) return date;
  const record = key.slice('/literature/'.length);
  if (atlasPapers.has(record) && (!date || date < '2026-12-29')) date = '2026-12-29';
  if (sourceGuides.has(record) && (!date || guideDate > date)) date = guideDate;
  if (publishedSourceDois.has(record) && (!date || doiUpdateDate > date)) date = doiUpdateDate;
  if (publishedSourcePmids.has(record) && (!date || identifierUpdateDate > date)) date = identifierUpdateDate;
  if (corrections.some(c => c.key === record) && (!date || date < '2026-12-27')) date = '2026-12-27';
  const note = landmarks.get(record);
  return note && (!date || note.modified > date) ? note.modified : date;
}

/** Last-modified date for the page itself, where a value is required. */
export function lastmod(pathname) {
  if (cache.has(pathname)) return cache.get(pathname);
  let date = recordedLastmod(pathname);
  // Last resort: the shallow-boundary commit. Its date is real and never
  // earlier than the page's true last change. File mtime is not used: in a
  // fresh clone it is the build day, which published false freshness.
  if (!date) {
    const dyn = dynamicSource(pathname.replace(/\/+$/, '') || '/');
    for (const file of [...candidateFiles(pathname), ...(dyn ? [dyn.file] : [])]) {
      date = gitDate(file, { trustRoot: true });
      if (date) break;
    }
  }
  const result = date ?? FALLBACK;
  cache.set(pathname, result);
  return result;
}
