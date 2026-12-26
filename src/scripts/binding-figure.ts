// Cell links in the binding matrix. The desktop drawing and its phone layout
// each carry a full set; only one is displayed, so each keeps its own roving
// tab stop and arrow keys move within the drawing they started in.
const panel = document.querySelector<HTMLElement>('.matrix-reading')!;
const sources = panel.querySelector<HTMLElement>('[data-sources-list]')!;
const link = panel.querySelector<HTMLAnchorElement>('[data-cell]')!;
const all = Array.from(document.querySelectorAll<SVGAElement>('.matrix-hit'));
for (const figure of new Set(all.map(hit => hit.ownerSVGElement))) {
  const hits = all.filter(hit => hit.ownerSVGElement === figure);
  let current = hits[0];
  for (const [index, hit] of hits.entries()) {
    hit.setAttribute('tabindex', index === 0 ? '0' : '-1');
    function show() {
      panel.hidden = false;
      panel.querySelector('[role=status]')!.textContent = hit.getAttribute('aria-label');
      link.href = '/binding-matrix' + hit.getAttribute('href')!;
      sources.replaceChildren(...(hit.dataset.sources?.split(' ') ?? []).map(id => {
        const source = document.createElement('a');
        source.href = 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/';
        source.textContent = 'PMID ' + id;
        return source;
      }));
    }
    hit.addEventListener('focus', () => {
      current.setAttribute('tabindex', '-1');
      hit.setAttribute('tabindex', '0');
      current = hit;
      show();
    });
    hit.addEventListener('pointerenter', show);
    hit.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let row = Number(hit.dataset.row), col = Number(hit.dataset.col);
      switch (event.key) {
        case 'ArrowRight': col++; break;
        case 'ArrowLeft': col--; break;
        case 'ArrowDown': row++; break;
        case 'ArrowUp': row--; break;
        default: return;
      }
      event.preventDefault();
      hits.find(cell => Number(cell.dataset.row) === row && Number(cell.dataset.col) === col)?.focus();
    });
  }
}

export {};
