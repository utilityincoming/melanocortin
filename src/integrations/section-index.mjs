// Writes dist/search-index.json: every article section on the site, so the
// directory search can find a topic by what a page says rather than only by
// its title, subject and blurb.
//
// The file is data, fetched by src/scripts/directory.ts when a reader first
// types. That keeps it outside the per-page JavaScript budget in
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
// tell a reader nothing about which page they landed on.
const BOILERPLATE = /^(common questions|references|frequently asked questions)$/i;

/** Article sections of one built page, as [slug, heading] pairs. */
function sections(html) {
  const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? '';
  return [...main.matchAll(/<h2[^>]*\bid="section-([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)]
    .map(([, slug, inner]) => [slug, inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()])
    .filter(([, heading]) => heading && !BOILERPLATE.test(heading));
}

export default function sectionIndex() {
  return {
    name: 'section-index',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const index = [];
        let count = 0;
        for (const file of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('index.html'))) {
          const route = '/' + String(file).replace(/index\.html$/, '').replace(/\/$/, '');
          // Literature records are served by their own faceted search, and a
          // page kept out of the index should not be offered as a result.
          if (route.startsWith('/literature')) continue;
          const html = readFileSync(join(root, file), 'utf8');
          if (/<meta name="robots" content="noindex/.test(html)) continue;
          const found = sections(html);
          if (!found.length) continue;
          index.push([route || '/', found]);
          count += found.length;
        }
        index.sort(([a], [b]) => a.localeCompare(b));
        writeFileSync(new URL('search-index.json', dir), JSON.stringify(index));
        logger.info(`${count} sections across ${index.length} pages in search-index.json`);
      },
    },
  };
}
