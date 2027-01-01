import { buildLigands, buildReceptors } from './selectivity';
// The full site index: every public page, grouped for readers and crawlers.
// Rendered on the homepage and on /directory, which the footer of every page
// links to. Titles and blurbs come from PAGES in related.ts, so there is
// one place to edit copy; this file only decides grouping and order.
//
// Why this exists: Search Console showed most pages "Discovered – currently
// not indexed" and a dozen "unknown to Google" despite a clean sitemap. The
// homepage linked to 13 pages and several pages had 1–3 internal inbound links.
// The index keeps every page within two clicks of every other page
// (footer → /directory → page) without repeating it in every footer.

import { PAGES, type PageMeta } from './related';

export interface IndexSection {
  title: string;
  pages: PageMeta[];
}

const pick = (...slugs: string[]): PageMeta[] =>
  slugs.map((s) => {
    const p = PAGES[s];
    if (!p) throw new Error(`siteindex: unknown page slug "${s}"`);
    return p;
  });

export const SITE_INDEX: IndexSection[] = [
  {
    title: 'The system',
    pages: pick('system', 'pomc', 'why-melanocortins', 'glp1-and-melanocortin', 'biased-agonism', 'genetics', 'inflammation', 'effects', 'structures'),
  },
  {
    title: 'The receptors',
    pages: pick(
      'receptors',
      'receptors/mc1r',
      'receptors/mc2r',
      'receptors/mc3r',
      'receptors/mc4r',
      'receptors/mc5r',
    ),
  },
  {
    title: 'The peptides',
    pages: pick('alpha-msh', 'beta-msh', 'gamma-msh', 'acth', 'agrp', 'asip'),
  },
  {
    title: 'The drugs',
    pages: pick(
      'therapeutics',
      'melanocortin-agonists',
      'melanocortin-antagonists',
      'setmelanotide',
      'afamelanotide',
      'bremelanotide',
      'melanotan',
      'topical-tanning',
      'pt-141-vs-melanotan',
      'dersimelagon',
      'bivamelagon',
      'resomelagon',
      'pl-8177',
      'pl-9643',
      'tcmcb07',
      'shu9119',
      'pf-07258669',
      'atumelnant',
      '710go',
      'pipeline',
    ),
  },
  {
    title: 'Conditions & questions',
    pages: pick(
      'conditions',
      'hypothalamic-obesity',
      'pomc-deficiency',
      'bardet-biedl',
      'cachexia',
      'epp',
      'x-linked-protoporphyria',
      'vitiligo',
      'addisons-disease',
      'familial-glucocorticoid-deficiency',
      'congenital-adrenal-hyperplasia',
      'cushings-disease',
      'sarcoidosis',
      'multiple-sclerosis-relapse',
      'infantile-spasms',
      'mc3r-physiology',
      'dry-eye-disease',
      'ulcerative-colitis',
      'systemic-sclerosis',
      'membranous-nephropathy',
      'rheumatoid-arthritis',
      'glp1-appetite',
      'sexual-function',
      'mc1r-pain',
      'red-hair-mc1r',
      'oral-peptides',
      'mc1r-selectivity',
      'receptor-antibodies',
    ),
  },
  {
    title: 'Data & tools',
    pages: pick('research', 'illustrations', 'compare', 'binding-matrix', 'selectivity', 'selectivity/structures', 'explorer', 'literature', 'literature/trials', 'literature/timeline', 'literature/evidence-gaps', 'literature/negative-trials', 'dose-curve', 'glossary'),
  },
  {
    title: 'About',
    pages: pick('about', 'methodology', 'corrections', 'fearfully-and-wonderfully-made', 'the-last-sunburn'),
  },
];

// Keep the original sections for breadcrumb ancestry. Divide the longer
// directory lists by the question each group answers.
const questionGroups: Record<string, [string, string[]]> = {
  'The drugs': ['Which compounds are under investigation?', [
    'dersimelagon', 'bivamelagon', 'resomelagon', 'pl-8177', 'pl-9643',
    'tcmcb07', 'pf-07258669', 'atumelnant', '710go', 'pipeline',
  ]],
  'Conditions & questions': ['How do appetite and adrenal signals change?', [
    'hypothalamic-obesity', 'pomc-deficiency', 'bardet-biedl', 'cachexia',
    'addisons-disease', 'familial-glucocorticoid-deficiency', 'congenital-adrenal-hyperplasia',
    'cushings-disease', 'glp1-appetite', 'mc3r-physiology',
  ]],
};

export const siteGroups = () => [...SITE_INDEX.flatMap(section => {
  const group = questionGroups[section.title];
  if (!group) return [section];
  const [title, slugs] = group;
  const selected = new Set(slugs.map(slug => PAGES[slug].href));
  return [{ ...section, pages: section.pages.filter(p => !selected.has(p.href)) },
    { title, pages: section.pages.filter(p => selected.has(p.href)) }];
}),
  { title: 'Compound selectivity', pages: buildLigands().map(l => ({ href: '/selectivity/' + l.id, title: l.name, blurb: 'Receptor selectivity' })) },
  { title: 'Receptor selectivity', pages: buildReceptors().map(r => ({ href: '/selectivity/receptor/' + r.rid.toLowerCase(), title: r.rid, blurb: 'Compound selectivity' })) }
];
