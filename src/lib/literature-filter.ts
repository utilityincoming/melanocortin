// Filtering and ordering for the literature explorer, shared by the server-
// rendered pages (/literature, letters, saved views, exports) and the guard.
// The inline enhancement on /literature applies the same rules in the browser.
import type { ReferenceRecord, EvidenceGrade, CompoundId, ConditionId, ReceptorId } from '../data/references';
import type { ReferenceKind } from './literature';
import { GRADE_ORDER, buildSynonyms, canonicalize } from './literature';
import { compounds } from '../data/compounds';
import { trialDisclosure } from './trial-disclosures';
import { pathwaysFor, type PathwayId } from '../data/pathway-collections';
import { inLigandCollection, ligandsFor, type LigandCollection } from '../data/ligand-collections';
import { views } from '../data/views';

export interface LiteratureFilter {
  q?: string;
  receptor?: ReceptorId;
  pathway?: PathwayId;
  ligand?: LigandCollection;
  compound?: CompoundId;
  indication?: ConditionId;
  grade?: EvidenceGrade;
  kind?: ReferenceKind;
  from?: number;
  to?: number;
}
export const VIEW_FILTER_KEYS = ['q', 'pathway', 'ligand', 'receptor', 'compound', 'indication', 'grade', 'kind', 'from', 'to'];

export const synonyms = buildSynonyms(compounds);

export function identifiers(r: ReferenceRecord): string {
  return [r.pmid && 'PMID ' + r.pmid, r.pmcid, r.doi && 'DOI ' + r.doi,
    r.url.match(/NCT\d{8}|ACTRN\d{14}/i)?.[0], ...(trialDisclosure(r.key)?.registrations.map(t => t.id) ?? [])].filter(Boolean).join(' · ');
}

/** The folded, alias-normalised text a query is matched against. */
export function haystack(r: ReferenceRecord): string {
  return canonicalize([r.title, identifiers(r), r.authors.join(' '), r.source, ...(r.receptors ?? []), ...(r.compounds ?? []), ...ligandsFor(r), ...pathwaysFor(r)].join(' '), synonyms);
}

export function matchesView(r: ReferenceRecord, f: LiteratureFilter): boolean {
  if (f.pathway && !pathwaysFor(r).includes(f.pathway)) return false;
  if (f.ligand && !inLigandCollection(r, f.ligand)) return false;
  if (f.receptor && !r.receptors?.includes(f.receptor)) return false;
  if (f.compound && !r.compounds?.includes(f.compound)) return false;
  if (f.indication && !r.indications?.includes(f.indication)) return false;
  if (f.grade && r.grade !== f.grade) return false;
  if (f.kind && r.kind !== f.kind) return false;
  if (f.from && r.year < f.from) return false;
  if (f.to && r.year > f.to) return false;
  if (f.q) {
    const text = haystack(r);
    if (!canonicalize(f.q, synonyms).split(' ').every((token) => text.includes(token))) return false;
  }
  return true;
}

/** Grade strength first, then newest, then title. */
export function byStrength(a: ReferenceRecord, b: ReferenceRecord): number {
  return GRADE_ORDER.indexOf(a.grade) - GRADE_ORDER.indexOf(b.grade) || b.year - a.year || a.title.localeCompare(b.title);
}

/** Index letter: the first author's (or organisation's) initial, A–Z. */
export function letterOf(r: ReferenceRecord): string {
  const initial = r.authors[0].normalize('NFD').replace(/\p{M}/gu, '').match(/[A-Za-z]/)?.[0];
  return (initial ?? 'z').toLowerCase();
}

export { views };
