import { structureCsv } from '../lib/structure-csv';
// The explorer and the evidence table use the same static DOM contract.
function one<K extends keyof HTMLElementTagNameMap>(parent: ParentNode, selector: K): HTMLElementTagNameMap[K];
function one<T extends HTMLElement = HTMLElement>(parent: ParentNode, selector: string): T;
function one(parent: ParentNode, selector: string) { return parent.querySelector(selector)!; }
function many<K extends keyof HTMLElementTagNameMap>(parent: ParentNode, selector: K): NodeListOf<HTMLElementTagNameMap[K]>;
function many<T extends HTMLElement>(parent: ParentNode, selector: string): NodeListOf<T>;
function many(parent: ParentNode, selector: string) { return parent.querySelectorAll(selector); }

function setText(node: Element, value: string) {
  if (node.textContent !== value) node.textContent = value;
}

type Point = [number, number, number, string, string?, number?];
type Model = { id: string; peptide: string|null; receptor: Point[]; ligand: Point[] };
const root = one(document, '[data-module="structures"]');
type Fit = {
  full: number[]; close: number[];
  byId: Record<string, { matrix: number[][]; labels: string[]; partner?:string; gaps?:string[] }>;
};
const fit: Fit = JSON.parse(root.dataset.fit!);
const position = one<HTMLSelectElement>(root, '.position');
const motif = one<HTMLSelectElement>(root, '.motif');
const cores: Record<string,string[]> = JSON.parse(root.dataset.motifs!);
let yaw = 0, pitch = 0, pocket = false;
// Resolve only known atlas entries. Invalid pairs keep both default models.
const params = new URLSearchParams(location.search);
const requested = params.get('pair')?.split(',');
const pickers = [...many<HTMLSelectElement>(root, '.model > select')];
if (requested?.length === 2 && requested[0] !== requested[1]) {
  const matches = pickers.map((picker,i) => [...picker.options].find(o => o.dataset.slug === requested[i]));
  if (matches.every(Boolean)) {
    pickers.forEach((picker,i) => { picker.value = matches[i]!.value; });
    const site = [...position.options].find(o => o.dataset.site === params.get('site'));
    if (site) { position.value = site.value; pocket = true; }
    else {
      motif.value = params.get('motif') ?? '';
      if (motif.value) pocket = true;
    }
  }
}
function syncMotif() {
  motif.disabled = pickers.some(picker=>!cores[picker.value]);
  if (motif.disabled && motif.value) {
    motif.value = '';
    refresh(true);
  }
}
// Rotation changes only the projection. Avoid recalculating contacts and
// rewriting controls while dragging either canvas.
const views: Array<() => void> = [];
let pending = 0;
function redraw() {
  views.forEach(draw => draw());
}
const panels: Array<(clear:boolean)=>void> = [];
function refresh(clear = false) { panels.forEach(render=>render(clear)); }
for (const control of [motif, position]) {
  control.onchange = () => {
    (control === motif ? position : motif).value = '';
    if (control.value) pocket = true;
    refresh(true);
  };
}
syncMotif();
root.hidden = false;
for (const panel of many<HTMLElement>(root, '.model')) {
  const select = one(panel, 'select');
  const residue = one<HTMLSelectElement>(panel, '.peptide select');
  const canvas = one(panel, 'canvas');
  const ctx = canvas.getContext('2d')!;
  const status = one(panel, 'small');
  const details = one(panel, 'details');
  const list = one(panel, 'ol');
  const [zoom, reset] = many(panel, 'button');
  let model: Model | undefined, selected: Point | undefined;
  const marker = one(panel, '.marker');

  function draw() {
    ctx.clearRect(0, 0, 800, 800);
    if (!model) return;
    const { receptor, ligand } = model;
    const [x,y,z,radius] = pocket ? fit.close : fit.full;
    const scale = 365 / radius;
    const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
    const project = ([a,b,c]: Point) => {
      const u = (a-x)*cosYaw + (c-z)*sinYaw;
      const v = (c-z)*cosYaw - (a-x)*sinYaw;
      return {
        x:400 + u*scale, y:400 - ((b-y)*cosPitch - v*sinPitch)*scale,
        depth:v*cosPitch + (b-y)*sinPitch
      };
    };
    const ink = getComputedStyle(panel).getPropertyValue('--accent-strong').trim();
    const highlight = getComputedStyle(panel).color;
    const marks: { z:number; paint:()=>void }[] = [];
    ctx.lineCap = 'round';
    for (const chain of [receptor, ligand]) {
      const peptide = chain === ligand;
      const projected = chain.map(project);
      chain.forEach((p,i) => {
        const a = projected[i], prev = chain[i-1];
        const color = peptide ? '#ce652a' : ink;
        const chosen = residue.value
          ? (peptide ? p[3] : p[4]) === residue.value
          : p === selected || (peptide && p[3] === selected?.[4]);
        if (prev && Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]) < 4.5) {
          const b = projected[i-1];
          marks.push({ z:(a.depth+b.depth)/2, paint() {
            ctx.globalAlpha = peptide ? 1 : pocket ? (ligand.length ? .18 : .6) : .57 + .35*a.depth/radius;
            ctx.strokeStyle = color;
            ctx.lineWidth = peptide ? 12 : 6;
            ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(a.x,a.y); ctx.stroke();
          }});
        }
        if (peptide || p[4] || chosen) marks.push({ z:chosen ? Infinity : a.depth, paint() {
          ctx.globalAlpha = 1;
          ctx.fillStyle = peptide || !p[4] ? color : '#9271db';
          ctx.beginPath(); ctx.arc(a.x,a.y,peptide ? 13 : 8,0,2*Math.PI); ctx.fill();
          if (chosen) {
            ctx.strokeStyle = highlight; ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(a.x,a.y,20,0,2*Math.PI); ctx.stroke();
          }
        }});
      });
    }
    marks.sort((a,b) => a.z-b.z).forEach(m => m.paint());
  }

  views.push(draw);

  function update() {
    zoom.ariaPressed = String(pocket);
    for (const button of many(list, 'button')) {
      button.closest('li')!.hidden = !!residue.value && button.dataset.partner !== residue.value;
      button.ariaPressed = String(button.dataset.key === selected?.[3]);
    }
    draw();
  }
  panels.push(clear => {
    if (clear) { selected = undefined; residue.value = ''; }
    details.hidden = !model?.peptide;
    setText(marker, '');
    if (model?.peptide && motif.value) residue.value = cores[model.id][Number(motif.value)-1];
    if (model && residue.value) {
      const hits = model.receptor.filter(p=>p[4] === residue.value);
      setText(marker, residue.value + (hits.length
        ? ' · ' + hits.map(p=>p[3]).join(', ')
        : ' · No nearest-partner assignments within 4 Å'));
      details.hidden = !hits.length;
    } else if (model && position.value) {
      const label = fit.byId[model.id].labels[Number(position.value)];
      selected = model.receptor.find(p=>p[3] === label);
      const frame = fit.byId[model.id];
      if (!model.peptide) {
        const paired = pickers.some(picker=>picker.value===frame.partner);
        setText(marker, label + ' · unliganded' + (paired
          ? ' · Cα separation ' + frame.gaps![Number(position.value)] + ' Å from ' + frame.partner : ''));
      } else setText(marker, label + (selected?.[4] ? ' · within 4 Å of ' + selected[4] + ' (' + selected[5]!.toFixed(1) + ' Å)' : ' · outside 4 Å'));
    }
    else if (selected && selected[3] === params.get('residue'))
      setText(marker, selected[3] + ' · reference position');
    update();
  });
  residue.onchange = () => {
    motif.value = '';
    if (position.value) {
      const value = residue.value;
      position.value = '';
      refresh(true);
      residue.value = value;
    }
    selected = undefined;
    if (residue.value) pocket = true;
    list.scrollTop = 0;
    refresh();
  };
  reset.onclick = () => {
    yaw = pitch = 0; pocket = false; motif.value = ''; position.value = ''; refresh(true);
  };
  zoom.onclick = () => { pocket = !pocket; refresh(); };
  canvas.onkeydown = e => {
    switch (e.key) {
      case 'ArrowLeft': yaw -= .2; break;
      case 'ArrowRight': yaw += .2; break;
      case 'ArrowUp': pitch -= .2; break;
      case 'ArrowDown': pitch += .2; break;
      default: return;
    }
    e.preventDefault();
    redraw();
  };
  let lastX = 0, lastY = 0;
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId);
    lastX = e.clientX; lastY = e.clientY;
  };
  canvas.onpointermove = e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    yaw += (e.clientX-lastX)*.015; pitch += (e.clientY-lastY)*.015;
    lastX = e.clientX; lastY = e.clientY;
    pending ||= requestAnimationFrame(() => { pending = 0; redraw(); });
  };

  let revision = 0;
  async function load() {
    const request = ++revision;
    const id = select.value;
    model = undefined; selected = undefined; setText(marker, ''); draw();
    details.open = false; details.hidden = true;
    list.replaceChildren();
    residue.disabled = true;
    residue.replaceChildren(new Option(cores[id] ? 'All residues' : 'No bound peptide',''));
    setText(status, 'Loading coordinates…');
    try {
      const response = await fetch('/structures-data/' + id + '.json');
      const data: Model = await response.json();
      if (request !== revision) return;
      if (data.id !== id) throw Error();
      const { matrix } = fit.byId[id];
      for (const point of data.receptor.concat(data.ligand)) {
        const [x,y,z] = point;
        matrix.forEach(([a,b,c,t],i) => { point[i] = a*x+b*y+c*z+t; });
      }
      model = data;
      if (request === 1 && !position.value && !motif.value)
        selected = data.receptor.find(p=>p[3] === params.get('residue'));
      const contacts = data.receptor.filter(p => p[4]).sort((a,b) => a[5]! - b[5]!);
      for (const p of data.ligand) {
        const count = contacts.filter(q=>q[4] === p[3]).length;
        residue.add(new Option(p[3] + ' · ' + count, p[3]));
      }
      residue.disabled = !data.peptide;
      for (const point of contacts) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.key = point[3];
        button.dataset.partner = point[4]!;
        setText(button, point[3] + ' ↔ ' + point[4] + ' · ' + point[5]!.toFixed(1) + ' Å');
        button.onclick = () => {
          motif.value = '';
          const next = selected === point ? undefined : point;
          if (position.value) { position.value = ''; refresh(true); }
          residue.value = '';
          pocket = true;
          selected = next; refresh();
        };
        const item = document.createElement('li');
        item.append(button); list.append(item);
      }
      canvas.ariaLabel = select.selectedOptions[0].text + '. Rotate with arrow keys.';
      setText(status, !data.peptide
        ? 'PDB ' + id + ' · unliganded · cryo-EM · ' + data.receptor.length + ' modeled receptor residues'
        : 'PDB ' + id + (id === '6W25' ? ' · inactive · X-ray' :
        select.selectedOptions[0].dataset.active ? ' · active · cryo-EM' : ' · cryo-EM') + ' · peptide chain ' + data.peptide + ' · ' +
        data.ligand.length + ' modeled peptide residues · ' + contacts.length + ' receptor residues within 4 Å');
      refresh();
    } catch {
      if (request === revision) setText(status, 'Coordinates unavailable. Use the RCSB link above for ' + id + '.');
    }
  }
  select.onchange = () => { syncMotif(); void load(); refresh(); };
  void load();
}

