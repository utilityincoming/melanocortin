import type { APIRoute } from 'astro';
import { variants } from '../../data/variants';
import { panelFrequency } from '../../data/allele-frequency';
import { csvField } from '../../lib/literature';

export const GET: APIRoute = () => {
  const rows = [['Gene', 'Protein change', 'dbSNP', 'GRCh38 allele(s)', '1000 Genomes phase 3 panel',
    'Panel name', 'Copies', 'Chromosomes', 'Frequency (%)', 'Ensembl source']];
  for (const v of variants) {
    const data = panelFrequency(v.rsid);
    if (!data || !v.rsid) continue;
    for (const g of data.groups) rows.push([v.gene, data.change, v.rsid, data.allele, g.code,
      g.name, String(g.count), String(g.total), g.percent, data.source]);
  }
  return new Response(rows.map(row => row.map(csvField).join(',')).join('\r\n') + '\r\n',
    { headers: { 'Content-Type': 'text/csv; charset=utf-8' } });
};
