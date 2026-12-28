import './clinical-links';
import { downloadCsv } from '../lib/download-csv';

const form = document.querySelector<HTMLFormElement>('#pipeline-filters')!;
const fields = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-view-param]')];
const rows = [...document.querySelectorAll<HTMLElement>('#fig-development-stages .program')];
const output = form.querySelector('[role=status]')!;
const download = form.querySelector<HTMLButtonElement>('#download-programs')!;
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const records = rows.map(row => ({
  row, citations: [...row.querySelectorAll<HTMLElement>('[data-source-type]')],
  text: normalize((row.dataset.trials ?? '') + ' ' + [...row.querySelectorAll('.drug, .use, .meta, .finding, [data-study-source], time')]
    .map(el => el.textContent).join(' ')),
}));
function filter() {
  let count = 0;
  const selected = fields.find(field => field.dataset.viewParam === 'evidence')?.value;
  for (const { row, citations, text } of records) {
    for (const citation of citations) {
      citation.toggleAttribute('data-match', !!selected && citation.dataset.sourceType === selected);
    }
    row.hidden = !fields.every(field => {
      const key = field.dataset.viewParam!;
      if (!field.value) return true;
      if (key === 'evidence') return citations.some(c => c.dataset.sourceType === field.value);
      if (key === 'q') return field.value.split(/\s+/).every(word => text.includes(normalize(word)));
      if (key === 'stage' && field.value === 'Early stage') return row.dataset.early === 'yes';
      if (key === 'receptor') return row.dataset.receptor!.split(' ').includes(field.value);
      return row.dataset[key] === field.value;
    });
    if (!row.hidden) count++;
  }
  output.textContent = `${count} of ${rows.length} entries`;
  download.disabled = !count;
  document.getElementById('no-programs')!.hidden = count > 0;
}
function update(replace: boolean, keepHash = false) {
  const url = new URL(location.href);
  if (!keepHash && /^#(?:stage|group)-/.test(url.hash)) url.hash = '';
  for (const field of fields) {
    const key = field.dataset.viewParam!;
    if (field.value) url.searchParams.set(key, field.value);
    else url.searchParams.delete(key);
  }
  if (url.href !== location.href) {
    if (replace) history.replaceState(history.state, '', url);
    else history.pushState(history.state, '', url);
  }
  filter();
}
function restore() {
  const params = new URLSearchParams(location.search);
  for (const field of fields) {
    field.value = params.get(field.dataset.viewParam!) ?? '';
    if (!field.value) field.value = '';
  }
  filter();
  const target = rows.find(row => '#' + row.id === location.hash);
  if (target?.hidden) {
    for (const field of fields) field.value = '';
    update(true, true);
    target.scrollIntoView();
  }
}
form.addEventListener('submit', event => {
  event.preventDefault();
  rows.find(row => !row.hidden)?.querySelector<HTMLAnchorElement>('.drug')?.focus();
});
form.addEventListener('input', e => update(e.target instanceof HTMLInputElement));
form.addEventListener('reset', event => {
  event.preventDefault();
  for (const field of fields) field.value = '';
  update(false);
});
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', restore);
download.addEventListener('click', () => {
  const vintage = form.dataset.vintage!;
  const exported = new Date().toISOString();
  const data = [['Snapshot', 'Exported UTC', 'Program', 'Indication', 'Target', 'Sponsor', 'Stage', 'Status', 'First approval', 'Finding', 'Event date', 'Event', 'Sources', 'Record', 'Source types (in source order)']];
  for (const row of rows.filter(row => !row.hidden)) {
    const read = (selector: string) => row.querySelector(selector)?.textContent?.trim() ?? '';
    const d = row.dataset;
    const sources = [...row.querySelectorAll<HTMLAnchorElement>('[data-study-source]')].map(a => a.href);
    const types = [...row.querySelectorAll<HTMLElement>('[data-source-type]')].map(c => c.dataset.sourceName);
    data.push([vintage, exported, read('.drug'), read('.use'), read('.target'), d.sponsor!, d.stage!, d.status!, d.approved ?? '',
      read('.finding'), d.event ?? '', d.milestone ?? '',
      sources.join(' | '), 'https://melanocortin.com/pipeline#' + row.id, types.join(' | ')]);
  }
  downloadCsv(`melanocortin-pipeline-${vintage}.csv`, data);
});
delete form.dataset.needsJs;
restore();
