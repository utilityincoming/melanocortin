import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { attr, pages } from './rendered-html.mjs';
import { toolScripts } from '../src/integrations/tool-preload.mjs';

// Count executable bytes before compression, once per URL. Include imported
// chunks and inline modules. JSON-LD and embedded records are data.
const origin = 'https://melanocortin.com';
// Largest page is /binding-matrix. The ceiling was set with ~16% headroom over
// its 17206 bytes, and one shared entry plus one file per tool still fits.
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
// Same-origin requests at load, Web Analytics aside: the shared entry, plus the
// page's tool if it has one. The homepage fetches its tool only when a reader
// nears an open figure collection or reaches for a closed one, so it starts with one.
const MAX_REQUESTS = 2;
const cache = new Map();
const sizes = [];
for await (const { path, nodes } of pages()) {
  let total = 0;
  const seen = new Set();
  const atLoad = new Set(nodes.map(el => attr(el, 'data-module')).filter(Boolean));
  const named = new Set([...atLoad, ...nodes.map(el => attr(el, 'data-module-on-open')).filter(Boolean)]);
  assert.ok(named.size < 2, path + ' names more than one tool: ' + [...named]);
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
    // Tools are imported on demand and counted below, on the pages that name them.
    const tools = new Set([...toolScripts(source).values()].map(path => path.replace('/_astro/', './')));
    const { importedFiles } = ts.preProcessFile(source, true, true);
    for (const entry of importedFiles) if (!tools.has(entry.fileName)) await include(entry.fileName, base);
    for (const [name, path] of toolScripts(source)) if (named.has(name)) await include(path, base);
  }
  for (const el of nodes) {
    assert.notEqual(el.tagName, 'astro-island', path + ' island entry points need separate budget accounting');
    if (el.tagName !== 'script' || /json$/.test(attr(el, 'type') ?? '')) continue;
    const src = attr(el, 'src');
    const page = new URL(path, origin);
    if (src) await include(src, page);
    else await count(el.childNodes.map(node => node.value).join(''), page);
  }
  const requests = [...seen].filter(href => !hosted.has(new URL(href).pathname)).length - (named.size - atLoad.size);
  assert.ok(requests <= (path === '/' ? 1 : MAX_REQUESTS), path + ' makes ' + requests + ' script requests at load');
  if (atLoad.size) assert.ok(nodes.some(el => attr(el, 'rel') === 'modulepreload'), path + ' does not preload its tool');
  sizes.push({ path, total });
  assert.ok(total < BUDGET, path + ' ships ' + total + ' bytes of JavaScript (budget ' + BUDGET + ')');
}
const max = sizes.sort((a,b) => b.total - a.total)[0];
console.log(`JavaScript including hosted assets on ${sizes.length} pages. Largest ${max.path} at ${max.total} bytes before compression, ${BUDGET - max.total} under the ${BUDGET}-byte budget.`);
