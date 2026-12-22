const menu = document.querySelector<HTMLDetailsElement>('.site-nav details')!;
const desktop = matchMedia('(min-width: 48rem)');
menu.querySelector('form')!.hidden = false;
menu.addEventListener('toggle', () => {
  if (menu.open && desktop.matches) menu.querySelector('input')!.focus();
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary')!.focus();
  }
});
function dismiss(event: Event) {
  if (menu.open && !menu.contains(event.target as Node)) menu.open = false;
}
document.addEventListener('click', dismiss);
document.addEventListener('focusin', dismiss);

export {};
