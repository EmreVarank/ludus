import { test } from 'node:test';
import assert from 'node:assert/strict';
import { s, begin, options, resetSave, resolveTurn, gear, foes, newGame } from '../src/rules.ts';
import { playerOutfit, rivalOutfit, normalizeFeatures } from '../src/appearance.ts';
import * as T from 'three';
import { model, bodies } from './glb-fixture.mjs';
import { ink } from '../src/arena/athlete.js';
import { insignia } from '../src/arena/forge.js';
import { sleeveLength } from '../src/arena/features.js';

test('İki gövdede ekipman konturu korunur, kumaş boyası ayrı renklendirilen parçalara taşmaz', () => {
  const base = '#include <color_fragment>\n#include <opaque_fragment>';
  const reference = { fragmentShader: '#include <opaque_fragment>' };
  ink(reference);
  const contour = reference.fragmentShader;
  for (const look of [0, 1]) {
    for (const gear of [
      [0, 0, 0, 0, 0, 0],
      [2, 2, 3, 1, 1, 1],
      [2, 3, 2, 1, 1, 1],
    ]) {
      const actor = model(playerOutfit({ ...newGame(), look, gear }));
      try {
        const missing = [];
        const originals = new Set(actor.materials.values());
        let fabrics = 0,
          recolored = 0;
        actor.root.traverseVisible((mesh) => {
          if (!mesh.isMesh || !['Leather', 'Bronze', 'Steel', 'Vermilion'].includes(mesh.material.name))
            return;
          const shader = { fragmentShader: base };
          mesh.material.onBeforeCompile(shader);
          if (!originals.has(mesh.material)) {
            recolored++;
            assert.ok(shader.fragmentShader.includes('#include <color_fragment>'), mesh.name);
          } else if (mesh.material.name === 'Vermilion') {
            fabrics++;
            assert.match(shader.fragmentShader, /vColor\.rrr/, mesh.name);
          }
          if (!shader.fragmentShader.endsWith(contour)) missing.push(mesh.name);
        });
        assert.ok(fabrics > 0);
        if (gear[1]) assert.ok(recolored > 0);
        assert.deepEqual(missing, []);
      } finally {
        actor.release();
      }
    }
  }
});

test('Titus odak verir, yeni dövüşte önceden görülebilen hamle yoktur', () => {
  resetSave();
  s.bonds[2] = 3;
  begin();
  assert.equal(s.fight.focus, 4);
  assert.equal(s.fight.plan, undefined);
  assert.equal(s.fight.next, undefined);
  const menu = options();
  const fx = resolveTurn(2);
  assert.ok(foes[0][4].includes(fx.plan));
  assert.equal(s.fight.previous, fx.plan);
  assert.deepEqual(options(), menu);
});
test('Eski kayıtlı planlar menüye sızmaz, yalnız geçerli hamlede tüketilir', () => {
  resetSave();
  begin();
  const menu = options();
  Object.assign(s.fight, { plan: 'g', next: 'h' });
  assert.deepEqual(options(), menu);
  assert.equal(resolveTurn(3), undefined);
  assert.equal(resolveTurn(0).plan, 'g');
  assert.deepEqual(options(), menu);
  assert.equal(resolveTurn(2).plan, 'h');
  assert.equal(s.fight.plan, undefined);
  assert.equal(s.fight.next, undefined);
});
test('Görünüm seçimi ve gelişim puanları modelde birleşir', () => {
  const hero = newGame(),
    before = playerOutfit(hero);
  hero.features = normalizeFeatures({ tone: 4, tint: 3, height: 0, face: 2, beard: 2, build: 10 });
  hero.hair = 3;
  hero.stat[0] = hero.stat[1] = hero.stat[2] = 8;
  const after = playerOutfit(hero);
  assert.ok(after.height < before.height && after.build > before.build && after.waist > before.waist);
  assert.ok(after.agility > before.agility && after.muscle > before.muscle);
  assert.notEqual(after.hair, before.hair);
  assert.notEqual(after.skin, before.skin);
  assert.deepEqual([after.cut, after.face, after.beard], [3, 2, 2]);
  after.gear[2] = 1;
  assert.equal(hero.gear[2], 0);
});
test('Kayıtlı Cassius, Valeria, Marcus, Aelia ve Selene görünümleri korunur', () => {
  for (const [look, woman] of [false, true, false, true].entries()) {
    const hero = newGame();
    hero.look = look;
    hero.features = normalizeFeatures(undefined, look);
    assert.equal(playerOutfit(hero).woman, woman, `look ${look}`);
  }
  assert.equal(rivalOutfit(3).woman, true);
});
test('Kadın ve erkek gövdesi farklı, seçimler ortak GLB geometrisini bozmaz', () => {
  const source = bodies.map((b) => b.asset.scene.getObjectByName('Athlete').geometry);
  assert.notDeepEqual(source[0].attributes.position.array, source[1].attributes.position.array);
  const hero = newGame();
  const initial = model(playerOutfit(hero));
  for (const look of [0, 1, 2, 3]) {
    hero.look = look;
    hero.hair = look;
    hero.features = normalizeFeatures({ face: look, tone: [0, 2, 3, 4][look], beard: look % 3 }, look);
    const a = model(playerOutfit(hero));
    assert.notEqual(a.body.geometry, source[look % 2]);
    assert.notDeepEqual(a.body.geometry.attributes.color.array, initial.body.geometry.attributes.color.array);
    assert.equal(!!a.root.getObjectByName('Locks'), look !== 3);
    assert.ok(a.root.getObjectByName('Harness'));
    assert.equal(a.shield.visible, false);
    a.release();
  }
  initial.release();
});

