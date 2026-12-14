# Optimization plan, 2026-12-14

Phase 0 of the performance, payload, build-cost and maintainability work. This records the baseline, ranks the candidates and gives the verification method for each. Nothing in the site has changed yet. The homepage art and all editorial text are out of bounds for every item below.

## How the baseline was taken

- **Commit:** `a7a9990` (current `main`). Clean `npm ci`, Node 24.22.3 (the container's nearest build to `.nvmrc`'s 24.24.0), 4 vCPU and 15 GB of memory.
- **Bytes:** read from `.vercel/output/static`. Brotli is quality 11 unless marked. Vercel compresses at a lower quality on the fly, so live brotli is about 20–30% larger: the homepage serves 41.6 KB and `react-dom` 67.5 KB, against 30.5 KB and 56.7 KB at quality 11. Compare only like with like.
- **Live parity:** the live `/` differs from the local `dist/index.html` only by Vercel's skew-protection `?dpl=` query on island URLs and by the Vercel-injected config in the Speed Insights inline script. Asset hashes match, so the local build is a faithful stand-in for production bytes.
- **Browser runs:** Chromium 1243, served from a local static server with brotli (quality 5) and clean URLs. Lighthouse used the unchanged `check:performance` configuration (DevTools mobile throttling, 4× CPU), with 3 runs and the median reported.
- **Gates:** `astro check`, `build` (with all 6 postbuild guards), `check:a11y`, `check:figures`, `check:ui` and `check:design` all passed on the baseline.

The route `/injection-and-melanocortin` in the brief does not exist; it returns 404 both locally and live. `/oral-peptides`, the oral and injected delivery article from #177, stands in for it. Four further routes were added for coverage.

## Baseline

### Per-route payload (KB)

"JS at load" counts the external scripts the page requests eagerly. "JS incl. islands" adds every chunk the `astro-island` roots import. Neither includes Vercel's `/_vercel/insights` and `/_vercel/speed-insights` scripts, which exist only in production.

| Route | HTML raw | HTML br | CSS raw | CSS br | Inline JS (scripts / KB) | JS at load raw / br | JS incl. islands raw / br | Islands | JSON-LD raw |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 189.9 | 30.5 | 57.7 | 11.3 | 8 / 10.1 | 3.6 / 1.5 | 262.1 / 74.3 | 10 | 0.9 |
| `/glossary` | 131.9 | 17.0 | 42.0 | 8.2 | 5 / 4.7 | 3.6 / 1.5 | 3.6 / 1.5 | 0 | 46.0 |
| `/selectivity` | 92.3 | 11.1 | 42.0 | 8.2 | 6 / 5.2 | 5.5 / 2.4 | 5.5 / 2.4 | 0 | 5.1 |
| `/binding-matrix` | 119.8 | 15.4 | 42.0 | 8.2 | 7 / 6.1 | 5.1 / 2.1 | 5.1 / 2.1 | 0 | 5.6 |
| `/pomc` | 58.0 | 12.4 | 47.1 | 9.2 | 8 / 14.5 | 3.6 / 1.5 | 3.6 / 1.5 | 0 | 4.6 |
| `/oral-peptides` | 47.2 | 9.9 | 42.0 | 8.2 | 6 / 5.2 | 3.6 / 1.5 | 3.6 / 1.5 | 0 | 4.3 |
| `/glp1-and-melanocortin` | 44.8 | 9.3 | 42.0 | 8.2 | 6 / 5.2 | 3.6 / 1.5 | 3.6 / 1.5 | 0 | 4.3 |
| `/receptors/mc1r` | 64.0 | 12.5 | 42.0 | 8.2 | 6 / 5.2 | 3.6 / 1.5 | 3.6 / 1.5 | 0 | 4.8 |
| `/explorer` | 58.9 | 8.9 | 42.0 | 8.2 | 5 / 7.8 | 8.1 / 3.1 | 8.1 / 3.1 | 0 | 2.9 |
| `/pipeline` | 94.3 | 15.3 | 42.0 | 8.2 | 6 / 5.2 | 4.0 / 1.7 | 4.0 / 1.7 | 0 | 5.5 |

