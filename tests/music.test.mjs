import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duration, mixes, pulse, score } from '../src/music/score.ts';
import { arenaDuration, arenaScore, step } from '../src/music/arena.ts';

test('Avluda Akşam · 32 ölçü, sıralı notalar ve kesintisiz 6/8 nabız', () => {
  const notes = score();
  assert.equal(notes[0].at, 0);
  assert.ok(
    notes.every(
      (n, i) =>
        n.at >= 0 &&
        n.at < duration &&
        n.length > 0 &&
        n.level > 0 &&
        n.level <= 1 &&
        Number.isSafeInteger(n.key) &&
        (i === 0 || n.at >= notes[i - 1].at),
    ),
  );
  const beats = notes.filter((n) => n.voice === 'bass').map((n) => n.at);
  assert.equal(beats.length, 32);
  beats.push(duration);
  for (let i = 1; i < beats.length; i++) assert.ok(Math.abs(beats[i] - beats[i - 1] - 6 * pulse) < 1e-8);
  assert.deepEqual(notes, score());
});
test('Gece ritim azalır, arenada teller, boru ve davul şehirden daha düşük düzeyde çalar', () => {
  assert.ok(mixes.night.rhythm < mixes.city.rhythm);
  for (const group of Object.keys(mixes.city)) {
    assert.ok(mixes.arena[group] > 0 && mixes.arena[group] < mixes.city[group]);
  }
});
test('Kızıl Kum · 100 BPM, 32 ölçü ve döngü boyunca kesintisiz yarım nota nabzı', () => {
  const notes = arenaScore();
  assert.deepEqual(notes, arenaScore());
  assert.equal(step, 60 / 200);
  assert.equal(arenaDuration, 32 * 8 * step);
  assert.ok(
    notes.every(
      (n, i) =>
        n.at >= 0 &&
        n.at < arenaDuration &&
        n.at + n.length <= arenaDuration + 1e-8 &&
        (!i || n.at >= notes[i - 1].at) &&
        Number.isSafeInteger(n.key) &&
        n.level > 0 &&
        n.level <= 1 &&
        n.length > 0,
    ),
  );
  const downbeats = notes.filter(
    (n) => n.voice === 'tabor' && n.at === Math.round(n.at / (4 * step)) * 4 * step,
  );
  assert.equal(downbeats.length, 64);
  assert.ok(notes.every((n) => !['brush', 'rim'].includes(n.voice)));
  assert.ok(score().every((n) => n.voice !== 'horn' && n.voice !== 'tabor'));
  for (let i = 0; i < downbeats.length; i++) assert.equal(downbeats[i].at, i * 4 * step);
  const phrase = (bar, voice) => notes.filter(n =>
    n.at >= bar * 8 * step && n.at < (bar + 1) * 8 * step && n.voice === voice
  ).map(n => n.key);
  const call = phrase(0, 'horn');
  assert.deepEqual(call, [59, 60, 59, 55]);
  assert.deepEqual(phrase(16, 'horn'), []);
  assert.deepEqual(phrase(16, 'lute').filter(key => key >= 67), call.map(key => key + 12));
  assert.deepEqual(phrase(24, 'horn'), call);
});
