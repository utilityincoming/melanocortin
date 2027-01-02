# Search

_Written 2027-01-01. All four iterations shipped._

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

Measured against the real index before this work — eight of twelve sampled
topics the site covers could not be found. **All eight now resolve**, verified in
a browser; the rightmost column gives where each lands:

| Query | Written about on | Was | Now lands on |
| --- | ---: | --- | --- |
| placebo | 30 pages | no | `/710go#section-rebound-and-the-glp-1-comparison` |
| cyclic AMP | 20 pages | no | `/acth#section-the-only-ligand-for-mc2r` |
| hyperpigmentation | 6 pages | no | `/addisons-disease#section-a-rescue-signal-overheard-by-the-skin` |
| weight regain | 3 pages | no | `/710go#section-rebound-and-the-glp-1-comparison` |
| constitutive activity | 3 pages | no | `/melanocortin-antagonists#section-what-antagonist-means-here` |
| bioavailability | 2 pages | no | `/oral-peptides#section-why-swallowing-a-peptide-mostly-wastes-it` |
| priapism | 2 pages | no | `/melanotan#section-the-risks-that-matter` |
| injection site | 1 page | no | `/bremelanotide#section-what-side-effects-does-bremelanotide-cause` |
| appetite, pigmentation, red hair, blood pressure | 17–75 pages | yes | unchanged |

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

Heading text is not prose, so on its own this iteration did not close the table
above; it fixed question-shaped navigation — `rebound` and `cardiovascular`
returned nothing before and now land on the right section of `/710go` — and put
the index file and its plumbing in place. Iteration 3 closed the rest.

## Iteration 2 — ordering and honesty about it (shipped)

This was written off as polish, on the reasoning that prose hits sit in their
own group and so never compete with page results. Looking at real output found
three defects instead, two of them user-visible and wrong rather than merely
unpolished.

**The count was a lie.** `render()` returned the number of results it had room
to draw, so `placebo` — which matches 55 sections — reported "12 matching
sections". A reader had no way to know the list was capped. The status line now
reads "55 matching sections, showing the first 12".

**Ordering was alphabetical, which made the cap actively misleading.** Section
hits sorted by page title, so the twelve shown for `placebo` were every page
from A to B: 710GO, afamelanotide, atumelnant, Bardet–Biedl, biased agonism,
bivamelagon. It read as though placebo were discussed only on early-alphabet
pages. Results now follow the directory's own editorial ordering, which is what
`rank()` already falls back to for pages, so the list is a sample of the corpus
rather than of the alphabet.

**Headings showed raw entities** — "Pharmacokinetic &amp;amp; tissue-restricted
delivery". The extraction stripped tags but never decoded entities. It decodes
them now, undoing `&amp;amp;` last so `&amp;amp;lt;` does not collapse to `<`.

One signal was added rather than inherited: a prose hit whose **heading** also
names the query sorts above one that merely mentions it in the body.

**What this is not.** Editorial order is not relevance. When no heading names
the query, every hit ties and page order decides, so `placebo` leads with a
general page that mentions it over the 710GO section that reports
placebo-controlled rebound data. Ranking by term frequency would need counts in
the postings, which the index does not carry. That is the next move if section
results ever justify it.

## Iteration 3 — prose in the index (shipped)

`search-prose.json` is an **inverted index**: a section list, then one entry per
content word mapping to the sections containing it, as ascending ids written as
base-36 gaps. 515 sections, 5,520 terms, **205 KB raw and 74.8 KB gzipped**.

Four strategies were measured before choosing. Per-section text, in any form,
repeats common words hundreds of times and does not compress away:

| Strategy | gzipped |
| --- | ---: |
| full prose per section | 231 KB |
| unique tokens per section, >3 chars | 128 KB |
| unique tokens per section, >4 chars | 110 KB |
| first 200 characters per section | 38 KB, poor recall |
| **inverted, base-36 gap postings** | **75 KB** |

The >4-character variant was rejected outright despite being smaller: it drops
`cAMP`, `hERG`, `QTc` and `MC4R`, which in this domain is most of the point.

