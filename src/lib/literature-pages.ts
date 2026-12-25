// Display helpers for the /literature pages and exports: names and links for
// tag chips, citing-page titles, unique page titles, and export rows.
import { references, type ReferenceRecord } from '../data/references';
import { cited, citedBy } from '../data/citations';
import { compounds } from '../data/compounds';
import { CONDITIONS } from '../data/conditions';
import { receptors } from '../data/receptors';
import { PAGES } from '../data/related';
import { evidence } from '../data/evidence';
import { KIND_LABEL, isPerson, toBibtex, toCsv, type ExportRow } from './literature';
import { byStrength } from './literature-filter';

export const SITE = 'https://melanocortin.com';
export const recordPath = (key: string) => '/literature/' + key;
export const recordUrl = (key: string) => SITE + recordPath(key);
export const sortedRecords = () => [...references].sort(byStrength);

export const receptorChip = (id: string) => {
  const r = receptors.find((x) => x.id === id)!;
  return { label: r.id, title: r.name, href: '/receptors/' + r.slug };
};
export const compoundChip = (id: string) => {
  const c = compounds.find((x) => x.id === id)!;
  return { label: c.name, title: c.alias || c.name, href: c.href };
};
export const conditionChip = (id: string) => {
  const c = CONDITIONS.find((x) => x.href === '/' + id)!;
  return { label: c.name, title: c.name, href: c.href };
};
export const gradeName = (r: ReferenceRecord) => evidence[r.grade][0];
export const kindName = (r: ReferenceRecord) => KIND_LABEL[r.kind];

/** A citing page's reader-facing title. */
export function pageTitle(path: string): string {
  return PAGES[path.slice(1)]?.title ?? path;
}

/** Each citation of a record: the citing page and the reference number there. */
export function citationsOf(key: string) {
  return (citedBy.get(key) ?? []).map((path) => ({
    path,
    title: pageTitle(path),
    n: cited[path].findIndex((c) => c.key === key) + 1,
  }));
}

const trim = (title: string) => title.replace(/[.\s]+$/, '');
/** Short, unique <title> per record. */
export const recordTitles: Map<string, string> = (() => {
  const short = (r: ReferenceRecord) => {
    const t = trim(r.title);
    return (t.length > 52 ? t.slice(0, 50).replace(/\s+\S*$/, '') + '…' : t) + ` (${r.year})`;
  };
  const counts = new Map<string, number>();
  for (const r of references) counts.set(short(r), (counts.get(short(r)) ?? 0) + 1);
  return new Map(references.map((r) => [r.key, counts.get(short(r))! > 1 ? short(r) + ' · ' + KIND_LABEL[r.kind] : short(r)]));
})();

export const exportRow = (r: ReferenceRecord): ExportRow => r;
export const plainCitation = (r: ReferenceRecord) => {
  const authors = r.authors.length > 3 && !r.authors.includes('et al.') ? r.authors.slice(0, 3).join(', ') + ', et al.' : r.authors.join(', ');
  const where = [r.source, r.year + (r.volume ? ';' + r.volume : '') + (r.pages ? ':' + r.pages : '')].join('. ');
  const ids = [r.doi && 'doi:' + r.doi, r.pmid && 'PMID: ' + r.pmid, r.pmcid && r.pmcid].filter(Boolean).join('. ');
  return `${authors.replace(/\.$/, '')}. ${trim(r.title)}. ${where}.${ids ? ' ' + ids + '.' : ''} ${r.url}`;
};
export const bibtexOf = (r: ReferenceRecord) => toBibtex(r, recordUrl(r.key));

/** Named authors for JSON-LD. "et al." is a citation convention, not a person. */
export function schemaAuthors(authors: string[]) {
  return authors
    .filter((a) => a !== 'et al.')
    .slice(0, 12)
    .map((name) => ({ '@type': isPerson(name) ? 'Person' as const : 'Organization' as const, name }));
}

export function bibtexFile(records: ReferenceRecord[], title: string): string {
  return `% ${title}\n% melanocortin.com literature export. Content CC BY 4.0. Generated at build.\n% ${records.length} records. Record pages: ${SITE}/literature\n\n` +
    records.map(bibtexOf).join('\n');
}
export function csvFile(records: ReferenceRecord[]): string {
  return toCsv(records.map((r) => ({ row: r, citedOn: (citedBy.get(r.key) ?? []).map((p) => SITE + p), recordUrl: recordUrl(r.key) })));
}
