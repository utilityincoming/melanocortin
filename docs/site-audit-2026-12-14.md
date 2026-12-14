# Site audit, 2026-12-14

A follow-up to [the optimization plan](optimization-plan-2026-12-14.md). It covers what `scripts/audit-site.mjs` does not: the live deployment, freshness metadata, external citation links, browser behaviour under the real CSP, and the remaining on-page hygiene. Nothing in the site was changed.

## What was checked

| Area | Method | Scope |
| --- | --- | --- |
| Existing guards | `npm run build` (6 postbuild guards) and `check:a11y` | All 92 pages, light and dark |
| On-page hygiene | parse5 pass over the built HTML | All 92 pages |
| Browser behaviour | Chromium at 360 px with the exact `vercel.json` headers served. Listened for `securitypolicyviolation`, console errors, page errors, failed requests and horizontal overflow. The homepage was scrolled to hydrate every island. | 92 routes × light and dark |
| Live parity | Compared live `robots.txt`, `sitemap.xml`, headers and HTML with the local build of the same commit | Site-wide |
| External links | `HEAD`, then `GET`, following redirects, 4 at a time. 404s re-checked with a browser user agent. | 356 unique URLs on 53 hosts (664 links) |

## Findings

### 1. Live `lastmod` and `dateModified` are wrong for most pages (high)

Vercel builds from a shallow clone. `src/lib/pagedates.mjs` rightly refuses a shallow-boundary commit, then falls back to the committed manifest, and then to the file's mtime. On the deployed site:

| Bucket | URLs | Example |
| --- | ---: | --- |
| Manifest date older than the page's last real change | **63 of 91**; 49 of them read `2026-11-11` | `/pomc` real `2026-12-12`, live `2026-11-11`. `/about` real `2026-12-07`, live `2026-11-11`. |
| Not in the manifest, so the mtime fallback applies | **11** | `/atumelnant` real `2026-12-07`, live `2026-12-14` (later than any commit touching it) |
| Correct, because the change is within the clone depth | Remainder | `/pipeline` `2026-12-13` |

- **Where it shows:** the live sitemap and the Article/MedicalWebPage `dateModified` agree with each other. Both are wrong in the same way.
- **Why no gate caught it:** a local checkout has enough history for `git log` to answer, so the build is correct locally. The `sitemap-lastmod` audit only compares the sitemap with the JSON-LD.
- **Consequence:** this is the "synthetic `lastmod`" failure the module's own header warns about. Updated pages look stale, and some unchanged pages look new.
- **Fix:** this merges with plan item #2, batching `pagedates`.
  1. Regenerate the manifest (`npm run pagedates`) as part of every content PR, and add a CI guard: checkout with `fetch-depth: 0`, then fail if the regenerated manifest differs from the committed one.
  2. Replace the mtime fallback with the newest manifest date of a dependency or the commit date of `HEAD`, never the build day.
  3. Read every page's date from one `git log` pass.

  Verify by comparing a Vercel preview's sitemap with a full-history local build: they must be identical.

### 2. Eight dead citation and reference links (medium, needs an editor)

All 8 return 404 to a browser user agent. Wayback could not be reached from this environment, so no replacement was checked.

| URL | Cited on |
| --- | --- |
| `palatin.com/press_releases/…melody-1-pivotal-phase-3…` | `/dry-eye-disease`, `/pl-9643` |
| `palatin.com/press_releases/…second-quarter-fiscal-year-2026…` | `/dry-eye-disease`, `/pl-9643` |
| `palatin.com/press_releases/…bremelanotide-co-administered-with-glp-1-gip-tirzepatide…` | `/pipeline` |
| `palatin.com/press_releases/…melody-1…arvo-2025/` | `/pl-9643` |
| `palatin.com/press_releases/…phase-2-ulcerative-colitis…pl8177/` | `/pl-8177`, `/ulcerative-colitis` |
| `palatin.com/press_releases/…orphan-drug-designation-pl-8177…uveitis/` | `/pl-8177` |
| `crinetics.com/press-releases/…first-patient-dosed-in-pivotal-adult-trial-of-atumelnant…` | `/congenital-adrenal-hyperplasia`, `/pipeline` |
| `melanotanii.com/articles/the-vitiligo-readout` (sister site, network panel) | `/afamelanotide` |

