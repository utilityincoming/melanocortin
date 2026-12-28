# Literature explorer

One record per cited work, built from the reference lists the content pages
already had. Pages keep their own numbering; the store adds a site-wide key
that never appears in a per-page anchor.

## Files

| File | Role |
| --- | --- |
| `src/data/references.ts` | The store: `ReferenceRecord[]`, one per work. Generated once by the migration, then edited by hand. |
| `src/data/citations.ts` | `cited[path]`: each page's list in its original order, with the page's own citation text kept verbatim. `citations[path]` is the same list as keys. `citedBy` is the reverse map. `citationNumber(path, url)` gives a page's `[N]` for a URL. |
| `src/components/References.astro` | Renders `cited[Astro.url.pathname]`. Output is byte-identical to the old inline arrays, plus one "Cited by N pages" link per entry. |
| `src/components/Cite.astro` | Unchanged output. Asserts `1 ≤ n ≤` the page's list length at build time. |
| `src/lib/literature.ts` | Kind union and labels, grade order, search folding and synonyms, BibTeX and CSV writers. |
| `src/lib/literature-filter.ts`, `src/lib/literature-pages.ts` | Filter semantics shared by views, exports and the explorer; page helpers. |
| `src/data/views.ts` | Saved views: `slug`, `title`, `filter`, `description`, `created`. |
| `src/pages/literature/` | `/literature`, `/literature/<key>`, `/literature/letter/<a-z>`, `/literature/view/<slug>`, and the `.csv` / `.bib` exports. |
| `src/integrations/literature-excerpts.mjs` | After the build, fills each record page's "Cited on" excerpt from the citing page's rendered text. |
| `scripts/migrate-references.mjs` | The one-off migration, kept so it can be re-run against a pre-migration build. |
| `scripts/reference-resolutions.json` | Reviewed decisions the migration applies: wrong identifiers, year and title conflicts. |
| `scripts/references-baseline.json` | Snapshot of every page's rendered reference list before migration. |
| `scripts/check-references.mjs` | The guard (see below). Runs in `postbuild`. |
| `scripts/check-links-external.mjs` | Report-only reachability check of every cited URL. |

## Schema

```ts
type ReferenceRecord = {
  key: string;                  // pmid-<id> | doi-<slug>-<hash6> | src-<slug>
  authors: string[]; title: string; source: string; year: number;
  volume?: string; pages?: string;
  pmid?: string; doi?: string; pmcid?: string;
  url: string;                  // doi.org > pubmed > primary
  grade: EvidenceGrade;         // Grade from evidence.ts, unchanged
  kind: ReferenceKind;          // paper | review | label | registry | release | record
                                // | model | abstract | notice | case | report | sponsor | clinical
  receptors?: ReceptorId[]; compounds?: CompoundId[]; indications?: ConditionId[];
  verified: string;             // YYYY-MM
  unresolved?: string;          // why no PMID or DOI
  notes?: string;
};
```

- `kind` follows from `grade` (`KIND_OF_GRADE` in `src/lib/literature.ts`); the guard checks they agree.
- `url` is the record's canonical link. Pages keep linking to whatever they linked before.
- `verified` means identity and metadata were checked against the pages that cite the work, not that anyone re-reviewed the source. Record pages say so.
- The default citation on a record page is the cited work. “Cite this record” cites the melanocortin.com page under a title that names it as a record.
- `CompoundId` and `ConditionId` are declared in `references.ts` because the repo had no such unions; they list the ids in `compounds.ts` and the dedicated condition pages.
- Tags come from the citing pages (a work cited on `/receptors/mc4r` gets `MC4R`) plus receptor and compound names in the title. Add explicit receptor tags when the abstract documents a direct test, including assays of multiple receptors (e.g. PMIDs 9311920 and 9892020). A broad review cited on every receptor page carries all five.

## Identity rules

A work is one record when any of these match, in order:

1. PMID (from the citation or a `pubmed.ncbi.nlm.nih.gov/<id>` link).
2. DOI, compared case-insensitively. The stored DOI keeps the publisher's case.
3. PMCID.
4. The normalized URL (scheme, `www.`, trailing slash and fragment dropped).
5. Normalized title + year + grade. Grade is in the token so a sponsor page and a paper with the same title stay apart.

Two different PMIDs or DOIs landing in one record is a hard error in the
migration, as is one PMID with two grades. Each case found was checked in
PubMed and settled in `scripts/reference-resolutions.json`, never by guessing.

Keys: `pmid-<id>` when there is a PMID; otherwise `doi-<slug>-<sha1-6>` from the
lowercased DOI; otherwise `src-` plus the PMCID, NCT or NBK number, or the
first six title words and the year. A key never changes once published.