test('Her yuvanın seçenekleri görünür parça veya geometri değiştirir', () => {
  const hero = newGame();
  for (const [slot, options] of gear.entries()) {
    const forms = new Set();
    for (const index of options.keys()) {
      hero.gear[slot] = index;
      const a = model(playerOutfit(hero));
      const signature = [];
      let tris = 0;
      a.root.traverseVisible((o) => {
        if (!o.isMesh) return;
        const p = o.geometry.attributes.position;
        tris += (o.geometry.index?.count ?? p.count) / 3;
        signature.push(o.name, p.count, Math.round(p.array.reduce((s, x) => s + Math.abs(x), 0) * 1000));
      });
      assert.ok(tris <= 30000);
      forms.add(signature.join(','));
      a.release();
    }
    assert.equal(forms.size, options.length, options[0][0]);
    hero.gear[slot] = 0;
  }
});

test('En ayrıntılı saç, sakal, aslan armaları ve alevli kılıçla üçgen bütçesi korunur', () => {
  for (const look of [0, 1])
    for (const hair of [0, 1, 2, 3]) {
      const hero = newGame();
      hero.look = look;
      hero.hair = hair;
      hero.gear = [4, 4, 0, 2, 2, 2];
      hero.features.beard = 2;
      const a = model(playerOutfit(hero));
      let tris = 0;
      a.root.traverseVisible((m) => {
        if (m.isMesh) tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      });
      assert.ok(tris <= 30000, String(tris));
      a.release();
    }
});

test('Kalkanın sapı iki gövdede de avucun içinde kalır, parmaklar her karede aynı kapanır', () => {
  for (const look of [0, 1])
    for (const guard of [1, 2]) {
      const actor = model(playerOutfit({ ...newGame(), look, gear: [0, 0, 0, 0, 0, guard] }));
      try {
        const at = (name) =>
          actor.shield.worldToLocal(actor.root.getObjectByName(name).getWorldPosition(new T.Vector3()));
        const finger = actor.root.getObjectByName('middle_02_l');
        const turns = [];
        for (const [clip, t] of [['Idle', 0], ['Block', 0.6], ['Heavy', 0.9], ['Idle', 0]]) {
          actor.pose(clip, t);
          turns.push(finger.quaternion.toArray().map((v) => v.toFixed(4)).join());
          // The bar runs along z. The knuckle lies on one side of it and the fingertip curls around the other.
          const knuckle = at('middle_01_l'),
            tip = at('middle_03_l');
          assert.ok(Math.hypot(knuckle.x, knuckle.y) > 0.024, 'sap parmak kökünün içinden geçiyor');
          assert.ok(Math.hypot(tip.x, tip.y) < 0.055, 'parmak sapı kavramıyor');
          assert.ok(Math.abs(knuckle.z) < 0.03, 'el sapın ortasında değil');
        }
        assert.equal(new Set(turns).size, 1);
      } finally {
        actor.release();
      }
    }
});

test('Yalnız zincir gömleğin altındaki tunik kolludur', () => {
  const sleeves = [0, 1, 2, 3, 4].map((armor) =>
    sleeveLength(playerOutfit({ ...newGame(), gear: [0, armor, 0, 0, 0, 0] })),
  );
  assert.deepEqual(
    sleeves.map((v) => v > 0),
    [false, false, true, false, false],
  );
});

test('Zırhtaki ve kalkandaki aslan başı dik durur ve dışarı bakar', () => {
  const badge = insignia(new T.Group(), '#f4c870', 0.1);
  const turned = (...v) =>
    new T.Vector3(...v)
      .applyQuaternion(badge.quaternion)
      .toArray()
      .map((n) => Math.round(n) + 0);
  // Modelled with the crown along y and the muzzle along x.
  assert.deepEqual(turned(0, 1, 0), [0, 0, 1]);
  assert.deepEqual(turned(1, 0, 0), [0, -1, 0]);
  const actor = model(playerOutfit({ ...newGame(), look: 0, gear: [0, 4, 0, 0, 0, 2] }));
  try {
    for (const part of [actor.chest, actor.shield]) {
      const lion = part.children.find((o) => o.material === badge.material);
      assert.ok(lion.quaternion.angleTo(badge.quaternion) < 1e-6);
    }
  } finally {
    actor.release();
    badge.geometry.dispose();
  }
});
