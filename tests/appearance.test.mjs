import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Color, Raycaster, Scene, Vector3 } from 'three';
import { s, begin, options, resetSave, resolveTurn, gear, foes, newGame } from '../src/rules.ts';
import { playerOutfit, rivalOutfit, normalizeFeatures } from '../src/appearance.ts';
import { fighter } from '../src/arena/fighter.js';
import { projectToShell } from '../src/arena/forge.js';
import { sample, blade, gripHeight } from '../src/arena/motion.ts';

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
test('Giysi kayışları gövdenin ön ve arka yüzeyine dışarıdan oturur', () => {
  const rows = [
    [0.1, 0.1, 0.2],
    [0.5, 0.2, 0.4],
  ];
  const surface = 0.15 * Math.sqrt(1 - (0.2 / 0.3) ** 2);
  const front = projectToShell([0.01, 0.3, 0.2], rows, 0.036);
  const back = projectToShell([-0.01, 0.3, 0.2], rows, 0.036);
  assert.ok(front[0] >= surface + 0.035);
  assert.ok(back[0] <= -surface - 0.035);
});
test('Zırhsız ve hafif zırhlı gladyatörler kayışların altında tunik giyer', () => {
  const styles = [playerOutfit(newGame()), ...foes.map((_, i) => rivalOutfit(i))].filter(
    (style) => style.gear[1] < 2,
  );
  assert.ok(styles.length >= 3);
  for (const style of styles) {
    const chest = fighter(new Scene(), 0, 0, style).kit.chest,
      cloth = new Color(style.dye),
      colors = chest.geometry.attributes.color;
    let vertices = 0;
    for (let i = 0; i < colors.count; i++)
      if (
        Math.abs(colors.getX(i) - cloth.r) < 1e-4 &&
        Math.abs(colors.getY(i) - cloth.g) < 1e-4 &&
        Math.abs(colors.getZ(i) - cloth.b) < 1e-4
      )
        vertices++;
    assert.ok(vertices > 100, 'göğüs tuniği model geometrisinde görünür olmalı');
  }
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
test('Önden bakıldığında tokalar ve aslanın yüzü giysinin arkasında kalmaz', () => {
  // Check the first visible triangle in chest-local space, independent of the idle pose.
  for (const build of [0, 3]) {
    const hero = newGame();
    hero.features.build = build;
    for (const armor of [0, 1, 4]) {
      hero.gear[1] = armor;
      const chest = fighter(new Scene(), 0, 0, playerOutfit(hero)).kit.chest;
      chest.matrixWorld.identity();
      const visible = (y, z) => {
        const ray = new Raycaster(new Vector3(1, y, z), new Vector3(-1, 0, 0));
        const [hit] = ray.intersectObject(chest, false);
        assert.ok(hit, `Gövde ${build}, zırh ${armor}, y=${y}, z=${z}`);
        return new Color().fromBufferAttribute(chest.geometry.attributes.color, hit.face.a).getHexString();
      };
      if (armor === 4) {
        for (const side of [-1, 1]) assert.equal(visible(0.407, side * 0.03), '331410', 'göz');
        assert.equal(visible(0.378, 0), '342e31', 'burun');
      } else {
        for (const side of [-1, 1]) assert.equal(visible(0.385, side * 0.087), 'd3a052', 'perçin');
        assert.equal(visible(0.315, 0), 'f4c870', 'toka');
      }
    }
  }
});
test('Altı yuvada her eşyanın kendi model geometrisi var', () => {
  for (const [index, items] of gear.entries()) {
    const forms = new Set();
    for (const i of items.keys()) {
      const hero = newGame();
      hero.gear[index] = i;
      const actor = fighter(new Scene(), 0, 0, playerOutfit(hero));
      const part = [
        actor.kit.sword,
        actor.kit.chest,
        actor.helm,
        actor.arms[0].lower,
        actor.legs[0].lower,
        actor.kit.shield,
      ][index];
      const signature = [];
      const meshes = index === 1 ? [part, actor.arms[0].upper] : [part];
      for (const mesh of meshes)
        mesh.traverse((m) => {
          if (!m.geometry) return;
          const pos = m.geometry.attributes.position;
          signature.push(
            pos.count,
            pos.array.reduce((sum, v) => sum + Math.abs(v), 0),
          );
        });
      forms.add(signature.join(','));
    }
    assert.equal(forms.size, items.length, items[0][0] + ' yuvası');
  }
});
test('Altı ayrı rakipte ve iki uç boyda ağır darbenin ucu hedefe değer', () => {
  const styles = foes.map((_, i) => rivalOutfit(i));
  assert.equal(new Set(styles.map((r) => r.gear.join())).size, 6);
  for (const height of [0, 2]) {
    const hero = newGame();
    hero.features.height = height;
    styles.push(playerOutfit(hero));
  }
  for (const style of styles) {
    const actor = fighter(new Scene(), 0, 0, style);
    for (const time of [0.52, 0.71, 0.88, 1.08]) {
      const p = sample('heavy', time, 0, 0, true);
      actor(p, 1);
      actor.root.updateMatrixWorld();
      actor.root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
      const point = actor.kit.sword.localToWorld(new Vector3(0, blade, 0));
      assert.ok(Math.abs(point.x - p.handX - blade * Math.cos(p.pitch)) < 1e-6);
      assert.ok(Math.abs(point.y - gripHeight(p, style.height) - blade * Math.sin(p.pitch)) < 1e-6);
      if (time === 0.88) assert.equal(gripHeight(p, style.height), p.handY);
    }
  }
});
