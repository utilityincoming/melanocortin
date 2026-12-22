/** Three decimals are finer than a device pixel at any size these are drawn. */
export const round = (value: number) => Number(value.toFixed(3));
export const y = (c: number) => round(91 - c * 0.94);
export const threshold = 55;
export const lowerWindow = 18;
const bolusShape = (t: number) => Math.exp(-0.35 * t) - Math.exp(-2.5 * t);
const bolusMax = bolusShape(Math.log(2.5 / 0.35) / (2.5 - 0.35));
const releaseSamples = Array.from({ length: 81 }, (_, i) => {
  const t = i * 12 / 80;
  return {
    x: 19 + i * 281 / 80,
    bolus: 78 * bolusShape(t) / bolusMax,
    sustained: 41 * (1 - Math.exp(-t / 1.65)),
  };
});

export function releaseCurve(release: number) {
  const points = releaseSamples.map(sample => ({
    x: sample.x, c: sample.bolus * (1 - release / 100) + sample.sustained * release / 100,
  }));
  const peak = Math.max(...points.map(({ c }) => c));
  return {
    points: points.map(point => `${point.x.toFixed(2)},${y(point.c).toFixed(2)}`).join(' '),
    color: peak > threshold ? 'mc1' : 'mc4',
    text: `Peak ${peak > threshold ? 'above' : 'below'} the reference line. Illustrative relative concentrations.`,
  };
}
