// Reachability of every reference URL: each record's canonical URL and every
// address a page cites. HEAD first, then GET when HEAD is refused or fails,
// following redirects, four requests at a time. A 404 or 410 is re-tried with
// a browser user agent before it counts.
//
//   npm run check:links-external            # report only, always exits 0
//   npm run check:links-external -- --strict # exit 1 on a 404 not in the baseline
//
// The baseline (scripts/external-links-baseline.json) holds the eight 404s
// recorded in docs/site-audit-2026-12-14.md, so only new breakage stands out.
// 403, 429 and 5xx are publisher bot walls or outages and are listed, not failed.
import { readFileSync } from 'node:fs';

const { references } = await import('../src/data/references.ts');
const { cited } = await import('../src/data/citations.ts');
const baseline = new Set(JSON.parse(readFileSync('scripts/external-links-baseline.json', 'utf8')).known404);
const strict = process.argv.includes('--strict');
const annotate = !!process.env.GITHUB_ACTIONS;

const citedOn = new Map();
const add = (url, where) => citedOn.set(url, [...new Set([...(citedOn.get(url) ?? []), where])]);
for (const r of references) add(r.url, '/literature/' + r.key);
for (const [path, list] of Object.entries(cited)) for (const c of list) add(c.url, path);
// An archived copy stands in for its original; check the original too, so a
// recovered source can be restored.
for (const url of [...citedOn.keys()]) {
  const original = url.match(/^https:\/\/web\.archive\.org\/web\/\d+\/(https?:\/\/.+)$/)?.[1];
  if (original) add(original, 'archived original');
}

const AGENT = 'melanocortin.com link check (+https://melanocortin.com/methodology)';
const BROWSER = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
async function status(url, agent = AGENT) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const response = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': agent, accept: '*/*' }, signal: AbortSignal.timeout(20000) });
      response.body?.cancel();
      if (method === 'HEAD' && (response.status >= 400 || response.status === 0)) continue;
      return response.status;
    } catch (error) {
      if (method === 'GET') return 'error: ' + (error.cause?.code ?? error.name);
    }
  }
}

const queue = [...citedOn.keys()];
const results = new Map();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let url; (url = queue.shift()); ) {
    let s = await status(url);
    if (s === 404 || s === 410) s = await status(url, BROWSER);
    results.set(url, s);
  }
}));

const dead = [...results].filter(([, s]) => s === 404 || s === 410).map(([u]) => u);
const fresh = dead.filter((u) => !baseline.has(u));
const known = dead.filter((u) => baseline.has(u));
const recovered = [...baseline].filter((u) => results.has(u) && !dead.includes(u));
const uncited = [...baseline].filter((u) => !results.has(u));
const walled = [...results].filter(([, s]) => typeof s !== 'number' || s === 403 || s === 429 || s >= 500);

const line = (u) => `  ${u}\n    cited on ${citedOn.get(u).join(', ')}`;
console.log(`check-links-external: ${results.size} URLs checked. ${dead.length} dead (${fresh.length} new, ${known.length} known), ${walled.length} blocked or unreachable.`);
if (fresh.length) {
  console.log('\nNew 404s (not in the baseline):\n' + fresh.map(line).join('\n'));
  if (annotate) for (const u of fresh) console.log(`::warning title=New dead reference link::${u} (cited on ${citedOn.get(u).join(', ')})`);
}
if (known.length) console.log('\nKnown 404s (baseline):\n' + known.map(line).join('\n'));
if (recovered.length) console.log('\nBaseline URLs that answer again:\n' + recovered.map((u) => '  ' + u + ' → ' + results.get(u)).join('\n'));
if (uncited.length) console.log('\nBaseline URLs no longer cited:\n' + uncited.map((u) => '  ' + u).join('\n'));
if (walled.length) console.log('\nBlocked, rate-limited or unreachable (not failures):\n' + walled.map(([u, s]) => `  ${s}  ${u}`).join('\n'));
if (strict && fresh.length) process.exitCode = 1;
