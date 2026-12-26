import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { model } from './glb-fixture.mjs';

const base = {
  skin: '#d98b5b',
  hair: '#28181a',
  dye: '#ae251d',
  metal: '#805337',
  gold: '#d3a052',
  height: 1,
  build: 1,
  waist: 1,
  muscle: 0,
  gear: [0, 0, 0, 0, 0, 0],
};
const heads = [false, true].flatMap((woman) => [0, 1, 2, 3].map((face) => ({ woman, face })));
const side = new T.MeshBasicMaterial({ side: T.DoubleSide });
const centre = new T.Vector3(0, -0.05, 1.637);

// Hair hangs on the head bone and the skin is in bind space. Bring both into bind space.
function layers(a) {
  const hair = a.root.getObjectByName('Locks');
  const shift = new T.Vector3(0, -0.061, 1.602);
  const g = hair.geometry.clone().scale(...hair.scale.toArray()).translate(...shift.toArray());
  return [new T.Mesh(g, side), new T.Mesh(a.body.geometry, side)];
}
const above = (x, y, z) => z - 1.58 + 0.54 * (y + 0.009);

test('Saç modelleri bütün kafa şekillerinde saç çizgisinin üstünü örter', () => {
  for (const style of heads)
    for (const cut of [0, 1, 2]) {
      const a = model({ ...base, ...style, cut });
      const [hair, skin] = layers(a);
      const ray = new T.Raycaster();
      let checked = 0;
      for (let i = 0; i < 260; i++) {
        const z = 1 - (1.35 * (i + 0.5)) / 260,
          r = Math.sqrt(1 - z * z),
          // Start off the centre line, where a ray would run exactly along a seam.
          t = 0.1 + i * 2.39996;
        const dir = new T.Vector3(r * Math.sin(t), r * Math.cos(t), z);
        ray.set(centre.clone().addScaledVector(dir, 0.6), dir.clone().negate());
        const scalp = ray.intersectObject(skin)[0];
        if (!scalp || above(...scalp.point.toArray()) < 0.034) continue;
        checked++;
        const cover = ray.intersectObject(hair)[0];
        assert.ok(cover && cover.distance < scalp.distance, JSON.stringify([style, cut, scalp.point]));
      }
      assert.ok(checked > 90, String(checked));
      a.release();
    }
});

test('Kısa saç kafaya oturur, kaşların üstünde biter', () => {
  for (const style of heads) {
    const a = model({ ...base, ...style, cut: 0 });
    const [hair, skin] = layers(a);
    const p = hair.geometry.attributes.position,
      v = new T.Vector3(),
      ray = new T.Raycaster();
    const limit = style.woman ? 1.634 : 1.641;
    for (let i = 0; i < p.count; i += 13) {
      v.fromBufferAttribute(p, i);
      if (v.y < -0.12 && Math.abs(v.x) < 0.05) assert.ok(v.z > limit, `${JSON.stringify(style)} ${v.z}`);
      const dir = v.clone().sub(centre);
      const length = dir.length();
      ray.set(centre, dir.normalize());
      const scalp = ray.intersectObject(skin).at(-1);
      const gap = length - scalp.distance;
      // The ears stand proud of the skull, so hair beside them may be nearer the centre.
      if (Math.abs(scalp.point.x) < 0.074) assert.ok(gap > -0.004 && gap < 0.03, `${JSON.stringify(style)} ${gap}`);
    }
    a.release();
  }
});

test('Kısa saçın kâkülü iki yanda aynı boyda biter', () => {
  for (const style of heads) {
    const a = model({ ...base, ...style, cut: 0 });
    const [hair] = layers(a);
    const p = hair.geometry.attributes.position;
    const ends = [0, 0, 0, 0].map(() => 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      if (p.getY(i) > -0.09 || Math.abs(x) > 0.052) continue;
      const column = Math.min(3, Math.floor((x + 0.052) / 0.026));
      ends[column] = Math.min(ends[column], p.getZ(i));
    }
    assert.ok(Math.abs(ends[0] - ends[3]) < 0.009, JSON.stringify([style, ends]));
    assert.ok(Math.abs(ends[1] - ends[2]) < 0.009, JSON.stringify([style, ends]));
    a.release();
  }
});

test('Kısa saç kopuk tutamlardan oluşur ve tutam uçları incelir', () => {
  const a = model({ ...base, cut: 0, face: 0 });
  const { tips } = a.root.getObjectByName('Locks').userData;
  assert.ok(tips.length > 80);
  assert.ok(tips.every((w) => w < 0.0025));
  a.release();
});
