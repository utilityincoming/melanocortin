import { study } from './study';
import { setToolQuery } from './tool-url';

export function assayView(table: HTMLTableElement, defaultLigand = '') {
  const filters = document.getElementById('binding-filters');
  const selects = [...document.querySelectorAll<HTMLSelectElement>('#binding-filters select')];
  const panels = [...document.querySelectorAll<HTMLElement>('.sv-slot')];
  const keys = ['ligand', 'MC1R', 'MC2R', 'MC3R', 'MC4R', 'MC5R'];
  if (filters) filters.hidden = false;
  for (const select of selects) select.onchange = () => setToolQuery({
    [select.dataset.viewParam!]: select.value || null,
    ...(select.id === 'binding-ligand' ? {compare:null} : {}),
  });

  let revealing = false;
  study(table, keys, '2026.3.1', (view, rows) => {
    const query = new URLSearchParams(location.search);
    for (const select of selects) {
      select.value = (query.get(select.dataset.viewParam!) ?? '');
      if (select.id === 'binding-receptor') select.value = query.get('receptor')?.toUpperCase() ?? '';
      if (!select.value) select.selectedIndex = 0;
    }
    const anchor = document.getElementById(location.hash.slice(1));
    const target = anchor?.closest<HTMLTableCellElement>('#binding-values td');
    const focus = anchor?.closest<HTMLElement>('.sv-slot')?.dataset.slot;
    const requested = query.get('ligand');
    const ligand = focus || rows.find(r => r.dataset.ligand === requested)?.dataset.ligand || defaultLigand;
    const selected = view.selected.length && !focus ? view.selected : ligand ? [ligand] : [];
    for (const picker of document.querySelectorAll<HTMLButtonElement>('[data-pick]')) {
      picker.setAttribute('aria-pressed', String(!view.selected.length && picker.dataset.pick === ligand));
    }
    const receptor = selects[1]?.value;
    const index = keys.indexOf(view.sort);
    if (index >= 0) rows.sort((a,b) => {
      const left = a.cells[index].dataset.value, right = b.cells[index].dataset.value;
      if (!left || !right) return Number(!left) - Number(!right);
      return (view.desc ? -1 : 1) * (index ? Number(left) - Number(right) : left.localeCompare(right,'en'));
    });
    const records = [['Ligand','Receptor','Endpoint','Reported value','Species','Action','Concentration',
      'Matched panel','Window (fold)','Source records','Record URL']];
    const numeric = isFinite(view.min) || isFinite(view.max);
    const shown = new Set<string>();
    for (const row of rows) {
      const id = row.dataset.ligand!;
      const match = !selected.length || selected.includes(id);
      let visible = 0;
      for (const [i,cell] of [...row.cells].entries()) {
        if (!i) continue;
        const rid = keys[i];
        const data = cell.dataset;
        const value = Number(data.value);
        const include = (!view.metric || view.metric === data.metric) &&
          (!numeric || (!data.limit && value >= view.min && value <= view.max));
        cell.hidden = !!receptor && receptor !== rid;
        for (const child of cell.querySelectorAll<HTMLElement>(':scope > .measurement')) child.hidden = !include;
        cell.classList.toggle('filtered-out', !include);
        if (!match || cell.hidden || !include) continue;
        visible++;
        records.push([row.cells[0].dataset.value!, rid, data.metric ?? '', data.display ?? 'Not cataloged',
          data.species ?? '', data.action ?? '', data.concentration ?? '', data.panel ?? '', row.dataset.window ?? '',
          data.sources ?? '', 'https://melanocortin.com/binding-matrix#cell-' + id + '-' + rid]);
      }
      row.hidden = !visible;
      if (visible) shown.add(id);
    }
    // Retain the server order on first paint and avoid detaching focused cells
    // when a filter changes visibility without changing sort order.
    const body = table.tBodies[0];
    if (rows.some((row, i) => row !== body.rows[i])) {
      body.append(...rows);
    }
    [...table.tHead!.rows[0].cells].forEach((cell,i) => { cell.hidden = !!i && !!receptor && receptor !== keys[i]; });
    table.toggleAttribute('data-filtered-receptor', !!receptor);
    for (const panel of panels) {
      panel.toggleAttribute('data-active', shown.has(panel.dataset.slot!));
    }
    if (!revealing && target && (target.hidden || target.closest('tr')?.hidden || target.classList.contains('filtered-out'))) {
      revealing = true;
      setToolQuery({ligand:null,receptor:null,metric:null,min:null,max:null,compare:null},true);
      revealing = false;
      target.focus();
    }
    return records;
  });
}
