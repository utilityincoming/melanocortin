import type { APIRoute } from 'astro';
import { views, matchesView } from '../../../lib/literature-filter';
import { bibtexFile, sortedRecords } from '../../../lib/literature-pages';

export const getStaticPaths = () => views.map((view) => ({ params: { slug: view.slug }, props: { view } }));
export const GET: APIRoute = ({ props }) =>
  new Response(bibtexFile(sortedRecords().filter((r) => matchesView(r, props.view.filter)), props.view.title), {
    headers: { 'Content-Type': 'application/x-bibtex; charset=utf-8' },
  });
