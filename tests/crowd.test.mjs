import { test } from 'node:test';
import assert from 'node:assert/strict';
import { street } from '../src/city/life.ts';

test('Halk kötüden kaçınca kalabalık azalır, kalanların adımı değişmez', () => {
  for (const night of [false, true]) {
    const all = street(20, night, 120, false, 1.4),
      few = street(20, night, 120, false, 1.4, true);
    assert.ok(few.length < all.length);
    assert.deepEqual(few[0], all[0]);
  }
});
