import { reportingNotes } from './trial-reporting';
import { register } from './pipeline-register';
import { cited } from './citations';
import disclosures from './trial-disclosures.json' with { type: 'json' };
import registrations from './trial-registrations.json' with { type: 'json' };
import { trialDisclosure } from '../lib/trial-disclosures';

// Match by the intervention and population studied. A paper can carry tags
// for other drugs discussed on its citing pages.
const topics: Record<string, [drug: string, population: string, program?: string]> = {
  'pmid-25230094': ['Afamelanotide', 'Vitiligo', 'afamelanotide-vitiligo'],
  'pmid-26132941': ['Afamelanotide', 'Erythropoietic protoporphyria (EPP)', 'afamelanotide'],
  'pmid-33137293': ['Setmelanotide', 'Genetic obesity', 'setmelanotide'],
  'pmid-36356613': ['Setmelanotide', 'Syndromic obesity', 'setmelanotide'],
  'pmid-42418774': ['Setmelanotide', 'Acquired hypothalamic obesity', 'setmelanotide'],
  'pmid-37043653': ['Dersimelagon', 'Erythropoietic or X-linked protoporphyria (EPP, XLP)', 'dersimelagon'],
  'pmid-37060458': ['Dersimelagon', 'Healthy volunteers'],
  'pmid-37677000': ['PL-9643', 'Dry eye', 'pl-9643'],
  'pmid-38828955': ['Crinecerfont', 'Congenital adrenal hyperplasia (CAH)'],
  'src-pmc10113127': ['Repository corticotropin', 'Sarcoidosis', 'repository-corticotropin'],
  'src-pmc5437201': ['Repository corticotropin', 'Sarcoidosis', 'repository-corticotropin'],
  'src-pmc6819021': ['Bremelanotide', 'Hypoactive sexual desire disorder (HSDD)', 'bremelanotide'],
  'src-pmc8841301': ['Repository corticotropin', 'Multiple sclerosis (MS)', 'repository-corticotropin'],
  'src-nct04402489': ['Dersimelagon', 'Erythropoietic or X-linked protoporphyria (EPP, XLP)', 'dersimelagon'],
  'src-nct04440592': ['Dersimelagon', 'Diffuse cutaneous systemic sclerosis', 'dersimelagon-immunology'],
  'src-nct05201170': ['PL-9643', 'Dry eye', 'pl-9643'],
  'src-nct05907291': ['Atumelnant', 'Congenital adrenal hyperplasia (CAH)', 'atumelnant-crn04894'],
  'src-nct07144163': ['Atumelnant', 'Congenital adrenal hyperplasia (CAH)', 'atumelnant-crn04894'],
  'src-nct06041841': ['Bivamelagon', 'Genetic obesity', 'bivamelagon-lb54640'],
  'src-nct06046443': ['Bivamelagon', 'Acquired hypothalamic obesity', 'bivamelagon-lb54640'],
  'src-nct07989774': ['Bivamelagon', 'Acquired hypothalamic obesity', 'bivamelagon-lb54640'],
  'src-nct07086664': ['PF-07258669', 'Appetite loss', 'pf-07258669'],
};

const labels: Record<string, string> = {
  COMPLETED: 'Completed', RECRUITING: 'Recruiting', TERMINATED: 'Terminated',
  ACTIVE_NOT_RECRUITING: 'Active, not recruiting', NOT_YET_RECRUITING: 'Not yet recruiting',
  UNKNOWN: 'Unknown',
};
const citations = Object.values(cited).flat();
const seen = new Set<string>();
export const trials = Object.entries({ ...disclosures, ...registrations }).flatMap(([key, study]) =>
  study.registrations.map(t => {
    const source = citations.find(c => c.key === key);
    if (!topics[key] || !source || !labels[t.status] || seen.has(t.id)) throw new Error(`Check tracker entry ${t.id}`);
    seen.add(t.id);
    const [drug, population, program] = topics[key];
    const row = register.find(p => p.id === 'stage-' + program);
    if (program && !row) throw new Error(`Missing pipeline program ${program}`);
    return { ...t, key, drug, population, program: row, statusLabel: labels[t.status],
      reporting: reportingNotes.get(t.id), source: source.url, paper: trialDisclosure(key) };
  })
).sort((a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id));
