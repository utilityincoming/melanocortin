# Editorial reference design

## Baseline

Astro 7 prerenders HTML through Vite for Vercel. Tailwind 4 utilities, global CSS, scoped Astro styles and three homepage stylesheets share responsibility for presentation. React 19 powers the homepage islands. The project already ships subset Source Serif 4 with metric-adjusted local fallbacks. The body was 17px serif, article headings roughly 36/24/20px, with system sans for navigation and monospace for labels. Most margins follow Tailwind’s 4px scale. Figure captions and tools also have local sizes and colors. The cream and sienna palette has system dark mode, but tool swatches and alert fills vary by component.

## Interaction inventory before changes

| Surface | Keyboard and focus | Narrow layout | Without JavaScript |
|---|---|---|---|
| Navigation, FAQ, homepage directory, assay notes | Native links and summary controls, global focus outline | Mobile disclosure, stacking categories | Native controls work |
| Byline and figure citation tools | Buttons with status feedback | Wrapping actions | Text or source links available |
| Receptor–ligand explorer | Receptor and ligand buttons | Scrollable table | Matrix visible, selection unavailable |
| Selectivity visualizer | Ligand buttons with pressed states | Wrapping selector and scaled charts | Prerendered chart and ligand pages |
| Binding matrix | Filter selects and source links, static SVG discs | Horizontal data table | All records and sources visible |
| Dose model | Native range, values updated in script | Scaled SVG, potentially clipped results | Empty paths and results |
| Pipeline tracker | Static linked program rows | Wide stage chart | Stages and text visible |
| POMC tissue and peptide controls | Buttons and keyboard shortcuts on interactive nodes | Responsive figure | Initial diagram and prose |
| Homepage tissue atlas, sequence, scaffold presets, receptor dials, binding preview, selectivity preview, pipeline strip | Buttons, SVG keyboard handlers, local focus styles | Stacked cards and scaled plots | Initial server-rendered view |
| Site search, active article contents | Absent | — | Directory available |

## Shared system

Keep Source Serif 4 for headings, system sans for body and interfaces, and system mono with tabular numerals for data. The rem scale advances by 1.25 from body to display. Body measure is 74ch. Use Tailwind spacing units in steps of 4px, with 8, 16, 24 and 48px at component boundaries. Use background and elevated surface for sections, ink and muted ink for type, sienna for actions and provenance, and separately named warning and approval colors. Tier text always accompanies color. Preserve per-receptor colors as figure data.

Shared components include Nav, Byline, Cite, References, KeyTakeaways, Figure, ScientificFigure, FAQ, RelatedPages, SiteIndex, VariantCard, and the article and base layouts. All published scientific inputs belong in their original data modules or page source. A page-level source count must be labeled as such. Only count specific figure or claim sources when they are explicitly attached.

The clinical-story skin illustration also has a native range input with an accessible percentage label. Its initial exposure illustration renders in HTML. The homepage dose preview uses a separate native release-profile range. The main pipeline is a static stage chart, while its homepage preview supports receptor filtering and selection of an individual program.

## Token and component reference

| Purpose | Implementation |
|---|---|
| Page and panel | `--bg`, `--surface`, `--bg-elevated` |
| Text and controls | `--text`, `--text-muted`, `--ui-line`, `--accent`, `--accent-strong` |
| Provenance and evidence | `--provenance`, `--warning`, `--success`, `--tier-late`, `--tier-mid`, `--tier-mechanism` |
| Reading scale | `--type-body`, `--type-subhead`, `--type-heading`, `--type-title`, `--measure` |
| Data | Tabular mono numerals, explicit units, named stages, stable record anchors |
| Page discovery | The header links to directory search. SiteIndex filters the shared taxonomy, including the ligand and receptor detail pages. Without scripting, the same links remain in HTML. |
| Article navigation | ReadingNav uses native disclosure and section anchors. The active link has `aria-current="location"`. Section order determines previous and next links. |
| Provenance | During prerendering, parse5 identifies figures, existing bibliography entries and inline citation groups. Insertions use source offsets to preserve the original markup. Figure and claim links lead to the original records. |
| Evidence tiers | Conditions use the editorial tier ID. The pipeline uses the existing stage and approval fields. Repeated text and border patterns distinguish similar hues. |
| Matrix | Tab enters the graphic. Arrows move by ligand or receptor. Enter follows a stable cell link. The panel exposes the assay and source, and the HTML table works independently. |
| Dose model | Prerendering and the range control call the same model functions. The initial SVG and all nine result cells are available with scripting disabled. |
| Figures and print | SVG view boxes reserve drawing dimensions. Eligible offscreen diagrams defer painting and homepage React figures hydrate on visibility. Print CSS removes controls, retains the disclaimer and appends bibliography URLs. |

Where an attribution names an unspecified collection of analyses, the interface links to the original source note. For a figure or takeaway group supported only by a page bibliography, the badge explicitly labels the page-wide source count. An illustrative model links to its model note.

## Verification

The baseline production build passed its whitespace, internal-link and related-graph checks. The baseline browser suite stopped at a homepage selector for an older hero. Builds and checks ran at the phase boundaries. The final browser check validates the current hero and retains the existing schematic checks.

- Compared the original and redesigned output across 92 HTML files, including the 404 page. Canonical URLs, 455 reference entries and their links, 742 citation markers and targets, 59 figure captions, 67 SVG descriptions, all four condition tier headings, licensing links and footer medical disclaimers matched.
- Compared all three dose paths and all nine displayed results at each of the 31 supported slider settings with the original build. All matched.
- Ran the production build, postbuild checks, Astro diagnostics, figure tests at 320/360/768/1280px in both color schemes, and keyboard, print and JavaScript-disabled UI checks.
- Swept 91 public pages at 360/768/1280px for page overflow and browser errors. Ran automated WCAG A/AA checks in Chromium on all 91 pages at 360px in light and dark modes.
- Browser measurements use a locally served production build. Real-user Core Web Vitals require traffic on a deployed version. Automated accessibility checks and keyboard tests do not establish conformance across all assistive technologies.

On a cold Chromium mobile profile (360px, 4× CPU slowdown, 120ms latency, 1.6Mbps download), LCP was 0.94–1.12s and CLS was zero on AgRP selectivity, GLP-1 and melanocortin, the binding matrix, the dose model, conditions and the system overview. Every rendered figure element had an ID, and all generated contents and provenance fragments resolved.

To reproduce the browser checks, serve the production build on port 4321, point `CHROMIUM_PATH` at Chromium, and run `npm run check:figures` and `npm run check:ui`. Both accept `FIGURE_CHECK_URL` to use another server.

## Assay terminology

Reserve “p-value” for a statistical test. For an assay, use the reported metric (pKi, pKd or pIC50), or “−log molar value” when several endpoints share an axis. Define the measures on first use. Preserve the original endpoint, assay context, numerical precision and concentration units.
