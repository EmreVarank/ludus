import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moods } from '../src/arena/mood.ts';
import { foes } from '../src/rules.ts';

test('Her rakibin kendine ait bir arena havası var', () => {
  assert.equal(moods.length, foes.length);
  assert.equal(new Set(moods.map((m) => m.rim)).size, foes.length);
  for (const { sky, dust, mote, drift } of moods) {
    // The stands stay visible through the haze.
    for (const c of [sky, dust]) {
      assert.match(c, /^#[0-9a-f]{8}$/);
      assert.ok(parseInt(c.slice(7), 16) < 210, c);
    }
    assert.match(mote, /^#[0-9a-f]{6}$/);
    assert.ok(drift >= 5);
  }
});
