# Branch prune list and first release tag

Written 2026-12-14 against `main` at `f645c67`. **This is a list only: nothing has been deleted or tagged.** Branch tips can move, so recheck before deleting (see the last section).

## Summary

| Group | Branches | Action |
| --- | --- | --- |
| A. Fully in `main` | 108 | Safe to delete |
| B. Merged, but with commits pushed after the merge | 5 | 3 safe; 2 need a decision |
| C. Open pull request | 1 | Keep |
| **Total, excluding `main`** | **114** | |

No branch exists without a pull request, and no branch belongs to a pull request that was closed without merging.

## A. Safe to delete (108)

In each of these, either the tip is already an ancestor of `main`, or the tip is exactly the head of a pull request that was merged (a squash merge, so `main` has the content under a different commit). Deleting them loses no work.

| Branch | Last commit | PR |
| --- | --- | --- |
| `vercel/install-vercel-web-analytics-vu46pr` | 2026-07-12 | #2 |
| `surface-tools-nav` | 2026-07-21 | #3 |
| `add-oral-peptides-page` | 2026-07-23 | #8 |
| `copy/frontier-voice-overhaul` | 2026-07-26 | #9 |
| `deepen-receptor-pillars` | 2026-07-30 | #10 |
| `visuals/inflammation-mc1r-pain` | 2026-08-04 | #12 |
| `polish/skip-to-content` | 2026-08-05 | #13 |
| `vercel/install-vercel-web-analytics-htgnre` | 2026-08-07 | #1 |
| `feat/schema-harvest` | 2026-08-22 | #25 |
| `feat/head-term-homepage-hub` | 2026-08-22 | #22 |
| `feat/static-and-freshness` | 2026-08-22 | #21 |
| `feat/mc4r-antagonist-cluster` | 2026-08-22 | #26 |
| `feat/genetics-visuals` | 2026-08-22 | #24 |
| `feat/pf-07258669` | 2026-08-22 | #27 |
| `feat/network-cross-links` | 2026-08-22 | #23 |
| `feat/hero-copy-refresh` | 2026-08-23 | #29 |
| `content/melanotan-hardening` | 2026-08-27 | #32 |
| `content/melanocortin-agonists-hub` | 2026-09-01 | #36 |
| `content/structures-page` | 2026-09-10 | #40 |
| `harden/security-headers-deps` | 2026-09-10 | #41 |
| `schema-substance` | 2026-09-11 | #43 |
| `content/mc1r-selectivity` | 2026-09-13 | #44 |
| `worktree-mc3r-deepen` | 2026-09-19 | #45 |
| `mc5r-deepen` | 2026-09-25 | #47 |
| `claude/great-albattani-edf757` | 2026-10-01 | #49 |
| `claude/amazing-planck-63sna8` | 2026-10-05 | #51 |
| `claude/modest-volta-76h8u0` | 2026-10-13 | #53 |
| `content/receptor-antibodies` | 2026-10-17 | #59 |
| `claude/sweet-mccarthy-1t8gc6` | 2026-10-23 | #63 |
| `claude/upbeat-archimedes-7orycg` | 2026-10-23 | #64 |
| `claude/pensive-ride-r1oljw` | 2026-10-27 | #65 |
| `claude/loving-edison-oogjj6` | 2026-11-02 | #68 |
| `cursor/indication-pages-antagonists-hub-b3f7` | 2026-11-10 | #69 |
| `dependabot/npm_and_yarn/astrojs/mdx-8.1.4` | 2026-11-14 | #74 |
| `claude/gracious-cori-xyckq1` | 2026-11-14 | #80 |
| `cursor/spasms-and-mc3r-physiology-456c` | 2026-11-15 | #82 |
| `cursor/atumelnant-and-condition-pages-456c` | 2026-11-15 | #81 |
| `cursor/fgd-and-xlp-pages-456c` | 2026-11-15 | #83 |
| `cursor/quiet-links-96d8` | 2026-11-19 | #90 |
| `cursor/editorial-surfaces-96d8` | 2026-11-19 | #86 |
| `cursor/reading-furniture-96d8` | 2026-11-19 | #87 |
| `claude/gallant-cray-iw2ce3` | 2026-11-19 | #84 |
| `cursor/tool-ledes-96d8` | 2026-11-19 | #89 |
| `cursor/aside-notes-96d8` | 2026-11-19 | #91 |
| `cursor/lede-and-glossary-96d8` | 2026-11-19 | #88 |
| `cursor/optimize-404-96d8` | 2026-11-19 | #92 |
| `cursor/sitemap-3-7-6-7366` | 2026-11-19 | #93 |
| `cursor/editorial-serif-96d8` | 2026-11-19 | #85 |
| `claude/prose-links-thin-pages` | 2026-11-20 | #96 |
| `claude/youthful-archimedes-hagzjt-followup` | 2026-11-20 | #95 |
| `claude/faq-string-links` | 2026-11-20 | #97 |
| `design/hub-illustrations` | 2026-11-23 | #107 |
| `claude/hub-spine-seo` | 2026-11-23 | #102 |
| `design/pomc-tree` | 2026-11-23 | #104 |
| `design/scientific-figure-styles` | 2026-11-23 | #108 |
| `claude/thin-selectivity-content` | 2026-11-23 | #101 |
| `design/pigment-appetite` | 2026-11-23 | #106 |
| `design/pomc-overview` | 2026-11-23 | #105 |
| `editorial/homepage-melanocortin` | 2026-11-23 | #103 |
| `feat/graphics-og-and-hero-polish` | 2026-11-24 | #113 |
| `fix/vercel-install` | 2026-11-24 | #109 |
| `feat/therapeutics-utility-and-phase2` | 2026-11-24 | #111 |
| `feat/phase2-sweep-and-tools` | 2026-11-24 | #112 |
| `codex/mc4r-opening-figure` | 2026-11-27 | #118 |
| `codex/mc1r-reader-navigation` | 2026-11-27 | #119 |
| `codex/pathway-figure-hierarchy` | 2026-11-27 | #117 |
| `codex/clinical-guide-navigation` | 2026-11-27 | #116 |
| `codex/figure-system` | 2026-11-27 | #115 |
| `codex/melanocortin-figure-navigation` | 2026-11-27 | #114 |
| `codex/compact-homepage-figures` | 2026-11-29 | #133 |
| `codex/editorial-aeo-tool-hardening` | 2026-11-29 | #138 |
| `codex/refine-abstract-homepage` | 2026-11-29 | #141 |
| `codex/homepage-editorial-figures` | 2026-11-29 | #132 |
| `codex/footer-disclaimer-license` | 2026-11-29 | #136 |
| `codex/pipeline-changelog` | 2026-11-29 | #142 |
| `codex/binding-evidence-audit` | 2026-11-29 | #140 |
| `codex/calibrate-brand-mark` | 2026-11-29 | #137 |
| `codex/editorial-anatomical-atlas` | 2026-11-29 | #135 |
| `codex/homepage-interactive-previews` | 2026-11-29 | #134 |
| `claude/wonderful-cori-04n3u8` | 2026-11-30 | #139 |
| `claude/ci-dependabot-1796503404443` | 2026-12-05 | #151 |
| `claude/cls-179650606411512` | 2026-12-05 | #154 |
| `claude/kind-franklin-yjcuye` | 2026-12-05 | #150 |
| `claude/a11y-179650507022902` | 2026-12-05 | #153 |
| `claude/vercel12-1796504061671` | 2026-12-05 | #152 |
| `claude/practical-albattani-apf1l6` | 2026-12-07 | #165 |
| `vercel/install-vercel-speed-insights-j4i6jy` | 2026-12-09 | #166 |
| `codex/protein-delivery` | 2026-12-12 | #177 |
| `dependabot/npm_and_yarn/npm-minor-patch-cc67e7469a` | 2026-12-12 | #167 |
| `codex/xlp-evidence` | 2026-12-12 | #173 |
| `codex/dersimelagon-evidence` | 2026-12-12 | #174 |
| `codex/epp-evidence` | 2026-12-12 | #172 |
| `codex/reference-review` | 2026-12-12 | #171 |
| `codex/therapeutics-frontier` | 2026-12-12 | #176 |
| `codex/dependency-hardening` | 2026-12-12 | #169 |
| `codex/bremelanotide-evidence` | 2026-12-12 | #175 |
| `codex/reference-audit` | 2026-12-12 | #168 |
| `secondary-pages-and-tool-views` | 2026-12-13 | #179 |
| `dependabot/npm_and_yarn/npm-minor-patch-377c8a19be` | 2026-12-13 | #170 |
| `update-astro-7-5` | 2026-12-13 | #180 |
| `discoverability-review` | 2026-12-13 | #178 |
| `claude/site-audit-179723227720973` | 2026-12-14 | #182 |
| `claude/hydrate-on-interaction-1797264324` | 2026-12-14 | #184 |
| `claude/elegant-hamilton-lg8lxt` | 2026-12-14 | #186 |
| `claude/pagedates-fix-1797232365` | 2026-12-14 | #183 |
| `claude/font-preload-1797281956` | 2026-12-14 | #185 |
| `claude/fervent-turing-x1arva` | 2026-12-14 | #181 |
| `claude/redirect-hops-1797283804` | 2026-12-14 | #187 |

