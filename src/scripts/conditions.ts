const form = document.querySelector<HTMLFormElement>('.finder form')!;
const search = form.querySelector('input')!;
const topic = form.querySelector('select')!;
const reset = form.querySelector<HTMLButtonElement>('[type=reset]')!;
const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
const list = document.getElementById('condition-list')!;
const groups = [...list.querySelectorAll<HTMLElement>('section[data-tier]')].map(section => {
  const link = document.querySelector<HTMLAnchorElement>(`.finder a[data-tier="${section.dataset.tier}"]`)!;
  const rows = [...section.querySelectorAll<HTMLElement>('[data-topic]')];
  return { section, link, rows };
});
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9α-ω]/g, '');
function filter() {
  const terms = search.value.split(/\s+/).map(normalize);
  let count = 0;
  for (const { section, link, rows } of groups) {
    let visible = 0;
    for (const row of rows) {
      const text = normalize(row.dataset.search!);
      row.hidden = (!!topic.value && row.dataset.topic !== topic.value) || !terms.every(term => text.includes(term));
      if (!row.hidden) visible++;
    }
    section.hidden = link.hidden = !visible;
    link.lastElementChild!.textContent = String(visible);
    link.querySelectorAll('i').forEach((mark, index) => mark.hidden = index >= visible);
    count += visible;
  }
  submit.querySelector('span')!.textContent = count ? `View ${count} ${count === 1 ? 'entry' : 'entries'}` : 'No matches';
  submit.disabled = !count;
  reset.disabled = !search.value && !topic.value;
  document.getElementById('empty-conditions')!.hidden = count > 0;
}
function update(clearHash = true) {
  const url = new URL(location.href);
  if (clearHash) url.hash = '';
  for (const field of [search, topic]) {
    if (field.value) url.searchParams.set(field.name, field.value);
    else url.searchParams.delete(field.name);
  }
  history.replaceState(history.state, '', url);
  filter();
}
function restore() {
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') ?? '';
  topic.value = params.get('topic') ?? '';
  if (!topic.value) topic.value = '';
  filter();
  // Article contents and older bookmarks must always reach their section.
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest('#condition-list section[hidden]')) {
    search.value = topic.value = '';
    update(false);
    target.scrollIntoView();
  }
}
form.addEventListener('input', () => update());
form.addEventListener('reset', event => {
  event.preventDefault();
  search.value = topic.value = '';
  update();
  search.focus({ preventScroll: true });
});
form.addEventListener('submit', event => {
  event.preventDefault();
  location.hash = list.id;
  list.focus();
});
window.addEventListener('popstate', restore);
window.addEventListener('hashchange', restore);
delete form.dataset.needsJs;
restore();

export {};
