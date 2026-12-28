import disclosures from '../data/trial-disclosures.json' with { type: 'json' };

type Disclosure = (typeof disclosures)[keyof typeof disclosures];
const studies = new Map<string, Disclosure>(Object.entries(disclosures));

export const trialDisclosure = (key: string) => studies.get(key);
export const registryUrl = (id: string) => 'https://clinicaltrials.gov/study/' + id;
