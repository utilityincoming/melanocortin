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
