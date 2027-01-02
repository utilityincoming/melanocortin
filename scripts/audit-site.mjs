// Site audit over the BUILT output: routes, link integrity, SEO/sharing meta,
// JSON-LD structure, heading hierarchy, and (with --axe) axe-core on sample
// pages. Prints a summary and writes JSON to reports/ (git-ignored).
//
//   npm run build && node scripts/audit-site.mjs [--axe] [--theme light|dark] [--json out.json]
//
// Exit code is non-zero when any hard check fails, so it can gate CI.
// Rich-result checks mirror Google's documented required properties for
// Article, BreadcrumbList and FAQPage; they are a local stand-in for the
// Rich Results Test, which has no offline/API mode.

import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { cspHeaders } from './performance-fixture.mjs';
import { join, relative, extname, dirname } from 'node:path';
import { parse, parseFragment } from 'parse5';

const SITE = 'https://melanocortin.com';
const DIR = ['.vercel/output/static', 'dist'].find((d) => existsSync(d));
if (!DIR) {
  console.error('✗ No built output. Run `npm run build` first.');
  process.exit(2);
}
const args = process.argv.slice(2);
const wantAxe = args.includes('--axe');
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
// axe covers every built page by default; --pages /a,/b narrows it.
const onlyPages = args.includes('--pages') ? args[args.indexOf('--pages') + 1].split(',') : null;
// CI runs each theme as its own job; without --theme both are checked.
const onlyTheme = args.includes('--theme') ? args[args.indexOf('--theme') + 1] : null;
const THEMES = ['light', 'dark'].filter((t) => !onlyTheme || t === onlyTheme);
if (!THEMES.length) {
  console.error(`✗ Unknown --theme ${onlyTheme}; use light or dark.`);
  process.exit(2);
}
const CONCURRENCY = 4;

const walk = (d) => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const routeOf = (file) => {
  const r = relative(DIR, file).replace(/\\/g, '/').replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  return '/' + r;
};

// ---- tiny parse5 helpers -------------------------------------------------
function* nodes(n) {
  yield n;
  for (const c of n.childNodes ?? []) yield* nodes(c);
  if (n.content) yield* nodes(n.content);
}
const attr = (n, k) => n.attrs?.find((a) => a.name === k)?.value;
const text = (n) => [...nodes(n)].filter((x) => x.nodeName === '#text').map((x) => x.value).join('');
const normalized = (s) => s.replace(/\s+/g, ' ').trim();

// ---- load pages ----------------------------------------------------------
const htmlFiles = walk(DIR).filter((f) => f.endsWith('.html'));
const assets = new Set(walk(DIR).map((f) => '/' + relative(DIR, f).replace(/\\/g, '/')));
const pages = htmlFiles.map((file) => {
  const html = readFileSync(file, 'utf8');
  const doc = parse(html);
  const all = [...nodes(doc)];
  const metas = all.filter((n) => n.nodeName === 'meta');
  const meta = (k) => metas.find((m) => attr(m, 'name') === k || attr(m, 'property') === k);
  const ld = all
    .filter((n) => n.nodeName === 'script' && attr(n, 'type') === 'application/ld+json')
    .map((n) => {
      try { return JSON.parse(text(n)); } catch (e) { return { __error: String(e) }; }
    });
  return {
    route: routeOf(file),
    html,
    title: text(all.find((n) => n.nodeName === 'title') ?? { childNodes: [] }).trim(),
    description: attr(meta('description') ?? {}, 'content'),
    canonical: attr(all.find((n) => n.nodeName === 'link' && attr(n, 'rel') === 'canonical') ?? {}, 'href'),
    noindex: /noindex/.test(attr(meta('robots') ?? {}, 'content') ?? ''),
    og: Object.fromEntries(['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:image:type', 'og:type'].map((k) => [k, attr(meta(k) ?? {}, 'content')])),
    tw: Object.fromEntries(['twitter:card', 'twitter:title', 'twitter:image'].map((k) => [k, attr(meta(k) ?? {}, 'content')])),
    ld,
    ids: new Set(all.map((n) => attr(n, 'id')).filter(Boolean)),
    hrefs: all.filter((n) => n.nodeName === 'a' && attr(n, 'href') != null).map((n) => attr(n, 'href')),
    headings: all.filter((n) => /^h[1-6]$/.test(n.nodeName)).map((n) => ({ level: +n.nodeName[1], text: text(n).trim().slice(0, 60) })),
    hasFaq: all.some((n) => attr(n, 'id') === 'common-questions' ||
      (/^h[1-6]$/.test(n.nodeName) && normalized(text(n)) === 'Common questions')),
    // Compare the disclosure controls and their panels directly. Document text
    // also contains the JSON-LD script, so it can match a missing question.
    faq: all.filter((n) => attr(n, 'class')?.split(/\s+/).includes('faq-toggle')).map((button) => {
      const label = button.childNodes.find((n) => n.nodeName === 'span');
      const panel = all.find((n) => attr(n, 'data-faq-panel') != null && attr(n, 'id') === attr(button, 'aria-controls'));
      return { question: label && normalized(text(label)), answer: panel && normalized(text(panel)) };
    }),
  };
});
const routes = new Set(pages.map((p) => p.route));
const idsByRoute = new Map(pages.map((p) => [p.route, p.ids]));

