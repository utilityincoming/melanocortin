// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import { lastmod } from './src/lib/pagedates.mjs';
import literatureExcerpts from './src/integrations/literature-excerpts.mjs';
import feed from './src/integrations/feed.mjs';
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
          .map((loc) => `<url><loc>${loc}</loc><lastmod>${lastmod(new URL(loc).pathname)}</lastmod></url>`)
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

// https://astro.build/config
export default defineConfig({
  site: SITE,
  // Canonical URLs are slash-free; keep routing + sitemap consistent with them.
  trailingSlash: 'never',
  redirects: {
    '/tools/selectivity': '/selectivity',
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
  // Styles ship as cached files: the shared sheet is /_astro/site.[hash].css
  // and each page links the small sheets of the components it uses. Only
  // src/styles/critical.css is inlined, by BaseLayout.
  build: { inlineStylesheets: 'never' },
  adapter: vercel(),
  integrations: [
    mdx(),
    react(),
    sitemap({
      filter: inSitemap,
      // Emit a real <lastmod> per URL from each page's last git commit date.
      // Reader-facing bylines stay year-only by editorial policy; this is a
      // machine-only freshness signal for crawlers.
      serialize(item) {
        try {
          item.lastmod = lastmod(new URL(item.url).pathname);
        } catch {
          /* leave lastmod unset rather than break the build */
        }
        return item;
      },
    }),
    flatSitemap(),
    slashedRedirects(),
    literatureExcerpts(),
    feed(),
  ],
  vite: {
    plugins: [tailwindcss()],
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
