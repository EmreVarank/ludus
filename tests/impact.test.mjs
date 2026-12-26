import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { exchange } from '../src/arena/exchange.ts';
import { drills } from '../src/arena/motion.ts';
import { duel, bladePoint } from '../src/arena/choreography.js';
import { blowAt, tremor, flare, recoil, heldTime, impacts } from '../src/arena/impact.js';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { model } from './glb-fixture.mjs';

const fx = (over = {}) => ({ hit: 12, damage: 9, healed: 0, critical: false, ...over });
const shotOf = (index, plan, over, at = 0) => exchange(index, plan, fx(over), false).shots[at];
const quick = shotOf(0, 'q');
const block = shotOf(0, 'g');
const heavy = shotOf(1, 'q');
const critical = shotOf(1, 'q', { critical: true });
const broken = shotOf(1, 'g');
const missed = shotOf(2, 'l', { hit: 0 });
const pierced = shotOf(2, 'p', { hit: 0 });
const parry = shotOf(2, 'h');
const moon = shotOf(4, 'q', { healed: 8 });
const salve = shotOf(3, 'q', { healed: 45 });
const brace = shotOf(2, 'g');
const all = { quick, block, heavy, critical, parry, moon, salve, brace };
// Contact time in drill seconds, taken from the beat the HP bar follows.
const contactsOf = (shot) =>
  shot.beats
    .filter((b) => b.type !== 'heal')
    .map((b) => ((b.at - shot.start) / shot.length) * drills[shot.move].duration);

function ring(gear) {
  const hero = newGame();
  if (gear) hero.gear = gear;
  const actors = [model(playerOutfit(hero)), model(rivalOutfit(gear ? 5 : 0), 1)];
  const scene = new Scene();
  const stage = duel(actors);
  const fxs = impacts(scene);
  const paint = (shot, time, calm = false, over = {}) =>
    fxs.pose(stage, actors, shot.move, time, 0, { ...shot, shot, ...over }, calm);
  return { actors, stage, fxs, paint, release: () => actors.forEach((a) => a.release()) };
}
const bones = (actor) => {
  const list = [];
  actor.root.traverse((o) => o.isBone && list.push(...o.matrixWorld.elements));
  return list;
};

test('Darbe gücü blok, hızlı, ağır ve kritik sırasıyla artar', () => {
  const peak = (shot, f) => {
    let max = 0;
    for (let i = 0; i < 200; i++) max = Math.max(max, f(shot, contactsOf(shot)[0] + i / 500));
    return max;
  };
  const measures = {
    güç: (s, t) => blowAt(s.move, t, { shot: s }).force,
    sarsıntı: (s, t) => {
      const { x, y } = tremor(s.move, t, { shot: s });
      return Math.hypot(x, y);
    },
    parlama: (s, t) => flare(blowAt(s.move, t, { shot: s })),
    irkilme: (s, t) => recoil(blowAt(s.move, t, { shot: s })),
  };
  for (const [name, f] of Object.entries(measures)) {
    const row = [block, quick, heavy, critical].map((s) => peak(s, f));
    for (let i = 1; i < row.length; i++) assert.ok(row[i] > row[i - 1], name + ' ' + row);
  }
  const blockedHeavy = blowAt('parry', contactsOf(parry)[0], { shot: parry });
  assert.ok(blockedHeavy.guarded && blockedHeavy.force < peak(quick, measures.güç));
  const quickCritical = shotOf(0, 'q', { critical: true });
  assert.ok(peak(quickCritical, measures.güç) > peak(heavy, measures.güç));
});

test('Ağır vuruş hızlıdan açıkça sert görünür: sarsıntı, kıvılcım, toz ve kılıç izi', () => {
  const shake = (shot) => {
    let max = 0;
    for (let i = 0; i < 200; i++) {
      const { x, y } = tremor(shot.move, contactsOf(shot)[0] + i / 500, { shot });
      max = Math.max(max, Math.hypot(x, y));
    }
    return max;
  };
  assert.ok(shake(heavy) > 2.2 * shake(quick), shake(heavy) / shake(quick) + '');
  assert.ok(shake(critical) < 0.03);
  // Visible embers and the area of the blade's stroke.
  const alive = (r) => {
    const { color } = r.fxs.sparks.geometry.attributes;
    let n = 0;
    for (let i = 0; i < color.count; i += 4) if (color.getW(i) > 0.05) n++;
    return n;
  };
  const area = (r) => {
    const p = r.fxs.trail.geometry.attributes.position;
    const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
    let sum = 0;
    for (let i = 0; i + 3 < p.count; i += 2) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1).sub(a);
      c.fromBufferAttribute(p, i + 2).sub(a);
      sum += b.cross(c).length();
    }
    return sum;
  };
  for (const gear of [undefined, [4, 4, 2, 2, 2, 2]]) {
    const r = ring(gear);
    const seen = (shot) => {
      r.paint(shot, contactsOf(shot)[0] + 0.05);
      const n = alive(r);
      r.paint(shot, contactsOf(shot)[0] - 0.01);
      return [n, area(r)];
    };
    const [few, thin] = seen(quick),
      [many, wide] = seen(heavy);
    assert.ok(many > 1.8 * few, [many, few].join(' '));
    assert.ok(wide > 2 * thin, [wide, thin].join(' '));
    r.release();
  }
});