// Vercel routing config: redirects and the 404 fallback.
const redirects = new Map();
let notFound = null;
const cfgPath = '.vercel/output/config.json';
if (existsSync(cfgPath)) {
  for (const r of JSON.parse(readFileSync(cfgPath, 'utf8')).routes ?? []) {
    const exact = /^\^(\/[\w/.-]+)\$$/.exec(r.src ?? '')?.[1];
    if (exact && r.status >= 300 && r.status < 400) redirects.set(exact, r.headers?.Location);
    if (r.src === '^/.*$' && r.status === 404) notFound = r.dest;
  }
}

// ---- checks --------------------------------------------------------------
const problems = [];
const flag = (route, check, msg) => problems.push({ route, check, msg });

// Utilities global.css drops from Tailwind's output. Tailwind reads every file
// as plain text and generates a utility for any token shaped like one, so a CSS
// property, an SVG attribute or a word in prose can mint a class nothing asked
// for. Dropping those saves real bytes, but it also means markup asking for one
// would get a class with no rule behind it and fail silently. The list is read
// from global.css rather than repeated here, so the two cannot drift apart;
// brace patterns like pl-{7737,...} are skipped, being codes rather than
// classes anyone writes.
const excluded = [...readFileSync('src/styles/global.css', 'utf8')
  .matchAll(/@source not inline\('([^']+)'\)/g)]
  .flatMap((m) => m[1].split(/\s+/))
  .filter((c) => /^[a-z][a-z-]*$/.test(c));
for (const p of pages) {
  const used = new Set();
  for (const m of p.html.matchAll(/\sclass="([^"]*)"/g)) for (const c of m[1].split(/\s+/)) used.add(c);
  for (const c of excluded) {
    if (used.has(c)) flag(p.route, 'excluded-utility',
      `uses class "${c}", which global.css excludes from Tailwind's output, so it has no rule behind it`);
  }
}

// Links
const linkStats = { internal: 0, broken: 0, viaRedirect: 0 };
const inbound = new Map([...routes].map((r) => [r, 0]));
for (const p of pages) {
  for (let href of p.hrefs) {
    href = href.trim();
    if (/\$\{|\{\{/.test(href)) continue;
    if (href.startsWith(SITE)) href = href.slice(SITE.length) || '/';
    if (href.startsWith('#') || href.startsWith('?')) href = p.route + href;
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    let path = href.split('#')[0].split('?')[0];
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    path ||= '/';
    linkStats.internal++;
    if (redirects.has(path)) { linkStats.viaRedirect++; flag(p.route, 'link-redirect', `${href} → ${redirects.get(path)}`); path = redirects.get(path); }
    if (routes.has(path)) {
      if (path !== p.route) inbound.set(path, inbound.get(path) + 1);
      // A valid route can still point to a renamed figure, record or section.
      const hash = new URL(href, SITE).hash.slice(1).split(':~:')[0];
      if (hash && !idsByRoute.get(path).has(decodeURIComponent(hash))) {
        linkStats.broken++;
        flag(p.route, 'link-fragment', href);
      }
      continue;
    }
    if (assets.has(path)) continue;
    linkStats.broken++;
    flag(p.route, 'link-broken', href);
  }
}
const content = pages.filter((p) => !p.noindex);
const orphans = content.filter((p) => p.route !== '/' && inbound.get(p.route) === 0).map((p) => p.route);
for (const o of orphans) flag(o, 'orphan', 'no internal inbound links');

// Sitemap / robots
const sitemapFiles = [...assets].filter((a) => /^\/sitemap[^/]*\.xml$/.test(a));
// Check the two entry points independently. Combining them can hide a
// missing URL in the flat sitemap advertised by robots.txt.
const canonicals = new Set(content.map(p => p.canonical));
function checkSitemap(name, files) {
  const urls = new Set();
  for (const file of files) {
    if (!assets.has(file)) {
      flag(name, 'sitemap', `missing ${file}`);
      continue;
    }
    const xml = readFileSync(join(DIR, file), 'utf8');
    for (const [, loc, date] of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?/g)) {
      if (urls.has(loc)) flag(file, 'sitemap', `duplicate URL ${loc}`);
      if (!canonicals.has(loc)) flag(file, 'sitemap', `noncanonical URL ${loc}`);
      // A page without a recorded change date has no <lastmod>. One that is
      // given must be a real day, not in the future (a day of slack for time zones).
      if (date && !(Date.parse(date) <= Date.now() + 864e5)) flag(file, 'sitemap-lastmod', `invalid date ${date} for ${loc}`);
      urls.add(loc);
    }
  }
  for (const url of canonicals) if (!urls.has(url)) flag(name, 'sitemap', `missing ${url}`);
  return urls;
}
const sitemapUrls = checkSitemap('/sitemap.xml', ['/sitemap.xml']);
const index = '/sitemap-index.xml';
const indexXml = assets.has(index) ? readFileSync(join(DIR, index), 'utf8') : '';
const parts = [];
for (const [, loc] of indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const path = loc.slice(SITE.length);
  if (loc.startsWith(SITE) && /^\/sitemap-\d+\.xml$/.test(path)) parts.push(path);
  else flag(index, 'sitemap', `unexpected sitemap URL ${loc}`);
}
if (!parts.length) flag(index, 'sitemap', 'missing or empty index');
else checkSitemap(index, parts);
const robots = assets.has('/robots.txt') ? readFileSync(join(DIR, 'robots.txt'), 'utf8') : '';
if (!/^Sitemap:\s*https:\/\/melanocortin\.com\/sitemap\.xml\s*$/m.test(robots)) {
  flag('/robots.txt', 'robots', 'missing reference to the flat sitemap');
}

// 404
if (!routes.has('/404')) flag('/404', '404', 'no 404 page');
if (notFound !== '/404.html') flag('/404', '404', `fallback route is ${notFound ?? 'missing'} (expected /404.html with status 404)`);

// Meta
const descSeen = new Map();
for (const p of content) {
  if (!p.title) flag(p.route, 'title', 'missing');
  if (!p.description) flag(p.route, 'description', 'missing');
  else descSeen.set(p.description, [...(descSeen.get(p.description) ?? []), p.route]);
  if (p.canonical !== SITE + (p.route === '/' ? '/' : p.route)) flag(p.route, 'canonical', `got ${p.canonical}`);
  for (const [k, v] of Object.entries({ ...p.og, ...p.tw })) if (!v) flag(p.route, 'social', `${k} missing`);
  for (const [key, value] of Object.entries({ title: p.title, description: p.description, url: p.canonical })) {
    if (p.og[`og:${key}`] !== value) flag(p.route, 'social', `og:${key} differs from page metadata`);
  }
  if (!/<meta name="author" content="[^"]+"/.test(p.html)) flag(p.route, 'meta', 'author missing');
  if (!/<meta name="robots" content="(?:noindex, follow|max-image-preview:large, max-snippet:-1)"/.test(p.html)) flag(p.route, 'meta', 'robots missing');
  const img = p.og['og:image'];
  if (img && !assets.has(new URL(img).pathname)) flag(p.route, 'social', `og:image ${img} not emitted`);
}
for (const [, rs] of descSeen) if (rs.length > 1) for (const r of rs) flag(r, 'description', `duplicate with ${rs.filter((x) => x !== r).join(', ')}`);
const titleSeen = new Map();
for (const p of content) titleSeen.set(p.title, [...(titleSeen.get(p.title) ?? []), p.route]);
for (const [, rs] of titleSeen) if (rs.length > 1) for (const r of rs) flag(r, 'title', `duplicate with ${rs.filter((x) => x !== r).join(', ')}`);

// SERP budget. Reported, never flagged: Google truncates near 60 chars of title
// and 160 of description, but going over is an editorial call, not a defect.
// /literature/* records are excluded — their titles are generated and capped at
// 76 by literature-metadata.ts, so an editorial budget does not apply to them.
// docs/seo-audit.md quotes these numbers; keep them derivable from a build.
const editorial = content.filter((p) => !p.route.startsWith('/literature'));
const overBudget = (key, limit) =>
  editorial
    .filter((p) => (p[key]?.length ?? 0) > limit)
    .sort((a, b) => b[key].length - a[key].length)
    .map((p) => `${p.route} (${p[key].length})`);
const serp = {
  editorialPages: editorial.length,
  titlesOver60: overBudget('title', 60),
  descriptionsOver160: overBudget('description', 160),
};

// Figure captions count up from 1 in document order.
for (const p of content) {
  const numbers = [...p.html.matchAll(/<strong>Figure (\S+?)\.<\/strong>/g)].map((m) => m[1]);
  if (numbers.some((n, i) => n !== String(i + 1)) || p.html.includes('%FIGURE%')) flag(p.route, 'figures', `captions run ${numbers.join(', ')}`);
}

// Structured data
const types = (p) => p.ld.flatMap((b) => (b['@graph'] ?? [b])).map((x) => x['@type']).flat();
const nodesOf = (p, t) => p.ld.flatMap((b) => (b['@graph'] ?? [b])).filter((x) => [x['@type']].flat().includes(t));
const typeCounts = {};
for (const p of content) {
  for (const b of p.ld) if (b.__error) flag(p.route, 'jsonld', `unparseable: ${b.__error}`);
  const ts = types(p);
  for (const t of ts) typeCounts[t] = (typeCounts[t] ?? 0) + 1;
  const isArticle = ts.includes('MedicalWebPage');
  for (const b of p.ld) if (b['@context'] !== 'https://schema.org') flag(p.route, 'jsonld', '@context is not the plain schema.org string');
  if (p.route === '/') {
    const [home] = nodesOf(p, 'MedicalWebPage');
    for (const k of ['about', 'specialty', 'audience', 'citation']) if (!home?.[k]) flag(p.route, 'jsonld', `MedicalWebPage.${k} missing`);
  } else if (isArticle && !ts.includes('Article')) flag(p.route, 'jsonld', 'MedicalWebPage without Article');
  if (p.route !== '/' && !ts.includes('BreadcrumbList')) flag(p.route, 'jsonld', 'no BreadcrumbList');
  if (p.hasFaq !== ts.includes('FAQPage')) flag(p.route, 'jsonld', p.hasFaq ? 'FAQ on page but no FAQPage' : 'FAQPage without visible FAQ');
  if (ts.filter((t) => t === 'FAQPage').length > 1) flag(p.route, 'jsonld', 'more than one FAQPage');
  // speakable.cssSelector must match something on the page (schema.org validator error otherwise).
  for (const n of p.ld.flatMap((b) => (b['@graph'] ?? [b]))) {
    for (const sel of n.speakable?.cssSelector ?? []) {
      if (!new RegExp(`class="[^"]*\\b${sel.slice(1)}\\b`).test(p.html)) flag(p.route, 'jsonld', `speakable selector ${sel} matches nothing`);
    }
  }
  for (const set of nodesOf(p, 'DefinedTermSet')) {
    if (!set.hasDefinedTerm?.length) flag(p.route, 'jsonld', 'DefinedTermSet without terms');
    const ids = new Set();
    for (const t of set.hasDefinedTerm ?? []) {
      const anchor = new URL(t.url).hash.slice(1);
      if (!t.name || !t.description) flag(p.route, 'jsonld', `DefinedTerm "${t.name}" incomplete`);
      if (ids.has(anchor)) flag(p.route, 'jsonld', `duplicate DefinedTerm anchor #${anchor}`);
      ids.add(anchor);
      if (!p.html.includes(`id="${anchor}"`)) flag(p.route, 'jsonld', `DefinedTerm anchor #${anchor} not on page`);
    }
  }
  for (const a of nodesOf(p, 'Article')) {
    for (const k of ['headline', 'image', 'author', 'dateModified']) if (!a[k]) flag(p.route, 'rich-article', `Article.${k} missing`);
    if (a.dateModified && Number.isNaN(Date.parse(a.dateModified))) flag(p.route, 'rich-article', 'bad dateModified');
  }
  for (const b of nodesOf(p, 'BreadcrumbList')) {
    b.itemListElement?.forEach((it, i) => {
      if (it.position !== i + 1 || !it.name) flag(p.route, 'rich-breadcrumb', `item ${i + 1} malformed`);
      if (i < b.itemListElement.length - 1 && !it.item) flag(p.route, 'rich-breadcrumb', `item ${i + 1} missing item URL`);
      if (it.item && !routes.has(new URL(it.item).pathname)) flag(p.route, 'rich-breadcrumb', `item ${it.item} does not resolve`);
    });
  }
  for (const f of nodesOf(p, 'FAQPage')) {
    if (!Array.isArray(f.mainEntity) || !f.mainEntity.length || f.mainEntity.length !== p.faq.length) {
      flag(p.route, 'rich-faq', 'missing questions or count differs from visible FAQ');
      continue;
    }
    for (const [i, q] of f.mainEntity.entries()) {
      const a = q?.acceptedAnswer;
      if (q?.['@type'] !== 'Question' || a?.['@type'] !== 'Answer' || !p.faq[i].question || !p.faq[i].answer ||
          typeof q.name !== 'string' || normalized(q.name) !== p.faq[i].question ||
          typeof a.text !== 'string' || normalized(text(parseFragment(a.text))) !== p.faq[i].answer) {
        flag(p.route, 'rich-faq', `item ${i + 1} malformed or differs from visible FAQ`);
      }
    }
  }
}

// Headings: exactly one h1, no skipped levels going down.
for (const p of content) {
  const h1 = p.headings.filter((h) => h.level === 1).length;
  if (h1 !== 1) flag(p.route, 'headings', `${h1} <h1> elements`);
  let prev = 0;
  for (const h of p.headings) {
    if (prev && h.level > prev + 1) flag(p.route, 'headings', `h${prev} → h${h.level} at "${h.text}"`);
    prev = h.level;
  }
}

// ---- axe -----------------------------------------------------------------
const axe = {};
if (wantAxe) {
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain' };
  // Every response carries vercel.json's CSP, so a script the policy would
  // block in production is blocked here too, and flagged below.
  const csp = cspHeaders();
  const server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const cands = [p, p + '.html', join(p, 'index.html')];
    const hit = cands.map((c) => join(DIR, c)).find((f) => existsSync(f) && statSync(f).isFile());
    if (!hit) { res.writeHead(404, { ...csp, 'content-type': 'text/html' }); return res.end(readFileSync(join(DIR, '404.html'))); }
    res.writeHead(200, { ...csp, 'content-type': mime[extname(hit)] ?? 'application/octet-stream' });
    res.end(readFileSync(hit));
  }).listen(0);
  const port = server.address().port;
  const { chromium } = await import('playwright-core').catch(() => import('playwright'));
  // CHROME_PATH (CI sets it to the runner's preinstalled Chrome), else
  // Playwright's own browser, else the sandbox's preinstalled Chromium.
  const browser = await chromium
    .launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
    .catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }));
  const axePages = onlyPages ?? pages.map((p) => p.route).sort();
  const axeSrc = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
  for (const theme of THEMES) {
    const ctx = await browser.newContext({ colorScheme: theme });
    // Record CSP violations from the first byte. Init scripts and evaluate()
    // run over the devtools protocol, which the page's CSP does not govern.
    await ctx.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => window.__cspViolations.push(
        `${e.effectiveDirective} blocked ${e.blockedURI || 'inline'}${e.sample ? ` "${e.sample.slice(0, 40)}"` : ''}`));
    });
    const queue = [...axePages];
    const worker = async () => {
     for (let route; (route = queue.shift()); ) {
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(String(e.message ?? e).split('\n')[0]));
      try {
      await page.goto(`http://localhost:${port}${route}`, { waitUntil: 'load' });
      // Drive the interactive components into their open/selected states so
      // axe (and these assertions) see the states readers actually reach.
      const faq = page.locator('.faq-toggle').first();
      if (await faq.count()) {
        await faq.focus();
        await page.keyboard.press('Enter');
        const ok = await faq.evaluate((b) => b.getAttribute('aria-expanded') === 'true' && !document.getElementById(b.getAttribute('aria-controls')).hidden);
        if (!ok) flag(route, 'a11y-behaviour', 'FAQ button did not expand its panel from the keyboard');
      } else if (await page.locator('#common-questions').count()) {
        flag(route, 'a11y-behaviour', 'FAQ is not built from <button> toggles');
      }
      if (route === '/pomc') {
        const hasStatus = (await page.locator('#pomc-status').count()) > 0;
        if (!hasStatus) flag(route, 'a11y-behaviour', 'no #pomc-status live region');
        const statusText = async () => (hasStatus ? page.locator('#pomc-status').textContent() : '');
        await page.locator('.pomc-node').first().focus();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowDown');
        const focused = await page.evaluate(() => document.activeElement?.dataset.node);
        const tabStops = await page.locator('.pomc-node[tabindex="0"]').count();
        if (!focused || tabStops !== 1) flag(route, 'a11y-behaviour', `tree arrows: focused=${focused} tabStops=${tabStops}`);
        await page.keyboard.press('Enter');
        if (!/selected/.test((await statusText()) ?? '')) flag(route, 'a11y-behaviour', 'selection not announced');
        await page.locator('.tissue-btn').first().click();
        const t = (await statusText()) ?? '';
        if (!/selected \(/.test(t)) flag(route, 'a11y-behaviour', `tissue change not announced: "${t}"`);
        await page.keyboard.press('Tab'); // keyboard focus, so :focus-visible applies
        const outline = await page.evaluate(() => document.activeElement?.classList.contains('tissue-btn') ? getComputedStyle(document.activeElement).outlineStyle : 'not-a-tissue-button');
        if (outline === 'none') flag(route, 'a11y-behaviour', 'tissue button has no visible focus');
      }
      // Keyboard checks for the other interactive tools: pressing a control
      // must update its pressed state and a short status announcement.
      const pressAndRead = async (selector, statusSel) => {
        const control = page.locator(selector).first();
        await control.focus();
        await page.keyboard.press('Enter');
        return {
          pressed: await control.getAttribute('aria-pressed'),
          status: ((await page.locator(statusSel).textContent().catch(() => '')) ?? '').trim(),
        };
      };
      if (route === '/explorer') {
        if (await page.locator('#ex-detail[aria-live]').count()) flag(route, 'a11y-behaviour', 'whole detail panel is live');
        for (const sel of ['.ex-lig', '.ex-head[data-receptor="MC4R"]']) {
          const r = await pressAndRead(sel, '#ex-status');
          if (r.pressed !== 'true' || !/selected/.test(r.status)) flag(route, 'a11y-behaviour', `${sel}: pressed=${r.pressed} status="${r.status}"`);
        }
      }
      if (route === '/selectivity') {
        const r = await pressAndRead('#sv-picker button[data-pick="a-msh"]', '#sv-status');
        if (r.pressed !== 'true' || !/selected/.test(r.status)) flag(route, 'a11y-behaviour', `ligand pick: pressed=${r.pressed} status="${r.status}"`);
      }
      if (route === '/dose-curve') {
        const slider = page.locator('#dose');
        const before = await page.locator('#dose-val').textContent();
        await slider.focus();
        await page.keyboard.press('ArrowRight');
        const after = await page.locator('#dose-val').textContent();
        if ((await slider.isDisabled()) || before === after) flag(route, 'a11y-behaviour', `dose slider: value text "${before}" → "${after}"`);
      }
      // The steps above can start a smooth scroll (html { scroll-behavior:
      // smooth }). Measured mid-animation, targets near the sticky header
      // read as partly obscured, so target-size failed intermittently. Audit
      // the state readers settle in: scrollY still for 500 ms (6 s at most).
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
      // Include offscreen figures and records deferred by content-visibility.
      await page.addStyleTag({ content: '* { content-visibility: visible !important; }' });
      for (const v of new Set(await page.evaluate(() => window.__cspViolations))) flag(route, 'csp', `[${theme}] ${v}`);
      for (const m of new Set(pageErrors)) flag(route, 'script-error', `[${theme}] ${m}`);
      // Not addScriptTag: an inline <script> is what the CSP exists to block.
      await page.evaluate(axeSrc);
      const r = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target.join(' ') })));
      axe[`${route} (${theme})`] = r;
      for (const v of r) flag(route, 'axe', `[${theme}] ${v.id} (${v.impact}) ×${v.nodes} e.g. ${v.sample}`);
      } catch (e) {
        flag(route, 'axe', `[${theme}] run failed: ${String(e).split('\n')[0]}`);
      } finally {
        await page.close();
      }
     }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    await ctx.close();
  }
  await browser.close();
  server.close();
}

// ---- report --------------------------------------------------------------
const byCheck = {};
for (const p of problems) byCheck[p.check] = (byCheck[p.check] ?? 0) + 1;
const summary = {
  output: DIR,
  routes: pages.length,
  axePages: wantAxe ? Object.keys(axe).length : 0,
  indexable: content.length,
  sitemapFiles,
  sitemapUrls: sitemapUrls.size,
  links: linkStats,
  orphans,
  jsonLdTypes: typeCounts,
  serp,
  problemsByCheck: byCheck,
};
console.log(JSON.stringify(summary, null, 2));
const hard = problems.filter((p) => !['link-redirect'].includes(p.check));
for (const p of hard) console.log(`  ${p.check.padEnd(16)} ${p.route}  ${p.msg}`);
if (jsonOut) {
  mkdirSync(dirname(jsonOut), { recursive: true });
  writeFileSync(jsonOut, JSON.stringify({ summary, routes: [...routes].sort(), problems, axe }, null, 2));
}
process.exit(hard.length ? 1 : 0);