Site-wide, the build has 92 HTML files: 5.0 MiB raw and 1.0 MiB brotli. JSON-LD accounts for 452 KB raw of that.

### Homepage islands and hydration

- **Ten `astro-island` roots, all `client:visible`, from five React components:** `ToolMiniExhibits` ×4, `ClinicalStoryArt` ×3, and one each of `PomcAnatomicalAtlas`, `PipelinePreviewStrip` and `PomcSequenceMap`. Each one holds real client state (`useState` with click, pointer, focus, keyboard and range-input handlers), so none can become server-only. `HeroAbstractArt`, `ArtMark` and `ScaffoldProfiles` are already static `.astro`.
- **React is used only on the homepage.** No other route has an island, and these five `.tsx` files are the only React in `src/`.
- **Chunks a full scroll pulls (brotli as served locally, quality 5):**

  | Chunk | Bytes |
  | --- | ---: |
  | `react-dom` client | 62,608 |
  | `ToolMiniExhibits` | 6,222 |
  | `PipelinePreviewStrip` | 3,582 |
  | `react` | 3,101 |
  | `PomcAnatomicalAtlas` | 3,099 |
  | `ClinicalStoryArt` | 1,800 |
  | `PomcSequenceMap` | 1,428 |
  | `ligands` | 1,176 |
  | `jsx-runtime` | 480 |
  | `rolldown-runtime` | 271 |

  `react-dom` alone is **73%** of the homepage's JS. The React runtime is not duplicated: all five components share one `react`, one `jsx-runtime` and one `react-dom` chunk.
- **Hydration cost is small:** about 96 ms of scripting at 4× CPU across a full scroll (3 runs: 82, 96 and 99 ms), with no long tasks over 50 ms. Total homepage DOM is 1,667 elements, 618 of them inside SVG.
- **Server-rendered markup matches the hydrated result.** With the island scripts blocked, full-page screenshots of `/` at 360, 768 and 1280 px, light and dark, show **0 differing pixels** against the hydrated page. Two screenshots of the same build also differ by 0 pixels, so the screenshot gate is deterministic.

### JS transfer: two different numbers

| Homepage, mobile | JS transfer |
| --- | ---: |
| Lighthouse navigation (no scroll) | 2,415 B, in 4 requests |
| Real reader, 360 px, scrolled to the bottom | 85,782 B |

Lighthouse never sees the islands: none is in the initial viewport, and `client:visible` keeps them unloaded. The 2.4 KB it measures is the page script plus Vercel Analytics and Speed Insights. **The "≥30% mobile JS" target can only be met on the full-scroll number.** On the Lighthouse number it would mean removing analytics, which is a product decision and not an optimization. Every PR below reports both numbers.

### Lighthouse mobile, median of 3

These are this machine's numbers. `docs/phase1-verification.md` (96 and 2.14 s on the homepage) came from different hardware, so compare only runs from the same session.

| Route | Score (3 runs) | FCP | LCP | TBT | CLS | Lab INP | Transfer |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 98 / 99 / 99 | 1,769 ms | 1,769 ms | 4 ms | 0 | 51 ms | 113.4 KB |
| `/glp1-and-melanocortin` | 99 ×3 | 1,592 ms | 1,592 ms | 0 | 0 | 24 ms | 84.0 KB |
| `/binding-matrix` | 99 ×3 | 1,690 ms | 1,690 ms | 0 | 0 | 64 ms | 92.2 KB |
| `/pipeline` | 99 ×3 | 1,629 ms | 1,629 ms | 0 | 0 | 34 ms | 91.4 KB |

**Fonts are the largest transfer class on every page:** 62.2 KB in 3 requests (400 normal, 400 italic and 600 normal), more than the document itself.

### Font use before first paint

A text-node scan checked which Source Serif face renders above the fold.

