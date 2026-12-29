import type { APIRoute } from 'astro';
import { download } from '../../lib/structure-exports';

export const GET: APIRoute = () => download('papers.bib');
