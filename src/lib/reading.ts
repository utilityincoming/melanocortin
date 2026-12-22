import { assessment, reviews, evidence, gradeFor, type Grade } from '../data/evidence';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';

// Prepares rendered article HTML for reading: section anchors, citation
// back-links, source badges and table scroll regions.
//
// The HTML is parsed once with source offsets. Each pass below records text
// insertions at those offsets, and the original string is reassembled once at
// the end, so markup the passes don't touch is passed through byte for byte.
// Pass order matters: generated ids are claimed first come, first served.

type Element = DefaultTreeAdapterMap['element'];
type Node = DefaultTreeAdapterMap['node'];

const attr = (el: Element, name: string) =>
  el.attrs.find((a) => a.name === name)?.value;
const hasClass = (el: Element, name: string) =>
  attr(el, 'class')?.split(' ').includes(name) ?? false;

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
function inside(el: Element, test: (parent: Element) => boolean) {
  for (let p = el.parentNode; p && 'attrs' in p; p = p.parentNode) {
    if (test(p)) return true;
  }
  return false;
}
const escape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const sourceLabel = (count: number) =>
  count + (count === 1 ? ' source' : ' sources');
const loc = (el: Element) => el.sourceCodeLocation!;

/** Text insertions keyed by source offset, applied in one pass. */
class Edits {
  private list: { at: number; text: string }[] = [];
  insert(at: number, text: string) {
    this.list.push({ at, text });
  }
  /** Adds attribute text just before the start tag's closing `>`. */
  addAttrs(el: Element, text: string) {
    this.insert(loc(el).startTag!.endOffset - 1, text);
  }
  before(el: Element, text: string) {
    this.insert(loc(el).startOffset, text);
  }
  after(el: Element, text: string) {
    this.insert(loc(el).endOffset, text);
  }
  /** Appends inside the element, before its end tag. */
  append(el: Element, text: string) {
    this.insert(loc(el).endTag!.startOffset, text);
  }
  apply(html: string) {
    // Insertions that share an offset land in reverse order of recording,
    // which is what the passes' output depends on.
    const ordered = this.list
      .map((edit, i) => ({ ...edit, i }))
      .sort((a, b) => a.at - b.at || b.i - a.i);
    let out = '';
    let from = 0;
    for (const { at, text } of ordered) {
      out += html.slice(from, at) + text;
      from = at;
    }
    return out + html.slice(from);
  }
}

class Page {
  readonly nodes: Element[];
  readonly edits = new Edits();
  private ids: Set<string | undefined>;
  constructor(html: string) {
    this.nodes = elements(
      parseFragment(html, { sourceCodeLocationInfo: true }),
    );
    this.ids = new Set(this.nodes.map((el) => attr(el, 'id')));
  }
  /** Returns the element's id, giving it a unique `prefix`-based one if it has none. */
  anchor(el: Element, prefix: string) {
    const existing = attr(el, 'id');
    if (existing) return existing;
    let id = prefix,
      n = 1;
    while (this.ids.has(id)) id = prefix + '-' + ++n;
    this.ids.add(id);
    this.edits.addAttrs(el, ' id="' + id + '"');
    return id;
  }
}

// Wide article tables keep their native semantics inside a focusable scroll region.
// The region takes its name from the table's caption, or from the heading above.
function wrapTables(page: Page) {
  let heading = '';
  for (const el of page.nodes) {
    if (/^h[2-4]$/.test(el.tagName)) heading = words(el);
    const parent = el.parentNode;
    if (
      el.tagName !== 'table' ||
      !parent ||
      !('attrs' in parent) ||
      !attr(parent, 'class')?.includes('article-links')
    )
      continue;
    const caption = elements(el).find((child) => child.tagName === 'caption');
    const label = (caption && words(caption).trim()) || heading;
    page.edits.before(
      el,
      `<div tabindex="0" role="region" aria-label="${escape(label.trim().replace(/\s+/g, ' ') || 'Data table')}" class="article-table-scroll">`,
    );
    page.edits.after(el, '</div>');
  }
}

function sectionHeadings(page: Page) {
  return page.nodes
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
      return { label, id: page.anchor(el, 'section-' + slug) };
    });
}

/** Anchors every in-text citation; returns the first anchor for each reference number. */
function anchorCitations(page: Page) {
  const first = new Map<string, string>();
  for (const el of page.nodes) {
    const n = attr(el, 'data-citation');
    if (!n) continue;
    const id = page.anchor(el, 'cite-' + n);
    if (!first.has(n)) first.set(n, id);
  }
  return first;
}

function backLinks(page: Page, refs: Element[], first: Map<string, string>) {
  for (const entry of refs) {
    const n = attr(entry, 'id')!.slice(4);
    const cite = first.get(n);
    page.edits.append(
      entry,
      cite
        ? ` <a class="ref-back" href="#${cite}" aria-label="Back to citation ${n}">↩ Citation</a>`
        : ' <a class="ref-back" href="#main-content">↩ Article</a>',
    );
  }
}

