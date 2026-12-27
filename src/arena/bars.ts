import type { Scene } from '../model';

export function setBar(bar: Element | null | undefined, value: number, cap: number, label = 'Can') {
  if (!bar) return;
  bar.querySelector('div')!.style.width = Math.min(100, (100 * value) / cap) + '%';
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