| Width | Faces above the fold |
| --- | --- |
| 360 and 412 px | Only **600 normal** on `/`, `/pomc` and `/glossary`. `/binding-matrix` also uses 400 italic at 412 px. |
| 1280 px | 600 normal, plus 400 italic on `/pomc` and `/binding-matrix`. |

**No sampled page uses 400 normal above the fold at any width**, yet `serif400` is one of the two preloads on every page.

### Build

| Step | Wall time (3 runs) | Median | Peak RSS |
| --- | --- | ---: | ---: |
| `astro build` | 5.2 / 4.6 / 4.5 s | **4.6 s** | 594 MB |
| `postbuild` (6 guards) | 1.5 s ×3 | **1.5 s** | 119 MB |

A CPU profile of `astro build` breaks down as follows:

- **About 2.1 s is synchronous child-process time.** `src/lib/pagedates.mjs` spawns `git log -1 … -- <file>` **306 times per build**, twice per page, once each for the sitemap and for the JSON-LD `dateModified`.
- `parse5`, used by `src/lib/reading.ts`, takes about **200 ms**.
- Tailwind takes about 120 ms and Rolldown about 150 ms.

### JSON-LD

| Measure | Value |
| --- | --- |
| `Organization` + `WebSite` per page | 380 B raw (177 + 203) |
| Those two nodes, site-wide | 35 KB raw (0.7% of all HTML) |
| `/glossary` JSON-LD | 46 KB raw (`DefinedTermSet` 43.4 KB) |
| `/glossary` JSON-LD over the wire | **2.4 KB** brotli, 14% of the page |

The glossary's JSON-LD compresses well because it repeats the visible definitions.

### Delivery: live headers and redirects

- **`/_astro/*`:** `public, max-age=31536000, immutable`. Correct.
- **HTML:** `public, max-age=0, must-revalidate`, with `X-Vercel-Cache: HIT` and `Age` up to 66,000 s. Vercel caches static deployment files at the edge and purges them on deploy.
- **Skew protection is on:** island and script URLs carry `?dpl=<deployment>`. Every deploy therefore changes the URL of unchanged hashed assets, and returning readers download `react-dom` again (67.5 KB live).
- **Redirects:**

  | Request | Result |
  | --- | --- |
  | `/mc1r` … `/mc5r` and `/tools/selectivity` | 1 hop (301). |
  | The same paths with a trailing slash | **2 hops:** 308 to drop the slash, then 301. |
  | `http://` | 308 to https, then the 301: 2 hops. |
  | `www.melanocortin.com` | **307 (temporary)** to the apex, then the 301. |
- **CSP:** the inline scripts across all 92 pages have only **15 distinct bodies**, which makes hash-based CSP practical. Production changes one of them: Vercel injects its analytics config into the Speed Insights script, so **hashes from a local build will not match production.**
- **`reading.ts` output:** 481 `claim-source` elements (27 KB raw) and 153 `source-badge` blocks (28.5 KB raw) site-wide, about 1.1% of all HTML before compression.
- **Homepage `SiteIndex`:** 89 links, 401 elements and 35 KB raw. At 360 px it starts at y = 12,832 of a 15,255 px page, and all 9 `<details>` groups are closed at load.

## Ranked candidates

Impact is measured or projected from the baseline above. Risk covers visual, SEO and behavioural regressions. Effort assumes one PR each.

