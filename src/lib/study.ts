import { setToolQuery } from './tool-url';

export interface View {
  selected: string[];
  metric: string;
  min: number;
  max: number;
  sort: string;
  desc: boolean;
}

type Row = (string | number)[];
export function study(table: HTMLTableElement, columns: string[], vintage: string,
  draw: (view: View, rows: HTMLTableRowElement[]) => Row[]) {
  const form = document.querySelector<HTMLFormElement>('#study')!;
  const boxes = [...form.querySelectorAll<HTMLInputElement>('input[name=compare]')];
  const inputs = [...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input[type=number], select')];
  const rows = [...table.tBodies[0].rows];
  const headers = [...table.tHead!.rows[0].cells];
  const download = form.querySelector<HTMLButtonElement>('#export')!;
  const selectionLimit = form.dataset.tool === 'selectivity' ? 4 : 3;
  let records: Row[] = [];

  function render() {
    const query = new URLSearchParams(location.search);
    const requested = query.get('compare')?.split(',') ?? [];
    const selected = boxes.filter(b => requested.includes(b.value)).slice(0, selectionLimit).map(b => b.value);
    for (const box of boxes) {
      box.checked = selected.includes(box.value);
      box.disabled = selected.length === selectionLimit && !box.checked;
    }
    const fields = new URLSearchParams();
    for (const input of inputs) {
      input.value = query.get(input.name) ?? '';
      if (!input.value) input.value = '';
      if (input.value) fields.set(input.name, input.value);
    }
    const sort = columns.find(key => query.get('sort') === key) ?? '';
    const desc = query.get('order') === 'desc';
    headers.forEach((h,i) => {
      h.removeAttribute('aria-sort');
      if (sort && columns[i] === sort) h.setAttribute('aria-sort', desc ? 'descending' : 'ascending');
    });
    if (selected.length) fields.set('compare', selected.join(','));
    if (sort) { fields.set('sort', sort); fields.set('order', desc ? 'desc' : 'asc'); }
    form.dataset.view = fields.toString();
    const view = {selected, sort, desc, metric: fields.get('metric') ?? '',
      min: Number(fields.get('min') ?? -Infinity), max: Number(fields.get('max') ?? Infinity)};
    const next = draw(view, [...rows]);
    // Revealing a filtered-out fragment can reset the query and trigger a
    // nested render. Its visible rows and export supersede the stale view.
    if (query.toString() !== new URLSearchParams(location.search).toString()) return;
    records = next;
    const count = rows.filter(row => !row.hidden).length;
    form.querySelector('output')!.textContent = view.min > view.max ? 'Minimum exceeds maximum.' :
      count ? count + (count === 1 ? ' row' : ' rows') + ' shown · ' + vintage : 'No matching records. Adjust the filters.';
    download.disabled = !count;
  }

  columns.forEach((key,i) => {
    const head = headers[i];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sort-column';
    button.textContent = head.textContent;
    head.replaceChildren(button);
    button.onclick = () => setToolQuery({sort:key, order:head.ariaSort === 'ascending' ? 'desc' : 'asc'});
  });
  form.onchange = event => {
    const field = event.target as HTMLInputElement;
    if (field.name === 'compare') setToolQuery({
      compare: boxes.filter(b => b.checked).map(b => b.value).join(',') || null, ligand:null,
    });
    else setToolQuery({[field.name]: field.value || null});
  };
  form.onsubmit = event => event.preventDefault();
  form.onreset = event => {
    event.preventDefault();
    const extra: Record<string, null> = form.dataset.tool === 'binding' ? {species:null, provenance:null, form:null, panel:null} : form.dataset.tool === 'dose' ? {hour:null} : {};
    setToolQuery({...extra, compare:null, min:null, max:null, metric:null, sort:null, order:null, ligand:null, receptor:null, dose:null});
  };
  download.onclick = () => {
    const csv = [['Data vintage',vintage], ...records].map(row =>
      row.map(v => '"' + String(v).replaceAll('"','""') + '"').join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type:'text/csv;charset=utf-8' }));
    link.download = form.dataset.tool + '-' + vintage + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  delete form.dataset.needsJs;
  window.addEventListener('toolchange', render);
  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
  render();
}
