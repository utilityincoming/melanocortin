// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import { lastmod } from './src/lib/pagedates.mjs';
import { writeFileSync } from 'node:fs';

const SITE = 'https://melanocortin.com';
/** @param {string} page */
const inSitemap = (page) => !page.includes('/404');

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

// client:interact — hydrate an island on the first pointer, touch, focus or
// key event inside it (src/lib/client-interact.ts). The homepage previews use
// it so React is only downloaded by readers who reach for a control.
/** @returns {import('astro').AstroIntegration} */
function interactDirective() {
  return {
    name: 'client-interact',
    hooks: {
      'astro:config:setup': ({ addClientDirective }) => {
        addClientDirective({ name: 'interact', entrypoint: './src/lib/client-interact.ts' });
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
  },
  // Fully static content site: prerender every route to edge-cached HTML.
  // Nothing here renders at request time, so static wins on TTFB, crawl
  // reliability, and cost. Web Analytics is handled by the <Analytics/>
  // component in BaseLayout, so the adapter needs no options.
  output: 'static',
  adapter: vercel(),
  integrations: [
    mdx(),
    react(),
    interactDirective(),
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
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
