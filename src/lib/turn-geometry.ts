type Point = [number, number];
export function clipSheet(width: number, height: number, nx: number, ny: number, offset: number, lifted = false): Point[] {
  const rectangle: Point[] = [[0, 0], [width, 0], [width, height], [0, height]];
  const result: Point[] = [];
  const distance = ([x, y]: Point) => (x * nx + y * ny - offset) * (lifted ? -1 : 1);
  for (let i = 0; i < 4; i++) {
    const a = rectangle[i], b = rectangle[(i + 1) % 4];
    const da = distance(a), db = distance(b);
    if (da <= 0) result.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db); result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return result;
}
export function polygon(points: Point[]) {
  const padded = [...points];
  while (padded.length < 6) padded.push(padded.at(-1) ?? [0, 0]);
  return `polygon(${padded.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(',')})`;
}
export function foldFrame(width: number, height: number, progress: number, backwards = false) {
  const angle = .62 + Math.sin(progress * Math.PI) * .07;
  const nx = Math.cos(angle) * (backwards ? -1 : 1), ny = Math.sin(angle);
  const min = Math.min(0, nx * width), max = Math.max(0, nx * width) + ny * height;
  const c = max + 1 - (max - min + 2) * progress;
  return {
    front: polygon(clipSheet(width, height, nx, ny, c)),
    back: polygon(clipSheet(width, height, nx, ny, c, true)),
    // Reflection about the fold line preserves coordinates on both paper faces.
    transform: `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${2 * c * nx},${2 * c * ny})`,
    nx, ny, c,
  };
}
