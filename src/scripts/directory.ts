import { normalize } from '../lib/search';

const controls = document.querySelector<HTMLElement>('[data-search-controls]')!;
const input = controls.querySelector('input')!;
const clear = controls.querySelector<HTMLButtonElement>('[data-clear]')!;
const examples = controls.querySelector<HTMLElement>('[data-examples]')!;
const status = controls.querySelector<HTMLElement>('[role=status]')!;
const subjects = document.querySelector<HTMLElement>('[data-subjects]')!;
const results = document.querySelector<HTMLUListElement>('ul[data-index-group]')!;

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

function update() {
  const raw = input.value.trim();
  const query = normalize(raw);
  const hits = query ? rank(query) : [];
  subjects.hidden = !!raw;
  clear.hidden = !input.value;
  examples.hidden = hits.length > 0;
  results.hidden = !hits.length;
  results.replaceChildren(...hits.map(hit => {
    const item = hit.item.cloneNode(true) as HTMLElement;
    const code = raw.toUpperCase().replace(/^PDB\s+/, '');
    if (item.dataset.pdb?.split(' ').includes(code)) {
      item.querySelector('a')!.href = '/structures?q=' + code + '#receptor-structures';
    }
    return item;
  }));
  status.textContent = !raw ? '' : !hits.length ? 'No matching pages. Try a shorter term or clear the search.'
    : hits.length === 1 ? '1 matching page' : hits.length + ' matching pages';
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
input.addEventListener('input', update);
input.addEventListener('keydown', event => {
  if (event.key === 'Escape' && input.value) search('');
});
clear.addEventListener('click', () => search(''));
for (const button of examples.querySelectorAll('button')) {
  button.addEventListener('click', () => search(button.textContent!));
}
input.value = new URLSearchParams(location.search).get('q') ?? '';
update();
if (location.hash === '#page-search') input.focus({ preventScroll: true });
