# Reference-site verification

Tested the production build served over HTTP in Chromium. The build contains the homepage and 90 deep pages. The related-reading graph covers 75 destinations. The checks below use the built HTML, CSS, scripts and fonts.

| Requirement | Result | Evidence |
| --- | --- | --- |
| Search and vocabulary | PASS | Checked the search entry on every deep page and compared directory links with every content route. In the browser, `pKi` returned the binding matrix, `agrp` returned the AgRP selectivity record, a misspelling returned matches, and an unknown string showed the empty state. |
| Breadcrumbs | PASS | Compared the visible ancestor links with the ordered URLs in each of the 90 deep pages’ JSON-LD BreadcrumbList entries. |
| Long-article navigation | PASS | On the GLP-1 article, opened the sticky contents list, selected a section and verified both its URL fragment and the active link’s `aria-current`. |
| Dark mode | PASS | Tested the system dark preference, selected Light, reloaded and checked the rendered background, then returned to System. Theme selection runs in the document head. The UI and figure styles use theme tokens, including local scientific palettes. |
| Responsive layout | PASS | Captured all twelve viewports below and checked for page-level horizontal overflow. The matrix and pipeline screenshots show the tools themselves. |
| Accessibility and keyboard | PASS | Axe found zero automated WCAG A/AA violations across eight audits. On the matrix, arrow keys moved by row and column and Enter opened the selected table cell. On the pipeline, activating Stage link with Enter targeted the named program. The focus styles cover links, inputs and diagram controls. [Audit output](evidence/accessibility.json) |
| Record links and missing data | PASS | Opened fresh URLs for a matrix cell, explorer pair, ligand detail pair and pipeline stage with scripting enabled and disabled. Each target existed in the initial HTML and appeared in the viewport. Missing catalog records use “Not cataloged.” |
| Encoding in dark mode and grayscale | PASS | Compared the matrix renderings. Disc diameter and printed values distinguish potency, while barred rings distinguish antagonists. The outline keeps its full opacity as the fill varies. The catalog supplies no contested-record classification. [Dark matrix](evidence/matrix-dark.webp) · [Grayscale print matrix](evidence/matrix-print-grayscale.webp) |
| Mobile performance and fonts | PASS | Lighthouse mobile navigation and interaction measurements appear below. Inspected all four self-hosted Source Serif 4 WOFF2 files. They use the Latin subset and `font-display: swap`. |
| Article print output | PASS | Printed POMC to A4 and extracted text from the PDF. The Harno figure attribution, editorial byline, numbered references with external URLs, license and educational disclaimer survived. [Sample PDF](evidence/pomc-print.pdf) |
| Article with JavaScript disabled | PASS | Loaded the GLP-1 article in a new browser context with JavaScript disabled and checked that its figure, caption, table rows and bibliography were visible. |
| Citation and consistency guards | PASS | Postbuild verified 1,781 reference, citation and return fragments. Changed one TRANSCEND percentage in a disposable copy of the build and confirmed the consistency guard failed with one new candidate. [Editorial report](consistency-report.md) |

## Responsive evidence

| Page | 360 px | 768 px | 1280 px |
| --- | --- | --- | --- |
| Homepage | [360 px](evidence/home-360.webp) | [768 px](evidence/home-768.webp) | [1280 px](evidence/home-1280.webp) |
| GLP-1 article | [360 px](evidence/article-360.webp) | [768 px](evidence/article-768.webp) | [1280 px](evidence/article-1280.webp) |
| Binding matrix | [360 px](evidence/matrix-360.webp) | [768 px](evidence/matrix-768.webp) | [1280 px](evidence/matrix-1280.webp) |
| Pipeline ladder | [360 px](evidence/pipeline-360.webp) | [768 px](evidence/pipeline-768.webp) | [1280 px](evidence/pipeline-1280.webp) |

## Lighthouse mobile

Chromium ran Lighthouse with DevTools mobile network throttling and 4× CPU slowdown. LCP and CLS come from the navigation. INP comes from a separately recorded keyboard interaction on each page. Field INP at the 75th percentile is deferred because a browser lab run cannot establish real-user traffic percentiles. [Raw measurements and settings](evidence/lighthouse-mobile.json)

| Page | Performance / 100 | LCP | CLS | Lab INP |
| --- | ---: | ---: | ---: | ---: |
| Homepage | 96 | 2.14 s | 0 | 36 ms |
| GLP-1 article | 98 | 1.86 s | 0 | 30 ms |
| Binding matrix | 98 | 1.94 s | 0 | 37 ms |
| Pipeline ladder | 98 | 1.91 s | 0 | 32 ms |

## Reproducing the checks

Run `npm ci`, `npx astro check` and `npm run build`. Serve `dist` and set `FIGURE_CHECK_URL` to that origin and `CHROMIUM_PATH` to Chromium. Run `npm run check:figures`, `npm run check:ui`, `npm run check:design` and `npm run check:performance`. The last two commands regenerate the evidence in this directory.
