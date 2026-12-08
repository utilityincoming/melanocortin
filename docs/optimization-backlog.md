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

1. ~~**Title length**~~ **Corrected 2026-12-08:** this item was stale. `docs/seo-audit.md` predates the fix: 49 pages already use `seoTitle`, and only the homepage title is over 60 characters (63). Title length is therefore not the likely cause of the 0.4% CTR. Check the Performance report for average position next; at 2.84K impressions with no ranking data, low position is the more likely explanation.
2. ✅ **OG images** (2026-12-08): re-encoded as palette PNG, from 8.55 MB to 4.76 MB, with a worst-case mean pixel difference of 0.02/255. `make-og.mjs` now writes the same encoding.
3. **`/glossary` HTML is 132 KB.** About 47 KB of it is JSON-LD, mostly the new `DefinedTermSet` with 104 terms. That's acceptable now, but watch it as the glossary grows.
4. **Rich Results Test** (manual; it has no API): run it on `/alpha-msh`, `/receptors/mc1r`, `/selectivity`, `/glossary` and `/explorer` after each deploy that touches schema.
5. **Submit `https://melanocortin.com/sitemap.xml`** in Search Console, if that hasn't been done.
6. ✅ **Accessibility coverage** (2026-12-08): `/explorer` and `/selectivity` now expose pressed state and announce selections. `/dose-curve` already worked. All three have keyboard checks in `check:a11y`.
7. ✅ **FAQ coverage** (2026-12-08): `/glp1-and-melanocortin` and `/why-melanocortins` were the last article pages without an FAQ. Both now have one, drafted only from claims already cited on the page; in editorial review. The `/selectivity/*` data pages, `/explorer` and `/glossary` stay without one on purpose.
8. **Dependabot: 22 `tar` alerts** (checked 2026-12-08). All are in `tar` 7.5.24, pulled in only through `@astrojs/vercel` → `@vercel/nft` → `@mapbox/node-pre-gyp`. Every advisory is about parsing or extracting a hostile archive, and no code path here does that: nft uses node-pre-gyp only as a lookup table for static analysis, and node-pre-gyp loads `tar` lazily, only inside its `install`/`package` commands, which nothing in this project runs. The site ships as static files, so none of this reaches production. The only patched line is `tar` 8, and **an npm override to `tar@^8` is unsafe**: 8.x is a rewrite whose `extract()` and `create()` return Promises instead of Node streams, which breaks node-pre-gyp's install and package code. (The build output was byte-identical, but only because that code never runs.) Revisit when `@mapbox/node-pre-gyp` or `@vercel/nft` moves to `tar` 8; until then the alerts can be dismissed as "vulnerable code not actually used".
