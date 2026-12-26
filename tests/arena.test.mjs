import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Line3, Raycaster, Vector3 } from 'three';
import { drills } from '../src/arena/motion.ts';
import { duel, bladePoint } from '../src/arena/choreography.js';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { model } from './glb-fixture.mjs';

test('Vuruşun iki ucunda iki kılıç da aynı bekleme hareketini sürdürür', () => {
  const pair = [model(playerOutfit(newGame()), 0), model(rivalOutfit(0), 1)];
  const stage = duel(pair);
  const clock = 1.24;
  stage.pose('quick', 0, clock);
  const rest = pair.map(actor => bladePoint(actor));
  for (const [move, { duration }] of Object.entries(drills)) {
    for (const flip of [false, true]) {
      for (const time of [0.001, duration - 0.001]) {
        stage.pose(move, time, clock, { flip });
        pair.forEach((actor, i) => assert.ok(bladePoint(actor).distanceTo(rest[i]) < 0.002, move + ' ' + time));
      }
    }
  }
  pair.forEach(actor => actor.release());
});

test('Kırılan gard ve boşa çıkan savuşturma iki yönde de darbe anını, tutuşu ve ayakları korur', () => {
  for (const shield of [0, 1]) {
    const pair = [0, 1].map((side) => {
      const hero = newGame();
      hero.look = side;
      hero.gear[5] = shield;
      return model(playerOutfit(hero), side);
    });
    const stage = duel(pair);
    for (const flip of [true, false]) {
      const attacker = pair[+flip],
        defender = pair[+!flip];
      const joint = (name) => defender.root.getObjectByName(name).getWorldPosition(new Vector3());
      const guardPoint = () => (shield ? joint('hand_l') : bladePoint(defender));
      const grip = attacker.blade.matrix.clone();
      for (const [move, guard, strike] of [
        ['heavy', 'broken', 'heavy'],
        ['quick', 'missed', 'quick'],
        ['quick', 'missed', 'pierce'],
      ]) {
        const event = drills[move].strikes[0];
        const at = (delta) => stage.pose(move, event.hit + delta, 0, { flip, guard, strike });
        at(-0.25);
        const raised = guardPoint();
        const feet = ['foot_l', 'foot_r'].map(joint);
        for (const delta of [-0.15, -0.05, 0, 0.11, 0.4]) {
          at(delta);
          for (const [i, foot] of ['foot_l', 'foot_r'].entries())
            assert.ok(feet[i].distanceTo(joint(foot)) < 0.005);
          assert.ok(grip.equals(attacker.blade.matrix));
          if (delta === 0) {
            assert.ok(bladePoint(attacker).distanceTo(stage.contacts.get(event)) < 0.012);
            if (guard === 'missed') assert.ok(guardPoint().y > raised.y + 0.035);
          }
          if (guard === 'broken' && delta === 0.11) assert.ok(guardPoint().y < raised.y - 0.15);
        }
      }
      const height = (strike) => {
        stage.pose('quick', 0.28, 0, { flip, strike, guard: 'none' });
        return bladePoint(attacker).y;
      };
      const high = height('quick');
      assert.ok(high - height('pierce') > 0.45);
      assert.equal(height('quick'), high);
    }
    pair.forEach((a) => a.release());
  }
});

test('Kalkansız dövüşçü kılıcını göğsünün önüne kaldırarak savunur', () => {
  for (const shield of [0, 1]) {
    const pair = [0, 1].map((side) => {
      const hero = newGame();
      hero.look = side;
      hero.gear[5] = shield;
      return model(playerOutfit(hero), side);
    });
    const stage = duel(pair);
    const cases = [
      ['quick', { flip: true, guard: 'held' }, 0, 0.48],
      ['quick', { flip: false, guard: 'held' }, 1, 0.48],
      ['parry', { guard: 'held' }, 0, 0.84],
      ['quick', { action: 'brace', guard: 'held' }, 0, 0.6],
      ['quick', { action: 'brace', guard: 'held' }, 1, 0.6],
      ['quick', { action: 'salve', guard: 'held' }, 1, 0.6],
    ];
    for (const [move, options, who, at] of cases) {
      const actor = pair[who],
        label = [shield, move, JSON.stringify(options), who].join(' ');
      const get = (n) => actor.root.getObjectByName(n).getWorldPosition(new Vector3());
      const feet = ['foot_l', 'foot_r'];
      stage.pose(move, 0, 0, options);
      const planted = feet.map(get),
        grip = actor.blade.matrix.clone();
      stage.pose(move, at, 0, options);
      const hilt = bladePoint(actor, 0),
        middle = bladePoint(actor, 0.4),
        tip = bladePoint(actor),
        chest = get('spine_03');
      const forward = -Math.sign(actor.root.position.x);
      const raised = tip.y - hilt.y > 0.45 && hilt.y > 0.7 * actor.style.height + 0.25;
      assert.equal(raised, !shield, label);
      if (shield) continue;
      assert.ok((middle.x - chest.x) * forward > 0.15, label);
      assert.ok(middle.y > chest.y, label);
      assert.ok(Math.abs(middle.z - chest.z) < 0.2, label + ' ' + (middle.z - chest.z));
      if (!options.action) feet.forEach((f, i) => assert.ok(get(f).distanceTo(planted[i]) < 0.12));
      assert.ok(grip.equals(actor.blade.matrix));
      // The guard comes up and goes down without a jump.
      let last;
      for (let t = 0; t <= drills[move].duration; t += 1 / 120) {
        stage.pose(move, t, 0, options);
        const hand = get('hand_r');
        if (last) assert.ok(hand.distanceTo(last) < 0.09, label + ' ' + t + ' ' + hand.distanceTo(last));
        last = hand;
      }
    }
    pair.forEach((a) => a.release());
  }
});

test('Merhem sırasında rakip gard alabilir, büyü gardı aşınca darbe alır', () => {
  const pair = [model(playerOutfit(newGame())), model(rivalOutfit(3), 1)];
  const stage = duel(pair);
  const hand = () => pair[1].root.getObjectByName('hand_l').getWorldPosition(new Vector3());
  stage.pose('quick', 0.66, 0, { action: 'salve', guard: 'none' });
  const rest = hand();
  stage.pose('quick', 0.66, 0, { action: 'salve', guard: 'held' });
  assert.ok(rest.distanceTo(hand()) > 0.12);
  stage.pose('quick', 0.47, 0, { action: 'moon', guard: 'missed' });
  assert.ok(rest.distanceTo(hand()) > 0.12);
  stage.pose('quick', 0.94, 0, { action: 'moon', guard: 'missed' });
  assert.ok(pair[1].expression.x > 0.9);
  assert.equal(stage.contacts.size, 0);
  pair.forEach((a) => a.release());
});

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
