// The one script every page loads. It carries the site-wide behaviour. Each
// tool is a single further file, helpers included (toolBundles in
// astro.config.mjs), so no page requests more than two.
//
// A tool's root element names its module in `data-module`. It is imported only
// on pages that have it, and a build step preloads it there (see
// src/integrations/tool-preload.mjs). `data-module-on-open` waits until the
// reader reaches for that <details>, or comes near it once it is open.
import './nav';
import './theme';
import './citations';
import './reading-nav';
import './faq';
import './evidence-tip';

const modules: Record<string, () => Promise<unknown>> = {
  'binding-matrix': () => import('./binding-matrix'),
  compare: () => import('./compare'),
  'cross-receptor': () => import('./cross-receptor'),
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
  structures: () => import('./structures'),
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

const loadCollection = (details: Element) => void modules[(details as HTMLElement).dataset.moduleOnOpen!]();
const near = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    near.unobserve(target);
    loadCollection(target);
  }
}, { rootMargin: '20%' });

for (const details of document.querySelectorAll<HTMLDetailsElement>('[data-module-on-open]')) {
  // Wide screens have room to show the first collection from the start. Leave it
  // closed if it is already in view, where opening it would move the page.
  const { top, bottom } = details.getBoundingClientRect();
  if (details.dataset.openAt && matchMedia(details.dataset.openAt).matches && (top >= innerHeight || bottom <= 0)) {
    details.open = true;
    if (!moved) document.querySelector(':target')?.scrollIntoView();
  }
  for (const event of ['pointerover', 'focusin']) details.addEventListener(event, () => loadCollection(details), { once: true });
  // Opened here, or by a link to a figure inside: wait until it is near.
  const watch = () => near.observe(details);
  if (details.open) watch();
  details.addEventListener('toggle', watch, { once: true });
}
