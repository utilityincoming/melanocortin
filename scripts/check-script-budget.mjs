import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { attr, pages } from './rendered-html.mjs';

// Count executable bytes before compression, once per URL. Include imported
// chunks and inline modules. JSON-LD and embedded records are data.
const origin = 'https://melanocortin.com';
// Largest page 17206 bytes (/binding-matrix) once processed scripts went
// external and Speed Insights was dropped (was 37658 against 40000). The
// ceiling keeps ~16% headroom so a regression of that size fails the build.
const BUDGET = 20000;
// Same-origin scripts served by Vercel. Reserve their decoded sizes in
// offline builds. Re-measure with --live when checking a deployment.
const hosted = new Map([
  ['/_vercel/insights/script.js', 4600],
]);
if (process.argv.includes('--live')) {
  for (const path of hosted.keys()) {
    const response = await fetch(origin + path);
    assert.ok(response.ok && response.headers.get('content-type')?.includes('javascript'), path);
    hosted.set(path, (await response.arrayBuffer()).byteLength);
  }
}
const cache = new Map();
const sizes = [];
for await (const { path, nodes } of pages()) {
  let total = 0;
  const seen = new Set();
  async function include(file, base) {
    const url = new URL(file, base);
    assert.equal(url.origin, origin, path + ' unbudgeted external script ' + url);
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const bytes = hosted.get(url.pathname);
    if (bytes) {
      total += bytes;
      return;
    }
    if (!cache.has(url.href)) cache.set(url.href, await readFile('dist' + url.pathname, 'utf8'));
    await count(cache.get(url.href), url);
  }
  async function count(source, base) {
    total += Buffer.byteLength(source);
    const { importedFiles } = ts.preProcessFile(source, true, true);
    for (const entry of importedFiles) await include(entry.fileName, base);
  }
  for (const el of nodes) {
    assert.notEqual(el.tagName, 'astro-island', path + ' island entry points need separate budget accounting');
    if (el.tagName !== 'script' || /json$/.test(attr(el, 'type') ?? '')) continue;
    const src = attr(el, 'src');
    const page = new URL(path, origin);
    if (src) await include(src, page);
    else await count(el.childNodes.map(node => node.value).join(''), page);
  }
  sizes.push({ path, total });
  assert.ok(total < BUDGET, path + ' ships ' + total + ' bytes of JavaScript (budget ' + BUDGET + ')');
}
const max = sizes.sort((a,b) => b.total - a.total)[0];
console.log(`JavaScript including hosted assets on ${sizes.length} pages. Largest ${max.path} at ${max.total} bytes before compression, ${BUDGET - max.total} under the ${BUDGET}-byte budget.`);
