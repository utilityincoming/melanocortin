import { csvField } from './literature';

type Row = Record<string,string | number | boolean | null>;

export function structureCsv(rows: Row[]): string {
  const keys = Object.keys(rows[0]);
  const lines = rows.map(row=>keys.map(key=>{
    const value = String(row[key] ?? '');
    return csvField(/^\s*[-+=@]/.test(value) ? "'" + value : value);
  }).join(','));
  return [keys.join(','),...lines].join('\r\n')+'\r\n';
}
