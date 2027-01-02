// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import { recordedLastmod } from './src/lib/pagedates.mjs';
import literatureExcerpts from './src/integrations/literature-excerpts.mjs';
import toolPreload from './src/integrations/tool-preload.mjs';
import styleVersion from './src/integrations/style-version.mjs';
import pruneCss from './src/integrations/prune-css.mjs';
import feed from './src/integrations/feed.mjs';
import sectionIndex from './src/integrations/section-index.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://melanocortin.com';
/** @param {string} page  Noindexed routes stay out: 404 and the letter indexes. */
const inSitemap = (page) => !page.includes('/404') && !/(^|\/)literature\/letter\//.test(page);

// /sitemap.xml — the conventional address crawlers and tools probe first.
// Built from the same route manifest Astro hands every integration, with the
// same filter and <lastmod> source as @astrojs/sitemap (which keeps emitting
// sitemap-index.xml for IndexNow), so adding a page needs no sitemap edit.
/** @returns {import('astro').AstroIntegration} */
function flatSitemap() {
  return {
    name: 'flat-sitemap',
    hooks: {
      'astro:build:done': ({ dir, pages }) => {
        const urls = pages
          .map(({ pathname }) => new URL('/' + pathname.replace(/\/$/, ''), SITE).href)
          .filter(inSitemap)
          .sort();
        const body = urls
          .map((loc) => {
            const date = recordedLastmod(new URL(loc).pathname);
            return `<url><loc>${loc}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
          })
          .join('');
        writeFileSync(
          new URL('sitemap.xml', dir),
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>\n`,
        );
      },
    },
  };
}


// One-hop redirects for slashed aliases. The Vercel adapter puts its catch-all
// "drop the trailing slash" 308 ahead of the alias redirects, so /mc1r/ took
// two hops (/mc1r/ → /mc1r → /receptors/mc1r). Give every exact-path redirect
// a slashed twin, placed before that rule, that goes straight to the target.
// Derived from the adapter's own output, so the redirects above stay the only
// list to maintain.
/** @returns {import('astro').AstroIntegration} */
function slashedRedirects() {
  return {
    name: 'slashed-redirects',
    hooks: {
      'astro:build:done': () => {
        const file = new URL('./.vercel/output/config.json', import.meta.url);
        if (!existsSync(file)) return;
        /** @typedef {{ src?: string, status?: number, headers?: Record<string, string> }} Route */
        /** @type {{ routes: Route[] }} */
        const config = JSON.parse(readFileSync(file, 'utf8'));
        const strip = config.routes.findIndex((r) => r.src === '^/(.*)/$' && r.status === 308);
        if (strip === -1) throw new Error('slashed-redirects: trailing-slash rule not found in .vercel/output/config.json');
        const twins = config.routes
          .slice(strip + 1)
          .filter((r) => r.headers?.Location && [301, 302, 307, 308].includes(r.status ?? 0) && /^\^\/[\w/-]+\$$/.test(r.src ?? ''))
          .map((r) => ({ ...r, src: (r.src ?? '').replace(/\$$/, '/$') }));
        config.routes.splice(strip, 0, ...twins);
        writeFileSync(file, JSON.stringify(config, null, '\t'));
      },
    },
  };
}

// Hashed files may be cached for a year, but only once they exist. The adapter
// sets that header before it looks for the file, so a 404 carried it too. During
// a deploy a new page can ask the old deployment for its stylesheet; Cloudflare
// then kept that 404 and served the page unstyled. Set the header on hits, and
// tell caches not to keep a miss.
function cacheOnlyFoundAssets() {
  return {
    name: 'cache-only-found-assets',
    hooks: {
      'astro:build:done': () => {
        const file = new URL('./.vercel/output/config.json', import.meta.url);
        if (!existsSync(file)) return;
        /** @typedef {{ src?: string, handle?: string, status?: number, dest?: string, continue?: boolean, headers?: Record<string, string> }} Route */
        /** @type {{ routes: Route[] }} */
        const config = JSON.parse(readFileSync(file, 'utf8'));
        const { routes } = config;
        const at = routes.findIndex((r) => r.src?.startsWith('^/_astro') && r.headers?.['cache-control']?.includes('immutable'));
        const files = routes.findIndex((r) => r.handle === 'filesystem');
        if (at === -1 || files < at || routes.some((r) => r.handle === 'hit')) throw new Error('cache-only-found-assets: unexpected routes in .vercel/output/config.json');
        const [immutable] = routes.splice(at, 1);
        routes.splice(files, 0, { src: immutable.src, dest: '/404.html', status: 404, headers: { 'cache-control': 'no-store' } });
        routes.push({ handle: 'hit' }, immutable);
        writeFileSync(file, JSON.stringify(config, null, '\t'));
      },
    },
  };
}

// One file per tool. The bundler would move a helper that two tools share
// (src/lib/study.ts, tool-url.ts) into a third chunk, a further request on
// every page that uses it. Resolving each tool's imports under its own query
// gives the tool a private copy; no page loads two tools, so nothing repeats.
/** @returns {import('vite').Plugin} */
function toolBundles() {
  return {
    name: 'tool-bundles',
    apply: 'build',
    enforce: 'pre',
    async resolveId(source, importer) {
      const tool = importer?.match(/\/src\/scripts\/([\w-]+)\.ts$/)?.[1] ?? importer?.match(/\?tool=([\w-]+)$/)?.[1];
      if (!tool || tool === 'site') return null;
      const found = await this.resolve(source, importer, { skipSelf: true });
      return found && !found.external && !found.id.includes('?') ? { ...found, id: `${found.id}?tool=${tool}` } : found;
    },
    // Vite wraps import() in a helper that preloads the chunk's dependencies.
    // Tools are single files, so there are none: keep the import, drop the helper.
    transform: {
      order: 'pre',
      filter: { id: /vite\/preload-helper/ },
      handler: () => ({ code: 'export const __vitePreload = (load) => load();', map: null }),
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site: SITE,
  // Canonical URLs are slash-free; keep routing + sitemap consistent with them.
  trailingSlash: 'never',
  redirects: {
    // /selectivity is the one address for the selectivity tool.
    '/tools/selectivity': '/selectivity',
    '/selectivity/receptor': '/selectivity',
    // Bare receptor slugs are a common guess; send them to the real pages.
    '/mc1r': '/receptors/mc1r',
    '/mc2r': '/receptors/mc2r',
    '/mc3r': '/receptors/mc3r',
    '/mc4r': '/receptors/mc4r',
    '/mc5r': '/receptors/mc5r',
    // Brand names and lab codes people type for the compound pages.
    '/imcivree': '/setmelanotide',
    '/scenesse': '/afamelanotide',
    '/vyleesi': '/bremelanotide',
    '/pt-141': '/bremelanotide',
    '/mt-2': '/melanotan',
    '/mt2': '/melanotan',
    '/melanotan-2': '/melanotan',
  },
  // Fully static content site: prerender every route to edge-cached HTML.
  // Nothing here renders at request time, so static wins on TTFB, crawl
  // reliability, and cost. Web Analytics is loaded by BaseLayout, so the adapter needs no options.
  output: 'static',
  // Every page carries its CSS inline. Linked sheets block first paint on a
  // cold visit: on check:performance's slow-4G profile three sheets put LCP at
  // 1597-1920 ms against a 1500 ms budget; inline, the same pages measured
  // 790-1000 ms. The cost is 8-11 KB (brotli) per later page that a cached
  // sheet would have saved. pruneCss() then drops the rules a page cannot use.
  build: { inlineStylesheets: 'always' },
  // Scope component styles with a class, not Astro's default
  // data-astro-cid-<hash> attribute. Both are one class worth of specificity,
  // so the cascade is unchanged, but the class rides along inside an existing
  // class attribute instead of adding one of its own: 1.6 KB off a literature
  // record, 0.9 MB off the site. Inlined CSS (above) is most of a record page
  // and is fixed by the LCP budget, so this is where the room comes from.
  // Renders are pixel-identical; re-check with a screenshot diff if changed.
  scopedStyleStrategy: 'class',
  adapter: vercel(),
  integrations: [
    mdx(),
    react(),
    sitemap({
      filter: inSitemap,
      // Emit a real <lastmod> per URL from each page's last git commit date,
      // and none for a page without a recorded one.
      // Reader-facing bylines stay year-only by editorial policy; this is a
      // machine-only freshness signal for crawlers.
      serialize(item) {
        const date = recordedLastmod(new URL(item.url).pathname);
        return date ? { ...item, lastmod: date } : item;
      },
    }),
    flatSitemap(),
    slashedRedirects(),
    cacheOnlyFoundAssets(),
    literatureExcerpts(),
    toolPreload(),
    styleVersion(),
    pruneCss(),
    feed(),
    sectionIndex(),
  ],
  vite: {
    environments: { client: { build: { modulePreload: false } } },
    plugins: [tailwindcss(), toolBundles()],
    build: {
      // Never inline processed <script> chunks: external, hashed modules are
      // cached across pages and leave the CSP with a fixed set of inline
      // hashes. Everything else (small CSS chunks included) keeps Vite's
      // default 4 KB rule.
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
      rolldownOptions: {
        output: {
          // global.css arrives through BaseLayout; name it for what it is.
          assetFileNames: ({ names }) =>
            names.includes('BaseLayout.css') ? '_astro/site.[hash][extname]' : '_astro/[name].[hash][extname]',
        },
      },
    },
  },
});
