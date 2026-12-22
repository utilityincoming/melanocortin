// Preloads each page's tool script. src/scripts/site.ts imports a tool when
// its [data-module] element is on the page, so without this the browser would
// learn of the file only after running site.ts, one round trip late, and
// controls that the script reveals would appear after first paint.
//
// The path comes from the import() in the built entry, so it always names the
// URL that site.ts will ask for. Tools behind data-module-on-open wait for the
// reader and are not preloaded.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** Maps tool names to their script paths, read from the built entry. */
export function toolScripts(entry) {
  return new Map(Array.from(entry.matchAll(/import\([`"']\.\/((.+?)\.[\w-]+\.js(?:\?[^`"']*)?)[`"']\)/g), ([, file, name]) => [name, '/_astro/' + file]));
}

function preload(dir) {
  let count = 0;
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html'))) {
    const path = join(dir, file);
    const html = readFileSync(path, 'utf8');
    const tool = html.match(/ data-module="([\w-]+)"/)?.[1];
    if (!tool || html.includes('rel="modulepreload"')) continue;
    const entry = html.match(/<script type="module" src="(\/_astro\/[^"?]+)/)?.[1];
    const script = entry && toolScripts(readFileSync(join(dir, entry), 'utf8')).get(tool);
    if (!script) throw new Error(`tool-preload: ${file} names data-module="${tool}", which src/scripts/site.ts does not import`);
    writeFileSync(path, html.replace('</head>', `<link rel="modulepreload" href="${script}"></head>`));
    count++;
  }
  return count;
}

/** @returns {import('astro').AstroIntegration} */
export default function toolPreload() {
  return {
    name: 'tool-preload',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const count = preload(fileURLToPath(dir));
        // The Vercel adapter serves a copy of the static output.
        const vercel = fileURLToPath(new URL('../../.vercel/output/static/', import.meta.url));
        if (existsSync(join(vercel, 'index.html'))) preload(vercel);
        logger.info(`${count} tool scripts preloaded`);
      },
    },
  };
}
