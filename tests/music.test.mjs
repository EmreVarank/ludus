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
test('Gece ritim azalır, arenada savaş borusu ve vurmalılar öne çıkar', () => {
  assert.ok(mixes.night.rhythm < mixes.city.rhythm);
  assert.ok(mixes.arena.lead > mixes.night.lead);
  assert.ok(mixes.arena.rhythm > mixes.city.rhythm);
});
test('Kum ve Tunç · bağımsız 4/4 düzenleme, 32 ölçü ve son ölçüden ilkine aynı tempo', () => {
  const notes = arenaScore();
  assert.deepEqual(notes, arenaScore());
  assert.equal(arenaDuration, 32 * 8 * step);
  assert.ok(
    notes.every(
      (n, i) =>
        n.at >= 0 &&
        n.at < arenaDuration &&
        (!i || n.at >= notes[i - 1].at) &&
        Number.isSafeInteger(n.key) &&
        n.level > 0 &&
        n.level <= 1 &&
        n.length > 0,
    ),
  );
  const downbeats = notes.filter(
    (n) => n.voice === 'tabor' && n.at === Math.round(n.at / (8 * step)) * 8 * step,
  );
  assert.equal(downbeats.length, 32);
  assert.ok(notes.some((n) => n.voice === 'horn'));
  assert.ok(score().every((n) => n.voice !== 'horn' && n.voice !== 'tabor'));
  for (let i = 0; i < downbeats.length; i++) assert.equal(downbeats[i].at, i * 8 * step);
});
