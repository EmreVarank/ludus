import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drills, sample, blade, spacing } from '../src/arena/motion.ts';

for (const [name, drill] of Object.entries(drills)) {
  test('Arena · ' + name + ' · temas, denge ve başlangıç pozuna dönüş', () => {
    for (const side of [0, 1]) {
      for (let t = 0; t <= drill.duration; t += 1 / 120) {
        const p = sample(name, t, side, t);
        assert.ok(Object.values(p).every(Number.isFinite));
        assert.ok(p.lift >= 0 && p.plant >= 0 && p.plant <= 1);
      }
      assert.deepEqual(sample(name, drill.duration, side, 0), sample(name, -1, side, 0));
    }
    for (const e of drill.strikes) {
      const a = sample(name, e.hit, e.side, 1),
        b = sample(name, e.hit, 1 - e.side, 1);
      assert.ok(a.lift < 1e-6);
      if (e.kind === 'riposte') {
        assert.ok(b.shieldY < 0.95);
        continue;
      }
      assert.ok(Math.abs(a.handX + blade * Math.cos(a.pitch) + b.shieldX + 0.102 - spacing) < 0.001);
      assert.ok(Math.abs(a.handY + blade * Math.sin(a.pitch) - b.shieldY) < 0.001);
      assert.ok(Math.abs(a.handZ - b.shieldZ) < 0.001);
    }
  });
}
