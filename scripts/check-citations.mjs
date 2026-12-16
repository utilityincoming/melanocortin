import assert from 'node:assert/strict';
import { attr, pages } from './rendered-html.mjs';
let count = 0;
for await (const { path, nodes } of pages()) {
  assert.equal(nodes.filter(el => attr(el, 'class') === 'evidence-note').length, 1, path + ' review status');
  const ids = new Map();
  for (const el of nodes) {
    const id = attr(el, 'id');
    if (id) ids.set(id,(ids.get(id) ?? 0) + 1);
    if (el.nodeName === '#text' && !['script','style'].includes(el.parentNode?.tagName)) {
      assert.doesNotMatch(el.value, /\(#ref-\d+\)|\bpvalues?\b/i, path + ' terminology or raw citation');
      if (!/statistic|significan|hypothesis|confidence interval|p-value\s*[<=>]/i.test(el.value))
        assert.doesNotMatch(el.value, /\bp[- ]values?\b/i, path + ' ambiguous assay terminology');
    }
  }
  for (const el of nodes) {
    const href = attr(el, 'href') ?? '';
    if (attr(el, 'data-citation')) {
      const sup = el.parentNode;
      const siblings = sup.parentNode.childNodes;
      const badge = siblings.slice(siblings.indexOf(sup) + 1).find(node => node.tagName);
      assert.ok(badge && attr(badge, 'href')?.startsWith('/methodology#') && attr(badge, 'data-tip'), path + href);
    }
    if (/^#(?:ref|cite|src)-\d/.test(href)) {
      assert.equal(ids.get(href.slice(1)), 1, path + href);
      count++;
    }
  }
}
console.log('Verified ' + count + ' citation, reference and return fragments.');
