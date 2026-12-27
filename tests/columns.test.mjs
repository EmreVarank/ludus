import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { portico } from '../src/arena/portico.js';
import { aim, home } from '../src/arena/eye.js';

test('Kamera vuruşta dönüp yaklaşırken kolonlar ve çakıllar ekranda kımıldamaz', () => {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 2, -1, 0.1, 25);
  const frame = portico(scene, { value: new T.Color(1, 1, 1) });
  const rest = 3.7,
    aspect = 16 / 9;
  const seen = () => {
    scene.updateMatrixWorld();
    return frame.pillars.children.flatMap((o) =>
      [[0, 0, 0], [0.4, 0, 0.3], [0, 3.2, 0], [-0.2, 4.4, 0.2]].map((p) =>
        new T.Vector3(...p).applyMatrix4(o.matrixWorld).project(camera),
      ),
    );
  };
  const paint = (angle, push, sway) => {
    const view = rest * (1 - 0.038 * push);
    frame(rest * aspect, rest, angle);
    aim(camera, rest, aspect, 0.28 * rest, angle);
    home(frame.pillars, camera);
    aim(camera, view, aspect, 0.28 * view, angle + push * 0.065 + sway);
    frame.hold(camera, view / rest);
    return seen();
  };
  // Two columns and one mesh of pebbles.
  assert.equal(frame.pillars.children.length, 3);
  for (const angle of [0, 0.4]) {
    const still = paint(angle, 0, 0);
    assert.ok(frame.pillars.children.every((o) => o.visible));
    for (const [push, sway] of [[0, 0.018], [0.5, -0.018], [1, 0.018]])
      paint(angle, push, sway).forEach((p, i) => {
        assert.ok(Math.hypot(p.x - still[i].x, p.y - still[i].y) < 1e-6);
        assert.ok(p.z > -1 && p.z < 1);
      });
  }
});
