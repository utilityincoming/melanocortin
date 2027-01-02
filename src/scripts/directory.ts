import { normalize } from '../lib/search';

const controls = document.querySelector<HTMLElement>('[data-search-controls]')!;
const input = controls.querySelector('input')!;
const clear = controls.querySelector<HTMLButtonElement>('[data-clear]')!;
const examples = controls.querySelector<HTMLElement>('[data-examples]')!;
const status = controls.querySelector<HTMLElement>('[role=status]')!;
const subjects = document.querySelector<HTMLElement>('[data-subjects]')!;
const results = document.querySelector<HTMLUListElement>('ul[data-index-group]')!;
const sectionBlock = document.querySelector<HTMLElement>('[data-sections]')!;
const sectionList = sectionBlock.querySelector('ul')!;

const compact = (value: string) => value.replaceAll(' ', '');
const records = Array.from(subjects.querySelectorAll('li'), item => {
  const link = item.querySelector('a')!;
  const title = normalize(link.querySelector('.name')!.textContent!);
  const aliases = [link.pathname.split('/').pop()!, ...(item.dataset.aliases?.split('|') ?? [])].map(normalize);
  const body = normalize([title, link.pathname, ...aliases, link.querySelector('.subject')!.textContent,
    link.querySelector('.description')!.textContent,
    item.dataset.terms].join(' '));
  return { item, title, keys: [title, ...aliases].map(compact), body, profile: link.pathname.startsWith('/selectivity/') };
});

// Preserve omitted-letter searches, but only use them if literal matches fail.
function abbreviated(term: string, title: string) {
  let next = 0;
  for (const ch of title) if (ch === term[next]) next++;
  return term.length >= 3 && next === term.length;
}

function rank(query: string) {
  const terms = query.split(' ');
  const key = compact(query);
  // Rank by how directly the record names the query. Break ties in favour
  // of the main article, then keep the directory's editorial ordering.
  const matches = records.map(record => {
    const { title, keys, body } = record;
    const priority = keys.includes(key) ? 4
      : title.startsWith(query) ? 3
      : keys[0].includes(key) ? 2
      : terms.every(term => body.includes(term)) ? 1 : 0;
    return { ...record, priority };
  }).filter(match => match.priority > 0);
  if (!matches.length) return records.filter(record => abbreviated(key, record.title));
  return matches.sort((a,b) => b.priority - a.priority || Number(a.profile) - Number(b.profile));
}

// Article sections, fetched the first time a reader types. The file is data,
// so it stays outside the per-page script budget; see
// src/integrations/section-index.mjs. A failed fetch leaves the page-level
// search working, so it is swallowed.
type SectionIndex = [string, [string, string][]][];
let sections: SectionIndex | null = null;
let fetching = false;
function loadSections() {
  if (sections || fetching) return;
  fetching = true;
  fetch('/search-index.json')
    .then(response => (response.ok ? response.json() : null))
    .then((data: SectionIndex | null) => {
      sections = data;
      if (data) update();
    })
    .catch(() => {})
    .finally(() => { fetching = false; });
}

const titles = new Map(records.map(record => [new URL(record.item.querySelector('a')!.href).pathname, record.title]));
// Where each page sits in the directory's own editorial ordering. rank() falls
// back to it for pages, and section results follow the same order rather than
// the alphabet, which would otherwise decide what a capped list shows.
const order = new Map(records.map((record, index) => [new URL(record.item.querySelector('a')!.href).pathname, index]));

// Prose: an inverted index of the body text, fetched only when a query matches
// no page and no heading. That is the case it exists to answer, so a reader who
// is already being served never pays for it.
type Prose = { s: [string, string, string][]; t: Record<string, string> };
let prose: Prose | null = null;
let fetchingProse = false;
function loadProse() {
  if (prose || fetchingProse) return;
  fetchingProse = true;
  fetch('/search-prose.json')
    .then(response => (response.ok ? response.json() : null))
    .then((data: Prose | null) => {
      prose = data;
      if (data) update();
    })
    .catch(() => {})
    .finally(() => { fetchingProse = false; });
}

/** Base-36 gaps back to ascending ids. */
function decode(packed: string) {
  let id = 0;
  return packed.split('.').map(gap => (id += parseInt(gap, 36)));
}

type Hit = { href: string; path: string; heading: string; page: string; lead: boolean };

const LIMIT = 12;

