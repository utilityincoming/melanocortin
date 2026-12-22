// Ties each page's stylesheets to the deployment that built the page. Vercel's
// skew protection reads ?dpl= and answers from that deployment, so a page
// fetched mid-deploy still gets its own styles. Astro adds the parameter to
// scripts but not to stylesheet links.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

function version(dir, id) {
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    const path = join(dir, file);
    writeFileSync(path, readFileSync(path, 'utf8').replace(/(<link rel="stylesheet" href="\/_astro\/[^"?]+\.css)"/g, `$1?dpl=${id}"`));
  }
}

/** @returns {import('astro').AstroIntegration} */
export default function styleVersion() {
  return {
    name: 'style-version',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const id = process.env.VERCEL_DEPLOYMENT_ID;
        if (!id || process.env.VERCEL_SKEW_PROTECTION_ENABLED !== '1') return;
        version(fileURLToPath(dir), id);
        // The Vercel adapter serves a copy of the static output.
        const vercel = fileURLToPath(new URL('../../.vercel/output/static/', import.meta.url));
        if (existsSync(join(vercel, 'index.html'))) version(vercel, id);
      },
    },
  };
}
