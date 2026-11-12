import assert from 'node:assert/strict';
import { clampWear, edgeOrigin, edgePaths, MAX_WEAR, randomFrom, wearStage } from '../src/lib/paper-wear.ts';
import { handDrawnOval } from '../src/lib/pencil-geometry.ts';

assert.equal(clampWear(NaN), 0);
assert.equal(clampWear(-10), 0);
assert.equal(clampWear(10000), MAX_WEAR);
assert.equal(clampWear('24'), 0);
assert.equal(wearStage(0), 'Fresh sheet');
assert.equal(wearStage(24), 'Worn edges');
assert.deepEqual(edgePaths(3, 10), []);
assert(!edgePaths(23, 10).some((path) => path.kind === 'tear'));
assert(edgePaths(24, 10).some((path) => path.kind === 'tear'));
assert.deepEqual(edgePaths(40, 123), edgePaths(40, 123));
assert.notDeepEqual(edgePaths(40, 123), edgePaths(40, 124));
assert.deepEqual(edgePaths(100, 123), edgePaths(MAX_WEAR, 123));
const four = edgePaths(4, 123).filter((path) => path.kind === 'scuff');
const twelve = edgePaths(12, 123).filter((path) => path.kind === 'scuff');
assert.deepEqual(four, twelve.slice(0, four.length));
assert(edgeOrigin(123) >= 76 && edgeOrigin(123) <= 94);

const paths = new Set();
for (let seed = 0; seed < 500; seed++) {
  const oval = handDrawnOval(randomFrom(seed));
  assert(!oval.includes('NaN'));
  assert(!oval.endsWith('Z'));
  const numbers = oval.match(/-?\d+\.\d+/g).map(Number);
  numbers.forEach((number, index) => assert(number > 0 && number < (index % 2 ? 54 : 120)));
  paths.add(oval);
}
assert.equal(paths.size, 500);
console.log('Paper geometry checks passed: bounded wear, stable scuffs, staged tears, 500 unique open ovals.');