test('Etkiler temastan önce sıfırdır ve çekim bitmeden tam sıfıra iner', () => {
  for (const [name, shot] of Object.entries(all)) {
    const { duration } = drills[shot.move];
    const first = contactsOf(shot)[0] ?? Infinity;
    const zero = (t) => {
      const b = blowAt(shot.move, t, { shot });
      assert.deepEqual(tremor(shot.move, t, { shot }), { x: 0, y: 0, scale: 1 }, name + t);
      assert.equal(b ? flare(b) : 0, 0, name + t);
      assert.equal(b ? recoil(b) : 0, 0, name + t);
      assert.ok(Math.abs(heldTime(shot.move, t, { shot }) - t) < 1e-12, name + t);
    };
    for (let i = 0; i < 100; i++) {
      const t = (Math.min(first, duration) * i) / 100;
      zero(t);
      assert.equal(blowAt(shot.move, t, { shot }), undefined);
    }
    zero(duration);
  }
});

test('Darbe anı can barının vuruş anıyla aynıdır, donma süreyi kaydırmaz', () => {
  for (const [name, shot] of Object.entries(all))
    for (const at of contactsOf(shot)) {
      const b = blowAt(shot.move, at, { shot });
      assert.ok(b.dt < 1e-6, name);
      assert.ok(Math.abs(heldTime(shot.move, at, { shot }) - at) < 1e-9);
      let last = -1;
      for (let i = 0; i <= 400; i++) {
        const t = (drills[shot.move].duration * i) / 400;
        const held = heldTime(shot.move, t, { shot });
        assert.ok(held >= last && held <= t + 1e-9, name + ' geri sarıyor ' + t);
        last = held;
      }
    }
});

test('Kritik yalnız oyuncunun vuruşunu güçlendirir, karşı darbeye taşmaz', () => {
  const [blocked, riposte] = contactsOf(shotOf(2, 'h', { critical: true }));
  const shot = shotOf(2, 'h', { critical: true });
  assert.equal(blowAt('parry', blocked, { shot }).critical, false);
  assert.equal(blowAt('parry', riposte, { shot }).critical, true);
});

test('Az hareket sarsıntı, parlama, kıvılcım ve irkilme göstermez', () => {
  const r = ring([4, 4, 2, 2, 2, 2]);
  for (const shot of [block, heavy, critical, moon])
    for (const d of [0, 0.02, 0.06, 0.15]) {
      const t = contactsOf(shot)[0] + d;
      assert.deepEqual(tremor(shot.move, t, { shot }, true), { x: 0, y: 0, scale: 1 });
      r.paint(shot, t, true);
      const calm = r.actors.map(bones);
      assert.equal(r.fxs.light.intensity, 0);
      for (const o of [r.fxs.sparks, r.fxs.mark, r.fxs.trail]) assert.equal(o.visible, false);
      r.stage.pose(shot.move, t, 0, shot);
      assert.deepEqual(calm, r.actors.map(bones));
    }
  r.release();
});

test('Merhem, büyü ve karşılıklı savunma metal kıvılcımı çıkarmaz', () => {
  const r = ring([4, 4, 2, 2, 2, 2]);
  for (const shot of [salve, moon, brace])
    for (let i = 0; i <= 60; i++) {
      r.paint(shot, (drills[shot.move].duration * i) / 60);
      assert.equal(r.fxs.sparks.visible, false);
      assert.equal(r.fxs.trail.visible, false);
    }
  r.release();
});

test('Kıvılcım blokta ve metal zırhta çıkar, çıplak ya da deri göğüste çıkmaz', () => {
  const plain = ring(),
    plate = ring([4, 4, 2, 2, 2, 2]);
  const seen = (r, shot) => {
    r.paint(shot, contactsOf(shot)[0] + 0.04);
    return r.fxs.metal;
  };
  assert.equal(plain.actors[1].chest.visible, false);
  assert.equal(plate.actors[1].chest.visible, true);
  assert.equal(seen(plain, block), true);
  assert.equal(seen(plain, heavy), false);
  assert.equal(seen(plate, heavy), true);
  plain.release();
  plate.release();
});

test('Kıvılcım gerçek temas noktasından doğar ve parlama onun yanındadır', () => {
  for (const gear of [undefined, [4, 4, 2, 2, 2, 2]]) {
    const r = ring(gear);
    for (const shot of [quick, block, heavy, parry])
      for (const [i, at] of contactsOf(shot).entries()) {
        r.paint(shot, at);
        const mark = r.stage.contacts.get(drills[shot.move].strikes[i]);
        assert.ok(r.fxs.origin.distanceTo(mark) < 1e-6);
        assert.ok(r.fxs.light.position.distanceTo(mark) < 0.45);
        if (!r.fxs.sparks.visible) continue;
        const p = r.fxs.sparks.geometry.attributes.position;
        for (let k = 0; k < p.count; k++)
          assert.ok(new Vector3().fromBufferAttribute(p, k).distanceTo(mark) < 0.02);
      }
    r.release();
  }
});

