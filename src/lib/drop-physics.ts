// A bounded surface-droplet model, not a fluid solver. SI forces; mm^3 volumes;
// pixel positions. Texture coefficients are art-directed, not measured papers.
export const PIXELS_PER_MM = 4.5;
export const FIXED_STEP = 1 / 120;
export const MIN_VOLUME = 0.025;
const WATER_DENSITY = 1e-6; // kg / mm^3
const GRAVITY = 9.81;
const SURFACE_TENSION = 0.072; // N / m, room-temperature water
const CAP_VOLUME = Math.PI * Math.tan(Math.PI / 6) * (3 + Math.tan(Math.PI / 6) ** 2) / 6;

export interface SurfaceDrop {
  id: number; x: number; y: number; vx: number; vy: number;
  volume: number; age: number; hold: number; absorbed: number;
  roughness: number; phase: number; merged: number;
}
export interface Surface { pinning: number; absorption: number; drag: number; }
export interface MergeEvent { kept: number; removed: number; x: number; y: number; volume: number; }
export interface TrailPoint { x: number; y: number; at: number; radius: number; }

export function paperSurface(material: string | undefined): Surface {
  if (material === 'newsprint') return { pinning: 0.23, absorption: 0.25, drag: 0.0056 };
  if (material === 'textured-paper') return { pinning: 0.31, absorption: 0.21, drag: 0.0062 };
  return { pinning: 0.19, absorption: 0.18, drag: 0.0048 };
}
export function volumeFromRadius(radius: number) { return CAP_VOLUME * (radius / PIXELS_PER_MM) ** 3; }
export function dropRadius(volume: number) { return PIXELS_PER_MM * Math.cbrt(Math.max(0, volume) / CAP_VOLUME); }
export function createSurfaceDrop(id: number, x: number, y: number, size: number, random: () => number): SurfaceDrop {
  return { id, x, y, vx: 0, vy: 0, volume: volumeFromRadius(size / 2), age: 0,
    hold: 2 + random() * 0.35, absorbed: 0, roughness: 0.8 + random() * 0.4,
    phase: random() * Math.PI * 2, merged: 0 };
}

export function dropForces(drop: SurfaceDrop, surface: Surface, wetness: number) {
  const radius = dropRadius(drop.volume) / PIXELS_PER_MM / 1000;
  const mass = drop.volume * WATER_DENSITY;
  const gravity = mass * GRAVITY * Math.sin(55 * Math.PI / 180);
  // Furmidge-style retention: width * surface tension * contact-angle hysteresis.
  const retention = 2 * radius * SURFACE_TENSION * surface.pinning * drop.roughness * (1 - 0.55 * wetness);
  const drag = surface.drag * Math.max(0.25, (radius / 0.0015) ** 1.2);
  return { mass, gravity, retention, drag };
}

export function advanceDrop(drop: SurfaceDrop, dt: number, surface: Surface, wetness: number) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  dt = Math.min(dt, FIXED_STEP);
  const oldAge = drop.age; drop.age += dt;
  const radiusMM = dropRadius(drop.volume) / PIXELS_PER_MM;
  // Integrate square-root capillary uptake after one second; motion adds a thin film.
  const uptake = Math.sqrt(Math.max(0, drop.age - 1)) - Math.sqrt(Math.max(0, oldAge - 1));
  const loss = Math.min(drop.volume, Math.PI * radiusMM ** 2 * surface.absorption * uptake
    * (1 - 0.65 * wetness) + Math.hypot(drop.vx, drop.vy) / PIXELS_PER_MM * dt * radiusMM * 0.004);
  drop.volume -= loss; drop.absorbed += loss;
  if (drop.volume <= MIN_VOLUME || drop.age < drop.hold) { drop.vx = drop.vy = 0; return; }
  const { mass, gravity, retention, drag } = dropForces(drop, surface, wetness);
  const moving = Math.hypot(drop.vx, drop.vy) > 0.3;
  const driving = Math.max(0, gravity - retention * (moving ? 0.76 : 1));
  const terminalY = driving / drag * 1000 * PIXELS_PER_MM;
  // Small fixed surface slopes, not frame-random noise or long-range attraction.
  const slope = Math.sin(drop.y / 63 + drop.phase) * 0.065 + Math.sin(drop.x / 91) * 0.025;
  const terminalX = terminalY * slope;
  const relaxation = Math.exp(-drag * dt / Math.max(mass, 1e-12));
  // Exact integration of linear drag avoids an unstable tiny inertial timestep.
  const inertia = mass / drag * (1 - relaxation);
  drop.x += terminalX * dt + (drop.vx - terminalX) * inertia;
  drop.y += terminalY * dt + (drop.vy - terminalY) * inertia;
  drop.vx = terminalX + (drop.vx - terminalX) * relaxation;
  drop.vy = terminalY + (drop.vy - terminalY) * relaxation;
}

export function touching(a: SurfaceDrop, b: SurfaceDrop) {
  return Math.hypot(a.x - b.x, (a.y - b.y) / 0.82) <= dropRadius(a.volume) + dropRadius(b.volume);
}
export function mergeDrops(a: SurfaceDrop, b: SurfaceDrop): MergeEvent {
  const av = a.volume, bv = b.volume, volume = av + bv;
  const mean = (x: number, y: number) => (x * av + y * bv) / volume;
  a.x = mean(a.x, b.x); a.y = mean(a.y, b.y);
  a.vx = mean(a.vx, b.vx); a.vy = mean(a.vy, b.vy);
  a.roughness = mean(a.roughness, b.roughness);
  a.phase = Math.atan2(mean(Math.sin(a.phase), Math.sin(b.phase)), mean(Math.cos(a.phase), Math.cos(b.phase)));
  // A fresh impact does not reset the older drop's completed rest period.
  const rest = Math.min(Math.max(0, a.hold - a.age), Math.max(0, b.hold - b.age));
  a.age = Math.max(a.age, b.age); a.hold = a.age + rest;
  a.volume = volume; a.absorbed += b.absorbed; a.merged += b.merged + 1;
  return { kept: a.id, removed: b.id, x: a.x, y: a.y, volume };
}

export function stepDrops(drops: SurfaceDrop[], dt: number, surface: Surface, wetness: number): MergeEvent[] {
  wetness = Math.max(0, Math.min(1, wetness));
  for (const drop of drops) advanceDrop(drop, dt, surface, wetness);
  const events: MergeEvent[] = [];
  // At most twelve drops: 66 pairs. Repeat after a merge to catch contact chains.
  let again = true;
  while (again) {
    again = false;
    outer: for (let i = 0; i < drops.length; i++) for (let j = i + 1; j < drops.length; j++) {
      if (drops[i].volume <= MIN_VOLUME || drops[j].volume <= MIN_VOLUME || !touching(drops[i], drops[j])) continue;
      events.push(mergeDrops(drops[i], drops[j])); drops.splice(j, 1); again = true; break outer;
    }
  }
  return events;
}
