import { assayView } from '../lib/assay-view';
import { setToolQuery } from '../lib/tool-url';

const table = document.querySelector<HTMLTableElement>('#selectivity-values')!;
assayView(table, table.dataset.default);
const status = document.getElementById('sv-status')!;
for (const button of document.querySelectorAll<HTMLButtonElement>('#sv-picker [data-pick]')) {
  button.onclick = () => {
    const id = button.value;
    setToolQuery({ ligand:id, compare:null, metric:null, min:null, max:null });
    status.textContent = button.innerText + ' selected.';
    document.getElementById('fig-selectivity-' + id)?.focus();
  };
}
const anchor = document.getElementById(location.hash.slice(1));
if (anchor?.id.startsWith('fig-selectivity-')) anchor.scrollIntoView();
