import type { ReceptorId } from './receptors';
import { buildTimeline } from './research-timeline';

// Include clinical context even when the paper is indexed by compound or
// condition alone. The table and exports still follow the receptor filter.
export const receptorTimelines = {
  MC1R: {
    introduction: 'How did a receptor associated with hair colour become a target for preventing pain from sunlight?',
    question: 'Do MC1R variants that reduce pigment signaling in cells also predict how much extra time a person with protoporphyria can spend outdoors during treatment?',
    events: buildTimeline([
      ['pmid-1325670', 'Receptor cloning', 'Researchers clone the pigment receptor',
        'Cloning the receptor for melanocyte-stimulating hormone gave researchers a gene to examine when people differed in how readily their skin tanned.'],
      ['pmid-7581459', 'Human genetics', 'Pigmentation varies with MC1R sequence',
        'MC1R variants were more frequent among participants with red hair or fair skin that tanned poorly. The association raised a question about how each variant affects the receptor.'],
      ['pmid-17616515', 'Cell study', 'Two routes to a weaker signal',
        'Some variants left fewer receptors on the cell surface. Others reached the surface but produced a weak cyclic AMP response. Counting receptors alone would miss the second group.'],
      ['pmid-26132941', 'Clinical trials', 'Afamelanotide studies count pain-free hours',
        'Adults with erythropoietic protoporphyria recorded how long they spent in sunlight without pain. In two randomized trials, those receiving afamelanotide reported more pain-free time than those receiving placebo.'],
      ['pmid-37043653', 'Clinical trial', 'An oral agonist shifts the endpoint',
        'In a phase 2 study of dersimelagon, participants gained time before the first warning symptom outdoors. This daily measure cannot be compared directly with the cumulative pain-free hours in the implant trials.'],
    ]),
  },
  MC2R: {
    introduction: 'Why can a strong ACTH signal fail to raise cortisol, and when might deliberately blocking that signal help?',
    question: 'In congenital adrenal hyperplasia, can long-term MC2R blockade lower adrenal androgen production without increasing the risk of adrenal insufficiency?',
    events: buildTimeline([
      ['pmid-1325670', 'Receptor cloning', 'Researchers identify the ACTH receptor',
        'Cloning MC2R made it possible to examine the receptor itself in families whose adrenal glands responded poorly to adrenocorticotropic hormone (ACTH).'],
      ['pmid-8094489', 'Human genetics', 'Two siblings share a receptor mutation',
        'Two siblings with familial glucocorticoid deficiency carried the same MC2R mutation. Their unaffected brother had the usual sequence at that position.'],
      ['pmid-15654338', 'Human genetics', 'A second gene explains more families',
        'Some affected families had mutations in MRAP. Cell studies showed that its protein helps MC2R reach the cell surface, where circulating ACTH can bind.'],
      ['pmid-36588120', 'Structural study', 'MRAP1 also steadies the hormone',
        'A structure of the activated receptor showed part of MRAP1 bending over ACTH to help hold it in place. The partner protein continues to matter after MC2R reaches the membrane.'],
      ['src-once-daily-oral-atumelnant-crn04894-induces-2025', 'Conference abstract', 'Investigators test ACTH blockade in a different disorder',
        'An interim report from an open-label study of atumelnant in adults with classic congenital adrenal hyperplasia described lower androstenedione and 17-hydroxyprogesterone levels. The study lacked a placebo group.'],
    ]),
  },
  MC3R: {
    introduction: 'How does the brain use information about available energy to coordinate fasting, growth and puberty?',
    question: 'In people, how much would activating MC3R add to the appetite effects of MC4R activation alone, and how would it affect lean mass?',
    events: buildTimeline([
      ['pmid-8415620', 'Receptor discovery', 'A receptor for γ-MSH in the brain',
        'Researchers located MC3R in the rat hypothalamus and limbic system and showed that it responds to γ-melanocyte-stimulating hormone.'],
      ['pmid-9311920', 'Receptor assays', 'AgRP complicates the picture',
        'Agouti-related protein blocked both MC3R and MC4R. The weight gain observed in mice overproducing this protein could therefore reflect changes at either receptor.'],
      ['doi-pnas-1201994109-d82e2c', 'Mouse study', 'Fasting reveals a role in fuel use',
        'Mice lacking MC3R mobilized fat abnormally during fasting. Studying a single missing receptor helped researchers separate its effects from those of MC4R.'],
      ['src-mc3r-links-nutritional-state-childhood-growth-2021', 'Human genetics', 'Growth and puberty track with receptor function',
        'People with variants that reduced MC3R activity tended to grow less, carry less lean mass and enter puberty later. The findings connect energy availability to development.'],
      ['pmid-42215442', 'Primate study', 'Researchers activate both central receptors',
        'Male nonhuman primates with obesity ate less and lost weight during dual MC3R and MC4R activation. The study leaves the effects in people uncertain.'],
    ]),
  },
  MC4R: {
    introduction: 'How did studies of appetite signaling lead to trials in people with inherited and acquired forms of obesity?',
    question: 'Which measures of remaining MC4R pathway function best predict a sustained response to treatment after hypothalamic injury?',
    events: buildTimeline([
      ['pmid-8884876', 'Binding study', 'Tracing ligands at MC4R',
        'Researchers used a radiolabeled ligand to characterize binding at MC4R. Binding measurements alone cannot tell whether a ligand increases or decreases receptor signaling.'],
      ['pmid-9311920', 'Receptor assays', 'An endogenous peptide blocks the signal',
        'Agouti-related protein antagonized MC4R and MC3R. This gave researchers a way to investigate how the brain can suppress melanocortin signaling.'],
      ['pmid-12646665', 'Human genetics', 'Residual activity matters',
        'In a cohort of 500 people with severe childhood-onset obesity, 29 carried MC4R mutations. Those whose receptors retained some function generally had milder features.'],
      ['pmid-33137293', 'Clinical trials', 'Activating MC4R downstream of a genetic defect',
        'Small open-label trials studied setmelanotide in POMC, PCSK1 or LEPR deficiency. These defects disrupt signals upstream of MC4R, so the results cannot be generalized to people who lack functional MC4R.'],
      ['pmid-36356613', 'Clinical trial', 'Two syndromes yield different levels of evidence',
        'A trial that began with a 14-week placebo comparison supported weight loss in Bardet–Biedl syndrome. Too few people with Alström syndrome participated to draw a firm conclusion for that group.'],
      ['pmid-42418774', 'Clinical trial', 'The question extends to hypothalamic injury',
        'In 120 participants with acquired hypothalamic obesity, estimated mean body mass index fell 16.5% with setmelanotide and rose 3.3% with placebo over 52 weeks.'],
    ]),
  },
  MC5R: {
    introduction: 'What can a mouse’s water-resistant coat tell us about the glands that produce oil in human skin?',
    question: 'Would selectively blocking MC5R reduce acne lesions in people while preserving enough sebum to protect the skin?',
    events: buildTimeline([
      ['pmid-8396929', 'Receptor cloning', 'A fifth member of the family',
        'Cloning human MC5R gave researchers a sequence to look for in different tissues. Its physiological role was still unclear.'],
      ['pmid-9413988', 'Mouse study', 'A wet coat reveals a gland defect',
        'Mice lacking MC5R produced less sebaceous lipid. Their fur repelled water poorly and they had difficulty regulating body temperature.'],
      ['pmid-16309786', 'Human tissue', 'MC5R appears as oil-producing cells mature',
        'Researchers detected MC5R in human sebocytes containing lipid droplets. Immature cells at the base of the gland lacked a detectable signal.'],
      ['pmid-21602033', 'Preclinical study', 'Blocking two receptors reduces lipid production',
        'An antagonist of both MC1R and MC5R reduced lipid production in cultured human sebocytes. Human skin grafts on mice also showed smaller glands. These experiments could not isolate the contribution of MC5R.'],
      ['pmid-37524700', 'Structural study', 'Comparing binding sites may help separate effects',
        'Structures of human MC5R and MC3R revealed differences in how they recognize peptides. These contacts offer clues for designing selective ligands. Clinical benefit in acne remains an open question.'],
    ]),
  },
} satisfies Record<ReceptorId, { introduction: string; question: string; events: ReturnType<typeof buildTimeline> }>;
