import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { pages, attr, descendants } from './rendered-html.mjs';
import { localBuild } from './performance-fixture.mjs';

const output = fileURLToPath(new URL('../docs/evidence/', import.meta.url));
const base = process.env.FIGURE_CHECK_URL || await localBuild();
const targets = [
  ['home', '/', null],
  ['article', '/glp1-and-melanocortin', null],
  ['matrix', '/binding-matrix', '#fig-binding-affinity'],
  ['pipeline', '/pipeline', '#fig-development-stages'],
];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
// Injected over the devtools protocol: the site's CSP blocks inline <script> tags.
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const audits = [];
// Fail on an error page before anything is screenshotted into docs/evidence.
// (A same-document fragment change returns no response.)
const open = async (page, path) => {
  const response = await page.goto(new URL(path, base).href);
  assert.ok(!response || response.ok(), `${path}: HTTP ${response?.status()}`);
  return response;
};
await mkdir(output, { recursive: true });
try {
  for (const [name, route, figure] of targets) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, route);
      await page.evaluate(() => document.fonts.ready);
      if (figure) await page.locator(figure).evaluate(el => el.scrollIntoView());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route + width);
      await sharp(await page.screenshot()).webp({quality:83}).toFile(output + name + '-' + width + '.webp');
    }
    await page.setViewportSize({width:360,height:900});
    for (const colorScheme of ['dark','light']) {
      await page.emulateMedia({colorScheme});
      await open(page, route);
      await page.evaluate(axe);
      const violations = await page.evaluate(async () => (await window.axe.run({
        runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
      })).violations.map(v => ({rule:v.id, nodes:v.nodes.map(n => n.target)})));
      audits.push({route, colorScheme, violations});
    }
    await page.close();
  }
  await writeFile(output + 'accessibility.json', JSON.stringify(audits,null,2) + '\n');
  const page = await browser.newPage({colorScheme:'dark', reducedMotion:'reduce'});
  await open(page,'/directory');
  await page.getByRole('searchbox').fill('pKi');
  assert.ok(await page.locator('[data-index-group] a[href="/binding-matrix"]:visible').count());
  const indexed = new Set(await page.locator('[data-index-group] a').evaluateAll(links => links.map(a=>a.pathname)));
  // Since #218, literature records are listed in the directory's own
  // "Literature records" section (searched in the literature explorer), and
  // the explorer's A-Z and saved-view pages are linked from /literature, not
  // the search index. Comparison pages such as /literature/timeline are not
  // records, so they are in the search index instead.
  const listedRecords = new Set(await page.locator('.directory-literature a').evaluateAll(links => links.map(a=>a.pathname)));
  const explorerPages = [];
  let literatureLinks = new Set();
  let deep = 0;
  for await (const {path,nodes} of pages()) {
    if (['/404','/404.html','/'].includes(path)) continue;
    if (path === '/literature') literatureLinks = new Set(nodes.map(n=>attr(n,'href')).filter(Boolean));
    if (/^\/literature\/(letter|view)\//.test(path)) explorerPages.push(path);
    else if (path.startsWith('/literature/')) assert.ok(listedRecords.has(path) || indexed.has(path), 'Missing from directory literature records and search ' + path);
    else if (path !== '/directory') assert.ok(indexed.has(path), 'Missing from search ' + path);
    assert.ok(nodes.some(n=>attr(n,'href')?.startsWith('/directory')), 'Search entry ' + path);
    const breadcrumb = nodes.find(n=>attr(n,'aria-label') === 'Breadcrumb');
    assert.ok(breadcrumb,path);
    const schema = nodes.filter(n=>attr(n,'type')==='application/ld+json').flatMap(n=>JSON.parse(n.childNodes[0].value)['@graph'] ?? []).find(n=>n['@type']==='BreadcrumbList');
    assert.ok(schema,path);
    const trail = descendants(breadcrumb).filter(n=>n.tagName==='a').map(n=>attr(n,'href'));
    assert.deepEqual(schema.itemListElement.slice(0,-1).map(i=>new URL(i.item).pathname),trail,path);
    deep++;
  }
  assert.ok(explorerPages.length);
  for (const path of explorerPages) assert.ok(literatureLinks.has(path), 'Not linked from /literature ' + path);
  const color = () => page.evaluate(()=>getComputedStyle(document.body).backgroundColor);
  const dark = await color();
  const appearance = page.getByRole('group', { name: 'Appearance' });
  await appearance.getByRole('radio', { name: 'Light' }).check();
  await page.waitForFunction(previous => getComputedStyle(document.body).backgroundColor !== previous, dark);
  const light = await color();
  assert.notEqual(dark,light);
  await page.reload();
  assert.equal(await color(),light);
  await appearance.getByRole('radio', { name: 'System' }).check();
  await page.waitForFunction(previous => getComputedStyle(document.body).backgroundColor === previous, dark);
  await open(page,'/binding-matrix');
  const chart = page.locator('#fig-binding-affinity');
  await sharp(await chart.screenshot()).webp().toFile(output+'matrix-dark.webp');
  await page.emulateMedia({media:'print',colorScheme:'light'});
  await sharp(await chart.screenshot()).grayscale().webp().toFile(output+'matrix-print-grayscale.webp');
  await open(page,'/pomc');
  assert.ok(await page.locator('.fig-source').first().isVisible());
  await page.pdf({path:output+'pomc-print.pdf',format:'A4',printBackground:true});
  for (const javaScriptEnabled of [false,true]) {
    const plain = await browser.newPage({javaScriptEnabled,reducedMotion:'reduce'});
    for (const [path,fragment] of [['/binding-matrix','cell-agrp-MC4R'],['/explorer','pair-agrp-MC4R'],['/selectivity/agrp','pair-agrp-MC4R'],['/pipeline','stage-setmelanotide']]) {
      await open(plain,path+'#'+fragment);
      assert.equal(await plain.locator(':target').getAttribute('id'),fragment);
      await plain.waitForFunction(()=>{const r=document.querySelector(':target').getBoundingClientRect(); return r.bottom>0 && r.top<innerHeight;});
    }
    await open(plain,'/glp1-and-melanocortin');
    for (const selector of ['figure svg','figcaption','table tbody tr','li[id^="ref-"]']) assert.ok(await plain.locator(selector).first().isVisible(),selector);
    await plain.close();
  }
  await open(page,'/pipeline');
  await page.emulateMedia({media:'screen'});
  const stage = page.locator('a[href="#stage-setmelanotide"]').first();
  await stage.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(url=>url.hash==='#stage-setmelanotide');
  console.log('Search coverage and breadcrumb hierarchy verified for',deep,'deep pages.');
  assert.equal(audits.flatMap(a=>a.violations).length,0,'See accessibility.json');
} finally {
  await browser.close();
}
