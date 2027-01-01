import { cited } from '../data/citations';
import { referenceByKey, references, type ReferenceRecord } from '../data/references';

// Cited works for the JSON-LD graph. A source link on a page resolves to its
// literature record when there is one; otherwise the visible link text names it.

export interface SourceLink { href: string; label: string }

interface CreativeWork {
  '@type': 'CreativeWork';
  name: string;
  url: string;
  identifier: string | ReturnType<typeof property>[];
}

const property = (propertyID: string, value: string) => ({ '@type': 'PropertyValue', propertyID, value });

/** Identifiers a source URL states about itself. */
function idsInUrl(url: string) {
  const find = (re: RegExp) => re.exec(url)?.[1];
  return {
    PMID: find(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/),
    DOI: find(/\/(10\.\d{4,9}\/[^?#]+?)(?:\/full)?\/?$/),
    PMCID: find(/\/(PMC\d+)\/?$/),
    'ClinicalTrials.gov': find(/^https:\/\/clinicaltrials\.gov\/study\/(NCT\d{8})/),
    ANZCTR: find(/^https:\/\/trialsearch\.who\.int\/Trial2\.aspx\?TrialID=(ACTRN\d{14})/),
    UniProt: find(/^https:\/\/www\.uniprot\.org\/uniprotkb\/(\w+)/),
    'NCBI Bookshelf': find(/^https:\/\/www\.ncbi\.nlm\.nih\.gov\/books\/(NBK\d+)/),
    'DailyMed SET ID': find(/^https:\/\/dailymed\.nlm\.nih\.gov\/.*[?&]setid=([\w-]+)/),
  };
}

const records = new Map<string, ReferenceRecord>();
for (const r of references) {
  for (const id of [r.url, r.pmid, r.doi?.toLowerCase(), r.pmcid]) if (id) records.set(id, r);
}
for (const entry of Object.values(cited).flat()) {
  const record = referenceByKey.get(entry.key);
  if (record && !records.has(entry.url)) records.set(entry.url, record);
}

function recordFor(url: string) {
  const { PMID, DOI, PMCID } = idsInUrl(url);
  return [url, PMID, DOI?.toLowerCase(), PMCID].map((id) => id && records.get(id)).find(Boolean) || undefined;
}

function creativeWork({ href, label }: SourceLink): CreativeWork {
  const record = recordFor(href);
  const ids = {
    ...idsInUrl(record?.url ?? href),
    ...(record?.pmid ? { PMID: record.pmid } : {}),
    ...(record?.doi ? { DOI: record.doi } : {}),
    ...(record?.pmcid ? { PMCID: record.pmcid } : {}),
  };
  const url = record?.url ?? href;
  const identifier = Object.entries(ids).flatMap(([id, value]) => (value ? [property(id, value)] : []));
  return {
    '@type': 'CreativeWork',
    name: (record?.title ?? label).replace(/\s+/g, ' ').replace(/[.\s↗]+$/, '').trim(),
    url,
    // Press releases and labels carry no registry number; their address is the identifier.
    identifier: identifier.length ? identifier : url,
  };
}

/**
 * One entry per work, in page order. Links to this site are views of cited
 * records, not works, so they count only on pages that source nothing else
 * (the tools and selectivity pages, which cite the binding matrix).
 */
export function citedWorks(links: SourceLink[], page: URL, titleOf: (path: string) => string | undefined) {
  const works = new Map<string, CreativeWork>();
  const add = (work: CreativeWork) => {
    if (!works.has(work.url)) works.set(work.url, work);
  };
  for (const link of links) if (/^https?:/.test(link.href)) add(creativeWork(link));
  if (works.size) return [...works.values()];
  for (const { href } of links) {
    const { pathname, origin } = new URL(href, page);
    const name = titleOf(pathname);
    if (name && pathname !== page.pathname) {
      add({ '@type': 'CreativeWork', name, url: origin + pathname, identifier: origin + pathname });
    }
  }
  return [...works.values()];
}
