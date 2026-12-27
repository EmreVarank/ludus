import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoist } from '../src/gate.ts';

test('Demir kapı kapalı başlar, çekişlerle kalkar ve tamamen açılır', () => {
  assert.equal(hoist(0), 0);
  assert.equal(hoist(1), 1);
  let last = 0;
  for (let i = 0; i <= 200; i++) {
    const y = hoist(i / 200);
    assert.ok(y >= last - 0.013 && y <= 1, String(i));
    assert.ok(Math.abs(y - last) < 0.04, String(i));
    last = y;
  }
  assert.ok(hoist(0.2) < 0.1);
});
