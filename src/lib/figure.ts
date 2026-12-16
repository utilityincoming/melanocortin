// Schematic marks in local SVG units. No structural coordinates are implied.
export function helixRing(cx: number, cy: number, radius: number) {
  return Array.from({ length: 7 }, (_, k) => {
    const angle = (k / 7) * 2 * Math.PI - Math.PI / 2;
    return { cx: cx + radius * Math.cos(angle), cy: cy + radius * Math.sin(angle) };
  });
}

export const direction = {
  viewBox: '0 0 10 10', refX: 8, refY: 5,
  markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse',
};
export const chevron = 'M4 1 L8 5 L4 9';
