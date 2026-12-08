# Optimization backlog

Assets to enhance and optimize next, with the evidence for each item. Nothing here has shipped yet.
Items marked **copy** change reader-facing text and need editorial sign-off.

_Started 2026-12-08 from a Search Console Insights snapshot (last 3 months): **12 clicks** (previously 0) and **2.84K impressions** (+1,572%). Click-through rate is about 0.4%._

## Search Console signals

| Page | Clicks (3 mo) | Observation | Next step |
| --- | ---: | --- | --- |
| `/inflammation` | 5 | Top page, with almost half of all clicks. It has an FAQ and links to 4 of the 7 inflammatory-condition pages. | Check which queries drive it in the GSC Performance report. Consider links to the remaining condition pages (`/sarcoidosis`, `/systemic-sclerosis`, `/membranous-nephropathy`, `/dry-eye-disease`) where the text already discusses them. |
| `/alpha-msh` | 1 | Shows with its OG thumbnail. | None; keep as a reference for a healthy page. |
| `/biased-agonism` | 1 | The **only top page without an FAQ** block, so it has no FAQPage markup. | **copy:** an FAQ (3–5 cited Q&As), if the editors want one |
| `/mc1r-selectivity` | 1 | In Insights it shows the **favicon instead of the OG thumbnail**. Its `<title>` is "Potent, but not precise", with no "MC1R" or "selectivity" in it. The markup and OG image (91 KB, 1200×630) match pages that do get a thumbnail. | Use URL Inspection to check whether Google has fetched `og/mc1r-selectivity.png`. **copy:** add a `seoTitle` such as "MC1R selectivity: why potent agonists aren't precise" (the visible h1 is unchanged). |
| `/melanocortin-antagonists` | 1 | Also shows the **favicon instead of the thumbnail**; the markup matches healthy pages. | Same URL Inspection check. If both pages are simply not fetched yet, this resolves on recrawl. |

## Site-wide

1. **Title length (copy)**: 39 titles are over about 60 characters (`docs/seo-audit.md`). At 0.4% CTR, truncated titles are the most likely limit on clicks. Apply `seoTitle` overrides to the pages with the most impressions first.
2. **OG images: 8.4 MB of PNGs** in `public/og` (about 90 KB each). Re-encoding them, for example as palette-quantized PNG, would cut this without changing how they look. They are only fetched by crawlers and social previews, so the gain is crawl budget and preview speed, not page speed.
3. **`/glossary` HTML is 132 KB.** About 47 KB of it is JSON-LD, mostly the new `DefinedTermSet` with 104 terms. That's acceptable now, but watch it as the glossary grows.
4. **Rich Results Test** (manual; it has no API): run it on `/alpha-msh`, `/receptors/mc1r`, `/selectivity`, `/glossary` and `/explorer` after each deploy that touches schema.
5. **Submit `https://melanocortin.com/sitemap.xml`** in Search Console, if that hasn't been done.
6. **Accessibility coverage**: `npm run check:a11y` now covers every page in CI. Next: add keyboard checks for the other interactive tools (`/explorer`, `/dose-curve`, `/selectivity`), as was done for the POMC tree.
