import assert from 'node:assert/strict';
import { attr, pages, descendants } from './rendered-html.mjs';
let count = 0;
for await (const { path, nodes } of pages()) {
  assert.equal(nodes.filter(el => attr(el, 'class') === 'evidence-note').length, 1, path + ' review status');
  const reference = !['/', '/directory', '/404', '/methodology', '/about', '/corrections'].includes(path);
  if (reference) {
    const box = nodes.find(el => attr(el, 'class')?.split(' ').includes('key-takeaways'));
    assert.ok(box, path + ' summary');
    const bullets = descendants(box).filter(el => el.tagName === 'li');
    assert.ok(bullets.length >= 3 && bullets.length <= 5, path + ' bullet count');
    for (const li of bullets) assert.ok(descendants(li).some(el => attr(el, 'href')), path + ' unsourced bullet');
    const graph = nodes.filter(el => attr(el, 'type') === 'application/ld+json')
      .map(el => JSON.parse(el.childNodes[0].value)['@graph']).find(Boolean);
    const article = graph.find(el => [el['@type']].flat().includes('Article'));
    // The dose model rests on the site's own stated assumptions; it cites no work.
    if (path !== '/dose-curve') assert.ok(article.citation?.length, path + ' article citations');
    for (const topic of article.about) {
      const entity = topic.name ? topic : graph.find(el => el['@id'] === topic['@id']);
      assert.ok(entity?.sameAs.length, path + ' identity for ' + (entity?.name ?? topic['@id']));
    }
  }
  const graph = nodes.filter(el => attr(el, 'type') === 'application/ld+json')
    .map(el => JSON.parse(el.childNodes[0].value)['@graph']).find(Boolean);
  if (graph) {
    for (const work of graph.flatMap(el => el.citation ?? [])) {
      assert.ok(work['@type'] === 'CreativeWork' && work.name && /^https:/.test(work.url) && work.identifier?.length,
        path + ' incomplete citation ' + JSON.stringify(work));
    }
    const org = graph.find(el => el['@type'] === 'Organization');
    assert.ok(org?.sameAs?.length, path + ' organization sameAs');
    assert.ok([org.logo].flat().some(l => l.width >= 512 && l.height >= 512 && /\.png$/.test(l.url)), path + ' raster logo');
    for (const node of graph.filter(el => el.dateModified)) {
      assert.match(node.datePublished ?? '', /^\d{4}-\d{2}-\d{2}$/, path + ' datePublished');
      assert.ok(node.datePublished <= node.dateModified, path + ' published after modified');
    }
  }
  if (path !== '/404') {
    for (const format of ['plain', 'bibtex']) {
      assert.ok(nodes.some(el => attr(el, 'data-citation-format') === format), path + ' ' + format);
    }
  }
  const record = path.match(/^\/literature\/((?:pmid|doi|src)-[a-z0-9-]+)$/);
  if (record) {
    const groups = nodes.filter(el => attr(el, 'data-page-citation') !== undefined);
    const textOf = (group, format) => descendants(group).find(el => attr(el, 'data-citation-format') === format)
      ?.childNodes.map(n => n.value ?? '').join('') ?? '';
    const paperBib = textOf(groups[0], 'bibtex');
    const paperPlain = textOf(groups[0], 'plain');
    assert.ok(groups.length >= 1, path + ' default citation');
    assert.doesNotMatch(paperBib, /melanocortin\.com editorial/, path + ' default BibTeX attributes the study to the site');
    assert.doesNotMatch(paperPlain, /melanocortin\.com editorial/, path + ' default citation attributes the study to the site');
    assert.doesNotMatch(paperPlain, /et al\.\./, path + ' doubled period after et al.');
    assert.doesNotMatch(paperBib, /author = \{US, FDA/, path + ' organization split as a personal name');
    const graph = nodes.filter(el => attr(el, 'type') === 'application/ld+json')
      .map(el => JSON.parse(el.childNodes[0].value)['@graph']).find(Boolean);
    const article = graph.find(el => [el['@type']].flat().includes('Article'));
    const authors = [article.author].flat();
    assert.ok(authors.length && authors.every(a => a.name && a.name !== 'melanocortin.com editorial'),
      path + ' Article author is the cited work');
  }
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
