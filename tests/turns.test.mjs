import test from 'node:test';
import assert from 'node:assert/strict';
import { turns } from '../src/arena/turns.js';

const clock = () => {
  const frames = [];
  return { frames, next: (f) => frames.push(f), tick: () => frames.shift()?.() };
};

test('Portreler her karede bir tane çizilir, sıraları korunur', () => {
  const { next, tick, frames } = clock();
  const later = turns(next);
  const seen = [];
  for (let i = 0; i < 7; i++) later({}, () => seen.push(i));
  assert.deepEqual(seen, []);
  for (let i = 1; i <= 7; i++) {
    tick();
    assert.equal(seen.length, i);
  }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6]);
  tick();
  assert.equal(frames.length, 0);
});

test('Aynı yere istenen son portre kalır, hatalı çizim sırayı durdurmaz', () => {
  const { next, tick } = clock();
  const later = turns(next);
  const seen = [],
    host = {};
  later(host, () => seen.push('eski'));
  later({}, () => {
    throw new Error('çizilemedi');
  });
  later(host, () => seen.push('yeni'));
  later({}, () => seen.push('son'));
  for (let i = 0; i < 4; i++)
    try {
      tick();
    } catch {}
  assert.deepEqual(seen, ['yeni', 'son']);
  // The line starts again after it has emptied.
  later({}, () => seen.push('sonra'));
  tick();
  assert.equal(seen.at(-1), 'sonra');
});
