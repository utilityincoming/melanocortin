/** Keep unrelated parameters and fragments when recording an in-page selection. */
export function setToolQuery(values: Record<string, string | null>, replace = false): void {
  const url = new URL(window.location.href);
  // A new selection supersedes the previous record. Otherwise a stale cell
  // fragment can clear the new filters when the reader reloads the page.
  if (!replace && /^#(cell-|pair-|fig-selectivity-)/.test(url.hash)) url.hash = '';
  for (const [key, value] of Object.entries(values)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  if (url.href === window.location.href) return;
  if (replace) history.replaceState(history.state, '', url);
  else history.pushState(history.state, '', url);
  window.dispatchEvent(new Event('toolchange'));
}