## B. Merged pull request plus later commits (5)

Each of these branches had a commit pushed after its pull request merged. I checked each one against `main`:

| Branch | PR | Extra commit | In `main`? | Recommendation |
| --- | --- | --- | --- | --- |
| `claude/youthful-archimedes-hagzjt` | #94 | `573affe` Add related-graph linter… | Yes, as `8cfa949` (#95) | Delete |
| `content/inflammation-mc1r-pain-bivamelagon` | #11 | `9355c76` Add animated mechanism visuals… | Yes, as `e2f0231` | Delete |
| `index-hub` | #42 | `f2d18a7` schema: emit Drug entities as Substance… | Yes, as `c4208ba` (#43) | Delete |
| `beta-tools-pipeline` | #5 | `b16e0d3` Add remaining pipeline pages: Acthar Gel, PL-7737, BMT-801 (2026-07-21) | **No.** `acthar-gel`, `pl-7737` and `bremelanotide-tirzepatide` pages never reached `main` | **Needs a decision**: either intentionally dropped, or unfinished content |
| `feat/content-update-phase1` | #110 | `88001d1` content: rework /why-melanocortins around melanocortin utility story (2026-11-24) | **No.** None of its new lede or description text is in `main`'s page, which was later edited by #159, #161 and #162 | **Needs a decision**: it is an editorial rewrite, so it can't be merged mechanically; it would need redoing against the current page |

