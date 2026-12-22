import './clinical-links';
import { setToolQuery } from '../lib/tool-url';

const index = document.getElementById('compound-index')!;
const tools = index.querySelector<HTMLElement>('.tools')!;
const mode = tools.querySelector('button')!;
const search = tools.querySelector('input')!;
const catalog = document.getElementById('catalog')!;
const pair = document.getElementById('pair')!;
const selects = [...pair.querySelectorAll('select')];
const templates = new Map([...index.querySelectorAll('template')].map(t => [t.dataset.id, t]));
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function filter() {
  const terms = search.value.split(/\s+/).map(normalize).filter(Boolean);
  let total = 0;
  for (const [i, group] of catalog.querySelectorAll('details').entries()) {
    let count = 0;
    for (const row of group.querySelectorAll<HTMLElement>('.row')) {
      const text = normalize(row.dataset.terms!);
      row.hidden = !terms.every(term => text.includes(term));
      if (!row.hidden) count++;
    }
    group.querySelector('summary span')!.textContent = String(count);
    group.hidden = !count;
    group.open = terms.length ? !!count : i === 0;
    total += count;
  }
  tools.querySelector('[role=status]')!.textContent = !terms.length ? '' :
    total ? `${total} matching ${total === 1 ? 'entry' : 'entries'}` : 'No matches. Try a generic name or a receptor.';
}

function restore() {
  const params = new URLSearchParams(location.search);
  const ids = [params.get('first') ?? '', params.get('second') ?? ''];
  const comparing = ids[0] !== ids[1] && ids.every(id => templates.has(id));
  pair.hidden = !comparing;
  catalog.hidden = search.parentElement!.hidden = comparing;
  mode.setAttribute('aria-expanded', String(comparing));
  mode.textContent = comparing ? 'Browse all' : 'Compare two';
  search.value = comparing ? '' : params.get('q') ?? '';
  filter();
  selects.forEach((select, i) => {
    const result = select.nextElementSibling!;
    select.value = comparing ? ids[i] : '';
    for (const option of select.options) option.disabled = !option.value || (comparing && option.value === ids[1-i]);
    result.replaceChildren();
    if (comparing) result.append(templates.get(ids[i])!.content.cloneNode(true));
  });
  pair.querySelector('[role=status]')!.textContent = comparing
    ? selects.map(select => select.selectedOptions[0].text).join(' and ') : '';
}
mode.addEventListener('click', () => {
  const hit = search.value ? catalog.querySelector<HTMLElement>('.row:not([hidden])') : null;
  setToolQuery(pair.hidden
    ? { first: hit?.dataset.id ?? 'afamelanotide', second: hit?.dataset.peer ?? 'dersimelagon', q: null }
    : { first: null, second: null });
  restore();
});
search.addEventListener('input', () => {
  setToolQuery({ q: search.value || null, first: null, second: null }, true);
  filter();
});
for (const select of selects) select.addEventListener('change', () => {
  setToolQuery({ first: selects[0].value, second: selects[1].value });
  restore();
});
window.addEventListener('popstate', restore);
delete tools.dataset.needsJs;
restore();
