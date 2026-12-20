// /feed.xml: RSS 2.0 of the corrections log and the pipeline changelog, and
// nothing else. Built after every page is written, from the rendered
// /corrections entries (h2[id] with a <time>, and the paragraphs under it)
// and /pipeline changelog items (#pipeline-changelog li[id]), so the feed
// says exactly what readers see. The build fails if either log yields no
// entries.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { parse, serialize } from 'parse5';

const SITE = 'https://melanocortin.com';
const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
function* walk(n) {
  yield n;
  for (const c of n.childNodes ?? []) yield* walk(c);
}
const text = (n) => [...walk(n)].filter((x) => x.nodeName === '#text').map((x) => x.value).join('').replace(/\s+/g, ' ').trim();
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
/** Outer HTML with links made absolute against `base`. */
function html(nodes, base) {
  for (const n of nodes) for (const a of walk(n)) {
    for (const k of ['href', 'src']) {
      const at = a.attrs?.find((x) => x.name === k);
      if (at) at.value = new URL(at.value, base).href;
    }
  }
  return nodes.map((n) => serialize({ nodeName: '#document-fragment', childNodes: [n] })).join('');
}
const page = (dir, path) => parse(readFileSync(join(dir, path, 'index.html'), 'utf8'));

function corrections(dir) {
  const base = `${SITE}/corrections`;
  const main = [...walk(page(dir, 'corrections'))].find((n) => n.nodeName === 'article' || n.nodeName === 'main');
  const items = [];
  for (const h2 of [...walk(main)].filter((n) => n.nodeName === 'h2' && attr(n, 'id'))) {
    const time = [...walk(h2)].find((n) => n.nodeName === 'time');
    if (!time) continue;
    const siblings = h2.parentNode.childNodes;
    const body = [];
    for (let i = siblings.indexOf(h2) + 1; i < siblings.length && siblings[i].nodeName !== 'h2'; i++) {
      if (siblings[i].nodeName === 'p') body.push(siblings[i]);
    }
    items.push({
      title: `Correction: ${text(h2).split('·').slice(1).join('·').trim()}`,
      link: `${base}#${attr(h2, 'id')}`,
      date: attr(time, 'datetime'),
      description: html(body, base),
    });
  }
  return items;
}

function pipeline(dir) {
  const base = `${SITE}/pipeline`;
  const log = [...walk(page(dir, 'pipeline'))].find((n) => attr(n, 'id') === 'pipeline-changelog');
  return [...walk(log)].filter((n) => n.nodeName === 'li' && attr(n, 'id')).map((li) => {
    const all = [...walk(li)];
    const paragraphs = all.filter((n) => n.nodeName === 'p');
    return {
      title: `Pipeline: ${text(all.find((n) => n.nodeName === 'h3'))}`,
      link: `${base}#${attr(li, 'id')}`,
      date: attr(all.find((n) => n.nodeName === 'time'), 'datetime'),
      description: html(paragraphs, base),
    };
  });
}

export function writeFeed(dir) {
  const fixes = corrections(dir);
  const moves = pipeline(dir);
  if (!fixes.length) throw new Error('feed.xml: no entries found on /corrections');
  if (!moves.length) throw new Error('feed.xml: no entries found in the /pipeline changelog');
  const items = [...fixes, ...moves].sort((a, b) => b.date.localeCompare(a.date) || a.link.localeCompare(b.link));
  for (const i of items) if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date ?? '')) throw new Error(`feed.xml: bad date on ${i.link}`);
  const rfc822 = (d) => new Date(`${d}T00:00:00Z`).toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>melanocortin.com: corrections and pipeline changes</title>
<link>${SITE}/</link>
<atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
<description>Entries from the corrections log and the pipeline changelog.</description>
<language>en-US</language>
<lastBuildDate>${rfc822(items[0].date)}</lastBuildDate>
${items.map((i) => `<item>
<title>${esc(i.title)}</title>
<link>${i.link}</link>
<guid isPermaLink="true">${i.link}</guid>
<pubDate>${rfc822(i.date)}</pubDate>
<description>${esc(i.description)}</description>
</item>`).join('\n')}
</channel>
</rss>
`;
  writeFileSync(join(dir, 'feed.xml'), xml);
  return { corrections: fixes.length, pipeline: moves.length };
}

/** @returns {import('astro').AstroIntegration} */
export default function feed() {
  return {
    name: 'feed',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const n = writeFeed(fileURLToPath(dir));
        // The Vercel adapter serves a copy of the static output.
        const vercel = fileURLToPath(new URL('../../.vercel/output/static/', import.meta.url));
        if (existsSync(join(vercel, 'corrections'))) writeFeed(vercel);
        logger.info(`feed.xml: ${n.corrections} corrections, ${n.pipeline} pipeline changes`);
      },
    },
  };
}
