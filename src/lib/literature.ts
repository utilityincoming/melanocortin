// Shared, dependency-free helpers for the literature store: text folding and
// the alias map used by search, the grade → kind mapping, and the hand-rolled
// BibTeX and CSV writers. Imported by the migration script, the guard, the
// /literature pages and the export endpoints, so there is one implementation.
import type { Grade } from '../data/evidence';

export type ReferenceKind =
  | 'paper' | 'review' | 'label' | 'registry' | 'release' | 'record' | 'model'
  | 'abstract' | 'notice' | 'case' | 'report' | 'sponsor' | 'clinical';

/** A kind is the record's format; the grade is its evidence class. One grade maps to one kind. */
export const KIND_OF_GRADE: Record<Grade, ReferenceKind> = {
  rct: 'paper', controlled: 'paper', observational: 'paper', mechanism: 'paper', uncontrolled: 'paper',
  review: 'review', label: 'label', press: 'release', registry: 'registry', report: 'case',
  abstract: 'abstract', notice: 'notice', news: 'report', sponsor: 'sponsor', clinical: 'clinical',
  database: 'record', model: 'model',
};

export const KIND_LABEL: Record<ReferenceKind, string> = {
  paper: 'Research paper', review: 'Review', label: 'Label or regulatory decision', registry: 'Trial registry',
  release: 'Press release', record: 'Database record', model: 'Model', abstract: 'Conference abstract',
  notice: 'Agency notice', case: 'Case report', report: 'Secondary report', sponsor: 'Sponsor material',
  clinical: 'Clinical investigation',
};

/** Display order for "strongest first". Follows the order grades are defined in evidence.ts. */
export const GRADE_ORDER: Grade[] = [
  'rct', 'controlled', 'observational', 'mechanism', 'review', 'label', 'press', 'registry',
  'uncontrolled', 'report', 'abstract', 'notice', 'news', 'sponsor', 'clinical', 'database', 'model',
];