new MutationObserver(redraw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',redraw);

// Keep the complete server-rendered atlas available without scripting.
const dashboard = one(document, '#structure-evidence');
const tools = one(dashboard, '.tools');
const search = one<HTMLInputElement>(tools, '[type=search]');
const [all, ...choices] = many<HTMLInputElement>(tools, '[name=receptor]');
const current = () => choices.find(input => input.checked) ?? all;
const filters = many(tools, 'select');
const [method, category, order] = filters;
const list = one(dashboard, '.complex-list');
const records = [...many<HTMLElement>(list, '.complex-row')];
const normalize = (value:string)=>value.toLowerCase().replace(/[-–]/g,' ').trim();
const selection = one(dashboard, '.selection');
const selectionLabel = one(selection, 'span');
const error = one(selection, '[role=alert]');
let visibleIds: string[] = [];
// Fetch metadata only on request. Keep the displayed order at click time.
for (const button of many(selection, 'button')) {
  button.onclick = async () => {
    const ids = visibleIds;
    const csv = button.dataset.format==='csv';
    setText(error, '');
    button.disabled = true;
    try {
      const response = await fetch('/structures/atlas.json');
      if (!response.ok) throw Error();
      const all: Array<{pdb_id:string}> = await response.json();
      const rows = ids.map(id=>all.find(row=>row.pdb_id===id)!);
      if (!rows.length || rows.some(row=>!row)) throw Error();
      const link = document.createElement('a');
      link.download = 'melanocortin-selection.'+button.dataset.format;
      link.href = URL.createObjectURL(new Blob([csv ? structureCsv(rows) : JSON.stringify(rows,null,2)+'\n'],
        {type:csv?'text/csv;charset=utf-8':'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    } catch {
      setText(error, 'Download failed. Retry or use the full atlas below.');
    } finally { button.disabled = false; }
  };
}

let sortedBy = 'atlas';
let rows = records;
function filterEvidence() {
  const terms = normalize(search.value).split(/\s+/);
  const papers = new Set<string>();
  // Count matches before filtering by receptor, so other choices remain comparable.
  const counts: Record<string, number> = {};
  const receptor = current().value;
  visibleIds = [];
  const key = order.value;
  if (key !== sortedBy) {
    const direction = key === 'year' ? -1 : 1;
    rows = key === 'atlas' ? records : records.slice().sort((a,b) =>
      direction * (Number(a.dataset[key]) - Number(b.dataset[key])));
    list.replaceChildren(...rows);
    sortedBy = key;
  }
  for (const row of rows) {
    const data = row.dataset;
    const id = data.receptor!;
    const text = normalize(data.search!);
    const match = (!category.value || category.value === data.category) &&
      (!method.value || method.value === data.method) && terms.every(term => text.includes(term));
    if (match) counts[id] = (counts[id] || 0) + 1;
    const hidden = !match || (!!receptor && receptor !== id);
    if (row.hidden !== hidden) row.hidden = hidden;
    if (!hidden) {
      visibleIds.push(data.pdb!);
      if (data.pmid) papers.add(data.pmid);
    }
  }
  for (const input of choices) setText(input.nextElementSibling!, String(counts[input.value] || 0));
  const total = visibleIds.length;
  selection.hidden = !total || (total===records.length && order.value==='atlas');
  setText(selectionLabel, 'Download current results ('+total+')');
  setText(error, '');
  setText(one(tools, '[role="status"]'), total
    ? total + (total===1?' structure':' structures') + ' · ' + papers.size + (papers.size===1?' indexed paper':' indexed papers')
    : 'No matches. Try a different term or clear filters.');
}
// Match incoming links against available options. Keep the 3D comparison
// parameters and fragment intact when sharing a filtered dashboard.
(choices.find(input => input.value === params.get('receptor')) ?? all).checked = true;
for (const field of filters) {
  const value = params.get(field.name);
  if (value && [...field.options].some(o=>o.value===value)) field.value = value;
}
search.value = params.get('q') ?? '';
function updateEvidence() {
  filterEvidence();
  const url = new URL(location.href);
  for (const field of [search, current(), ...filters]) {
    const key = field.name || 'q';
    if (!field.value || (field===order && field.value==='atlas')) url.searchParams.delete(key);
    else url.searchParams.set(key,field.value);
  }
  if (url.href!==location.href) history.replaceState(history.state,'',url);
}
tools.oninput = updateEvidence;
one(tools, 'button').onclick = () => {
  all.checked = true;
  search.value = method.value = category.value = '';
  order.value = 'atlas';
  updateEvidence();
  search.focus();
};
filterEvidence();
tools.hidden = false;
