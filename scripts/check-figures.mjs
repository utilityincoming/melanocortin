import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { localBuild } from './performance-fixture.mjs';

// Site-wide label pass: every indexable page whose SVGs carry <text> is
// checked at 320px for clipped or colliding labels (a label hidden at
// opacity 0, such as the off state of a two-state switch, is not drawn and
// cannot collide), and for labels set below LABEL_FLOOR in viewBox units.
// Labels already below the floor are recorded in BASELINE; a new one, or a
// recorded one set smaller, fails. --update-baseline rewrites the record.
const LABEL_FLOOR = 12;
const BASELINE = new URL('./figure-label-floor-baseline.json', import.meta.url);
const updateBaseline = process.argv.includes('--update-baseline');
const sitemap = new URL('../dist/sitemap.xml', import.meta.url);
const labelRoutes = existsSync(sitemap)
  ? [...readFileSync(sitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1]).pathname)
    .filter((route) => {
      const file = new URL(`../dist${route.replace(/\/?$/, '/')}index.html`, import.meta.url);
      return existsSync(file) && /<svg[\s\S]*?<text[\s>]/.test(readFileSync(file, 'utf8'));
    })
  : [];

const baseURL = process.env.FIGURE_CHECK_URL || await localBuild();
// Measure labels in the wide fallback font CI renders (see figure-fonts.conf),
// not whatever this machine's default sans happens to be.
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  env: { ...process.env, FONTCONFIG_FILE: process.env.FONTCONFIG_FILE || fileURLToPath(new URL('figure-fonts.conf', import.meta.url)) },
});
const pillarRoutes = ['/', '/system', '/pomc', '/receptors', '/receptors/mc2r', '/receptors/mc4r'];
const routes = [
  ...pillarRoutes,
  '/pomc-deficiency', '/setmelanotide', '/mc1r-selectivity', '/selectivity',
];

async function checkLabels(svg) {
  return svg.evaluate((figure) => {
    const bounds = figure.getBoundingClientRect();
    const drawn = (element) => {
      for (let node = element; node && node !== figure; node = node.parentElement) {
        // SVG text in a display:none group can report a zero box at the
        // document origin. Only measure it when the group is drawn.
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.opacity === '0') return false;
      }
      return element.checkVisibility() && element.textContent.trim();
    };
    const labels = Array.from(figure.querySelectorAll('text'), (element) => ({
      text: element.textContent,
      rect: element.getBoundingClientRect(),
    })).filter((_, index) => drawn(figure.querySelectorAll('text')[index]));
    const issues = [];

    for (const [index, { text, rect }] of labels.entries()) {
      if (rect.left < bounds.left || rect.right > bounds.right ||
          rect.top < bounds.top || rect.bottom > bounds.bottom) {
        issues.push(`Clipped label: ${text}`);
      }

      for (const other of labels.slice(index + 1)) {
        const overlapWidth = Math.min(rect.right, other.rect.right) - Math.max(rect.left, other.rect.left);
        const overlapHeight = Math.min(rect.bottom, other.rect.bottom) - Math.max(rect.top, other.rect.top);
        if (overlapWidth > 1 && overlapHeight > 1) {
          issues.push(`Overlapping labels: ${text} / ${other.text}`);
        }
      }
    }

    return issues;
  });
}

async function checkCalciumLabels(page) {
  const calcium = page.locator('.calcium');
  const panel = calcium.locator('section:visible');
  const issues = [];
  const models = calcium.locator('input[name="calcium-model"]');
  assert.equal(await models.count(), 5);
  for (const model of await models.all()) {
    await model.check();
    const id = await model.inputValue();
    assert.equal(await panel.getAttribute('data-site-id'), id);
    for (const radius of [3, 4]) {
      await calcium.locator('input[name="calcium-radius"][value="' + radius + '"]').check();
      const svg = panel.locator('svg');
      const context = id + ' at ' + radius + ' Å';
      const rows = await panel.locator('tbody tr:visible th span').allTextContents();
      const labels = await svg.locator('g:visible text:visible').allTextContents();
      assert.ok(rows.length, context);
      assert.deepEqual(labels, rows, context);
      for (const issue of await checkLabels(svg)) issues.push(context + ': ' + issue);
    }
  }
  return issues;
}

async function checkTissueControls(page) {
  const jump = page.getByRole('link', { name: 'Choose a tissue', exact: true });
  await jump.focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.hash === '#tissue-controls');
  await page.keyboard.press('Tab');

  const first = page.getByRole('group', { name: 'Choose a tissue' }).getByRole('button').first();
  assert.equal(await first.evaluate((button) => button === document.activeElement), true);
  assert.equal(await first.getAttribute('aria-pressed'), 'false');

  const note = page.locator('#tissue-note');
  const before = await note.innerText();
  await page.keyboard.press('Space');
  assert.equal(await first.getAttribute('aria-pressed'), 'true');
  const after = (await note.innerText()).trim();
  assert.ok(after, 'The tissue note should explain the selected tissue');
  assert.notEqual(after, before.trim(), 'The tissue note should change with the selection');
}

