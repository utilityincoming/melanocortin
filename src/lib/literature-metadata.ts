import type { ReferenceRecord } from '../data/references';
import { evidence } from '../data/evidence';
import { KIND_LABEL } from './literature';

// Describe the cited work separately from the site's article about it.
const types = {
  paper: 'ScholarlyArticle', review: 'ScholarlyArticle', case: 'ScholarlyArticle',
  clinical: 'ScholarlyArticle', abstract: 'CreativeWork', label: 'DigitalDocument',
  registry: 'WebPage', release: 'CreativeWork', notice: 'WebPage', report: 'WebPage',
  sponsor: 'CreativeWork', record: 'WebPage', model: 'CreativeWork',
} satisfies Record<ReferenceRecord['kind'], string>;

const trialSubjects: Record<string, string> = {
  NCT07989774: 'BEACON bivamelagon trial',
  NCT06046443: 'SIGNAL LB54640 trial',
  NCT07144163: 'CALM-CAH atumelnant trial',
  NCT05907291: 'TouCAHn CRN04894 trial',
  NCT06041841: 'ROUTE LB54640 trial',
  NCT07086664: 'PF-07258669 trial in older adults',
  NCT04440592: 'MT-7117 in systemic sclerosis',
  NCT04402489: 'MT-7117 in EPP and XLP',
  NCT05201170: 'PL9643 dry eye trial',
  ACTRN12626000541303: '710GO first-in-human trial',
};

// Put the study or medicine before generic conference and announcement wording.
const subjects: Record<string, string> = {
  'src-study-design-phase-3-randomized-double-2026': 'CALM-CAH atumelnant trial design',
  'src-efficacy-safety-biased-melanocortin-receptor-agonist-2023': 'EXPAND resomelagon trial in rheumatoid arthritis',
  'src-once-daily-oral-atumelnant-crn04894-induces-2025': 'Atumelnant phase 2 interim results in CAH',
  'src-new-england-journal-medicine-publication-phase-2026': 'Publication of TRANSCEND setmelanotide results',
  'src-fda-approves-first-treatment-weight-management-2020': 'Setmelanotide approval for genetic obesity',
  'src-fda-approves-new-treatment-congenital-adrenal-2024': 'Crinecerfont approval for adrenal hyperplasia',
  'src-fda-approves-new-treatment-hypoactive-sexual-2019': 'Bremelanotide approval for HSDD',
  'src-acthar-repository-corticotropin-injection-prescribing-information-2024': 'Acthar (repository corticotropin)',
  'src-scenesse-afamelanotide-implant-prescribing-information-2019': 'Scenesse (afamelanotide implant)',
  'src-vyleesi-bremelanotide-injection-prescribing-information-2019': 'Vyleesi (bremelanotide injection)',
};

function shorten(text: string, limit: number) {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit).replace(/\s+\S*$/, '').replace(/[.,:; (–—-]+$/, '');
  const balanced = cut.lastIndexOf('(') > cut.lastIndexOf(')') ? cut.slice(0, cut.lastIndexOf('(')).trim() : cut;
  return (balanced || text.slice(0, limit - 1)).slice(0, limit - 1) + '…';
}

export function literatureMetadata(r: ReferenceRecord) {
  const chapter = r.key.startsWith('src-nbk');
  const type = chapter ? 'Chapter' : types[r.kind];
  const journal = type === 'ScholarlyArticle';
  const nct = r.kind === 'registry' ? r.url.match(/NCT\d{8}|ACTRN\d{14}/)?.[0] : undefined;
  const genre = chapter ? 'Book chapter' : r.kind === 'paper' ? evidence[r.grade][1] : KIND_LABEL[r.kind];
  const label = r.kind === 'label' ? (r.source.includes('NDA 213793') ? 'FDA approval letter' :
    r.title.includes('EPAR') ? 'EMA assessment' : 'Prescribing information') : genre;
  const subject = r.title.replace(/[.\s]+$/, '').replace(/^EP36 - ECE_3906 - /, '');
  const tag = nct ?? (r.grade === 'rct' ? 'RCT' : r.grade === 'mechanism' ? 'Mechanism' :
    r.grade === 'observational' ? 'Observational' : label);
  const suffix = ` · ${tag} (${r.year})`;
  const title = shorten((nct && trialSubjects[nct]) || subjects[r.key] || subject, 76 - suffix.length) + suffix;

  const origin = chapter ? 'NCBI Bookshelf' : journal ? r.source.split('. ')[0] :
    nct ? (nct.startsWith('ACTRN') ? 'ANZCTR' : 'ClinicalTrials.gov') : r.authors[0].split(', et al.')[0];
  const prefix = `${label} · ${shorten(origin, 36)} · ${r.year} — `;
  const id = nct ?? (r.pmid ? 'PMID ' + r.pmid : r.doi ? 'DOI ' + r.doi : '');
  const tail = id && id.length <= 34 ? ' · ' + id : '';
  const summary = subjects[r.key] ?? subject;
  const description = prefix + shorten(summary.replace(/\s*\((?:NCT\d{8}|ACTRN\d{14})\)/, ''), 160 - prefix.length - tail.length) + tail;
  return { type, genre, journal, nct, title, description };
}
