export interface DropPlan {
  x: number; y: number; size: number; width: number; height: number;
  kind: 'roll' | 'absorb'; hold: number; duration: number;
  distance: number; drift: number; wander: number; phase: number;
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const SOAK_DELAY = 1;
export const MARK_LIFETIME = 150;
export const MAX_DROPS = 12;
export const MAX_MARKS = 48;

export function makeDrop(random: () => number, width: number, height: number, rate: number): DropPlan {
  const margin = Math.max(16, (width - 920) / 2);
  const outsideReading = width > 1100 && random() < 0.72;
  const x = outsideReading
    ? (random() < 0.5 ? 16 + random() * Math.max(1, margin - 32) : width - 16 - random() * Math.max(1, margin - 32))
    : 20 + random() * Math.max(1, width - 40);
  const y = 32 + random() * Math.max(1, height * 0.76 - 64);
  const kind = random() < 0.46 ? 'roll' : 'absorb';
  return {
    x, y, width, height, kind, hold: 2 + random() * 0.35,
    size: 9 + random() * Math.min(12, 6 + rate * 0.4),
    duration: kind === 'roll' ? 10 + random() * 6 : 7 + random() * 5,
    distance: Math.min(height - y + 30, 95 + random() * height * 0.42),
    drift: (random() - 0.5) * Math.min(42, width * 0.07),
    wander: 2 + random() * 5, phase: random() * Math.PI * 2,
  };
}

export function dropPosition(plan: DropPlan, age: number) {
  if (plan.kind === 'absorb' || age <= plan.hold) return { x: 0, y: 0 };
  const progress = Math.pow(clamp((age - plan.hold) / (plan.duration - plan.hold)), 1.6);
  return {
    x: plan.drift * progress + Math.sin(progress * Math.PI * 2 + plan.phase) * plan.wander * Math.sin(progress * Math.PI),
    y: plan.distance * progress,
  };
}

export function dropFrame(plan: DropPlan, age: number) {
  const { x, y } = dropPosition(plan, age);
  const afterRest = clamp((age - plan.hold) / (plan.duration - plan.hold));
  const arrival = clamp(age / 0.18);
  const opacity = plan.kind === 'roll' ? 0.95 * (1 - clamp((afterRest - 0.82) / 0.18)) : 0.95 * (1 - afterRest);
  const scale = plan.kind === 'roll' ? 0.82 + arrival * 0.18 : 0.82 + arrival * 0.18 - afterRest * 0.32;
  return { transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(3)}, ${(scale * (plan.kind === 'roll' ? 1 + Math.sin(afterRest * Math.PI) * 0.12 : 1)).toFixed(3)})`, opacity: opacity * (0.65 + arrival * 0.35) };
}

export function dropKeyframes(plan: DropPlan): Keyframe[] {
  const times = [0, 0.18, plan.hold, ...Array.from({ length: 36 }, (_, i) => plan.hold + (plan.duration - plan.hold) * (i + 1) / 36)];
  times[times.length - 1] = plan.duration;
  return times.map(age => ({ ...dropFrame(plan, age), offset: age / plan.duration }));
}

export function markStrength(age: number) {
  return clamp((age - SOAK_DELAY) / 4) * (1 - clamp((age - 75) / (MARK_LIFETIME - 75)));
}
