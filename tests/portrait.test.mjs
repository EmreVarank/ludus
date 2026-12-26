import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodies, model } from './glb-fixture.mjs';
import { newGame } from '../src/rules.ts';
import { playerOutfit } from '../src/appearance.ts';
import { landmarks } from '../src/arena/eyes.js';

const skin = ({ asset }) => asset.scene.getObjectByName('Athlete').geometry;
// Millimetres in the bind pose, measured from the middle of the painted face.
const faceOf = (body) => {
  const p = skin(body).attributes.position;
  return Array.from({ length: p.count }, (_, i) => [p.getX(i) * 1000, p.getY(i) * 1000, (p.getZ(i) - 1.6) * 1000]);
};

test('Kirpikler iki gövdede de modellenmiş göz kapağının kenarına oturur', () => {
  for (const [i, body] of bodies.entries()) {
    const face = faceOf(body).filter(([x, y]) => x > 14 && x < 48 && y < -100);
    const { upper, lower } = landmarks[i ? 'woman' : 'man'];
    for (const [x, z] of [...upper, ...lower]) {
      const near = Math.min(...face.map((v) => Math.hypot(v[0] - x, v[2] - z)));
      assert.ok(near < 1.9, `${i} ${x} ${z} ${near}`);
    }
  }
});
test('Cassius dinlenirken gözünü kısık, ağzını kapalı tutar', () => {
  const { upper, lower } = landmarks.man;
  assert.ok(upper[3][1] - lower[3][1] < 5.6, 'göz açıklığı');
  // The two lips meet: something of the face lies within a millimetre of the painted lip line.
  const lips = faceOf(bodies[0]).filter(([x, y, z]) => Math.abs(x) < 20 && y < -145 && z > -60 && z < -50);
  for (const x of [-14, -7, 0, 7, 14]) {
    const near = lips.filter((v) => Math.abs(v[0] - x) < 4).map((v) => v[2]);
    near.sort((a, b) => a - b);
    const gap = Math.max(...near.slice(1).map((z, k) => z - near[k]));
    assert.ok(gap < 2.2, `${x} ${gap}`);
  }
});
test('Yeni ten yalnızca Cassius gövdesini değiştirir, üçgen bütçesi başa ayrılır', () => {
  const [cassius, valeria] = bodies.map((b) => faceOf(b).filter(([, , z]) => z > -100).length);
  assert.ok(cassius > 1.2 * valeria, `${cassius} ${valeria}`);
  const { material } = bodies[0].asset.scene.getObjectByName('Athlete');
  assert.equal(material.name, 'Skin');
});

test('Kazıtılmış başta kafatası köşesiz ve deliksizdir, öteki saçlarda üçgen eklenmez', () => {
  for (const woman of [false, true]) {
    const wear = (cut) => {
      const a = model({ ...playerOutfit(newGame()), woman, cut, beard: 0 });
      return { g: a.body.geometry, a };
    };
    const { g, a } = wear(3),
      other = wear(0),
      { position: p, normal: n } = g.attributes,
      at = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join(),
      edges = new Map(),
      turns = [];
    for (let i = 0; i < g.index.count; i += 3)
      for (let k = 0; k < 3; k++) {
        const [u, w] = [g.index.getX(i + k), g.index.getX(i + ((k + 1) % 3))];
        // The skull above the ears and behind the brow.
        if ([u, w].some((v) => p.getZ(v) < 1.67 || p.getY(v) < -0.06)) continue;
        const key = [at(u), at(w)].sort().join('|');
        edges.set(key, (edges.get(key) ?? 0) + 1);
        const dot = n.getX(u) * n.getX(w) + n.getY(u) * n.getY(w) + n.getZ(u) * n.getZ(w);
        turns.push((Math.acos(Math.min(1, dot)) * 180) / Math.PI);
      }
    const name = woman ? 'Valeria' : 'Cassius';
    assert.ok(turns.length > 100, name);
    const open = [...edges.values()].filter((v) => v !== 2).length;
    assert.equal(open, 0, `${name}: ${open} açık kenar`);
    assert.ok(Math.max(...turns) < 13, `${name}: ${Math.max(...turns)} derece`);
    assert.ok(other.g.index.count < g.index.count, name);
    assert.equal(other.g.index.count, bodies[+woman].asset.scene.getObjectByName('Athlete').geometry.index.count);
    a.release();
    other.a.release();
  }
});
