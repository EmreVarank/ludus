import { test } from 'node:test';
import assert from 'node:assert/strict';
import { succession } from '../src/arena/succession.ts';

const kit = () => {
  const log = [];
  let wait;
  const hand = succession((job) => ((wait = job), () => (wait = undefined)));
  const make = (name) => () => (log.push('+' + name), { drop: () => log.push('-' + name) });
  return { log, hand, make, settle: () => { const job = wait; wait = undefined; job?.(); } };
};
test('Gövdeyi değiştirmeyen puan gladyatörü yeniden kurmaz', () => {
  const { log, hand, make, settle } = kit();
  hand.show('a', make('a'));
  hand.show('a', make('a'));
  settle();
  assert.deepEqual(log, ['+a']);
});
test('Yeni gövde eskisi bırakılmadan kurulur, yoksa çizim programları baştan derlenir', () => {
  const { log, hand, make, settle } = kit();
  hand.show('a', make('a'));
  hand.show('b', make('b'));
  assert.deepEqual(log, ['+a'], 'tıklama beklemez');
  settle();
  assert.deepEqual(log, ['+a', '+b', '-a']);
});
test('Art arda verilen puanlar yalnız son gövdeyi kurar, geri alınan puan hiç kurmaz', () => {
  const { log, hand, make, settle } = kit();
  hand.show('a', make('a'));
  hand.show('b', make('b'));
  hand.show('c', make('c'));
  settle();
  assert.deepEqual(log, ['+a', '+c', '-a']);
  hand.show('d', make('d'));
  hand.show('c', make('c'));
  settle();
  assert.deepEqual(log, ['+a', '+c', '-a']);
});
test('Pencere kapanınca bekleyen gövde kurulmaz', () => {
  const { log, hand, make, settle } = kit();
  hand.show('a', make('a'));
  hand.show('b', make('b'));
  hand.clear();
  settle();
  assert.deepEqual(log, ['+a', '-a']);
});
