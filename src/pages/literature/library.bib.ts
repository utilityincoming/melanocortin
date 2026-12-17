import type { APIRoute } from 'astro';
import { bibtexFile, sortedRecords } from '../../lib/literature-pages';

export const GET: APIRoute = () =>
  new Response(bibtexFile(sortedRecords(), 'melanocortin.com literature library'), {
    headers: { 'Content-Type': 'application/x-bibtex; charset=utf-8' },
  });
