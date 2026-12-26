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
  gear: [0, 0, 0, 0, 0, 0],
};
// Every body type of the creator at its lowest and highest strength.
const shapes = [
  [0.81, 0.84],
  [1, 0.97],
  [1.18, 1.1],
  [1.12, 1.39],
].flatMap(([build, waist]) => [
  { build, waist, muscle: 0 },
  { build: build + 0.085, waist: waist + 0.08, muscle: 1 },
]);
const poses = [
  ['Display', 0.9],
  ['Walk', 0.2],
  ['Walk', 0.6],
  ['Quick', 0.48],
  ['Heavy', 0.5],
  ['Heavy', 0.96],
  ['Block', 0.5],
  ['Hit', 0.2],
  ['Fall', 1.2],
];

function layers(actor) {
  const found = [];
  actor.root.getObjectByName('Harness').traverse((o) => o.isMesh && found.push(o));
  return found;
}
function posed(mesh, ids) {
  const p = new T.Vector3();
  return ids.map((i) => mesh.localToWorld(mesh.getVertexPosition(i, p)).clone());
}
// The torso under the garment, with normals recomputed from the posed triangles.
function torso(body) {
  const { position } = body.geometry.attributes,
    index = body.geometry.index;
  const inside = (i) =>
    position.getZ(i) > 1.02 && position.getZ(i) < 1.5 && Math.abs(position.getX(i)) < 0.215;
  const ids = Array.from({ length: position.count }, (_, i) => i).filter(inside);
  const slot = new Map(ids.map((id, i) => [id, i]));
  const faces = [];
  for (let i = 0; i < index.count; i += 3) {
    const f = [0, 1, 2].map((k) => slot.get(index.getX(i + k)));
    if (f.every((k) => k !== undefined)) faces.push(f);
  }
  return () => {
    body.skeleton.update();
    const points = posed(body, ids),
      normals = points.map(() => new T.Vector3());
    for (const [a, b, c] of faces) {
      const n = points[b].clone().sub(points[a]).cross(points[c].clone().sub(points[a]));
      for (const k of [a, b, c]) normals[k].add(n);
    }
    normals.forEach((n) => n.normalize());
    return { points, normals };
  };
}
function depth(point, { points, normals }) {
  let best = Infinity,
    near = 0;
  points.forEach((p, i) => {
    const d = p.distanceToSquared(point);
    if (d < best) {
      best = d;
      near = i;
    }
  });
  return point.clone().sub(points[near]).dot(normals[near]);
}

test('Başlangıç kıyafeti her vücut yapısında ve harekette gövdenin içine girmez', () => {
  for (const woman of [false, true])
    for (const shape of shapes) {
      const a = model({ ...base, ...shape, woman });
      const surface = torso(a.body),
        parts = layers(a);
      for (const [clip, time] of poses) {
        a.pose(clip, time);
        const skin = surface();
        let worst = 0;
        for (const mesh of parts) {
          const count = mesh.geometry.attributes.position.count;
          const ids = Array.from({ length: Math.ceil(count / 3) }, (_, i) => i * 3);
          for (const p of posed(mesh, ids)) worst = Math.min(worst, depth(p, skin));
        }
        assert.ok(worst > -0.004, `${woman ? 'Valeria' : 'Cassius'} ${JSON.stringify(shape)} ${clip}: ${worst}`);
      }
      a.release();
    }
});

test('Kıyafet gövdenin iskeletine bağlıdır ve ağırlıkları tamdır', () => {
  const a = model({ ...base, ...shapes[2] });
  for (const mesh of layers(a)) {
    assert.ok(mesh.isSkinnedMesh);
    assert.equal(mesh.skeleton, a.body.skeleton);
    const w = mesh.geometry.attributes.skinWeight;
    for (let i = 0; i < w.count; i++)
      assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < 1e-4);
  }
  a.release();
});

test('Atkının yüzeyi parça parça değil, komşu üçgenler ortak normal kullanır', () => {
  const a = model({ ...base, ...shapes[2] });
  const mantle = a.root.getObjectByName('Mantle');
  assert.ok(mantle);
  const { index, attributes } = mantle.geometry;
  assert.ok(index);
  assert.ok(attributes.position.count < index.count / 4);
  a.release();
});

test('Kayışlar atkının altından geçer', () => {
  const a = model({ ...base, ...shapes[2] });
  const get = (name) => a.root.getObjectByName(name);
  a.root.updateMatrixWorld(true);
  a.body.skeleton.update();
  const mantle = get('Mantle'),
    straps = get('Straps');
  const centre = new T.Vector3(0, -0.03, 1.3);
  const p = straps.geometry.attributes.position,
    hits = [];
  const ray = new T.Raycaster();
  // Compare in bind space, where both layers share the same coordinates.
  const flat = new T.Mesh(mantle.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  for (let i = 0; i < p.count; i += 2) {
    const v = new T.Vector3().fromBufferAttribute(p, i),
      dir = v.clone().sub(centre);
    const length = dir.length();
    ray.set(centre, dir.normalize());
    const hit = ray.intersectObject(flat)[0];
    if (hit) hits.push(hit.distance - length);
  }
  assert.ok(hits.length > 20);
  assert.ok(Math.min(...hits) > 0, String(Math.min(...hits)));
  a.release();
});

test('Göz küreleri her yüz şeklinde açıklığın içinde, kapağın arkasında durur ve başla döner', () => {
  for (const woman of [false, true])
    for (const face of [0, 1, 2, 3]) {
      const a = model({ ...base, ...shapes[2], woman, face });
      const ball = a.root.getObjectByName('Eyes');
      assert.ok(ball);
      const skin = new T.Mesh(a.body.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }));
      const globe = new T.Mesh(ball.geometry, skin.material);
      const { position, globe: local } = ball.geometry.attributes;
      const first = (mesh, x, z) =>
        new T.Raycaster(new T.Vector3(x, -0.4, z), new T.Vector3(0, 1, 0)).intersectObject(mesh)[0]?.distance;
      for (const side of [-1, 1]) {
        const box = new T.Box3();
        for (let i = 0; i < position.count; i++)
          if (local.getW(i) === side) box.expandByPoint(new T.Vector3().fromBufferAttribute(position, i));
        const c = box.getCenter(new T.Vector3());
        // Visible through the opening, covered above and below it.
        assert.ok(first(globe, c.x, c.z) < first(skin, c.x, c.z), `açık ${woman} ${face}`);
        for (const dz of [-0.007, 0.007])
          assert.ok(first(skin, c.x, c.z + dz) < first(globe, c.x, c.z + dz), `kapalı ${woman} ${face} ${dz}`);
      }
      const at = () => ball.localToWorld(ball.getVertexPosition(0, new T.Vector3()));
      const gap = () => at().distanceTo(a.helmet.getWorldPosition(new T.Vector3()));
      a.pose('Display', 0);
      a.body.skeleton.update();
      const rest = gap();
      a.pose('Fall', 1.2);
      a.body.skeleton.update();
      assert.ok(Math.abs(gap() - rest) < 1e-4);
      a.release();
    }
});

test('En açık ten bile renk taşmasıyla turkuaza dönmez', () => {
  for (const woman of [false, true]) {
    const a = model({ ...base, ...shapes[2], woman, skin: '#f2b88a', cut: 3 });
    const { color } = a.body.geometry.attributes;
    for (let i = 0; i < color.count; i++) assert.ok(color.getX(i) >= color.getZ(i), String(i));
    a.release();
  }
});
