import { setToolQuery } from '../lib/tool-url';
import { downloadCsv } from '../lib/download-csv';

const form = document.querySelector<HTMLFormElement>('#program-filter')!;
const table = document.querySelector<HTMLTableElement>('#programs')!;
const controls = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-view-param]')];
const heads = [...table.tHead!.rows[0].cells];
const body = table.tBodies[0];
const selection = document.querySelector<HTMLElement>('#matrix .selection')!;
const compare = document.querySelector<HTMLButtonElement>('#compare-selected')!;
const download = form.querySelector<HTMLButtonElement>('#export')!;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const records = [...body.rows].map(row => {
  const d = row.dataset;
  const box = row.querySelector('input')!;
  delete box.dataset.needsJs;
  const text = normalize([d.compound,d.alias,d.indication,d.receptor,d.stage,
    row.querySelector('small')!.textContent,row.cells[2].textContent].join(' '));
  return {row,box,d,text};
});
const selected = () => records.filter(r => r.box.checked).map(r => r.d.id!);
const cleared = Object.fromEntries(controls.map(c => [c.name,null]));

function updateSelection() {
  const ids = selected();
  const comparing = compare.getAttribute('aria-pressed') === 'true';
  for (const {box} of records) box.disabled = comparing || (ids.length === 3 && !box.checked);
  selection.querySelector('span')!.textContent = ids.length ? ids.length + ' of 3 selected' : 'Select 2–3 rows.';
  compare.disabled = ids.length < 2;
  compare.textContent = comparing ? 'Show all programs' : 'Show selected';
  compare.value = ids.join(',');
}

function render() {
  const query = new URLSearchParams(location.search);
  const ids = query.get('compare')?.split(',') ?? [];
  const picks = records.filter(r => ids.includes(r.d.id!));
  const comparing = picks.length >= 2 && picks.length <= 3;
  if (comparing) for (const r of records) r.box.checked = picks.includes(r);
  compare.setAttribute('aria-pressed', String(comparing));
  updateSelection();
  for (const c of controls) {
    const value = comparing ? '' : query.get(c.name) ?? '';
    if (c.value !== value) c.value = value;
    if (!c.value) c.value = '';
  }
  const sort = heads.find(h => h.dataset.key === query.get('sort'))?.dataset.key;
  const desc = query.get('order') === 'desc';
  for (const head of heads) {
    head.removeAttribute('aria-sort');
    if (head.dataset.key === sort) head.setAttribute('aria-sort', desc ? 'descending' : 'ascending');
  }
  const ordered = [...records];
  if (sort) ordered.sort((a,b) => (desc ? -1 : 1) * (sort === 'stage'
    ? Number(a.d.order) - Number(b.d.order)
    : a.d[sort]!.localeCompare(b.d[sort]!, 'en')));
  let count = 0;
  for (const {row,box,d,text} of ordered) {
    row.hidden = comparing ? !box.checked : controls.some(({name,value}) => {
      if (!value) return false;
      if (name === 'q') return value.split(/\s+/).some(word => {
        const term = normalize(word);
        if (/^mc[1-5]r$/.test(term)) return !d.targets!.split(' ').includes(term.toUpperCase());
        return !text.includes(term);
      });
      if (name === 'receptor' && d.targets!.split(' ').includes(value)) return false;
      return d[name] !== value;
    });
    if (!row.hidden) count++;
  }
  if (ordered.some(({row},i) => row !== body.rows[i])) body.append(...ordered.map(r => r.row));
  form.querySelector('output')!.textContent = count + ' of ' + records.length + ' entries';
  document.getElementById('empty')!.hidden = !!count;
  download.disabled = !count;
}

for (const head of heads) {
  const button = document.createElement('button');
  button.className = 'sort-column';
  button.textContent = head.textContent;
  head.replaceChildren(button);
  button.onclick = () => setToolQuery({sort:head.dataset.key!,order:head.ariaSort === 'ascending' ? 'desc' : 'asc'});
}
form.oninput = e => {
  const c = e.target as HTMLInputElement | HTMLSelectElement;
  setToolQuery({[c.name]:c.value || null,compare:null}, c.name === 'q');
};
form.onsubmit = e => {
  e.preventDefault();
  body.querySelector<HTMLAnchorElement>('tr:not([hidden]) th a')?.focus();
};
form.onreset = e => {
  e.preventDefault();
  for (const {box} of records) box.checked = false;
  setToolQuery({...cleared,compare:null,sort:null,order:null});
  updateSelection();
};
body.onchange = updateSelection;
compare.onclick = () => {
  setToolQuery({...cleared,compare:compare.ariaPressed === 'true' ? null : compare.value});
  selection.scrollIntoView({block:'start'});
};
download.onclick = () => {
  const year = form.dataset.vintage!;
  const data = [['Snapshot','Program','Sponsor','Target','Indication','Stage','Status','Sources','Pipeline record']];
  for (const row of [...body.rows].filter(r => !r.hidden)) {
    const d = row.dataset;
    const sources = [...row.querySelectorAll<HTMLAnchorElement>('details a')].map(a => a.href);
    data.push([year,d.compound!,row.querySelector('small')!.textContent!,d.receptor!,row.cells[2].textContent!,
      d.stage!,d.status!,sources.join(' | '),'https://melanocortin.com/pipeline#stage-' + d.id]);
  }
  downloadCsv('melanocortin-comparison-' + year + '.csv',data);
};
window.addEventListener('popstate',render);
window.addEventListener('toolchange',render);
delete form.dataset.needsJs;
delete selection.dataset.needsJs;
render();
