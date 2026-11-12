import assert from 'node:assert/strict';
import { createSurfaceDrop, volumeFromRadius, dropRadius, mergeDrops, touching, stepDrops, paperSurface, FIXED_STEP } from '../src/lib/drop-physics.ts';
const close = (a, b, tolerance = 1e-8) => assert(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const make = (id, x = 100, y = 100, size = 18) => createSurfaceDrop(id, x, y, size, () => 0.5);

for (let radius = 0.1; radius < 50; radius += 0.13) close(dropRadius(volumeFromRadius(radius)), radius);
const a = make(1), b = make(2, 110, 102, 24);
a.vx = 7; a.vy = 20; b.vx = -2; b.vy = 10;
const total = a.volume + b.volume, px = a.vx * a.volume + b.vx * b.volume, py = a.vy * a.volume + b.vy * b.volume;
mergeDrops(a, b); close(a.volume, total); close(a.vx * total, px); close(a.vy * total, py);
assert(dropRadius(a.volume) > 12 && dropRadius(a.volume) < 21);
assert(!touching(make(1), make(2, 150)));
const separated = [make(1), make(2, 150)];
assert.equal(stepDrops(separated, FIXED_STEP, paperSurface('soft-folds'), 0).length, 0);

const chain = [make(1, 100), make(2, 111), make(3, 121)];
const chainVolume = chain.reduce((n, d) => n + d.volume, 0);
assert.equal(stepDrops(chain, FIXED_STEP, paperSurface('soft-folds'), 0).length, 2);
assert.equal(chain.length, 1); close(chain[0].volume, chainVolume);
const small = make(1, 100, 100, 8), big = make(2, 200, 100, 24);
for (let i = 0; i < 120 * 5; i++) stepDrops([small, big], FIXED_STEP, { ...paperSurface('soft-folds'), absorption: 0 }, 0);
close(small.y, 100); assert(big.y > 200); assert(big.vy > small.vy);

// Deterministic two-drop preview: parallel drops meet on converging local slopes.
const left = make(1, 87.5, 210, 24), right = make(2, 112.5, 210, 24);
left.phase = Math.PI / 2 - 210 / 63; right.phase = -Math.PI / 2 - 210 / 63;
left.hold = right.hold = 2;
const pair = [left, right], pairVolume = left.volume + right.volume;
let mergedAt = -1;
for (let i = 0; i < 120 * 10; i++) {
  if (i < 120) { close(left.volume + right.volume, pairVolume); }
  const events = stepDrops(pair, FIXED_STEP, paperSurface('soft-folds'), 0);
  if (events.length) mergedAt = i / 120;
  if (i < 239) { close(left.y, 210); close(right.y, 210); }
  close(pair.reduce((n, d) => n + d.volume + d.absorbed, 0), pairVolume);
}
assert(mergedAt > 2 && mergedAt < 4); assert.equal(pair.length, 1);

// Same physical clock at different render frequencies. No frame-rate speed gain.
function run(hz) {
  const d = make(1, 100, 100, 24); let remainder = 0;
  for (let i = 0; i < hz * 8; i++) {
    remainder += 1 / hz;
    while (remainder + 1e-12 >= FIXED_STEP) {
      stepDrops([d], FIXED_STEP, paperSurface('soft-folds'), 0.15); remainder -= FIXED_STEP;
    }
  }
  return d;
}
for (const hz of [30, 60, 120, 144]) { close(run(hz).y, run(60).y); close(run(hz).volume, run(60).volume); }

for (const material of ['soft-folds', 'newsprint', 'textured-paper']) {
  const d = make(1, 100, 100, 10), initial = d.volume;
  for (let i = 0; i < 120 * 120; i++) {
    stepDrops([d], FIXED_STEP, paperSurface(material), 0);
    assert(Number.isFinite(d.x) && Number.isFinite(d.y) && d.volume >= 0);
    close(d.volume + d.absorbed, initial);
  }
  assert(d.volume < 0.025);
}
console.log('Droplet physics passed: conserved volume/momentum, contact-only chain mergers, size-dependent pinning/flow, 2s rest, delayed uptake, 30/60/120/144Hz agreement, three materials.');
