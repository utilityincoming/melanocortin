import { readdir, readFile } from 'node:fs/promises';
import { parse } from 'parse5';

export const attr = (node, key) => node.attrs?.find(a => a.name === key)?.value;
export function descendants(node) {
  return (node.childNodes ?? []).flatMap(child => [child, ...descendants(child)]);
}
export async function* pages() {
  for (const file of (await readdir('dist', { recursive: true })).filter(f => f.endsWith('.html')).sort()) {
    const nodes = descendants(parse(await readFile('dist/' + file, 'utf8')));
    const url = nodes.find(el => attr(el, 'rel') === 'canonical');
    yield { path: new URL(attr(url, 'href')).pathname, nodes };
  }
}