function render(hits: Hit[]) {
  hits.sort((a, b) =>
    Number(b.lead) - Number(a.lead) ||
    (order.get(a.path) ?? Infinity) - (order.get(b.path) ?? Infinity) ||
    a.page.localeCompare(b.page));
  const shown = hits.slice(0, LIMIT);
  sectionBlock.hidden = !shown.length;
  sectionList.replaceChildren(...shown.map(hit => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = hit.href;
    link.className = 'py-3';
    const heading = document.createElement('span');
    heading.className = 'name font-medium';
    heading.textContent = hit.heading;
    const page = document.createElement('span');
    page.className = 'description mt-1 block text-sm leading-relaxed text-[var(--text-muted)]';
    page.textContent = hit.page;
    link.append(heading, page);
    li.append(link);
    return li;
  }));
  return hits.length;
}

// Sections are a supplement to the page results, not a reordering of them:
// only pages the query did not already name appear here, so the list answers
// "where is this discussed?" rather than repeating what is above it.
function showSections(query: string, already: Set<string>) {
  const hits: Hit[] = [];
  for (const [path, list] of sections ?? []) {
    if (already.has(path)) continue;
    for (const [slug, heading] of list) {
      const text = normalize(heading);
      if (!query.split(' ').every(term => text.includes(term))) continue;
      hits.push({ href: path + '#section-' + slug, path, heading, page: titles.get(path) ?? path, lead: text.startsWith(query) });
    }
  }
  return render(hits);
}

// Every query term must appear in the section, matching how rank() treats the
// page index. Terms are whole words here: the index stores one entry per word,
// so a prefix typed mid-word finds nothing until it is finished.
function showProse(query: string) {
  if (!prose) return 0;
  const lists = query.split(' ').map(term => prose!.t[term]);
  if (lists.some(packed => !packed)) return render([]);
  const [first, ...rest] = lists.map(packed => new Set(decode(packed)));
  const ids = [...first].filter(id => rest.every(other => other.has(id)));
  const terms = query.split(' ');
  return render(ids.map(id => {
    const [path, slug, heading] = prose!.s[id];
    const text = normalize(heading);
    // A section whose heading also names the query is about it, rather than
    // merely mentioning it somewhere in the body.
    return { href: path + '#section-' + slug, path, heading, page: titles.get(path) ?? path, lead: terms.every(term => text.includes(term)) };
  }));
}

function update() {
  const raw = input.value.trim();
  const query = normalize(raw);
  const hits = query ? rank(query) : [];
  subjects.hidden = !!raw;
  clear.hidden = !input.value;
  results.hidden = !hits.length;
  results.replaceChildren(...hits.map(hit => {
    const item = hit.item.cloneNode(true) as HTMLElement;
    const code = raw.toUpperCase().replace(/^PDB\s+/, '');
    if (item.dataset.pdb?.split(' ').includes(code)) {
      item.querySelector('a')!.href = '/structures?q=' + code + '#receptor-structures';
    }
    return item;
  }));
  let found = query
    ? showSections(query, new Set(hits.map(hit => new URL(hit.item.querySelector('a')!.href).pathname)))
    : ((sectionBlock.hidden = true), 0);
  // No heading asks this, and no page really names it: reach for the body text.
  // priority 1 is rank()'s weakest tier, a word found somewhere in a record,
  // and the abbreviated fallback carries no priority at all. Either can return
  // a page that merely happens to contain the word, which should not stand in
  // for the sections that discuss it.
  const named = Math.max(0, ...hits.map(hit => (hit as { priority?: number }).priority ?? 0));
  if (query && !found && named <= 1) {
    loadProse();
    found = showProse(query);
  }
  examples.hidden = hits.length + found > 0;
  const pages = !hits.length ? '' : hits.length === 1 ? '1 matching page' : hits.length + ' matching pages';
  const sections = !found ? ''
    : found > LIMIT ? `${found} matching sections, showing the first ${LIMIT}`
    : `${found} matching section${found === 1 ? '' : 's'}`;
  const parts = [pages, sections].filter(Boolean);
  status.textContent = !raw ? ''
    : parts.length ? parts.join(', ')
    : sections && prose ? 'Nothing matches that. Try a shorter term or clear the search.'
    : sections ? 'No matching pages or headings. Try a shorter term or clear the search.'
    : 'No matching pages. Try a shorter term or clear the search.';
  const url = new URL(location.href);
  if (raw) url.searchParams.set('q', raw);
  else url.searchParams.delete('q');
  if (raw && url.hash.startsWith('#section-')) url.hash = '#page-search';
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

function search(value: string) {
  input.value = value;
  update();
  input.focus();
}
delete controls.dataset.needsJs;
input.addEventListener('input', () => { loadSections(); update(); });
input.addEventListener('keydown', event => {
  if (event.key === 'Escape' && input.value) search('');
});
clear.addEventListener('click', () => search(''));
for (const button of examples.querySelectorAll('button')) {
  button.addEventListener('click', () => search(button.textContent!));
}
input.value = new URLSearchParams(location.search).get('q') ?? '';
if (input.value) loadSections();
update();
if (location.hash === '#page-search') input.focus({ preventScroll: true });