When adding a verified PMID or DOI to an existing record, retain the original key and URL. The 38 published key-to-PMID pairs in `src/data/identifier-updates.mjs` preserve the URLs independently of the current bibliography. Pin verified DOI matches in `publishedSourceDois` after confirming the full record and title. Keep the original update date for each batch when documenting later batches. The guard rejects duplicate PMIDs, PMCIDs and case-insensitive DOIs, and checks that each enriched record still links to its original source and every identifier.

Look up journals by PMCID or title in Europe PMC, compare title, first author, journal and year, then add confirmed identifiers and remove the unresolved reason. For StatPearls, match the NCBI Bookshelf accession against the core MED record, including its indexed title, authors and year. Export these chapters as BibTeX incollection entries.

Unresolved records (no PMID or DOI) ship with a reason, never with invented
identifiers. The reason names the kind of source: regulatory document,
publisher page, press release, archived press release, sponsor material,
secondary report, conference abstract, agency notice, NCBI Bookshelf chapter,
trial registry record or PubMed Central article.

### Adding a citation

1. Add the work to `references.ts` if it is not there (check by PMID, DOI and URL first).
2. Append `{ key, ...citation text }` to `cited['/your-page']` in `citations.ts`. Never insert in the middle: positions are the page's `[N]`.
3. Run `npm run build`. The guard fails until the record, the page and the snapshot agree. When a page's list legitimately changes, regenerate the snapshot from the new build and review the diff of `scripts/references-baseline.json` in the pull request.

4. Run `npm run verify:bibliography` with network access. On bibliography changes CI checks all records carrying a PMID, PMCID or DOI against Europe PMC, with Crossref as a fallback for DOI-only works. For abstract OR07-06 (PMC12545094), Europe PMC omits the DOI. The verifier checks the Crossref title including the meeting code and publication year before comparing the DOI. The check retries transient failures and stops on unresolved or mismatched records. Rerun after an outage. The static build remains offline.

Compare the returned title, journal and publication year with the paper before changing metadata. Document any indexing exception next to the check. If a key changes, redirect the former literature URL in `vercel.json` and record material corrections in `src/pages/corrections.astro`. Review the claim and study design separately. Sponsor disclosures and trial registries require manual checks.

## Index policy

| URL | Indexed | Canonical |
| --- | --- | --- |
| `/literature` | yes | itself |
| `/literature?...` (any filter parameter) | no: `X-Robots-Tag: noindex, follow` from `vercel.json` | `/literature` |
| `/literature/<key>` | yes, source-specific JSON-LD for the work and an `Article` for the record page | itself |
| `/literature/letter/<a-z>` | yes | itself |
| `/literature/view/<slug>` | yes | itself |
| `*.csv`, `*.bib` | not in the sitemap | served as `text/csv` and `application/x-bibtex` |

The site is static, so filtering happens in the browser. Without JavaScript the
page shows every record and the form submits a GET that reloads the same full
list; the letter pages and saved views are the server-rendered subsets. The
explorer's script is one inline module under 2 KB; no other page gains any JS.

Search folds case and diacritics and expands synonyms: `MC4R`, `MC4-R`,
`melanocortin 4 receptor` and `melanocortin-4 receptor` match each other, the
same for MC1R to MC5R, and compound aliases from `compounds.ts` (for example
`PT-141`) match the compound id.

## Excerpts

Each "Cited on" entry quotes the sentence that carries the citation on the
citing page, found after the build in the rendered HTML (`[N]` anchor, then
the enclosing sentence, at most 320 characters). When no sentence qualifies,
the page title stands in. The guard fails on an empty excerpt or one longer
than two sentences.

## Guards

`postbuild` runs `scripts/check-references.mjs`, which fails the build on:

- duplicate identifiers or keys, malformed keys, or a PMID inconsistent with the published key or its pinned mapping;
- a record with neither PMID, DOI nor `unresolved` reason;
- an unknown grade, a kind that does not follow from the grade, or an unknown tag id;
- orphan records (cited nowhere) and citations naming no record;
- a citation whose link carries a different PMID than its record, unless that PMID is listed as a known wrong identifier in `reference-resolutions.json`;
- a citation whose grade differs from its record's;
- any page whose rendered reference list differs from the snapshot, position by position (number, citation text, link);
- a missing record page, or one over 90 KB;
- "Cited on" lists or "Cited by N" counts that disagree with `citedBy`, in either direction;
- an empty or over-long excerpt;
- a saved view with an unknown filter key, an unknown value, or no rows, or a view without its exports;
- `library.csv` or `library.bib` missing a record.

