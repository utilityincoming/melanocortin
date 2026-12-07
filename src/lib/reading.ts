import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

type Element = DefaultTreeAdapterMap['element'];
type Node = DefaultTreeAdapterMap['node'];
const attr = (el: Element, name: string) =>
  el.attrs.find((a) => a.name === name)?.value;
function elements(node: Node): Element[] {
  if (!('childNodes' in node)) return [];
  return node.childNodes.flatMap((child) =>
    'tagName' in child ? [child, ...elements(child)] : [],
  );
}
function words(node: Node): string {
  if ('value' in node) return node.value;
  return 'childNodes' in node ? node.childNodes.map(words).join('') : '';
}
const escape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function prepareReading(html: string, author: string, year: string) {
  const nodes = elements(parseFragment(html, { sourceCodeLocationInfo: true }));
  const ids = new Set(nodes.map((el) => attr(el, 'id')));
  const edits: { at: number; text: string }[] = [];
  function anchor(el: Element, prefix: string) {
    const existing = attr(el, 'id');
    if (existing) return existing;
    let id = prefix,
      n = 1;
    while (ids.has(id)) id = prefix + '-' + ++n;
    ids.add(id);
    edits.push({
      at: el.sourceCodeLocation!.startTag!.endOffset - 1,
      text: ' id="' + id + '"',
    });
    return id;
  }
  // Wide article tables preserve their native semantics inside a focusable scroll region.
  for (const el of nodes.filter((el) => el.tagName === 'table')) {
    const parent = el.parentNode;
    if (
      parent &&
      'attrs' in parent &&
      attr(parent, 'class')?.includes('article-links')
    ) {
      edits.push({
        at: el.sourceCodeLocation!.startOffset,
        text: '<div tabindex="0" role="region" aria-label="Data table" class="article-table-scroll">',
      });
      edits.push({ at: el.sourceCodeLocation!.endOffset, text: '</div>' });
    }
  }
  const inside = (el: Element, test: (parent: Element) => boolean) => {
    for (
      let parent = el.parentNode;
      parent && 'attrs' in parent;
      parent = parent.parentNode
    ) {
      if (test(parent)) return true;
    }
    return false;
  };
  const headings = nodes
    .filter(
      (el) =>
        el.tagName === 'h2' &&
        !inside(el, (p) => attr(p, 'data-slot') !== undefined),
    )
    .map((el) => {
      const label = words(el).trim().replace(/\s+/g, ' ');
      const slug = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      return { label, id: anchor(el, 'section-' + slug) };
    });
  const firstCitation = new Map<string, string>();
  for (const el of nodes.filter(el => attr(el, 'data-citation'))) {
    const n = attr(el, 'data-citation')!;
    const id = anchor(el, 'cite-' + n);
    if (!firstCitation.has(n)) firstCitation.set(n, id);
  }
  const pageRefs = nodes.filter((el) =>
    el.tagName === 'li' && /^ref-\d+$/.test(attr(el, 'id') ?? ''),
  );
  for (const entry of pageRefs) {
    const n = attr(entry, 'id')!.slice(4);
    const cite = firstCitation.get(n);
    edits.push({ at: entry.sourceCodeLocation!.endTag!.startOffset,
      text: cite ? ` <a class="ref-back" href="#${cite}" aria-label="Back to citation ${n}">↩ Citation</a>`
        : ' <a class="ref-back" href="#main-content">↩ Article</a>' });
  }
  const byline = nodes.find(
    (el) => attr(el, 'data-page-citation') !== undefined,
  );
  if (byline && pageRefs.length) {
    edits.push({
      at: byline.sourceCodeLocation!.startOffset,
      text:
        '<a class="page-source-count" href="#' +
        escape(attr(pageRefs[0], 'id')!) +
        '">' +
        pageRefs.length +
        ' page sources</a>',
    });
  }
  const attribution = escape(author) + ' · Page updated ' + escape(year);
  const sourceLabel = (count: number) =>
    count + (count === 1 ? ' source' : ' sources');
  for (const group of nodes.filter((el) =>
    attr(el, 'class')?.split(' ').includes('key-takeaways'),
  )) {
    if (!pageRefs.length) continue;
    const href = '#' + attr(pageRefs[0], 'id');
    edits.push({
      at: group.sourceCodeLocation!.endTag!.startOffset,
      text: `<div class="source-badge"><span>${attribution}</span> <a href="${escape(href)}">${sourceLabel(pageRefs.length)} on this page</a></div>`,
    });
  }
  const slug = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 60)
      .replace(/-$/, '');
  const visuals = nodes.filter(
    (el) =>
      el.tagName === 'figure' ||
      (/^fig-/.test(attr(el, 'id') ?? '') &&
        ['div', 'svg', 'table', 'section'].includes(el.tagName)),
  );
  for (const el of visuals) {
    // A named wrapper and its nested figure describe the same graphic.
    if (inside(el, (parent) => visuals.includes(parent))) continue;
    const children = elements(el);
    const caption = children.find((child) => child.tagName === 'figcaption');
    const sourceLine = children.find((child) =>
      /(?:^| )(?:fig-source|figure-sources|hero-art-source)(?: |$)/.test(
        attr(child, 'class') ?? '',
      ),
    );
    const id = anchor(
      el,
      'figure-' + (slug(words(caption ?? el).trim()) || 'graphic'),
    );
    // SVG viewBox reserves the drawing's dimensions. Defer paint for offscreen
    // diagrams while keeping the vector and its description in the initial HTML.
    for (const svg of children.filter((child) => child.tagName === 'svg')) {
      if (
        !svg.sourceCodeLocation ||
        inside(
          svg,
          (p) =>
            p.tagName === 'astro-island' ||
            attr(p, 'class')?.includes('pillar-visual') === true,
        )
      )
        continue;
      const box = attr(svg, 'viewBox')?.split(/\s+/).map(Number);
      if (
        box?.length === 4 &&
        box[2] > 0 &&
        box[3] > 0 &&
        !attr(svg, 'style')
      ) {
        edits.push({
          at: svg.sourceCodeLocation.startTag!.endOffset - 1,
          text:
            ' style="aspect-ratio:' +
            box[2] +
            '/' +
            box[3] +
            '" data-defer-paint',
        });
      }
    }
    const sourceLinks = sourceLine
      ? elements(sourceLine).filter(
          (link) =>
            link.tagName === 'a' && !attr(link, 'href')?.startsWith('#'),
        )
      : [];
    const count =
      sourceLine && attr(sourceLine, 'data-source-count')
        ? Number(attr(sourceLine, 'data-source-count'))
        : new Set(sourceLinks.map((link) => attr(link, 'href'))).size;
    const target = sourceLine ?? pageRefs[0];
    const linkedRecord = attr(el, 'data-source-href');
    const linkedCount = Number(attr(el, 'data-source-count'));
    const source = linkedRecord
      ? `<a href="${escape(linkedRecord)}">${linkedCount ? sourceLabel(linkedCount) : 'Model note'}</a>`
      : target
        ? '<a href="#' +
          escape(anchor(target, id + '-source')) +
          '">' +
          (sourceLine
            ? count
              ? sourceLabel(count)
              : 'Source note'
            : sourceLabel(pageRefs.length) + ' on this page') +
          '</a>'
        : '';
    const hasLink = children.some(
      (child) => child.tagName === 'a' && attr(child, 'href') === '#' + id,
    );
    const permalink = hasLink
      ? ''
      : ' <a href="#' + escape(id) + '">Figure link</a>';
    const badge =
      '<div class="source-badge"><span>' +
      attribution +
      '</span> ' +
      source +
      permalink +
      '</div>';
    edits.push({ at: el.sourceCodeLocation!.endOffset, text: badge });
  }
  // Cite groups retain their individual footnotes. Count distinct source targets,
  // including repeated mentions of the same study only once per paragraph.
  for (const el of nodes.filter(
    (el) => el.tagName === 'p' || el.tagName === 'li',
  )) {
    const refs = elements(el).filter(
      (link) =>
        link.tagName === 'a' && /^#ref-\d+$/.test(attr(link, 'href') ?? ''),
    );
    if (
      !refs.length ||
      !el.sourceCodeLocation?.endTag ||
      elements(el).some(
        (child) => child.tagName === 'p' || child.tagName === 'li',
      )
    )
      continue;
    const targets = new Set(refs.map((link) => attr(link, 'href')!));
    edits.push({
      at: el.sourceCodeLocation.endTag.startOffset,
      text:
        ' <span class="claim-source"><a href="' +
        escape(attr(refs[0], 'href')!) +
        '">' +
        sourceLabel(targets.size) +
        '</a> · ' +
        attribution +
        '</span>',
    });
  }
  for (const edit of edits.sort((a, b) => b.at - a.at)) {
    html = html.slice(0, edit.at) + edit.text + html.slice(edit.at);
  }
  return {
    html,
    headings,
    hasCrumbs: nodes.some((el) => attr(el, 'aria-label') === 'Breadcrumb'),
  };
}
