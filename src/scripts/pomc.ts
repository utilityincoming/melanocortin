const tree = document.querySelector<HTMLElement>('.pomc-tree')!;
const nodes = [...tree.querySelectorAll<HTMLButtonElement>('[data-node]')];
const tissues = [...document.querySelectorAll<HTMLButtonElement>('[data-tissue]')];
const detail = document.getElementById('pomc-detail')!;
const routes = [...detail.querySelectorAll<HTMLElement>('[data-route]')];
const status = document.getElementById('pomc-status')!;

function rove(button: HTMLButtonElement) {
  for (const node of nodes) node.tabIndex = node === button ? 0 : -1;
}

function render() {
  const params = new URLSearchParams(location.search);
  const tissue = tissues.find(t => t.value === params.get('tissue')) ?? tissues.find(t => t.dataset.pc2 === 'true')!;
  const target = document.getElementById(location.hash.slice(1));
  const id = target?.closest<HTMLElement>('[data-route]')?.dataset.route ?? params.get('peptide');
  const active = nodes.find(n => n.value === id) ?? nodes.find(n => n.value === 'a-msh')!;
  const route = routes.find(r => r.dataset.route === active.value)!;
  const path = route.dataset.path!.split(' ');
  const restricted = tissue.dataset.pc2 === 'false';
  tree.classList.toggle('no-pc2', restricted);
  detail.classList.toggle('restricted', restricted);
  for (const t of tissues) t.setAttribute('aria-pressed', String(t === tissue));
  for (const note of document.querySelectorAll<HTMLElement>('[data-context]'))
    note.toggleAttribute('data-active', note.dataset.context === tissue.value);
  for (const r of routes) r.toggleAttribute('data-active', r === route);
  for (const node of nodes) {
    node.setAttribute('aria-pressed', String(node === active));
    node.parentElement!.toggleAttribute('data-traced', path.includes(node.value));
  }
  rove(active);
  status.textContent = tissue.firstChild!.textContent + ' selected (' + tissue.querySelector('span')!.textContent +
    '). ' + route.querySelector('h3')!.textContent + ' selected.' +
    (restricted && route.querySelector('.limit') ? ' This branch requires PC2.' : '');
}

function select(peptide: string, tissue?: string) {
  const url = new URL(location.href);
  url.hash = '';
  url.searchParams.set('tissue', tissue ?? tissues.find(t => t.ariaPressed === 'true')!.value);
  url.searchParams.set('peptide', peptide);
  if (url.href !== location.href) history.pushState(history.state, '', url);
  render();
}
for (const t of tissues) t.onclick = () => select(nodes.find(n => n.ariaPressed === 'true')!.value, t.value);
for (const node of nodes) node.onclick = () => {
  select(node.value);
  if (matchMedia('(width < 48rem)').matches) detail.focus();
};
detail.addEventListener('click', e => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#peptide-"]');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  select(link.hash.slice('#peptide-'.length));
  detail.focus();
});
document.getElementById('return-tree')!.onclick = () => nodes.find(n => n.tabIndex === 0)!.focus();
tree.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const current = e.target as HTMLButtonElement;
  const i = nodes.indexOf(current);
  if (i < 0) return;
  const item = current.parentElement!;
  const moves: Record<string, HTMLButtonElement | undefined | null> = {
    ArrowDown: nodes[i + 1], ArrowUp: nodes[i - 1], Home: nodes[0], End: nodes[nodes.length - 1],
    ArrowRight: item.querySelector(':scope > ul > li > button'),
    ArrowLeft: item.parentElement?.closest('li')?.querySelector(':scope > button'),
  };
  if (!Object.hasOwn(moves, e.key)) return;
  e.preventDefault();
  const next = moves[e.key];
  if (next) { rove(next); next.focus(); }
});
window.addEventListener('popstate',render);
function restoreFragment() {
  render();
  // A citation backlink may refer to a previously hidden peptide record.
  const anchor = document.getElementById(location.hash.slice(1));
  if (anchor?.closest('[data-route]')) anchor.scrollIntoView();
}
window.addEventListener('hashchange',restoreFragment);
restoreFragment();

export {};
