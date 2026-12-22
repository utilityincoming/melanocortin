// Citations use the permanent URL. Share only selections the controls
// actually accepted, excluding tracking parameters and unrelated fragments.
function viewUrl() {
  const url = new URL(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href);
  for (const control of document.querySelectorAll<HTMLButtonElement | HTMLSelectElement | HTMLInputElement>(
    'button[data-view-param][aria-pressed="true"], select[data-view-param], input[type="range"][data-view-param], input[type="search"][data-view-param]'
  )) {
    if (control.value) url.searchParams.set(control.dataset.viewParam!, control.value);
  }
  const study = document.querySelector<HTMLElement>('#study');
  new URLSearchParams(study?.dataset.view).forEach((value, key) => url.searchParams.set(key, value));
  const sort = document.querySelector<HTMLElement>("[data-key][aria-sort]");
  if (sort) {
    url.searchParams.set("sort", sort.dataset.key!);
    url.searchParams.set("order", sort.ariaSort === "descending" ? "desc" : "asc");
  }
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('td[id^="cell-"], td[id^="pair-"], .program[id^="stage-"], #pipeline-changelog li[id], .system-path[id], .variant-record[id]')) url.hash = target.id;
  return url.href;
}

for (const group of document.querySelectorAll('[data-page-citation]')) {
  const status = group.querySelector('[role="status"]')!;
  for (const field of group.querySelectorAll<HTMLTextAreaElement>('textarea')) field.hidden = true;
  for (const button of group.querySelectorAll<HTMLButtonElement>('[data-citation-target]')) {
    button.hidden = false;
    const field = group.querySelector<HTMLTextAreaElement>(`[data-citation-format="${button.dataset.citationTarget}"]`)!;
    button.addEventListener('click', async () => {
      const view = button.dataset.citationTarget === 'view';
      if (view) field.value = viewUrl();
      try {
        await navigator.clipboard.writeText(field.value);
        field.hidden = true;
        status.textContent = view ? 'View link copied.' : button.dataset.citationTarget === 'bibtex' ? 'BibTeX copied.' : 'Citation copied.';
      } catch {
        field.hidden = false;
        field.focus();
        field.select();
        status.textContent = 'Text selected. Use your device’s copy command.';
      }
    });
  }
}

export {};
