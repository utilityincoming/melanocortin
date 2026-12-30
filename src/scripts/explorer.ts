import { missingRecord } from '../lib/record-labels';
import { setToolQuery } from '../lib/tool-url';

import type { Action } from '../data/ligands';
interface Ligand {
  id: string; name: string; kind: string; note: string; href?: string; structured?: boolean;
  actions: Record<string, Action>;
}
interface RecLite { id: string; fn: string; tag: string; }
interface Data {
  ligands: Ligand[];
  receptors: RecLite[];
  actionLabel: Record<string, string>;
}

const el = document.getElementById('ex-data');
if (el) {
  const data: Data = JSON.parse(el.textContent || '{}');
  const detail = document.getElementById('selection')!;
  const compare = document.querySelector<HTMLSelectElement>('#compare')!;
  const reset = document.getElementById('reset')!;
  const jump = document.getElementById('jump')!;
  const note = document.getElementById('pair-note')!;
  const marks = document.querySelectorAll<HTMLElement>('#ex-detail [data-atlas]');
  const links = document.querySelectorAll<HTMLAnchorElement>('.pair-links a');
  const initialDetail = detail.innerHTML;
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function clearSel() {
    document.querySelectorAll('.row-sel').forEach((n) => n.classList.remove('row-sel'));
    document.querySelectorAll('.col-sel').forEach((n) => n.classList.remove('col-sel'));
    document.querySelectorAll('.ex-head, .ex-lig').forEach((n) => n.setAttribute('aria-pressed', 'false'));
  }
  const status = document.getElementById('ex-status')!;
  let announcement = '';

  function row(label: string, body: string) {
    return `<div class="mt-1"><span class="font-mono text-xs uppercase tracking-wide" style="color:var(--accent)">${label}</span> ${body}</div>`;
  }

  const profile = (l: Ligand) => l.href ? `<a class="quiet" href="${l.href}">${esc(l.name)}</a>` : esc(l.name);
  const receptorLink = (id: string) => `<a class="quiet" href="/receptors/${id.toLowerCase()}">${id}</a>`;

  function selectLigand(l: Ligand, peer?: Ligand) {
    const selected = peer ? [l, peer] : [l];
    for (const entry of selected) {
      document.querySelector(`tr[data-row="${entry.id}"]`)?.classList.add('row-sel');
    }
    document.querySelector(`.ex-lig[data-ligand="${l.id}"]`)?.setAttribute('aria-pressed', 'true');
    for (const option of compare.options) option.disabled = option.value === l.id;
    compare.value = peer?.id ?? '';
    announcement = selected.map(entry => entry.name).join(' and ') + ' selected.';
    const rows = data.receptors.map(r => {
      const cells = selected.map(entry => {
        const action = entry.actions[r.id];
        return `<td>${action ? data.actionLabel[action] : missingRecord}</td>`;
      });
      return `<tr><th scope="row">${receptorLink(r.id)}</th>${cells.join('')}</tr>`;
    });
    detail.innerHTML = (peer ? '' : `<p class="mb-3">${esc(l.note)}</p>`) +
      `<table class="w-full table-fixed text-center"><caption class="sr-only">Activity by receptor</caption>
        <thead><tr><th scope="col" class="w-16">Target</th>${selected.map(entry => `<th scope="col">${profile(entry)}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('')}</tbody></table>` +
      selected.filter(l=>l.structured).map(l=>`<a class="quiet mt-2 block" href="/structures?q=${encodeURIComponent(l.name)}#receptor-structures">${esc(l.name)} structures</a>`).join('');
  }

  function selectReceptor(rid: string) {
    const r = data.receptors.find((x) => x.id === rid);
    if (!r) return;
    document.querySelector(`.ex-head[data-receptor="${rid}"]`)?.classList.add('col-sel');
    document.querySelector(`.ex-head[data-receptor="${rid}"]`)?.setAttribute('aria-pressed', 'true');
    const ligandCount = data.ligands.filter((l) => l.actions[rid]).length;
    announcement = `${r.id} selected. ${ligandCount} compounds listed.`;
    document.querySelectorAll(`td[data-receptor="${rid}"]`).forEach((n) => n.classList.add('col-sel'));
    const group = (label: string, test: (a: Action) => boolean) => {
      const names = data.ligands
        .filter((l) => test(l.actions[rid]))
        .map(profile)
        .join(', ');
      return names ? row(label, `<span class="text-[var(--text-muted)]">${names}</span>`) : '';
    };
    detail.innerHTML =
      `<p class="font-serif text-xl font-semibold tracking-tight">${r.id} <span class="ml-1 align-middle text-xs font-normal uppercase tracking-wide text-[var(--text-muted)]">${esc(r.tag)}</span></p>` +
      `<p class="mt-2 leading-relaxed text-[var(--text-muted)]">${esc(r.fn)} <a href="/receptors/${rid.toLowerCase()}" class="quiet">Receptor page →</a></p>` +
      `<div class="mt-4 text-sm">` +
      group('Agonists', (a) => a === 'agonist') +
      group('Weaker agonists', (a) => a === 'weaker') +
      group(data.actionLabel.unclassified, (a) => a === 'unclassified') +
      group('Antagonists', (a) => a === 'antagonist') +
      group('Inverse agonists', (a) => a === 'inverse') +
      `</div>`;
  }

  function restoreView() {
    const params = new URLSearchParams(window.location.search);
    const ligand = data.ligands.find(l => l.id === params.get('ligand'));
    const peer = data.ligands.find(l => l !== ligand && l.id === params.get('compare'));
    const receptor = data.receptors.find(r => r.id === params.get('receptor')?.toUpperCase());
    clearSel();
    announcement = '';
    compare.value = '';
    compare.parentElement!.hidden = !ligand;
    if (ligand) selectLigand(ligand, peer);
    else if (receptor) selectReceptor(receptor.id);
    else detail.innerHTML = initialDetail;

    const target = document.getElementById(location.hash.slice(1));
    const pair = target?.querySelector<HTMLAnchorElement>(':scope > .record-dot');
    const entry = data.ligands.find(l => l.id === target?.closest('tr')?.dataset.row);
    const rid = target?.dataset.receptor;
    const focus = pair ? rid : (ligand ? undefined : receptor?.id);
    matrix.querySelector('.pair-head')?.classList.remove('pair-head');
    if (pair) matrix.querySelector(`.ex-head[data-receptor="${rid}"]`)?.classList.add('pair-head');
    for (const mark of marks) mark.hidden = mark.dataset.atlas !== focus;
    for (const link of links) {
      link.hidden = !pair || (link.dataset.origin
        ? link.dataset.origin !== entry?.id
        : link.dataset.pair !== target?.id);
    }
    note.replaceChildren();
    if (pair && entry && rid) {
      announcement = pair.getAttribute('aria-label')!;
      if (!ligand && !receptor) detail.replaceChildren();
      note.innerHTML = `<p class="font-medium">${profile(entry)} · ${receptorLink(rid)}</p>
        <p class="actions mt-2 flex items-center gap-2">${esc(pair.dataset.action!)}</p>`;
      note.lastElementChild!.prepend(pair.querySelector('.dot')!.cloneNode(true));
    }
    jump.hidden = reset.hidden = !announcement;
    jump.textContent = announcement + ' ↓';
    if (announcement || status.textContent) status.textContent = announcement || 'Selection cleared';
  }

  jump.addEventListener('click', () => document.getElementById('ex-detail')!.focus());
  compare.addEventListener('change', () => {
    setToolQuery({ compare: compare.value || null });
    restoreView();
  });
  reset.addEventListener('click', () => {
    setToolQuery({ ligand: null, receptor: null, compare: null });
    restoreView();
    document.getElementById('ex-detail')!.focus();
  });

  // Keep individual cell links accessible without requiring a Tab per pair.
  const matrix = document.querySelector<HTMLTableElement>('.ex-matrix')!;
  const pairs = matrix.querySelectorAll<HTMLAnchorElement>('.record-dot');
  let active = matrix.querySelector<HTMLAnchorElement>('td:target .record-dot') ?? pairs[0];
  for (const pair of pairs) pair.tabIndex = pair === active ? 0 : -1;
  function setActive(pair: HTMLAnchorElement) {
    active.tabIndex = -1;
    active = pair;
    active.tabIndex = 0;
  }
  matrix.addEventListener('focusin', event => {
    if (event.target instanceof HTMLAnchorElement) setActive(event.target);
  });
  window.addEventListener('hashchange', () => {
    restoreView();
    const pair = matrix.querySelector<HTMLAnchorElement>('td:target .record-dot');
    if (!pair) return;
    if (document.activeElement === active) pair.focus({ preventScroll: true });
    else setActive(pair);
  });
  matrix.addEventListener('keydown', event => {
    if (event.target !== active || event.altKey || event.ctrlKey || event.metaKey) return;
    let row = active.closest('tr')!.rowIndex;
    let col = active.closest('td')!.cellIndex;
    switch (event.key) {
      case 'ArrowRight': col++; break;
      case 'ArrowLeft': col--; break;
      case 'ArrowDown': row++; break;
      case 'ArrowUp': row--; break;
      default: return;
    }
    event.preventDefault();
    matrix.rows[row]?.cells[col]?.querySelector('a')?.focus();
  });

  for (const button of matrix.querySelectorAll<HTMLButtonElement>('button[data-view-param]')) {
    button.disabled = false;
    button.addEventListener('click', () => {
      setToolQuery({ compare: null, receptor: button.dataset.receptor ?? null, ligand: button.dataset.ligand ?? null });
      restoreView();
    });
  }
  window.addEventListener('popstate', restoreView);
  restoreView();
}
