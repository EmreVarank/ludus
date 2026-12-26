import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  zones,
  lamps,
  doors,
  inside,
  onPath,
  scatter,
  palette,
  glowAt,
  flicker,
} from '../src/city/grounds.ts';

const finite = (value) => [value].flat(3).every((x) => typeof x !== 'number' || Number.isFinite(x));

test('Şehir ışığı · yosun aynı tohumla aynı yere düşer', () => {
  assert.deepEqual(scatter(400, 7), scatter(400, 7));
  assert.notDeepEqual(scatter(400, 7), scatter(400, 8));
});

test('Şehir ışığı · yosun yola, kapıya ve suya düşmez', () => {
  const moss = scatter(520, 3);
  assert.equal(moss.length, 520);
  for (const { x, y, size } of moss) {
    assert.ok(x >= 0 && x <= 1586 && y >= 0 && y <= 992 && size > 0);
    assert.ok(!onPath(x, y), 'yol ' + x + ' ' + y);
    assert.ok(!zones.water.some((area) => inside(area, x, y)), 'su ' + x + ' ' + y);
    assert.ok(
      doors.every((d) => Math.hypot(d[0] - x, d[1] - y) > 30),
      'kapı ' + x + ' ' + y,
    );
  }
});

test('Şehir ışığı · duraklar ve yürüyüş halkası yol sayılır', () => {
  for (const [x, y] of [
    [792, 666],
    [1060, 579],
    [790, 693],
    [571, 552],
  ])
    assert.ok(onPath(x, y));
  assert.ok(!onPath(792, 552));
});

test('Şehir ışığı · her vaktin ayrı renk düzeni var', () => {
  const looks = ['Sabah', 'İkindi', 'Gece'].map(palette);
  assert.equal(new Set(looks.map((p) => JSON.stringify(p.gain))).size, 3);
  assert.equal(new Set(looks.map((p) => p.lamp)).size, 3);
  assert.ok(looks[0].lamp < looks[1].lamp && looks[1].lamp < looks[2].lamp);
  assert.ok(Math.abs(looks[1].sun[0]) > Math.abs(looks[0].sun[0]), 'ikindi gölgesi daha uzun');
  assert.equal(looks[2].shafts, 0);
  assert.deepEqual(palette('bilinmeyen'), looks[0]);
});

test('Şehir ışığı · fener titremesi sınırlı, az harekette durağan', () => {
  for (let t = 0; t < 4000; t += 37.7) {
    assert.equal(flicker(t, 2, true), 1);
    assert.ok(Math.abs(flicker(t, t % 9, false) - 1) <= 0.2);
  }
});

test('Şehir ışığı · her vaktin hazır görseli var, ham çizimler pakete girmez', () => {
  const css = readFileSync(new URL('../src/game.css', import.meta.url), 'utf8');
  for (const name of ['city-morning', 'city-afternoon', 'city-night']) {
    assert.ok(css.includes('art/' + name + '.webp'), name);
    const file = readFileSync(new URL('../src/art/' + name + '.webp', import.meta.url));
    assert.equal(file.toString('latin1', 8, 12), 'WEBP');
    assert.ok(file.length < 600_000, name + ' ' + file.length);
  }
  assert.ok(!/art\/(town|night)\.webp/.test(css));
});

test('Şehir ışığı · gece gölgesi fenerden uzağa düşer', () => {
  const night = palette('Gece');
  const [x, , ground] = lamps[0];
  const right = glowAt(x + 40, ground, night),
    left = glowAt(x - 40, ground, night);
  assert.ok(right.shadow[0] > 0 && left.shadow[0] < 0);
  assert.ok(finite(Object.values(glowAt(x, ground, night))));
  assert.ok(right.power > glowAt(792, 700, night).power);
  const day = palette('Sabah');
  assert.deepEqual(glowAt(600, 600, day).shadow, day.sun);
});