function bylineCount(page: Page, refs: Element[]) {
  const byline = page.nodes.find(
    (el) => attr(el, 'data-page-citation') !== undefined,
  );
  if (!byline || !refs.length) return;
  page.edits.before(
    byline,
    '<a class="page-source-count" href="#sources">' +
      refs.length +
      ' page sources</a>',
  );
}

function takeawayBadges(page: Page, refs: Element[], attribution: string) {
  if (!refs.length) return;
  for (const group of page.nodes.filter((el) =>
    hasClass(el, 'key-takeaways'),
  )) {
    page.edits.append(
      group,
      `<div class="source-badge"><span>${attribution}</span> <a href="#sources">${sourceLabel(refs.length)} on this page</a></div>`,
    );
  }
}

const figureSlug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/-$/, '');

// SVG viewBox reserves the drawing's dimensions. Defer paint for offscreen
// diagrams while keeping the vector and its description in the initial HTML.
function deferPaint(page: Page, svg: Element) {
  if (
    !svg.sourceCodeLocation ||
    inside(
      svg,
      (p) =>
        p.tagName === 'astro-island' ||
        attr(p, 'class')?.includes('pillar-visual') === true,
    )
  )
    return;
  const box = attr(svg, 'viewBox')?.split(/\s+/).map(Number);
  if (box?.length === 4 && box[2] > 0 && box[3] > 0 && !attr(svg, 'style')) {
    page.edits.addAttrs(
      svg,
      ' style="aspect-ratio:' + box[2] + '/' + box[3] + '" data-defer-paint',
    );
  }
}

function figureBadges(page: Page, refs: Element[], attribution: string) {
  const visuals = new Set(
    page.nodes.filter(
      (el) =>
        el.tagName === 'figure' ||
        (/^fig-/.test(attr(el, 'id') ?? '') &&
          ['div', 'svg', 'table', 'section'].includes(el.tagName)),
    ),
  );
  for (const el of visuals) {
    // A named wrapper and its nested figure describe the same graphic.
    if (inside(el, (parent) => visuals.has(parent))) continue;
    const children = elements(el);
    const caption = children.find((child) => child.tagName === 'figcaption');
    const sourceLine = children.find(isSourceLine);
    const id = page.anchor(
      el,
      'figure-' + (figureSlug(words(caption ?? el).trim()) || 'graphic'),
    );
    for (const svg of children) {
      if (svg.tagName === 'svg') deferPaint(page, svg);
    }
    const badge =
      '<div class="source-badge"><span>' +
      attribution +
      '</span> ' +
      figureSource(el, sourceLine, refs) +
      (children.some(
        (child) => child.tagName === 'a' && attr(child, 'href') === '#' + id,
      )
        ? ''
        : ' <a href="#' + escape(id) + '">Figure link</a>') +
      '</div>';
    page.edits.after(el, badge);
  }
}

/** The badge's source link: a linked record, or the page's #sources list. */
function figureSource(
  el: Element,
  sourceLine: Element | undefined,
  refs: Element[],
) {
  const linkedRecord = attr(el, 'data-source-href');
  if (linkedRecord) {
    const linkedCount = Number(attr(el, 'data-source-count'));
    return `<a href="${escape(linkedRecord)}">${linkedCount ? sourceLabel(linkedCount) : 'Model note'}</a>`;
  }
  if (!sourceLine && !refs.length) return '';
  const declared = sourceLine && attr(sourceLine, 'data-source-count');
  const count = declared ? Number(declared) : new Set(sourceLine && sourceLinks(sourceLine)).size;
  return `<a href="#sources">${count ? sourceLabel(count) : sourceLabel(refs.length) + ' on this page'}</a>`;
}

/** Addresses cited in a figure's source line, leaving out links within the page. */
const sourceLinks = (line: Element) => elements(line)
  .filter(el => el.tagName === 'a')
  .map(el => attr(el, 'href') ?? '')
  .filter(href => !href.startsWith('#'));

const isSourceLine = (el: Element) => /(?:^| )(?:fig-source|figure-sources|hero-art-source)(?: |$)/.test(attr(el, 'class') ?? '');

// Every figure source must appear in the page's #sources list. A page without
// numbered references lists its figures' sources instead, and each entry
// there links back to the figures that use it.
function figureSourceList(page: Page, refs: Element[], path: string) {
  const list = page.nodes.find(el => attr(el, 'id') === 'sources');
  const entries = new Map((list ? elements(list) : []).filter(el => el.tagName === 'li')
    .flatMap(li => elements(li).filter(el => el.tagName === 'a').map(el => [attr(el, 'href') ?? '', li] as const)));
  const used = new Map<Element, string[]>();
  for (const line of page.nodes.filter(isSourceLine)) {
    const figure = page.nodes.find(el => el.tagName === 'figure' && elements(el).includes(line));
    const number = figure && words(figure).match(/Figure (\d+)\./)?.[1];
    for (const href of sourceLinks(line)) {
      const entry = entries.get(href);
      if (!entry) throw new Error(`${path}: a figure cites ${href}, which is missing from #sources`);
      if (number) used.set(entry, [...used.get(entry) ?? [], `<a href="#${attr(figure!, 'id')}">Figure ${number}</a>`]);
    }
  }
  if (refs.length) return;
  for (const [entry, figures] of used) page.edits.append(entry, ` <span class="source-figures">${figures.join(', ')}</span>`);
}

