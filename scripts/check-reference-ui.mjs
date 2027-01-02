import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { localBuild } from './performance-fixture.mjs';

const base = process.env.FIGURE_CHECK_URL || await localBuild();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
  const open = route => page.goto(new URL(route, base).href);
  await open('/acth');
  const nav = page.locator('.site-nav');
  const toggle = nav.locator('summary');
  const reading = page.getByRole('navigation', { name: 'Further reading' });
  assert.equal(await reading.getByRole('link', { name: /Addison’s disease/ }).getAttribute('href'), '/addisons-disease');
  const indexLink = page.locator('footer').getByRole('link', { name: 'Site index', exact: true });
  assert.equal(await nav.locator('form, input').count(), 0);
  assert.equal((await toggle.innerText()).trim(), 'Menu');
  await toggle.press('Enter');
  const destinations = ['/explorer', '/receptors', '/conditions', '/compare', '/literature'];
  for (const href of destinations) {
    assert.ok(await nav.locator(`details a[href="${href}"]`).isVisible());
  }
  assert.ok(await nav.locator('details a[href="/directory#page-search"]').isVisible());
  assert.ok(await nav.locator('a[href="/receptors/mc2r"]').isVisible());
  assert.equal(await indexLink.getAttribute('href'), '/directory');
  await nav.locator('a[href="/receptors/mc2r"]').press('Escape');
  assert.ok(await toggle.evaluate(el => document.activeElement === el));
  assert.equal(await nav.locator('details[open]').count(), 0);
  await page.setViewportSize({ width: 1024, height: 800 });
  assert.equal(await toggle.isVisible(), false);
  for (const href of destinations) {
    assert.ok(await nav.locator(`nav > ul a[href="${href}"]`).isVisible());
  }
  await indexLink.click();
  await page.waitForURL(url => url.pathname.replace(/\/$/, '') === '/directory');
  assert.equal(await indexLink.getAttribute('aria-current'), 'page');
  await page.locator('#page-search input').waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 360, height: 800 });
  await open('/directory#page-search');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const dark = await paper();
  const appearance = page.getByRole('group', { name: 'Appearance' });
  await appearance.getByRole('radio', { name: 'Light' }).check();
  const light = await paper();
  assert.notEqual(light, dark);
  await open('/');
  assert.equal(await paper(), light);
  assert.ok(await appearance.getByRole('radio', { name: 'Light' }).isChecked());
  const pomcLink = reading.getByRole('link', { name: /Explore the POMC cleavage tree/ });
  assert.equal(await pomcLink.getAttribute('href'), '/pomc');
  assert.equal(await page.locator('animateMotion, animate').count(), 0);
  assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.effect.getTiming().iterations === Infinity).length), 0);
  // Preview buttons are disabled until their script loads. Pressing one earlier
  // sends Enter to the focused summary, which closes the collection.
  const press = selector => page.locator(selector).first().and(page.locator(':not(:disabled)')).press('Enter');
  const collections = page.locator('details.collection');
  assert.equal(await page.locator('.scientific-figure:visible').count(), 0);
  // Wide screens start with the first collection open.
  await page.setViewportSize({ width: 1024, height: 800 });
  await open('/');
  assert.deepEqual(await collections.evaluateAll(all => all.map(details => details.open)), [true, false, false]);
  // A window tall enough to show it on arrival keeps it closed, so nothing moves.
  await page.setViewportSize({ width: 1440, height: 2400 });
  await open('/');
  assert.deepEqual(await collections.evaluateAll(all => all.map(details => details.open)), [false, false, false]);
  await page.setViewportSize({ width: 360, height: 800 });
  await open('/');
  for (const summary of await collections.locator('summary').all()) await summary.press('Enter');
  assert.equal(await page.locator('.scientific-figure:visible').count(), 11);
  await press('[data-tool=explorer] button:last-child');
  await press('[data-tool=explorer] [data-panel]:visible .dial-targets button:nth-of-type(2)');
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
  await appearance.getByRole('radio', { name: 'System' }).check();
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
  const family = page.getByRole('navigation', { name: 'Receptor profiles' });
  for (const [i, pdb] of ['7F4D','8GY7','8IOC','7PIU','8INR'].entries()) {
    const slug = 'mc' + (i + 1) + 'r';
    await open('/receptors/' + slug);
    assert.equal(await family.locator('[aria-current=page]').innerText(), slug.toUpperCase());
    assert.equal(await family.locator('a.profile svg.mini').count(), 5);
    const identity = page.locator('.pillar-visual .identity');
    assert.equal(await identity.locator('svg.signature .helices circle').count(), 7);
    assert.ok(await identity.locator('a[href="https://www.rcsb.org/structure/' + pdb + '"]').isVisible());
    assert.ok(await identity.locator('a[href="https://www.rcsb.org/3d-view/' + pdb + '"]').isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await identity.getByRole('link', { name: /in the atlas/ }).click();
    await page.waitForURL(url => url.hash === '#receptor-atlas' && url.searchParams.get('receptor') === slug);
    await page.locator('#lesson-' + slug).waitFor({ state: 'visible' });
    assert.ok(await page.locator('#receptor-atlas input[value="' + slug + '"]').isChecked());
  }
  await open('/receptors/mc3r');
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
  assert.deepEqual(await guide.locator('.complex a[href*="/structure/"]').allTextContents(), ['PDB 8INR', 'PDB 7F4D']);
  assert.deepEqual(await guide.locator('.study strong').allTextContents(), ['Mouse knockout', 'Human trials']);
  assert.ok(await guide.locator('[role=region]').evaluate(el => el.scrollWidth <= el.clientWidth));
  await guide.getByRole('checkbox').press('Space');
  assert.equal(await columns.count(), 5);

  // The illustrated index and the pair comparison are independent controls.
  const receptorAtlas = page.locator('#receptor-atlas');
  const emblems = receptorAtlas.getByRole('radio');
  assert.equal(await emblems.count(), 5);
  await emblems.first().check();
  await emblems.first().press('ArrowRight');
  assert.ok(await emblems.nth(1).isChecked());
  assert.equal(new URL(page.url()).searchParams.get('receptor'), 'mc2r');
  assert.equal(new URL(page.url()).searchParams.get('pair'), 'all');
  assert.equal(await receptorAtlas.locator('#lesson-mc2r dd').first().innerText(), 'ACTH');
  for (const [i, pdb] of ['7F4D','8GY7','8IOC','7PIU','8INR'].entries()) {
    const slug = 'mc' + (i + 1) + 'r';
    await emblems.nth(i).check();
    assert.equal(await receptorAtlas.locator('label').nth(i).locator('.helices circle').count(), 7);
    const lesson = receptorAtlas.locator('.lesson:visible');
    assert.equal(await lesson.getAttribute('id'), 'lesson-' + slug);
    for (const target of ['/receptors/' + slug, '#map-' + slug, 'https://www.rcsb.org/3d-view/' + pdb]) {
      assert.ok(await lesson.locator('a[href="' + target + '"]').isVisible(), target);
    }
  }
  assert.ok(await receptorAtlas.getByText('Mouse knockout', { exact: true }).isVisible());
  assert.equal(await columns.count(), 5);

  for (const [slug, pair, left, right, label, records] of [
    ['alpha-msh','mc1r,mc5r','7F4D','8INR','HIS 260',3],
    ['afamelanotide','mc1r,mc4r','7F4F','7F54','HIS 260',2],
    ['shu9119',null,'6W25','7F53','HIS 264',1],
    ['bremelanotide',null,'7F55','7F53','HIS 264',1],
    ['acth','mc2r,mc1r','8GY7','7F4D','HIS 238',1],
    ['gamma-msh','mc3r,mc4r','8IOC','7PIU','HIS 261',1],
    ['setmelanotide','mc4r,mc3r','7PIU','8IOC','HIS 264',1],
  ]) {
    await open('/' + slug + '#binding-pocket');
    const card = page.locator('#binding-pocket');
    assert.equal(await card.locator('.record').count(), records);
    assert.ok(await card.locator('a[href="https://www.rcsb.org/structure/' + left + '"]').isVisible());
    assert.equal(await card.locator('.links a').last().getAttribute('href'), pair === null ? '/structures#ligand-contacts' : '/receptors?pair=' + pair + '#receptor-guide');
    await card.locator('.links a').first().click();
    const views = page.locator('[data-module="structures"] .model');
    await views.first().locator('small').filter({ hasText: left }).waitFor();
    await views.last().locator('small').filter({ hasText: right }).waitFor();
    assert.ok((await views.first().locator('.marker').innerText()).startsWith(label));
    assert.equal(await views.last().locator('.actions button').first().getAttribute('aria-pressed'), 'true');
  }
  await open('/genetics#mutation-atlas');
  const mutations = page.locator('details:has(a[href*="&residue="])');
  assert.equal(await mutations.count(), 12);
  const r151 = mutations.filter({hasText:'R151C'});
  await r151.locator('summary').click();
  await r151.locator('a[href*="&residue="]').click();
  await page.locator('.model .marker').filter({hasText:'ARG 151 · reference position'}).nth(1).waitFor();
  await page.locator('.model').first().getByRole('button', {name:'Reset',exact:true}).click();
  assert.deepEqual(await page.locator('.model .marker').allTextContents(),['','']);
  await open('/structures?pair=6w25,7f53&site=phe261#structure-explorer');
  await page.locator('.model small').filter({ hasText: '6W25 · inactive' }).waitFor();
  await page.locator('.model small').filter({ hasText: '7F53 · active' }).waitFor();
  const stateLabels = await page.locator('.model .marker').allTextContents();
  assert.match(stateLabels[0], /PHE 261 · within 4 Å of 4J2 4/);
  assert.match(stateLabels[1], /PHE 261 · outside/);
  await open('/structures?pair=mc2r,unknown&site=his264#structure-explorer');
  await page.locator('.model small').filter({ hasText: '7F4D' }).waitFor();
  assert.equal(await page.locator('[data-module="structures"] .position').inputValue(), '');
  await open('/');
  assert.ok(await page.locator('.routes a[href="/structures#receptor-structures"]').isVisible());
  await open('/directory?q=7f55#page-search');
  await page.locator('ul[data-index-group="Results"] a[href="/structures?q=7F55#receptor-structures"]').click();
  await page.locator('#structure-evidence input[type=search]').waitFor();
  assert.equal(await page.locator('.complex-row:visible').count(),1);
  assert.match(await page.locator('.complex-row:visible').innerText(), /Bremelanotide/);
  await open('/explorer?ligand=a-msh#ex-detail');
  assert.equal(await page.locator('[aria-label="Structures by compound"] div a').count(),9);
  assert.equal(await page.locator('[aria-label="Structures by compound"] div a[href="/structures?q=CRN04894#receptor-structures"]').count(),1);
  await page.locator('#selection a[href^="/structures?q="]').click();
  await page.locator('#structure-evidence input[type=search]').waitFor();
  assert.equal(await page.locator('.complex-row:visible').count(),4);
  for (const [id,count] of [['MC1R',5],['MC2R',3],['MC3R',6],['MC4R',15],['MC5R',3]]) {
    await open('/receptors/'+id.toLowerCase());
    await page.locator('a[href="/structures?receptor='+id+'#receptor-structures"]').first().click();
    await page.locator('#structure-evidence input[type=search]').waitFor();
    assert.equal(await page.locator('.complex-row:visible').count(),count);
    assert.equal(await page.locator('#structure-evidence [name=receptor]:checked').inputValue(),id);
  }
  await open('/literature/pmid-37524700');
  const deposits = page.locator('.lit-structures a');
  assert.deepEqual(await deposits.evaluateAll(links => links.map(link => link.href).sort()),
    ['8INR', '8IOC', '8IOD'].map(id => 'https://www.rcsb.org/structure/' + id));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('a[href="/structures?q=37524700#receptor-structures"]').click();
  await page.locator('#structure-evidence input[type=search]').waitFor();
  assert.deepEqual(await page.locator('.complex-row:visible').evaluateAll(rows => rows.map(r => r.dataset.pdb).sort()),
    ['8INR', '8IOC', '8IOD']);
  await open('/structures#receptor-structures');
  const atlas = page.locator('#structure-evidence');
  const queryAtlas = atlas.locator('input[type=search]');
  const matchesAtlas = atlas.locator('.complex-row:visible');
  await queryAtlas.waitFor();
  assert.equal(await atlas.locator('[role=status]').innerText(), '32 structures · 12 indexed papers');
  const localCount = await page.locator('[data-module="structures"] .model').first().locator(':scope > select option').count();
  assert.ok(localCount > 0);
  const modelPickers = page.locator('[data-module="structures"] .model > select');
  const localModels = await modelPickers.first().locator('option').evaluateAll(options =>
    Object.fromEntries(options.map(o => [o.dataset.slug, o.value])));
  const atlasPairs = await atlas.locator('.complex-row').evaluateAll(rows => rows.map(row => ({
    pdb:row.dataset.pdb, receptor:row.dataset.receptor, href:row.querySelector('.comparison a')?.href
  })));
  assert.equal(await atlas.locator('.comparison a:visible').count(), localCount);
  for (const row of atlasPairs) {
    assert.equal(Boolean(row.href), Object.values(localModels).includes(row.pdb), row.pdb);
    if (!row.href) continue;
    const url = new URL(row.href);
    assert.equal(url.pathname + url.hash, '/structures#structure-explorer');
    const [source, peer] = url.searchParams.get('pair').split(',').map(key => localModels[key]);
    assert.equal(source, row.pdb);
    assert.notEqual(source, peer);
    assert.equal(atlasPairs.find(r => r.pdb === peer)?.receptor, row.receptor);
  }
  assert.ok((await page.locator('body').textContent()).includes(`The local comparison tool uses ${localCount} of those models.`));
  assert.equal(await atlas.locator('.downloads a[download]').count(),4);
  const receptorCounts = () => atlas.locator('.choices .count').evaluateAll(items => items.map(el => Number(el.textContent)));
  const allReceptors = atlas.locator('[name=receptor][value=""]');
  assert.equal(await atlas.locator('.choices svg:visible').count(), 5);
  assert.deepEqual(await receptorCounts(), [5,3,6,15,3]);
  await allReceptors.press('ArrowRight');
  assert.equal(await matchesAtlas.count(), 5);
  await page.keyboard.press('ArrowRight');
  assert.equal(await matchesAtlas.count(), 3);
  assert.equal(new URL(page.url()).searchParams.get('receptor'), 'MC2R');
  await allReceptors.check();
  assert.equal(await matchesAtlas.count(), 32);
  await atlas.locator('[name=category]').selectOption('Unliganded');
  assert.deepEqual(await receptorCounts(), [1,1,1,1,1]);
  const exportSelection = async format=>{
    const [file] = await Promise.all([page.waitForEvent('download'),
      atlas.locator('[data-format="'+format+'"]').click()]);
    return (await import('node:fs/promises')).readFile(await file.path(),'utf8');
  };
  const filtered = JSON.parse(await exportSelection('json'));
  assert.equal(filtered.length,5);
  assert.ok(filtered.every(row=>row.complex_type==='Unliganded' && row.local_3d));
  assert.deepEqual(filtered.map(row=>row.pdb_id),await matchesAtlas.evaluateAll(rows=>rows.map(r=>r.dataset.pdb)));
  assert.equal(await matchesAtlas.count(), 5);
  await page.reload();
  await queryAtlas.waitFor();
  assert.equal(await matchesAtlas.count(), 5);
  await atlas.locator('.summary button').click();
  const changes = await atlas.evaluateHandle(el => {
    let count = 0;
    const observer = new MutationObserver(records => { count += records.length; });
    observer.observe(el.querySelector('.complex-list'), { childList: true });
    return () => { observer.disconnect(); return count; };
  });
  await queryAtlas.fill('atumelnant');
  assert.equal(await changes.evaluate(finish => finish()), 0);
  await changes.dispose();
  assert.equal(await matchesAtlas.count(), 1);
  assert.equal(await matchesAtlas.locator('a[href^="/literature/"]').getAttribute('href'), '/literature/pmid-43069246');
  await queryAtlas.fill('beta msh');
  assert.equal(await matchesAtlas.count(), 1);
  assert.match(await matchesAtlas.innerText(), /8W8X/);
  assert.match(await matchesAtlas.innerText(), /No PMID listed/);
  await queryAtlas.fill('alpha msh');
  assert.equal(await matchesAtlas.count(), 4);
  assert.deepEqual(await receptorCounts(), [1,0,1,1,1]);
  await atlas.locator('[name=receptor][value=MC4R]').check();
  assert.deepEqual(await receptorCounts(), [1,0,1,1,1]);
  assert.equal(await matchesAtlas.first().getAttribute('data-pmid'), '34433901');
  await atlas.locator('[name=method]').selectOption('X-ray');
  assert.equal(await matchesAtlas.count(), 0);
  assert.ok(await atlas.locator('.selection').isHidden());
  assert.deepEqual(await receptorCounts(), [0,0,0,0,0]);
  await queryAtlas.fill('');
  assert.deepEqual(await receptorCounts(), [0,0,0,3,0]);
  await queryAtlas.fill('6w25');
  await page.reload();
  await queryAtlas.waitFor();
  assert.equal(await queryAtlas.inputValue(), '6w25');
  assert.equal(await atlas.locator('[name=method]').inputValue(), 'X-ray');
  assert.equal(await atlas.locator('[role=status]').innerText(), '1 structure · 1 indexed paper');
  await atlas.locator('.summary button').click();
  assert.ok(await allReceptors.isChecked());
  assert.deepEqual(await receptorCounts(), [5,3,6,15,3]);
  await queryAtlas.fill('34433901');
  assert.equal(await matchesAtlas.count(), 4);
  await queryAtlas.fill('Luo');
  assert.equal(await matchesAtlas.first().getAttribute('data-receptor'), 'MC2R');
  await queryAtlas.fill('');
  await atlas.locator('[name=order]').selectOption('resolution');
  assert.equal(await matchesAtlas.first().getAttribute('data-resolution'), '2.58');
  const orderedCsv = await exportSelection('csv');
  assert.deepEqual(orderedCsv.trim().split(/\r?\n/).slice(1).map(line=>line.split(',')[0]),
    await matchesAtlas.evaluateAll(rows=>rows.map(r=>r.dataset.pdb)));
  await atlas.locator('[name=order]').selectOption('year');
  assert.equal(await matchesAtlas.first().getAttribute('data-year'), '2026');
  assert.ok(await atlas.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await queryAtlas.fill('9K3K');
  await matchesAtlas.locator('.comparison a').click();
  await page.waitForSelector('[data-module="structures"] .model > select');
  await page.waitForFunction(() => document.querySelector('[data-module="structures"] .model > select')?.value === '9K3K');
  assert.deepEqual(await modelPickers.evaluateAll(inputs => inputs.map(el=>el.value)), ['9K3K','7F53']);
  await open('/structures#calcium-explorer');
  const calcium = page.locator('.calcium');
  assert.equal(await page.locator('figure[data-labeled] .fig-label').count(), 3);
  assert.equal(await calcium.locator('[data-key="calcium"] li:visible').count(), 3);
  const sitePanel = calcium.locator('section:visible');
  assert.equal(await sitePanel.getAttribute('data-site-id'), '7F53');
  await calcium.locator('[value="7F53"]').press('ArrowRight');
  assert.equal(await sitePanel.getAttribute('data-site-id'), '7F54');
  for (const [code,near,wide] of [['7F53',6,8],['7F54',6,6],['7F55',6,8],['7PIU',2,6],['6W25',6,7]]) {
    await calcium.locator('[value="' + code + '"]').check();
    assert.equal(await sitePanel.getAttribute('data-site-id'), code);
    for (const [radius,count] of [[3,near],[4,wide]]) {
      await calcium.locator('[value="' + radius + '"]').check();
      assert.equal(await sitePanel.locator('tbody tr:visible').count(), count);
      assert.equal(await sitePanel.locator('svg g:visible').count(), count);
      assert.equal(await sitePanel.locator('svg .Peptide rect:visible').count(),
        await sitePanel.locator('tbody th .Peptide:visible').count());
      assert.ok(await calcium.evaluate(el=>el.scrollWidth<=el.clientWidth));
    }
  }
  await open('/structures#mc4r-activation');
  const mechanics = page.locator('.activation');
  assert.ok(await mechanics.evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.match(await mechanics.locator('.measure text').textContent(), /11\.1 Å/);
  await mechanics.locator('[value=both]').press('ArrowRight');
  assert.ok(await mechanics.locator('[value=off]').isChecked());
  assert.equal(await mechanics.locator('.gs polyline').isVisible(), false);
  assert.deepEqual(await mechanics.locator('[data-mark]:visible').allTextContents(), ['Inactive MC4R']);
  await mechanics.locator('[value=off]').press('ArrowRight');
  assert.ok(await mechanics.locator('.gs polyline').isVisible());
  assert.equal(await mechanics.locator('.off polyline').isVisible(), false);
  assert.deepEqual(await mechanics.locator('[data-mark]:visible').allTextContents(), ['Active MC4R', 'Gαs terminus']);
  await open('/structures#structure-explorer');
  const occupancy = page.locator('.occupancy a');
  assert.equal(await occupancy.count(),5);
  for (const [i,id] of ['9K3P','9K3L','9K3F','9K3K','9K3H'].entries()) {
    await occupancy.nth(i).click();
    const apo = page.locator('.model').first();
    await apo.locator('small').filter({hasText:id+' · unliganded'}).waitFor();
    assert.match(await apo.locator('.marker').innerText(),/HIS \d+ · unliganded · Cα separation/);
    assert.ok(await apo.locator('.peptide select').isDisabled());
    assert.ok(await page.locator('.motif').isDisabled());
    assert.ok(await apo.locator('details').isHidden());
    await page.locator('.model').last().locator('.marker').filter({hasText:'within 4 Å'}).waitFor();
  }
  await page.locator('.model').first().locator(':scope > select').selectOption('7F4D');
  await page.locator('.model').first().locator('small').filter({hasText:'7F4D'}).waitFor();
  assert.ok(await page.locator('.motif').isEnabled());
  assert.ok(await page.locator('.model').first().locator('.peptide select').isEnabled());
  const presets = page.locator('[data-module="structures"] .presets a');
  assert.equal(await presets.count(),6);
  for (const [i,left,right] of [[0,'PHE 7','PHE 6'],[1,'PHE 6','PHE 6'],[3,'4J2 4','4J2 4'],[4,'4J2 4','4J2 4']]) {
    const href = await presets.nth(i).getAttribute('href');
    await presets.nth(i).click();
    await page.waitForURL(url=>url.search===new URL(href,base).search);
    const pair = new URL(href,base).searchParams.get('pair').split(',');
    for (const [side,label] of [left,right].entries()) {
      const view = page.locator('.model').nth(side);
      await view.locator('small').filter({hasText:pair[side].toUpperCase()}).waitFor();
      assert.equal(await view.locator('.peptide select').inputValue(),label);
    }
  }
  await open('/structures#contact-fingerprints');
  const contacts = page.locator('.fingerprints');
  for (const [id,total] of [['MC1R',3],['MC2R',1],['MC3R',5],['MC4R',5],['MC5R',1],['All',15]]) {
    await contacts.getByLabel(id,{exact:true}).check();
    assert.equal(await contacts.locator('tbody tr:visible').count(),total);
  }
  assert.ok(await contacts.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await contacts.locator('[data-pdb="6W25"] a[href*="site=phe261"]').click();
  await page.locator('.model').first().locator('.marker').filter({hasText:'PHE 261 · within 4 Å of 4J2 4'}).waitFor();
  await page.locator('.model').last().locator('.marker').filter({hasText:'PHE 261 · outside'}).waitFor();
  await open('/structures?pair=7f55,6w25&motif=2#structure-explorer');
  const corePicker = page.locator('.motif');
  const peptideMarkers = page.locator('.model .marker');
  await peptideMarkers.first().filter({hasText:'DPN 4'}).waitFor();
  await peptideMarkers.last().filter({hasText:'4J2 4'}).waitFor();
  assert.equal(await corePicker.inputValue(), '2');
  await corePicker.selectOption('4');
  assert.ok((await peptideMarkers.allTextContents()).every(label=>label.startsWith('TRP 6')));
  await page.locator('.position').selectOption('0');
  assert.equal(await corePicker.inputValue(), '');
  await open('/structures#structure-explorer');
  const models = page.locator('[data-module="structures"] .model');
  const model = models.first();
  await models.last().locator('small').filter({ hasText: '8INR' }).waitFor();
  await model.locator('small').filter({ hasText: '7F4D' }).waitFor();
  const positions = page.locator('[data-module="structures"] .position');
  await positions.selectOption({ label: 'PHE 51 · 10 of 15 contacts' });
  assert.match(await model.locator('.marker').innerText(), /PHE 45 · within/);
  assert.match(await models.last().locator('.marker').innerText(), /PHE 43 · outside/);
  await model.getByText('Reset', { exact: true }).click();
  const heatmap = page.locator('.fingerprints');
  assert.equal(await heatmap.locator('tbody td').count(),90);
  assert.equal(await heatmap.locator('tbody td:not(.outside)').count(),59);
  assert.match(await heatmap.locator('[data-pdb="7PIU"] td').nth(2).innerText(), /DPN 5/);
  const peer = models.last().locator('canvas');
  const originalPeer = await peer.evaluate(el => el.toDataURL());
  for (const id of ['7F4D','8GY7','8IOC','7PIU','8INR','7F4F','7F54','7F55','7F53','6W25','8W8W','8W8X','8W8Y','7F4I','8KIG']) {
    await model.locator(':scope > select').selectOption(id);
    await model.locator('small').filter({ hasText: 'PDB ' + id }).waitFor();
    assert.ok(await model.locator('li button').count() > 0);
    const peptideFilter = model.locator('.peptide select');
    const coreRow = page.locator('.core tbody tr').filter({hasText:id});
    for (let slot=1; slot<=4; slot++) {
      await corePicker.selectOption(String(slot));
      const cell = coreRow.locator('td').nth(slot-1);
      assert.equal((await cell.innerText()).split('\n')[0], await peptideFilter.inputValue());
      assert.equal(await model.locator('li:not([hidden])').count(), Number(await cell.locator('span').innerText()));
    }
    await model.getByText('Reset', { exact:true }).click();
    assert.equal(await peptideFilter.inputValue(), '');
    if (id === '7PIU') {
      await peptideFilter.selectOption('DPN 5');
      assert.match(await model.locator('.marker').innerText(), /PHE 261/);
      assert.equal(await model.locator('li:not([hidden])').count(), 5);
      await peptideFilter.selectOption('CYS 2');
      assert.match(await model.locator('.marker').innerText(), /No nearest-partner/);
      await model.getByText('Reset', { exact: true }).click();
      assert.equal(await peptideFilter.inputValue(), '');
    }
    const surface = model.locator('canvas');
    const beforeRotation = await surface.evaluate(el => el.toDataURL());
    const contactChanges = await page.evaluateHandle(() => {
      let count = 0;
      const observer = new MutationObserver(records => { count += records.length; });
      for (const list of document.querySelectorAll('.model ol')) {
        observer.observe(list, { subtree: true, attributes: true, childList: true });
      }
      return () => { observer.disconnect(); return count; };
    });
    await surface.press('ArrowRight');
    assert.equal(await contactChanges.evaluate(finish => finish()), 0);
    await contactChanges.dispose();
    assert.notEqual(await peer.evaluate(el => el.toDataURL()), originalPeer);
    assert.notEqual(await surface.evaluate(el => el.toDataURL()), beforeRotation);
    await model.locator('summary').click();
    await model.locator('li button').first().click();
    assert.equal(await model.locator('.actions button').first().getAttribute('aria-pressed'), 'true');
    await model.getByText('Reset', { exact: true }).click();
    assert.equal(await surface.evaluate(el => el.toDataURL()), beforeRotation);
    assert.ok(await model.evaluate(el => el.scrollWidth <= el.clientWidth));
  }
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
  await open('/genetics');
  const records = page.locator('.variant-record');
  assert.equal(await records.count(), 16);
  for (const id of await records.evaluateAll(rows => rows.map(row => row.id))) {
    assert.ok(await page.locator(`#gene-map a[href="#${id}"]`).first().isVisible());
  }
  const panels = records.locator('details:has(table)');
  assert.equal(await panels.count(), 11);
  assert.equal(await panels.locator('tbody tr').count(), 55);
  const v92m = page.locator('#variant-mc1r-v92m');
  await v92m.locator('summary').click();
  assert.match(await v92m.locator('table').innerText(), /291 \/ 1008/);
  assert.equal(await page.locator('#variant-mc4r-r165w table').count(), 0);
  await page.locator('#gene-map .alleles a[href="#variant-mc4r-r165w"]').press('Enter');
  await page.locator('#variant-mc4r-r165w:target').waitFor({ state: 'visible' });
  await checkShare('/genetics', '#variant-mc4r-r165w');
  await open('/system?utm_source=test');
  const systemMap = page.locator('#system-map');
  assert.equal(await systemMap.locator('.branch').count(), 5);
  const tracer = page.locator('#signal-tracer');
  const visibleRoutes = tracer.locator('.route:visible');
  for (const [peptide, slugs] of [
    ['a-msh', ['mc1r', 'mc4r', 'mc5r']], ['acth', ['mc2r']], ['g-msh', ['mc3r']],
  ]) {
    const selected = tracer.locator('input:checked');
    assert.equal(await selected.inputValue(), peptide);
    assert.deepEqual(await visibleRoutes.evaluateAll(links => links.map(a => a.hash)), slugs.map(s => '#path-' + s));
    assert.equal(await visibleRoutes.locator('.helices circle').count(), slugs.length * 7);
    assert.ok(await tracer.locator(`a[href="/pomc#peptide-${peptide}"]`).isVisible());
    if (peptide !== 'g-msh') await selected.press('ArrowRight');
  }
  await visibleRoutes.click();
  await page.locator('#path-mc3r:target').waitFor({ state: 'visible' });
  await open('/system?utm_source=test');
  // Each path links its ligand's own page (since #229), not the POMC diagram.
  const ligandPage = { 'a-msh': '/alpha-msh', acth: '/acth', 'g-msh': '/gamma-msh' };
  for (const [receptor, peptide, refs] of [
    ['MC1R', 'a-msh', [1, 5]], ['MC2R', 'acth', [3, 6]], ['MC3R', 'g-msh', [7, 8]],
    ['MC4R', 'a-msh', [1, 9]], ['MC5R', 'a-msh', [3, 10, 11]],
  ]) {
    const slug = receptor.toLowerCase();
    const target = '#path-' + slug;
    const section = page.locator(target);
    assert.ok(await systemMap.locator(`a[href="${target}"]`).isVisible());
    assert.ok(await section.locator(`a[href="${ligandPage[peptide]}"]`).isVisible());
    assert.ok(await section.locator(`a[href="/receptors/${slug}"]`).isVisible());
    assert.ok(await section.locator(`a[href="/explorer#pair-${peptide}-${receptor}"]`).isVisible());
    for (const ref of refs) assert.ok(await section.locator(`sup a[href="#ref-${ref}"]`).isVisible());
  }
  await systemMap.locator('a[href="#path-mc3r"]').press('Enter');
  await page.locator('#path-mc3r:target').waitFor({ state: 'visible' });
  await checkShare('/system', '#path-mc3r');
  await page.locator('#path-mc3r .pair').click();
  await page.locator('#pair-g-msh-MC3R:target').waitFor({ state: 'visible' });
  await open('/pomc#tissue-controls');
  const pathway = page.locator('#pomc-detail article:visible');
  for (const [peptide, receptors] of [
    ['a-msh', ['MC1R', 'MC4R']], ['acth', ['MC2R']], ['g-msh', ['MC3R']], ['b-msh', ['MC4R']],
  ]) {
    await page.locator(`[data-node="${peptide}"]`).click();
    assert.equal(await pathway.getAttribute('data-route'), peptide);
    assert.equal(await pathway.locator('.signal').count(), receptors.length);
    for (const receptor of receptors) {
      const signal = pathway.locator('.signal').filter({ hasText: receptor });
      assert.equal(await signal.locator('.helices circle').count(), 7);
      assert.equal(await signal.locator('.activity').getAttribute('href'), `/explorer#pair-${peptide}-${receptor}`);
      if (peptide === 'b-msh') {
        // The system's MC4R example uses α-MSH. Keep β-MSH with its own human study.
        assert.equal(await signal.locator('a[href^="/system"]').count(), 0);
      } else {
        assert.equal(await signal.locator('.outcome').getAttribute('href'), '/system#path-' + receptor.toLowerCase());
      }
    }
  }
  assert.deepEqual(await pathway.locator('.steps a').allTextContents(), ['POMC','β-lipotropin','γ-lipotropin','β-MSH']);
  assert.equal(await page.locator('[data-traced]').count(), 4);
  await page.locator('[data-tissue=anterior]').click();
  await page.reload();
  assert.equal(await pathway.getAttribute('data-route'), 'b-msh');
  await pathway.locator('.segment summary').click();
  assert.equal(await pathway.locator('.segment code').innerText(), 'DEGPYRMEHFRWGSPPKD');
  assert.ok(await pathway.locator('a[href="/beta-msh#beta-genetics"]').isVisible());
  await pathway.locator('.segment summary').click();
  assert.ok(await pathway.locator('.limit').isVisible());
  await checkShare('/pomc', '?tissue=anterior&peptide=b-msh');
  await pathway.locator('a[href="#peptide-b-lph"]').press('Enter');
  assert.equal(await pathway.getAttribute('data-route'), 'b-lph');
  assert.equal(await pathway.locator('.limit').count(), 0);
  await pathway.locator('a[href="#peptide-b-endorphin"]').click();
  assert.equal(await pathway.locator('.signal').count(), 0);
  assert.match(await pathway.textContent(), /opioid receptors/);
  await page.goBack();
  assert.equal(await pathway.getAttribute('data-route'), 'b-lph');
  await open('/pomc?peptide=bogus&tissue=bogus#peptide-g-msh');
  assert.equal(await pathway.getAttribute('data-route'), 'g-msh');
  assert.equal(await pathway.locator('.signal [data-citation]').getAttribute('href'), '#ref-4');
  assert.equal(await page.locator('.pomc-node[tabindex="0"]').count(), 1);
  await page.locator('#return-tree').click();
  assert.equal(await page.locator(':focus').getAttribute('data-node'), 'g-msh');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator(':focus').getAttribute('data-node'), 'npp');
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('#pomc-detail article:visible').count(), 11);
  assert.equal(await page.locator('#pomc-detail .activity svg:visible').count(), 5);
  await page.emulateMedia({media:'screen'});
  await open('/pipeline?utm_source=test&receptor=MC2R#register');
  const filters = page.locator('#pipeline-filters');
  const programs = page.locator('#fig-development-stages .program:visible');
  assert.equal(await programs.count(), 2);
  assert.deepEqual(await programs.locator('.phase strong').allTextContents(), ['Phase 3', 'Early cohorts']);
  await filters.locator('[data-view-param=stage]').selectOption('Phase 3');
  await page.reload();
  assert.equal(await programs.count(), 1);
  await checkShare('/pipeline', '?receptor=MC2R&stage=Phase+3');
  await filters.locator('[data-view-param=sponsor]').selectOption('Pfizer');
  assert.ok(await page.locator('#no-programs').isVisible());
  assert.ok(await page.locator('#download-programs').isDisabled());
  await page.goBack();
  assert.equal(await programs.count(), 1);
  await filters.locator('[type=reset]').click();
  assert.equal(await programs.count(), 22);
  assert.equal(await programs.locator('[data-study-source]').evaluateAll(links =>
    new Set(links.map(a => a.closest('.program').id)).size), 22);
  const sourceType = filters.locator('[data-view-param=evidence]');
  const citations = page.locator('#fig-development-stages [data-source-type]');
  assert.equal(await citations.count(), await programs.locator('[data-study-source]').count());
  assert.ok(await citations.evaluateAll(items => items.every(item =>
    item.querySelector('.evidence-grade')?.getAttribute('href') === '/methodology#' + item.getAttribute('data-source-type'))));
  // Read the expected count from the unfiltered badges, so adding a registry
  // source to a program does not break this check.
  const registryPrograms = await programs.locator('.evidence-grade[href="/methodology#registry"]').evaluateAll(badges =>
    new Set(badges.map(badge => badge.closest('.program').id)).size);
  assert.ok(registryPrograms > 1 && registryPrograms < 22);
  await sourceType.selectOption('registry');
  await page.reload();
  assert.equal(await programs.count(), registryPrograms);
  assert.equal(await programs.locator('[data-match]').count(), registryPrograms);
  await filters.locator('[data-view-param=receptor]').selectOption('MC2R');
  assert.equal(await programs.count(), 1);
  assert.ok(await programs.locator('[data-source-type=abstract]').isVisible());
  await sourceType.selectOption('label');
  assert.ok(await page.locator('#no-programs').isVisible());
  await filters.locator('[type=reset]').click();
  assert.equal(await programs.locator('[data-match]').count(), 0);
  const groups = page.locator('#fig-development-stages .stage-group:visible');
  assert.equal(await groups.count(), 5);
  await filters.locator('input').fill('NCT05907291');
  assert.equal(await programs.count(), 1);
  assert.equal(await groups.count(), 1);
  assert.match(await programs.innerText(), /Atumelnant/);
  await filters.locator('input').fill('Pfizer');
  assert.ok(await programs.count() > 0);
  await page.locator('#fig-program-distribution a[href="/pipeline#group-phase-3"]').click();
  await page.waitForURL('**/pipeline#group-phase-3');
  assert.equal(await page.locator('#group-phase-3:target .program:visible').count(), 4);
  assert.equal(await programs.count(), 22);
  const pipelineMatrix = page.locator('#pipeline-matrix');
  assert.equal(await pipelineMatrix.locator('td').count(), 25);
  assert.equal(await pipelineMatrix.locator('td a').evaluateAll(links =>
    links.reduce((sum, link) => sum + Number(link.textContent), 0)), 25);
  await pipelineMatrix.getByRole('link', { name: '1 record, MC2R, Early stage' }).click();
  await page.waitForURL(url => url.hash === '#register' && url.searchParams.get('stage') === 'Early stage');
  await programs.first().waitFor();
  assert.equal(await programs.count(), 1);
  assert.match(await programs.innerText(), /Early cohorts/);
  await pipelineMatrix.getByRole('link', { name: '3 records, MC4R, Phase 2' }).click();
  await page.waitForURL(url => url.searchParams.get('stage') === 'Phase 2');
  await programs.first().waitFor();
  assert.equal(await programs.count(), 3);
  assert.equal(await page.locator('#group-discontinued').isVisible(), false);
  await filters.locator('[type=reset]').click();
  await filters.locator('input').fill('MELODY-1');
  assert.equal(await programs.count(), 1);
  assert.match(await programs.innerText(), /Staining did not differ significantly/);
  await filters.locator('input').fill('');
  await filters.locator('[data-view-param=status]').selectOption('discontinued');
  assert.equal(await programs.count(), 3);
  const [pipelineFile] = await Promise.all([page.waitForEvent('download'), page.locator('#download-programs').click()]);
  const pipelineCSV = await (await import('node:fs/promises')).readFile(await pipelineFile.path(), 'utf8');
  assert.equal(pipelineCSV.split('\r\n').length, 4);
  assert.match(pipelineCSV, /"2026","\d{4}-\d\d-\d\dT/);
  assert.match(pipelineCSV, /NCT07086664/);
  assert.match(pipelineCSV, /Trial registry or protocol/);
  assert.match(pipelineCSV, /Controlled trial \| Primary label or regulatory decision/);
  assert.ok(!pipelineCSV.includes('atumelnant'));
  await open('/pipeline?status=discontinued#stage-setmelanotide');
  assert.ok(await page.locator('#stage-setmelanotide').isVisible());
  assert.equal(await programs.count(), 22);
  await page.locator('#stage-setmelanotide time').click();
  await page.waitForURL(url => url.hash === '#setmelanotide-hypothalamic-obesity-approval');
  assert.ok(await page.locator('#pipeline-changelog :target a[href="#stage-setmelanotide"]').isVisible());
  await open('/therapeutics');
  const tx = page.locator('#compound-index');
  const lookup = tx.locator('input[type=search]');
  const compoundProfiles = await tx.locator('.profile').evaluateAll(links =>
    [...new Set(links.map(link => link.getAttribute('href')).filter(href => !href.includes('#')))]);
  assert.equal(compoundProfiles.length, 14);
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
    assert.equal(await anchors.count(), path === '/bremelanotide' ? 4 : 3, path);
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
  await page.locator('#program-filter [type=reset]').click();
  assert.equal(await page.locator('#programs tbody tr:visible').count(), 22);
  const matrixRows = page.locator('#programs tbody tr:visible');
  const matrixSearch = page.locator('#program-filter [name=q]');
  await matrixSearch.fill('MC1R');
  assert.doesNotMatch((await matrixRows.allTextContents()).join(' '), /RM-718/);
  await matrixSearch.fill('EPP');
  assert.equal(await matrixRows.count(), 2);
  await matrixSearch.fill('PT141');
  assert.equal(await matrixRows.count(), 3);
  await matrixSearch.fill('CRN04894');
  await matrixRows.first().locator('input').check();
  await matrixRows.last().locator('input').check();
  await matrixSearch.fill('vitiligo');
  await matrixRows.locator('input').check();
  await matrixSearch.fill('');
  assert.equal(await matrixRows.locator('input:disabled').count(), 19);
  await page.locator('#compare-selected').press('Enter');
  await page.reload();
  assert.equal(await matrixRows.count(), 3);
  const compared = new URL(page.url()).searchParams.get('compare');
  assert.ok(compared.includes('atumelnant-crn04894-cushings'));
  await checkShare('/compare', '?compare=' + encodeURIComponent(compared));
  await page.locator('#programs [data-key=stage] button').click();
  const [matrixFile] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const matrixCsv = await (await import('node:fs/promises')).readFile(await matrixFile.path(), 'utf8');
  const matrixLines = matrixCsv.split('\r\n');
  assert.equal(matrixLines.length, 4);
  assert.match(matrixLines[1], /Early cohorts.*biospace.*#stage-atumelnant-crn04894-cushings/);
  assert.ok(!matrixLines[1].includes('Phase 3'));
  await open('/compare?receptor=MC1R');
  assert.doesNotMatch((await matrixRows.allTextContents()).join(' '), /RM-718/);
  await page.selectOption('#program-filter [name=status]', 'discontinued');
  assert.equal(await matrixRows.count(), 0);
  assert.ok(await page.locator('#export').isDisabled());
  await page.goBack();
  assert.ok(await matrixRows.count());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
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
  const atlasMark = page.locator('#ex-detail .atlas-mark:visible');
  const pairLinks = page.locator('.pair-links a:visible');
  assert.equal(await page.locator('.ex-head svg:visible').count(), 5);
  assert.equal(await atlasMark.getAttribute('href'), '/receptors?receptor=mc4r#receptor-atlas');
  await page.locator('.ex-lig[data-ligand=agrp]').press('Enter');
  assert.equal(await atlasMark.count(), 0);
  await page.locator('#pair-agrp-MC3R a').press('ArrowRight');
  assert.equal(await page.locator(':focus').getAttribute('href'), '#pair-agrp-MC4R');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.hash === '#pair-agrp-MC4R');
  await page.locator('#pair-note a[href="/receptors/mc4r"]').waitFor();
  assert.match(await page.locator('#pair-note').textContent(), /Inverse agonist/);
  for (const pair of ['agrp-MC5R', 'asip-MC3R']) {
    assert.match(await page.locator('#pair-' + pair + ' a').getAttribute('data-action'), /action unclassified/);
  }
  assert.equal(await page.locator('#pair-setmelanotide-MC1R a').getAttribute('data-action'), 'Weaker agonist');
  assert.equal(await page.locator('#pair-note .dot.inverse').count(), 1);
  assert.equal(await pairLinks.count(), 0);
  await checkShare('/explorer', '?ligand=agrp#pair-agrp-MC4R');
  await open('/explorer#pair-agrp-MC3R');
  await page.locator('#pair-agrp-MC4R a').press('Enter');
  await page.waitForURL(url => url.hash === '#pair-agrp-MC4R');
  await page.goBack();
  await page.locator('#pair-agrp-MC3R a[tabindex="0"]').waitFor();
  assert.equal(await page.locator('.record-dot[tabindex="0"]').count(), 1);
  await open('/explorer#pair-a-msh-MC4R');
  await page.locator('#pair-note .dot.agonist').waitFor();
  assert.equal(await page.locator('.pair-head').getAttribute('data-receptor'), 'MC4R');
  assert.deepEqual(await pairLinks.evaluateAll(links => links.map(a => a.getAttribute('href'))), [
    '/pomc#peptide-a-msh', '/system#path-mc4r', '/structures?receptor=MC4R&q=%CE%B1-MSH#receptor-structures',
  ]);
  // Same receptor, different peptide. Neither the α-MSH pathway nor the β-MSH structure at MC3R applies.
  await page.locator('#pair-b-msh-MC4R a').press('Enter');
  await page.locator('.pair-links a[href="/pomc#peptide-b-msh"]:visible').waitFor();
  assert.equal(await pairLinks.count(), 1);
  await page.locator('#pair-acth-MC2R a').press('Enter');
  await page.locator('.pair-links a[href="/system#path-mc2r"]:visible').waitFor();
  assert.equal(await atlasMark.getAttribute('data-atlas'), 'MC2R');
  await page.locator('#reset').click();
  assert.equal(await pairLinks.count(), 0);
  assert.equal(await atlasMark.count(), 0);
  assert.equal(await page.locator('.pair-head').count(), 0);
  await open('/explorer#pair-setmelanotide-MC4R');
  await page.locator('.pair-links a[href^="/structures"]:visible').click();
  await page.locator('#structure-evidence input[type=search]').waitFor();
  const matched = page.locator('.complex-row:visible');
  assert.ok(await matched.count() > 0);
  assert.ok(await matched.evaluateAll(rows => rows.every(row =>
    row.dataset.receptor === 'MC4R' && row.dataset.search.includes('Setmelanotide'))));
  await open('/selectivity/structures');
  const cross = page.locator('[data-module="cross-receptor"]');
  const crossResult = cross.locator('.controls [role=status]');
  const crossProfile = cross.locator('[data-ligand]:visible');
  await cross.locator('.controls').waitFor();
  assert.equal(await page.locator('.reading-nav').count(),1);
  const gaps = cross.locator('#evidence-gaps');
  assert.equal(await gaps.locator('tbody td').count(),40);
  assert.equal(await gaps.locator('td[data-panel=true]').count(),12);
  assert.equal(await gaps.locator('td[data-assay=true]').count(),22);
  await gaps.locator('[value="no-pdb"]').check();
  await gaps.locator('a[href*="ligand=shu9119&a=MC3R"]').click();
  await cross.locator('[data-ligand="shu9119"]:visible').waitFor();
  assert.equal(await cross.locator('[name=a]').inputValue(),'MC3R');
  await open('/selectivity/structures');
  await cross.locator('.controls').waitFor();
  assert.equal(await crossProfile.locator('.line').count(),5);
  assert.match(await crossResult.innerText(),/MC4R Kᵢ is 6\.77× the MC1R Kᵢ/);
  assert.equal(await cross.locator('.pair').getAttribute('href'),'/structures?pair=mc1r,7f53&site=his264#structure-explorer');
  await cross.locator('[name=site]').selectOption('phe261');
  await cross.locator('[name=ligand]').selectOption('afamelanotide');
  assert.equal(await cross.locator('.pair').getAttribute('href'),'/structures?pair=7f4f,7f54&site=phe261#structure-explorer');
  await cross.locator('[name=a]').selectOption('MC4R');
  assert.equal(await cross.locator('[name=b]').inputValue(),'MC1R');
  await page.reload();
  await cross.locator('.controls').waitFor();
  assert.equal(await crossProfile.getAttribute('data-ligand'),'afamelanotide');
  assert.match(await crossResult.innerText(),/7\.14× the MC1R Kᵢ/);
  await cross.locator('[name=ligand]').selectOption('bremelanotide');
  await cross.locator('[name=b]').selectOption('MC5R');
  assert.match(await crossResult.innerText(),/No matched/);
  assert.match(await crossProfile.locator('[data-rid=MC5R]').innerText(),/IC₅₀/);
  assert.ok(await cross.locator('.pair').isHidden());
  await cross.locator('[name=ligand]').selectOption('acth');
  assert.match(await crossProfile.locator('[data-rid=MC2R]').innerText(),/Mouse receptor/);
  await cross.locator('[name=ligand]').selectOption('shu9119');
  await cross.locator('[name=b]').selectOption('MC3R');
  assert.ok(await cross.locator('.pair').isVisible());
  assert.match(await crossResult.innerText(),/No matched/);
  assert.ok(await cross.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await open('/selectivity');
  await page.getByRole('link', { name: 'Inspect all matched studies' }).click();
  await page.locator('#study input:checked').first().waitFor();
  assert.equal(await page.locator('.sv-slot:visible').count(), 3);
  const ratios = page.locator('.sv-slot:visible .ratios a');
  assert.equal(await ratios.count(), 12);
  assert.equal(await ratios.locator('strong').allTextContents().then(values => values.join(' ')),
    '1× 31× 6.8× 100× 1× 6.1× 7.1× 7.5× 1.9× 4.8× 1× 205×');
  assert.equal(await ratios.last().getAttribute('href'), '/binding-matrix#cell-setmelanotide-MC5R');
  const [panelsFile] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const panelCsv = await (await import('node:fs/promises')).readFile(await panelsFile.path(), 'utf8');
  assert.ok(panelCsv.includes('"MC4R","MC1R","205","Radioligand binding'));
  assert.doesNotMatch(panelCsv, /Bremelanotide|10992074/);
  assert.equal(panelCsv.split('\r\n').filter(line => line.includes('MC2R') && line.endsWith(',"","","",""')).length, 3);
  await open('/selectivity/acth');
  const evidence = await page.locator('.evidence-key').innerText();
  assert.match(evidence, /Secondary report · MC1R, MC3R, MC4R/);
  assert.match(evidence, /Primary measurement · MC2R/);
  assert.match(evidence, /Curated limit · MC5R/);
  assert.match(await page.locator('#fig-fingerprint-acth desc').textContent(), /MC5R.*Curated limit/);
  await open('/selectivity/receptor/mc2r');
  assert.match(await page.locator('body').innerText(), /0.84 nM at mouse MC2R/);
  assert.match(await page.locator('.rl-val').innerText(), /Mouse receptor · Primary measurement/);
  await open('/selectivity?ligand=bremelanotide');
  assert.equal(await page.locator('.sv-slot:visible .ratios').count(), 0);
  assert.match(await page.locator('.sv-slot:visible .panel-report').textContent(), /endpoints differ/);
  await open('/selectivity?compare=acth,agrp&metric=pKi#fig-selectivity-asip');
  assert.equal(await page.locator('.sv-slot:visible').getAttribute('data-slot'), 'asip');
  assert.equal(await page.locator('.sv-slot:visible .ratios').count(), 0);
  assert.match(await page.locator('.sv-slot:visible .panel-report').textContent(), /species is unresolved/);
  await checkShare('/selectivity', '?ligand=asip');
  await open('/selectivity?ligand=acth#fig-selectivity-agrp');
  assert.equal(await page.locator('.sv-slot:visible').getAttribute('data-slot'), 'agrp');
  await page.locator('.sv-srow[data-pick=setmelanotide]').press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'fig-selectivity-setmelanotide');
  await checkShare('/selectivity', '?ligand=setmelanotide');
  await page.goBack();
  assert.equal(await page.locator('.sv-slot:visible').getAttribute('data-slot'), 'agrp');
  await open('/binding-matrix');
  const linkedCells = page.locator('#binding-values details.structures');
  assert.equal(await linkedCells.count(),10);
  const pdbLinks = await linkedCells.locator('a[href^="/structures?q="]').evaluateAll(links=>
    links.map(a=>[new URL(a.href).searchParams.get('q'),'/binding-matrix#'+a.closest('td').id]).sort());
  assert.equal(pdbLinks.length,16);
  assert.equal(await linkedCells.locator('a[href^="/structures?pair="]').count(),11);
  const acthStructure = page.locator('#cell-acth-MC2R details.structures');
  await acthStructure.locator('summary').click();
  assert.match(await acthStructure.innerText(),/Human MC2R with MRAP1.*mouse MC2R/);
  await acthStructure.locator('a[href*="q=8GY7"]').click();
  await page.locator('#structure-evidence input[type=search]').waitFor();
  const visibleAssay = page.locator('.complex-row:visible .assay');
  assert.match(await visibleAssay.innerText(),/Mouse receptor in assay · Human MC2R in structure/);
  assert.deepEqual(await page.locator('.complex-row .assay a').evaluateAll(links=>
    links.map(a=>[a.closest('.complex-row').dataset.pdb,a.getAttribute('href')]).sort()),pdbLinks);
  await visibleAssay.locator('a').click();
  assert.equal(await page.locator('td:target').getAttribute('id'),'cell-acth-MC2R');
  await open('/binding-matrix');
  await page.locator('.matrix-hit[href="#cell-afamelanotide-MC4R"]:visible').focus();
  assert.equal(await page.locator('.matrix-reading a[href*="pubmed"]').count(), 1);
  const measurements = page.locator('#binding-values td[data-metric]:not(.filtered-out):visible');
  await page.selectOption('#binding-filters [data-view-param="panel"]', 'suzuki-2022');
  await page.reload();
  assert.equal(await measurements.count(), 4);
  assert.equal(await page.locator('#binding-values thead th:visible').count(), 5);
  await checkShare('/binding-matrix', '?panel=suzuki-2022');
  const [suzuki] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const filteredCsv = await (await import('node:fs/promises')).readFile(await suzuki.path(), 'utf8');
  assert.equal(filteredCsv.split('\r\n').length, 6);
  assert.match(filteredCsv, /Afamelanotide.*0.028 nM.*suzuki-2022.*35665216/);
  await page.locator('#study [type="reset"]').click();
  assert.equal(await measurements.count(), 32);
  const gap = page.locator('#cell-asip-MC5R');
  assert.equal(await gap.getAttribute('data-metric'), null);
  assert.equal(await gap.locator('a').getAttribute('href'), '#asip-evidence');
  const [audit] = await Promise.all([page.waitForEvent('download'), page.locator('#export').click()]);
  const csv = await (await import('node:fs/promises')).readFile(await audit.path(), 'utf8');
  assert.doesNotMatch(csv, /Mixed receptor species|Rat receptor/);
  for (const [rid, ki, ic50] of [['MC1R', 0.028, 0.2], ['MC3R', 0.17, 1.25], ['MC4R', 0.2, 1.07], ['MC5R', 0.21, 7.47]]) {
    for (const [name, metric, nm, source] of [['Afamelanotide', 'pKi', ki, '35665216'], ['Melanotan II', 'pIC50', ic50, '18088090']]) {
      const line = csv.split('\r\n').find(row => row.startsWith('"' + name + '","' + rid + '",'));
      for (const field of [metric, (9 - Math.log10(nm)).toFixed(2), 'Human receptor', nm + ' nM', source, 'primary']) assert.ok(line.includes(field), field);
    }
  }
  assert.match(csv, /"Agouti \(ASIP\)","MC5R","","Not cataloged".*No verified mouse MC5R/);
  assert.match(csv, /"γ-MSH","MC3R","pIC50","7.04".*37524700.*primary.*Table S6/);
  await open('/binding-matrix?panel=conde-frieboes-2012');
  await checkShare('/binding-matrix', '?ligand=bremelanotide');
  assert.equal(await measurements.count(), 4);
  for (const [rid, metric, p, error, activity] of [
    ['MC1R', 'pKi', '8.72', '0.07', 18227612], ['MC3R', 'pKi', '6.72', '0.04', 18227903],
    ['MC4R', 'pKi', '7.61', '0.10', 18227651], ['MC5R', 'pIC50', '6.71', '0.03', 18227672],
  ]) {
    const cell = page.locator('#cell-bremelanotide-' + rid);
    assert.equal(await cell.getAttribute('data-panel'), null);
    assert.equal(await cell.getAttribute('data-provenance'), 'primary');
    const line = csv.split('\r\n').find(row => row.startsWith('"Bremelanotide","' + rid + '",'));
    for (const field of [metric, p + ' ± ' + error, 'Human receptor', '29605997', 'primary', activity + '.json']) assert.ok(line.includes(field), field);
    assert.doesNotMatch(line, /22335602|conde-frieboes/);
  }
  await open('/binding-matrix');
  for (const rid of ['MC3R', 'MC5R']) {
    const cell = page.locator('#cell-agrp-' + rid);
    assert.equal(await cell.getAttribute('data-provenance'), 'secondary');
    assert.equal(await cell.getAttribute('data-receptor-species'), 'human');
    assert.match(await cell.getAttribute('data-note'), /labeled human AgRP\(87–132\).*unlabeled competitor is unresolved/);
  }
  assert.match(await page.locator('article').first().textContent(), /310 nM with labeled NDP-MSH and 26 nM with labeled AgRP/);
  await open('/literature/pmid-7544613');
  const excerpt = page.locator('q[data-excerpt^="/binding-matrix#"]').filter({ hasText: 'MC1R · Kᵢ' });
  assert.match(await excerpt.textContent(), /MC1R · Kᵢ 1\.9 nM · Mouse receptor · Primary measurement/);
  await open('/binding-matrix?ligand=acth#acth-evidence');
  const acthStudies = page.locator('#acth-studies');
  assert.match(await acthStudies.locator('thead').innerText(), /Length unspecified/);
  assert.deepEqual(await acthStudies.locator('tbody tr').evaluateAll(rows =>
    rows.map(row => Array.from(row.cells, cell => cell.textContent.trim()))), [
    ['MC1R', '2.5', '3.95 ± 0.67', '0.09 ± 0.01 (n = 3)'],
    ['MC3R', '86.9', '135 ± 22', '11.1 ± 1.5 (n = 5)'],
    ['MC4R', '693', '2170 ± 120', '1.2 ± 0.2 (n = 3)'],
    ['MC5R', '> 10,000', '4920 ± 610', '46 ± 9.5 (n = 5)'],
  ]);
  assert.equal(await measurements.count(), 5);
  await open('/binding-matrix?provenance=secondary');
  assert.equal(await measurements.count(), 5);
  assert.deepEqual(await measurements.evaluateAll(cells => cells.map(c => c.id).sort()),
    ['cell-acth-MC1R', 'cell-acth-MC3R', 'cell-acth-MC4R', 'cell-agrp-MC3R', 'cell-agrp-MC5R']);
  for (const [rid, nm, study] of [['MC1R', 2.5, 7774675], ['MC3R', 86.9, 7774675], ['MC4R', 693, 8884876]]) {
    const line = csv.split('\r\n').find(row => row.startsWith(`"ACTH","${rid}",`));
    assert.ok(line.includes(`"pKi","${(9 - Math.log10(nm)).toFixed(2)}","Human receptor","agonist","${nm} nM"`));
    for (const field of ['secondary', '33684608', '36291616', String(study), 'ACTH(1–39)']) assert.ok(line.includes(field), field);
  }
  assert.match(csv, /"ACTH","MC5R","pKi","<5.0".*"> 10 µM".*"limit","curated".*17 µM/);
  assert.match(csv, /"AgRP","MC3R","pIC50","7\.95","Human receptor".*11\.2 nM.*33684608.*36291616.*9892020.*secondary.*labeled human AgRP/);
  assert.match(csv, /"AgRP","MC4R","pIC50","7.92".*12 nM.*33470098.*primary.*86–132.*12 ± 1/);
  assert.match(csv, /"AgRP","MC5R","pIC50","7\.59","Human receptor","unclassified".*25\.6 nM.*33684608.*36291616.*9892020.*secondary.*labeled human AgRP/);
  assert.doesNotMatch(csv, /"AgRP","MC5R".*310 nM/);
  assert.match(csv, /"Agouti \(ASIP\)","MC1R","pKi","8\.72","Mouse receptor".*1\.9 nM.*7544613.*primary.*B16F10.*0\.9 nM/);
  for (const [rid, value, nm] of [['MC3R', '6.72', '190'], ['MC4R', '7.27', '54']]) {
    const line = csv.split('\r\n').find(row => row.startsWith(`"Agouti (ASIP)","${rid}",`));
    assert.ok(line.includes(`"pKi","${value}","Receptor species unresolved","${rid === 'MC3R' ? 'unclassified' : 'antagonist'}","${nm} nM"`));
    assert.match(line, /9047307.*primary.*apparent Kᵢ/);
  }
  await open('/binding-matrix?provenance=primary');
  assert.equal(await measurements.count(), 26);
  assert.equal(await page.locator('#cell-g-msh-MC3R').getAttribute('data-concentration'), '≈ 91 nM');
  await open('/binding-matrix?panel=moller-2015');
  assert.equal(await measurements.count(), 4);
  for (const [rid, nm, sem, n] of [['MC1R', 1.5, 0.4, 18], ['MC3R', 46, 5, 9], ['MC4R', 10.16, 3.4, 3], ['MC5R', 150, 30, 7]]) {
    const line = csv.split('\r\n').find(row => row.startsWith(`"α-MSH","${rid}",`));
    assert.ok(line.includes(`"pKi","${(9 - Math.log10(nm)).toFixed(2)}","Human receptor","agonist","${nm} nM","moller-2015"`));
    for (const field of ['26459134', 'primary', `${nm} ± ${sem} nM (${n} independent experiments)`]) assert.ok(line.includes(field), field);
  }
  await open('/binding-matrix?panel=kumar-2009');
  assert.equal(await measurements.count(), 4);
  await open('/binding-matrix?form=limit');
  assert.equal(await measurements.getAttribute('data-display'), '<5.0');
  await open('/binding-matrix?species=human#cell-acth-MC2R');
  assert.ok(await page.locator('#cell-acth-MC2R .measurement').isVisible());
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
  // Chromium can defer offscreen table layout until after scroll restoration.
  const mouseRecord = page.locator('#cell-acth-MC2R .measurement');
  await mouseRecord.evaluate(el => el.scrollIntoView({block:'center', behavior:'instant'}));
  await mouseRecord.getByText(/Mouse receptor/).waitFor({state:'visible', timeout:5000});
  assert.match(await page.locator('#cell-acth-MC2R').innerText(), /0\.84 nM[\s\S]*Mouse receptor/);
  await checkShare('/binding-matrix', '?ligand=acth&receptor=MC2R');
  await open('/binding-matrix');
  const first = page.locator('.matrix-hit:visible').first();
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
  await open('/dose-curve?dose=1.25&hour=1.7');
  await page.locator('#hour').press('ArrowRight');
  assert.equal(await page.locator('#read-oral strong').textContent(), '55.0%');
  assert.equal(await page.locator('#above-oral').textContent(), '0.00 h');
  assert.equal(await page.locator('#above-bolus').textContent(), '2.75 h');
  assert.match(await page.locator('#hour').getAttribute('aria-valuetext'), /1.8 hours.*Oral 55.0%/);
  // The oral marker touches the reference at 1.8 h, even with attribution below the SVG.
  const plotBox = await page.locator('#fig-dose-curves').boundingBox();
  const marker = await page.locator('#point-oral').boundingBox();
  assert.ok(Math.abs(marker.x + marker.width / 2 - plotBox.x - plotBox.width * 1.8 / 12) < 1);
  assert.ok(Math.abs(marker.y + marker.height / 2 - plotBox.y - plotBox.height * (1 - 55 / 160)) < 1);
  await checkShare('/dose-curve', '?dose=1.25&hour=1.8');
  await page.reload();
  assert.equal(await page.locator('#hour').inputValue(), '1.8');
  await page.locator('#study input[value=oral]').check();
  assert.equal(await page.locator('.point:visible').count(), 1);
  assert.equal(await page.locator('.readings a:visible').count(), 1);
  await page.locator('#study [type=reset]').click();
  assert.equal(await page.locator('#hour').inputValue(), '3');
  assert.equal(await page.locator('#dose').inputValue(), '1');
  await page.locator('#routes .sort-column').last().press('Enter');
  assert.equal(await page.locator('#routes tbody tr').first().getAttribute('data-route'), 'implant');
  assert.equal(await page.locator('#routes tbody tr').first().locator('td').last().textContent(), '220.6');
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
    assert.ok(csv.includes(dose ? '2026.2' : '2026.3.1'));
    assert.ok(csv.includes(dose ? 'dose-model-note' : 'pubmed.ncbi.nlm.nih.gov'));
    if (dose) {
      const points = csv.split('\r\n').slice(2, 123).map(line => line.slice(1,-1).split('","'));
      assert.equal(points[0][0], 'bolus');
      assert.deepEqual(points[0].slice(7), ['0.9','602.7','55','3']);
      const area = points.slice(1).reduce((sum, row, i) => sum + (Number(row[3]) + Number(points[i][3])) / 20, 0);
      assert.equal(area.toFixed(1), points[0][8]);
    }
    if (!dose) {
      assert.match(csv, /"Bremelanotide","MC4R","pKi","7.61"/);
      assert.doesNotMatch(csv, /"Bremelanotide","MC5R"/);
    }
    assert.equal(csv.split('\r\n').length, dose ? 244 : 9);
    await page.locator('#study input[name=min]').fill('999');
    await page.locator('#study input[name=min]').press('Tab');
    assert.equal(await page.locator(table + ' tbody tr:visible').count(), 0);
    await page.locator('#study button[type=reset]').click();
    assert.ok(await page.locator(table + ' tbody tr:visible').count());
  }
  const pathwaySlugs = ['pigmentation', 'energy-homeostasis', 'adrenal-steroidogenesis', 'inflammation', 'cardiovascular-renal', 'exocrine-function'];
  for (const slug of [...pathwaySlugs, 'alpha-msh', 'beta-msh', 'gamma-msh', 'asip', 'pomc', 'acth', 'agrp', 'afamelanotide', 'bremelanotide', 'melanotan', 'setmelanotide']) {
    const facet = pathwaySlugs.includes(slug) ? 'pathway' : 'ligand';
    await open('/literature/view/' + slug);
    const collectionKeys = await page.locator('.lit-table tbody th a').evaluateAll(links => links.map(a => a.getAttribute('href')));
    assert.ok(collectionKeys.length >= 3);
    await page.getByRole('link', {name: 'Refine these results'}).click();
    await page.waitForURL(url => url.searchParams.get(facet) === slug);
    assert.equal(await page.inputValue('#lit-' + facet), slug);
    const filteredKeys = await page.locator('#lit-rows tr:visible th a').evaluateAll(links => links.map(a => a.getAttribute('href')));
    assert.deepEqual(filteredKeys, collectionKeys);
  }
  await open('/literature?pathway=energy-homeostasis&ligand=beta-msh');
  assert.ok(await page.locator('#lit-rows tr:visible a[href="/literature/pmid-38446876"]').count());
  assert.equal(await page.locator('#lit-rows tr:visible a[href="/literature/pmid-9620771"]').count(), 0);
  await open('/pipeline#stage-setmelanotide');
  await page.locator('#stage-setmelanotide .trial-link').click();
  const tracked = page.locator('#trial-list section:visible');
  assert.equal(await page.inputValue('#trial-filter [name=program]'), 'stage-setmelanotide');
  assert.equal(await tracked.count(), 4);
  await page.reload();
  assert.ok((await tracked.allTextContents()).every(text => text.includes('Setmelanotide')));
  await page.locator('#trial-filter button[type=reset]').click();
  for (const value of ['paper-only', 'results-only']) {
    await page.selectOption('#trial-filter [name=evidence]', value);
    const visible = await tracked.count();
    assert.ok(visible > 0);
    assert.equal(await tracked.locator('a[href$="#landmark"]').count(), value === 'paper-only' ? visible : 0);
    assert.equal(await tracked.locator('a[href$="?tab=results"]').count(), value === 'results-only' ? visible : 0);
  }
  await page.selectOption('#trial-filter [name=evidence]', 'comparison');
  assert.equal(await tracked.locator('.comparison').count(), await tracked.count());
  await page.reload();
  assert.equal(await page.inputValue('#trial-filter [name=evidence]'), 'comparison');
  await page.locator('#NCT02188017 summary').click();
  assert.match(await page.locator('#NCT02188017 .comparison').innerText(), /prednisone reduction/);
  await page.locator('.example a').click();
  await page.locator('#NCT05774756:target details[open]').waitFor();
  await open('/literature/trials');
  const trialCount = await tracked.count();
  assert.ok(trialCount >= 25);
  await page.fill('#trial-filter input', 'Rhythm');
  await page.selectOption('#trial-filter [name=phase]', '3');
  await page.selectOption('#trial-filter [name=status]', 'NOT_YET_RECRUITING');
  await page.selectOption('#trial-filter [name=evidence]', 'unposted');
  assert.equal(await tracked.getAttribute('id'), 'NCT07989774');
  await page.reload();
  assert.equal(await tracked.getAttribute('id'), 'NCT07989774');
  await page.selectOption('#trial-filter [name=evidence]', 'posted');
  assert.equal(await tracked.count(), 0);
  assert.match(await page.locator('#trial-filter output').textContent(), /No matching trials/);
  await page.locator('#trial-filter button[type=reset]').click();
  assert.equal(await tracked.count(), trialCount);
  assert.equal(new URL(page.url()).search, '');
  await page.fill('#trial-filter input', 'NCT05774756');
  await tracked.locator('summary').click();
  assert.match(await tracked.innerText(), /143 enrolled/);
  assert.match(await tracked.innerText(), /120 participants/);
  await tracked.locator('a[href="/literature/pmid-42418774#landmark"]').click();
  await page.locator('a[href="/literature/trials#NCT05774756"]').click();
  await page.locator('#NCT05774756:target').waitFor();
  await open('/literature/timeline');
  const visibleEvents = page.locator('.history li:visible');
  const total = await visibleEvents.count();
  assert.ok(total >= 35);
  await page.selectOption('#track', 'Structural biology');
  assert.equal(await visibleEvents.count(), 12);
  assert.equal(await visibleEvents.locator('.models a[href*="rcsb.org"]').count(), 26);
  await page.locator('[data-era="2020"]').click();
  await page.reload();
  await page.locator('#track-picker').waitFor();
  assert.equal(await page.locator('#track').inputValue(), 'Structural biology');
  assert.equal(await page.locator('[data-era="2020"]').getAttribute('aria-pressed'), 'true');
  await page.locator('#reset-timeline').click();
  assert.equal(await visibleEvents.count(), total);
  for (const track of ['Discovery', 'Human genetics', 'Regulatory decision', 'Clinical trial']) {
    await page.selectOption('#track', track);
    assert.ok(await visibleEvents.count() > 0);
    assert.equal(await page.locator(`.history li[data-track="${track}"]:visible`).count(), await visibleEvents.count());
  }
  await page.locator('.key-takeaways a[href="#pmid-6777774"]').click();
  await page.locator('#pmid-6777774').waitFor();
  assert.equal(await visibleEvents.count(), total);
  await open('/literature');
  for (const [query, key] of [
    ['PMID 17077189', 'pmid-17077189'],
    ['10.1038/32911', 'pmid-9537324'],
    ['PMID 34732894', 'src-mc3r-links-nutritional-state-childhood-growth-2021'],
    ['10.1097/AOG.0000000000003500', 'src-pmc6819021'],
    ['PMID 36943959', 'src-nbk589641'],
    ['PMC3891910', 'pmid-20359301'],
    ['NCT02338960', 'src-pmc6819021'],
    ['NCT04268069', 'pmid-37677000'],
    ['NCT05201170', 'src-nct05201170'],
    ['10.1056/NEJMoa2512275', 'pmid-42418774'],
  ]) {
    await page.fill('#lit-q', query);
    await page.press('#lit-q', 'Enter');
    assert.equal(await page.locator('#lit-rows tr:visible th a').getAttribute('href'), '/literature/' + key);
  }

  await open('/research#knowledge-graph');
  const molecular = page.locator('#knowledge-graph');
  await molecular.locator('.filters').waitFor();
  assert.equal(await molecular.locator('[data-root]:visible').getAttribute('data-root'), 'MC4R');
  await molecular.locator('[name=paper]').selectOption('34453129');
  const graphPDBs = molecular.locator('[data-root=MC1R] a[href*="rcsb.org"]:visible');
  assert.deepEqual(await graphPDBs.evaluateAll(links => links.map(a => a.href.split('/').pop()).sort()),
    ['7F4D', '7F4F', '7F4H', '7F4I']);
  await page.reload();
  await molecular.locator('.filters').waitFor();
  assert.equal(await molecular.locator('[name=paper]').inputValue(), '34453129');
  await molecular.locator('[name=focus]').selectOption('MC2R');
  assert.match(await molecular.locator('[role=status]').innerText(), /No records/);
  await molecular.getByRole('button', {name:'Reset'}).click();
  assert.equal(await molecular.locator('[data-root]:visible').getAttribute('data-root'), 'MC4R');

  await open('/illustrations?q=gamma-msh');
  const libraryCards = page.locator('#gallery [data-topic]:visible');
  const libraryForm = page.locator('#gallery form');
  await libraryForm.waitFor();
  assert.equal(await libraryCards.count(), 1);
  await libraryCards.locator('.preview').click();
  const artDialog = page.locator('#gallery dialog');
  await artDialog.locator('img').evaluate(img => img.decode());
  await artDialog.getByRole('button',{name:'Zoom'}).click();
  assert.ok(await artDialog.locator('.viewport').evaluate(el => el.scrollWidth > el.clientWidth));
  await page.keyboard.press('Escape');
  await artDialog.waitFor({state:'hidden'});
  await libraryForm.locator('input').fill('32327598');
  assert.equal(await libraryCards.count(), 2);
  await libraryForm.locator('select').selectOption('Rodent models');
  assert.equal(await libraryCards.count(), 0);
  await libraryForm.getByRole('button',{name:'Reset'}).click();
  assert.equal(await libraryCards.count(), 5);
  await page.reload();
  await libraryForm.waitFor();
  assert.equal(await libraryCards.count(), 5);

  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(new URL('/literature/trials', base).href);
  assert.equal(await plain.locator('#trial-list section:visible').count(), trialCount);
  assert.equal(await plain.locator('#trial-filter').isVisible(), false);
  await plain.locator('#NCT07086664 summary').click();
  assert.match(await plain.locator('#NCT07086664').innerText(), /Pfizer/);
  await plain.locator('#NCT05907291 summary').click();
  await plain.locator('#NCT05907291 .comparison a').click();
  assert.equal(await plain.locator('a[href="https://doi.org/10.1210/jendso/bvaf149.272"]').count() > 0, true);
  await plain.goto(new URL('/literature/negative-trials', base).href);
  await plain.locator('.key-takeaways a[href="#sarcoidosis"]').click();
  await plain.locator('#sarcoidosis:target').waitFor();
  await plain.locator('.sources a[href="/literature/src-pmc10113127"]').click();
  await plain.locator('a[href="/literature/negative-trials#sarcoidosis"]').click();
  await plain.locator('#sarcoidosis:target').waitFor();
  await plain.goto(new URL('/literature/evidence-gaps', base).href);
  await plain.locator('.key-takeaways a[href="#mc4r"]').click();
  await plain.locator('#mc4r:target').waitFor();
  await plain.locator('.study a[href="/literature/pmid-19092146"]').click();
  await plain.locator('a[href="/literature/evidence-gaps#mc4r"]').click();
  await plain.locator('#mc4r:target').waitFor();
  await plain.goto(new URL('/literature/timeline', base).href);
  assert.equal(await plain.locator('.history li:visible [data-study-source]').count(), total);
  await plain.locator('#pmid-6777774 a[href="/literature/pmid-6777774"]').click();
  await plain.locator('a[href="/literature/timeline#pmid-6777774"]').click();
  await plain.locator('#pmid-6777774:target').waitFor();
  await plain.locator('a[href="/literature/view/mc5r#timeline"]').first().click();
  await plain.locator('#timeline:target').waitFor();
  await plain.locator('#pmid-21602033 a[href="/literature/pmid-21602033"]').click();
  await plain.locator('a[href="/literature/view/mc5r#pmid-21602033"]').click();
  await plain.locator('#pmid-21602033:target').waitFor();
  await plain.getByRole('link', { name: 'Jump to records', exact: true }).click();
  await plain.locator('#records:target').waitFor();
  await plain.goto(new URL('/literature', base).href);
  await plain.locator('a[href="/literature/view/mc4r"]').first().click();
  await plain.locator('.key-takeaways a[href="/literature/pmid-17077189"]').click();
  assert.equal(await plain.locator('main a[href="/literature/view/mc4r"]').count(), 1);
  const research = plain.getByRole('navigation', { name: 'Related research', exact: true });
  const suggestion = research.getByRole('link').first();
  const relatedDestination = await suggestion.getAttribute('href');
  assert.match(relatedDestination, /^\/literature\/(pmid|src|doi)-/);
  await suggestion.click();
  await plain.waitForURL(new URL(relatedDestination, base).href);
  assert.ok(await research.isVisible());
  await plain.goto(new URL('/receptors#receptor-guide', base).href);
  await plain.locator('#receptor-atlas input[value=mc3r]').check();
  assert.ok(await plain.locator('#lesson-mc3r').isVisible());
  assert.equal(await plain.locator('#receptor-atlas .lesson:visible').count(), 1);
  assert.equal(await plain.locator('#receptor-guide th[scope=col]').count(), 5);
  assert.equal(await plain.locator('#receptor-guide select:visible').count(), 0);
  const complexes = ['7F4D', '8GY7', '8IOC', '7PIU', '8INR'];
  for (const selector of ['#receptor-guide .complex', '.complex-list .complex-row']) {
    if (selector.startsWith('.complex-list')) await plain.goto(new URL('/structures#receptor-structures', base).href);
    assert.deepEqual(await plain.locator(selector + ' a[href*="/3d-view/"]').evaluateAll(links =>
      links.map(link => link.href.split('/').pop())), selector.startsWith('.complex-list') ? [...complexes, '7F4F','7F54','7F55','7F53','6W25',
        '7F4H','7F4I','9K3P','9K3L','9ZJE','8KIG','8W8W','8W8X','8W8Y','9K3F','21LT','40BF','40BG','7AUE','7F58','7PIV','8QJ2','8WKY','8WKZ','9K3K','8IOD','9K3H'] : complexes);
    assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  assert.equal(await plain.locator('#structure-evidence .tools:visible').count(), 0);
  assert.equal(await plain.locator('#structure-evidence .comparison a:visible').count(), 0);
  assert.equal(await plain.locator('#atlas-downloads + p a[download]:visible').count(),2);
  assert.equal(await plain.locator('#structure-evidence .downloads a[download]:visible').count(),4);
  assert.equal(await plain.locator('#structure-evidence a[href^="/literature/pmid-"]:visible').count(), 26);
  assert.equal(await plain.locator('#structure-evidence a[href^="https://pubmed.ncbi.nlm.nih.gov/"]:visible').count(), 26);
  await plain.goto(new URL('/structures#pharmacophore', base).href);
  assert.equal(await plain.locator('.fits > div').count(),5);
  assert.equal(await plain.locator('.fits a[href*="rcsb.org/structure/"]').count(),10);
  assert.equal(await plain.locator('.fingerprints tbody tr').count(),15);
  assert.equal(await plain.locator('.fingerprints tbody th a[href*="rcsb.org/structure/"]').count(),15);
  await plain.locator('.fingerprints input[value="MC3R"]').check();
  assert.equal(await plain.locator('.fingerprints tbody tr:visible').count(),5);
  assert.equal(await plain.locator('.core tbody td').count(), 60);
  assert.equal(await plain.locator('.core tbody td').filter({hasText:'4J2 4'}).count(), 3);
  await plain.goto(new URL('/structures#calcium-explorer', base).href);
  await plain.locator('.calcium [value="7PIU"]').check();
  await plain.locator('.calcium [value="4"]').check();
  assert.equal(await plain.locator('.calcium section:visible tbody tr:visible').count(), 6);
  await plain.goto(new URL('/structures#mc4r-activation', base).href);
  await plain.locator('.activation [value=off]').check();
  assert.equal(await plain.locator('.activation .gs polyline').isVisible(), false);
  await plain.locator('.activation [value=both]').check();
  assert.ok(await plain.locator('.activation .gs polyline').isVisible());
  await plain.goto(new URL('/glossary#message-address', base).href);
  await plain.locator('#message-address .record').waitFor({ state: 'visible' });
  assert.equal(await plain.locator('#term-search input').isVisible(), false);
  await plain.goto(new URL('/illustrations', base).href);
  assert.equal(await plain.locator('#gallery a[download]:visible').count(), 10);
  await plain.goto(new URL('/research', base).href);
  assert.equal(await plain.locator('#knowledge-graph [data-root]:visible').count(), 5);
  assert.equal(await plain.locator('#knowledge-graph a[href*="rcsb.org/structure/"]').count(), 32);
  assert.equal(await plain.locator('#knowledge-graph a[href*="#variant-"]').count(), 12);
  assert.equal(await plain.locator('article tbody tr').count(), 5);
  assert.equal(await plain.locator('article a[download]').count(), 7);
  assert.equal(await plain.locator('article tbody a[href*="receptor=MC4R"]').count(), 2);
  await plain.goto(new URL('/directory#section-the-peptides', base).href);
  await plain.locator('#section-the-peptides a[href="/acth"]').waitFor({ state: 'visible' });
  assert.equal(await plain.locator('#page-search input').isVisible(), false);
  await plain.goto(new URL('/genetics', base).href);
  await plain.locator('#gene-map a[href="#variant-pomc-deficiency"]').click();
  await plain.locator('#variant-pomc-deficiency:target').waitFor({ state: 'visible' });
  assert.equal(await plain.locator('.variant-record:visible').count(), 16);
  await plain.goto(new URL('/system', base).href);
  assert.equal(await plain.locator('.system-path:visible').count(), 5);
  await plain.locator('#signal-tracer input[value="acth"]').check();
  await plain.locator('#signal-tracer a[href="#path-mc2r"]').click();
  await plain.locator('#path-mc2r:target').waitFor({ state: 'visible' });
  await plain.locator('#system-map a[href="#path-mc5r"]').click();
  await plain.locator('#path-mc5r:target').waitFor({ state: 'visible' });
  await plain.locator('#path-mc5r .steps a[href="/alpha-msh"]').click();
  await plain.waitForURL(url => url.pathname === '/alpha-msh');
  await plain.goto(new URL('/pomc', base).href);
  assert.equal(await plain.locator('#pomc-detail article:visible').count(), 11);
  const marks = await plain.locator('#pomc-detail .signal svg:visible defs g[id]').evaluateAll(items => items.map(n => n.id));
  assert.equal(marks.length, 5);
  assert.equal(new Set(marks).size, marks.length);
  assert.equal(await plain.locator('#pomc-detail .outcome:visible').count(), 4);
  assert.equal(await plain.locator('[data-context]:visible').count(), 2);
  assert.equal(await plain.locator('.pomc-node:visible').count(), 0);
  assert.deepEqual(await plain.locator('#sequence-atlas .alignment code').allTextContents(), [
    'YVMGHFRWDRF', 'SYSMEHFRWGKPVGKKRRPVKVYPNGAEDESAEAFPLEF', 'SYSMEHFRWGKPV', 'DEGPYRMEHFRWGSPPKD',
  ]);
  const precursor = await plain.locator('#peptide-pomc .segment code').textContent();
  assert.equal(precursor.length, 267);
  const segments = await plain.locator('#pomc-detail .segment').evaluateAll(items => items.map(item => {
    const bar = item.querySelector('rect:last-child');
    return [Number(bar.getAttribute('x')), Number(bar.getAttribute('width')), item.querySelector('code').textContent];
  }));
  assert.equal(segments.length, 11);
  for (const [start, length, letters] of segments) assert.equal(precursor.slice(start, start + length), letters);
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.locator('#pomc-root a[href="#peptide-a-msh"]').click();
  assert.equal(await plain.locator(':target').getAttribute('id'), 'peptide-a-msh');
  await plain.goto(new URL('/#fig-pomc-cleavage', base).href);
  await plain.locator('#fig-pomc-cleavage').waitFor({ state: 'visible' });
  assert.ok(await plain.locator('main a[href="/binding-matrix"]:visible').count());
  await plain.goto(new URL('/dose-curve', base).href);
  await plain.setViewportSize({ width: 320, height: 568 });
  await plain.locator('.site-nav summary').click();
  for (const href of destinations) {
    assert.ok(await plain.locator(`.site-nav details a[href="${href}"]`).isVisible());
  }
  assert.equal(await plain.locator('.site-nav form, .site-nav input').count(), 0);
  assert.ok(await plain.locator('.site-nav details a[href="/directory#page-search"]').isVisible());
  await plain.locator('.site-nav summary').click();
  await plain.setViewportSize({ width: 1280, height: 720 });
  await plain.locator('#peak-bolus').scrollIntoViewIfNeeded();
  assert.equal(await plain.locator('#peak-bolus').innerText(), initialPeak);
  assert.ok((await plain.locator('#curve-bolus').getAttribute('d')).includes('L'));
  assert.ok(await plain.locator('#dose').isDisabled());
  // The endpoint comparison and milestone sources must work without hydration.
  await plain.setViewportSize({ width: 320, height: 640 });
  await plain.goto(new URL('/pl-9643', base).href);
  assert.deepEqual(await plain.locator('.trials tbody tr:first-child td').allTextContents(), ['160', '575']);
  assert.equal(await plain.locator('.targets a').count(), 5);
  assert.ok(await plain.locator('svg[aria-labelledby~="ocular-title"]').isVisible());
  const milestones = plain.locator('.history details');
  assert.equal(await milestones.count(), 5);
  await milestones.last().locator('summary').click();
  assert.ok(await milestones.last().locator('a[href^="https://www.sec.gov/"]').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/pl-8177', base).href);
  const outcomes = plain.locator('#uc-outcomes tbody tr');
  assert.equal(await outcomes.count(), 3);
  assert.deepEqual(await outcomes.locator('td strong').allTextContents(),
    ['3 of 9', '0 of 3', '7 of 9', '1 of 3', '5 of 9', '1 of 3']);
  assert.equal(await outcomes.locator('[data-person]').count(), 36);
  await plain.locator('#uc-history summary').last().click();
  assert.ok(await plain.locator('#uc-history details[open] a').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/resomelagon', base).href);
  assert.deepEqual(await plain.locator('#ra-trials thead a').allTextContents(), ['EXPAND', 'ADVANCE']);
  assert.deepEqual(await plain.locator('#expand-response .rate b').allTextContents(),
    ['54.7%', '55.7%', '82%', '52%']);
  assert.equal(await plain.locator('#ra-history details').count(), 4);
  await plain.locator('#ra-history summary').last().click();
  assert.ok(await plain.locator('#ra-history details[open] a').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/dersimelagon', base).href);
  assert.deepEqual(await plain.locator('#sunlight-results tbody strong').allTextContents(), ['23.19', '29.64']);
  assert.equal(await plain.locator('#endeavor-estimates .interval').count(), 2);
  assert.equal(await plain.locator('#mt-history details').count(), 4);
  await plain.locator('#mt-history summary').last().click();
  assert.ok(await plain.locator('#mt-history details[open] a').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/systemic-sclerosis', base).href);
  assert.deepEqual(await plain.locator('#criss-coverage tbody td').allTextContents(),
    ['38', '38', '25', '33', '13', '5', '0.854', '0.850']);
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/afamelanotide', base).href);
  assert.deepEqual(await plain.locator('#epp-results tbody td').allTextContents(),
    ['69.4', '40.8', '6.0', '0.8']);
  assert.equal(await plain.locator('#scenesse-history details').count(), 4);
  await plain.locator('#scenesse-history summary').last().click();
  assert.ok(await plain.locator('#scenesse-history details[open] a[href*="cuv105"]').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/setmelanotide', base).href);
  assert.deepEqual(await plain.locator('#imcivree-uses tbody td').allTextContents(), ['2 years', '2 years', '4 years']);
  assert.deepEqual(await plain.locator('#transcend-results tbody tr:first-child td').allTextContents(), ['120', '142']);
  assert.equal(await plain.locator('#bmi-change .interval').count(), 2);
  await plain.locator('#mc4r-history summary').last().click();
  assert.ok(await plain.locator('#mc4r-history details[open] a').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/bremelanotide', base).href);
  assert.deepEqual(await plain.locator('#reconnect-results tbody td').allTextContents(),
    ['+0.30', '−0.37', '+0.42', '−0.29', '+0.35', '−0.33']);
  assert.deepEqual(await plain.locator('#vyleesi-reactions .rate span:last-child').allTextContents(),
    ['40%', '1.3%', '20.3%', '0.3%', '13.2%', '8.4%', '11.3%', '1.9%']);
  await plain.locator('#reconnect-methods summary').last().click();
  assert.equal(await plain.locator('#reconnect-methods details[open] a[href*="clinicaltrials.gov"]').count(), 2);
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/acth', base).href);
  assert.equal(await plain.locator('#acth-roles tbody tr').count(), 3);
  assert.deepEqual(await plain.locator('#acth-sequences .sequence').evaluateAll(rows =>
    rows.map(row => row.querySelectorAll('rect[fill="var(--accent-strong)"]').length)), [39, 24, 13]);
  assert.equal(await plain.locator('#acth-feedback li').count(), 3);
  await plain.locator('#acth-tests summary').last().click();
  assert.ok(await plain.locator('#acth-tests details[open] p').isVisible());
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/alpha-msh', base).href);
  assert.equal(await plain.locator('#alpha-sequence li').count(), 13);
  assert.deepEqual(await plain.locator('#alpha-sequence .core strong').allTextContents(), ['His', 'Phe', 'Arg', 'Trp']);
  assert.deepEqual(await plain.locator('#alpha-binding tbody th').allTextContents(), ['MC1R', 'MC3R', 'MC4R', 'MC5R']);
  assert.deepEqual(await plain.locator('#alpha-binding tbody td').allTextContents(), ['1.5', '46', '10.16', '150']);
  await plain.locator('#alpha-assay summary').click();
  assert.equal(await plain.locator('#alpha-assay[open] li').count(), 4);
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/beta-msh', base).href);
  assert.equal((await plain.locator('#beta-sequence li strong').allTextContents()).join(''), 'DEGPYRMEHFRWGSPPKD');
  assert.match(await plain.locator('#beta-sequence .variant').textContent(), /Y.*221/);
  assert.equal((await plain.locator('#beta-sequence .core strong').allTextContents()).join(''), 'HFRW');
  assert.equal(await plain.locator('#beta-genetics tbody tr').count(), 3);
  await plain.locator('#beta-numbering summary').click();
  assert.ok(await plain.locator('#beta-numbering[open] p').isVisible());
  assert.equal(await plain.locator('#beta-models details').count(), 3);
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/gamma-msh', base).href);
  assert.deepEqual(await plain.locator('#gamma-forms ol').evaluateAll(rows =>
    rows.map(row => Array.from(row.querySelectorAll('b'), b => b.textContent).join(''))),
    ['YVMGHFRWDRF', 'YVMGHFRWDRFG']);
  assert.deepEqual(await plain.locator('#gamma-results td').allTextContents(),
    ['83 ± 5', '94 ± 5', '104 ± 5', '158 ± 9', '78 ± 2', '82 ± 2', '88 ± 4', '145 ± 2']);
  for (const id of ['gamma-assay', 'gamma-rescue', 'gamma-kidney']) {
    await plain.locator('#' + id + ' summary').click();
    assert.ok(await plain.locator('#' + id + '[open] p').first().isVisible());
  }
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/agrp', base).href);
  assert.deepEqual(await plain.locator('#agrp-timing .timing-label span').allTextContents(),
    ['About 15 min', 'About 15 min', 'About 120 min']);
  assert.deepEqual(await plain.locator('#agrp-timing rect:last-child').evaluateAll(bars =>
    bars.map(bar => bar.getAttribute('width'))), ['12.5%', '12.5%', '100%']);
  assert.deepEqual(await plain.locator('#agrp-actions tbody th').allTextContents(), ['Antagonism', 'Inverse agonism']);
  for (const id of ['agrp-day', 'agrp-fragments', 'agrp-pomc']) {
    await plain.locator('#' + id + ' summary').click();
    assert.ok(await plain.locator('#' + id + '[open] p').first().isVisible());
  }
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.goto(new URL('/asip', base).href);
  assert.deepEqual(await plain.locator('#asip-odds tbody td').allTextContents(), ['2,121', '1.45', '2,163', '1.33']);
  assert.equal(await plain.locator('#asip-evidence li').count(), 2);
  assert.equal(await plain.locator('#asip-comparison tbody tr').count(), 2);
  for (const id of ['asip-assay', 'asip-interpretation']) {
    await plain.locator('#' + id + ' summary').click();
    assert.ok(await plain.locator('#' + id + '[open] p').first().isVisible());
  }
  assert.ok(await plain.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await plain.setViewportSize({ width: 1280, height: 720 });
  await plain.goto(new URL('/binding-matrix', base).href);
  assert.ok(await plain.locator('.matrix-hit').first().getAttribute('href'));
  assert.ok(await plain.locator('#binding-values tbody tr').count() > 1);
  await plain.goto(new URL('/compare', base).href);
  assert.equal(await plain.locator('#programs tbody tr:visible').count(), 22);
  assert.equal(await plain.locator('#programs tbody tr:has(details a)').count(), 22);
  await plain.goto(new URL('/pipeline#stage-setmelanotide', base).href);
  assert.equal(await plain.locator('#pipeline-filters').isVisible(), false);
  assert.equal(await plain.locator('#fig-development-stages .program').count(), 22);
  assert.ok(await plain.locator('#stage-setmelanotide:target').isVisible());
  const pipelineEvents = plain.locator('#pipeline-changelog li[data-event-kind]');
  const eventDates = await pipelineEvents.locator('time').evaluateAll(nodes => nodes.map(node => node.dateTime));
  assert.deepEqual(eventDates, [...eventDates].sort().reverse());
  for (const kind of ['results', 'update', 'decision', 'start']) {
    assert.ok(await pipelineEvents.and(plain.locator(`[data-event-kind="${kind}"]`)).count() > 0);
  }
  assert.ok(await pipelineEvents.evaluateAll(items => items.every(item => {
    const record = item.querySelector('a[href^="#stage-"]')?.getAttribute('href');
    const source = item.querySelector('[data-study-source]')?.getAttribute('href');
    const program = record && document.getElementById(record.slice(1));
    return source && program && item.querySelector('time')?.parentElement?.getAttribute('href') === '#' + item.id &&
      [...program.querySelectorAll('a')].some(a => a.getAttribute('href') === '#' + item.id) &&
      [...program.querySelectorAll('[data-study-source]')].some(a => a.getAttribute('href') === source);
  })));
  await plain.locator('#stage-pf-07258669 .trial-link').click();
  await plain.locator('#NCT07086664:target').waitFor();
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
  assert.equal(await plain.locator('.ex-head svg:visible').count(), 5);
  assert.match(await plain.locator('td:target a').getAttribute('aria-label'), /Inverse agonist/);
  await plain.goto(new URL('/selectivity/structures',base).href);
  assert.equal(await plain.locator('[data-ligand]:visible .line').count(),40);
  assert.equal(await plain.locator('.trace[data-key]:visible').count(),15);
  assert.equal(await plain.locator('.sites a:visible').count(),90);
  assert.equal(await plain.locator('[data-matched=yes]').count(),3);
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