test('Kılıç izi saldıranın gerçek kılıç ucunda biter', () => {
  const r = ring();
  for (const shot of [quick, heavy, { ...heavy, flip: true }]) {
    const at = contactsOf(shot)[0] - 0.02;
    r.paint(shot, at);
    assert.equal(r.fxs.trail.visible, true);
    const p = r.fxs.trail.geometry.attributes.position;
    const tip = bladePoint(r.actors[Number(shot.flip)]);
    assert.ok(new Vector3().fromBufferAttribute(p, 1).distanceTo(tip) < 0.01);
  }
  r.release();
});

test('İrkilen dövüşçünün ayakları sabit, kemik boyları ve silah tutuşu değişmez', () => {
  for (const gear of [undefined, [4, 4, 2, 2, 2, 2]]) {
    const r = ring(gear);
    for (const shot of [block, quick, critical, broken, missed, pierced, parry, moon])
      for (const flip of shot.action || shot === parry ? [false] : [false, true]) {
        const s = { ...shot, flip };
        const target = r.actors[flip ? 0 : shot === parry ? 0 : 1];
        const feet = ['foot_l', 'foot_r', 'ball_l', 'ball_r'].map((n) => target.root.getObjectByName(n));
        const at = contactsOf(shot)[0];
        const chest = target.root.getObjectByName('spine_03');
        const grip = target.blade.matrix.clone();
        let moved = 0;
        for (let i = 0; i <= 60; i++) {
          const t = at + i * 0.01;
          r.fxs.undo();
          r.stage.pose(s.move, heldTime(s.move, t, { shot: s }), 0, s);
          const planted = feet.map((f) => f.getWorldPosition(new Vector3()));
          const still = chest.getWorldPosition(new Vector3());
          const facing = feet.map((f) => f.matrixWorld.clone());
          r.paint(s, t);
          feet.forEach((f, k) => {
            const slip = f.getWorldPosition(new Vector3()).distanceTo(planted[k]);
            assert.ok(slip < 0.002, [s.move, flip, i, f.name, slip].join(' '));
          });
          const tilt = Math.max(
            ...feet.flatMap((f, k) => f.matrixWorld.elements.map((e, j) => Math.abs(e - facing[k].elements[j]))),
          );
          assert.ok(tilt < 0.002, [s.move, flip, i, tilt].join(' '));
          moved = Math.max(moved, chest.getWorldPosition(new Vector3()).distanceTo(still));
          target.root.traverse((o) => {
            if (!o.isBone) return;
            assert.ok(o.matrixWorld.elements.every(Number.isFinite));
            assert.ok(Math.abs(o.scale.x - 1) + Math.abs(o.scale.y - 1) + Math.abs(o.scale.z - 1) < 1e-5);
          });
          const calf = target.root.getObjectByName('calf_l').position.length();
          assert.ok(Math.abs(calf - 0.414) < 0.002);
          assert.ok(target.blade.matrix.equals(grip));
        }
        assert.ok(moved > 0.008 && moved < 0.2, s.move + ' irkilme ' + moved);
      }
    r.release();
  }
});

test('Aynı an, önceki karelerden bağımsız aynı görüntüyü verir', () => {
  const a = ring([4, 4, 2, 2, 2, 2]),
    b = ring([4, 4, 2, 2, 2, 2]);
  const snapshot = (r) => [
    ...r.actors.map(bones),
    ...[r.fxs.sparks, r.fxs.trail].flatMap((o) => [o.visible, o.visible && [...o.geometry.attributes.position.array]]),
    r.fxs.light.intensity,
    r.fxs.light.position.toArray(),
    r.fxs.mark.visible,
  ];
  for (const shot of [block, quick, critical, parry, moon])
    for (const d of [-0.05, 0, 0.03, 0.12, 0.3]) {
      const t = contactsOf(shot)[0] + d;
      // One ring sees a smooth sequence of other shots, the other jumps straight to the frame.
      for (let i = 0; i < 12; i++) a.paint(i % 2 ? heavy : shot, (t * i) / 12);
      a.paint(shot, t);
      b.paint(shot, t);
      assert.deepEqual(snapshot(a), snapshot(b));
    }
  a.release();
  b.release();
});

test('Çekim bitince ve yeni tur başlayınca iz kalmaz', () => {
  const r = ring();
  r.paint(critical, contactsOf(critical)[0] + 0.05);
  r.paint({ move: 'quick' }, 0);
  const rest = r.actors.map(bones);
  assert.equal(r.fxs.light.intensity, 0);
  for (const o of [r.fxs.sparks, r.fxs.mark, r.fxs.trail]) assert.equal(o.visible, false);
  r.stage.pose('quick', 0, 0);
  assert.deepEqual(rest, r.actors.map(bones));
  r.release();
});
