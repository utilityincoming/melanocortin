# Optimization backlog

Assets to enhance and optimize next, with the evidence for each item. Finished items are marked ✅ with the date they shipped.
Items marked **copy** change reader-facing text and need editorial sign-off.

_Started 2026-12-08 from a Search Console Insights snapshot (last 3 months): **12 clicks** (previously 0) and **2.84K impressions** (+1,572%). Click-through rate is about 0.4%._

## Search Console signals

| Page | Clicks (3 mo) | Observation | Next step |
| --- | ---: | --- | --- |
| `/inflammation` | 5 | Top page, with almost half of all clicks. It has an FAQ and links to 4 of the 7 inflammatory-condition pages. | ✅ 2026-12-08: linked `/dry-eye-disease` and `/systemic-sclerosis` where the text already names them; no wording changed. The page doesn't mention sarcoidosis or membranous nephropathy, so linking them would need new copy. Still to do: check which queries drive it in the GSC Performance report. |
| `/alpha-msh` | 1 | Shows with its OG thumbnail. | None; keep as a reference for a healthy page. |
| `/biased-agonism` | 1 | Was the **only top page without an FAQ** block. | ✅ 2026-12-08: 4-question FAQ drafted only from claims already cited on the page; in editorial review. |
| `/mc1r-selectivity` | 1 | In Insights it shows the **favicon instead of the OG thumbnail**. Its `<title>` is "Potent, but not precise", with no "MC1R" or "selectivity" in it. The markup and OG image (91 KB, 1200×630) match pages that do get a thumbnail. | Use URL Inspection to check whether Google has fetched `og/mc1r-selectivity.png`. ✅ 2026-12-08: `seoTitle` "MC1R selectivity: why potent agonists aren’t precise" added (#159); answer-first lede (#161). |
| `/melanocortin-antagonists` | 1 | Also shows the **favicon instead of the thumbnail**; the markup matches healthy pages. | Same URL Inspection check. If both pages are simply not fetched yet, this resolves on recrawl. |

## Site-wide

1. ~~**Title length**~~ **Closed 2027-01-01.** Measured against the built output: of 100 indexable content pages (literature records excluded, since their titles are generated and capped at 76), **2** exceed 60 characters, both at 62 — `/receptors` and `/resomelagon`. Two characters is not a CTR cause. `docs/seo-audit.md` is now stale in its headline findings too: it reports "39 of ~60" titles and "56 of ~60" descriptions over budget, against 2 and 2 today. Re-audit or retire that document rather than working from it.
   *Earlier note (2026-12-08), kept for the trail:* 49 pages already used `seoTitle` and only the homepage title was over 60 (63). The conclusion stands and is now better supported: at 2.84K impressions with no ranking data, **low average position** is the remaining explanation for the 0.4% CTR, and confirming it needs the Performance report.
2. ✅ **OG images** (2026-12-08): re-encoded as palette PNG, from 8.55 MB to 4.76 MB, with a worst-case mean pixel difference of 0.02/255. `make-og.mjs` now writes the same encoding.
3. **`/glossary` HTML is 132 KB.** About 47 KB of it is JSON-LD, mostly the new `DefinedTermSet` with 104 terms. That's acceptable now, but watch it as the glossary grows.
4. **Rich Results Test** (manual; it has no API): run it on `/alpha-msh`, `/receptors/mc1r`, `/selectivity`, `/glossary` and `/explorer` after each deploy that touches schema.
5. **Submit `https://melanocortin.com/sitemap.xml`** in Search Console, if that hasn't been done. The URL itself is sound: `astro.config.mjs` emits a flat `sitemap.xml` alongside the `@astrojs/sitemap` index precisely because that is the address crawlers probe first, and `robots.txt` points at it. Only the submission is outstanding.
6. ✅ **Accessibility coverage** (2026-12-08): `/explorer` and `/selectivity` now expose pressed state and announce selections. `/dose-curve` already worked. All three have keyboard checks in `check:a11y`.
7. ✅ **FAQ coverage** (2026-12-08): `/glp1-and-melanocortin` and `/why-melanocortins` were the last article pages without an FAQ. Both now have one, drafted only from claims already cited on the page; in editorial review. The `/selectivity/*` data pages, `/explorer` and `/glossary` stay without one on purpose.
8. **Dependabot: 22 `tar` alerts** (checked 2026-12-08). All are in `tar` 7.5.24, pulled in only through `@astrojs/vercel` → `@vercel/nft` → `@mapbox/node-pre-gyp`. Every advisory is about parsing or extracting a hostile archive, and no code path here does that: nft uses node-pre-gyp only as a lookup table for static analysis, and node-pre-gyp loads `tar` lazily, only inside its `install`/`package` commands, which nothing in this project runs. The site ships as static files, so none of this reaches production. The only patched line is `tar` 8, and **an npm override to `tar@^8` is unsafe**: 8.x is a rewrite whose `extract()` and `create()` return Promises instead of Node streams, which breaks node-pre-gyp's install and package code. (The build output was byte-identical, but only because that code never runs.) Revisit when `@mapbox/node-pre-gyp` or `@vercel/nft` moves to `tar` 8; until then the alerts can be dismissed as "vulnerable code not actually used".

## Pass of 1 January 2027

Run offline: the Search Console API was unreachable this session because
`scripts/gsc-report.mjs` reads the service-account JSON from the
`GSC_SA_KEY_JSON` **environment variable**, and no such variable was set.
Everything below was measured against `dist/` instead, so nothing here depends
on query data.

- ✅ **Snippet length.** Two content pages exceeded the ~160-character display
  limit. `/conditions` was 209 and truncated mid-sentence; it now carries a
  156-character `seoDescription`, leaving the full three-sentence lede visible
  on the page. `/setmelanotide` is 161 — one character over, left alone.
- ✅ **Duplicate metadata.** None. No repeated `<title>` or description across
  all 454 indexable pages.
- ✅ **OG files for the two favicon pages.** `/mc1r-selectivity` and
  `/melanocortin-antagonists` both serve valid 1200×630 PNGs of about 50 KB,
  the same shape as `/alpha-msh`, which does get a thumbnail. The files are
  therefore not the problem, and the open question for both is narrowed to
  whether Google has fetched them — the URL Inspection check in the table above.
- **Generic OG card.** Seven content pages fall back to `og/default.png`:
  `/710go`, `/compare`, `/corrections`, `/illustrations`, `/methodology`,
  `/research` and `/selectivity/structures`. Worth a card each if any starts
  drawing impressions. `/710go` is deliberate for now — see the note in
  `make-og.mjs` about the proprietary fonts it renders with.

## Page weight — literature records (2027-01-02)

The longest literature record was 92 bytes under the 90 KB cap that
`check-references.mjs` enforces, so the next component added to the nav would
have broken the build. Setting `scopedStyleStrategy: 'class'` in
`astro.config.mjs` returned **1.6 KB to every page, 0.9 MB across the site**:

| | attribute (Astro default) | class |
| --- | ---: | ---: |
| `literature/pmid-33137293` | 92,068 (92 spare) | 90,470 (1,690 spare) |
| `literature/pmid-17077189` | 91,665 (495 spare) | 90,116 (2,044 spare) |
| all 479 pages | 43.70 MB | 42.84 MB |

Astro's default marks every element of a component that has scoped styles with
`data-astro-cid-<hash>` — 5,424 bytes on a record page, and the same hash again
in each CSS selector. A class costs less because it joins an existing `class`
attribute rather than adding an attribute of its own, and `.astro-<hash>` is
shorter than `[data-astro-cid-<hash>]` in the stylesheet too. Both forms are one
class worth of specificity, so the cascade does not move: 10 routes at two
viewports were pixel-identical before and after, and nothing in `src/` or
`scripts/` reads the attribute form.

**What was ruled out, and why, so nobody re-treads it:**

- **Linking the stylesheet instead of inlining it.** CSS is 54% of a record
  page, so this is the obvious move and it is already settled: the comment on
  `build.inlineStylesheets` records that three linked sheets put LCP at
  1597–1920 ms on `check:performance`'s slow-4G profile against a 1500 ms
  budget, versus 790–1000 ms inline. Reversing it trades a build failure for a
  performance failure.
- **Splitting CSS per route.** Already happens — eight sampled pages produced
  seven distinct payloads. What remains is a shared core that a record page
  genuinely draws on; Chromium reports 69% of it used, and the unused third is
  mostly `:hover`, focus and other-viewport rules.
- **Tailwind scanning.** `global.css` already carries `@source not` exclusions
  for the literature sources, so literature-only utilities are never generated.
- **Compressing the HTML.** Already on: a record page holds 10 bytes of
  inter-tag whitespace.
- **Trimming the footer or JSON-LD.** 6.5 KB and 5.4 KB respectively, both real
  content rather than waste.