| # | Candidate | Impact | Risk | Effort | Recommendation |
| --- | --- | --- | --- | --- | --- |
| 1 | Hydrate homepage islands on first interaction instead of on visibility | Full-scroll homepage JS from 85.8 KB to about 2 KB (−97%) for readers who don't touch a widget. Lighthouse is unchanged. | Medium: first-interaction latency | Medium | **Do (Phase 1)** |
| 2 | Batch `pagedates` into one `git log` pass | About 2 s off a 4.6 s `astro build` (≈ −40%). Zero output change. | Low | Low | **Do (Phase 1)** |
| 3 | Drop the `serif400` preload | Less bandwidth contention before the 600 face that paints the LCP heading. A small FCP/LCP gain on mobile is expected, not yet measured. | Low | Low | **Do if all-route scan agrees (Phase 1)** |
| 4 | Redirect hygiene | Collapse slash-variant chains to 1 hop. Flag `www` 307 → 308 to a human. | Low | Low | **Do (Phase 1), small** |
| 5 | CSP: replace `script-src 'unsafe-inline'` with hashes | Security, no speed gain | Medium–high: a missed hash breaks theme init or islands | Medium | **Phase 2**, Vercel preview required |
| 6 | `reading.ts` single pass, or move into components | About 200 ms of build and about 1% of HTML. The case is maintainability, not speed. | Medium: citation markup | Medium–high | **Phase 2, last**; needs a decision |
| 7 | `/glossary` JSON-LD | At most 2.4 KB brotli on one page | Low–medium (rich results) | Low | **Defer**; watch item |
| 8 | Dedupe `Organization`/`WebSite` | About 0.4 KB raw and under 0.2 KB brotli per page | Low–medium | Low | **Skip** unless a validator needs `@id` references anyway |
| 9 | `content-visibility` on `SiteIndex` | About 0: the groups are closed `<details>`, whose content is already skipped by layout, about 12,800 px down | Low | Low | **Skip** after one confirming trace |
| 10 | Consolidate the 10 hydration roots | No bytes. Hydration is about 96 ms total at 4× CPU with no long task. It would change the island wrapper DOM. | Medium | Medium | **Skip**; #1 covers this better |
| 11 | Cache headers | Already correct | n/a | n/a | **No change** (see notes) |
| 12 | Repo hygiene | Maintainability | Low (list only) | Low | **Phase 2**: list and proposed tag, no deletion |

### 1. Interaction-triggered hydration

Register a custom client directive through `addClientDirective` in a local integration, for example `client:interact`. Its loader attaches passive `pointerenter`, `pointerdown`, `touchstart`, `focusin` and `keydown` listeners to the island. On the first one, it imports the component and renderer, hydrates, and replays the activating `click` or `input` if hydration finished after it. The five `<Component client:visible />` call sites in `src/pages/index.astro` become `client:interact`. No component and no stylesheet changes.

- **Why this and not a vanilla rewrite:** it keeps React and every component untouched, and the baseline already proves server output and hydrated output are pixel-identical. A vanilla-JS rewrite would remove React from the site entirely, which is about the same JS saving. It would also drop `@astrojs/react`, `react` and `react-dom`, but it means re-implementing five interactive components and keeping two renderings in sync. That needs your call. Preact is excluded by the "no new client framework" constraint.
- **Main risk:** the first tap on a cold island must fetch about 63 KB brotli of `react-dom` and hydrate. On throttled 4G that is roughly 300–600 ms, which hurts that one interaction's INP. A tap that lands before hydration must not be lost.
- **How it's verified:**
  - Full-scroll JS transfer at 360 px: 3 runs, median.
  - Lighthouse: 3 runs. Lab INP should be unchanged, because `.site-nav summary` is not an island.
  - A new cold-start interaction test for every island control (button, range, cell and dial), on Fast 4G with 4× CPU. It asserts the state changes on the **first** activation and records INP for that interaction.
  - Screenshot diff at 360, 768 and 1280 px, light and dark, both before and after interacting.
  - All gates, including `check:a11y`'s keyboard checks.
- **Rule:** if cold-interaction INP exceeds 200 ms at the median, add a visible-then-idle prefetch of `react-dom`, which trades back some bytes, and report both variants.

### 2. Batched `pagedates`

Run `git log --format=%cI%n%P --name-only` once over `src/pages`. Build a `file → {date, hasParent}` map with the same shallow-boundary rule as today, and serve every lookup from it. The manifest fallback and the mtime fallback stay as they are.

- **Verified by:** the full `.vercel/output/static` tree must be byte-identical to `main`'s build in this shallow checkout, with a second check in an unshallowed clone; this covers sitemaps and every `dateModified`. Then `astro build` timing over 3 runs, median.

### 3. Font preload

First extend the above-the-fold scan to all 92 routes at 360, 412, 768 and 1280 px, in light and dark.

