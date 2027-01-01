// Where an external identifier is unavailable, link the dedicated entity
// record. A trial, disease or broader drug class is never an alias.
const record: Record<string, string> = {
  'Melanocortin system': '/system',
  'Biased agonism': '/biased-agonism',
  'Pro-opiomelanocortin': '/pomc',
  'GLP-1 receptor': 'https://www.uniprot.org/uniprotkb/P43220/entry',
  Fasting: 'https://en.wikipedia.org/wiki/Fasting',
  'α-MSH': '/alpha-msh', 'γ-MSH': '/gamma-msh', 'Gamma-melanocyte-stimulating hormone': '/gamma-msh',
  ACTH: '/acth', AgRP: '/agrp', 'Agouti (ASIP)': '/asip',
  SHU9119: '/shu9119', 'Melanotan II': '/melanotan',
  Afamelanotide: '/afamelanotide', Bremelanotide: '/bremelanotide', Setmelanotide: '/setmelanotide',
  Atumelnant: '/atumelnant', 'PF-07258669': '/pf-07258669', 'PL-8177': '/pl-8177',
  'PL-9643': '/pl-9643', TCMCB07: '/tcmcb07', '710GO': '/710go',
};

export function topicIdentity(name: string, site: URL, identifiers?: string[]) {
  const receptor = /^Melanocortin ([1-5]) receptor$/.exec(name);
  const page = receptor ? '/receptors/mc' + receptor[1] + 'r' : record[name];
  return identifiers?.length ? identifiers : page ? [new URL(page, site).href] : [];
}