**The fetch is tiered, which is what makes 75 KB affordable.** The prose index is
requested only when a query matches no heading and no page really names it, so a
reader who is already being served never pays for it. Verified in a browser:
`MC4R`, `setmelanotide`, `red hair` and `rebound` fetch headings only; the eight
queries in the table above fetch prose.

"Really names it" is `rank()`'s own scoring. Gating on "no page hits at all" was
not enough — `placebo` drew a single weak match on `/receptor-antibodies`, which
suppressed the 69 sections that genuinely discuss it. The gate is now the best
match's priority: tier 1 is a word found loose in a record, and the abbreviated
fallback carries no priority at all, so either is treated as "not named" and the
body text is consulted.

Known limits:

- **Whole words only.** One entry per word means a prefix typed mid-word matches
  nothing until it is finished. Acceptable because the page and heading tiers
  answer while typing; it would need a prefix trie to fix.
- **Terms, not phrases.** Every query word must appear in the section, but not
  adjacently — the same rule `rank()` already applies to pages.
- **Boilerplate sections are excluded from both indexes**, so prose inside FAQ
  answers under a "Common questions" heading is not searchable. The alternative
  was results labelled "Common questions", which tells a reader nothing.

## Iteration 4 — an entry point from the header (shipped, as a link)

The nav now carries a sixth item, **Search**, pointing at
`/directory#page-search`. `directory.ts` already focuses the field when the
fragment names it, so the link lands ready to type. No JavaScript, so the nav
stays script-free and the CSP's inline script hashes in `vercel.json` are
untouched.

**The form this iteration proposed does not fit, and the reason is worth
recording.** A GET form does work: Chromium keeps the fragment from `action`,
producing `/directory?q=weight+regain#page-search`, which the directory reads on
load; and `form-action 'self'` permits it. What defeats it is page weight.

Every page inlines one ~50 KB `<style>` block — there is no linked stylesheet —
so a component's CSS is paid on all 480 pages, alongside its markup and the
`data-astro-cid-…` attribute Astro adds to each of its elements. A search form
came to roughly 1.3 KB a page. `check-references.mjs` caps a literature record at
90 KB, and the longest records sit just under it, so the form pushed four of them
over; one instance instead of two still left two over, by 454 and 857 bytes.
Recovering that would have meant dropping the icon, the wrapper and the label
element — most of what made it a form worth having.

The proposal made this conditional on being free. It is not free, so the link
ships instead. The cost of a link is about 60 bytes of markup and no CSS, since
it reuses the nav's own link styles.

Two notes for whoever revisits this:

- **`pmid-33137293` had 92 bytes of headroom** under the 90 KB cap after this
  change, which meant the next nav item would have broken the build. Switching
  `scopedStyleStrategy` to `'class'` returned 1.6 KB to every page, and
  `src/integrations/prune-css.mjs` now drops the CSS rules each page cannot use,
  about 14 KB more, and utilities Tailwind generated from prose and property
  names no longer ship at all, about 2.4 KB more again. The margin is now around
  18 KB. The cap is still worth respecting rather than raising.
- `current()` in `Nav.astro` compares on the path alone now, so a link carrying a
  fragment still marks itself `aria-current="page"`.

A keyboard-driven overlay remains out of reach: it would tax all 480 pages with
script, which the budget has no room for.

## Open questions

- Is 75 KB, fetched only on a query the fast tiers cannot answer, the right
  ceiling? It is the number to revisit first if the corpus grows.
- Should prose hits be labelled differently from heading hits? They share the
  "Mentioned in these sections" list today.
- Do section-level results complicate the indexable-subsets story that the
  `/literature` letter pages were built to serve?
- Should the FAQ prose be reachable, given its sections are excluded?

## Measured cost

| | before | after |
| --- | ---: | ---: |
| `/directory` JavaScript | 13,213 | 15,428 |
| largest page on the site | 18,969 | 18,969 |

Every page other than `/directory` is untouched.
