// Each schematic uses the same caption and references on the page and in exports.
function figure(component:string, slug:string, label:string, caption:string, source:string, pmids:string[]) {
  return { component, id:'figure-' + slug, downloadSlug:slug, label, caption, source, pmids, sourceCount:pmids.length };
}

export const atlasFigures = {
  ReceptorFold: figure(
    'ReceptorFold', 'receptor-fold', '01 · Receptor fold',
    "A melanocortin receptor is a seven-helix bundle in the membrane, its pocket facing outward and its G-protein coupling site facing in. TM6 is picked out because it is the helix that moves when the receptor switches on.",
    "Schematic topology, not an atomic structure. Fold as resolved for MC4R (Yu 2020; Israeli 2021) and MC1R (Ma 2021).",
    ["32327598","33858992","34453129"],
  ),
  CalciumPocket: figure(
    'CalciumPocket', 'calcium-binding', '02 · Calcium binding',
    "Calcium sits between the ligand and acidic residues in the MC4R pocket. Its effect on binding varies with the ligand.",
    "After Yu 2020 (MC4R, PDB-resolved Ca²⁺ site) and Israeli 2021; the shared calcium site is also seen in MC1R (Ma 2021) and other MC4R structures (Heyder 2021; Zhang 2021).",
    ["32327598","33858992","34453129","34561620","34433901"],
  ),
  ActivationSwitch: figure(
    'ActivationSwitch', 'activation-switch', '03 · Activation switch',
    "In the inactive state, TM6 sits close to the bundle. In the active state, TM6 moves outward, making room for Gs. An unoccupied receptor can also adopt an active state.",
    "After Israeli 2021 (active MC4R–Gs; the TM6 outward movement and the SHU9119 comparison) and Zhang 2021.",
    ["33858992","34433901"],
  ),
};
