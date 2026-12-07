const T = 12, STEPS = 120, THRESH = 55;
const P = { x0: 48, x1: 704, y0: 16, y1: 324 };
const X = (t: number) => P.x0 + (t / T) * (P.x1 - P.x0);
const Y = (c: number) => P.y0 + (1 - Math.min(c, 100) / 100) * (P.y1 - P.y0);

interface Route { key: string; ka?: number; ke?: number; F?: number; implant?: boolean; target: number; scale?: number; }
export const modelRoutes: Route[] = [
  { key: 'bolus', ka: 2.5, ke: 0.35, F: 1, target: 78 },
  { key: 'oral', ka: 0.8, ke: 0.35, F: 0.65, target: 44 },
  { key: 'implant', implant: true, target: 22 },
];

const rawAt = (r: Route, t: number) =>
  r.implant
    ? 1 - Math.exp(-0.5 * t)
    : (r.F! * r.ka!) / (r.ka! - r.ke!) * (Math.exp(-r.ke! * t) - Math.exp(-r.ka! * t));

// Normalize each route so its dose-1 peak hits the target height.
for (const r of modelRoutes) {
  let m = 0;
  for (let i = 0; i <= STEPS; i++) m = Math.max(m, rawAt(r, (T * i) / STEPS));
  r.scale = r.target / m;
}
const concAt = (r: Route, t: number, dose: number) => rawAt(r, t) * r.scale! * dose;

export function pathFor(r: Route, dose: number) {
  let d = '';
  for (let i = 0; i <= STEPS; i++) {
    const t = (T * i) / STEPS;
    d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(concAt(r, t, dose)).toFixed(1) + ' ';
  }
  return d;
}

function loadFor(peak: number): [string, string] {
  if (peak < THRESH) return ['Low', 'load-low'];
  if (peak < THRESH * 1.35) return ['Moderate', 'load-mod'];
  return ['High', 'load-high'];
}

export function results(r: Route, dose: number) {
  let peak = 0, above = 0;
  for (let i = 0; i <= STEPS; i++) {
    const c = concAt(r, (T * i) / STEPS, dose);
    peak = Math.max(peak, c);
    if (c >= THRESH) above += T / STEPS;
  }
  const [label, cls] = loadFor(peak);
  return { peak: Math.round(peak) + '%', above: above > 0 ? above.toFixed(1) + ' h' : '—', label, cls };
}
