import assert from 'node:assert/strict';
import { makeDrop, dropPosition, dropFrame, dropKeyframes, markStrength } from '../src/lib/wet-drop-model.ts';
let seed = 91823;
const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
const kinds = new Set();
for (let i = 0; i < 2000; i++) {
  const plan = makeDrop(random, i % 2 ? 1440 : 320, 900, i % 40);
  kinds.add(plan.kind);
  assert(plan.hold >= 2 && plan.hold <= 2.35);
  assert.deepEqual(dropPosition(plan, 2), { x: 0, y: 0 });
  assert.equal(dropFrame(plan, 1.9).opacity, 0.95);
  assert.equal(dropFrame(plan, plan.duration).opacity, 0);
  const frames = dropKeyframes(plan);
  assert.equal(frames[0].offset, 0); assert.equal(frames.at(-1).offset, 1);
  for (let j = 1; j < frames.length; j++) assert(frames[j].offset > frames[j - 1].offset);
  let lastY = 0;
  for (let t = 0; t <= plan.duration; t += 0.1) {
    const p = dropPosition(plan, t);
    assert(Number.isFinite(p.x) && Number.isFinite(p.y));
    assert(p.y >= lastY); lastY = p.y;
  }
  if (plan.kind === 'absorb') assert.equal(lastY, 0); else assert(lastY > 80);
}
assert.equal(kinds.size, 2);
assert.equal(markStrength(0.99), 0); assert.equal(markStrength(1), 0);
assert(markStrength(1.1) > 0); assert.equal(markStrength(150), 0);
console.log('2,000 droplet plans passed: two-second rest, both outcomes, continuous downward paths, delayed absorption, bounded lifetime.');