// A figure drawn wide for desktop may carry a phone layout: a second SVG
// classed <prefix>-narrow beside the <prefix>-wide one, shown below 48rem.
// At 320px the phone layout must be the one showing, carry the same words,
// keep every label inside or clear of each box, circle and ellipse, and render no
// label under PHONE_MIN_PX on screen.
const PHONE_MIN_PX = 10.5;
async function checkPhoneLayout(svg) {
  return svg.evaluate((narrow, min) => {
    const issues = [];
    const prefix = [...narrow.classList].find((c) => c.endsWith('-narrow')).slice(0, -'-narrow'.length);
    const wide = narrow.ownerDocument.querySelector(`svg.${prefix}-wide`);
    if (!wide) return [`${prefix}-narrow has no ${prefix}-wide counterpart`];
    if (wide.checkVisibility()) issues.push(`${prefix}-wide still showing beside its phone layout`);
    const words = (figure) => [...figure.querySelectorAll('text')].map((t) => t.textContent).join(' ')
      .replace(/·/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
    if (words(wide) !== words(narrow)) issues.push(`${prefix}-narrow words differ from ${prefix}-wide`);
    const scale = narrow.getBoundingClientRect().width / narrow.viewBox.baseVal.width;
    // The drawing area is the box minus padding: text past it spills out of
    // the viewBox, which overflow: visible hides from the clipping check.
    const box = narrow.getBoundingClientRect();
    const pad = getComputedStyle(narrow);
    const area = {
      left: box.left + parseFloat(pad.paddingLeft), right: box.right - parseFloat(pad.paddingRight),
      top: box.top + parseFloat(pad.paddingTop), bottom: box.bottom - parseFloat(pad.paddingBottom),
    };
    const shapes = [...narrow.querySelectorAll('rect, circle, ellipse')].map((el) => ({ el, box: el.getBoundingClientRect() }));
    for (const { el, box: b } of shapes) {
      if (b.left < area.left - 0.5 || b.right > area.right + 0.5 || b.top < area.top - 0.5 || b.bottom > area.bottom + 0.5) {
        issues.push(`${el.tagName}.${el.getAttribute('class')} falls outside the drawing area`);
      }
    }
    for (const text of narrow.querySelectorAll('text')) {
      const t = text.getBoundingClientRect();
      const px = parseFloat(getComputedStyle(text).fontSize) * scale;
      if (px < min) issues.push(`"${text.textContent}" renders at ${px.toFixed(1)}px`);
      if (t.left < area.left - 0.5 || t.right > area.right + 0.5 || t.top < area.top - 0.5 || t.bottom > area.bottom + 0.5) {
        issues.push(`"${text.textContent}" falls outside the drawing area`);
      }
      for (const { el, box } of shapes) {
        const across = Math.min(t.right, box.right) - Math.max(t.left, box.left);
        const down = Math.min(t.bottom, box.bottom) - Math.max(t.top, box.top);
        if (across <= 0.5 || down <= 0.5) continue;
        const inside = t.left >= box.left + 1 && t.right <= box.right - 1 && t.top >= box.top && t.bottom <= box.bottom;
        const markOnText = box.width < t.width && box.height < t.height;
        if (!inside && !markOnText) issues.push(`"${text.textContent}" crosses the edge of ${el.tagName}.${el.getAttribute('class')}`);
      }
    }
    return issues.map((issue) => `${prefix} phone layout: ${issue}`);
  }, PHONE_MIN_PX);
}

async function underFloor(svg) {
  return svg.evaluate((figure, floor) => Array.from(figure.querySelectorAll('text'))
    .filter((element) => element.textContent.trim())
    .map((element) => [element.textContent.trim().replace(/\s+/g, ' '), parseFloat(getComputedStyle(element).fontSize)])
    .filter(([, size]) => size < floor), LABEL_FLOOR);
}

async function checkSiteLabels() {
  assert.ok(labelRoutes.length, 'No built pages with SVG labels: run the build first');
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
  const found = {};
  const failures = [];
  let phoneLayouts = 0;
  const page = await browser.newPage({ viewport: { width: 320, height: 850 }, reducedMotion: 'reduce' });
  for (const route of labelRoutes) {
    const response = await page.goto(new URL(route, baseURL).href);
    assert.ok(response?.ok(), `Could not load ${route}`);
    await page.evaluate(() => document.fonts.ready);
    if (route === '/structures') {
      for (const issue of await checkCalciumLabels(page)) failures.push(route + ' at 320px: ' + issue);
    }
    for (const svg of await page.locator('svg:visible').all()) {
      for (const issue of await checkLabels(svg)) failures.push(`${route} at 320px: ${issue}`);
      if (await svg.evaluate((el) => [...el.classList].some((c) => c.endsWith('-narrow')))) {
        phoneLayouts++;
        for (const issue of await checkPhoneLayout(svg)) failures.push(`${route} at 320px: ${issue}`);
      }
      for (const [text, size] of await underFloor(svg)) {
        const key = `${route} ${text}`;
        found[key] = Math.min(found[key] ?? Infinity, size);
      }
    }
  }
  await page.close();
  // On desktop the wide drawing shows and the phone layout stays hidden.
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 850 }, reducedMotion: 'reduce' });
  for (const route of labelRoutes) {
    const file = new URL(`../dist${route.replace(/\/?$/, '/')}index.html`, import.meta.url);
    if (!/-narrow[\s"]/.test(readFileSync(file, 'utf8'))) continue;
    await desktop.goto(new URL(route, baseURL).href);
    const showing = await desktop.locator('svg[class*="-narrow"]:visible').count();
    if (showing) failures.push(`${route} at 1280px: ${showing} phone layout(s) showing`);
  }
  await desktop.close();
  const sorted = Object.fromEntries(Object.entries(found).sort(([a], [b]) => a.localeCompare(b)));
  if (updateBaseline) {
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + '\n');
  } else {
    for (const [key, size] of Object.entries(sorted)) {
      if (!(key in baseline)) failures.push(`Label below ${LABEL_FLOOR} viewBox units (${size}): ${key}`);
      else if (size < baseline[key]) failures.push(`Label set smaller than recorded (${baseline[key]} → ${size}): ${key}`);
    }
  }
  const pages = new Set(Object.keys(sorted).map((key) => key.split(' ')[0]));
  console.log(`Labels: ${labelRoutes.length} pages with SVG text checked at 320px, ${phoneLayouts} phone layouts; ` +
    `${Object.keys(sorted).length} distinct labels on ${pages.size} pages below ${LABEL_FLOOR} viewBox units ` +
    `(${Object.keys(baseline).length} recorded${updateBaseline ? ', rewritten' : ''}); ${failures.length} failures.`);
  assert.deepEqual(failures, [], 'Figure labels');
}

