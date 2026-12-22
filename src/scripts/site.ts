// The one script every page loads. It carries the site-wide behaviour. Each
// tool is a single further file, helpers included (toolBundles in
// astro.config.mjs), so no page requests more than two.
//
// A tool's root element names its module in `data-module`. It is imported only
// on pages that have it, and a build step preloads it there (see
// src/integrations/tool-preload.mjs). `data-module-on-open` waits until the
// reader reaches for that <details>.
import './nav';
import './theme';
import './citations';
import './reading-nav';
import './faq';
import './evidence-tip';

const modules: Record<string, () => Promise<unknown>> = {
  'binding-matrix': () => import('./binding-matrix'),
  compare: () => import('./compare'),
  conditions: () => import('./conditions'),
  directory: () => import('./directory'),
  'dose-curve': () => import('./dose-curve'),
  explorer: () => import('./explorer'),
  glossary: () => import('./glossary'),
  home: () => import('./home'),
  pipeline: () => import('./pipeline'),
  pomc: () => import('./pomc'),
  receptors: () => import('./receptors'),
  selectivity: () => import('./selectivity'),
  therapeutics: () => import('./therapeutics'),
};

// A tool may resize its part of the page after the browser has jumped to the
// address's fragment. Land on it again, unless the reader has moved on or the
// browser restored an earlier position.
let moved = performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type !== 'navigate');
for (const event of ['wheel', 'touchmove', 'keydown']) addEventListener(event, () => { moved = true; }, { once: true, passive: true });

for (const root of document.querySelectorAll<HTMLElement>('[data-module]')) {
  void modules[root.dataset.module!]().then(() => {
    if (!moved) document.querySelector(':target')?.scrollIntoView();
  });
}

for (const details of document.querySelectorAll<HTMLDetailsElement>('[data-module-on-open]')) {
  const load = () => void modules[details.dataset.moduleOnOpen!]();
  // Opened before this ran: by the reader, or by a link to a figure inside.
  if (details.open) load();
  for (const event of ['pointerover', 'focusin', 'toggle']) details.addEventListener(event, load, { once: true });
}
