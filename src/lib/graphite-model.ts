export function graphiteStyle(grade: string, pressure: string, paper: string) {
  const hardness = ({ '2H': .55, HB: .8, '2B': 1.15, '4B': 1.5 } as Record<string, number>)[grade] ?? .8;
  const force = ({ light: .7, normal: 1, firm: 1.35 } as Record<string, number>)[pressure] ?? 1;
  const tooth = paper === 'textured-paper' ? 1.3 : paper === 'newsprint' ? 1.12 : 1;
  return { width: hardness * force, opacity: Math.min(.78, .5 * hardness * force + .15), indent: Math.min(.5, .22 * force / hardness), tooth };
}

export function graphiteRule(width: number, random: () => number, tooth: number, creaseX = -1) {
  const fromRight = random() > .35;
  const start = random() * width * .025;
  const end = width * (.92 + random() * .08);
  const phase = random() * Math.PI * 2;
  const points = Array.from({ length: 49 }, (_, i) => {
    const x = start + (end - start) * i / 48;
    const crease = Math.exp(-(((x - creaseX) / 14) ** 2));
    const y = 4 + Math.sin(i / 11 + phase) * .45 + (random() - .5) * .38 * tooth + crease * .55;
    return [fromRight ? width - x : x, y];
  });
  return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}
