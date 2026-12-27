import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { model, bodies } from './glb-fixture.mjs';
import { burnish } from '../src/arena/burnish.js';
import { playerOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';

const bronzeOf = (node) => {
  let found;
  node.traverse((o) => o.isMesh && o.material.name === 'Bronze' && (found = o));
  return found;
};
const wearing = (helm, look = 0, face = 0) => {
  const hero = newGame();
  hero.look = look;
  hero.features.face = face;
  hero.gear = [0, 0, helm, 0, 0, 0];
  // Rivals still wear the open helmet of the shipped model.
  return model({ ...playerOutfit(hero), rival: 0 });
};

test('Miğferin yumuşak ışığı yüzey eklemez, ortak modeli değiştirmez', () => {
  for (const { asset } of bodies) {
    const source = bronzeOf(asset.scene.getObjectByName('Galea')).geometry;
    const before = source.attributes.normal.array.slice();
    const soft = burnish(source);
    assert.equal(burnish(source), soft);
    assert.equal(soft.index.count, source.index.count);
    assert.deepEqual(soft.attributes.position.array, source.attributes.position.array);
    assert.deepEqual(source.attributes.normal.array, before);
    const n = soft.attributes.normal;
    for (let i = 0; i < n.count; i++)
      assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-4);
  }
});
test('Sığ birleşim yumuşar, dik kenar ve boya sınırı keskin kalır', () => {
  // Two square panels that share an edge, folded by `turn`.
  const fold = (turn, paint = 1) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const g = new T.BufferGeometry();
    const put = (name, list) => g.setAttribute(name, new T.Float32BufferAttribute(list, 3));
    put('position', [-1, 0, 0, 0, 0, 0, 0, 1, 0, -1, 1, 0, 0, 0, 0, c, 0, -s, c, 1, -s, 0, 1, 0]);
    put('normal', [...Array(4).fill([0, 0, 1]), ...Array(4).fill([s, 0, c])].flat());
    put('color', [...Array(12).fill(1), ...Array(12).fill(paint)]);
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const n = burnish(g).attributes.normal;
    return new T.Vector3().fromBufferAttribute(n, 1).dot(new T.Vector3().fromBufferAttribute(n, 4));
  };
  assert.ok(fold(0.3) > 0.9999);
  assert.ok(Math.abs(fold(1.4) - Math.cos(1.4)) < 1e-5);
  assert.ok(Math.abs(fold(0.3, 0.5) - Math.cos(0.3)) < 1e-5);
});
test('Hiçbir yüzde kafa derisi miğferin tepesinden çıkmaz', () => {
  for (const look of [0, 1])
    for (const face of [0, 1, 2, 3])
      for (const helm of [1, 2, 3]) {
        const a = wearing(helm, look, face);
        a.pose('Idle', 0);
        const bowl = bronzeOf(a.helmet),
          world = a.helmet.matrixWorld,
          inside = world.clone().invert(),
          // Off the centre line, where a ray could slip through the seam between two panels.
          centre = new T.Vector3(0.001, 0.0007, 0.02).applyMatrix4(world),
          v = new T.Vector3(),
          ray = new T.Raycaster();
        let seen = 0;
        for (let i = 0; i < a.body.geometry.attributes.position.count; i++) {
          a.body.getVertexPosition(i, v).applyMatrix4(a.body.matrixWorld);
          const local = v.clone().applyMatrix4(inside);
          if (local.z < 0.03 || Math.hypot(local.x, local.y) > 0.2) continue;
          seen++;
          const reach = v.distanceTo(centre);
          ray.set(centre, v.sub(centre).normalize());
          const wall = ray.intersectObject(bowl, false).at(-1);
          // The very tip of the bowl is open, 4 mm wide. Below it only the height counts.
          const tip = Math.hypot(local.x, local.y) < 0.005 && local.z < 0.11;
          assert.ok(wall ? wall.distance > reach : tip, `yüz ${look}/${face} miğfer ${helm}`);
        }
        assert.ok(seen > 20);
        a.release();
      }
});
