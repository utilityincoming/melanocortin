// Head-order and inline-script gate over the BUILT pages in dist/.
//
//   npm run build   (runs as part of postbuild)
//   node scripts/check-head.mjs
//
// Fails when:
//   - on any page, <meta name="viewport"> does not end within the first 2 KB,
//     so mobile browsers could lay out at desktop width before reading it; or
//   - the site carries more distinct inline executable <script> bodies than
//     MAX_INLINE_SCRIPTS. Processed scripts ship as external modules
//     (assetsInlineLimit in astro.config.mjs), which keeps a script-src CSP
//     to a fixed set of hashes. The hashes are printed for that header; or
//   - the script-src hashes in vercel.json's Content-Security-Policy-Report-Only
//     differ from the inline scripts the build produced, so editing an inline
//     script without updating the header fails here, not in readers' consoles.
//
//   - a page does not link /_astro/site.[hash].css, or carries the shared sheet
//     inline. Only src/styles/critical.css belongs in <head> (3 KB at most).

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'dist';
const VIEWPORT_BY = 2048;
const CRITICAL_BY = 3072;
// The theme bootstrap in BaseLayout and the is:inline module on /literature.
const MAX_INLINE_SCRIPTS = 2;

const files = readdirSync(DIR, { recursive: true }).filter((f) => f.endsWith('.html')).sort();
const problems = [];
const inline = new Map(); // sha256 -> pages
for (const file of files) {
  const html = readFileSync(`${DIR}/${file}`, 'utf8');
  const m = html.match(/<meta\s[^>]*name=["']?viewport["']?[^>]*>/i);
  if (!m) problems.push(`${file}: no <meta name="viewport">`);
  else {
    const end = Buffer.byteLength(html.slice(0, m.index + m[0].length));
    if (end > VIEWPORT_BY) problems.push(`${file}: viewport meta ends at byte ${end} (limit ${VIEWPORT_BY})`);
  }
  const head = html.slice(0, html.indexOf('</head>'));
  if (!/<link rel="stylesheet" href="\/_astro\/site\.[\w-]+\.css(\?dpl=[\w-]+)?">/.test(head)) problems.push(`${file}: shared stylesheet is not linked`);
  const inlined = [...head.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].reduce((n, [, css]) => n + Buffer.byteLength(css), 0);
  if (!inlined || inlined > CRITICAL_BY) problems.push(`${file}: ${inlined} bytes of inline CSS in <head> (expected 1 to ${CRITICAL_BY})`);
  for (const s of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = s;
    if (/\ssrc=/i.test(attrs) || /type=["']?application\/(ld\+)?json/i.test(attrs)) continue;
    const hash = 'sha256-' + createHash('sha256').update(body).digest('base64');
    if (!inline.has(hash)) inline.set(hash, []);
    inline.get(hash).push(file);
  }
}
if (inline.size > MAX_INLINE_SCRIPTS) {
  problems.push(`${inline.size} distinct inline scripts (limit ${MAX_INLINE_SCRIPTS}); a processed <script> was inlined:`);
  for (const [hash, pages] of inline) problems.push(`  '${hash}' on ${pages.length} page(s), e.g. ${pages[0]}`);
}

const ro = JSON.parse(readFileSync('vercel.json', 'utf8'))
  .headers.flatMap((h) => h.headers)
  .find((h) => h.key === 'Content-Security-Policy-Report-Only');
const scriptSrc = ro?.value.match(/script-src([^;]*)/)?.[1] ?? '';
const listed = new Set([...scriptSrc.matchAll(/'(sha256-[^']+)'/g)].map((m) => m[1]));
if (!ro) problems.push('vercel.json: no Content-Security-Policy-Report-Only header');
for (const h of inline.keys()) if (!listed.has(h)) problems.push(`vercel.json CSP report-only script-src lacks '${h}' (${inline.get(h)[0]})`);
for (const h of listed) if (!inline.has(h)) problems.push(`vercel.json CSP report-only script-src lists '${h}', which no built page uses`);

if (problems.length) {
  for (const p of problems) console.error('  ' + p);
  console.error(`check-head: ${problems.length} problem${problems.length === 1 ? '' : 's'} on ${files.length} pages.`);
  process.exit(1);
}
console.log(`check-head: ${files.length} pages, viewport within ${VIEWPORT_BY} bytes everywhere, ${inline.size} inline script hashes, matching the report-only CSP: ${[...inline.keys()].map((h) => `'${h}'`).join(' ')}`);
