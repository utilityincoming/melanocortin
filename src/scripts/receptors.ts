// A profile can open its own lesson without changing the comparison below.
const atlas = document.getElementById('receptor-atlas')!;
const requested = new URLSearchParams(location.search).get('receptor');
for (const option of atlas.querySelectorAll<HTMLInputElement>('input[name="atlas-receptor"]')) {
  if (option.value === requested) option.checked = true;
  option.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('receptor', option.value);
    url.hash = atlas.id;
    history.replaceState(history.state, '', url);
  });
}

const comparison = document.getElementById('receptor-guide')!;
const controls = comparison.querySelector<HTMLElement>('.pickers')!;
const all = controls.querySelector('input')!;
const selects = Array.from(controls.querySelectorAll('select'));
const choices = Array.from(selects[0].options, option => option.value);
const columns = Array.from(comparison.querySelectorAll('tr'), row => ({
  row, cells: new Map(Array.from(row.querySelectorAll<HTMLElement>('[data-slug]'), cell => [cell.dataset.slug, cell])),
})).filter(group => group.cells.size);

function render(pair: string[]) {
  const visible = all.checked ? choices : pair;
  comparison.classList.toggle('paired', !all.checked);
  for (const heading of comparison.querySelectorAll<HTMLTableCellElement>('th[colspan]')) {
    heading.colSpan = visible.length;
  }
  selects.forEach((select, i) => {
    select.disabled = all.checked;
    select.value = pair[i];
    for (const option of select.options) option.disabled = option.value === pair[1-i];
  });
  for (const {row, cells} of columns) row.replaceChildren(...visible.map(slug => cells.get(slug)!));
}
const pair = new URLSearchParams(location.search).get('pair')?.split(',');
all.checked = pair?.[0] === 'all';
render(pair?.length === 2 && pair[0] !== pair[1] && pair.every(id => choices.includes(id)) ? pair : ['mc3r', 'mc4r']);
delete controls.dataset.needsJs;
controls.addEventListener('change', () => {
  const selected = selects.map(select => select.value);
  render(selected);
  const url = new URL(location.href);
  url.searchParams.set('pair', all.checked ? 'all' : selected.join(','));
  url.hash = comparison.id;
  history.replaceState(history.state, '', url);
});

export {};
