// Fills the "Cited on" excerpts on /literature/<key> after every page is built.
//
// Record pages render each excerpt as the citing page's title inside
// <q data-excerpt="/path#N">. Once the build has written all pages, this hook
// opens the citing page, finds the first in-text citation [N]
// (a[data-citation="N"]), takes its containing block, and keeps the sentence
// that the citation closes. The link next to it is pointed at that citation.
// No citation in the text (a key-takeaway or figure source only) keeps the
// page-title fallback. Runs before the postbuild guards, which check the result.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { parse } from 'parse5';
import { sentences } from '../lib/sentences.mjs';

const BLOCKS = new Set(['p', 'li', 'td', 'th', 'dd', 'dt', 'figcaption', 'blockquote', 'summary', 'caption', 'h2', 'h3']);
const SKIP = /(?:^| )(?:evidence-grade|source-badge|ref-back|claim-source|sr-only)(?: |$)/;
const MAX = 320;

const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
function* walk(n) {
  yield n;
  for (const c of n.childNodes ?? []) yield* walk(c);
}
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** Text of a block with a marker where the citation sits. */
function prose(node, target, out = { text: '' }) {
  if (node === target) { out.text += '\u0000'; return out; }
  if (node.nodeName === '#text') out.text += node.value;
  else if (!['sup', 'script', 'style', 'button', 'svg', 'textarea'].includes(node.tagName) && !SKIP.test(attr(node, 'class') ?? '')) {
    for (const c of node.childNodes ?? []) prose(c, target, out);
  }
  return out;
}

export function excerptFor(html, n) {
  const nodes = [...walk(parse(html))];
  const anchor = nodes.find((el) => attr(el, 'data-citation') === String(n));
  if (!anchor) return null;
  let block = anchor.parentNode;
  while (block && !BLOCKS.has(block.tagName)) block = block.parentNode;
  if (!block) return null;
  // A matrix cell also contains controls, labels and collapsed notes.
  const reading = attr(block, 'data-citation-text');
  if (reading) return { text: reading, id: attr(anchor, 'id') };
  const sup = anchor.parentNode?.tagName === 'sup' ? anchor.parentNode : anchor;
  const marked = prose(block, sup).text.replace(/\s+/g, ' ');
  const at = marked.indexOf('\u0000');
  const text = marked.replace('\u0000', '');
  // Locate each sentence in the text, then take the one the citation closes
  // (it ends at or just before the marker) or sits inside.
  let from = 0;
  const spans = sentences(text).map((s) => {
    const start = text.indexOf(s.slice(0, 12), from);
    from = start + s.length;
    return { s, start, end: start + s.length };
  });
  const hit = spans.find((x) => at > x.start && at <= x.end + 1) ?? spans.findLast((x) => x.start < at) ?? spans[0];
  let sentence = hit?.s ?? '';
  sentence = sentence.replace(/\s+([,.;:])/g, '$1').trim();
  if (!sentence) return null;
  if (sentence.length > MAX) sentence = sentence.slice(0, MAX).replace(/\s+\S*$/, '') + '…';
  return { text: sentence, id: attr(anchor, 'id') };
}

export function fillExcerpts(dir) {
  const root = join(dir, 'literature');
  if (!existsSync(root)) return 0;
  const cache = new Map();
  const page = (path) => {
    if (!cache.has(path)) {
      const file = join(dir, path.slice(1), 'index.html');
      cache.set(path, existsSync(file) ? readFileSync(file, 'utf8') : null);
    }
    return cache.get(path);
  };
  let filled = 0;
  for (const name of readdirSync(root)) {
    const file = join(root, name, 'index.html');
    if (!/^(?:pmid|doi|src)-/.test(name) || !existsSync(file)) continue;
    let html = readFileSync(file, 'utf8');
    html = html.replace(/<q data-excerpt="([^"#]+)#(\d+)"([^>]*)>([^<]*)<\/q>/g, (whole, path, n, rest) => {
      const source = page(path);
      const found = source && excerptFor(source, Number(n));
      if (!found) return whole;
      filled++;
      if (found.id) linkTargets.set(path + '#' + n, found.id);
      return `<q data-excerpt="${path}#${n}"${rest}>${escape(found.text)}</q>`;
    });
    html = html.replace(/<a href="([^"#]+)#ref-(\d+)" data-excerpt-link="([^"]+)"/g, (whole, path, _n, key) =>
      linkTargets.has(key) ? `<a href="${path}#${linkTargets.get(key)}" data-excerpt-link="${key}"` : whole);
    writeFileSync(file, html);
  }
  return filled;
}
const linkTargets = new Map();

/** @returns {import('astro').AstroIntegration} */
export default function literatureExcerpts() {
  return {
    name: 'literature-excerpts',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const filled = fillExcerpts(out);
        // The Vercel adapter serves a copy of the static output.
        const vercel = fileURLToPath(new URL('../../.vercel/output/static/', import.meta.url));
        if (existsSync(join(vercel, 'literature'))) fillExcerpts(vercel);
        logger.info(`${filled} citation excerpts placed on literature records`);
      },
    },
  };
}
