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
//     to a fixed set of hashes. The hashes are printed for that header.
//
// CSS is inlined on purpose (inlineStylesheets: 'always'); see astro.config.mjs.

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'dist';
const VIEWPORT_BY = 2048;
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

if (problems.length) {
  for (const p of problems) console.error('  ' + p);
  console.error(`check-head: ${problems.length} problem${problems.length === 1 ? '' : 's'} on ${files.length} pages.`);
  process.exit(1);
}
console.log(`check-head: ${files.length} pages, viewport within ${VIEWPORT_BY} bytes everywhere, ${inline.size} inline script hashes: ${[...inline.keys()].map((h) => `'${h}'`).join(' ')}`);