try {
  await checkSiteLabels();
  for (const width of [320, 360, 768, 1280]) {
    for (const colorScheme of ['light', 'dark']) {
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        colorScheme,
        reducedMotion: 'reduce',
      });
      for (const route of routes) {
        const context = `${route} at ${width}px (${colorScheme})`;
        const response = await page.goto(new URL(route, baseURL).href);
        assert.ok(response?.ok(), `Could not load ${context}`);
        await page.evaluate(() => document.fonts.ready);
        const figures = await page.locator('svg.schematic:visible').all();
        if (route === '/') {
          assert.equal(await page.locator('.hero-art svg[role="img"]:visible').count(), 1, context);
        } else if (route === '/receptors') {
          const family = page.getByRole('navigation', { name: 'Receptor profiles' });
          assert.equal(await family.locator('a.profile:visible').count(), 5, context);
          for (const slug of ['alpha-msh', 'beta-msh', 'gamma-msh', 'acth', 'asip', 'agrp']) {
            assert.ok(await page.locator(`#receptor-map a[href="/${slug}"]:visible`).count(), context);
          }
          const inputs = ['alpha-msh', 'acth', 'gamma-msh', 'alpha-msh', 'alpha-msh'];
          for (let i = 1; i <= 5; i++) {
            const branch = family.locator(`#map-mc${i}r`);
            assert.equal(await branch.locator(`a[href="/system#path-mc${i}r"]:visible`).count(), 1, context);
            assert.equal(await branch.locator(`.inputs a[href="/${inputs[i - 1]}"]:visible`).count(), 1, context);
            const row = branch.locator(`a[href="/receptors/mc${i}r"]`);
            assert.equal(await row.locator('svg circle').count(), 7, context);
            assert.ok(await row.evaluate(el => el.scrollWidth <= el.clientWidth), context);
          }
        } else {
          assert.ok(figures.length, `No schematic on ${context}`);
        }
        for (const svg of figures) {
          assert.deepEqual(await checkLabels(svg), [], context);
        }
        if (pillarRoutes.includes(route)) {
          const heading = await page.locator('h1').boundingBox();
          const visual = await page.locator('.pillar-visual').boundingBox();
          assert.ok(heading && visual, context);
          assert.ok(
            width >= 1024 ? visual.x > heading.x + heading.width : visual.y > heading.y + heading.height,
            `Opening figure should follow the intro in the expected layout: ${context}`,
          );
        }
        if (route === '/receptors/mc4r') {
          assert.equal(figures.length, 2, 'MC4R should show the overview and the full circuit');
          const link = page.getByRole('link', { name: 'See the full appetite circuit' });
          await link.focus();
          await page.keyboard.press('Enter');
          await page.waitForURL(url => url.hash === '#appetite-circuit');
        }
        if (route === '/selectivity') {
          const picker = page.getByRole('group', { name: 'Choose a compound' });
          for (const button of await picker.getByRole('button').all()) {
            await button.click();
            const visible = page.locator('svg.affinity-chart:visible');
            const name = await button.innerText();
            assert.equal(await button.getAttribute('aria-pressed'), 'true', name);
            assert.equal(await visible.count(), 1, name);
            assert.deepEqual(await checkLabels(visible), [], `${context}: ${name}`);
          }
        }
        if (route === '/pomc') await checkTissueControls(page);
        console.log(`OK ${context}`);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
