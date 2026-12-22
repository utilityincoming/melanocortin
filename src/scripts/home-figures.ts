import { releaseCurve } from '../components/home/release';

// All measurements, descriptions and sources are present at build time.
function group<T extends Element = HTMLElement>(root: Element, selector: string) {
  return Array.from(root.querySelectorAll<T>(selector));
}
function select(items: Element[], index: number) {
  items.forEach((item, i) => item.setAttribute('aria-pressed', String(i === index)));
}
function show(items: HTMLElement[], index: number) {
  items.forEach((item, i) => { item.hidden = i !== index; });
}
function controls(root: Element, selector: string, click: (index: number) => void) {
  const buttons = group<HTMLButtonElement>(root, selector);
  buttons.forEach((button, i) => {
    button.disabled = false;
    button.addEventListener('click', () => click(i));
  });
  return buttons;
}
function graphic(root: Element, click: (i: number) => void) {
  const cells = group<SVGGElement>(root, 'g[role=button]');
  cells.forEach((cell, i) => {
    cell.tabIndex = 0;
    cell.addEventListener('click', () => click(i));
    cell.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        click(i);
      }
    });
  });
  return cells;
}

for (const root of group(document.body, '.sequence-preview, [data-tool=selectivity], [data-tool=explorer]')) {
  const panels = group(root, '[data-panel]');
  const buttons = controls(root, '.preview-controls button', i => {
    select(buttons, i);
    show(panels, i);
  });
  for (const panel of panels) {
    const dials = controls(panel, '.dial-targets button', i => {
      select(dials, i);
      show(group(panel, '[data-dial]'), i);
    });
  }
}

function matrix(root: Element) {
  const notes = group(root, '[data-cell-notes] p');
  const summary = root.querySelector('[aria-live]')!;
  let pinned = -1;
  function highlight(index: number) {
    show(notes, index + 1);
    cells.forEach((cell, i) => cell.classList.toggle('is-active', i === index));
  }
  const cells = graphic(root, i => {
    pinned = pinned === i ? -1 : i;
    select(cells, pinned);
    summary.textContent = cells[pinned]?.getAttribute('aria-label') ?? '';
    highlight(i);
  });
  cells.forEach((cell, i) => {
    cell.onfocus = () => highlight(i);
    cell.onpointerenter = () => highlight(i);
    cell.onpointerleave = () => highlight(document.activeElement === cell ? i : pinned);
    cell.onblur = () => highlight(pinned);
  });
}

function atlas(root: Element) {
  let selected = 0;
  const cuts = group(root, '[data-cut]');
  const organs = group(root, '[data-active]');
  const notes = group(root, '.atlas-readout');
  const enzymes = controls(root, '.preview-controls button', i => choose(i ? 2 : 0));
  const targets = controls(root, '.atlas-targets button', choose);
  function highlight(index: number) {
    const enzyme = Number(targets[index].dataset.enzyme);
    cuts.forEach((cut, i) => cut.style.display = i === enzyme ? '' : 'none');
    cuts[enzyme].removeAttribute('display');
    organs.forEach((organ, i) => organ.dataset.active = String(index === i));
    show(notes, index);
  }
  function choose(index: number) {
    selected = index;
    select(targets, index);
    select(enzymes, Number(targets[index].dataset.enzyme));
    highlight(index);
  }
  targets.forEach((button, i) => {
    button.onfocus = () => highlight(i);
    button.onpointerenter = e => { if (e.pointerType !== 'touch') highlight(i); };
    button.onblur = button.onpointerleave = () => highlight(selected);
  });
}

function pipeline(root: Element) {
  const rows = group(root, 'li.pipeline-lane');
  const note = root.querySelector('.pipeline-readout')!;
  let pinned = -1;
  function reveal(index: number) {
    rows.forEach((row, i) => {
      row.querySelector<HTMLElement>('.pipeline-tooltip')!.hidden = i !== index;
      row.querySelector('.preview-node')!.setAttribute('r', i === index ? '8' : '5.5');
    });
    const row = rows[index];
    note.textContent = row
      ? row.querySelector('strong')!.textContent + ' · ' + row.querySelector('.pipeline-tooltip')!.textContent
      : rows.filter(r => !r.hidden).length + ' programs shown. Select a program for its lead indication.';
  }
  const programs = controls(root, '.pipeline-program', i => {
    pinned = pinned === i ? -1 : i;
    select(programs, pinned);
    reveal(pinned);
  });
  rows.forEach((row, i) => {
    row.onpointerenter = programs[i].onfocus = () => reveal(i);
    row.onpointerleave = programs[i].onblur = () => reveal(pinned);
  });
  const filters = controls(root, '.preview-controls button', i => {
    select(filters, i);
    const id = filters[i].textContent!;
    rows.forEach(row => row.hidden = i !== 0 && !row.dataset.targets!.split(' ').includes(id));
    pinned = -1;
    select(programs, pinned);
    reveal(pinned);
  });
}

matrix(document.querySelector('[data-tool=binding-matrix]')!);
atlas(document.querySelector('.atlas')!);
pipeline(document.querySelector('.pipeline-preview')!);
const slider = document.querySelector<HTMLInputElement>('.release-control input')!;
slider.disabled = false;
slider.oninput = () => {
  const root = slider.closest('.tool-preview')!;
  const curve = releaseCurve(slider.valueAsNumber);
  const line = root.querySelector('polyline')!;
  line.setAttribute('points', curve.points);
  line.setAttribute('class', 'preview-stroke ' + curve.color);
  root.querySelector('[aria-live]')!.textContent = curve.text;
  slider.setAttribute('aria-valuetext', slider.value + '% sustained-release profile');
};
const sunlight = document.querySelector<HTMLInputElement>('.story-control input')!;
sunlight.disabled = false;
sunlight.oninput = () => {
  sunlight.closest('.story-art')!.querySelector<SVGElement>('g.mc2')!.style.opacity =
    String(0.25 + sunlight.valueAsNumber * 0.0075);
  sunlight.setAttribute('aria-valuetext', sunlight.value + '% illustration intensity');
};
