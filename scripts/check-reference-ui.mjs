import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.FIGURE_CHECK_URL ?? 'http://localhost:4321';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  const open = route => page.goto(new URL(route, base).href);
  await open('/acth');
  const nav = page.locator('.site-nav');
  const toggle = nav.locator('summary');
  const query = nav.getByRole('searchbox');
  await toggle.press('Enter');
  assert.equal(await nav.locator('li a:visible').count(), 6);
  assert.ok(await nav.locator('a[href="/receptors/mc2r"]').isVisible());
  await query.press('Escape');
  assert.ok(await toggle.evaluate(el => document.activeElement === el));
  assert.equal(await query.isVisible(), false);
  await page.setViewportSize({ width: 1024, height: 800 });
  await toggle.click();
  await nav.locator('input:focus').waitFor({ timeout: 3000 });
  await query.fill('agrp');
  await query.press('Enter');
  await page.waitForURL(url => url.searchParams.get('q') === 'agrp' && url.hash === '#page-search');
  assert.equal(await page.locator('#page-search input').inputValue(), 'agrp');
  await page.setViewportSize({ width: 360, height: 800 });
  await open('/directory#page-search');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const dark = await paper();
  const appearance = page.locator('.theme-picker select');
  await appearance.selectOption('light');
  const light = await paper();
  assert.notEqual(light, dark);
  await open('/');
  assert.equal(await paper(), light);
  assert.equal(await page.locator('animateMotion, animate').count(), 0);
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).length), 0);
  const press = selector => page.locator(selector).first().press('Enter');
  const collections = page.locator('details.collection');
  assert.equal(await page.locator('.scientific-figure:visible').count(), 0);
  for (const summary of await collections.locator('summary').all()) await summary.press('Enter');
  assert.equal(await page.locator('.scientific-figure:visible').count(), 11);
  await press('[data-tool=explorer] button:last-child');
  await press('[data-tool=explorer] [data-panel]:visible g[role=button]:nth-of-type(2)');
  assert.match(await page.locator('[data-dial]:visible').innerText(), /Atumelnant.*MC2R.*Antagonist/);
  await press('[data-tool=selectivity] button:last-child');
  assert.ok(await page.getByText('Discovery study', { exact: true }).isVisible());
  await press('[data-tool=binding-matrix] g[role=button]');
  assert.ok(await page.locator('[data-tool=binding-matrix] a[href*=pubmed]:visible').count());
  await press('.atlas .preview-controls button:last-child');
  assert.match(await page.locator('.atlas-readout:visible').innerText(), /epidermal/i);
  await press('.sequence-preview button:last-child');
  assert.match(await page.locator('.sequence-preview [aria-live]:visible').innerText(), /α-MSH/);
  await press('.pipeline-preview .preview-controls button:nth-child(3)');
  assert.equal(await page.locator('li.pipeline-lane:visible').count(), 1);
  await press('.pipeline-program:visible');
  assert.match(await page.locator('.pipeline-readout').innerText(), /Atumelnant/);
  for (const selector of ['.release-control input', '.story-control input']) {
    const range = page.locator(selector);
    await range.press('End');
    assert.match(await range.getAttribute('aria-valuetext'), /^100%/);
  }
  await appearance.selectOption('system');
  assert.equal(await paper(), dark);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await open('/directory#page-search');
  const search = page.getByRole('searchbox');
  const results = page.locator('ul[data-index-group] a');
  const peptides = page.locator('details[data-index-group="The peptides"]');
  await peptides.locator('summary').press('Enter');
  await page.getByRole('button', { name: 'α-MSH', exact: true }).click();
  assert.equal(await results.first().getAttribute('href'), '/alpha-msh');
  for (const [term, href] of [
    ['alpha MSH', '/alpha-msh'], ['PT141', '/bremelanotide'], ['Vyleesi', '/bremelanotide'],
    ['pKi', '/binding-matrix'], ['CAH', '/congenital-adrenal-hyperplasia'], ['MC4R', '/receptors/mc4r'],
  ]) {
    await search.fill(term);
    assert.equal(await results.first().getAttribute('href'), href);
  }
  assert.equal(await results.nth(1).getAttribute('href'), '/selectivity/receptor/mc4r');
  await search.press('Escape');
  assert.ok(await peptides.locator('a').first().isVisible());
  await page.waitForURL(url => !url.searchParams.has('q'), { timeout: 3000 });
  await search.fill('mlncrtn');
  assert.ok(await page.locator('[data-index-group]:visible a:visible').count());
  await search.fill('zzzzxxxxx');
  assert.equal(await page.locator('[data-index-group]:visible').count(), 0);
  assert.match(await page.locator('#page-search [role=status]').innerText(), /No matching pages/);
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  assert.ok(await search.evaluate(input => document.activeElement === input));
  await search.fill('agrp');
  await page.waitForURL(url => url.searchParams.get('q') === 'agrp', { timeout: 3000 });
  await page.reload();
  assert.ok(await page.locator('a[href="/selectivity/agrp"]:visible').count());
  await open('/receptors/mc3r');
  const family = page.getByRole('navigation', { name: 'Receptor profiles' });
  assert.equal(await family.locator('[aria-current=page]').innerText(), 'MC3R');
  await press('#profile summary');
  assert.ok(await page.locator('#profile dl').isVisible());
  await page.getByRole('link', { name: 'Compare with MC4R' }).click();
  const guide = page.locator('#receptor-guide');
  const columns = guide.locator('th[scope=col]');
  assert.deepEqual(await columns.allTextContents(), ['MC3R profile', 'MC4R profile']);
  await guide.getByLabel('First receptor').selectOption('mc5r');
  await guide.getByLabel('Second receptor').selectOption('mc1r');
  await page.waitForURL(url => url.searchParams.get('pair') === 'mc5r,mc1r');
  await page.reload();
  assert.deepEqual(await columns.allTextContents(), ['MC5R profile', 'MC1R profile']);
  assert.ok(await guide.locator('[role=region]').evaluate(el => el.scrollWidth <= el.clientWidth));
  await guide.getByRole('checkbox').press('Space');
  assert.equal(await columns.count(), 5);
  await open('/receptors?pair=mc2r,mc2r');
  assert.equal(await columns.count(), 2);
  await open('/glossary');
  await press('#section-where-the-terms-lead summary');
  assert.equal(await page.locator('#terms .entry:visible').count(), 2);
  const glossary = page.locator('#term-search input');
  const matches = page.locator('#term-search dt a:first-child');
  for (const [term, id] of [
    ['alpha MSH', 'alpha-msh'], ['HFRW', 'his-phe-arg-trp'], ['EC₅₀', 'potency-ec50'],
    ['MRAP1', 'mrap'], ['TCMCB07', 'mifomelatide'], ['Kᵢ', 'affinity-ki'],
  ]) {
    await glossary.fill(term);
    assert.equal(await matches.first().getAttribute('href'), '/glossary#' + id);
  }
  assert.equal(await matches.count(), 1);
  await glossary.press('Escape');
  assert.equal(await page.locator('#terms .entry:visible').count(), 2);
  await glossary.fill('Kir7.1');
  await page.waitForURL(url => url.searchParams.get('q') === 'Kir7.1');
  await page.reload();
  await matches.first().click();
  await page.locator('#kir7-1:target').waitFor({ state: 'visible' });
  // Exercise the manual copy fallback without accessing the system clipboard.
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  const checkShare = async (path, query) => {
    const url = 'https://melanocortin.com' + path;
    await page.getByText('Cite this visualization', { exact: true }).click();
    for (const [format, expected] of [['plain', url], ['bibtex', `url = {${url}}`], ['view', url + query]]) {
      await page.locator(`[data-citation-target="${format}"]`).click();
      const field = page.locator(`[data-citation-format="${format}"]`);
      assert.ok(await field.isVisible());
      const value = await field.inputValue();
      if (format === 'view') assert.equal(value, expected);
      else assert.ok(value.includes(expected) && !value.includes('?'));
    }
  };
  await open('/therapeutics');
  const tx = page.locator('#compound-index');
  const lookup = tx.locator('input[type=search]');
  const compoundProfiles = await tx.locator('.profile').evaluateAll(links =>
    [...new Set(links.map(link => link.getAttribute('href')).filter(href => !href.includes('#')))]);
  assert.equal(compoundProfiles.length, 13);
  await lookup.fill('PT141');
  assert.equal(await tx.locator('.row:visible').count(), 3);
  await checkShare('/therapeutics', '?q=PT141');
  await lookup.fill('vitiligo');
  assert.equal(await tx.locator('.row:visible').count(), 1);
  assert.match(await tx.locator('.row:visible').innerText(), /Phase 3/);
  await tx.locator('button').click();
  const selectors = tx.locator('select');
  assert.equal(await selectors.first().inputValue(), 'afamelanotide');
  await selectors.last().selectOption('atumelnant');
  await page.reload();
  assert.deepEqual(await tx.locator('.result').last().locator('.status').allTextContents(), ['Phase 3', 'Early cohorts']);
  await checkShare('/therapeutics', '?first=afamelanotide&second=atumelnant');
  await page.goBack();
  assert.equal(await selectors.last().inputValue(), 'dersimelagon');
  await open('/therapeutics?first=unknown&second=atumelnant');
  assert.ok(await lookup.isVisible());
  for (const path of compoundProfiles) {
    await open(path);
    const guide = page.locator('.compound-guide');
    const anchors = guide.locator('a[href^="#"]');
    assert.equal(await anchors.count(), 3, path);
    assert.ok(await anchors.evaluateAll(items => items.every(a => document.getElementById(a.hash.slice(1)))), path);
    await guide.locator('a[href*="second="]').click();
    await tx.locator('.result .name').first().waitFor();
    assert.equal(await tx.locator('.result .name').first().getAttribute('href'), path);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
  }
  await open('/compare?receptor=MC1R+agonist');
  assert.equal(await page.locator('#programs tbody tr:visible').count(), 2);
  await page.locator('th[data-key="stage"] button').press('Enter');
  await page.reload();
  assert.match(await page.locator('#programs tbody tr:visible').first().textContent(), /Vitiligo/);
  await checkShare('/compare', '?receptor=MC1R+agonist&sort=stage&order=asc');
  await page.locator('#program-filter button').click();
  assert.equal(await page.locator('#programs tbody tr:visible').count(), 22);
  await open('/conditions');
  const finder = page.locator('.finder form');
  const entries = page.locator('#condition-list .entry:visible');
  const articles = await entries.evaluateAll(links => links.map(link => link.getAttribute('href')));
  assert.equal(articles.length, 24);
  await finder.locator('input').fill('MC1R');
  await finder.locator('select').selectOption('skin');
  await page.reload();
  assert.equal(await entries.count(), 4);
  await finder.locator('input').fill('xlp');
  assert.equal(await entries.count(), 1);
  assert.equal(await entries.first().getAttribute('href'), '/x-linked-protoporphyria');
  await finder.locator('input').fill('unknown condition');
  assert.ok(await page.locator('#empty-conditions').isVisible());
  await finder.locator('[type=reset]').click();
  assert.equal(await entries.count(), 24);
  await finder.locator('input').fill('atumelnant');
  await finder.locator('input').press('Enter');
  await page.waitForURL(url => url.hash === '#condition-list');
  assert.equal(await entries.count(), 2);
  for (const path of articles) {
    await open(path);
    const links = page.locator('.indication a[href^="#"]');
    assert.equal(await links.count(), 3, path);
    assert.ok(await links.evaluateAll(items => items.every(a => document.getElementById(a.hash.slice(1)))), path);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
  }
  for (const slug of ['alpha-msh', 'beta-msh', 'gamma-msh', 'acth', 'asip', 'agrp']) {
    await open('/' + slug);
    const guide = page.locator('.pillar-visual');
    assert.equal(await guide.locator('[aria-current=page]').getAttribute('href'), '/' + slug);
    assert.equal(await guide.locator('a[href^="/receptors/"]').count(), 5);
    assert.ok(await guide.locator('a[href^="#"]').evaluateAll(links =>
      links.every(link => document.getElementById(link.hash.slice(1)))));
  }
  await page.locator('.pillar-visual a[href*="compare="]').click();
  await page.locator('#selection tbody').waitFor();
  assert.equal(await page.locator('#selection tbody tr').count(), 5);
  assert.equal(await page.locator('#compare').inputValue(), 'a-msh');
  await page.locator('#compare').selectOption('acth');
  await checkShare('/explorer', '?ligand=agrp&compare=acth');
  await page.goBack();
  assert.equal(await page.locator('#compare').inputValue(), 'a-msh');
  await page.locator('#reset').click();
  assert.equal(await page.locator('.row-sel').count(), 0);
  await open('/explorer?utm_source=test&receptor=mc4r');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 640, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, 'Page overflow at ' + width);
  }
  assert.equal(await page.locator('.ex-head[aria-pressed=true]').getAttribute('data-receptor'), 'MC4R');
  await page.locator('.ex-lig[data-ligand=agrp]').press('Enter');
  await page.locator('#pair-agrp-MC3R a').press('ArrowRight');
  assert.equal(await page.locator(':focus').getAttribute('href'), '#pair-agrp-MC4R');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.hash === '#pair-agrp-MC4R');
  await page.locator('#pair-note a[href="/receptors/mc4r"]').waitFor();
  assert.match(await page.locator('#pair-note').textContent(), /Inverse agonist/);
  await checkShare('/explorer', '?ligand=agrp#pair-agrp-MC4R');
  await open('/explorer#pair-agrp-MC3R');
  await page.locator('#pair-agrp-MC4R a').press('Enter');
  await page.waitForURL(url => url.hash === '#pair-agrp-MC4R');
  await page.goBack();
  await page.locator('#pair-agrp-MC3R a[tabindex="0"]').waitFor();
  assert.equal(await page.locator('.record-dot[tabindex="0"]').count(), 1);
  await open('/selectivity?ligand=acth#fig-selectivity-agrp');
  assert.equal(await page.locator('.sv-slot:visible').getAttribute('data-slot'), 'agrp');
  await page.locator('.sv-srow[data-pick=setmelanotide]').press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'fig-selectivity-setmelanotide');
  await checkShare('/selectivity', '?ligand=setmelanotide');
  await page.goBack();
  assert.equal(await page.locator('.sv-slot:visible').getAttribute('data-slot'), 'agrp');
  await open('/binding-matrix?ligand=acth#cell-agrp-MC4R');
  assert.ok(await page.locator('#cell-agrp-MC4R').isVisible());
  const [revealed] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const exported = await (await import('node:fs/promises')).readFile(await revealed.path(), 'utf8');
  assert.ok(exported.includes('#cell-agrp-MC4R'));
  await open('/binding-matrix#cell-agrp-MC4R');
  await page.selectOption('#binding-ligand', 'acth');
  await page.selectOption('#binding-receptor', 'MC2R');
  await page.reload();
  assert.equal(await page.locator('#binding-values td:visible').count(), 1);
  assert.match(await page.locator('#cell-acth-MC2R').innerText(), /0\.84 nM[\s\S]*Mouse receptor/);
  await checkShare('/binding-matrix', '?ligand=acth&receptor=MC2R');
  await open('/binding-matrix');
  const first = page.locator('.matrix-hit').first();
  await first.focus();
  await page.keyboard.press('Control+ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-row'), '0');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-row'), '1');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator(':focus').getAttribute('data-col'), '1');
  const destination = await page.locator(':focus').getAttribute('href');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.hash === destination, { timeout: 5000 }).catch(() => {});
  assert.equal(new URL(page.url()).hash, destination);
  await open('/dose-curve?utm_source=test&dose=invalid');
  const initialPeak = await page.locator('#peak-bolus').innerText();
  await page.locator('#dose').focus();
  await page.keyboard.press('ArrowRight');
  const adjustedPeak = await page.locator('#peak-bolus').innerText();
  assert.notEqual(adjustedPeak, initialPeak);
  await checkShare('/dose-curve', '?dose=1.05');
  await open('/dose-curve?dose=1.05');
  assert.equal(await page.locator('#peak-bolus').innerText(), adjustedPeak);
  assert.match(await page.locator('#dose').getAttribute('aria-valuetext'), /1\.05 times/);
  await open('/glp1-and-melanocortin');
  await page.locator('.reading-nav summary').click();
  const jump = page.locator('.reading-nav a').nth(1);
  const target = await jump.getAttribute('href');
  await jump.click();
  await page.waitForURL(url => url.hash === target, { timeout: 5000 }).catch(() => {});
  assert.equal(new URL(page.url()).hash, target);
  await page.waitForFunction(hash => document.querySelector('.reading-nav [aria-current]')?.hash === hash, target);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.site-nav').isVisible(), false);
  assert.ok(await page.locator('li[id^="ref-"]').first().isVisible());
  assert.ok(await page.locator('footer').getByText(/Educational resource only/).isVisible());
  for (const [route, selectors] of [
    ['/explorer', ['.ex-head', '.ex-lig']],
    ['/selectivity', ['.sv-srow', '.sv-slot[data-active]']],
    ['/binding-matrix', ['.faq-toggle', '[data-faq-panel]']],
  ]) {
    await open(route);
    for (const selector of selectors) assert.ok(await page.locator(selector).first().isVisible(), selector);
  }
  await page.emulateMedia({ media: 'screen' });
  for (const route of ['/selectivity','/binding-matrix','/dose-curve']) {
    const dose = route === '/dose-curve';
    const choices = dose ? 'bolus,oral' : 'bremelanotide,setmelanotide';
    await open(route + '?compare=' + choices + (dose ? '&dose=2' : '&metric=pKi'));
    const table = dose ? '#routes' : route === '/selectivity' ? '#selectivity-values' : '#binding-values';
    await page.locator(table + ' .sort-column').first().press('Enter');
    await page.reload();
    assert.equal(await page.locator(table + ' tbody tr:visible').count(), 2);
    assert.equal(await page.locator('#study input:checked').count(), 2);
    if (dose) assert.equal(await page.locator('#peak-bolus').innerText(), '156%');
    const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
    const csv = await (await import('node:fs/promises')).readFile(await download.path(), 'utf8');
    assert.ok(csv.includes(dose ? '2026.1' : '2026.3.1'));
    assert.ok(csv.includes(dose ? 'dose-model-note' : 'pubmed.ncbi.nlm.nih.gov'));
    assert.equal(csv.split('\r\n').length, dose ? 244 : 10);
    await page.locator('#study input[name=min]').fill('999');
    await page.locator('#study input[name=min]').press('Tab');
    assert.equal(await page.locator(table + ' tbody tr:visible').count(), 0);
    await page.locator('#study button[type=reset]').click();
    assert.ok(await page.locator(table + ' tbody tr:visible').count());
  }
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(new URL('/receptors/#receptor-guide', base).href);
  assert.equal(await plain.locator('#receptor-guide th[scope=col]').count(), 5);
  assert.equal(await plain.locator('#receptor-guide select:visible').count(), 0);
  await plain.goto(new URL('/glossary/#message-address', base).href);
  await plain.locator('#message-address .record').waitFor({ state: 'visible' });
  assert.equal(await plain.locator('#term-search input').isVisible(), false);
  await plain.goto(new URL('/directory/#section-the-peptides', base).href);
  await plain.locator('#section-the-peptides a[href="/acth"]').waitFor({ state: 'visible' });
  assert.equal(await plain.locator('#page-search input').isVisible(), false);
  await plain.goto(new URL('/#fig-pomc-cleavage', base).href);
  await plain.locator('#fig-pomc-cleavage').waitFor({ state: 'visible' });
  assert.ok(await plain.locator('main a[href="/binding-matrix"]:visible').count());
  await plain.goto(new URL('/dose-curve', base).href);
  await plain.setViewportSize({ width: 320, height: 568 });
  await plain.locator('.site-nav summary').click();
  for (const href of ['/explorer', '/receptors', '/conditions', '/compare', '/directory']) {
    assert.ok(await plain.locator(`.site-nav details a[href="${href}"]`).isVisible());
  }
  assert.equal(await plain.locator('.site-nav form').isVisible(), false);
  await plain.locator('.site-nav summary').click();
  await plain.setViewportSize({ width: 1280, height: 720 });
  // The offscreen results table uses content-visibility: auto.
  await plain.locator('#peak-bolus').scrollIntoViewIfNeeded();
  assert.equal(await plain.locator('#peak-bolus').innerText(), initialPeak);
  assert.ok((await plain.locator('#curve-bolus').getAttribute('d')).includes('L'));
  assert.ok(await plain.locator('#dose').isDisabled());
  await plain.goto(new URL('/binding-matrix', base).href);
  assert.ok(await plain.locator('.matrix-hit').first().getAttribute('href'));
  assert.ok(await plain.locator('#binding-values tbody tr').count() > 1);
  await plain.goto(new URL('/therapeutics', base).href);
  assert.equal(await plain.locator('#compound-index input').isVisible(), false);
  await plain.locator('#catalog summary').nth(1).click();
  assert.ok(await plain.locator('#catalog a[href="/atumelnant"]').first().isVisible());
  await plain.goto(new URL('/conditions#late', base).href);
  assert.equal(await plain.locator('#condition-list .entry:visible').count(), 24);
  assert.ok(await plain.locator('#late:target').isVisible());
  assert.equal(await plain.locator('.finder form').isVisible(), false);
  await plain.goto(new URL('/explorer#pair-agrp-MC4R', base).href);
  assert.ok(await plain.locator('.ex-head').first().isDisabled());
  assert.match(await plain.locator('td:target a').getAttribute('aria-label'), /Inverse agonist/);
  await plain.goto(new URL('/selectivity', base).href);
  const profiles = plain.locator('.sv-slot');
  assert.equal(await plain.locator('.sv-slot:visible').count(), await profiles.count());
  await plain.locator('a[href="#fig-selectivity-agrp"]:visible').first().click();
  await plain.waitForURL(url => url.hash === '#fig-selectivity-agrp', { timeout: 5000 }).catch(() => {});
  assert.equal(await plain.locator(':target').getAttribute('id'), 'fig-selectivity-agrp');
  console.log('Search, shared views, citations, matrix keys, dose readout, article navigation, print and static fallbacks passed.');
} finally {
  await browser.close();
}
