import type { APIRoute } from 'astro';
import { views, matchesView } from '../../../lib/literature-filter';
import { csvFile, sortedRecords } from '../../../lib/literature-pages';

export const getStaticPaths = () => views.map((view) => ({ params: { slug: view.slug }, props: { view } }));
export const GET: APIRoute = ({ props }) =>
  new Response(csvFile(sortedRecords().filter((r) => matchesView(r, props.view.filter))), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