function badge(grade: Grade) {
  const [short, name, limits] = evidence[grade];
  const tip = escape(name + '. ' + limits);
  return ' <a class="evidence-grade" href="/methodology#' + grade +
    '" aria-label="' + escape(short) + '. ' + tip + ' Read methodology." data-tip="' + tip + '">' + short + '</a>';
}

// Resolve local numbers against this page's ordered bibliography. Preserve
// the citation anchor itself so existing links and return links still work.
function gradeCitations(page: Page, refs: Element[]) {
  const grades = new Map<string, Grade>();
  for (const entry of refs) {
    const link = elements(entry).find(el => attr(el, 'href')?.startsWith('https://'));
    const grade = gradeFor(link ? attr(link, 'href')! : '');
    grades.set('#' + attr(entry, 'id'), grade);
    page.edits.append(entry, badge(grade));
  }
  for (const el of page.nodes) {
    if (el.tagName !== 'a') continue;
    const href = attr(el, 'href') ?? '';
    const grade = grades.get(href);
    if (grade) {
      const parent = el.parentNode;
      page.edits.after(parent && 'tagName' in parent && parent.tagName === 'sup' ? parent : el, badge(grade));
    } else if (attr(el, 'data-study-source') !== undefined ||
        (href.startsWith('https:') && inside(el, p => hasClass(p, 'figure-sources') || hasClass(p, 'hero-art-source')))) {
      page.edits.after(el, badge(gradeFor(href)));
    }
  }
}

function reviewNote(page: Page, path: string) {
  const byline = page.nodes.find(el => attr(el, 'data-page-citation') !== undefined)?.parentNode;
  const lede = page.nodes.find(el => hasClass(el, 'page-lede'));
  const anchor = byline && 'tagName' in byline ? byline : lede;
  if (!anchor) throw new Error('Missing page introduction on ' + path);
  const [confidence, unknown] = assessment(path);
  const review = reviews[path];
  const status = review
    ? 'Last reviewed <time>' + escape(review.date) + '</time> · Reviewer ' + escape(review.reviewer)
    : 'Last reviewed — no independent review recorded · Reviewer unconfirmed';
  page.edits.after(anchor, `<aside class="evidence-note" aria-label="Evidence and review">
    <strong>How confident are we?</strong> ${escape(confidence)}
    <details><summary>What we still don’t know</summary>${escape(unknown)}</details>
    <small>${status} · <a href="/methodology">Methods</a></small></aside>`);
}

/** Printed by ScientificFigure.astro wherever its own number belongs. */
export const FIGURE_NUMBER = '%FIGURE%';

/** One count per page, in document order, so captions always run 1, 2, 3… */
function numberFigures(html: string) {
  let n = 0;
  return html.replace(/<figure\b[^>]*\bscientific-figure\b|%FIGURE%/g, (match) =>
    match === FIGURE_NUMBER ? String(n) : (n++, match));
}

export function prepareReading(source: string, author: string, year: string, path: string) {
  const html = numberFigures(source);
  const page = new Page(html);
  const attribution = escape(author) + ' · Page updated ' + escape(year);
  const refs = page.nodes.filter(
    (el) => el.tagName === 'li' && /^ref-\d+$/.test(attr(el, 'id') ?? ''),
  );

  reviewNote(page, path);
  wrapTables(page);
  const headings = sectionHeadings(page);
  backLinks(page, refs, anchorCitations(page));
  bylineCount(page, refs);
  takeawayBadges(page, refs, attribution);
  figureBadges(page, refs, attribution);
  figureSourceList(page, refs, path);
  gradeCitations(page, refs);

  return {
    sources: page.nodes.flatMap(el => {
      const link = attr(el, 'href');
      if (!link || el.tagName !== 'a') return [];
      if (attr(el, 'data-study-source') !== undefined ||
          inside(el, parent => ['reference-list', 'figure-sources', 'hero-art-source', 'key-takeaways']
            .some(token => hasClass(parent, token)))) {
        // Record pages on this site are not the cited works themselves.
        return link.startsWith('#ref-') || link.startsWith('/literature/') ? [] : [{ href: link, label: words(el) }];
      }
      return [];
    }),
    html: page.edits.apply(html),
    headings,
    hasCrumbs: page.nodes.some(
      (el) => attr(el, 'aria-label') === 'Breadcrumb',
    ),
  };
}
