// Reads every rendered reference list (<ol class="reference-list">) in a built
// site and returns page path → ordered entries, exactly as the reader sees
// them. Shared by the migration and by check-references, which compares the
// current build with the committed pre-migration snapshot.
import { attr, pages } from './rendered-html.mjs';

const text = (n) => (n.nodeName === '#text' ? n.value : (n.childNodes ?? []).map(text).join(''));

export async function extractReferences(directory = 'dist') {
  const out = {};
  for await (const { path, nodes } of pages(directory)) {
    const items = nodes.filter((el) => el.tagName === 'li' && /^ref-\d+$/.test(attr(el, 'id') ?? '') &&
      attr(el.parentNode, 'class')?.split(' ').includes('reference-list'));
    if (!items.length) continue;
    out[path] = items.map((li, i) => {
      const n = Number(attr(li, 'id').slice(4));
      if (n !== i + 1) throw new Error(`${path}: reference ${i + 1} renders as #ref-${n}`);
      const kids = li.childNodes;
      const link = kids.find((k) => k.tagName === 'a' && attr(k, 'target') === '_blank');
      const src = kids.find((k) => k.tagName === 'span' && attr(k, 'id')?.startsWith('src-'));
      if (src) {
        const pmid = text(kids[kids.indexOf(src) + 1]).match(/PMID (\d+)/);
        return { n, citation: text(src), pmid: Number(pmid[1]), url: attr(link, 'href') };
      }
      const spans = kids.filter((k) => k.tagName === 'span');
      const [a, b] = [kids.indexOf(spans[0]), kids.indexOf(spans[1])];
      const title = kids.slice(a + 1, b).map(text).join('');
      const year = text(kids[b + 1]);
      if (!/^ [\s\S]* $/.test(title) || !/^ \S+\. $/.test(year)) throw new Error(`${path}: unexpected markup in #ref-${n}`);
      return { n, authors: text(spans[0]), title: title.slice(1, -1), source: text(spans[1]), year: year.slice(1, -2), url: attr(link, 'href') };
    });
  }
  return out;
}
