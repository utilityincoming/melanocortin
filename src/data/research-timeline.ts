import { referenceByKey } from './references';
import { cited } from './citations';

export const tracks = ['Discovery', 'Structural biology', 'Human genetics', 'Clinical trial', 'Regulatory decision'] as const;

type Entry = [key: string, track: typeof tracks[number], title: string, summary: string];

// Preserve editorial order within a year. Papers use publication year, even
// when a regulator reviewed the underlying data before publication.
const entries: Entry[] = [
  ['pmid-6777774', 'Discovery', 'A longer-lasting version of α-MSH',
    'Replacing two amino acids in α-melanocyte-stimulating hormone produced a potent analogue with prolonged pigment activity in experimental models. The analogue later became known as afamelanotide.'],
  ['pmid-1325670', 'Discovery', 'Two hormones point to a receptor family',
    'Cloning the receptors for melanocyte-stimulating hormone and adrenocorticotropic hormone (ACTH) revealed a shared molecular family. Today these receptors are called MC1R and MC2R.'],
  ['pmid-8415620', 'Discovery', 'A brain receptor responds to γ-MSH',
    'Researchers identified MC3R in the rat brain, including the hypothalamus. Its response to γ-MSH expanded the range of signals that researchers could study in the brain.'],
  ['pmid-8094489', 'Human genetics', 'An adrenal gland that cannot respond normally to ACTH',
    'A family with glucocorticoid deficiency carried a mutation in MC2R. The finding helped explain how cortisol can remain low even when circulating ACTH is high.'],
  ['pmid-7581459', 'Human genetics', 'MC1R variants track with red hair and fair skin',
    'Researchers found MC1R variants more frequently in people with red hair or fair skin that tanned poorly. These associations help explain variation in pigmentation across individuals.'],
  ['pmid-9311920', 'Discovery', 'AgRP blocks two central receptors',
    'Agouti-related protein (AgRP) blocked MC3R and MC4R in receptor assays. Mice engineered to overproduce AgRP developed obesity, linking this inhibitory signal to energy balance.'],
  ['pmid-9413988', 'Discovery', 'MC5R helps maintain a water-resistant coat',
    'Mice lacking MC5R produced less sebaceous lipid and had trouble repelling water. Their coat revealed a role for the receptor in glands that release secretions onto body surfaces.'],
  ['pmid-9620771', 'Human genetics', 'One precursor connects appetite, cortisol and pigmentation',
    'Children with mutations in both copies of POMC had severe early-onset obesity, adrenal insufficiency and red hair. POMC supplies the precursor for several hormones, including ACTH and α-MSH.'],
  ['pmid-12646665', 'Human genetics', 'MC4R function varies across inherited forms of obesity',
    'Among 500 people with severe childhood-onset obesity, 29 carried MC4R mutations. People whose receptors retained some signaling generally had less severe features.'],
  ['pmid-15654338', 'Human genetics', 'The ACTH receptor needs a partner',
    'Mutations in MRAP explained cases of familial glucocorticoid deficiency in people without MC2R mutations. Cell experiments showed that MRAP helps MC2R reach the cell surface.'],
  ['src-scenesse-afamelanotide-epar-2014', 'Regulatory decision', 'Europe authorizes afamelanotide for phototoxicity',
    'The European Union authorized Scenesse to prevent phototoxicity in adults with erythropoietic protoporphyria (EPP), a disorder in which visible light can cause severe pain.'],
  ['pmid-26132941', 'Clinical trial', 'Afamelanotide trials measure pain-free sunlight exposure',
    'Two randomized trials in adults with EPP reported more time in sunlight without pain. In the US publication, the median over six months was 69.4 hours with afamelanotide and 40.8 hours with placebo.'],
  ['src-pmc6819021', 'Clinical trial', 'RECONNECT measures desire and distress separately',
    'In two randomized trials, premenopausal women with hypoactive sexual desire disorder reported greater improvements in both desire and associated distress with bremelanotide than with placebo.'],
  ['src-fda-approves-new-treatment-hypoactive-sexual-2019', 'Regulatory decision', 'The FDA approves bremelanotide',
    'The US approval of Vyleesi covered premenopausal women with acquired, generalized hypoactive sexual desire disorder. The indication excludes symptoms attributable to a medical condition, relationship problems or medication.'],
  ['pmid-32327598', 'Structural biology', 'Calcium appears in the MC4R binding pocket',
    'A structure of MC4R bound to the antagonist SHU9119 showed a calcium ion bridging the receptor and the ligand. Functional experiments also implicated calcium in α-MSH signaling.'],
  ['pmid-33137293', 'Clinical trial', 'Two setmelanotide trials measure weight loss in genetic obesity',
    'After about a year in two small open-label studies, 8 of 10 participants in the POMC or PCSK1 group and 5 of 11 with leptin receptor deficiency lost at least 10% of their starting weight.'],
  ['src-fda-approves-first-treatment-weight-management-2020', 'Regulatory decision', 'The FDA approves setmelanotide for rare genetic obesity',
    'The original US indication for Imcivree covered obesity due to POMC, PCSK1 or LEPR deficiency in patients aged six years and older. Later decisions expanded eligibility.'],
  ['src-mc3r-links-nutritional-state-childhood-growth-2021', 'Human genetics', 'MC3R links nutrition to growth and puberty',
    'People with reduced MC3R function tended to be shorter and reach puberty later. The human findings extended the study of central melanocortin signaling beyond appetite.'],
  ['pmid-36356613', 'Clinical trial', 'A trial tests setmelanotide in two syndromes',
    'The study began with a 14-week placebo comparison. Across both syndromes, an estimated 32.3% of the 31 participants aged 12 or older in the primary analysis lost at least 10% of their weight after 52 weeks. All responders had Bardet–Biedl syndrome. Results for Alström syndrome remained inconclusive.'],
  ['pmid-36588120', 'Structural biology', 'A structure shows how MRAP1 holds ACTH in place',
    'Imaging the activated MC2R complex revealed how a bend in its partner MRAP1 helps secure ACTH. This gave a molecular explanation for the partner’s role beyond receptor transport.'],
  ['pmid-37524700', 'Structural biology', 'MC3R and MC5R reveal differences in ligand recognition',
    'Structures of the two human receptors allowed researchers to compare where peptides contact each receptor and test which contacts contribute to selectivity.'],
  ['pmid-37043653', 'Clinical trial', 'A dersimelagon trial times the first warning of pain',
    'In a phase 2 trial in protoporphyria, participants taking oral dersimelagon gained more time outdoors before warning symptoms than those taking placebo. This endpoint differs from total pain-free hours in the afamelanotide trials.'],
  ['pmid-38828955', 'Clinical trial', 'Crinecerfont targets a signal upstream of ACTH',
    'In adults with classic congenital adrenal hyperplasia, blocking CRF1 allowed a larger reduction in glucocorticoid dose than placebo while maintaining control of androstenedione, an adrenal androgen.'],
  ['src-fda-approves-new-treatment-congenital-adrenal-2024', 'Regulatory decision', 'The FDA approves adjunctive treatment for classic adrenal hyperplasia',
    'The US approval of crinecerfont covered androgen control alongside glucocorticoid replacement in adults and children aged four years and older with classic congenital adrenal hyperplasia.'],
  ['pmid-42418774', 'Clinical trial', 'Setmelanotide is tested after hypothalamic injury',
    'In a randomized trial of 120 participants with acquired hypothalamic obesity, estimated mean body mass index fell 16.5% with setmelanotide and rose 3.3% with placebo over 52 weeks.'],
  ['src-setmelanotide-acquired-hypothalamic-obesity-2026', 'Regulatory decision', 'The FDA expands setmelanotide use to acquired hypothalamic obesity',
    'The US approval extended MC4R-directed treatment to a form of obesity that can follow damage to the hypothalamus, including injury during treatment for a brain tumor.'],
  ['pmid-34453129', 'Structural biology', 'MC1R with three different ligands',
    'The MC1R study links calcium recognition to hormone binding. Its structures include α-MSH, afamelanotide and SHU9119.'],
  ['pmid-34433901', 'Structural biology', 'Peptides and a small molecule at MC4R',
    'The structures show MC4R bound to α-MSH, afamelanotide, bremelanotide or the small molecule THIQ.'],
  ['pmid-34561620', 'Structural biology', 'Two peptide agonists in active MC4R complexes',
    'Researchers resolved active MC4R coupled to the G protein Gs with either setmelanotide or NDP-α-MSH (afamelanotide).'],
  ['pmid-33858992', 'Structural biology', 'A view of MC4R activation with setmelanotide',
    'The MC4R complex in this study provides another view of how the receptor binds setmelanotide.'],
  ['pmid-38345933', 'Structural biology', 'Two peptide antagonists at MC4R',
    'The paired crystal structures show the peptides S25 and S31 bound to MC4R.'],
  ['pmid-39353917', 'Structural biology', 'A nanobody at the MC4R binding site',
    'The structure shows how the nanobody agonist pN162 occupies the receptor’s ligand-binding site.'],
  ['pmid-40157361', 'Structural biology', 'All five receptors without a bound ligand',
    'The study examined receptor activity in the absence of a ligand. The atlas pairs each unliganded receptor with a peptide-bound structure.'],
  ['pmid-43069246', 'Structural biology', 'A structural imaging method applied to MC2R',
    'A study of rigid protein markers for imaging receptor conformations includes MC2R bound to CRN04894.'],
  ['pmid-42592034', 'Structural biology', 'A further MC4R complex with setmelanotide',
    'The atlas links a new MC4R structure to this study of receptor modulators for metabolic disorders.'],
];

// Use the graded citation URL, which can differ from the record’s DOI link.
const sources = Object.values(cited).flat();

export function buildTimeline(items: readonly [key: string, track: string, title: string, summary: string][]) {
  if (new Set(items.map(([key]) => key)).size !== items.length) throw new Error('Duplicate timeline source');
  return items.map(([key, track, title, summary]) => {
    const record = referenceByKey.get(key);
    const source = sources.find(c => c.key === key);
    if (!record || !source) throw new Error(`Missing timeline source for ${key}`);
    return { key, track, title, summary, year: record.year, url: source.url };
  }).sort((a, b) => a.year - b.year);
}

export const milestones = buildTimeline(entries);
