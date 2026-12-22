import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { localBuild } from './performance-fixture.mjs';

// axe does not measure strokes in SVG. Resolve the actual paint tokens in
// Chromium, including light-dark() and color-mix(), on both paper surfaces.
const base = process.env.FIGURE_CHECK_URL || await localBuild();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const colorScheme of ['light', 'dark']) {
    const page = await browser.newPage({ colorScheme, reducedMotion: 'reduce' });
    await page.goto(new URL('/', base).href);
    const results = await page.evaluate(() => {
      const element = document.createElement('span');
      element.style.setProperty('transition', 'none', 'important');
      document.querySelector('.home-figures').append(element);
      const canvas = document.createElement('canvas').getContext('2d');
      function luminance(token) {
        element.style.color = 'var(--' + token + ')';
        canvas.fillStyle = getComputedStyle(element).color;
        canvas.fillRect(0,0,1,1);
        const [r,g,b] = [...canvas.getImageData(0,0,1,1).data].map(value => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      const ratios = {};
      for (const token of ['text', 'text-muted', 'accent-strong', 'warning', 'success',
        'accent', 'mc1', 'mc2', 'mc3', 'mc4', 'mc5', 'ui-line']) {
        const ink = luminance(token);
        for (const background of ['bg', 'bg-elevated']) {
          const paper = luminance(background);
          ratios[token + '/' + background] = (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
        }
      }
      // Small print (captions, badges, provenance lines) also sits on the tint.
      const tint = luminance('accent-soft');
      for (const token of ['text-muted', 'provenance']) {
        const ink = luminance(token);
        for (const [name, paper] of [['accent-soft', tint], ['bg', luminance('bg')], ['bg-elevated', luminance('bg-elevated')]]) {
          ratios[token + '/' + name] = (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
        }
      }
      element.remove();
      return ratios;
    });
    if (process.argv.includes('--report')) console.log(colorScheme, results);
    for (const [pair, ratio] of Object.entries(results)) {
      const minimum = pair.startsWith('ui-line/') ? 3 : 4.5;
      assert.ok(ratio >= minimum, colorScheme + ' ' + pair + ' ' + ratio);
    }
    await page.goto(new URL('/binding-matrix/', base).href);
    const badge = page.locator('.key-takeaways .evidence-grade').first();
    await badge.scrollIntoViewIfNeeded();
    // EvidenceTip dismisses on scroll. Deliver the pending scroll event
    // before testing focus so it cannot dismiss the newly opened tooltip.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await badge.focus();
    const tip = page.locator('#grade-tip');
    await tip.waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(await tip.innerText(), await badge.getAttribute('data-tip'));
    await page.keyboard.press('Escape');
    assert.equal(await tip.isVisible(), false);
    assert.ok(await badge.evaluate(el => {
      const { top, height } = el.getBoundingClientRect();
      const bottom = document.querySelector('.reading-nav').getBoundingClientRect().bottom;
      return top >= bottom && height >= 24 && getComputedStyle(el).outlineStyle !== 'none';
    }), colorScheme + ' badge target or keyboard focus');
    console.log(colorScheme, 'chart and badge tokens, focus and tooltip passed.');
    await page.close();
  }
} finally {
  await browser.close();
}
