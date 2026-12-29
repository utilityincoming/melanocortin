export {};
const root = document.querySelector<HTMLElement>('[data-module="cross-receptor"]')!;
const controls = root.querySelector<HTMLElement>('.controls')!;
const [ligand,a,b,site] = controls.querySelectorAll('select');
const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-ligand]'));
const status = controls.querySelector<HTMLElement>('[role=status]')!;
const link = controls.querySelector<HTMLAnchorElement>('.pair')!;
const url = new URL(location.href);

for (const field of [ligand,a,b,site]) {
  const value = url.searchParams.get(field.name);
  if (value && Array.from(field.options).some(o=>o.value===value)) field.value = value;
}
if (a.value===b.value) b.value = a.value==='MC4R'?'MC1R':'MC4R';
let previous = [a.value,b.value];

function render(changed?: HTMLSelectElement) {
  if (a.value===b.value) {
    if (changed===b) a.value=previous[1];
    else b.value=previous[0];
  }
  previous = [a.value,b.value];
  const group = groups.find(g=>g.dataset.ligand===ligand.value)!;
  for (const g of groups) g.hidden = g!==group;
  const rows = Array.from(group.querySelectorAll<HTMLElement>('[data-rid]'));
  for (const row of rows) {
    const side = row.dataset.rid===a.value ? 'A' : row.dataset.rid===b.value ? 'B' : '';
    row.toggleAttribute('data-side',!!side);
    row.querySelector('.side')!.textContent = side;
    for (const cell of row.querySelectorAll<HTMLElement>('[data-site]'))
      cell.classList.toggle('marked',!!side && cell.dataset.site===site.value);
  }
  const selected = previous.map(id=>rows.find(row=>row.dataset.rid===id)!);
  const [x,y] = selected.map(row=>Number(row.dataset.ki));
  let summary = group.dataset.matched==='yes'
    ? 'A matched Kᵢ is missing for this pair.' : 'No matched human Kᵢ comparison.';
  if (x>0 && y>0) {
    const ratio = Math.max(x,y)/Math.min(x,y);
    summary = x===y ? 'Equal Kᵢ values in this panel.' :
      'Kᵢ is '+Number(ratio.toPrecision(3))+'× lower at '+(x<y?a.value:b.value)+' than at '+(x<y?b.value:a.value)+'.';
  }
  const keys = selected.map(row=>row.querySelector<HTMLElement>('.trace')?.dataset.key);
  link.hidden = !keys.every(Boolean);
  if (!link.hidden) link.href='/structures?pair='+keys.join(',')+'&site='+site.value+'#structure-explorer';
  else {
    link.removeAttribute('href');
    summary += ' No aligned model for '+previous.filter((_,i)=>!keys[i]).join(' or ')+'.';
  }
  status.textContent = summary;
  if (changed) {
    for (const field of [ligand,a,b,site]) url.searchParams.set(field.name,field.value);
    history.replaceState(history.state,'',url);
  }
}
for (const field of [ligand,a,b,site]) field.onchange = ()=>render(field);
render();
controls.hidden = false;
