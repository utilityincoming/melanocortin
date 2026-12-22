// Disclosure pattern: a real <button aria-expanded> toggles its answer.
// Answers use hidden="until-found", so find-in-page and fragment links still
// reveal them; `beforematch` keeps the button state in sync when that happens.
for (const list of document.querySelectorAll<HTMLElement>('[data-faq]')) {
  const sync = (button: HTMLButtonElement, open: boolean) => {
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    button.setAttribute('aria-expanded', String(open));
    if (open) panel.removeAttribute('hidden');
    else panel.setAttribute('hidden', 'until-found');
  };
  for (const button of list.querySelectorAll<HTMLButtonElement>('.faq-toggle')) {
    button.addEventListener('click', () => sync(button, button.getAttribute('aria-expanded') !== 'true'));
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    panel.addEventListener('beforematch', () => sync(button, true));
  }
}

export {};
