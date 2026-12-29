import type { GetStaticPaths, APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { atlasFigures } from '../../../data/atlas-figures';
import { referenceByKey } from '../../../data/references';

type Figure = typeof atlasFigures[keyof typeof atlasFigures];

export const getStaticPaths = (() => Object.values(atlasFigures).flatMap(figure =>
  ['svg', 'txt'].map(format => ({
    params: { file: figure.downloadSlug + '.' + format },
    props: { figure, format },
  }))
)) satisfies GetStaticPaths;

function caption(figure: Figure) {
  const papers = figure.pmids.map((id, i) => {
    const paper = referenceByKey.get('pmid-' + id);
    if (!paper || paper.pmid !== id) throw Error('Missing figure reference ' + id);
    const journal = paper.source + '. ' + paper.year + (paper.volume ? ';' + paper.volume : '') +
      (paper.pages ? ':' + paper.pages : '') + '.';
    return [
      (i+1) + '. ' + paper.authors.join(', ').replace(/\.$/, '') + '. ' + paper.title,
      journal,
      'https://pubmed.ncbi.nlm.nih.gov/' + id + '/',
      ...(paper.doi ? ['https://doi.org/' + paper.doi] : []),
    ].join('\n');
  });
  return [
    'Melanocortin.com · Figure ' + figure.label,
    'https://melanocortin.com' + figure.page + '#' + figure.id,
    figure.caption,
    figure.source,
    'References',
    ...papers,
  ].join('\n\n') + '\n';
}

const colors: Record<string,string> = {
  text:'#152b33', 'text-muted':'#394f59', 'accent-soft':'#dfefed',
  accent:'#246673', 'accent-strong':'#124452', border:'#829598', 'bg-elevated':'#ffffff',
};
const escapeXml = (text:string) => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');

function artwork(figure: Figure, credit: string) {
  // These components each contain a static wide SVG and a separate phone layout.
  // Fail closed if the printable drawing starts depending on template expressions.
  const source = readFileSync('src/components/fig/' + figure.component + '.astro', 'utf8');
  const svg = source.match(/<svg\b[^>]*-wide"[^>]*viewBox="0 0 (720|640) (\d+)"[^>]*>([\s\S]*?)<\/svg>/);
  const rules = source.match(/<style>([\s\S]*?)\/\* Phone layout/);
  if (!svg || !rules || /[{}]|<script|<image|<foreignObject|\bhref=/i.test(svg[3]))
    throw Error('Review static export for ' + figure.component);
  const styles = rules[1].replace(/var\(--([\w-]+)\)/g, (_, key:string) => {
    if (!colors[key]) throw Error('Missing print color: ' + key);
    return colors[key];
  });
  const labels = svg[0].match(/aria-labelledby="([\w -]+)"/)?.[1];
  if (!labels) throw Error('Missing accessible SVG title or description');
  const width = Number(svg[1]);
  const height = Number(svg[2]);
  const sheet = width + 48;
  const byline = 'Melanocortin.com · Figure ' + figure.label + ' · Schematic';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 0 ${sheet} ${height+48}" width="${2*sheet}" height="${2*(height+48)}" role="img" aria-labelledby="${labels}">
  <metadata>${escapeXml(credit)}</metadata>
  <style>
    text { font-family:Arial,Helvetica,sans-serif; fill:#152b33; }
    .state { font-size:13px; font-weight:700; }
    .figure-diagram-connector, .figure-diagram-arrowhead { fill:none; stroke:#124452; stroke-width:1.6; }
    ${styles}
  </style>
  <rect x="-12" width="${sheet}" height="${height+48}" fill="white"/>
  ${svg[3]}
  <path d="M20 ${height}H${width+4}" stroke="#829598"/>
  <text x="20" y="${height+20}" font-size="11" font-weight="bold">${escapeXml(byline)}</text>
  <text x="20" y="${height+36}" font-size="10">PMID · ${figure.pmids.join(' · ')}</text>
</svg>\n`;
}

export const GET: APIRoute = ({ props, params }) => {
  const { figure, format } = props as { figure: Figure; format:string };
  const text = caption(figure);
  return new Response(format === 'svg' ? artwork(figure, text) : text, {
    headers: {
      'Content-Type': (format === 'svg' ? 'image/svg+xml' : 'text/plain') + '; charset=utf-8',
      'Content-Disposition': 'attachment; filename="' + params.file + '"',
    },
  });
};
