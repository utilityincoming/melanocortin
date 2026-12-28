// Static reading suggestions. A shared site bibliography or an explicit tag
// is required. Title words can refine the order but never create a link.
import { references, type ReferenceRecord } from '../data/references';
import { citedBy, citations } from '../data/citations';
import { landmarks } from '../data/landmarks.mjs';
import { fold } from './literature';
import { byStrength } from './literature-filter';
import { compoundChip, conditionChip, pageTitle } from './literature-pages';

const terms = new Map<string, Set<string>>();
const frequency = new Map<string, number>();
for (const r of references) {
  const words = new Set(fold(r.title).split(' ').filter(w => w.length >= 4));
  terms.set(r.key, words);
  for (const w of words) frequency.set(w, (frequency.get(w) ?? 0) + 1);
}

function shared(a: readonly string[] = [], b: readonly string[] = []) {
  return a.filter(id => b.includes(id));
}

function match(a: ReferenceRecord, b: ReferenceRecord) {
  const compounds = shared(a.compounds, b.compounds);
  const conditions = shared(a.indications, b.indications);
  const receptors = shared(a.receptors, b.receptors);
  const pages = shared(citedBy.get(a.key), citedBy.get(b.key))
    .sort((x, y) => citations[x].length - citations[y].length);
  if (!compounds.length && !conditions.length && !receptors.length && !pages.length) return;

  // Favor specific topic matches and short bibliographies. A broad review
  // covering all five receptors is less specific than a single-receptor study.
  const specificity = Math.max(a.receptors?.length ?? 0, b.receptors?.length ?? 0, 1);
  const breadth = Math.sqrt(Math.max(1, specificity / 2));
  let score = (compounds.length ? 5 : 0) + (conditions.length ? 5 : 0)
    + 3 * receptors.length / specificity;
  for (const path of pages) score += 8 / Math.sqrt(citations[path].length);
  score /= breadth;
  let overlap = 0;
  for (const word of terms.get(a.key)!) {
    if (terms.get(b.key)!.has(word)) overlap += 1 / Math.sqrt(frequency.get(word)!);
  }
  score += Math.min(4, overlap * 2);
  if (['paper', 'review'].includes(b.kind)) score += 2;
  if (['release', 'sponsor', 'report'].includes(b.kind)) score -= 2;

  const topics = [
    ...compounds.map(id => compoundChip(id).label),
    ...conditions.map(id => conditionChip(id).label),
    ...receptors,
  ];
  const reason = topics.length && (!pages.length || specificity <= 2)
    ? 'Shared library tag · ' + topics[0]
    : 'Also cited in “' + pageTitle(pages[0]) + '”';
  return { record: b, reason, score };
}

export function relatedResearch(key: string) {
  const source = references.find(r => r.key === key);
  if (!source) return [];
  const next = landmarks.get(key)?.next;
  const seen = new Set([fold(source.title)]);
  const matches = [];
  for (const r of references) {
    if (r.key === key || r.key === next || r.url === source.url) continue;
    const candidate = match(source, r);
    if (candidate) matches.push(candidate);
  }
  matches.sort((a, b) => b.score - a.score || byStrength(a.record, b.record)
    || a.record.key.localeCompare(b.record.key));
  return matches.filter(({ record }) => {
    const title = fold(record.title);
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  }).slice(0, 3);
}
