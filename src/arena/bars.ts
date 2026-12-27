import type { Scene } from '../model';

export function setBar(bar: HTMLElement | null | undefined, value: number, cap: number, label = 'Can') {
  if (!bar) return;
  const fill = Math.min(100, (100 * value) / cap) + '%';
  bar.querySelector('div')!.style.width = fill;
  // The pale strip behind follows late, so the size of the blow stays readable.
  bar.style.setProperty('--fill', fill);
  bar.querySelector('b')!.textContent = value + ' / ' + cap;
  bar.setAttribute('aria-label', label + ' ' + value + ' / ' + cap);
}
/** Moves the bars at the contact. The player's armour takes the blow before the flesh does. */
export function applyBeat(scene: Scene, side: number, amount: number, heal = false) {
  let left = amount;
  if (!heal && !side && scene.plate) {
    const taken = Math.min(scene.plate, left);
    left -= taken;
    scene.plate -= taken;
    if (taken) setBar(scene.plateBar, scene.plate, scene.plateCap!, 'Zırh');
  }
  scene.hp[side] += heal ? left : -left;
  setBar(scene.bars[side], scene.hp[side], scene.caps[side]);
}
