import { study } from './study';
import { setToolQuery } from './tool-url';

export function assayView(table: HTMLTableElement, defaultLigand = '') {
  const filters = document.getElementById('binding-filters');
  const selects = [...document.querySelectorAll<HTMLSelectElement>('#binding-filters select')];
  const panels = [...document.querySelectorAll<HTMLElement>('.sv-slot')];
  const keys = ['ligand', 'MC1R', 'MC2R', 'MC3R', 'MC4R', 'MC5R'];
  // Old shared links should lead to the corrected PT-141 records.
  if (filters && new URLSearchParams(location.search).get('panel') === 'conde-frieboes-2012') {
    setToolQuery({panel:null, ligand:'bremelanotide'}, true);
  }
  if (filters) delete filters.dataset.needsJs;
  for (const select of selects) select.onchange = () => setToolQuery({
    [select.dataset.viewParam!]: select.value || null,
    ...(select.id === 'binding-ligand' ? {compare:null} : {}),
    ...(select.id === 'binding-receptor' ? {sort:null,order:null} : {}),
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
    // A direct figure link takes precedence over conflicting table controls.
    if (focus && (view.selected.length || view.metric || isFinite(view.min) || isFinite(view.max))) {
      setToolQuery({ligand:focus,compare:null,metric:null,min:null,max:null},true);
      return [];
    }
    const requested = query.get('ligand');
    const ligand = focus || rows.find(r => r.dataset.ligand === requested)?.dataset.ligand || defaultLigand;
    const selected = view.selected.length && !focus ? view.selected : ligand ? [ligand] : [];
    for (const picker of document.querySelectorAll<HTMLButtonElement>('[data-pick]')) {
      picker.setAttribute('aria-pressed', String(!view.selected.length && picker.dataset.pick === ligand));
    }
    const choices = Object.fromEntries(selects.map(s => [s.dataset.viewParam!, s.value]));
    const receptor = choices.receptor;
    const numeric = isFinite(view.min) || isFinite(view.max);
    function matches(data: DOMStringMap) {
      return (!view.metric || view.metric === data.metric) &&
        (!choices.species || choices.species === data.receptorSpecies) &&
        (!choices.provenance || choices.provenance === data.provenance) &&
        (!choices.form || choices.form === data.form) &&
        (!choices.panel || choices.panel === data.panel) &&
        (!numeric || (!data.limit && Number(data.value) >= view.min && Number(data.value) <= view.max));
    }
    const index = keys.indexOf(view.sort);
    if (index >= 0 && (!index || !receptor || receptor === view.sort)) rows.sort((a,b) => {
      if (index) {
        const x = matches(a.cells[index].dataset), y = matches(b.cells[index].dataset);
        if (!x || !y) return Number(y) - Number(x);
      }
      const left = a.cells[index].dataset.value, right = b.cells[index].dataset.value;
      if (!left || !right) return Number(!left) - Number(!right);
      return (view.desc ? -1 : 1) * (index ? Number(left) - Number(right) : left.localeCompare(right,'en'));
    });
    const records = [['Ligand','Receptor','Endpoint','Reported value','Species','Action','Concentration',
      'Matched panel','Window (fold)','Source records','Record URL',
      ...(filters ? ['Value form','Verification','Measurement type','Assay notes','Ligand record'] :
        ['Reference receptor','Next receptor','Ki relative to reference (fold)','Assay notes'])]];
    const columns = new Set<number>();
    let measured = 0;
    const matchedPanels = new Set<string>();
    const shown = new Set<string>();
    for (const row of rows) {
      const id = row.dataset.ligand!;
      const match = !selected.length || selected.includes(id);
      let visible = 0;
      for (const [i,cell] of [...row.cells].entries()) {
        if (!i) continue;
        const rid = keys[i];
        const data = cell.dataset;
        const include = matches(data);
        cell.hidden = !!receptor && receptor !== rid;
        for (const child of cell.querySelectorAll<HTMLElement>(':scope > .measurement')) child.hidden = !include;
        cell.classList.toggle('filtered-out', !include);
        if (!match || cell.hidden || !include) continue;
        visible++;
        columns.add(i);
        if (data.metric) {
          measured++;
          if (data.panel) matchedPanels.add(data.panel);
        }
        records.push([row.cells[0].dataset.value!, rid, data.metric ?? '', data.display ?? 'Not cataloged',
          data.species ?? '', data.action ?? '', data.concentration ?? '', data.panel ?? '', data.panel ? row.dataset.window ?? '' : '',
          data.sources ?? '', 'https://melanocortin.com/binding-matrix#cell-' + id + '-' + rid,
          ...(filters ? [data.form ?? '', data.provenance ?? '', data.assay ?? '', data.note ?? '',
          row.querySelector<HTMLAnchorElement>('a[data-ligand-record]')?.href ?? ''] :
            [data.relative ? row.dataset.reference ?? '' : '', data.relative ? row.dataset.second ?? '' : '',
              data.relative ?? '', data.note ?? ''])]);
      }
      row.hidden = !visible;
      if (visible) shown.add(id);
    }
    const status = document.getElementById('binding-filter-status');
    if (status) {
      const gaps = records.length - 1 - measured;
      status.textContent = [measured + (measured === 1 ? ' measurement' : ' measurements'),
        gaps ? gaps + ' not cataloged' : '',
        matchedPanels.size > 1 ? 'Different study panels. Compare receptors within each panel.' : '',
      ].filter(Boolean).join(' · ');
    }
    // Retain the server order on first paint and avoid detaching focused cells
    // when a filter changes visibility without changing sort order.
    const body = table.tBodies[0];
    if (rows.some((row, i) => row !== body.rows[i])) {
      body.append(...rows);
    }
    if (filters) {
      // Collapse columns with no results so a single receptor fits on mobile.
      for (const [i,header] of [...table.tHead!.rows[0].cells].entries()) {
        if (!i) continue;
        header.hidden = columns.size ? !columns.has(i) : !!receptor && receptor !== keys[i];
        for (const row of rows) row.cells[i].hidden = header.hidden;
      }
      table.toggleAttribute('data-filtered-receptor', columns.size === 1);
      table.style.setProperty('--receptors', String(columns.size || 5));
    }
    for (const panel of panels) {
      panel.toggleAttribute('data-active', shown.has(panel.dataset.slot!));
    }
    if (!revealing && target && (target.hidden || target.closest('tr')?.hidden || target.classList.contains('filtered-out'))) {
      revealing = true;
      setToolQuery({ligand:null,receptor:null,metric:null,min:null,max:null,compare:null,species:null,form:null,provenance:null,panel:null},true);
      revealing = false;
      target.focus();
    }
    return records;
  });
}
