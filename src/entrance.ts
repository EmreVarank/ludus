import { s, rival, audience, seats } from './rules';
import { quirks } from './tactics';

let close: (() => void) | undefined;
/** Ends the entrance at once. Returns true when there was one to skip. */
export function skipEntrance() {
  const open = close;
  open?.();
  return !!open;
}
function welcome() {
  const p = seats(),
    many = audience().toLocaleString('tr-TR');
  return p < 10
    ? 'Tribünler neredeyse boş. Adını kimse bilmiyor.'
    : p < 60
      ? many + ' kişi seni merakla izliyor.'
      : many + ' kişi adını haykırıyor!';
}
/** The gate opens on the arena behind it. Any click or key skips it. */
export function entrance(world: HTMLElement, done: () => void) {
  const r = rival();
  const el = document.createElement('div');
  el.className = 'entrance';
  el.innerHTML =
    '<div class="leaf"></div><div class="leaf"></div><div class="herald"><h2>' +
    r.name +
    '</h2><b>' +
    r.title +
    '</b><p>“' +
    (['', 'Bana elini uzatmıştın. Yine de kolay olmayacak.', 'Beni tribüne güldürdün. Bugün sıra sende.'][s.fates?.[r.i] ?? 0] ||
      r.quote) +
    '”</p><p>' +
    quirks[r.i] +
    '</p><small>' +
    welcome() +
    '</small></div>';
  const timer = window.setTimeout(() => close?.(), 2700);
  close = () => {
    close = undefined;
    clearTimeout(timer);
    el.remove();
    done();
  };
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    skipEntrance();
  });
  world.append(el);
}
