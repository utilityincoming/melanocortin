import type { APIRoute } from 'astro';
import { SITE_INDEX } from '../data/siteindex';

// /llms.txt (llmstxt.org): what the site covers, section by section, for
// language-model tools. Built from SITE_INDEX, the grouping /directory renders,
// so a new page appears here without a second list. Fails the build if empty.
export const GET: APIRoute = ({ site }) => {
  const sections = SITE_INDEX.filter((s) => s.pages.length);
  if (!sections.length) throw new Error('llms.txt: SITE_INDEX has no pages');
  const url = (href: string) => new URL(href, site).href;
  const body = [
    '# melanocortin.com',
    '',
    // The homepage description and the licence sentence from /about, verbatim.
    '> An independent guide to POMC peptides and the five melanocortin receptors, with interactive maps, drug profiles and links to primary research.',
    '',
    'Text and figures are published under Creative Commons Attribution 4.0 and the code under the MIT license. Credit melanocortin.com and link back; for figures, the SVG source is in the public repository.',
    '',
    'License: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/',
    '',
    ...sections.flatMap((s) => [`## ${s.title}`, '', ...s.pages.map((p) => `- [${p.title}](${url(p.href)}): ${p.blurb}`), '']),
    '## Updates',
    '',
    `- [Corrections and pipeline changes](${url('/feed.xml')}): RSS feed of the corrections log and the pipeline changelog`,
    `- [Sitemap](${url('/sitemap.xml')}): every indexable URL with its last-modified date`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
