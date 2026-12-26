import { theater } from './shops/stage.js';

export const cinemaMarkup = (id: string, name: string) => `<div class="director">
 <div class="cinema"><div class="shop-stage ${id}" role="img" aria-label="${name} · dükkân sahnesi"></div></div>
 <div class="film-status">${id === 'armor' ? 'Ocak başında' : 'Dükkân sahnesi'}</div></div>`;

/** Runs the shop's scene only while its panel is open. */
export function presentScene(id: string, panel: HTMLDialogElement, old: HTMLElement | null, calm: boolean) {
  const root = panel.querySelector<HTMLElement>('.director')!;
  // Buying something redraws the shop. The running scene moves over instead of restarting.
  if (old) return root.replaceWith(old);
  const quiet = calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = theater(id, root.querySelector<HTMLElement>('.shop-stage')!, quiet);
  const watcher = new MutationObserver(() => {
    if (root.isConnected && panel.open) return;
    watcher.disconnect();
    live?.stop();
  });
  watcher.observe(panel, { childList: true, attributes: true, attributeFilter: ['open'] });
}
