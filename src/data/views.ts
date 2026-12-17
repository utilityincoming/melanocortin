// Saved views of the literature explorer: a named, citable filter. Each view
// gets an indexed page at /literature/view/<slug> and its own CSV and BibTeX
// exports. check-references fails on an empty view or an unknown filter key.
import type { LiteratureFilter } from '../lib/literature-filter';

export interface SavedView {
  slug: string;
  title: string;
  filter: LiteratureFilter;
  description: string;
  /** YYYY-MM-DD the view was defined. */
  created: string;
}

export const views: SavedView[] = [
  {
    slug: 'randomized-trials',
    title: 'Randomized controlled trials',
    filter: { grade: 'rct' },
    description: 'Every cited record graded as a randomized controlled trial, newest first.',
    created: '2026-12-17',
  },
  {
    slug: 'mc4r',
    title: 'MC4R evidence',
    filter: { receptor: 'MC4R' },
    description: 'Records cited on the MC4R page or naming MC4R in their title, strongest evidence class first.',
    created: '2026-12-17',
  },
  {
    slug: 'setmelanotide',
    title: 'Setmelanotide sources',
    filter: { compound: 'setmelanotide' },
    description: 'Trials, labels, releases and studies cited for setmelanotide.',
    created: '2026-12-17',
  },
  {
    slug: 'labels-and-agency-notices',
    title: 'Labels and agency notices',
    filter: { kind: 'label' },
    description: 'Prescribing information, approval letters and regulatory decisions cited on this site.',
    created: '2026-12-17',
  },
];
