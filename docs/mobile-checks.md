# Mobile and accessibility checks

Run these checks against a fresh static build. Use Node 24 and point both browser variables at the installed Chromium executable.

```sh
export CHROME_PATH=/usr/bin/chromium
export CHROMIUM_PATH="$CHROME_PATH"
npm run astro -- check
npm run build
npm run check:a11y
npm run check:contrast
node --use-env-proxy scripts/check-script-budget.mjs --live
npm run check:performance
```

## What the numbers cover

- The build checks the uncompressed executable JavaScript attached to each page, including inline modules and imports. The limit is strictly below 20,000 bytes; the largest page, /binding-matrix, ships 17,206. The one script served by Vercel (Web Analytics) is budgeted at 4,600 bytes offline. The live check measures its decoded size on melanocortin.com without executing it. Refresh the allowance when that script changes.
- The mobile check uses Lighthouse mobile DevTools throttling with a cold browser per route. Leave the machine idle during this test. The default loopback server serves Brotli-compressed files from `dist`. It does not emulate CDN latency or serve the Vercel analytics endpoints. Set `FIGURE_CHECK_URL` to test a deployment instead.
- The four sampled routes cover the home page, an article, a matrix and the pipeline. The check writes `docs/evidence/lighthouse-mobile.json` and fails if a sample lacks a metric, LCP reaches 1,500 ms or CLS reaches 0.05. One run cannot establish a field percentile. Inspect variation and the actual LCP element before attributing a change to the code.
- The accessibility check exercises keyboard states and axe rules through WCAG 2.2 AA in both schemes. The contrast check measures the chart palette and evidence colors on the two reading surfaces. It also checks focus and dismissal on a grade link. Inspect overlays, focus order, zoom, small targets, equivalent text and screen-reader output manually before making a conformance statement.

For interactive and figure regression tests, set `FIGURE_CHECK_URL` to a server serving the static build and run `npm run check:ui` and `npm run check:figures`.
