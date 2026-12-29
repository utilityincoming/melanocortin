import { readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

// The site-wide Content-Security-Policy headers from vercel.json, so browser
// gates run pages under the policy production sends, not without one.
export function cspHeaders() {
  const block = JSON.parse(readFileSync('vercel.json', 'utf8')).headers.find((h) => h.source === '/(.*)');
  return Object.fromEntries(block.headers.filter((h) => h.key.startsWith('Content-Security-Policy')).map((h) => [h.key, h.value]));
}

// Serve the finished build, with compression outside the measured request.
// Only the browser test uses this loopback fixture. No deployment code.
export async function localBuild() {
  const csp = cspHeaders();
  const types = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
    '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  };
  const assets = new Map();
  for (const file of readdirSync('dist', { recursive: true })) {
    const type = types[extname(file)];
    if (!type) continue;
    const content = brotliCompressSync(readFileSync('dist/' + file), {
      params: { [constants.BROTLI_PARAM_QUALITY]: 6 },
    });
    assets.set('/' + file.replaceAll('\\', '/'), { type, content });
  }
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const asset = assets.get(path) ?? assets.get(path.replace(/\/$/, '') + '/index.html');
    if (!asset) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      ...csp, 'Content-Type': asset.type, 'Content-Length': asset.content.length, 'Content-Encoding': 'br',
    }).end(asset.content);
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  server.unref();
  return 'http://127.0.0.1:' + server.address().port;
}
