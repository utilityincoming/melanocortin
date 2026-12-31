// Single source of truth for per-page social cards.
// Used by scripts/make-og.mjs (to render PNGs) and BaseLayout.astro (to pick
// the right /og/<slug>.png, falling back to default.png for anything not here).
// `slug`: '/' → 'home'; otherwise the path with '/' replaced by '-'
// (e.g. /receptors/mc4r → 'receptors-mc4r').
export const ogPages = [
  { slug: 'home', eyebrow: 'MELANOCORTIN SCIENCE · MC1R–MC5R', title: 'Light on the skin.\nA signal in the blood.' },
  { slug: 'system', eyebrow: 'OVERVIEW PILLAR', title: 'The melanocortin\nsystem' },
  { slug: 'receptors', eyebrow: 'THE FIVE RECEPTORS', title: 'MC1R through MC5R' },
  { slug: 'receptors-mc1r', eyebrow: 'RECEPTOR · MC1R', title: 'MC1R — the pigment switch' },
  { slug: 'receptors-mc2r', eyebrow: 'RECEPTOR · MC2R', title: 'MC2R — the ACTH receptor' },
  { slug: 'receptors-mc3r', eyebrow: 'RECEPTOR · MC3R', title: 'MC3R — energy partitioning' },
  { slug: 'receptors-mc4r', eyebrow: 'RECEPTOR · MC4R', title: 'MC4R — the appetite rheostat' },
  { slug: 'receptors-mc5r', eyebrow: 'RECEPTOR · MC5R', title: 'MC5R — the exocrine receptor' },
  { slug: 'therapeutics', eyebrow: 'PHARMACOLOGY', title: 'Therapeutics & the frontier' },
  { slug: 'effects', eyebrow: 'PHARMACOLOGY', title: 'Melanocortin agonists:\nnausea and pigmentation' },
  { slug: 'melanotan', eyebrow: 'EXPLAINER', title: 'Melanotan & Melanotan II' },
  { slug: 'bremelanotide', eyebrow: 'EXPLAINER', title: 'Bremelanotide (PT-141)' },
  { slug: 'setmelanotide', eyebrow: 'EXPLAINER', title: 'Setmelanotide (Imcivree)' },
  { slug: 'pt-141-vs-melanotan', eyebrow: 'COMPARISON', title: 'PT-141 vs Melanotan' },
  { slug: 'topical-tanning', eyebrow: 'PIGMENT ON DEMAND', title: 'Topical tanning — the real science' },
  { slug: 'hypothalamic-obesity', eyebrow: 'EXPLAINER', title: 'Hypothalamic obesity' },
  { slug: 'glp1-appetite', eyebrow: 'APPETITE · GLP-1', title: 'GLP-1 drugs & the appetite system' },
  { slug: 'pomc', eyebrow: 'INTERACTIVE', title: 'The POMC\ncleavage tree' },
  { slug: 'selectivity', eyebrow: 'INTERACTIVE', title: 'Receptor selectivity' },
  { slug: 'explorer', eyebrow: 'INTERACTIVE', title: 'Compound explorer' },

  // Per-ligand selectivity pages (/selectivity/<id>). Bespoke social cards whose
  // title carries the headline: primary receptor + selectivity window (the fold
  // values mirror the computed data in src/data/selectivity.ts).
  { slug: 'selectivity-bremelanotide', eyebrow: 'RECEPTOR SELECTIVITY', title: 'Bremelanotide binding' },
  { slug: 'selectivity-setmelanotide', eyebrow: 'RECEPTOR SELECTIVITY', title: 'Setmelanotide · MC4R, 1.9×' },
  { slug: 'selectivity-afamelanotide', eyebrow: 'RECEPTOR SELECTIVITY', title: 'Afamelanotide assay records' },
  { slug: 'selectivity-melanotan-2', eyebrow: 'RECEPTOR SELECTIVITY', title: 'Melanotan II assay records' },
  { slug: 'selectivity-a-msh', eyebrow: 'RECEPTOR SELECTIVITY', title: 'α-MSH assay records' },
  { slug: 'selectivity-g-msh', eyebrow: 'RECEPTOR SELECTIVITY', title: 'γ-MSH · MC3R record' },
  { slug: 'selectivity-acth', eyebrow: 'RECEPTOR SELECTIVITY', title: 'ACTH assay records' },
  { slug: 'selectivity-agrp', eyebrow: 'RECEPTOR SELECTIVITY', title: 'AgRP assay records' },
  { slug: 'selectivity-asip', eyebrow: 'RECEPTOR SELECTIVITY', title: 'Agouti assay records' },

  // Per-receptor selectivity pages (/selectivity/receptor/<rid>).
  { slug: 'selectivity-receptor-mc1r', eyebrow: 'RECEPTOR SELECTIVITY', title: 'MC1R · what binds the pigment switch' },
  { slug: 'selectivity-receptor-mc2r', eyebrow: 'RECEPTOR SELECTIVITY', title: 'MC2R · the ACTH-only receptor' },
  { slug: 'selectivity-receptor-mc3r', eyebrow: 'RECEPTOR SELECTIVITY', title: 'MC3R · what binds it' },
  { slug: 'selectivity-receptor-mc4r', eyebrow: 'RECEPTOR SELECTIVITY', title: "MC4R · what's selective for it" },
  { slug: 'selectivity-receptor-mc5r', eyebrow: 'RECEPTOR SELECTIVITY', title: 'MC5R assay records' },
  { slug: 'dose-curve', eyebrow: 'INTERACTIVE', title: 'Dose, delivery & the side-effect peak' },
  { slug: 'pipeline', eyebrow: 'PIPELINE · 2026', title: 'The melanocortin pipeline' },
  { slug: 'binding-matrix', eyebrow: 'REFERENCE · DATA', title: 'The melanocortin binding matrix' },
  { slug: 'structures', eyebrow: 'STRUCTURE · CRYO-EM', title: 'What the receptors look like' },
  { slug: 'glossary', eyebrow: 'REFERENCE', title: 'Glossary' },
  { slug: 'about', eyebrow: 'ABOUT', title: 'Editorial standards' },

  // Endogenous ligand cluster — the POMC agonists and the two natural brakes.
  { slug: 'alpha-msh', eyebrow: 'ENDOGENOUS LIGAND', title: 'α-MSH — the broad-spectrum signal' },
  { slug: 'beta-msh', eyebrow: 'ENDOGENOUS LIGAND', title: 'β-MSH — the appetite peptide' },
  { slug: 'gamma-msh', eyebrow: 'ENDOGENOUS LIGAND', title: 'γ-MSH — the MC3R signal' },
  { slug: 'acth', eyebrow: 'ENDOGENOUS LIGAND', title: 'ACTH — the stress-axis melanocortin' },
  { slug: 'agrp', eyebrow: 'ENDOGENOUS ANTAGONIST', title: 'AgRP — the hunger signal' },
  { slug: 'asip', eyebrow: 'ENDOGENOUS ANTAGONIST', title: 'ASIP — the pigment off-switch' },

  // Therapeutics — the drug explainers beyond the three flagships above.
  { slug: 'afamelanotide', eyebrow: 'EXPLAINER', title: 'Afamelanotide (Scenesse)' },
  { slug: 'dersimelagon', eyebrow: 'EXPLAINER', title: 'Dersimelagon (MT-7117)' },
  { slug: 'tcmcb07', eyebrow: 'EXPLAINER', title: 'TCMCB07 (mifomelatide)' },
  { slug: 'shu9119', eyebrow: 'RESEARCH ANTAGONIST', title: 'SHU9119 — the MC4R antagonist' },
  { slug: 'pf-07258669', eyebrow: 'EXPLAINER', title: 'PF-07258669 — oral MC4R antagonist' },
  { slug: 'pl-8177', eyebrow: 'EXPLAINER', title: 'PL-8177 — oral gut agonist' },
  { slug: 'pl-9643', eyebrow: 'EXPLAINER', title: 'PL-9643 — the dry-eye drop' },

  // Pillars & route explainers.
  { slug: 'genetics', eyebrow: 'GENETICS PILLAR', title: 'Genetics of the system' },
  { slug: 'oral-peptides', eyebrow: 'DRUG DELIVERY', title: 'Oral delivery of peptides and proteins' },
  { slug: 'mc1r-selectivity', eyebrow: 'THE SELECTIVITY PROBLEM', title: 'One key, five locks' },
  { slug: 'receptor-antibodies', eyebrow: 'RECEPTOR DETECTION', title: 'Specificity of melanocortin\nreceptor antibodies' },

  // Newer axis, mechanism & drug pages.
  { slug: 'inflammation', eyebrow: 'THE FOURTH AXIS', title: 'Melanocortin control of inflammation' },
  { slug: 'mc1r-pain', eyebrow: 'MC1R · PAIN', title: 'Red hair, MC1R & pain' },
  { slug: 'bivamelagon', eyebrow: 'EXPLAINER', title: 'Bivamelagon — oral MC4R agonist' },
  { slug: 'resomelagon', eyebrow: 'EXPLAINER', title: 'Resomelagon (AP1189)' },
  { slug: 'melanocortin-agonists', eyebrow: 'THERAPEUTICS · HUB', title: 'Melanocortin agonists' },
  { slug: 'melanocortin-antagonists', eyebrow: 'THERAPEUTICS · HUB', title: 'Melanocortin antagonists' },

  // Condition pages for pipeline indications.
  { slug: 'dry-eye-disease', eyebrow: 'THE CONDITION', title: 'Dry eye disease' },
  { slug: 'ulcerative-colitis', eyebrow: 'THE CONDITION', title: 'Ulcerative colitis' },
  { slug: 'systemic-sclerosis', eyebrow: 'THE CONDITION', title: 'Systemic sclerosis' },
  { slug: 'membranous-nephropathy', eyebrow: 'THE CONDITION', title: 'Membranous nephropathy' },

  // Essay.
  { slug: 'fearfully-and-wonderfully-made', eyebrow: 'ESSAY', title: 'Fearfully and Wonderfully Made' },

  // Condition, concept & drug pages that were falling back to default.png.
  { slug: 'epp', eyebrow: 'THE CONDITION', title: 'Erythropoietic protoporphyria (EPP)' },
  { slug: 'vitiligo', eyebrow: 'THE CONDITION', title: 'Vitiligo & the MC1R repigment bet' },
  { slug: 'cachexia', eyebrow: 'THE CONDITION', title: 'Cachexia — MC4R in reverse' },
  { slug: 'sexual-function', eyebrow: 'DESIRE · MC4R', title: 'Melanocortins & sexual function' },
  { slug: 'addisons-disease', eyebrow: 'THE CONDITION', title: "Addison's — why the skin turns bronze" },
  { slug: 'bardet-biedl', eyebrow: 'THE CONDITION', title: 'Bardet–Biedl syndrome & MC4R' },
  { slug: 'pomc-deficiency', eyebrow: 'THE CONDITION', title: 'POMC & LEPR deficiency' },
  { slug: 'congenital-adrenal-hyperplasia', eyebrow: 'THE CONDITION', title: 'Congenital adrenal hyperplasia' },
  { slug: 'cushings-disease', eyebrow: 'THE CONDITION', title: "Cushing's disease & the ACTH signal" },
  { slug: 'rheumatoid-arthritis', eyebrow: 'THE CONDITION', title: 'Rheumatoid arthritis & resolution' },
  { slug: 'conditions', eyebrow: 'THE CONDITIONS MAP', title: 'What melanocortins treat — by evidence' },
  { slug: 'the-last-sunburn', eyebrow: 'A FUTURE HISTORY', title: 'The last sunburn' },
  { slug: 'why-melanocortins', eyebrow: 'WHY THIS SITE EXISTS', title: 'Why melanocortins' },
  { slug: 'glp1-and-melanocortin', eyebrow: 'METABOLIC CIRCUITRY', title: 'From GLP-1 to Melanocortin' },
  { slug: 'biased-agonism', eyebrow: 'DRUG DESIGN', title: 'Biased Agonism & Tissue Delivery' },
  { slug: 'red-hair-mc1r', eyebrow: 'PIGMENT GENETICS', title: 'Red hair and MC1R variants' },
  { slug: 'mc3r-physiology', eyebrow: 'ENERGY BALANCE', title: 'MC3R and nutritional state' },
  { slug: 'sarcoidosis', eyebrow: 'INFLAMMATION', title: 'Sarcoidosis and\nrepository corticotropin' },
  { slug: 'multiple-sclerosis-relapse', eyebrow: 'ACUTE RELAPSE', title: 'Corticotropin for multiple\nsclerosis relapse' },
  { slug: 'atumelnant', eyebrow: 'ADRENAL MC2R BLOCKADE', title: 'Atumelnant and\nACTH signaling' },
  { slug: 'familial-glucocorticoid-deficiency', eyebrow: 'ACTH RESISTANCE', title: 'Familial glucocorticoid\ndeficiency' },
  { slug: 'infantile-spasms', eyebrow: 'CLINICAL EVIDENCE', title: 'ACTH and\ninfantile spasms' },
  { slug: 'x-linked-protoporphyria', eyebrow: 'PORPHYRIN BIOLOGY', title: 'X-linked protoporphyria' },
  { slug: 'directory', eyebrow: 'SITE INDEX', title: 'Melanocortin reference\ndirectory' },
  { slug: '404', eyebrow: 'MELANOCORTIN SCIENCE', title: 'Page not found' },
];
