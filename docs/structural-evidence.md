# Structural evidence review

## What the checks cover

The atlas is a selection. The [baseline](../src/data/structure-provenance.json) records PDB release and revision dates, archive versions, primary PMIDs, methods and resolutions. Each SHA-256 covers the JSON serialization of the derived receptor and ligand trace, contact assignments, and, when present, the calcium site and Gαs terminus. It does not cover the full raw deposition. The public dashboard displays the pinned revision, not the time the monitor ran.

Run `npm run check:structures` with Node 24 for the same offline checks and fixture tests used by the build. Run `npm run monitor:structures` to also query the RCSB [Data API](https://data.rcsb.org/), rebuild each snapshot in memory from deposited coordinates and search the [Search API](https://search.rcsb.org/) for experimental structures mapped to each of the five human UniProt accessions. No dependency installation is needed for those two commands.

The **Structural evidence freshness** workflow runs Thursdays at 13:37 UTC on the default branch and supports manual runs. Its job summary records differences and incomplete queries. Both produce a failing run, independent of ordinary builds. A failed search does not count as a removal. A new match can be an older entry indexed recently. An entry that disappears may have changed mappings. The search can miss unmapped constructs and does not cover unpublished work.

## Atlas expansion

The first scan on 2026-12-29 UTC returned 32 distinct accessions, including all ten atlas entries. The 22 entries below are now searchable and linked to full RCSB models. A null hash marks an archive-only record. All 32 receive metadata monitoring. All 20 local models receive coordinate checks. Only the 15 peptide-bound models enter the contact analysis. A null PMID means the archive listed no primary PMID at review. The monitor flags newly assigned identifiers.

The five unliganded Gs structures are grouped by their deposited titles. 40BF remains a separate Gs complex because its title does not assign a ligand. The 7AUE primary paper identifies setmelanotide. 8QJ2 uses an engineered receptor and 9ZJE a BRAL fusion. Ligand classifications do not assign functional states.

| Receptor | Additional PDB matches |
| --- | --- |
| MC1R | [7F4H](https://www.rcsb.org/structure/7F4H), [7F4I](https://www.rcsb.org/structure/7F4I), [9K3P](https://www.rcsb.org/structure/9K3P) |
| MC2R | [9K3L](https://www.rcsb.org/structure/9K3L), [9ZJE](https://www.rcsb.org/structure/9ZJE) |
| MC3R | [8KIG](https://www.rcsb.org/structure/8KIG), [8W8W](https://www.rcsb.org/structure/8W8W), [8W8X](https://www.rcsb.org/structure/8W8X), [8W8Y](https://www.rcsb.org/structure/8W8Y), [9K3F](https://www.rcsb.org/structure/9K3F) |
| MC4R | [21LT](https://www.rcsb.org/structure/21LT), [40BF](https://www.rcsb.org/structure/40BF), [40BG](https://www.rcsb.org/structure/40BG), [7AUE](https://www.rcsb.org/structure/7AUE), [7F58](https://www.rcsb.org/structure/7F58), [7PIV](https://www.rcsb.org/structure/7PIV), [8QJ2](https://www.rcsb.org/structure/8QJ2), [8WKY](https://www.rcsb.org/structure/8WKY), [8WKZ](https://www.rcsb.org/structure/8WKZ), [9K3K](https://www.rcsb.org/structure/9K3K) |
| MC5R | [8IOD](https://www.rcsb.org/structure/8IOD), [9K3H](https://www.rcsb.org/structure/9K3H) |

## Comparative explorer

8W8W, 8W8X and 8W8Y use MC3R chain R and peptide L. SHU9119 is U in 7F4I and L in 8KIG. Retain only receptor numbering in chain R and exclude the engineered insertion in 8KIG. Peptide indices are deposited residue labels, not offsets in a mature sequence.

The 15-model fit has 67 shared Cα positions and six pocket rows. The 8KIG and 6W25 RMS deviations are pinned separately. The independent ten-model activation fit retains 69 positions. Check both when revising snapshots.

## Unliganded receptor pairs

The five 9K3 entries use receptor chain R, a null peptide chain and empty ligand arrays. Regenerate them using the same snapshot command as peptide complexes. Never impute peptide contacts. Pair 9K3P, 9K3L, 9K3F, 9K3K and 9K3H with 7F4D, 8GY7, 8IOC, 7F53 and 8INR respectively. Fit matching receptor Cα labels (residue name and author number) to the transformed bound receptor. Verify the aligned counts, RMS deviations and all six marker correspondences before changing the pins in the offline check. These are pairwise geometric comparisons, not a trajectory or a measure of activity.

## Review procedure

1. Open the PDB version history and primary paper. Check author chains, construct boundaries, residue numbering, resolution and any replacement or withdrawal. If the run is incomplete, rerun it before changing the baseline.
2. For a metadata-only revision, update the reviewed fields and leave the digest unchanged. For coordinate changes, run `node scripts/prepare-structures.mjs 7F53` with the affected ID. Inspect the trace, contact list, calcium and Gαs changes before recording the reviewed digest reported by the monitor. To inspect the local digest independently, substitute the ID in `node --input-type=module -e "import { digest, local } from './scripts/structure-audit.mjs'; console.log(digest(local('7F53')))"`.
3. For a new or removed discovery, record the decision in the review PR and update only the applicable discovery list. Acknowledging an accession does not add it to the atlas. Adding a model also requires its chain mapping, experimental metadata, citation, coordinates, fit review and browser tests.
4. Run the offline and live checks again, then review the rendered preview before merging. The workflow never commits, accepts a revision or changes a published record.

## Citation audit on 29 December 2026

The ten explorer entries matched the reviewed coordinates, methods, resolutions and primary PMIDs. A separate DOI check found a discrepancy in the RCSB primary citation field for [8IOC](https://data.rcsb.org/rest/v1/core/entry/8IOC), [8IOD](https://data.rcsb.org/rest/v1/core/entry/8IOD) and [8INR](https://data.rcsb.org/rest/v1/core/entry/8INR). All three titles and PMID [37524700](https://pubmed.ncbi.nlm.nih.gov/37524700/) identify Feng et al. The article DOI is [10.1038/s41421-023-00586-4](https://doi.org/10.1038/s41421-023-00586-4). The deposited DOI [10.1107/S0907444909042073](https://doi.org/10.1107/S0907444909042073) resolves to the MolProbity validation paper. The library already uses the article DOI. The automated check compares PMIDs and does not detect this DOI discrepancy.

Of 32 atlas entries, 26 link to 12 distinct PubMed records. Six have no primary PMID in the archive. The following examples are searchable in the atlas and sit outside the ten-model calculations.

| PDB | Interpretation | Publication |
| --- | --- | --- |
| [7AUE](https://www.rcsb.org/structure/7AUE) | Setmelanotide with MC4R–Gs in a separate study from 7PIU | [Israeli et al.](https://pubmed.ncbi.nlm.nih.gov/33858992/) |
| [7F4I](https://www.rcsb.org/structure/7F4I) | SHU9119 with MC1R–Gs | [Ma et al.](https://pubmed.ncbi.nlm.nih.gov/34453129/) |
| [9K3K](https://www.rcsb.org/structure/9K3K) | MC4R coupled to Gs without an agonist | [PMID 40157361](https://pubmed.ncbi.nlm.nih.gov/40157361/) |
| [21LT](https://www.rcsb.org/structure/21LT) | Setmelanotide with MC4R–Gq. The review reports new structural data. | [Feng et al.](https://pubmed.ncbi.nlm.nih.gov/42592034/) |
| [9ZJE](https://www.rcsb.org/structure/9ZJE) | CRN04894 with an engineered MC2R construct | [Vo et al., Figure 3](https://pubmed.ncbi.nlm.nih.gov/43069246/) |

## Research downloads

The static files under [/structures/](https://melanocortin.com/structures#atlas-downloads) rebuild with the atlas. Run `npm run build` to check the emitted CSV, JSON and both BibTeX files.

- `atlas.json` is an array of records keyed by `pdb_id`. `atlas.csv` has the same columns in UTF-8 with CRLF line endings. Null values become empty fields. Treat PDB identifiers, PMIDs and archive versions as text.
- `complex_label` preserves the atlas label, including unliganded and unspecified complexes. `citation_author` is the displayed surname. The DOI belongs to the paper in the local bibliography. Missing primary PMIDs leave publication year, DOI and paper URL null.
- `local_3d` reports trace availability. `derived_snapshot_sha256` covers the monitor's combined derived snapshot, not the raw trace file. Release and revision dates belong to the archive.
- `atlas.bib` cites each deposition by accession, release year and reviewed revision. `papers.bib` uses the literature exporter once per distinct primary PMID.
- Current-result CSV and JSON follow the visible IDs and sorting at click time. The four static files remain complete regardless of filters.

## Contact fingerprints

[The heatmap](https://melanocortin.com/structures#contact-fingerprints) and [the CSV](https://melanocortin.com/structures/contacts.csv) share the 15-model fit. One row in the CSV is one PDB entry at one aligned MC4R position. The file always includes all receptors. Use `pdb_id` to join the atlas export and `mc4r_reference` to compare corresponding positions.

The cutoff applies to unrounded non-hydrogen atom distances. The display bins use stored distances rounded to hundredths of an ångström. A false `within_4_angstrom` means no modeled partner within the cutoff. Both partner and distance are empty. These values do not estimate binding strength.

Each cell links to the selected model and a second model of the same receptor. MC2R and MC5R use the unliganded companion. Only bound models enter the heatmap. Run `npm run build` to validate the 90 exported cells against the reviewed traces.

## Cross-receptor selectivity

The [comparison page](https://melanocortin.com/selectivity/structures) joins fingerprints to the binding matrix by curated ligand identity and receptor. Each model appears once, including both γ-MSH structures. The five receptor rows retain gaps independently for structures and assays. Links preserve the source assay species and endpoint.

A pairwise ratio uses the larger Kᵢ divided by the smaller one only when the existing selectivity model recognizes a matched human point-value panel and both records have a reported nanomolar value. This comparison is specific to the selected pair. The main selectivity window still uses the two lowest values across the full panel. Structural distances do not enter either calculation.
