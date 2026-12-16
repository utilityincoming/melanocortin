# Scientific figures

A figure should identify the comparison, the endpoint and the record that supports it. A schematic describes a relationship. A measured plot also needs units, assay context, uncertainty where reported and a linked data table or equivalent text. Label simulations explicitly.

## Construction

Generate diagrams at build time from the shared primitives. Use the panel, heading, node, connector and blocked-flow classes in `src/styles/scientific-figures.css`. For directional markers, use `direction` and `chevron` in `src/lib/figure.ts` with a figure-specific marker ID. Use `helixRing` for the seven-helix receptor symbol in the opening figure and section marks. These rings and signal contours are schematic. They encode neither molecular distances nor signal amplitude. Keep new reusable geometry in the same module. Plot coordinates should come from the cited records or a named model.

- Use 1.25 SVG units for contours, 1.75 for connectors and 2 for emphasis. Reserve finer strokes for nonessential guides. Use round caps and joins. End an activating path with an open chevron. Use a bar for inhibition and explain broken paths in the caption.
- Use the paper and ink tokens in `src/styles/global.css`. Map MC1R through MC5R to `--mc1` through `--mc5` consistently. Pair color with direct labels, line patterns or symbols. Maintain 4.5∶1 text contrast and 3∶1 essential graphics contrast against the adjacent surface in both schemes.
- Use sentence case, standard receptor identifiers and a sans serif face. Aim for 13 px or larger at display size. Put units on the axis or column. Preserve limits and missing values. Distinguish affinity from potency. Do not imply equivalence across assays.
- Provide a unique title and description for informative SVGs and a visible source beside the caption. Hide redundant decoration from assistive technology. Never hide a finding behind hover.
- Show the informative state immediately. No autonomous animation, glow or gradient. Keep optional input feedback below 200 ms and suppress transitions with reduced motion.

## Review

Read the figure at phone width and at desktop width, in light and dark themes and in print. Check the caption against the source, follow each record link and test every control from the keyboard. Use the figure and reference UI checks against the static build. Record scientific uncertainties in the PR.
