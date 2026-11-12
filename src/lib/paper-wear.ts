export const MAX_WEAR = 48;

export function randomFrom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampWear(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(MAX_WEAR, Math.floor(value))) : 0;
}

export function wearStage(count: number): string {
  return count < 4 ? 'Fresh sheet' : count < 12 ? 'Lightly handled' : count < 24 ? 'Softened fold' : 'Worn edges';
}

export interface WearPath { kind: string; d: string; opacity?: number; }

export function edgeOrigin(seed: number): number { return 76 + randomFrom(seed)() * 18; }

export function edgePaths(count: number, seed: number): WearPath[] {
  const random = randomFrom(seed);
  const point = (n: number) => n.toFixed(2);
  const age = clampWear(count);
  if (age < 4) return [];
  const paths: WearPath[] = [];
  const y = 76 + random() * 18;
  const bend = 4 + random() * 9;
  const crease = `M -4 ${point(y)} C 26 ${point(y - bend)} 46 ${point(y + 5)} 78 ${point(y + 3)} S 99 ${point(y + 4)} 118 ${point(y + 1)}`;
  paths.push({ kind: 'crease', d: crease }, { kind: 'ridge', d: crease, opacity: Math.min(0.6, age / 55) });
  // Keep the same marks as the paper ages; later visits reveal, not reshuffle, them.
  for (let i = 0; i < 22; i++) {
    const x = random() * 98;
    const sy = y + (random() - 0.5) * (5 + (1 - x / 120) * 14);
    const length = 1 + random() * 6;
    const d = `M ${point(x)} ${point(sy)} q ${point(length / 2)} ${point(random() * 2 - 1)} ${point(length)} ${point(random() - 0.5)}`;
    if (i < Math.min(22, age - 3)) paths.push({ kind: 'scuff', d });
  }
  if (age < 24) return paths;
  const growth = (age - 23) / 25;
  const length = 8 + growth * (31 + random() * 8);
  const opening = 0.7 + growth * 2.5;
  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = i / 10 * length;
    const centre = y - Math.sin(i / 10 * 2.4) * 2 + random() * 0.65;
    const gap = opening * (1 - i / 10);
    upper.push(`${point(x)},${point(centre - gap - random() * 0.5)}`);
    lower.unshift(`${point(x)},${point(centre + gap + random() * 0.5)}`);
  }
  paths.push({ kind: 'tear', d: `M ${upper.join(' L ')} L ${lower.join(' L ')} Z` });
  paths.push({ kind: 'lip', d: `M ${lower.join(' L ')}` });
  for (let i = 0; i < 17; i++) {
    const fraction = random();
    const x = fraction * length;
    const fy = y - Math.sin(fraction * 2.4) * 2 + opening * (1 - fraction);
    const dx = 1 + random() * 4;
    const dy = -1 - random() * 4;
    if (i > 4 + growth * 12) continue;
    const d = `M ${point(x)} ${point(fy)} q ${point(dx / 2)} ${point(dy * 0.2)} ${point(dx)} ${point(dy)}`;
    paths.push({ kind: 'fibre-shadow', d }, { kind: 'fibre', d });
  }
  return paths;
}
