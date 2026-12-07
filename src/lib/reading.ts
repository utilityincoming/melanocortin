import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

type Element = DefaultTreeAdapterMap['element'];
type Node = DefaultTreeAdapterMap['node'];
export const attr = (el: Element, name: string) => el.attrs.find(a => a.name === name)?.value;
export function elements(node: Node): Element[] {
  if (!('childNodes' in node)) return [];
  return node.childNodes.flatMap(child => 'tagName' in child ? [child, ...elements(child)] : []);
}
export function words(node: Node): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(words).join('') : '';
}
export function prepareReading(html: string) {
  const nodes = elements(parseFragment(html, { sourceCodeLocationInfo: true }));
  const ids = new Set(nodes.map(el => attr(el, 'id')));
  const edits: { at: number; text: string }[] = [];
  function anchor(el: Element, prefix: string) {
    const existing = attr(el, 'id');
    if (existing) return existing;
    let id = prefix, n = 1;
    while (ids.has(id)) id = prefix + '-' + (++n);
    ids.add(id);
    edits.push({ at: el.sourceCodeLocation!.startTag!.endOffset - 1, text: ' id="' + id + '"' });
    return id;
  }
  const headings = nodes.filter(el => el.tagName === 'h2').map(el => {
    const label = words(el).trim().replace(/\s+/g, ' ');
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return { label, id: anchor(el, 'section-' + slug) };
  });
  for (const edit of edits.sort((a,b) => b.at - a.at)) {
    html = html.slice(0, edit.at) + edit.text + html.slice(edit.at);
  }
  return { html, headings, hasCrumbs: nodes.some(el => attr(el,'aria-label') === 'Breadcrumb') };
}
