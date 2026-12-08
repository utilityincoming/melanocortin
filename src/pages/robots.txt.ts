import type { APIRoute } from 'astro';

// Generated so the sitemap URL follows `site` in astro.config.mjs. Every
// route is public content; the site has no admin or preview endpoints
// (Vercel preview deployments already send X-Robots-Tag: noindex).
export const GET: APIRoute = ({ site }) =>
  new Response(
    ['User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('/sitemap.xml', site)}`, ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