Existing guards adjusted: `check-consistency.mjs` skips `/literature/*`, whose
text repeats other pages' titles by design.

`npm run check:links-external` (`--strict` to fail) checks every record URL
and cited URL, HEAD then GET, and reports new 404s against
`scripts/external-links-baseline.json`. CI runs it as a non-blocking step.

## Editorial follow-ups found during migration

Fixed 2026-12:

- `/melanocortin-antagonists` [2] linked PMID 7650689, an unrelated paper; it now links 7658432.
- `/membranous-nephropathy` [2] linked PMID 25716996, an unrelated paper; it now links 25725103.
- `/pl-9643` cited the Applied Clinical Trials dry-eye article as 2025; it was published 2024-02-28.
- Six Palatin press releases cited through archived copies answer again at their original addresses, which the pages now link.

Open:

- The ACR EXPAND abstract is cited as 2023 on one page and 2024 on two; the record keeps 2023 pending confirmation. acrabstracts.org refuses automated requests, so this needs a person with a browser.

## Landmark editorial notes

The receptor collections’ featured papers have an editorial note on the existing record URL. The question index on /literature links to #landmark. Keep the study design, result, interpretation and main limitation separate. Use the published abstract linked from the record and label reviews explicitly. A related paper should answer a question the first paper leaves open.

The initial 15 notes were checked against the abstracts in Europe PMC. For the two records keyed by DOI or publisher title, the fasting study is PMID 22573815 and the growth study is PMID 34732894. The remaining keys contain the PMID. These notes are separate from the original authors’ text and citation exports.

Edit src/data/landmarks.mjs and update only the affected note’s modified date (YYYY-MM-DD). The sitemap and structured data use the later of that date and the shared template date. Check the generated record, its link from the library, and the next paper without JavaScript.

## Related research

Each record ends with up to three ordinary links rendered at build time. A pair must share a library tag (compound, condition or receptor) or appear together in a bibliography on this site. The text beside each suggestion identifies a shared tag or names the citing article. Co-listing does not imply that the authors cited each other, that their findings agree or that a treatment is effective.

The readingPairs map reserves one place for a manually selected companion when the scored list misses it. It uses the same eligibility rules. Review the displaced link before adding a pair so no paper loses its only incoming suggestion. The build verifies that each selected link appears and every citation excerpt has an in-text target and ends with a statement.

The ranking in `src/lib/related-research.ts` favors specific topic matches and shorter shared bibliographies. Less common words in both titles can raise a match. Papers and reviews get preference over sponsor material and announcements. These choices are navigation heuristics, independent of evidence grades. A landmark’s editorial next paper is reserved for its own link.

Run `npm run build` to check each rendered list against the store. If a new record has no eligible neighbor, check its tags and article citations before adding a suggestion. Keep all tags supported by the source or its citing pages.

### Clinical study notes

The clinical index draws from `src/data/clinical-landmarks.mjs`. The first 15 entries cover the 11 publications in the randomized trials collection and four additional human studies on setmelanotide, MC4R and blood pressure, dersimelagon, and corticotropin. Counts refer to publications. Some report multiple trials.

For each addition, check the published abstract by PMID or PMCID against the record. Separate the randomized comparison from any open-label follow-up, identify the patient population and outcome, and distinguish prespecified primary results from subgroup findings. Include relevant harms and uncertainty. A record's evidence grade applies to the source and must remain independent of its editorial selection.

Each clinical question links to the original record from the library and from every matching collection. The build checks coverage, collection membership and the next reading link. Use a unique key across the clinical and receptor lists.

## ClinicalTrials.gov cross-links

`src/data/trial-disclosures.json` holds the 28 December 2026 registry snapshot for the 15 clinical notes. Thirteen publications match 16 registrations. PMID 19092146 and PMID 35170192 have no confirmed match in this review. An empty list means the registration is unverified. It does not establish that no registration exists.

Match each NCT number to the paper or its Europe PMC metadata, then confirm the study population, intervention and comparison on ClinicalTrials.gov. For the two corticotropin papers with PMIDs 28353116 and 34984839 the NCT numbers appear in the full text. The RECONNECT, genetic deficiency and afamelanotide protoporphyria publications each describe two trials. Keep each registry's enrollment separate from randomized, treated and analyzed counts reported by the authors.

Run `node --use-env-proxy scripts/verify-trials.mjs` to compare the snapshot with the live ClinicalTrials.gov API. This is optional and the build stays offline. Review the version history when the posting date changes. Compare the primary outcome summaries manually, including the time windows. Check funding against the publication, separately from the registry sponsor. Where the abstract leaves funding unclear, state the limit. For PMID 19092146 the panel identifies indexed grants only. Update the methodology check date and affected clinical note dates after substantive changes.

