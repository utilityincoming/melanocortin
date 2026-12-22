import { normalize } from '../lib/search';

const panel = document.getElementById('term-search')!;
const input = panel.querySelector('input')!;
const clear = panel.querySelector('button')!;
const examples = panel.querySelector<HTMLElement>('.examples')!;
const status = panel.querySelector('[role=status]')!;
const results = panel.querySelector('dl')!;
const index = document.getElementById('terms')!;
const aliases: Record<string, string[]> = {
  'mrap': ['mrap1'], 'his-phe-arg-trp': ['hfrw'], 'affinity-ki': ['pki'],
  'adenylyl-cyclase': ['adenylate cyclase'], 'tetracosactide': ['cosyntropin'],
};
const compact = (value: string) => value.replaceAll(' ', '');
const records = Array.from(index.querySelectorAll<HTMLElement>('dl[id] .entry'), entry => {
  const name = normalize(entry.querySelector('dt a')!.textContent!);
  const definition = normalize(entry.querySelector('dd')!.textContent!);
  const names = [name, ...name.split(' '), ...(aliases[entry.id] ?? [])].map(compact);
  return { entry, name, names, definition };
});

function update() {
  const raw = input.value.trim();
  const query = normalize(raw);
  const key = compact(query);
  const words = query.split(' ');
  const hits = key ? records.map(({entry, name, names, definition}) => {
    // Short symbols such as Ki and Gs must not match fragments of ordinary words.
    const body = name + ' ' + definition;
    const matches = words.every(word => word.length < 3
      ? body.split(' ').includes(word) : body.includes(word));
    const score = compact(name) === key ? 5 : names.includes(key) ? 4
      : key.length >= 3 && compact(name).includes(key) ? 3
      : key.length >= 3 && compact(definition).startsWith(key) ? 2 : matches ? 1 : 0;
    return {entry, score};
  }).filter(hit => hit.score).sort((a,b) => b.score - a.score) : [];
  index.hidden = !!raw;
  clear.hidden = !input.value;
  examples.hidden = hits.length > 0;
  status.textContent = !raw ? '' : hits.length ? hits.length + (hits.length === 1 ? ' matching term' : ' matching terms')
    : 'No matching terms. Try a shorter phrase or clear the search.';
  results.replaceChildren(...hits.map(({entry}) => {
    const copy = entry.cloneNode(true) as HTMLElement;
    copy.removeAttribute('id');
    return copy;
  }));
  const url = new URL(location.href);
  if (raw) {
    url.searchParams.set('q', raw);
    url.hash = 'term-search';
  } else url.searchParams.delete('q');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
function search(value: string) {
  input.value = value;
  update();
  input.focus();
}
delete panel.dataset.needsJs;
input.addEventListener('input', update);
input.addEventListener('keydown', event => { if (event.key === 'Escape') search(''); });
clear.addEventListener('click', () => search(''));
for (const button of examples.querySelectorAll('button')) {
  button.addEventListener('click', () => search(button.textContent!));
}
input.value = new URLSearchParams(location.search).get('q') ?? '';
update();
