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
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export function prepareReading(html: string, author: string, year: string) {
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
  const pageRefs = nodes.filter(el => /^(ref|src)-\d+$/.test(attr(el, 'id') ?? ''));
  const attribution = escape(author) + ' · Page updated ' + escape(year);
  const sourceLabel = (count: number) => count + (count === 1 ? ' source' : ' sources');
  const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/-$/, '');
  const visuals = nodes.filter(el => el.tagName === 'figure' || /^fig-/.test(attr(el, 'id') ?? '') && ['div','svg','table','section'].includes(el.tagName));
  for (const el of visuals) {
    // A named wrapper and its nested figure describe the same graphic.
    if (visuals.some(other => other !== el && elements(other).includes(el))) continue;
    const children = elements(el);
    const caption = children.find(child => child.tagName === 'figcaption');
    const sourceLine = children.find(child => /(?:^| )(?:fig-source|figure-sources|hero-art-source)(?: |$)/.test(attr(child, 'class') ?? ''));
    const id = anchor(el, 'figure-' + (slug(words(caption ?? el).trim()) || 'graphic'));
    const sourceLinks = sourceLine ? elements(sourceLine).filter(link => link.tagName === 'a' && !attr(link,'href')?.startsWith('#')) : [];
    const count = new Set(sourceLinks.map(link => attr(link, 'href'))).size;
    const target = sourceLine ?? pageRefs[0];
    const source = target ? '<a href="#' + escape(anchor(target, id + '-source')) + '">' +
      (sourceLine ? count ? sourceLabel(count) : 'Source note' : sourceLabel(pageRefs.length) + ' on this page') + '</a>' : '';
    const badge = '<div class="source-badge"><span>' + attribution + '</span> ' + source + ' <a href="#' + escape(id) + '">Figure link</a></div>';
    edits.push({ at: el.sourceCodeLocation!.endOffset, text: badge });
  }
  // Cite groups retain their individual footnotes. Count distinct source targets,
  // including repeated mentions of the same study only once per paragraph.
  for (const el of nodes.filter(el => el.tagName === 'p' || el.tagName === 'li')) {
    const refs = elements(el).filter(link => link.tagName === 'a' && /^#ref-\d+$/.test(attr(link, 'href') ?? ''));
    if (!refs.length || !el.sourceCodeLocation?.endTag || elements(el).some(child => child.tagName === 'p' || child.tagName === 'li')) continue;
    const targets = new Set(refs.map(link => attr(link, 'href')!));
    edits.push({ at: el.sourceCodeLocation.endTag.startOffset, text: ' <span class="claim-source"><a href="' + escape(attr(refs[0], 'href')!) + '">' + sourceLabel(targets.size) + '</a> · ' + attribution + '</span>' });
  }
  for (const edit of edits.sort((a,b) => b.at - a.at)) {
    html = html.slice(0, edit.at) + edit.text + html.slice(edit.at);
  }
  return { html, headings, hasCrumbs: nodes.some(el => attr(el,'aria-label') === 'Breadcrumb') };
}