If either of the two is wanted later, tagging its commit (for example `archive/acthar-gel-pages`) before deleting the branch keeps it reachable.

## C. Keep (1)

- `claude/reading-refactor-1797287594`: the open pull request #188.

## Proposed first release tag

There are no tags yet. My proposal is an annotated `v1.0.0` on `f645c67`, the commit now live in production, which includes the Phase 1 optimization work (#183–#187):

```bash
git tag -a v1.0.0 f645c67 -m "First tagged release: production as of 2026-12-14"
```

```bash
git push origin v1.0.0
```

A date-based tag such as `2026-12-14` would work equally well for a content site; the choice is yours.

## Before deleting

Check that each branch tip still matches the list. This prints any branch from group A that has moved:

```bash
git fetch --prune origin
```

```bash
grep -oE '^\| `[^`]+`' docs/branch-prune-2026-12-14.md | tr -d '|` ' | while read b; do git merge-base --is-ancestor "origin/$b" origin/main 2>/dev/null || echo "check: $b"; done
```

That check is strict: squash-merged branches show up in it because their commits aren't ancestors of `main`. Compare each one printed against its pull request's head commit before deleting it.

Deletion itself is one command per branch, for example `git push origin --delete <branch>`, or GitHub's "Delete branch" button on each merged pull request. Turning on "Automatically delete head branches" in the repository settings would stop the list growing again.
