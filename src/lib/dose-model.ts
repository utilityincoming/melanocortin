export const vintage = '2026.2';
export const hours = 12, steps = 120, reference = 55, ceiling = 160;
export const X = (t: number) => 656 * t / hours;
export const Y = (c: number) => 308 * (1 - c / ceiling);

interface Route { key: string; name: string; label: string; swatch: string; dash?: string; ka?: number; ke?: number; F?: number; implant?: boolean; target: number; scale?: number; }
export const modelRoutes: Route[] = [
  { key: 'bolus', name: 'Bolus', label: 'Subcutaneous bolus', swatch: 'var(--accent)', ka: 2.5, ke: 0.35, F: 1, target: 78 },
  { key: 'oral', name: 'Oral', label: 'Oral tablet', swatch: 'var(--tier-mid)', dash: '10 5', ka: 0.8, ke: 0.35, F: 0.65, target: 44 },
  { key: 'implant', name: 'Implant', label: 'Controlled-release implant', swatch: 'var(--success)', dash: '2 4', implant: true, target: 22 },
];

const rawAt = (r: Route, t: number) =>
  r.implant
    ? 1 - Math.exp(-0.5 * t)
    : (r.F! * r.ka!) / (r.ka! - r.ke!) * (Math.exp(-r.ke! * t) - Math.exp(-r.ka! * t));

// Normalize each route so its dose-1 peak hits the target height.
for (const r of modelRoutes) {
  let m = 0;
  for (let i = 0; i <= steps; i++) m = Math.max(m, rawAt(r, (hours * i) / steps));
  r.scale = r.target / m;
}
export const concAt = (r: Route, t: number, dose: number) => rawAt(r, t) * r.scale! * dose;

export function pathFor(r: Route, dose: number) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = (hours * i) / steps;
    d += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(concAt(r, t, dose)).toFixed(1) + ' ';
  }
  return d;
}

export function samples(r: Route, multiplier: number) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = hours * i / steps;
    return [t, concAt(r, t, multiplier)] as const;
  });
}

// Integrate the same piecewise linear curve shown in the plot. A sample
// touching the reference at the peak contributes no time above it.
export function results(r: Route, multiplier: number) {
  const points = samples(r, multiplier);
  let peak = 0, peakHour = 0, above = 0, area = 0;
  for (let i = 1; i < points.length; i++) {
    const [t0, a] = points[i - 1];
    const [t, b] = points[i];
    if (b > peak) {
      peak = b;
      peakHour = t;
    }
    const dt = t - t0;
    area += dt * (a + b) / 2;
    const high = Math.max(a, b), low = Math.min(a, b);
    if (low >= reference && high > reference) above += dt;
    else if (high > reference) above += dt * (high - reference) / (high - low);
  }
  // The permitted 0.05 increments give peaks with at most two decimals.
  peak = Number(peak.toFixed(2));
  return { peak, peakHour, above: peak <= reference ? 0 : above, area };
}
