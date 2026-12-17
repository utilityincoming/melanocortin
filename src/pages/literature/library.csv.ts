import type { APIRoute } from 'astro';
import { csvFile, sortedRecords } from '../../lib/literature-pages';

export const GET: APIRoute = () =>
  new Response(csvFile(sortedRecords()), { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
