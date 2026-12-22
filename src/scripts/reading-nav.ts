const menu = document.querySelector<HTMLDetailsElement>('.reading-nav details');
if (menu) {
  const entries = Array.from(menu.querySelectorAll('a'), link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))!
  }));
  function highlight() {
    const current = entries.filter(e => e.heading.getBoundingClientRect().top <= 165).at(-1) ?? entries[0];
    for (const entry of entries) {
      if (entry === current) entry.link.setAttribute('aria-current', 'location');
      else entry.link.removeAttribute('aria-current');
    }
  }
  menu.addEventListener('click', event => {
    if ((event.target as Element).closest('a')) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape') { menu.open = false; menu.querySelector('summary')?.focus(); }
  });
  let scheduled = false;
  window.addEventListener('scroll', () => {
    if (!menu.open && !location.hash) return;
    if (!scheduled) requestAnimationFrame(() => { highlight(); scheduled = false; });
    scheduled = true;
  }, { passive: true });
  // No synchronous layout of every section on initial navigation.
  menu.addEventListener('toggle', () => { if (menu.open) highlight(); });
  if (location.hash) requestAnimationFrame(highlight);
}

export {};