- **Palatin may recover on its own.** Its own index at `/investors/press-releases/` still links the same `/press_releases/…` URLs, and they 404 there too. Recheck in a week before replacing anything.
- **The sister-site article is gone.** It no longer appears in `melanotanii.com/articles/`. Either restore it there, or remove it from `src/data/network.ts`.

Replacing a cited source is an editorial change, so it needs sign-off. Archived copies are the least intrusive substitute.

**Not broken:** 40 URLs answered 403 or 503 to an automated client, from publishers' bot walls on ScienceDirect, OUP, OMIM, NEJM, ACS, Rhythm IR and Business Wire. Three legacy `www.ncbi.nlm.nih.gov/pmc/articles/…` links redirect to `pmc.ncbi.nlm.nih.gov`. Updating those is a mechanical URL change, not a citation change.

### 3. Hosting settings (low, outside the repo)

- **`www` → apex redirect:** it is a **307**, which is temporary. Make it a permanent redirect in the Vercel domain settings.
- **HSTS preload:** the header carries `preload`, but `hstspreload.org` reports the domain as **not submitted**. Either submit it (the 307 above must be permanent first) or drop the `preload` token. Both are one-way-ish decisions, so this is for the site owner.
- **CSP has no reporting endpoint.** Violations in production are invisible. A static site would need an external collector; this is worth having before the hash-based CSP (plan item #5).

### 4. Clean

- **Browser sweep:** 0 CSP violations, 0 console errors or warnings, 0 page errors, 0 failed first-party requests and 0 horizontal overflow at 360 px, on all 92 routes in light and dark.
- **Existing guards:** 8,473 internal links, 0 broken, 0 orphans. Sitemaps, robots, canonical, social meta, headings, JSON-LD and rich-result fields all pass.
- **Live parity:** live `robots.txt` and the sitemap URL set are identical to the build. The only HTML differences are Vercel's `?dpl=` skew-protection query and its analytics config.
- **Status codes:** unknown paths return a real 404 with the site's 404 page, and the manifest is served as `application/manifest+json`.
- **Hygiene:**
  - 0 duplicate IDs. No `<img>` without `alt`; the site's only `<img>` is the favicon, and all art is inline SVG.
  - 0 `http://` links. 0 `target="_blank"` without `rel`. 0 links without an accessible name. No iframes.
  - Every page has `lang="en-US"` and a viewport tag.
- **OG images:** all 92 are 1200×630 PNGs, the largest 55.7 KB. `og/default.png` is unreferenced today, but it is the intended fallback for any page missing from `src/data/og-manifest.mjs`: keep it.

### 5. Meta lengths (mechanical, but they are copy)

These are outside the usual 20–60 character title and 70–160 character description ranges. Each fix is a one-line edit, but the wording needs sign-off.

| Page | Problem |
| --- | --- |
| `/about` | Title "Editorial standards" (19 characters) |
| `/why-melanocortins` | Title "Why melanocortins" (17 characters) |
| `/melanocortin-agonists` | Description 161 characters |
| `/vitiligo` | Description 163 characters |

The two descriptions are cut by one to three characters at most, so this is cosmetic. The two short titles are a missed chance to add context, such as "Editorial standards · melanocortin.com".

## Next steps, in order

1. **Fix freshness dates** (finding 1, together with plan item #2). It's the only finding where the live site states something false, it touches no copy or design, and it gets the build-time win in the same PR.
2. **Hydrate homepage islands on first interaction** (plan item #1). This is the large payload win, and the baseline proves it's visually inert. It's waiting on your approval of the approach and the full-scroll JS metric.
3. **Font preload** (plan item #3), after the all-route above-the-fold scan.
4. **Redirect hygiene** (plan item #4), plus the two Vercel settings in finding 3.
5. **Editorial queue, for sign-off and not for me:** dead links (finding 2), recheck Palatin first; the meta lengths (finding 5); and the PMC host updates.
6. **Phase 2:** hash-based CSP, ideally after a reporting endpoint exists; then `reading.ts` if the maintainability case is wanted; then the branch prune list.
