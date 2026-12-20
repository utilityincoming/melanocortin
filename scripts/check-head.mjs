// Head-order and inline-CSS gate over the BUILT pages in dist/.
//
//   npm run build   (runs as part of postbuild)
//   node scripts/check-head.mjs
//
// Fails when, on any page:
//   - <meta name="viewport"> does not end within the first 2 KB, so mobile
//     browsers could lay out at desktop width before reading it; or
//   - more than 10 KB of CSS is inlined in <style> elements. The shared
//     stylesheet is meant to ship once as a cached file (inlineStylesheets:
//     'auto'); a page over this line means a chunk was re-inlined.

import { readdirSync, readFileSync } from 'node:fs';

const DIR = 'dist';
const VIEWPORT_BY = 2048;
const INLINE_CSS_MAX = 10 * 1024;

const files = readdirSync(DIR, { recursive: true }).filter((f) => f.endsWith('.html')).sort();
const problems = [];
let maxInline = { bytes: 0, file: '' };
for (const file of files) {
  const buf = readFileSync(`${DIR}/${file}`);
  const html = buf.toString('utf8');
  const m = html.match(/<meta\s[^>]*name=["']?viewport["']?[^>]*>/i);
  if (!m) problems.push(`${file}: no <meta name="viewport">`);
  else {
    const end = Buffer.byteLength(html.slice(0, m.index + m[0].length));
    if (end > VIEWPORT_BY) problems.push(`${file}: viewport meta ends at byte ${end} (limit ${VIEWPORT_BY})`);
  }
  let inline = 0;
  for (const s of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) inline += Buffer.byteLength(s[1]);
  if (inline > INLINE_CSS_MAX) problems.push(`${file}: ${inline} bytes of inline CSS (limit ${INLINE_CSS_MAX})`);
  if (inline > maxInline.bytes) maxInline = { bytes: inline, file };
}

if (problems.length) {
  for (const p of problems) console.error('  ' + p);
  console.error(`check-head: ${problems.length} problem${problems.length === 1 ? '' : 's'} on ${files.length} pages.`);
  process.exit(1);
}
console.log(`check-head: ${files.length} pages, viewport within ${VIEWPORT_BY} bytes everywhere, max inline CSS ${maxInline.bytes} bytes (${maxInline.file}).`);