- **Drop `serif400`** only if no route paints 400 normal above the fold. Keep `serif600`.
- **Do not add** a 400 italic preload unless the scan shows it painting in the first viewport on mobile on most routes. It currently does on `/binding-matrix` at 412 px.
- **Verified by:** Lighthouse, 3 runs on the four configured routes, reporting FCP, LCP and font bytes before LCP. Then the homepage screenshot diff. Final pixels cannot change, because `font-display: swap` and the size-adjusted fallbacks are untouched.

Further subsetting is not proposed. The Latin subset files are already about 20 KB each, and a tighter glyph set risks missing characters in future copy.

### 4. Redirects

Add explicit trailing-slash sources for the six aliases (`/mc1r/` → `/receptors/mc1r`, and so on) so they resolve in one hop.

- **Verified by:** `curl -L` hop counts on a Vercel preview, plus the existing internal-link guard.
- **Needs a human:** the `www` → apex **307** is a Vercel domain setting. It should be a permanent redirect (308).

### 5. Hash-based CSP (Phase 2)

Local hashes are not production hashes. The hashes must be computed from the Vercel build's own HTML in `astro:build:done`, written into the CSP header route in `.vercel/output/config.json`, and the CSP removed from `vercel.json` so there aren't two policies.

- Keep `'unsafe-inline'` in the list as the CSP Level 1 fallback. Browsers that honour hashes then ignore it, which is the security win.
- `style-src 'unsafe-inline'` stays, because of inline `style` attributes.
- **Verified by:** on a Vercel preview, load all 92 routes in Chromium with a `securitypolicyviolation` listener and require 0 violations. Exercise the theme switch, island hydration, search and citation copy. A postbuild guard fails the build if any inline script lacks a hash. Watch for the Vercel toolbar's own scripts on previews: allowlist them in the test, not in the policy.

### 6. `reading.ts` (Phase 2)

At about 200 ms of build and about 1% of HTML, there's no performance case; the case is maintainability. Proposed approach: replace the parse-then-splice-at-offsets passes with one `parse5` tree walk that serializes once, or move claim and figure source rendering into the components that own that markup.

- **Acceptance:** byte-for-byte identical HTML on **all 92 pages**, not just 10, since the check costs seconds. `check-citations` stays green.
- **Decision for you:** whether a refactor with no measurable speed gain is wanted now.

### Notes on the rest

- **Cache headers:** leave them as they are. `s-maxage` or `stale-while-revalidate` on HTML would add nothing to Vercel's purge-on-deploy edge cache, and could serve the previous deploy's HTML after a release.
- **Skew protection:** this is a trade-off for a human. Turning it off would let returning readers keep cached `react-dom` across deploys. It would also allow a 404 when a page opened before a deploy lazily loads an island chunk afterwards, which is more likely once #1 makes loading lazier. Recommendation: leave it on.
- **Homepage HTML:** 87 KB of the 190 KB raw is inline SVG belonging to the frozen art. It is not touched.

## Definition of done: how each PR reports

Each PR carries:

- **Payload:** a before-and-after table with both JS numbers (Lighthouse and full-scroll), HTML, CSS and font bytes per route.
- **Timing:** Lighthouse medians of 3, and `astro build` median of 3 with peak RSS. All of these come from the same session as their baseline.
- **Visual:** a homepage screenshot diff at 360, 768 and 1280 px, light and dark, in pixels.
- **Gates:** all of them.
- **Rollback:** one paragraph.

A change that cannot be measured as positive is reverted rather than shipped.

## Decisions needed before Phase 1

1. **JS target:** confirm the ≥30% homepage JS target is measured on full-scroll transfer. Lighthouse's 2.4 KB is analytics.
2. **Hydration approach:** confirm #1 (interaction-triggered hydration) over a vanilla rewrite.
3. **Branches:** this session can push only to `claude/fervent-turing-x1arva`. One branch per workstream needs your go-ahead for the extra branch names.
4. **For a human, outside the repo:** switch `www` → apex from 307 to 308 in Vercel.
