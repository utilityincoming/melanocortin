// Ensembl GRCh38 variation and VEP records, checked 2026-12-28.
// Count only genomic alleles encoding the specified substitution. For D84E,
// A and G both encode E, but only A was observed in these five panels.
const panels = [
  ['AFR', 'African', 1322],
  ['AMR', 'Admixed American', 694],
  ['EAS', 'East Asian', 1008],
  ['EUR', 'European', 1006],
  ['SAS', 'South Asian', 978],
] as const;

type Snapshot = [change: string, allele: string, counts: [number, number, number, number, number]];
const snapshot: Record<string, Snapshot> = {
  rs1805005: ['V60L', 'T', [7, 50, 0, 113, 7]],
  rs1805006: ['D84E', 'A/G', [1, 1, 0, 10, 1]],
  rs2228479: ['V92M', 'A', [5, 16, 291, 69, 18]],
  rs11547464: ['R142H', 'A', [1, 4, 0, 9, 0]],
  rs1805007: ['R151C', 'T', [4, 11, 1, 72, 5]],
  rs1110400: ['I155T', 'C', [0, 6, 0, 8, 2]],
  rs1805008: ['R160W', 'T', [5, 2, 0, 62, 4]],
  rs885479: ['R163Q', 'A', [9, 219, 621, 70, 39]],
  rs1805009: ['D294H', 'C', [2, 7, 0, 8, 0]],
  rs2229616: ['V103I', 'T', [26, 6, 18, 7, 24]],
  rs52820871: ['I251L', 'G', [0, 3, 0, 9, 1]],
};

export function panelFrequency(rsid?: string) {
  if (!rsid || !snapshot[rsid]) return;
  const [change, allele, counts] = snapshot[rsid];
  return {
    change, allele,
    source: 'https://www.ensembl.org/Homo_sapiens/Variation/Population?v=' + rsid,
    groups: panels.map(([code, name, total], i) => ({
      code, name, total, count: counts[i], percent: (100 * counts[i] / total).toFixed(2),
    })),
  };
}
