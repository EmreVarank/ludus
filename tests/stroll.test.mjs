import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stroller, stops, road, floorAt, mapAt } from '../src/city/stroll.ts';

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function visit(s, dest, dt = 0.016) {
  let done = 0,
    time = 0;
  const frames = [];
  s.go(dest, () => done++);
  while (s.state.active && time < 9) {
    s.step(dt);
    time += dt;
    frames.push({ at: s.at(), done, time, ...structuredClone(s.state) });
  }
  return { frames, done, arrival: frames.find((f) => f.done)?.time };
}
test('Harita ile zemin arasındaki dönüşüm geri alınabilir', () => {
  for (const p of [...stops, road(3.4)]) assert.ok(gap(mapAt(floorAt(p)), p) < 1e-6);
});
test('Şehirde her duraktan her durağa ivmeyle gidilir, yolculuk üç buçuk saniyeyi geçmez', () => {
  for (let from = 0; from < stops.length; from++)
    for (let to = 0; to < stops.length; to++) {
      if (from === to) continue;
      const s = stroller();
      s.rest(from);
      const { frames, done, arrival } = visit(s, to);
      assert.equal(done, 1);
      assert.ok(gap(s.at(), stops[to]) < 0.1, from + ' ' + to);
      assert.ok(arrival < 3.5, from + ' > ' + to + ' ' + arrival);
      assert.ok(frames[4].speed < 1 && gap(frames[4].at, stops[from]) < 6, 'birden başladı');
      // Long ways are run, so a jump is measured against the top speed of the way.
      const top = Math.max(...frames.map((f) => f.speed));
      let last = 0;
      for (const f of frames) {
        assert.ok(Math.abs(f.speed - last) < top * 0.09, 'hız sıçradı');
        last = f.speed;
      }
    }
});
test('Şehirde basan ayak haritada yerinde kalır', () => {
  const s = stroller();
  s.rest(3);
  const { frames } = visit(s, 5);
  for (let i = 1; i < frames.length; i++)
    frames[i].feet.forEach((foot, k) => {
      const old = frames[i - 1].feet[k];
      if (foot.planted && old.planted && foot.steps === old.steps) assert.equal(Math.hypot(foot.x - old.x, foot.z - old.z), 0);
    });
  assert.ok(Math.max(...frames.map((f) => f.run)) > 0.9, 'uzun yolda koşar');
});
test('Yolda başka durak seçilince karakter başa ışınlanmaz', () => {
  for (const next of [0, 1, 6, 8]) {
    const s = stroller();
    s.rest(3);
    let first = 0;
    s.go(5, () => first++);
    for (let i = 0; i < 40; i++) s.step(0.016);
    const here = s.at();
    const { frames, done } = visit(s, next);
    assert.ok(gap(frames[0].at, here) < 10);
    for (let i = 1; i < frames.length; i++) assert.ok(gap(frames[i].at, frames[i - 1].at) < 10);
    assert.deepEqual([first, done], [0, 1]);
    assert.ok(gap(s.at(), stops[next]) < 0.1);
  }
});
test('Durakta karakter meydana dönük bekler', () => {
  const s = stroller();
  for (let i = 0; i < stops.length; i++) {
    s.rest(i);
    const { heading, active, home } = s.state;
    assert.ok(!active && home);
    assert.ok(Math.sin(heading) * (i === 5 || i === 6 ? -1 : 1) > 0.9 && Math.cos(heading) > 0.3);
  }
});