/** Lowercase, strip diacritics, and reduce punctuation to single spaces. */
export function fold(value: string): string {
  return value
    .replace(/α/gi, 'alpha').replace(/β/gi, 'beta').replace(/γ/gi, 'gamma')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Alias rewrites applied to folded text, longest first. Receptor spellings
 * become `mc4r`; compound names, brand names and codes become the
 * compound id with hyphens removed. Compound aliases come from compounds.ts.
 */
export type Synonym = [pattern: string, replacement: string];

export function buildSynonyms(compounds: { id: string; name: string; alias: string }[]): Synonym[] {
  const pairs: Synonym[] = [
    ['melanocortin ([1-5]) receptors?', 'mc$1r'],
    ['melanocortin receptors? ([1-5])', 'mc$1r'],
    ['mc ?([1-5]) ?r', 'mc$1r'],
    ['(?:alpha )?melanocyte stimulating hormone receptor', 'mc1r'],
    ['msh receptor', 'mc1r'],
    ['mshr', 'mc1r'],
    ['(?:acth|adrenocorticotropic hormone|corticotropin) receptor', 'mc2r'],
  ];
  const compoundPairs: Synonym[] = [];
  for (const c of compounds) {
    const token = c.id.replace(/-/g, '');
    // "ACTH" names the hormone, not the repository corticotropin product.
    const names = [c.name, c.id, ...c.alias.split('·')].map((n) => fold(n)).filter((n) => n && n !== 'acth');
    for (const name of new Set(names)) {
      if (name !== token) compoundPairs.push([name.replace(/ /g, ' ?'), token]);
    }
  }
  compoundPairs.sort((a, b) => b[0].length - a[0].length);
  return [...pairs, ...compoundPairs];
}

export function canonicalize(text: string, synonyms: Synonym[]): string {
  let out = ' ' + fold(text) + ' ';
  for (const [pattern, replacement] of synonyms) {
    out = out.replace(new RegExp(' ' + pattern + ' ', 'g'), ' ' + replacement + ' ');
    // A second pass catches adjacent matches that shared a separating space.
    out = out.replace(new RegExp(' ' + pattern + ' ', 'g'), ' ' + replacement + ' ');
  }
  return out.replace(/\s+/g, ' ').trim();
}

// ---- export formats ----------------------------------------------------

export interface ExportRow {
  key: string;
  authors: string[];
  title: string;
  source: string;
  year: number;
  volume?: string;
  pages?: string;
  pmid?: string;
  doi?: string;
  pmcid?: string;
  url: string;
  grade: Grade;
  kind: ReferenceKind;
  receptors?: string[];
  compounds?: string[];
  indications?: string[];
  verified: string;
  unresolved?: string;
}

export const bibEscape = (value: string) =>
  value.replace(/[\\{}&%$#_^~]/g, (c) =>
    c === '\\' ? '\\textbackslash{}' : c === '^' ? '\\^{}' : c === '~' ? '\\~{}' : '\\' + c);

/** Store names are "Surname INITIALS". A leading all-caps token such as "US FDA" is an organization. */
export const isPerson = (name: string) =>
  /^[\p{Lu}][\p{L}'’ -]*\s[\p{Lu}]{1,4}$/u.test(name) &&
  !name.split(/\s+/).slice(0, -1).some((part) => part.length >= 2 && part === part.toLocaleUpperCase());

/** One BibTeX entry. Organizations are braced so they are not split into names. */
export function toBibtex(row: ExportRow, recordUrl: string): string {
  const chapter = row.key.startsWith('src-nbk');
  const article = !chapter && ['paper', 'review', 'clinical', 'case'].includes(row.kind) && (row.pmid || row.doi || row.volume);
  const authors = row.authors.map((a) =>
    /^et al\.?$/i.test(a) ? 'others' : isPerson(a) ? bibEscape(a.replace(/ (\p{Lu}+)$/u, ', $1')) : '{' + bibEscape(a) + '}');
  const volume = row.volume?.match(/^([^()]+)(?:\(([^)]+)\))?$/);
  const fields: [string, string | undefined][] = [
    ['author', authors.length ? authors.join(' and ') : undefined],
    ['title', '{' + bibEscape(row.title.replace(/\.$/, '')) + '}'],
    [chapter ? 'booktitle' : article ? 'journal' : 'howpublished', chapter ? 'StatPearls' : bibEscape(row.source)],
    ['publisher', chapter ? 'StatPearls Publishing' : undefined],
    ['year', String(row.year)],
    ['volume', volume?.[1] && bibEscape(volume[1].trim())],
    ['number', volume?.[2] && bibEscape(volume[2])],
    ['pages', row.pages && bibEscape(row.pages.replace(/[–—]/g, '--'))],
    ['doi', row.doi && bibEscape(row.doi)],
    ['pmid', row.pmid],
    ['pmcid', row.pmcid],
    ['url', row.url],
    ['note', bibEscape(['Evidence grade: ' + row.grade, row.unresolved && 'Unresolved: ' + row.unresolved, 'Record: ' + recordUrl].filter(Boolean).join('. '))],
  ];
  return '@' + (chapter ? 'incollection' : article ? 'article' : 'misc') + '{' + row.key + ',\n' +
    fields.filter(([, v]) => v).map(([k, v]) => '  ' + k + ' = {' + v + '}').join(',\n') + '\n}\n';
}

export const CSV_COLUMNS = [
  'key', 'title', 'authors', 'source', 'year', 'volume', 'pages', 'pmid', 'doi', 'pmcid', 'url',
  'grade', 'kind', 'receptors', 'compounds', 'indications', 'cited_by', 'cited_on', 'unresolved', 'verified', 'record',
] as const;

/** RFC 4180 field. Leading formula characters are neutralised for spreadsheet safety. */
export function csvField(value: string | number | undefined): string {
  let text = value === undefined ? '' : String(value);
  if (/^[=+@\t\r]/.test(text)) text = "'" + text;
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function toCsv(rows: { row: ExportRow; citedOn: string[]; recordUrl: string }[]): string {
  const lines = [CSV_COLUMNS.join(',')];
  for (const { row, citedOn, recordUrl } of rows) {
    lines.push([
      row.key, row.title, row.authors.join('; '), row.source, row.year, row.volume, row.pages,
      row.pmid, row.doi, row.pmcid, row.url, row.grade, row.kind,
      (row.receptors ?? []).join('; '), (row.compounds ?? []).join('; '), (row.indications ?? []).join('; '),
      citedOn.length, citedOn.join('; '), row.unresolved, row.verified, recordUrl,
    ].map(csvField).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
