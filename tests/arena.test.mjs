import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Line3, Raycaster, Vector3 } from 'three';
import { drills } from '../src/arena/motion.ts';
import { duel, bladePoint } from '../src/arena/choreography.js';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { model } from './glb-fixture.mjs';

for (const [name, seq] of Object.entries(drills)) {
  test('Arena · ' + name + ' · altı rakibe karşı iki yönde temas ve sabit tutuş', () => {
    for (let i = 0; i < 6; i++)
      for (const look of [0, 1, 2, 3]) {
        const hero = newGame();
        hero.look = look;
        hero.features.height = look % 2 ? 0 : 2;
        hero.features.build = look % 2 ? 3 : 0;
        if (look > 1) hero.gear = [4, 4, 2, 2, 2, 2];
        const actors = [model(playerOutfit(hero)), model(rivalOutfit(i), 1)];
        const d = duel(actors);
        const grips = actors.map((a) => a.blade.matrix.clone());
        for (const flip of [false, true])
          for (const exposed of name === 'parry' ? [false] : [true, false]) {
            for (const e of seq.strikes) {
              const id = e.side ^ Number(flip);
              const attack = actors[id],
                defend = actors[1 - id];
              d.pose(name, e.hit - 0.031, 0, { flip, exposed });
              d.pose(name, e.hit, 0, { flip, exposed });
              const mark = d.contacts.get(e);
              const blade = new Line3(bladePoint(attack, 0.13), bladePoint(attack));
              const guard = !exposed && e.kind !== 'riposte';
              const point = guard ? blade.closestPointToPoint(mark, true, new Vector3()) : blade.end;
              assert.ok(
                mark.distanceTo(point) < 0.012,
                [name, i, look, flip, exposed, mark.distanceTo(point)].join(' '),
              );
              if (guard && defend.shield.visible) {
                const ray = new Raycaster(
                  blade.start,
                  blade.delta(new Vector3()).normalize(),
                  0,
                  blade.distance(),
                );
                assert.ok(
                  ray.intersectObject(defend.shield, true).some((h) => h.point.distanceTo(mark) < 0.005),
                );
              }
              if (guard && !defend.shield.visible)
                assert.ok(mark.distanceTo(bladePoint(defend, 0.56)) < 0.001);
              assert.ok(attack.blade.matrix.equals(grips[id]));
              attack.root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
            }
            d.pose(name, seq.duration, 0, { flip, exposed });
          }
        actors.forEach((a) => a.release());
      }
  });
}
test('Yürüyüş döngüsü iki bedende de kesintisiz ve ayaklar dönüşümlü yükseliyor', () => {
  for (const look of [0, 1]) {
    const a = model(playerOutfit({ ...newGame(), look }));
    const step = (t) => {
      a.pose('Walk', t);
      return ['foot_l', 'foot_r'].map((n) => a.root.getObjectByName(n).getWorldPosition(new Vector3()));
    };
    const start = step(0),
      end = step(1);
    for (let i = 0; i < 2; i++) assert.ok(start[i].distanceTo(end[i]) < 0.001);
    const left = step(0.25),
      right = step(0.75);
    assert.ok(left[1].y - left[0].y > 0.07 && right[0].y - right[1].y > 0.07);
    a.release();
  }
});
