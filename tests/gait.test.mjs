import { test } from 'node:test';
import assert from 'node:assert/strict';
import { walker, rounded, legs } from '../src/gait.ts';
import { blocked, counter, door, route, seats, spotBy } from '../src/tavern/layout.ts';

const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Plays a walk and keeps a copy of every frame. */
function play(w, { dt = 0.01, limit = 20, extra = 0 } = {}) {
  const frames = [structuredClone(w.state)];
  let after = 0;
  for (let t = 0; t < limit && after <= extra; t += dt) {
    w.step(dt);
    frames.push(structuredClone(w.state));
    if (!w.state.active) after += dt;
  }
  assert.ok(!w.state.active, 'yürüyüş bitmedi');
  return frames;
}
const line = [{ x: 0, z: 0 }, { x: 0, z: 5 }];
function ready(options) {
  const w = walker(options);
  w.place({ x: 0, z: 0 }, 0);
  return w;
}

test('Kalkış ve duruş ivmelidir, hız hiçbir karede sıçramaz', () => {
  const w = ready();
  w.go(line);
  const frames = play(w);
  const speeds = frames.map((f) => f.speed);
  assert.ok(Math.abs(Math.max(...speeds) - 1.55) < 0.02, 'yürüyüş hızına ulaşır');
  for (let i = 1; i < frames.length; i++) {
    assert.ok(Math.abs(speeds[i] - speeds[i - 1]) < 0.06, 'hız sıçradı ' + i);
    assert.ok(Math.abs(far(frames[i], frames[i - 1]) - speeds[i] * 0.01) < 0.004, 'konum hızla uyuşmuyor');
  }
  assert.ok(speeds.findIndex((v) => v > 1.4) > 35, 'birden hızlanıyor');
});
test('İlk adımdan önce ağırlık yerde kalan ayağa geçer', () => {
  const w = ready();
  w.go(line);
  const frames = play(w);
  const lift = frames.findIndex((f) => f.feet.some((foot) => !foot.planted));
  const { feet, sway } = frames[lift];
  assert.ok(lift >= 8, 'hazırlık yok');
  assert.ok(far(frames[lift], frames[0]) < 0.06, 'ayak kalkmadan gövde yürüdü');
  const support = feet.findIndex((foot) => foot.planted);
  assert.ok(sway * (support ? -1 : 1) > 0.01, 'ağırlık yanlış tarafta');
});
test('Basan ayak yerinden oynamaz, yürürken bir ayak hep yerdedir', () => {
  const path = [{ x: 0, z: 0 }, { x: 0, z: 2 }, { x: 2, z: 2.5 }, { x: 1.5, z: 0.4 }];
  for (const dt of [0.01, 0.025, 0.06]) {
    const w = ready();
    w.go(rounded(path), { x: 5, z: 0.4 });
    const frames = play(w, { dt });
    let steps = 0;
    for (let i = 1; i < frames.length; i++) {
      assert.ok(frames[i].feet.some((f) => f.planted), 'iki ayak havada');
      frames[i].feet.forEach((foot, k) => {
        const old = frames[i - 1].feet[k];
        if (old.planted && !foot.planted) steps++;
        // `steps` counts every plant, so a whole swing inside one long frame is not a slide.
        if (old.planted && foot.planted && old.steps === foot.steps) {
          assert.equal(far(old, foot), 0, 'ayak kaydı');
          assert.equal(old.yaw, foot.yaw, 'ayak yerde döndü');
          assert.equal(foot.lift, 0);
        }
      });
    }
    assert.ok(steps > 6);
  }
});
test('Basan ayak bacağın yetişeceği yerde kalır', () => {
  for (const cruise of [1.55, 3, 7, 10]) {
    const w = ready();
    w.go([{ x: 0, z: 0 }, { x: 0, z: 14 }], null, { cruise });
    for (const f of play(w))
      for (const foot of f.feet) if (foot.planted) assert.ok(far(f, foot) < 0.56, cruise + ' m/sn ' + far(f, foot));
  }
});
test('Adım sıklığı ve boyu hızla birlikte büyür', () => {
  let last = { rate: 0, length: 0 };
  for (const v of [0.3, 0.8, 1.55, 3, 7]) {
    const now = legs(v);
    assert.ok(now.rate > last.rate && now.length > last.length);
    assert.ok(Math.abs(now.rate * now.length - v) < 1e-9, 'adım boyu × sıklık = hız');
    last = now;
  }
  // About 150 steps a minute. The old walk scurried at almost 200.
  assert.ok(legs(1.55).rate < 1.3);
});
test('Duruşta iki ayak da yerine oturur ve varış bir kez bildirilir', () => {
  const stance = [
    { x: 0.21, z: 0.21, yaw: 0.16 },
    { x: -0.21, z: -0.18, yaw: -0.6 },
  ];
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12,
      reach = 0.3 + k * 0.17;
    const w = ready({ stance });
    let done = 0;
    const end = { x: Math.sin(a) * reach, z: Math.cos(a) * reach };
    w.go([{ x: 0, z: 0 }, end], { x: end.x + 1, z: end.z }, { done: () => done++ });
    play(w, { extra: 1 });
    const { x, z, heading, feet, swing } = w.state;
    assert.equal(done, 1);
    assert.ok(far(w.state, end) < 0.001 && Math.abs(angle(heading - Math.PI / 2)) < 0.02);
    assert.equal(swing, 0);
    feet.forEach((foot, i) => {
      const s = stance[i];
      const px = x + s.x * Math.cos(heading) + s.z * Math.sin(heading),
        pz = z - s.x * Math.sin(heading) + s.z * Math.cos(heading);
      assert.ok(foot.planted && Math.hypot(foot.x - px, foot.z - pz) < 0.031, 'ayak yerinde değil');
      assert.ok(Math.abs(angle(foot.yaw - heading - s.yaw)) < 0.13);
    });
  }
});
test('Geri dönerken önce döner, sırtı yola dönük yürümez', () => {
  const w = ready();
  w.go([{ x: 0, z: 0 }, { x: 0.05, z: -3 }]);
  const frames = play(w);
  let steps = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1],
      b = frames[i];
    assert.ok(Math.abs(angle(b.heading - a.heading)) < 0.06, 'birden döndü');
    const dx = b.x - a.x,
      dz = b.z - a.z;
    if (Math.hypot(dx, dz) > 1e-6)
      assert.ok((dx * Math.sin(b.heading) + dz * Math.cos(b.heading)) / Math.hypot(dx, dz) > 0.1, 'geri kayıyor');
    if (b.speed < 0.2 && i < frames.length / 2) steps += b.feet.filter((f, k) => f.steps > a.feet[k].steps).length;
  }
  assert.ok(steps >= 1, 'ayaklar gövdeyle dönmüyor');
});
test('Yarı yolda yeni hedef seçilince hız ve konum kopmaz', () => {
  for (const goal of [{ x: 0, z: -2 }, { x: 2, z: 1.5 }, { x: 0, z: 4 }])
    for (const moment of [0.05, 0.3, 0.9, 2.9, 3.3]) {
      const w = ready();
      let first = 0,
        second = 0;
      w.go(line, null, { done: () => first++ });
      for (let t = 0; t < moment; t += 0.01) w.step(0.01);
      const from = w.where();
      const before = structuredClone(w.state);
      w.go([from, goal], null, { done: () => second++ });
      const frames = [before, ...play(w)];
      for (let i = 1; i < frames.length; i++) {
        assert.ok(Math.abs(frames[i].speed - frames[i - 1].speed) < 0.06, 'hız koptu');
        assert.ok(far(frames[i], frames[i - 1]) < 0.02, 'konum sıçradı');
      }
      assert.ok(far(w.state, goal) < 0.001);
      assert.deepEqual([first, second], [0, 1]);
    }
});
test('Tavernada yuvarlanan köşeler eşyaya girmez', () => {
  const free = (x, z) => !blocked(x, z);
  const ends = [door, counter, ...seats.map(spotBy)];
  for (const a of ends)
    for (const b of ends) {
      if (a === b) continue;
      const path = rounded(route(a, b), free);
      for (let i = 1; i < path.length; i++)
        for (let k = 0; k <= 10; k++)
          assert.ok(
            free(path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 10, path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 10),
          );
      assert.ok(far(path[0], route(a, b)[0]) < 1e-9 && far(path.at(-1), route(a, b).at(-1)) < 1e-9);
    }
});
test('Kare hızı yolculuğun süresini ve sonucunu değiştirmez', () => {
  const time = (dt) => {
    const w = ready();
    let t = 0,
      end = 0;
    w.go(rounded([{ x: 0, z: 0 }, { x: 1.5, z: 1 }, { x: 1.5, z: 4 }]), { x: 5, z: 4 }, { done: () => (end = t) });
    while (w.state.active) {
      t += dt;
      w.step(dt);
    }
    return end;
  };
  const base = time(0.005);
  for (const dt of [0.016, 0.033, 0.1]) assert.ok(Math.abs(time(dt) - base) < 0.12, dt + ' sn');
});
test('Az harekette oyuncu anında varır, ayakları yerindedir', () => {
  const w = ready();
  let done = 0;
  w.go(line, { x: 3, z: 5 }, { done: () => done++ });
  w.finish();
  assert.equal(done, 1);
  assert.ok(!w.state.active && w.state.z === 5 && w.state.speed === 0);
  assert.ok(Math.abs(w.state.heading - Math.PI / 2) < 1e-9);
  w.step(0.5);
  assert.ok(!w.state.active);
});
test('Yerinde duran hedef ve sıfır uzunluk hata vermez', () => {
  const w = ready();
  let done = 0;
  w.go([{ x: 0, z: 0 }], { x: 0, z: 1 }, { done: () => done++ });
  play(w);
  w.go([{ x: 0, z: 0 }, { x: 0, z: 0 }], null, { done: () => done++ });
  play(w);
  assert.equal(done, 2);
  assert.ok(Object.values(w.state).flat().every((v) => typeof v !== 'number' || Number.isFinite(v)));
});
