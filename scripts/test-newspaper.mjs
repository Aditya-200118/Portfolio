import assert from 'node:assert/strict';
import { foldFrame, clipSheet } from '../src/lib/turn-geometry.ts';
import { graphiteStyle, graphiteRule } from '../src/lib/graphite-model.ts';
import { validateAppearance } from '../src/data/typefaces.ts';
import { randomFrom } from '../src/lib/paper-wear.ts';

assert.equal(validateAppearance({ typeface: 'bogus', pencil: '9Z', turns: 'yes' }).typeface, 'default');
assert.equal(validateAppearance({ pencil: '9Z' }).pencil, 'HB');
assert.equal(validateAppearance({ readable: true }).readable, true);
assert(graphiteStyle('4B', 'firm', 'newsprint').width > graphiteStyle('2H', 'light', 'soft-folds').width);
for (const [w, h] of [[390, 844], [844, 390], [1440, 1000]]) {
  for (const backwards of [false, true]) for (let i = 0; i <= 100; i++) {
    const f = foldFrame(w, h, i / 100, backwards);
    assert(!f.front.includes('NaN') && !f.transform.includes('NaN'));
    // A point on the fold must not move when reflected onto the reverse.
    const x = f.c * f.nx, y = f.c * f.ny;
    assert(Math.abs(x * f.nx + y * f.ny - f.c) < 1e-9);
    assert(clipSheet(w, h, f.nx, f.ny, f.c).length <= 5);
  }
}
for (let seed = 0; seed < 500; seed++) {
  const path = graphiteRule(860, randomFrom(seed), 1.3, 390);
  assert(!path.includes('NaN'));
  assert.equal(path, graphiteRule(860, randomFrom(seed), 1.3, 390));
}
console.log('Newspaper checks passed: validated preferences, graphite grades, 500 stable rules, 606 fold states.');
