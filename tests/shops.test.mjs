import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { rooms } from '../src/shops/action.js';

test('Dükkân sahnesinde video değiştirme ve tekrar oynatma yok', async () => {
  const source = readFileSync(new URL('../src/cinema.ts', import.meta.url), 'utf8');
  // Vite resolves the pictures in the game, so Node only sees the module if it asks for none.
  assert.ok(!/\.(png|webp|mp4)/.test(source), 'sahne ek dosya indirmez');
  const { cinemaMarkup } = await import('../src/cinema.ts');
  for (const id of rooms) {
    const html = cinemaMarkup(id, 'Rufus');
    assert.match(html, new RegExp('shop-stage ' + id));
    assert.ok(!/<(button|input|video|details|summary|a)\b/.test(html), html);
    assert.ok(!html.includes('Sahneyi düzenle'));
  }
  assert.ok(!existsSync(new URL('../src/clips.ts', import.meta.url)));
});
