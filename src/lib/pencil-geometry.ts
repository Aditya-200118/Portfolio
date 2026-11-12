// A smooth open loop with low-frequency hand drift, rather than a jittering ellipse.
export function handDrawnOval(random = Math.random): string {
  const start = -0.65 + (random() - 0.5) * 1.2;
  const sweep = 5.5 + random() * 0.56;
  const phase = random() * Math.PI * 2;
  const tilt = (random() - 0.5) * 0.22;
  const pinch = random() < .3 ? 5 + random() * 3 : 0;
  const points = Array.from({ length: 25 }, (_, index) => {
    const angle = start - index / 24 * sweep;
    const drift = Math.sin(angle * 3 + phase) * 1.5 + (random() - 0.5) * 1.1;
    const x = (51 + drift) * Math.cos(angle);
    const y = (20 + drift * 0.6 - pinch * Math.max(0, Math.cos(angle + phase)) ** 5) * Math.sin(angle);
    return [60 + x * Math.cos(tilt) - y * Math.sin(tilt), 27 + x * Math.sin(tilt) + y * Math.cos(tilt)];
  });
  const fmt = (point: number[]) => point.map((value) => value.toFixed(2)).join(' ');
  let path = `M ${fmt(points[0])}`;
  for (let index = 0; index < points.length - 1; index++) {
    const a = points[Math.max(0, index - 1)];
    const b = points[index];
    const c = points[index + 1];
    const d = points[Math.min(points.length - 1, index + 2)];
    const first = b.map((value, axis) => value + (c[axis] - a[axis]) / 6);
    const second = c.map((value, axis) => value - (d[axis] - b[axis]) / 6);
    path += ` C ${fmt(first)} ${fmt(second)} ${fmt(c)}`;
  }
  return path;
}
