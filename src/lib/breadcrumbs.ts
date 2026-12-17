// Breadcrumb trail for a page, shared by the JSON-LD BreadcrumbList
// (BaseLayout) and the visible trail (PageLayout).
//
// Most content URLs are flat (/setmelanotide, /cachexia), so the trail cannot
// be read off the path. Instead each page is placed under the hub that governs
// it, using the grouping in siteindex.ts, and every crumb is labeled with the
// page's canonical title from related.ts. Only pages that actually exist are
// emitted as crumbs (no /selectivity/receptor step, which has no page).
import { PAGES } from '../data/related';
import { SITE_INDEX } from '../data/siteindex';

export interface Crumb {
  name: string;
  href: string;
}

// Section title in siteindex.ts → hub page slug the section hangs from.
const SECTION_HUB: Record<string, string | undefined> = {
  'The system': 'system',
  'The receptors': 'receptors',
  'The peptides': 'pomc',
  'The drugs': 'therapeutics',
  'Conditions & questions': 'conditions',
  'Data & tools': undefined,
  About: undefined,
};

// Short crumb labels where the canonical card title is a full phrase.
const SHORT: Record<string, string> = {
  system: 'The melanocortin system',
  receptors: 'Receptors',
  pomc: 'POMC',
  therapeutics: 'Therapeutics',
  conditions: 'Conditions',
  selectivity: 'Selectivity visualizer',
  literature: 'Literature',
};

// Built lazily: data modules can still be initialising when this file loads
// (bundler chunk order), so don't touch SITE_INDEX at import time.
let hubCache: Record<string, string> | undefined;
function hubOf(slug: string): string | undefined {
  if (!hubCache) {
    hubCache = {};
    for (const section of SITE_INDEX) {
      const hub = SECTION_HUB[section.title];
      if (!hub) continue;
      for (const p of section.pages) {
        const s = p.href.replace(/^\//, '');
        if (s !== hub) hubCache[s] = hub;
      }
    }
  }
  return hubCache[slug];
}

const label = (slug: string) => SHORT[slug] ?? PAGES[slug]?.title ?? slug;

/** Short name for a page not in PAGES: the part of its title before ':' or ' — '. */
const fromTitle = (title: string) => title.split(/:\s| — /)[0].trim();

export function breadcrumbs(pathname: string, pageTitle: string): Crumb[] {
  const slug = pathname.replace(/^\/+|\/+$/g, '');
  const trail: Crumb[] = [{ name: 'Home', href: '/' }];
  if (!slug) return trail;

  if (slug.startsWith('selectivity/')) {
    trail.push({ name: label('selectivity'), href: '/selectivity' });
    trail.push({ name: fromTitle(pageTitle), href: `/${slug}` });
    return trail;
  }

  // Literature records, letters and saved views hang from the explorer.
  if (slug.startsWith('literature/')) {
    trail.push({ name: label('literature'), href: '/literature' });
    trail.push({ name: fromTitle(pageTitle), href: `/${slug}` });
    return trail;
  }

  let hub = hubOf(slug);
  if (slug.startsWith('receptors/')) hub = 'receptors';
  if (hub) trail.push({ name: label(hub), href: `/${hub}` });
  trail.push({ name: fromTitle(PAGES[slug] ? label(slug) : pageTitle), href: `/${slug}` });
  return trail;
}