## Pathway collections

Select papers by the question each study addresses in `src/data/pathway-collections.ts`. For example, the human POMC deficiency study belongs to both pigmentation and energy homeostasis. A paper on pain can involve MC1R without measuring pigmentation. Keep stable record keys and avoid automatically including all papers about a receptor.

Each pathway has a corresponding view in `src/data/views.ts`, a system guide anchor, a reading guide and links from the relevant article bibliographies. The adrenal collection links to MC2R on the map. Inflammation spans several receptors and links to the clinical evidence section. The cardiovascular and renal collection starts at salt balance (MC3R) and links to the blood pressure comparison (MC4R). The exocrine collection starts at secretion (MC5R) and links to the sebum and acne comparison. Set the optional `gap` field when a collection includes both studies in a comparison. The build checks those studies and links in both directions.

The pathway filter can be combined with another field, for example `/literature?pathway=energy-homeostasis&ligand=beta-msh`. Run the build and UI checks to compare the static collection, exports and interactive results.

## Ligand collections

Use the stable record keys in `src/data/ligand-collections.ts` for the selected ligand and precursor reading lists. A reference on a drug page can provide general background, so a compound tag alone does not establish membership. Keep endogenous α-MSH distinct from its synthetic analogues and distinguish ACTH physiology from trials of repository corticotropin. The setmelanotide view retains its original compound membership.

Select POMC records for precursor processing, variants or deficiency. An experiment that uses POMC expression only to identify a neuron population can stay outside this collection. Keep ASIP separate from AgRP unless the study compares both. A canine deletion affecting both β-MSH and β-endorphin belongs in the POMC and β-MSH collections, with that limitation explicit in the reading guide.

The December 2026 review started with 42 papers and 26 reviews outside saved views and without receptor, compound or condition tags. Of these, 29 papers and 10 reviews gained a tag or collection. The other 29 remain searchable through their records and citing pages. These include methods papers, broader physiology reviews and studies of adjacent pathways. For example, PMID 19092146 directly examines MC4R and blood pressure, while PMID 39777448 validates antibodies to another receptor. A shared method alone does not justify a receptor tag.

Each ligand view in `src/data/views.ts` links to the corresponding guide and features three source notes. The filter, page, record backlinks and CSV/BibTeX downloads use the same membership. After a change, run the build and UI checks to verify that refining a collection returns the same ordered rows.

## Journal notices

Run `npm run verify:notices` on Node 24. The read-only Publication notices workflow runs on the first of each month at 09:23 UTC and can be dispatched manually. It sends public identifiers to Europe PMC and checks core results against the reviewed list in `src/data/publication-notices.mjs`. It skips sources without identifiers and allows one documented unmatched DOI. Read the run summary for coverage and affected record keys.

- **Scientific alert** (exit 10) covers new or changed notices, including a previously reviewed correction missing from a matched record. Check the original publication and the citing pages.
- **Technical failure** (exit 20) covers an outage, incomplete response or ambiguous or missing record. Rerun the workflow and investigate persistent failures. An unavailable record cannot establish that a notice disappeared.
- **Both** (exit 30) preserves findings on screened records even when another lookup failed. Review the findings and rerun for complete coverage.

Both alert types fail the run under separately named steps. A clean run exits 0. Run `node --test scripts/verify-notices.test.mjs` for offline classification tests.

Before publishing, confirm the direction of each link on the original indexed record and check the journal notice. Review any affected claims, evidence notes and citations. Keep separate errata even when they share an original PMID. Use an empty notice PMID only when the index supplies a citation alone. A retraction or concern requires its own explicit warning and editorial review, never an entry in the corrections list. Recheck coverage and the dated methodology statement when updating the snapshot. Scheduled runs cannot change the site.


### Record metadata

`src/lib/literature-metadata.ts` derives search and social metadata from the cited work. The full title remains in the H1 and citation. Keep abbreviated subjects faithful to the source and preserve the distinction between announcements and published findings. A journal classification does not certify peer review.

Only journal papers, journal reviews, case reports and clinical investigations get `ScholarlyArticle` and a periodical. Bookshelf chapters use `Chapter`. Labels and decisions use `DigitalDocument`. Registry entries, notices and secondary coverage use `WebPage`. Releases, sponsor material and meeting abstracts use `CreativeWork`. The genre supplies the specific evidence category. Registry records carry the NCT identifier from the official URL.
