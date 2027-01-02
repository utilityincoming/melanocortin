// Writes the directory search's two index files, so a reader can find a topic
// by what a page says rather than only by its title, subject and blurb.
//
//   search-index.json   headings only, about 10 KB gzipped. Fetched as soon as
//                       a reader types.
//   search-prose.json   an inverted index of the body text, about 80 KB
//                       gzipped. Fetched only when a query matches no page and
//                       no heading, which is the case the prose index exists to
//                       answer — so a reader who is already being served pays
//                       nothing for it.
//
// Both are data, fetched at runtime by src/scripts/directory.ts. That keeps
// them outside the per-page JavaScript budget in
// scripts/check-script-budget.mjs, which counts script bytes and their static
// imports — the largest page has about a kilobyte to spare, so nothing that
// ships to every page could carry an index.
//
// Sections come from the rendered HTML because that is where the ids exist:
// src/lib/reading.ts anchors each article <h2> as section-<slug> after the page
// is built, and those anchors are what a result links to.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Headings that every page repeats. They match any query that reaches them and
// tell a reader nothing about which page they landed on, so neither index
// carries their sections.
const BOILERPLATE = /^(common questions|references|frequently asked questions)$/i;

// Function words, and words this site says on nearly every page, carry no
// signal as a query and would otherwise dominate the postings.
const STOP = new Set(
  `a an the and or but if then than that this these those of in on at to for with from by as is are was
   were be been being it its their there here which who whom whose what when where how why not no nor so
   such only own same too very can will just should now also more most other some any each both few
   between into through during before after above below up down out off over under again further once all
   because while about against has have had do does did would could may might must shall one two three
   first second new like well even still much many`.split(/\s+/),
);

// Heading text is shown to a reader, so entities have to come back as
// characters; &amp; is undone last so "&amp;lt;" does not become "<".
const decode = (value) =>
  value
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&');

const text = (html) =>
  html
    .replace(/<nav[\s\S]*?<\/nav>/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Content words of a section, deduplicated. */
const terms = (prose) =>
  new Set(prose.split(' ').filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)));

/** Ascending ids as base-36 gaps, which gzip far better than a JSON array. */
function encode(ids) {
  let previous = 0;
  return ids
    .map((id) => {
      const gap = id - previous;
      previous = id;
      return gap.toString(36);
    })
    .join('.');
}

export default function sectionIndex() {
  return {
    name: 'section-index',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const headings = [];
        const sections = [];
        for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('index.html'))) {
          const route = '/' + String(file).replace(/index\.html$/, '').replace(/\/$/, '');
          // Literature records are served by their own faceted search, and a
          // page kept out of the index should not be offered as a result.
          if (route.startsWith('/literature')) continue;
          const html = readFileSync(join(root, file), 'utf8');
          if (/<meta name="robots" content="noindex/.test(html)) continue;
          const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
          const found = [];
          // Splitting on the opening tag leaves each section's own markup in
          // the piece that follows it, up to the next <h2>.
          for (const piece of main.split(/<h2[^>]*\bid="section-/).slice(1)) {
            const slug = piece.slice(0, piece.indexOf('"'));
            const heading = decode(
              (piece.match(/>([\s\S]*?)<\/h2>/)?.[1] ?? '').replace(/<[^>]+>/g, ''),
            )
              .replace(/\s+/g, ' ')
              .trim();
            if (!heading || BOILERPLATE.test(heading)) continue;
            found.push([slug, heading]);
            sections.push({ route: route || '/', slug, heading, terms: terms(text(piece)) });
          }
          if (found.length) headings.push([route || '/', found]);
        }
        headings.sort(([a], [b]) => a.localeCompare(b));
        writeFileSync(new URL('search-index.json', dir), JSON.stringify(headings));

        const postings = new Map();
        sections.forEach((section, id) => {
          for (const term of section.terms) {
            if (!postings.has(term)) postings.set(term, []);
            postings.get(term).push(id);
          }
        });
        writeFileSync(
          new URL('search-prose.json', dir),
          JSON.stringify({
            s: sections.map((s) => [s.route, s.slug, s.heading]),
            t: Object.fromEntries([...postings].map(([term, ids]) => [term, encode(ids)])),
          }),
        );
        logger.info(
          `${sections.length} sections across ${headings.length} pages, ${postings.size} prose terms`,
        );
      },
    },
  };
}
