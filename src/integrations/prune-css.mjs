// Drops the CSS rules a page cannot use from its inline <style> blocks.
//
// Every page carries its CSS inline (see inlineStylesheets in
// astro.config.mjs), and Tailwind builds one sheet for the whole site, so a
// page would otherwise ship the utilities of every other page too.
//
// A rule goes only when each of its selectors needs a class, an id or an Astro
// scope that appears nowhere in the page's HTML and nowhere in the site's
// scripts. Everything else stays: element and attribute selectors, :not() and
// :has() arguments, at-rules such as @property and @font-face, and @layer
// blocks that end up empty, since they set the cascade order.
//
// Scripts must therefore write class names whole. A name assembled from parts
// ('tier-' + n) is covered by keeping every class with that prefix.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import postcss from 'postcss';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (html) => html
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => ENTITIES[n]);

/** Every string that could be a class, id or attribute name. Over-collects on purpose. */
export function names(text) {
  const words = new Set(text.split(/[\s"'`<>=]+/));
  // Arbitrary variants such as [&>table]:text-sm contain > and =.
  for (const word of text.split(/[\s"'`]+/)) words.add(word);
  for (const [word] of text.matchAll(/[\w-]+/g)) words.add(word);
  return words;
}

/** Class-name prefixes that a script completes at run time: 'tier-' + n, `tier-${n}`. */
export const prefixes = (js) => [...new Set(Array.from(js.matchAll(/([a-z][\w-]*-)(?=\$\{|["'`])/gi), (m) => m[1]))];

const unescape = (name) => name.replace(/\\(?:([\da-f]{1,6})\s?|(.))/gi, (_, hex, char) => hex ? String.fromCodePoint(parseInt(hex, 16)) : char);

/** Splits a selector list on its top-level commas. */
function split(list) {
  const parts = [''];
  let depth = 0;
  for (const [token] of list.matchAll(/\\[\da-f]{1,6}\s?|\\.|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^]/gi)) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (token === ',' && !depth) parts.push('');
    else parts[parts.length - 1] += token;
  }
  return parts;
}

const IDENT = String.raw`(?:\\[\da-fA-F]{1,6}\s?|\\.|[\w-]|[^\x00-\x7f])+`;
const TOKEN = new RegExp(String.raw`\\.|[.#](${IDENT})|\[(data-astro-cid-[\w-]+)[^\]]*\]|\[(?:"[^"]*"|'[^']*'|[^\]])*\]|:(${IDENT})\(|[^]`, 'g');

/** True unless the selector list needs a name that `has` does not know. */
export function usable(list, has) {
  return split(list).some((selector) => {
    TOKEN.lastIndex = 0;
    for (let m; (m = TOKEN.exec(selector));) {
      const name = m[1] ?? m[2];
      if (name && !has(unescape(name))) return false;
      if (!m[3]) continue;
      // Step over the argument; only :is() and :where() make it a requirement.
      const from = TOKEN.lastIndex;
      let depth = 1, at = from;
      for (; at < selector.length && depth; at++) {
        if (selector[at] === '\\') at++;
        else if (selector[at] === '(') depth++;
        else if (selector[at] === ')') depth--;
      }
      if (/^(is|where)$/.test(m[3]) && !usable(selector.slice(from, at - 1), has)) return false;
      TOKEN.lastIndex = at;
    }
    return true;
  });
}

const parsed = new Map();
const blocks = (node) => node.nodes?.length && node.nodes.every((n) => n.type !== 'decl');

/** Rules keep their source text; only whole rules are removed. */
export function prune(css, has) {
  if (!parsed.has(css)) parsed.set(css, postcss.parse(css));
  const print = (node) => {
    if (node.type === 'comment') return '';
    if (node.type === 'rule') return usable(node.selector, has) ? node.toString() : '';
    if (!/^(media|supports|container|layer)$/.test(node.name) || !blocks(node)) return node.toString() + (node.nodes ? '' : ';');
    const body = node.nodes.map(print).join('');
    return body || node.name === 'layer' ? `@${node.name} ${node.params}{${body}}` : '';
  };
  return parsed.get(css).nodes.map(print).join('');
}

function pruneDir(dir) {
  const files = readdirSync(dir, { recursive: true });
  const js = files.filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
  const scripts = names(js);
  const open = prefixes(js);
  let before = 0, after = 0, pages = 0;
  for (const file of files.filter((f) => f.endsWith('.html'))) {
    const path = join(dir, file);
    const html = readFileSync(path, 'utf8');
    const page = names(decode(html.replace(/<style\b[^>]*>[^]*?<\/style>/g, '')));
    const known = new Map();
    const has = (name) => {
      if (!known.has(name)) known.set(name, page.has(name) || scripts.has(name) || open.some((p) => name.startsWith(p)));
      return known.get(name);
    };
    const out = html.replace(/(<style\b[^>]*>)([^]*?)(<\/style>)/g, (_, start, css, end) => {
      const kept = prune(css, has);
      before += css.length;
      after += kept.length;
      return start + kept + end;
    });
    writeFileSync(path, out);
    pages++;
  }
  return { pages, before, after };
}

/** @returns {import('astro').AstroIntegration} */
export default function pruneCss() {
  return {
    name: 'prune-css',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const { pages, before, after } = pruneDir(fileURLToPath(dir));
        // The Vercel adapter serves a copy of the static output.
        const vercel = fileURLToPath(new URL('../../.vercel/output/static/', import.meta.url));
        if (existsSync(join(vercel, 'index.html'))) pruneDir(vercel);
        logger.info(`${pages} pages, inline CSS ${Math.round(before / pages / 1024)} KB to ${Math.round(after / pages / 1024)} KB on average`);
      },
    },
  };
}
