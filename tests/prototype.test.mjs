import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { athlete, blockedTime } from '../src/arena/athlete.js';
import { drills } from '../src/arena/motion.ts';

const file = readFileSync(new URL('../arena/cassius.glb', import.meta.url));
const end = 20 + file.readUInt32LE(12);
const doc = JSON.parse(file.subarray(20, end));
const image = doc.bufferViews[doc.images[0].bufferView];
const offset = end + 8 + image.byteOffset;

test('Prototip tek iskeletli gövde, gömülü 1024 doku ve ekipmanla bütçeye sığar', () => {
  assert.equal(file.readUInt32LE(8), file.length);
  assert.ok(file.length < 3_000_000);
  assert.equal(doc.skins.length, 1);
  assert.equal(doc.nodes.filter(n => n.skin === 0).length, 1);
  const tris = doc.meshes.flatMap(m => m.primitives)
    .reduce((sum, p) => sum + doc.accessors[p.indices].count / 3, 0);
  assert.ok(tris <= 30_000);
  assert.equal(doc.images.length, 1);
  assert.equal(file.readUInt32BE(offset + 16), 1024);
  assert.equal(file.readUInt32BE(offset + 20), 1024);
  assert.ok(doc.materials.every(m => m.pbrMetallicRoughness.baseColorTexture.index === 0));
});

// Node has no image decoder. Only remove texture references in the in-memory test copy.
const data = structuredClone(doc);
for (const m of data.materials) delete m.pbrMetallicRoughness.baseColorTexture;
file.fill(32, 20, end);
Buffer.from(JSON.stringify(data)).copy(file, 20);
const asset = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), '');
const left = athlete(asset, 0), right = athlete(asset, 1);

test('Altı klip ve dört ekipman bağlantısı animasyon boyunca korunur', () => {
  assert.deepEqual(asset.animations.map(a => a.name), ['Idle','Quick','Heavy','Block','Hit','Fall']);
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

test('Ayaklar sabit, botlar düşüş boyunca kumun üzerinde', () => {
  left.pose('Idle', 0);
  const feet = ['foot_l','foot_r'].map(n => left.root.getObjectByName(n));
  const anchors = feet.map(b => b.getWorldPosition(new Vector3()));
  const boots = ['Caliga_l','Caliga_r'].map(n => left.root.getObjectByName(n));
  for (const clip of asset.animations) {
    const steps = 600;
    for (let i = 0; i <= steps; i++) {
      left.pose(clip.name, clip.duration * i / steps);
      for (const [j, foot] of feet.entries()) {
        const p = foot.getWorldPosition(new Vector3());
        const q = anchors[j];
        assert.ok(Math.hypot(p.x-q.x,p.z-q.z) < .002, clip.name + ' kayma ' + i);
        const floor = new Box3().setFromObject(boots[j], true).min.y;
        assert.ok(Math.abs(floor) < .006, clip.name + ' taban ' + floor);
      }
    }
  }
});

test('Saldırıda kılıcın ucu zırha, savuşturmada kılıcın ağzı kalkana değer', () => {
  for (const [name, move] of Object.entries(drills)) {
    for (const event of move.strikes) {
      const [attacker, defender] = event.side ? [right, left] : [left, right];
      const block = name === 'parry' && event.side === 1;
      const time = block ? blockedTime(event.hit) : event.kind === 'riposte' ? event.hit-1.09 : event.hit;
      attacker.pose(event.kind === 'cut' ? 'Heavy' : 'Quick', time);
      defender.pose(block ? 'Block' : 'Idle', block ? event.hit-.44 : 0);
      const target = defender.root.getObjectByName(block ? 'Clipeus' : 'Lorica');
      const origin = attacker.blade.getWorldPosition(new Vector3());
      const tip = attacker.blade.localToWorld(new Vector3(0,0,.771));
      const ray = new Raycaster(origin, tip.clone().sub(origin).normalize(), .13, .771);
      const [hit] = ray.intersectObject(target, true);
      assert.ok(hit, name + ' temas yok');
      if (!block) assert.ok(hit.point.distanceTo(tip) < .012);
      assert.ok(hit.point.distanceTo(attacker.contact(target)) < .0001);
    }
  }
});
