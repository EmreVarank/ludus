import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Raycaster, Vector3 } from 'three';
import { athlete, blockedTime } from '../src/arena/athlete.js';
import { drills } from '../src/arena/motion.ts';

import { bodies } from './glb-fixture.mjs';
function jpegSize(data) {
  let at = 2;
  while (data[at + 1] < 0xc0 || data[at + 1] > 0xc2) at += 2 + data.readUInt16BE(at + 2);
  return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)];
}
for (const [i, { file, doc, end, asset }] of bodies.entries()) {
  const label = i ? 'Valeria · ' : 'Cassius · ';
  test(label + 'Prototip tek iskeletli gövde, gömülü 1024 doku ve ekipmanla bütçeye sığar', () => {
    assert.equal(file.readUInt32LE(8), file.length);
    assert.ok(file.length < 3_000_000);
    assert.equal(doc.skins.length, 1);
    assert.equal(doc.nodes.filter((n) => n.skin === 0).length, 1);
    const tris = doc.meshes
      .flatMap((m) => m.primitives)
      .reduce((sum, p) => sum + doc.accessors[p.indices].count / 3, 0);
    assert.ok(tris <= 30_000);
    const bytes = (image) => file.subarray(end + 8 + doc.bufferViews[image.bufferView].byteOffset);
    const png = bytes(doc.images[0]);
    assert.equal(png.readUInt32BE(16), 1024);
    assert.equal(png.readUInt32BE(20), 1024);
    const [skin, ...gear] = doc.materials;
    assert.ok(gear.every((m) => m.pbrMetallicRoughness.baseColorTexture.index === 0));
    // Cassius has a painted skin and its relief. Valeria still shares the common texture.
    assert.equal(doc.images.length, i ? 1 : 3);
    assert.equal(skin.pbrMetallicRoughness.baseColorTexture.index, i ? 0 : 1);
    assert.equal(skin.normalTexture?.index, i ? undefined : 2);
    for (const image of doc.images.slice(1)) assert.deepEqual(jpegSize(bytes(image)), [1024, 1024]);
  });

  const left = athlete(asset, 0),
    right = athlete(asset, 1);

  test(label + 'Sekiz klip ve dört ekipman bağlantısı animasyon boyunca korunur', () => {
    assert.deepEqual(
      asset.animations.map((a) => a.name),
      ['Idle', 'Quick', 'Heavy', 'Block', 'Hit', 'Fall', 'Walk', 'Display'],
    );
    const sockets = { Gladius: 'hand_r', Clipeus: 'hand_l', Galea: 'head', Lorica: 'spine_03' };
    for (const [name, bone] of Object.entries(sockets)) {
      const item = left.root.getObjectByName(name);
      assert.equal(item.parent.name, bone);
      const bind = item.matrix.clone();
      for (const a of asset.animations) {
        left.pose(a.name, a.duration / 2);
        assert.ok(item.matrix.equals(bind));
      }
    }
  });

  test(label + 'Ayaklar sabit, botlar düşüş boyunca kumun üzerinde', () => {
    const feet = ['foot_l', 'foot_r'].map((n) => left.root.getObjectByName(n));

    const boots = ['Caliga_l', 'Caliga_r'].map((n) => left.root.getObjectByName(n));
    for (const clip of asset.animations) {
      if (clip.name === 'Walk') continue;
      left.pose(clip.name, 0);
      const anchors = feet.map((b) => b.getWorldPosition(new Vector3()));
      const steps = 600;
      for (let i = 0; i <= steps; i++) {
        left.pose(clip.name, (clip.duration * i) / steps);
        for (const [j, foot] of feet.entries()) {
          const p = foot.getWorldPosition(new Vector3());
          const q = anchors[j];
          assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.002, clip.name + ' kayma ' + i);
          const floor = new Box3().setFromObject(boots[j], true).min.y;
          assert.ok(Math.abs(floor) < 0.006, clip.name + ' taban ' + floor);
        }
      }
    }
  });

  test(label + 'Saldırıda kılıcın ucu zırha, savuşturmada kılıcın ağzı kalkana değer', () => {
    for (const [name, move] of Object.entries(drills)) {
      for (const event of move.strikes) {
        const [attacker, defender] = event.side ? [right, left] : [left, right];
        const block = name === 'parry' && event.side === 1;
        const time = block ? blockedTime(event.hit) : event.kind === 'riposte' ? event.hit - 1.09 : event.hit;
        attacker.pose(event.kind === 'cut' ? 'Heavy' : 'Quick', time);
        defender.pose(block ? 'Block' : 'Idle', block ? event.hit - 0.44 : 0);
        const target = defender.root.getObjectByName(block ? 'Clipeus' : 'Lorica');
        const origin = attacker.blade.getWorldPosition(new Vector3());
        const tip = attacker.blade.localToWorld(new Vector3(0, 0, 0.771));
        const ray = new Raycaster(origin, tip.clone().sub(origin).normalize(), 0.13, 0.771);
        const [hit] = ray.intersectObject(target, true);
        assert.ok(hit, name + ' temas yok');
        if (!block) assert.ok(hit.point.distanceTo(tip) < 0.012);
        assert.ok(hit.point.distanceTo(attacker.contact(target)) < 0.0001);
      }
    }
  });
}
