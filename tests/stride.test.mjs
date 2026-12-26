import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { model } from './glb-fixture.mjs';
import { playerOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { resting, standing, walker } from '../src/gait.ts';
import { strider } from '../src/arena/stride.js';

function hero(look, change = {}, relaxed = false) {
  const outfit = { ...playerOutfit({ ...newGame(), look }), ...change };
  const actor = model(outfit);
  const rig = strider(actor, { relaxed });
  const w = walker({ stance: (relaxed ? resting : standing)(outfit.build) });
  w.place({ x: 0, z: 0 }, 0);
  const at = (name) => actor.root.getObjectByName(name).getWorldPosition(new Vector3());
  const paint = (t) => {
    actor.root.position.set(w.state.x, 0, w.state.z);
    actor.root.rotation.set(0, w.state.heading, 0);
    rig.pose(w.state, t);
    actor.root.updateMatrixWorld(true);
  };
  return { actor, rig, w, at, paint };
}
for (const [label, look, change, relaxed] of [
  ['Cassius', 0, {}],
  ['rahat Cassius', 0, {}, true],
  ['rahat Valeria', 1, {}, true],
  ['rahat, geniş ve kısa', 0, { build: 1.12, height: 0.94 }, true],
  ['Valeria', 1, {}],
  ['geniş ve kısa', 0, { build: 1.12, height: 0.94 }],
]) {
  test(label + ': basan çizmenin burnu yerde sabit kalır, taban zemine girmez', () => {
    const { actor, w, paint } = hero(look, change, relaxed);
    w.go([{ x: 0, z: 0 }, { x: 0.3, z: 3 }], { x: 3, z: 3 });
    // The front end of each sole, fixed to its foot bone.
    paint(0);
    const feet = ['foot_l', 'foot_r'].map((n) => actor.root.getObjectByName(n));
    const tips = feet.map((foot, k) => {
      const p = foot.getWorldPosition(new Vector3()),
        yaw = w.state.feet[k].yaw;
      return foot.worldToLocal(new Vector3(p.x + 0.205 * Math.sin(yaw), 0, p.z + 0.205 * Math.cos(yaw)));
    });
    let last,
      worst = 0;
    for (let i = 0, rest = 0; rest < 10 && i < 900; i++) {
      w.step(0.01);
      if (!w.state.active) rest++;
      paint(i / 100);
      const toes = tips.map((p, k) => feet[k].localToWorld(p.clone()));
      const now = { toes, feet: structuredClone(w.state.feet) };
      if (last)
        now.feet.forEach((foot, k) => {
          // The heel strike rolls the toe down first. After that it must hold.
          if (foot.planted && last.feet[k].planted && foot.pitch >= 0 && last.feet[k].pitch >= 0)
            worst = Math.max(worst, Math.hypot(toes[k].x - last.toes[k].x, toes[k].z - last.toes[k].z));
        });
      last = now;
      if (i % 12 === 0)
        for (const boot of ['Caliga_l', 'Caliga_r']) {
          const floor = new Box3().setFromObject(actor.root.getObjectByName(boot), true).min.y;
          assert.ok(floor > -0.012, boot + ' ' + floor + ' kare ' + i);
        }
    }
    assert.ok(!w.state.active);
    assert.ok(worst < 0.0015, 'kayma ' + worst);
    actor.release();
  });
}
test('Duruş ölçüleri Idle klibindeki ayaklarla aynıdır', () => {
  for (const look of [0, 1])
    for (const build of [0.94, 1, 1.12]) {
      const { actor, rig } = hero(look, { build });
      standing(build).forEach((s, i) => {
        const clip = rig.stance[i];
        assert.ok(Math.hypot(s.x - clip.x, s.z - clip.z) < 0.001);
        assert.ok(Math.abs(Math.sin(s.yaw - clip.yaw)) < 0.001);
      });
      actor.release();
    }
});
test('Dururken poz Idle klibinin aynısıdır ve geçişte sıçramaz', () => {
  const { actor, w, paint } = hero(0);
  const bones = [];
  actor.root.traverse((o) => o.isBone && bones.push(o));
  const read = () => bones.map((b) => b.getWorldPosition(new Vector3()));
  actor.pose('Idle', 0.7);
  paint(0.7);
  const mine = read();
  actor.pose('Idle', 0.7);
  read().forEach((p, i) => assert.ok(p.distanceTo(mine[i]) < 1e-6));
  w.go([{ x: 0, z: 0 }, { x: 0, z: 2 }]);
  let last = mine,
    still = 0;
  for (let i = 1; i < 500 && still < 20; i++) {
    w.step(0.01);
    paint(0.7 + i / 100);
    const now = read();
    now.forEach((p, k) => assert.ok(p.distanceTo(last[k]) < 0.075, bones[k].name + ' sıçradı ' + p.distanceTo(last[k]) + ' kare ' + i));
    last = now;
    if (!w.state.active) still++;
  }
  actor.release();
});
test('Kalça öndeki bacakla, omuz karşı yönde döner; kemik boyu değişmez', () => {
  for (const cruise of [1.55, 6]) {
    const { actor, w, at, paint } = hero(0);
    const length = () => at('thigh_l').distanceTo(at('calf_l')) + at('calf_l').distanceTo(at('foot_l'));
    paint(0);
    const leg = length();
    w.go([{ x: 0, z: 0 }, { x: 0, z: 12 }], null, { cruise });
    let hips = 0,
      chest = 0,
      n = 0;
    for (let i = 0; i < 1500 && w.state.active; i++) {
      w.step(0.01);
      paint(i / 100);
      if (w.state.speed < cruise * 0.98) continue;
      const lead = Math.sign(at('foot_l').z - at('foot_r').z);
      hips += lead * (at('thigh_l').z - at('thigh_r').z);
      chest += lead * (at('upperarm_l').z - at('upperarm_r').z);
      n++;
      assert.ok(Math.abs(length() - leg) < 0.002);
    }
    assert.ok(hips / n > 0.008, 'kalça ' + hips / n);
    assert.ok(chest / n < -0.008, 'omuz ' + chest / n);
    actor.release();
  }
});
for (const relaxed of [false, true]) test('Yürüyüş dövüş kliplerine iz bırakmaz' + (relaxed ? ' (rahat)' : ''), () => {
  const plain = model(playerOutfit({ ...newGame(), look: 0 }));
  const { actor, w, paint } = hero(0, {}, relaxed);
  w.go([{ x: 0, z: 0 }, { x: 0, z: 2 }]);
  for (let i = 0; i < 60; i++) w.step(0.02), paint(i / 50);
  w.finish();
  paint(0);
  for (const clip of ['Idle', 'Quick', 'Heavy', 'Block', 'Hit', 'Fall']) {
    for (const a of [plain, actor]) a.pose(clip, 0.4);
    const twins = [plain, actor].map((a) => {
      const list = [];
      a.root.traverse((o) => o.isBone && list.push(o));
      return list;
    });
    twins[0].forEach((b, i) => {
      assert.ok(b.quaternion.toArray().every((v, k) => Math.abs(v - twins[1][i].quaternion.toArray()[k]) < 1e-6), clip + b.name);
      assert.ok(b.position.distanceTo(twins[1][i].position) < 1e-6);
    });
  }
  plain.release();
  actor.release();
});
test('Tavernada kollar aşağıda bekler, geçişte ve beklerken sıçramaz', () => {
  for (const look of [0, 1]) {
    const { actor, w, at, paint } = hero(look, {}, true);
    const bones = [];
    actor.root.traverse((o) => o.isBone && bones.push(o));
    const read = () => bones.map((b) => b.getWorldPosition(new Vector3()));
    const rests = () => {
      for (const s of ['l', 'r']) {
        const hand = at('hand_' + s),
          shoulder = at('upperarm_' + s);
        assert.ok(hand.y < at('spine_01').y, 'el yukarıda ' + s);
        assert.ok(shoulder.y - hand.y > 0.4, 'kol bükük ' + s);
        const bend = (a, b, c) => at(b).sub(at(a)).angleTo(at(c).sub(at(b)));
        assert.ok(bend('thigh_' + s, 'calf_' + s, 'foot_' + s) < 0.55, 'diz bükük ' + s);
        const curl = bend('hand_' + s, 'middle_01_' + s, 'middle_02_' + s) + bend('middle_01_' + s, 'middle_02_' + s, 'middle_03_' + s);
        assert.ok(curl < 1.3, 'el yumruk ' + s + curl);
      }
      assert.ok(at('foot_l').distanceTo(at('foot_r')) < 0.34, 'ayaklar açık');
    };
    paint(0);
    rests();
    let last = read(),
      moved = 0;
    const first = last;
    for (let i = 1; i < 800; i++) {
      if (i === 300) w.go([{ x: 0, z: 0 }, { x: 0, z: 2 }], { x: 3, z: 2 });
      w.step(0.01);
      paint(i / 100);
      const now = read();
      const limit = w.state.active ? 0.075 : 0.002;
      now.forEach((p, k) => assert.ok(p.distanceTo(last[k]) < limit, bones[k].name + ' sıçradı ' + p.distanceTo(last[k]) + ' kare ' + i));
      if (i < 300) moved = Math.max(moved, ...now.map((p, k) => p.distanceTo(first[k])));
      last = now;
    }
    assert.ok(moved > 0.003 && moved < 0.05, 'nefes ' + moved);
    assert.ok(!w.state.active);
    rests();
    actor.release();
  }
});
test('Tavernada boş eller yürürken aşağıda, bilekler düz, kollar karşı bacakla sallanır', () => {
  for (const [look, build] of [[0, 1], [1, 1], [0, 1.12]]) {
    const { actor, w, paint } = hero(look, { build }, true);
    const at = (name) => actor.root.worldToLocal(actor.root.getObjectByName(name).getWorldPosition(new Vector3()));
    const seen = { l: [], r: [] };
    let along = 0;
    w.go([{ x: 0, z: 0 }, { x: 0, z: 6 }]);
    for (let i = 0; i < 420; i++) {
      w.step(0.01);
      paint(i / 100);
      const lead = at('foot_l').z - at('foot_r').z;
      for (const s of ['l', 'r']) {
        const elbow = at('lowerarm_' + s),
          hand = at('hand_' + s),
          fore = hand.clone().sub(elbow),
          knuckle = at('middle_01_' + s);
        const note = s + ' kare ' + i;
        assert.ok(fore.angleTo(knuckle.sub(hand)) < 0.4, 'bilek kırık ' + note);
        assert.ok(hand.y < at('pelvis').y, 'el havada ' + note + ' ' + hand.y);
        assert.ok(Math.abs(hand.x) < 0.31 && Math.abs(hand.x) > 0.17, 'el yanda ' + note + ' ' + hand.x);
        assert.ok(at('index_01_' + s).z > at('pinky_01_' + s).z, 'avuç dışarıda ' + note);
        if (w.state.swing > 0.98) seen[s].push(hand.z - at('upperarm_' + s).z);
      }
      if (w.state.swing > 0.98) along += lead * (at('hand_r').z - at('hand_l').z);
    }
    assert.ok(along > 0, 'kol aynı bacakla gidiyor');
    for (const s of ['l', 'r']) {
      const far = Math.max(...seen[s]) - Math.min(...seen[s]);
      assert.ok(far > 0.2 && far < 0.45, 'salınım ' + far);
    }
    const reach = (s) => Math.max(...seen[s]);
    assert.ok(Math.abs(reach('l') - reach('r')) < 0.04, 'iki kol farklı');
    actor.release();
  }
});
