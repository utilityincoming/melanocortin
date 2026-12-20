// Regression metrics over a fixed page sample, from the BUILT output in dist/.
//
//   npm run build && node scripts/metrics.mjs [--ref <name>] [--compare <file>] [--no-browser]
//
// Writes .metrics/<ref>.json (ref defaults to the short HEAD sha) with, per
// sample page: HTML bytes, CSS bytes (inline + linked), script bytes (inline
// + linked + their static imports, hosted Vercel scripts at their reserved
// size), how many <style> elements precede <meta name="viewport">, Lighthouse
// mobile performance / LCP / CLS, and the axe violation count.
//
// --compare prints a per-page diff against an earlier file (for example the
// committed baseline). Lighthouse uses its default simulated mobile
// throttling, so runs are comparable across machines. Bytes are exact;
// Lighthouse numbers carry run-to-run noise, so compare them with judgement.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import ts from 'typescript';
import { localBuild } from './performance-fixture.mjs';

export const SAMPLE = ['/', '/setmelanotide', '/receptors/mc4r', '/binding-matrix', '/directory'];
// Same reservations as check-script-budget.mjs: offline builds cannot read them.
const HOSTED = new Map([
  ['/_vercel/insights/script.js', 4600],
  ['/_vercel/speed-insights/script.js', 20500],
]);
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

const args = process.argv.slice(2);
const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const ref = opt('--ref') ?? execSync('git rev-parse --short HEAD').toString().trim();
const compare = opt('--compare');
const browser = !args.includes('--no-browser');

if (!existsSync('dist/index.html')) {
  console.error('metrics: no dist/. Run `npm run build` first.');
  process.exit(2);
}

const fileFor = (route) => (route === '/' ? 'dist/index.html' : `dist${route}/index.html`);
const read = (p) => readFileSync(p, 'utf8');
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);

function scriptBytes(html) {
  const seen = new Set();
  let total = 0;
  const include = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    if (HOSTED.has(path)) return void (total += HOSTED.get(path));
    count(read('dist' + path), path);
  };
  const count = (source, base) => {
    total += Buffer.byteLength(source);
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      include(new URL(fileName, 'https://x' + base).pathname);
    }
  };
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = m;
    if (/json/.test(attr(attrs, 'type') ?? '')) continue;
    const src = attr(attrs, 'src');
    if (src) include(new URL(src, 'https://x/').pathname);
    else count(body, '/');
  }
  return total;
}

function cssBytes(html) {
  let inline = 0;
  let external = 0;
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) inline += Buffer.byteLength(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/stylesheet/i.test(attr(m[0], 'rel') ?? '')) continue;
    external += Buffer.byteLength(read('dist' + new URL(attr(m[0], 'href'), 'https://x/').pathname));
  }
  return { inline, external, total: inline + external };
}

function stylesBeforeViewport(html) {
  const at = html.search(/<meta\s[^>]*name=["']?viewport/i);
  return at === -1 ? null : (html.slice(0, at).match(/<style\b/gi) ?? []).length;
}

const pages = {};
for (const route of SAMPLE) {
  const html = read(fileFor(route));
  pages[route] = {
    htmlBytes: Buffer.byteLength(html),
    css: cssBytes(html),
    scriptBytes: scriptBytes(html),
    viewportOffset: html.search(/<meta\s[^>]*name=["']?viewport/i),
    stylesBeforeViewport: stylesBeforeViewport(html),
  };
}

if (browser) {
  const { default: puppeteer } = await import('puppeteer-core');
  const { default: lighthouse } = await import('lighthouse');
  const executablePath = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
  const base = await localBuild();
  const axeSrc = read('node_modules/axe-core/axe.min.js');
  for (const route of SAMPLE) {
    const url = new URL(route, base).href;
    const b = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    try {
      const lh = await lighthouse(url, { onlyCategories: ['performance'], formFactor: 'mobile', output: 'json', logLevel: 'error' }, undefined, await b.newPage());
      const a = lh.lhr.audits;
      pages[route].lighthouse = {
        performance: lh.lhr.categories.performance.score,
        LCP: Math.round(a['largest-contentful-paint'].numericValue),
        CLS: Number(a['cumulative-layout-shift'].numericValue.toFixed(4)),
      };
      const page = await b.newPage();
      await page.setViewport({ width: 390, height: 844 });
      await page.goto(url, { waitUntil: 'load' });
      await page.addScriptTag({ content: axeSrc });
      const violations = await page.evaluate(async (tags) => (await window.axe.run(document, { runOnly: tags })).violations.map((v) => v.id), AXE_TAGS);
      pages[route].axe = { violations: violations.length, ids: violations };
    } finally {
      await b.close();
    }
  }
}

const out = { ref, generated: new Date().toISOString().slice(0, 10), sample: SAMPLE, pages };
mkdirSync('.metrics', { recursive: true });
writeFileSync(`.metrics/${ref}.json`, JSON.stringify(out, null, 2) + '\n');
console.log(`metrics: wrote .metrics/${ref}.json`);

const flat = (p) => ({
  html: p.htmlBytes,
  cssInline: p.css.inline,
  cssExternal: p.css.external,
  script: p.scriptBytes,
  stylesBeforeViewport: p.stylesBeforeViewport,
  ...(p.lighthouse ? { perf: p.lighthouse.performance, LCP: p.lighthouse.LCP, CLS: p.lighthouse.CLS } : {}),
  ...(p.axe ? { axe: p.axe.violations } : {}),
});
if (compare) {
  const before = JSON.parse(read(compare));
  console.log(`metrics diff: ${before.ref} → ${ref}`);
  for (const route of SAMPLE) {
    const a = before.pages[route] ? flat(before.pages[route]) : {};
    const b = flat(pages[route]);
    const cells = Object.keys(b).map((k) => {
      const d = typeof b[k] === 'number' && typeof a[k] === 'number' ? b[k] - a[k] : null;
      const sign = d === null ? '' : ` (${d >= 0 ? '+' : ''}${Number.isInteger(d) ? d : d.toFixed(4)})`;
      return `${k}=${a[k] ?? '–'}→${b[k]}${sign}`;
    });
    console.log(`  ${route.padEnd(17)} ${cells.join('  ')}`);
  }
} else {
  for (const route of SAMPLE) console.log(`  ${route.padEnd(17)}`, JSON.stringify(flat(pages[route])));
}
