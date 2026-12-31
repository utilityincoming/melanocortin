// Deep-link landing gate over the BUILT pages in dist/ (Playwright).
//
//   npm run check:anchors   (after a build; CI runs it, postbuild does not)
//   node scripts/check-anchors.mjs [--report] [--width 390|1280]
//
// Opens sampled fragment targets (#ref-N, #cite-*, #stage-*, #fig-*, #figure-*, #src-*,
// .aff-row and .variant-record ids) in a fresh page at 390px and 1280px wide
// and fails unless the target's top edge settles within 200px of the
// viewport top. This is what breaks when a block above the target uses
// content-visibility: auto with a placeholder height that differs from its
// real one: the browser scrolls to the estimated offset, then the content
// above lays out and pushes the target away.
//
// A target too close to the end of the page to reach the top passes when the
// page is scrolled to its bottom and the target is in view.
//
// Targets per page: the first, middle and last id of each pattern, so the
// deepest (most affected) ones are always covered.

import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { localBuild } from './performance-fixture.mjs';

const PAGES = [
  '/', '/setmelanotide', '/receptors/mc4r', '/binding-matrix', '/directory',
  '/topical-tanning', '/pipeline', '/genetics', '/selectivity/agrp', '/afamelanotide',
];
const PATTERNS = [/^ref-/, /^cite-/, /^stage-/, /^fig-/, /^figure-/, /^src-/];
const CLASSES = ['aff-row', 'variant-record'];
const ALL_WIDTHS = [[390, 844], [1280, 800]];
// CI runs each width as its own job; without --width both are checked.
const onlyWidth = process.argv.includes('--width') ? process.argv[process.argv.indexOf('--width') + 1] : null;
const WIDTHS = ALL_WIDTHS.filter(([w]) => !onlyWidth || String(w) === onlyWidth);
if (!WIDTHS.length) {
  console.error(`check-anchors: unknown --width ${onlyWidth}; use ${ALL_WIDTHS.map(([w]) => w).join(' or ')}.`);
  process.exit(2);
}
const TOLERANCE = 200;
const report = process.argv.includes('--report');
// Diagnostic: render everything (no content-visibility) to tell placeholder
// drift apart from other late layout.
const forceVisible = process.argv.includes('--force-visible');

const fileFor = (route) => (route === '/' ? 'dist/index.html' : `dist${route}/index.html`);
const pick = (list) => [...new Set([list[0], list[Math.floor(list.length / 2)], list.at(-1)])].filter(Boolean);

function targets(route) {
  const html = readFileSync(fileFor(route), 'utf8');
  const tags = [...html.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/gi)].map((m) => ({ id: m[1], tag: m[0] }));
  const ids = [];
  for (const re of PATTERNS) {
    // Captions and other helper ids share the prefix; anchors point at the block.
    ids.push(...pick(tags.filter((t) => re.test(t.id) && !/-(caption|title|desc|label)$/.test(t.id)).map((t) => t.id)));
  }
  for (const c of CLASSES) {
    ids.push(...pick(tags.filter((t) => new RegExp(`class="[^"]*\\b${c}\\b`).test(t.tag)).map((t) => t.id)));
  }
  return [...new Set(ids)];
}

const base = process.env.FIGURE_CHECK_URL || (await localBuild());
// Same fallback as audit-site.mjs: Playwright's own browser, else the
// preinstalled Chromium in cloud containers.
const browser = await chromium
  // Needs a browser, so it runs in CI (CHROME_PATH, the runner's Chrome) and
  // locally, not in postbuild: Vercel's build image has no browser.
  .launch({ executablePath: process.env.CHROME_PATH || process.env.CHROMIUM_PATH || undefined })
  .catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
const failures = [];
let checked = 0;
let worst = { off: 0, line: '' };
try {
  for (const [width, height] of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    for (const route of PAGES) {
      for (const id of targets(route)) {
        const page = await ctx.newPage();
        if (forceVisible) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), { textContent: '*{content-visibility:visible!important}' }))));
        await page.goto(new URL(`${route}#${encodeURIComponent(id)}`, base).href, { waitUntil: 'load' });
        // html { scroll-behavior: smooth } animates the jump, and late layout
        // (fonts, content-visibility relayout) can move it again: wait until
        // scrollY has held still for 500 ms (6 s at most) before measuring.
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => new Promise((done) => {
          let last = -1, still = 0, waited = 0;
          const tick = () => {
            still = scrollY === last ? still + 100 : 0;
            last = scrollY;
            waited += 100;
            if (still >= 500 || waited >= 6000) done();
            else setTimeout(tick, 100);
          };
          tick();
        }));
        const r = await page.evaluate((id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          const box = el.getBoundingClientRect();
          const expected = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + parseFloat(getComputedStyle(el).scrollMarginTop);
          const atBottom = scrollY >= document.documentElement.scrollHeight - innerHeight - 2;
          return { top: Math.round(box.top), visible: box.height > 0 || box.width > 0, atBottom, inView: box.top >= 0 && box.top < innerHeight, expected: Math.round(expected || 0) };
        }, id);
        checked++;
        const line = `${width}px ${route}#${id}: ${r ? `top ${r.top}px, intended ${r.expected}px${r.atBottom ? ' (page bottom)' : ''}` : 'missing'}`;
        if (report) console.log('  ' + line);
        // A target near the end of the page cannot reach the top: accept it
        // when the page is scrolled as far as it goes and the target shows.
        const landed = r && r.visible && (r.atBottom ? r.inView : Math.abs(r.top - r.expected) <= TOLERANCE);
        if (!landed) failures.push(line);
        else if (!r.atBottom && Math.abs(r.top - r.expected) > worst.off) worst = { off: Math.abs(r.top - r.expected), line };
        await page.close();
      }
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  for (const f of failures) console.error('  ✗ ' + f);
  console.error(`check-anchors: ${failures.length} of ${checked} fragment loads missed their intended landing line by more than ${TOLERANCE}px.`);
  process.exit(1);
}
console.log(`check-anchors: ${checked} fragment loads across ${PAGES.length} pages at ${WIDTHS.map((w) => w[0] + 'px').join(' and ')} land within ${TOLERANCE}px of their intended line (worst ${worst.off}px${worst.line ? ': ' + worst.line : ''}).`);
