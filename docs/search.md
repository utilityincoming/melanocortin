# Search

_Written 2027-01-01. Iteration 1 shipped; iterations 2–4 are proposals._

## What already exists

Site-wide search is not missing. `/directory` ranks every page by how directly it
names the query, with alias and abbreviation handling, PDB codes redirected to
`/structures`, URL sync through `?q=`, focus management, and a server-rendered
browse list that works with JavaScript off. It is reached from the homepage
("Search all N pages"), from `/404`, and from the footer. `/literature` is a
second, separate search — full faceted filtering over the reference records,
with saved views and letter pages giving fixed indexable subsets.

Anyone proposing to "add search" should read `src/scripts/directory.ts` first.

## The gap this addresses

The directory indexed **metadata, not prose**: page title, subject group,
one-line blurb, slug, plus hand-curated aliases on nine pages and `data-terms`
on the `/selectivity/*` pages. Topics the site covers at length were therefore
unfindable from its own search unless a curator had added the word.

Measured against the real index before iteration 1 — eight of twelve sampled
topics the site covers could not be found:

| Query | Written about on | Findable |
| --- | ---: | --- |
| placebo | 30 pages | no |
| cyclic AMP | 20 pages | no |
| hyperpigmentation | 6 pages | no |
| weight regain | 3 pages | no |
| constitutive activity | 3 pages | no |
| bioavailability | 2 pages | no |
| priapism | 2 pages | no |
| injection site | 1 page | no |
| appetite, pigmentation, red hair, blood pressure | 17–75 pages | yes |

The four findable ones are findable only because those words happen to appear in
a title or blurb.

## The constraint that decides the shape

`scripts/check-script-budget.mjs` caps executable JavaScript at **20,000 bytes
per page**, counting imported chunks, and asserts that a page names **at most one
tool**. `/structures` sits at 18,969 bytes — about a kilobyte spare. The nav is
deliberately JavaScript-free, built from `<details>`.

So nothing that ships to every page can carry a search index, and no search
library fits: Pagefind alone is roughly 70 KB of WebAssembly and JavaScript. The
budget has been defended on purpose and this work stays inside it.

The way through is that **the budget counts script bytes and their static
imports**. An index fetched as JSON at runtime is data, and sits outside the
budget entirely. `/directory` already owns a tool slot, so depth can be added
there at no cost to any other page.

## Iteration 1 — section index (shipped)

`src/integrations/section-index.mjs` writes `dist/search-index.json` at
`astro:build:done`: every article `<h2>` on every indexable non-literature page,
as `[route, [[slug, heading], …]]`. 515 sections across 96 pages, 36 KB raw and
10.3 KB gzipped. `src/scripts/directory.ts` fetches it when a reader first types
and lists matches under "Mentioned in these sections", linking to the
`#section-…` anchor.

Measured cost: `/directory` went from 13,213 to 14,549 bytes of JavaScript, and
**the largest page on the site is unchanged at 18,969**.

Two deliberate choices:

- **Sections supplement the page results; they do not reorder them.** Only pages
  the query did not already name appear in the section list, so it answers
  "where is this discussed?" rather than repeating the list above it. The
  trade-off: when a page matches by name, its sections stay hidden, so
  "energy partitioning" returns the MC3R page but not the heading that asks the
  question. Worth revisiting if readers want the deeper anchor regardless.
- **Headings come from the rendered HTML**, because that is where the ids exist —
  `src/lib/reading.ts` anchors and de-duplicates them after the page is built.
  Reading them anywhere else would risk linking to anchors that don't exist. All
  515 were verified to resolve; they cannot dangle by construction, since each
  slug is read from the page it points into.

**Honest limit: this does not close the table above.** Heading text is not prose,
so `weight regain`, `hyperpigmentation` and `priapism` are still unfindable. What
it does fix is question-shaped navigation — `rebound` and `cardiovascular`
returned nothing before and now land on the right section of `/710go` — and it
puts the index file and its plumbing in place, which is most of iteration 3.

## Iteration 2 — rank the existing tiers against prose hits

Section hits are currently a separate group below the page results. Once prose
is indexed the two will compete, and the tuned priority ladder in `rank()`
(exact key, title prefix, key contains, body contains) should stay tier 1 so
exact-name queries are never buried under prose matches.

## Iteration 3 — prose in the index

Add a trimmed text field to each section entry. The file grows; it is still
fetched once, on demand, by the one page that needs it. The decisions are how
much text per section, whether to stem, and what the gzipped ceiling should be
before the fetch becomes rude on a phone.

## Iteration 4 — an entry point from the header, only if free

A plain `<form method="get" action="/directory#page-search">` in the nav needs no
JavaScript and keeps the nav script-free. That is the only version worth having;
a keyboard-driven overlay would tax all 480 pages and is not affordable.

## Open questions

- How much weight is acceptable for a fetched index?
- Should prose hits form a third results group, or merge with sections?
- Do section-level results complicate the indexable-subsets story that the
  `/literature` letter pages were built to serve?
