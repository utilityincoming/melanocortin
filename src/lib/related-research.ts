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

// Editorial suggestions for studies missed by the score alone. They still
// need a shared topic or bibliography and pass the URL and title exclusions.
export const readingPairs = new Map([
  ['src-pmc6819021', 'doi-jwh-2021-0191-4e3a7d'],
  ['pmid-22335602', 'pmid-12007532'],
  ['pmid-20445093', 'pmid-15963436'],
  ['pmid-11833005', 'pmid-18488028'],
  ['pmid-16763547', 'pmid-19380666'],
  ['pmid-19224885', 'pmid-21564053'],
  ['src-pmc7511443', 'pmid-21602033'],
  ['pmid-25600267', 'pmid-22592759'],
  ['pmid-34464955', 'pmid-23121206'],
  ['pmid-21564053', 'pmid-24355990'],
  ['pmid-8094489', 'pmid-26760044'],
  ['src-efficacy-safety-biased-melanocortin-receptor-agonist-2023', 'pmid-27156434'],
  ['pmid-33961029', 'pmid-28576284'],
  ['pmid-28266027', 'pmid-31953620'],
  ['pmid-15731586', 'pmid-38929804'],
  ['pmid-37524700', 'pmid-40157361'],
  ['pmid-26548800', 'pmid-6119494'],
  ['pmid-10896812', 'pmid-675247'],
  ['doi-s00109-010-0651-0-45d65a', 'pmid-7878059'],
  ['pmid-11874690', 'pmid-7078651'],
  ['pmid-8754753', 'pmid-3286233'],
  ['pmid-17077189', 'src-pmc8590079'],
  ['pmid-23121206', 'pmid-23648958'],
  ['pmid-23648958', 'pmid-33460908'],
  ['pmid-19329486', 'pmid-8612546'],
  ['src-mc3r-links-nutritional-state-childhood-growth-2021', 'src-co-occurrence-two-partially-inactivating-polymorphisms-2005'],
  ['pmid-38828955', 'src-fda-approves-new-treatment-congenital-adrenal-2024'],
  ['pmid-12851303', 'src-fda-approves-new-treatment-hypoactive-sexual-2019'],
  ['src-pmc11893075', 'src-melanocortin-4-receptor-pathway-dysfunction-obesity-2018'],
  ['src-pmc2697107', 'src-pmc3369510'],
  ['pmid-15654338', 'src-pmc5292628'],
  ['src-pmc8841301', 'src-pmc5437201'],
  ['pmid-16988713', 'src-pmc5549921'],
  ['pmid-11286624', 'src-pmc7511443'],
  ['src-pmc10083914', 'src-tanning-pills-canthaxanthin-is-not-approved-2024'],
]);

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
  const distinct = matches.filter(({ record }) => {
    const title = fold(record.title);
    if (seen.has(title)) return false;
    seen.add(title);
    return true;
  });
  const selected = distinct.slice(0, 3);
  const pick = distinct.find(item => item.record.key === readingPairs.get(key));
  if (pick && !selected.includes(pick)) {
    // Keep the existing third link to the less frequently cited trial.
    selected[key === 'src-pmc8841301' ? 1 : 2] = pick;
  }
  return selected;
}
